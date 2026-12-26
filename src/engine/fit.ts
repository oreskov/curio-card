/* Turning on and off with what each entity can. Home Assistant refuses an action the entity does not support, and then
   nothing happens at all: a player without a power button plays on. So it is stopped or paused instead, and what cannot
   be turned off in any way is left out. Where Home Assistant can do it as it stands, nothing is changed. */
import type { ActionConfig, HassEntity, HomeAssistant } from '../types';

export interface Call { domain: string; service: string; data: Record<string, unknown> & { entity_id: string[] } }
/** a feature the entity must have, the service, and what goes with it. The first that fits is used */
type Way = [bit: number, service: string, data?: Record<string, unknown>];
const WAYS: Record<string, { off: Way[]; on: Way[] }> = {
  // stopping comes before pausing: a paused player is still waiting, and Music Assistant keeps the queue and the place when it stops
  media_player: { off: [[256, 'turn_off'], [4096, 'media_stop'], [1, 'media_pause']], on: [[128, 'turn_on'], [16384, 'media_play']] },
  fan: { off: [[16, 'turn_off']], on: [[32, 'turn_on']] },
  siren: { off: [[2, 'turn_off']], on: [[1, 'turn_on']] },
  camera: { off: [[1, 'turn_off']], on: [[1, 'turn_on']] },
  climate: { off: [[128, 'turn_off']], on: [[256, 'turn_on']] },
  water_heater: { off: [[8, 'turn_off']], on: [[8, 'turn_on']] },
  cover: { off: [[2, 'close_cover'], [4, 'set_cover_position', { position: 0 }]], on: [[1, 'open_cover'], [4, 'set_cover_position', { position: 100 }]] },
  valve: { off: [[2, 'close_valve'], [4, 'set_valve_position', { position: 0 }]], on: [[1, 'open_valve'], [4, 'set_valve_position', { position: 100 }]] },
  vacuum: { off: [[16, 'return_to_base'], [8, 'stop'], [4, 'pause']], on: [[8192, 'start']] },
  lawn_mower: { off: [[4, 'dock'], [2, 'pause']], on: [[1, 'start_mowing']] },
};
/** the service that turns it on or off as Home Assistant would */
const plain = (d: string, on: boolean) => (d === 'cover' || d === 'valve' ? `${on ? 'open' : 'close'}_${d}` : on ? 'turn_on' : 'turn_off');
/** the kinds where turn_on and turn_off are services of their own */
const POWER = new Set(['media_player', 'fan', 'siren', 'camera', 'climate', 'water_heater']);
const dom = (id: string) => id.split('.')[0];
/** as Home Assistant sees it. A robot and a player without a power button are on while they do something, so an idle one is started */
const isOn = (so: HassEntity) => { const d = dom(so.entity_id); const f = so.attributes.supported_features;
  if (d === 'vacuum') return so.state === 'cleaning' || so.state === 'returning';
  if (d === 'lawn_mower') return so.state === 'mowing' || so.state === 'returning';
  if (d === 'media_player' && f !== undefined && f !== null && !(Number(f) & 256)) return ['playing', 'buffering', 'on'].includes(so.state);
  return !['off', 'closed', 'locked'].includes(so.state); };
/** before 2024.8 a fan or a thermostat did not say whether it could be turned off, so there it is taken as able to */
const says = (hass: HomeAssistant, d: string) => { if (d !== 'fan' && d !== 'climate') return true; const v = /^(\d+)\.(\d+)/.exec(String((hass as any).config?.version ?? '')); return !v || +v[1] * 100 + +v[2] >= 202408; };

/** how to turn it on or off. as is: Home Assistant does it itself. Nothing: it cannot be done */
function wayOf(hass: HomeAssistant, id: string, on: boolean): 'as is' | { service: string; data?: Record<string, unknown> } | undefined {
  const d = dom(id); const so = hass.states[id]; const w = WAYS[d]; const f = so?.attributes.supported_features;
  if (!w || f === undefined || f === null || !says(hass, d)) return 'as is';
  const x = w[on ? 'on' : 'off'].find(([bit]) => Number(f) & bit);
  if (x) return x[1] === plain(d, on) ? 'as is' : { service: x[1], data: x[2] };
  const a = so.attributes;
  if (d === 'climate' && Array.isArray(a.hvac_modes)) { const m = (on ? ['heat_cool', 'heat', 'cool'] : ['off']).find((y) => a.hvac_modes.includes(y)); if (m) return { service: 'set_hvac_mode', data: { hvac_mode: m } }; }
  if (d === 'water_heater' && !on && Number(f) & 2 && Array.isArray(a.operation_list) && a.operation_list.includes('off')) return { service: 'set_operation_mode', data: { operation_mode: 'off' } };
  return undefined;
}

/** a group and what is in it, down to the entities themselves */
const members = (hass: HomeAssistant, id: string, seen = new Set<string>()): string[] => {
  if (seen.has(id)) return []; seen.add(id);
  const l = dom(id) === 'group' ? hass.states[id]?.attributes.entity_id : undefined;
  return Array.isArray(l) ? l.flatMap((x: string) => members(hass, x, seen)) : [id];
};

/** the entities sorted by the action each one can take, so one that cannot does not stop the others */
function sorted(hass: HomeAssistant, ids: string[], on: boolean): { own: string[]; calls: Call[]; left: string[] } {
  const own: string[] = [], left: string[] = []; const by = new Map<string, Call>();
  for (const id of ids) {
    const w = wayOf(hass, id, on);
    if (w === 'as is') own.push(id);
    else if (!w) left.push(id);
    else { const k = `${dom(id)}.${w.service}|${JSON.stringify(w.data ?? 0)}`; const c = by.get(k); if (c) c.data.entity_id.push(id); else by.set(k, { domain: dom(id), service: w.service, data: { ...w.data, entity_id: [id] } }); }
  }
  return { own, calls: [...by.values()], left };
}

export const canOff = (hass: HomeAssistant | undefined, id: string): boolean => !hass || wayOf(hass, id, false) !== undefined;

export function offCalls(hass: HomeAssistant, ids: string[]): Call[] {
  const { own, calls } = sorted(hass, ids, false);
  return [...(own.length ? [{ domain: 'homeassistant', service: 'turn_off', data: { entity_id: own } }] : []), ...calls];
}

/** play or pause: Home Assistant wants a player that can do both. Nothing: it can do neither */
function playPause(so: HassEntity | undefined): string | undefined {
  const f = so?.attributes.supported_features; if (f === undefined || f === null || (Number(f) & 16385) === 16385) return 'media_play_pause';
  return so!.state === 'playing' || so!.state === 'buffering' ? (Number(f) & 1 ? 'media_pause' : Number(f) & 4096 ? 'media_stop' : undefined) : Number(f) & 16384 ? 'media_play' : undefined;
}

const list = (v: unknown): string[] => [v].flat().flatMap((x) => (typeof x === 'string' ? x.split(',').map((y) => y.trim()).filter(Boolean) : []));

/** the action as the entities can take it: most often the same one. It may take several, and what cannot be done at all opens the details.
    own: the entity it belongs to */
export function fitAction(hass: HomeAssistant | undefined, action: ActionConfig, own?: string): ActionConfig[] {
  const a: any = action; if (!hass || !a) return [action];
  let ids: string[]; let verb: string; let only: string | undefined;
  if (a.action === 'toggle') { ids = list(a.entity ?? own).slice(0, 1); verb = 'toggle'; }
  else if (a.action === 'perform-action' || a.action === 'call-service') {
    const [d, s] = String(a.perform_action ?? a.service ?? '').split('.');
    if (!(d === 'media_player' && s === 'media_play_pause') && !((s === 'turn_off' || s === 'toggle') && (d === 'homeassistant' || POWER.has(d)))) return [action];
    // a room, a device and so on: there Home Assistant passes over what cannot by itself. More data than who: it is meant just so
    const data = a.data ?? a.service_data ?? {}; const t = a.target ?? {};
    if (Object.keys(t).some((k) => k !== 'entity_id' && list(t[k]).length) || Object.keys(data).some((k) => k !== 'entity_id')) return [action];
    ids = [...new Set([...list(t.entity_id), ...list(data.entity_id)])]; verb = s; only = d === 'homeassistant' ? undefined : d;
  } else return [action];
  if (!ids.length || ids.some((id) => !hass.states[id] || (only && dom(id) !== only))) return [action];
  const { action: _a, entity: _e, perform_action: _p, service: _s, target: _t, data: _d, service_data: _sd, ...rest } = a;
  const send = (domain: string, service: string, l: string[], data?: Record<string, unknown>) => ({ ...rest, action: 'perform-action', perform_action: `${domain}.${service}`, target: { entity_id: l.length === 1 ? l[0] : l }, ...(data ? { data } : {}) }) as ActionConfig;
  const out: ActionConfig[] = []; let same = true;
  if (verb === 'media_play_pause') {
    const by = new Map<string, string[]>();
    for (const id of ids) { const s = playPause(hass.states[id]); if (s !== verb) same = false; if (s) by.set(s, [...(by.get(s) ?? []), id]); }
    by.forEach((l, s) => out.push(send('media_player', s, l)));
  } else for (const on of [false, true]) {
    // a group goes one way for all that is in it
    const mine = ids.filter((id) => (verb === 'turn_off' ? !on : isOn(hass.states[id]) !== on));
    // what Home Assistant passes over in a group, such as a cover or a robot, stays as it is here too
    const reach = [...new Set(mine.flatMap((id) => { const l = members(hass, id); return verb === 'turn_off' || dom(id) === 'group' ? l.filter((x) => !WAYS[dom(x)] || POWER.has(dom(x))) : l; }))];
    const { own: asIs, calls, left } = sorted(hass, reach, on);
    if (calls.length || left.length) same = false;
    // Home Assistant only turns a player or a siren around when it can do both
    if (verb === 'toggle' && a.action !== 'toggle' && asIs.some((id) => wayOf(hass, id, !on) !== 'as is')) same = false;
    const by = new Map<string, string[]>(); asIs.forEach((id) => { const d = dom(id); const k = WAYS[d] ? `${d}.${plain(d, on)}` : `homeassistant.${on ? 'turn_on' : 'turn_off'}`; by.set(k, [...(by.get(k) ?? []), id]); });
    by.forEach((l, k) => out.push(send(k.split('.')[0], k.split('.')[1], l)));
    calls.forEach((c) => { const { entity_id, ...data } = c.data; out.push(send(c.domain, c.service, entity_id, Object.keys(data).length ? data : undefined)); });
  }
  if (same) return [action];
  if (!out.length) return [{ action: 'more-info', entity: ids[0] } as ActionConfig];
  // one question is asked, not one for each
  return a.confirmation && out.length > 1 ? [action] : out;
}
