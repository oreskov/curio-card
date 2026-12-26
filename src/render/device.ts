/* The device's own controls: buttons and choices that belong to the same device as the item,
   for example Music Assistant's "favourite" button or a fan's swing mode. They are shown as own buttons. */
import type { ButtonLook, ButtonRow, CustomButton, HomeAssistant, Item } from '../types';

const DOMAINS = ['button', 'input_button', 'select', 'input_select'];
const SKIP_CLASS = new Set(['restart', 'update', 'identify']);
/** what a Music Assistant player's queue can turn on and off. It shows them beside its favourite button; its other
    switches (loudness, night mode ...) and those of other integrations are settings, and stay out */
const QUEUE = ['queue_autoplay', 'queue_crossfade'];
const cache = new WeakMap<object, Map<string, string[]>>();

/** sibling entities of the same device, at most `max`, buttons first. The queue switches of a Music Assistant player come on top of `max`, after the buttons */
export function deviceSiblings(hass: HomeAssistant, id: string, max = 4): string[] {
  const reg = hass.entities;
  if (!reg) return [];
  let byId = cache.get(reg);
  if (!byId) { byId = new Map(); cache.set(reg, byId); }
  const hit = byId.get(id);
  if (hit) return hit;
  const dev = reg[id]?.device_id;
  let out: string[] = [];
  if (dev) {
    out = Object.values(reg)
      .filter((e) => e.device_id === dev && e.entity_id !== id && DOMAINS.includes(e.entity_id.split('.')[0]) && !e.hidden && e.entity_category !== 'diagnostic')
      .filter((e) => {
        const d = e.entity_id.split('.')[0];
        if (d === 'button' && e.entity_category === 'config') return false;
        const dc = hass.states[e.entity_id]?.attributes.device_class;
        return !(d === 'button' && dc && SKIP_CLASS.has(String(dc)));
      })
      .map((e) => e.entity_id)
      .sort((a, b) => Number(a.startsWith('select') || a.startsWith('input_select')) - Number(b.startsWith('select') || b.startsWith('input_select')) || a.localeCompare(b))
      .slice(0, max);
    if (id.startsWith('media_player.') && reg[id].platform === 'music_assistant') {
      const queue = QUEUE.flatMap((key) => Object.values(reg).filter((e) => e.device_id === dev && e.platform === 'music_assistant' && e.translation_key === key && e.entity_id.startsWith('switch.') && !e.hidden).map((e) => e.entity_id));
      const at = out.findIndex((x) => x.startsWith('select') || x.startsWith('input_select'));
      out.splice(at < 0 ? out.length : at, 0, ...queue);
    }
  }
  byId.set(id, out);
  return out;
}

/** a short name: the entity's own name without the device's name in front */
export function shortName(hass: HomeAssistant, id: string) {
  const so = hass.states[id];
  const full = String(so?.attributes.friendly_name ?? id);
  const reg = hass.entities?.[id];
  if (reg?.name) return reg.name;
  const dev = reg?.device_id ? hass.devices?.[reg.device_id] : undefined;
  const dn = dev?.name_by_user || dev?.name;
  return dn && full.toLowerCase().startsWith(dn.toLowerCase()) ? full.slice(dn.length).trim() || full : full;
}

/** what a device's button is, no matter whose: Autoplay on every player has the same one. As a key in button_look it goes for all of them,
    also a player that comes later. dev:<entity> is that one alone. An entity's id has a dot, and this has none */
export function roleOf(hass: HomeAssistant, id: string): string {
  const what = hass.entities?.[id]?.translation_key || shortName(hass, id).toLowerCase();
  return `dev:${id.split('.')[0]}:${what.replace(/\./g, ' ').trim()}`;
}
export const isRole = (k: string) => k.startsWith('dev:') && !k.includes('.');
const picks = (l?: ButtonLook) => !!l && ((l.for !== undefined && l.for !== null) || (l.not_for !== undefined && l.not_for !== null));
/** who sees a device's button: what is chosen for it alone, else what is chosen for all of its sort */
export const devWho = (hass: HomeAssistant, looks: Record<string, ButtonLook>, id: string): ButtonLook => (picks(looks[`dev:${id}`]) ? looks[`dev:${id}`] : looks[roleOf(hass, id)] ?? {});

/** a device's button as it is drawn: what is chosen for all of its sort, then what is chosen for it alone */
export function devLook(hass: HomeAssistant, looks: Record<string, ButtonLook>, id: string): ButtonLook | undefined {
  const all = looks[roleOf(hass, id)]; const one = looks[`dev:${id}`];
  if (!all || !one) return all ?? one;
  const { for: _f, not_for: _n, ...look } = { ...all, ...one }; const w = devWho(hass, looks, id);
  return { ...look, ...(w.for != null ? { for: w.for } : {}), ...(w.not_for != null ? { not_for: w.not_for } : {}) };
}
/** the device's entities that can be buttons on an item */
export const devIds = (hass: HomeAssistant, id: string, row: { device_switches?: unknown; device_numbers?: unknown }, auto: boolean): string[] =>
  [...new Set([...(auto ? shownSiblings(hass, id) : []), ...[row.device_switches, row.device_numbers].flatMap((l) => (Array.isArray(l) ? l.filter((x) => typeof x === 'string') : []))])];
/** lines of buttons as one item has them. A place given to a button of a sort, or to the same button of another device, is also the place
    of this device's button, unless that has a place of its own */
export function rowsHere(hass: HomeAssistant | undefined, rows: ButtonRow[], ids: string[]): ButtonRow[] {
  const lanes = ['left', 'center', 'right'] as const;
  const named = new Set(rows.flatMap((r) => lanes.flatMap((ln) => (Array.isArray(r?.[ln]) ? r[ln]! : []))));
  if (!hass || !ids.length || ![...named].some((k) => typeof k === 'string' && k.startsWith('dev:') && !ids.includes(k.slice(4)))) return rows;
  const left = new Map<string, string[]>();
  for (const id of ids) if (!named.has(`dev:${id}`)) { const r = roleOf(hass, id); left.set(r, [...(left.get(r) ?? []), `dev:${id}`]); }
  // the key of the sort itself goes before the same button of another device
  const role = (k: string) => (isRole(k) ? k : named.has(roleOf(hass, k.slice(4))) ? '' : roleOf(hass, k.slice(4)));
  const here = (k: string) => {
    if (typeof k !== 'string' || !k.startsWith('dev:') || ids.includes(k.slice(4))) return [k];
    const r = role(k); const l = left.get(r); left.delete(r); return l ?? [k];
  };
  return rows.map((r) => ({ ...r, ...Object.fromEntries(lanes.filter((ln) => Array.isArray(r?.[ln])).map((ln) => [ln, r[ln]!.flatMap(here)])) }));
}

/** a switch of the device as a button: a tap turns it on and off, and it is lit while on */
const switchButton = (hass: HomeAssistant, id: string) => ({ name: shortName(hass, id), _dev: id, tap_action: { action: 'perform-action', perform_action: 'switch.toggle', target: { entity_id: id } } }) as CustomButton;

/** the siblings that get a button. A player that can't crossfade has the switch anyway, always unavailable: that one is left out */
export const shownSiblings = (hass: HomeAssistant, id: string) => deviceSiblings(hass, id).filter((x) => !x.startsWith('switch.') || (hass.states[x] && hass.states[x].state !== 'unavailable'));

/** the device's controls as buttons: a button is pressed, a choice opens its list, a switch is turned on and off */
export function deviceButtons(hass: HomeAssistant, it: Item, on: boolean): CustomButton[] {
  if (!on || !it.so) return [];
  return shownSiblings(hass, it.id).map((id) => {
    const d = id.split('.')[0];
    const name = shortName(hass, id);
    if (d === 'switch') return switchButton(hass, id);
    if (d === 'select' || d === 'input_select') return { entity: id, name, _dev: id } as CustomButton;
    return { name, _dev: id, tap_action: { action: 'perform-action', perform_action: `${d}.press`, target: { entity_id: id } } } as CustomButton;
  });
}

/** the device's numbers (bass, treble, sensitivity, a delay ...), for the editor to offer. Settings count too: most of these are */
export const deviceNumbers = (hass: HomeAssistant, id: string) => settingsOf(hass, id, /^(number|input_number)\./);
/** the device's switches (loudness, night mode, a child lock ...), for the editor to offer. None is shown until it is chosen */
export const deviceSwitches = (hass: HomeAssistant, id: string) => settingsOf(hass, id, /^switch\./);

function settingsOf(hass: HomeAssistant, id: string, kind: RegExp): string[] {
  const reg = hass.entities;
  const dev = reg?.[id]?.device_id;
  if (!reg || !dev) return [];
  return Object.values(reg)
    .filter((e) => e.device_id === dev && e.entity_id !== id && kind.test(e.entity_id) && !e.hidden && e.entity_category !== 'diagnostic' && hass.states[e.entity_id])
    .map((e) => e.entity_id)
    .sort((a, b) => shortName(hass, a).localeCompare(shortName(hass, b)));
}

/** the numbers chosen for an item, as buttons that show their value */
export function numberButtons(hass: HomeAssistant, it: Item): CustomButton[] {
  const ids = Array.isArray(it.row.device_numbers) ? it.row.device_numbers : [];
  return ids.filter((id) => typeof id === 'string' && hass.states[id]).map((id) => ({ name: shortName(hass, id), _dev: id, _num: true }) as CustomButton);
}

/** the switches chosen for an item, without those that come by themselves */
export function chosenSwitches(hass: HomeAssistant, id: string, chosen: unknown, auto: boolean): string[] {
  const own = auto ? deviceSiblings(hass, id) : [];
  return (Array.isArray(chosen) ? chosen : []).filter((x, i, l) => typeof x === 'string' && l.indexOf(x) === i && hass.states[x] && !own.includes(x));
}
export const switchButtons = (hass: HomeAssistant, it: Item, auto: boolean): CustomButton[] => chosenSwitches(hass, it.id, it.row.device_switches, auto).map((id) => switchButton(hass, id));
