/* What a rule's value field offers. The other conditions in the rule narrow it down: "the type is Media players" offers
   what a media player can be, and nothing a clock or a network sensor happens to say right now. Without anything that
   narrows it, only the states every type is known for are offered. Anything can still be typed. */
import type { Condition, HassEntity, HomeAssistant } from '../types';
import { condComplete, condMatches, resolveTarget, splitList, toNum } from '../engine/filter';
import { labelsOf } from './labels';
import { rawValue, targetsOf } from './sentence';

const ON = ['on', 'off'];
const MOVES = ['open', 'closed', 'opening', 'closing'];
/** the states a type can have, as Home Assistant lists them, in the order people look for them */
const STATES: Record<string, string[]> = {
  light: ON, switch: ON, binary_sensor: ON, fan: ON, input_boolean: ON, humidifier: ON, remote: ON, siren: ON, automation: ON, script: ON, update: ON, schedule: ON, calendar: ON, group: ON,
  media_player: ['playing', 'paused', 'idle', 'buffering', 'on', 'off'],
  cover: MOVES, valve: MOVES, lock: ['locked', 'unlocked', 'locking', 'unlocking', 'open', 'opening', 'jammed'],
  person: ['home', 'not_home'], device_tracker: ['home', 'not_home'],
  climate: ['heat', 'cool', 'heat_cool', 'auto', 'dry', 'fan_only', 'off'], water_heater: ['eco', 'electric', 'gas', 'heat_pump', 'high_demand', 'performance', 'off'],
  vacuum: ['cleaning', 'docked', 'returning', 'paused', 'idle', 'error'], lawn_mower: ['mowing', 'docked', 'returning', 'paused', 'error'],
  alarm_control_panel: ['disarmed', 'armed_home', 'armed_away', 'armed_night', 'armed_vacation', 'armed_custom_bypass', 'arming', 'pending', 'triggered'],
  sun: ['above_horizon', 'below_horizon'], timer: ['active', 'paused', 'idle'], camera: ['idle', 'recording', 'streaming'], plant: ['ok', 'problem'],
  assist_satellite: ['idle', 'listening', 'processing', 'responding'],
  weather: ['sunny', 'clear-night', 'partlycloudy', 'cloudy', 'rainy', 'pouring', 'snowy', 'snowy-rainy', 'fog', 'hail', 'lightning', 'lightning-rainy', 'windy', 'windy-variant', 'exceptional'],
};
/** what they say is a time, a text or something of someone's own, so it is never a choice in a list */
const MUTE = new Set(['button', 'input_button', 'scene', 'event', 'image', 'tts', 'stt', 'conversation', 'text', 'input_text', 'todo', 'notify', 'date', 'time', 'datetime', 'input_datetime', 'geo_location', 'tag', 'ai_task']);
const EVERY = ['unavailable', 'unknown'];
/** the lists an entity keeps of what one of its attributes can be */
const LISTS: Record<string, string> = { hvac_mode: 'hvac_modes', preset_mode: 'preset_modes', fan_mode: 'fan_modes', swing_mode: 'swing_modes', source: 'source_list', sound_mode: 'sound_mode_list', effect: 'effect_list', fan_speed: 'fan_speed_list', activity: 'activity_list', current_activity: 'activity_list', mode: 'available_modes', operation_mode: 'operation_list' };
/** attributes that hold something private. Their values are not put on show */
export const secretAttr = (k: string) => /token|passw|secret|api_?key|^code$|pin_?code|latitude|longitude|gps|address|(^|_)(ip|mac|ssid|bssid|host|hostname|url|uri|email|phone|serial)(_|\d|$)|entity_picture|user_id|location/i.test(k);

const domOf = (id: string) => id.split('.')[0];
/** a word someone would choose: not a number, a time, a version, an address, a code or a placeholder */
export function wordy(v: string): boolean {
  if (!v || v.length > 40 || toNum(v) !== null || !/^\p{L}[\p{L}\p{M}\d _\-/&'()+]*$/u.test(v)) return false;
  return !/\d{4}/.test(v) && !v.split(/[\s_/]+/).some((w) => w.length > 7 && /\d/.test(w) && /\p{L}/u.test(w)) && !/^[\da-f]{2}([-_][\da-f]{2}){3,}$/i.test(v) && !/^\p{L}\d+(-\d+)*$/u.test(v) && !/^none$/i.test(v);
}

export interface Pool { ents: HassEntity[]; /** chosen by name, so what they say is no surprise */ picked: boolean; /** something in the rule narrows it down */ narrow: boolean; domains: string[] }
/** the entities a condition can be about, from the rest of its rule */
export function poolOf(c: Condition, rule: Condition[], hass: HomeAssistant, ownId?: string): Pool {
  const st = hass.states; const of = (ids: string[]) => [...new Set(ids)].map((id) => st[id]).filter(Boolean);
  if (c.entity !== undefined) {
    const tg = targetsOf(c); const ents = of(tg.flatMap((x) => resolveTarget(x, hass)));
    return { ents, picked: ents.length > 0 && !tg.some((x) => x.includes('*')), narrow: tg.length > 0, domains: [...new Set([...ents.map((x) => domOf(x.entity_id)), ...tg.map(domOf).filter((x) => STATES[x])])] };
  }
  if (ownId) return { ents: of([ownId]), picked: true, narrow: true, domains: [domOf(ownId)] };
  // a condition on the same field says what is wanted, not what there is to choose from. How long it has lasted is left out too
  const rest = rule.filter((x) => x !== c && x.entity === undefined && !(x.field === c.field && x.attribute === c.attribute) && condComplete({ ...x, for: undefined })).map((x) => ({ ...x, for: undefined }));
  const find = (l: Condition[]) => Object.values(st).filter((so) => l.every((x) => condMatches(x, { id: so.entity_id, so, hass })));
  const named = rest.filter((x) => x.field === 'domain' && (x.operator === 'is' || x.operator === 'in')).flatMap((x) => splitList(rawValue(x)));
  if (!rest.length) return { ents: Object.values(st), picked: false, narrow: false, domains: [] };
  let ents = find(rest);
  // nothing fits all of it right now: then what kind it is still tells
  if (!ents.length) { const kind = rest.filter((x) => x.field === 'domain' || x.field === 'device_class'); ents = kind.length ? find(kind) : []; }
  const domains = [...new Set([...named.filter((x) => !x.includes('*')), ...ents.map((x) => domOf(x.entity_id))])];
  return { ents, picked: false, narrow: ents.length > 0 || domains.length > 0, domains };
}

/** one of each, however it is spelled: "Idle" and "idle" are the same to the card */
const once = (l: string[]) => { const s = new Set<string>(); return l.filter((x) => { const k = x.trim().toLowerCase(); return k && !s.has(k) && !!s.add(k); }); };
const count = (l: string[]) => { const n = new Map<string, number>(); l.forEach((x) => n.set(x, (n.get(x) ?? 0) + 1)); return n; };

function states(hass: HomeAssistant, p: Pool): string[] {
  if (!p.narrow) { const here = new Set(Object.keys(hass.states).map(domOf)); return once([...ON, ...EVERY, ...Object.keys(STATES).filter((d) => here.has(d)).flatMap((d) => STATES[d])]); }
  const out: string[] = [];
  // a climate that says which modes it has can only be in those
  for (const d of p.domains) {
    const l = p.ents.filter((x) => domOf(x.entity_id) === d); const own = l.flatMap((x) => (d === 'climate' ? x.attributes.hvac_modes : d === 'water_heater' ? x.attributes.operation_list : x.attributes.options) ?? []).map(String);
    out.push(...(own.length ? own : STATES[d] ?? []));
    // the places a person can be
    if (d === 'person' || d === 'device_tracker') out.push(...Object.values(hass.states).filter((x) => x.entity_id.startsWith('zone.') && x.entity_id !== 'zone.home').map((x) => String(x.attributes.friendly_name ?? '')));
  }
  const now = p.ents.filter((x) => p.picked || !MUTE.has(domOf(x.entity_id))).map((x) => x.state); const n = count(now);
  if (p.picked) out.push(...now);
  // what they say right now: words that are plainly a state. A name, a title or an address belongs to one entity only
  else out.push(...[...n.keys()].filter((v) => wordy(v) && (p.ents.length <= 3 || n.get(v)! > 1 || /^[a-z][a-z_ -]*$/.test(v))).sort((a, b) => n.get(b)! - n.get(a)!));
  return once([...out.filter((x) => !EVERY.includes(x)), ...EVERY]);
}

function attrValues(a: string, p: Pool): string[] {
  const vals = (l: HassEntity[]) => l.flatMap((x) => { const v = x.attributes[a]; return v === undefined || v === null ? [] : (Array.isArray(v) ? v : [v]).filter((y) => y !== null && typeof y !== 'object').map(String); });
  const lists = p.ents.flatMap((x) => (LISTS[a] && Array.isArray(x.attributes[LISTS[a]]) ? x.attributes[LISTS[a]].map(String) : []));
  const now = vals(p.ents); if (p.picked) return once([...now, ...lists]);
  if (secretAttr(a)) return [];
  const words = [...count(now.filter(wordy))].sort((x, y) => y[1] - x[1]).map(([v]) => v); const nums = [...new Set(now.filter((x) => toNum(x) !== null))].sort((x, y) => Number(x) - Number(y));
  return once([...lists, ...words, ...(nums.length <= 12 ? nums : [])]);
}

/** the values offered for a condition: list is what fits the rule, rest is everything else there is, found by typing */
export function suggest(c: Condition, rule: Condition[], hass: HomeAssistant | undefined, ownId?: string, field: string = c.field): { list: string[]; rest: string[]; pool?: Pool } {
  if (!hass) return { list: [], rest: [] };
  const p = poolOf(c, rule, hass, ownId);
  if (field === 'state') return { list: states(hass, p), rest: [], pool: p };
  if (field === 'attribute') return { list: c.attribute ? attrValues(c.attribute, p) : [], rest: [], pool: p };
  const st = Object.values(hass.states); const abc = (l: (string | undefined)[]) => once(l.filter(Boolean).map(String).sort((a, b) => a.localeCompare(b)));
  // how a field reads an entity, and everything there is of it
  const reg = (id: string) => hass.entities?.[id]; const dev = (id: string) => { const d = reg(id)?.device_id; return d ? hass.devices?.[d] : undefined; }; const area = (id: string) => { const a = reg(id)?.area_id || dev(id)?.area_id; return a ? hass.areas?.[a] : undefined; };
  const lb = labelsOf(hass); const lname = (l: { name: string; label_id: string }) => (hass.labels ? l.name : l.label_id);
  const read: Record<string, [(x: HassEntity) => (string | undefined)[], () => (string | undefined)[]]> = {
    domain: [(x) => [domOf(x.entity_id)], () => st.map((x) => domOf(x.entity_id))],
    device_class: [(x) => [x.attributes.device_class], () => st.map((x) => x.attributes.device_class)],
    area: [(x) => [area(x.entity_id)?.name], () => Object.values(hass.areas ?? {}).map((a) => a.name)],
    floor: [(x) => { const f = area(x.entity_id)?.floor_id; return [f ? hass.floors?.[f]?.name : undefined]; }, () => Object.values(hass.floors ?? {}).map((a) => a.name)],
    label: [(x) => (reg(x.entity_id)?.labels ?? []).map((l) => (lb[l] ? lname(lb[l] as any) : l)), () => Object.values(lb).map((l) => lname(l as any))],
    entity_id: [(x) => [x.entity_id], () => st.map((x) => x.entity_id)],
    name: [(x) => [x.attributes.friendly_name], () => st.map((x) => x.attributes.friendly_name)],
    device: [(x) => { const d = dev(x.entity_id); return [d?.name_by_user || d?.name || undefined]; }, () => Object.values(hass.devices ?? {}).map((d) => d.name_by_user || d.name || undefined)],
    attributes: [(x) => Object.keys(x.attributes), () => st.flatMap((x) => Object.keys(x.attributes))],
  };
  const r = read[field]; if (!r) return { list: [], rest: [], pool: p };
  const all = abc(r[1]()); if (!p.narrow) return { list: all, rest: [], pool: p };
  const fit = abc(p.ents.flatMap(r[0])); if (!fit.length) return { list: all, rest: [], pool: p };
  const has = new Set(fit.map((x) => x.toLowerCase())); return { list: fit, rest: all.filter((x) => !has.has(x.toLowerCase())), pool: p };
}

/** the type a state is best known from. On and off belong to too many to say */
export function homeOf(hass: HomeAssistant | undefined, v: string, among?: string[]): string | undefined {
  if (!hass || (!among?.length && (ON.includes(v) || EVERY.includes(v)))) return undefined;
  const l = among?.length ? among : Object.keys(STATES); return l.find((d) => STATES[d]?.includes(v) && Object.keys(hass.states).some((id) => id.startsWith(`${d}.`)));
}
/** an entity as it would look in that state, for its icon */
export function asState(hass: HomeAssistant, v: string, p?: Pool, d?: string): HassEntity | undefined {
  const fits = (x: HassEntity) => !d || domOf(x.entity_id) === d; const so = p?.ents.find((x) => x.state === v && fits(x)) ?? p?.ents.find(fits) ?? (d ? Object.values(hass.states).find(fits) : undefined); if (!so) return undefined;
  const { icon: _i, entity_picture: _p, entity_picture_local: _l, ...attributes } = so.attributes; return { ...so, state: v, attributes };
}
