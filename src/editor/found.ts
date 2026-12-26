/* Changes to what the rules find: which settings belong together, the entry that holds one entity's changes, and who a shared
   entry can be for. Everything is saved in customize, so a card written by hand and one made here are the same thing. */
import type { Condition, Customize, EntityOverrides, HomeAssistant } from '../types';
import { areaIdOf, condComplete, wildRe } from '../engine/filter';
import { customizeMatches } from '../engine/items';

/** what can be changed, in the order it is offered */
export const PARTS = ['name', 'icon', 'color', 'who', 'line', 'shows', 'ctl', 'taps', 'btn', 'rules', 'only'] as const;
export type Part = (typeof PARTS)[number];
const OF: Record<string, Part> = {
  name: 'name', name_mode: 'name', name_hide_device: 'name', icon: 'icon', color: 'color', for: 'who', not_for: 'who',
  secondary: 'line', secondary_info: 'line', secondary_attribute: 'line', secondary_entity: 'line', secondary_color: 'line',
  show_controls: 'ctl', controls: 'ctl', device_controls: 'ctl', device_switches: 'ctl', device_numbers: 'ctl', sliders: 'ctl', select_style: 'ctl', media_skip: 'ctl',
  buttons: 'btn', hide_buttons: 'btn', buttons_order: 'btn', button_rows: 'btn', button_look: 'btn', buttons_color: 'btn', buttons_align: 'btn',
  color_rules: 'rules', only_if: 'only',
};
export const partOf = (k: string): Part => OF[k] ?? (k.endsWith('_action') ? 'taps' : 'shows');
const isWho = (k: string) => k === 'entity' || k === 'conditions';
/** the parts something is set in */
export const changed = (e: object): Part[] => { const has = new Set(Object.entries(e).filter(([k, v]) => !isWho(k) && v !== undefined).map(([k]) => partOf(k))); return PARTS.filter((p) => has.has(p)); };
/** a patch that takes a whole part away again */
export const without = (e: object, p: Part) => Object.fromEntries(Object.keys(e).filter((k) => !isWho(k) && partOf(k) === p).map((k) => [k, undefined]));

const listed = (c: Customize) => (typeof c?.entity === 'string' ? c.entity.split(',').map((x) => x.trim()).filter(Boolean) : []);
/** the ids an entry names one by one: no pattern and no conditions */
export const exactIds = (c: Customize) => { const l = listed(c); return l.length && !c.conditions?.length && l.every((x) => !x.includes('*')) ? l : []; };
/** the one entity an entry is about, if it is about just one */
export const soloId = (c: Customize) => { const l = exactIds(c); return l.length === 1 ? l[0] : undefined; };
/** the place of the entry that holds this entity's own changes: the last one, since it wins */
export const soloAt = (list: Customize[], id: string) => { for (let i = list.length - 1; i >= 0; i--) if (soloId(list[i]) === id) return i; return -1; };

/** could this entry ever apply to the entity? Its conditions may hold later */
const reaches = (c: Customize, id: string) => (listed(c).length ? listed(c).some((p) => wildRe(p).test(id)) : !!c.conditions?.length);
/** what the entity gets from the entries that aren't its own */
export function inherited(list: Customize[], id: string, hass: HomeAssistant): EntityOverrides {
  const at = soloAt(list, id);
  return Object.assign({}, ...list.filter((c, i) => c && i !== at && customizeMatches(c, id, hass)).map(({ entity: _e, conditions: _c, for: _f, not_for: _n, ...o }) => o));
}

/** the list with this entity's own changes saved. Nothing left: its entry goes. An entry further down that sets the same thing
    would win, so then the entity's own moves to the end */
export function saveSolo(list: Customize[], id: string, next: EntityOverrides): Customize[] {
  const at = soloAt(list, id);
  const own = { entity: at >= 0 ? list[at].entity : id, ...next } as Customize;
  if (!changed(next).length) return list.filter((_, i) => i !== at);
  if (at < 0) return [...list, own];
  const was = list[at] as any;
  const keys = Object.keys(next).filter((k) => !isWho(k) && JSON.stringify((next as any)[k]) !== JSON.stringify(was[k]));
  const beaten = list.slice(at + 1).some((c) => c && reaches(c, id) && keys.some((k) => k in c || (partOf(k) === 'name' && changed(c).includes('name'))));
  return beaten ? [...list.filter((_, i) => i !== at), own] : list.map((c, i) => (i === at ? own : c));
}
/** a new entry for several: before the single ones at the end, so what was changed on one entity still wins */
export function addShared(list: Customize[], c: Customize): [Customize[], number] {
  let at = list.length;
  while (at > 0 && soloId(list[at - 1])) at--;
  return [[...list.slice(0, at), c, ...list.slice(at)], at];
}

export interface Whom { kind: 'all' | 'domain' | 'device_class' | 'area'; value: string; ids: string[] }
export const whomEntry = (w: Pick<Whom, 'kind' | 'value'>): Pick<Customize, 'entity' | 'conditions'> =>
  w.kind === 'all' ? { entity: '*', conditions: undefined } : { entity: undefined, conditions: [{ field: w.kind, operator: 'is', value: w.value } as Condition] };
/** is the entry for exactly this? */
export function whomOf(c: Customize): Pick<Whom, 'kind' | 'value'> | undefined {
  const l = listed(c); const q = c.conditions ?? [];
  if (l.length) return l.length === 1 && l[0] === '*' && !q.length ? { kind: 'all', value: '' } : undefined;
  const x = q.length === 1 && condComplete(q[0]) ? q[0] : undefined;
  if (!x || x.operator !== 'is' || x.entity !== undefined || x.for || typeof x.value !== 'string' || !['domain', 'device_class', 'area'].includes(x.field)) return undefined;
  return x.value.includes('*') || x.value.includes(',') ? undefined : { kind: x.field as Whom['kind'], value: x.value };
}
/** who a new entry can be for, from what is on this card: everything, then its types, kinds and rooms where there are several */
export function whoms(ids: string[], hass: HomeAssistant): Whom[] {
  const by = (kind: Whom['kind'], of: (id: string) => string | null | undefined) => {
    const m = new Map<string, string[]>();
    for (const id of ids) { const v = of(id); if (v) m.set(v, [...(m.get(v) ?? []), id]); }
    const l = [...m].map(([value, i]) => ({ kind, value, ids: i })).sort((a, b) => b.ids.length - a.ids.length || a.value.localeCompare(b.value));
    // one that covers everything says nothing new
    return l.filter((x) => x.ids.length < ids.length);
  };
  return [{ kind: 'all', value: '', ids }, ...by('domain', (id) => id.split('.')[0]), ...by('device_class', (id) => hass.states[id]?.attributes.device_class), ...by('area', (id) => areaIdOf(hass, id))];
}
export const areaLabel = (hass: HomeAssistant, v: string) => hass.areas?.[v]?.name ?? v;
