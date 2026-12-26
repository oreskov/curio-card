/* What a button without an entity of its own is about: when its tap turns something on or off, opens or closes it, locks it
   or plays it, the button shows how that is right now, just like a button that was given the entity. */
import type { ActionConfig, HassEntity, HomeAssistant } from '../types';
import { toNum } from './filter';
import { isActive } from './model';

/** the actions that change whether something is on. Any other one, such as a script or the next track, says nothing about it */
const TURNS = new Set(['toggle', 'turn_on', 'turn_off', 'open_cover', 'close_cover', 'open_valve', 'close_valve', 'lock', 'unlock', 'media_play', 'media_pause', 'media_play_pause', 'media_stop']);
/** kinds that have an on and an off */
const HAS_STATE = new Set(['light', 'switch', 'fan', 'input_boolean', 'siren', 'humidifier', 'group', 'cover', 'valve', 'lock', 'media_player', 'climate', 'water_heater', 'automation', 'remote', 'camera']);
const dom = (id: string) => id.split('.')[0];
const ids = (v: unknown): string[] => [v].flat().flatMap((x) => (typeof x === 'string' ? x.split(',').map((y) => y.trim()).filter(Boolean) : []));

/** the entities a tap turns on or off. own: the entity "current" stands for, and the one a tap without a target goes to */
export function turnedBy(hass: HomeAssistant | undefined, action: ActionConfig | undefined | null, own?: string): string[] {
  const a: any = action; if (!hass || !a) return [];
  const real = (l: string[]) => [...new Set(l.map((x) => (x === 'current' ? own ?? '' : x)))].filter((x) => HAS_STATE.has(dom(x)) && hass.states[x]);
  if (a.action === 'toggle') return real(ids(a.entity ?? own ?? a.target?.entity_id));
  if (a.action !== 'perform-action' && a.action !== 'call-service') return [];
  const [d, s] = String(a.perform_action ?? a.service ?? '').split('.');
  if (!TURNS.has(s) || (d !== 'homeassistant' && !HAS_STATE.has(d))) return [];
  const say = (k: string) => [...ids(a.target?.[k]), ...ids((a.data ?? a.service_data)?.[k])];
  const fits = (id: string) => d === 'homeassistant' || d === 'group' || dom(id) === d;
  const e = say('entity_id');
  if (e.includes('all')) return Object.keys(hass.states).filter((id) => dom(id) === d);
  const by = { device: say('device_id'), area: say('area_id'), floor: say('floor_id'), label: say('label_id') };
  const wide = Object.values(by).some((l) => l.length);
  if (!e.length && !wide) return own ? real([own]).filter(fits) : [];
  const out = real(e);
  // a room, a device and so on reach what Home Assistant would reach: not what is hidden, nor settings and diagnostics
  if (wide) for (const [id, r] of Object.entries(hass.entities ?? {})) {
    if (!HAS_STATE.has(dom(id)) || !fits(id) || !hass.states[id]) continue;
    const dev = r.device_id ? hass.devices?.[r.device_id] : undefined;
    if (r.labels?.some((l) => by.label.includes(l))) { out.push(id); continue; }
    if (r.hidden || r.entity_category) continue;
    const area = r.area_id ?? dev?.area_id; const room = area ? hass.areas?.[area] : undefined;
    if ((r.device_id && by.device.includes(r.device_id)) || (area && by.area.includes(area)) || (room?.floor_id && by.floor.includes(room.floor_id))
      || (dev as any)?.labels?.some((l: string) => by.label.includes(l)) || (room as any)?.labels?.some((l: string) => by.label.includes(l))) out.push(id);
  }
  return [...new Set(out)];
}

/** how it is right now: on when at least one is, and the entity that says it best. Nothing when the tap turns nothing on or off */
export function turnedOn(hass: HomeAssistant | undefined, action: ActionConfig | undefined | null, own?: string): { on: boolean; so: HassEntity } | undefined {
  const l = turnedBy(hass, action, own).map((id) => hass!.states[id]);
  const known = l.filter((so) => so.state !== 'unavailable' && so.state !== 'unknown');
  if (!known.length) return undefined;
  const lit = known.find((so) => toNum(so.state) === null && isActive(dom(so.entity_id), so.state));
  return { on: !!lit, so: lit ?? known[0] };
}
