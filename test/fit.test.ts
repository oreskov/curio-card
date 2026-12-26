/* Turning on and off with what each entity can: players without a power button, mixed lists, groups and buttons. */
import { canOff, fitAction, offCalls } from '../src/engine/fit';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  const states: any = {}; const add = (id: string, state: string, f?: number, a: any = {}) => { states[id] = { entity_id: id, state, attributes: { ...(f === undefined ? {} : { supported_features: f }), ...a } }; };
  const P = 'media_player.';
  add(P + 'tv', 'playing', 256 | 128 | 16385 | 4096); add(P + 'mass', 'playing', 16385 | 4096); add(P + 'mass2', 'playing', 16385 | 4096); add(P + 'pause', 'playing', 16385); add(P + 'none', 'playing', 4); add(P + 'old', 'playing');
  add(P + 'idle', 'idle', 16385 | 4096); add(P + 'wake', 'off', 128 | 16385); add(P + 'stream', 'playing', 16384 | 4096); add(P + 'show', 'playing', 131072);
  add('light.a', 'on', 44); add('switch.a', 'on'); add('fan.a', 'on', 49); add('fan.fixed', 'on', 1); add('siren.s', 'on', 1);
  add('climate.full', 'heat', 385); add('climate.modes', 'heat', 1, { hvac_modes: ['off', 'heat'] }); add('climate.offm', 'off', 1, { hvac_modes: ['off', 'cool', 'heat'] }); add('climate.never', 'heat', 1, { hvac_modes: ['heat'] });
  add('water_heater.w', 'eco', 3, { operation_list: ['eco', 'off'] }); add('vacuum.v', 'cleaning', 8192 | 16 | 4); add('vacuum.d', 'docked', 8192 | 16); add('cover.c', 'open', 3); add('cover.p', 'open', 4); add('lawn_mower.m', 'mowing', 7);
  add('group.g', 'on', undefined, { entity_id: ['light.a', P + 'mass', 'cover.c', 'vacuum.v'] }); add('group.ok', 'on', undefined, { entity_id: ['light.a', 'group.in'] }); add('group.in', 'on', undefined, { entity_id: ['switch.a', 'group.ok'] });
  const hass: any = { states, config: { version: '2026.12.3' } };
  const off = (l: string[], h = hass) => offCalls(h, l).map((c) => `${c.domain}.${c.service} ${c.data.entity_id.join()}`);
  // turn off all
  eq(off([P + 'mass']), [`media_player.media_stop ${P}mass`], 'a player without a power button is stopped');
  eq(off([P + 'pause']), [`media_player.media_pause ${P}pause`], 'or paused');
  eq(off(['light.a', P + 'tv', P + 'mass', 'switch.a', P + 'pause', 'fan.a', P + 'mass2', P + 'none', 'fan.fixed']), [`homeassistant.turn_off light.a,${P}tv,switch.a,fan.a`, `media_player.media_stop ${P}mass,${P}mass2`, `media_player.media_pause ${P}pause`], 'mixed: each with what it can, and what cannot is left out');
  eq(off([P + 'old', 'light.a']), [`homeassistant.turn_off ${P}old,light.a`], 'one that does not say what it can: as before');
  eq(off([]), [], 'nothing on');
  eq([P + 'mass', P + 'none', 'fan.fixed', 'siren.s', 'light.a', P + 'show'].map((x) => canOff(hass, x)), [true, false, false, false, true, false], 'can it be turned off');
  eq(off(['fan.fixed'], { ...hass, config: { version: '2024.6.1' } }), ['homeassistant.turn_off fan.fixed'], 'an older Home Assistant did not say it for fans');
  // the actions of a button and a tap
  const say = (a: any, own?: string) => fitAction(hass, a, own).map((x: any) => (x === a ? 'same' : x.action === 'more-info' ? `more ${x.entity}` : `${x.perform_action} ${[x.target.entity_id].flat().join()}${x.data ? ' ' + JSON.stringify(x.data) : ''}`));
  const tg = (id: string) => say({ action: 'toggle' }, id);
  for (const id of ['light.a', 'switch.a', P + 'tv', P + 'old', 'fan.a', 'climate.full', 'cover.c', 'group.ok', P + 'gone']) eq(tg(id), ['same'], `toggle, unchanged: ${id}`);
  eq(tg(P + 'mass'), [`media_player.media_stop ${P}mass`], 'toggle: playing'); eq(tg(P + 'idle'), [`media_player.media_play ${P}idle`], 'toggle: idle');
  eq(say({ action: 'toggle', entity: P + 'mass' }, 'light.a'), [`media_player.media_stop ${P}mass`], 'the entity of the action comes first');
  eq(tg('fan.fixed'), ['more fan.fixed'], 'toggle: cannot, so the details'); eq(tg('climate.never'), ['more climate.never'], 'a thermostat that cannot');
  eq(tg('climate.modes'), ['climate.set_hvac_mode climate.modes {"hvac_mode":"off"}'], 'a thermostat with off among its modes'); eq(tg('climate.offm'), ['climate.set_hvac_mode climate.offm {"hvac_mode":"heat"}'], 'and on again');
  eq(tg('water_heater.w'), ['water_heater.set_operation_mode water_heater.w {"operation_mode":"off"}'], 'a water heater');
  eq([tg('vacuum.v'), tg('vacuum.d'), tg('lawn_mower.m'), tg('cover.p')].flat(), ['vacuum.return_to_base vacuum.v', 'vacuum.start vacuum.d', 'lawn_mower.dock lawn_mower.m', 'cover.set_cover_position cover.p {"position":0}'], 'robots and a cover with only a position');
  eq(tg('group.g'), ['homeassistant.turn_off light.a', `media_player.media_stop ${P}mass`], 'a group: covers and robots are not touched, just as in Home Assistant');
  const pa = (s: string, id: any, more: any = {}) => say({ action: 'perform-action', perform_action: s, target: { entity_id: id }, ...more });
  eq(pa('homeassistant.toggle', P + 'wake'), [`media_player.turn_on ${P}wake`], 'a player that can only be turned on');
  eq(pa('media_player.turn_off', [P + 'tv', P + 'mass']), [`media_player.turn_off ${P}tv`, `media_player.media_stop ${P}mass`], 'turn_off on two');
  eq(pa('homeassistant.turn_off', ['light.a', 'cover.c']), ['same'], 'nothing to change');
  eq(pa('media_player.turn_off', P + 'mass', { data: { x: 1 } }), ['same'], 'with data of its own: just so');
  eq(say({ action: 'perform-action', perform_action: 'media_player.turn_off', target: { area_id: 'x', entity_id: P + 'mass' } }), ['same'], 'a room');
  eq(pa('media_player.turn_off', [P + 'tv', P + 'mass'], { confirmation: true }), ['same'], 'one question, never two');
  eq((fitAction(hass, { action: 'toggle', confirmation: { text: 'x' } } as any, P + 'mass')[0] as any).confirmation, { text: 'x' }, 'the question comes along');
  eq([pa('media_player.media_play_pause', P + 'mass'), pa('media_player.media_play_pause', P + 'stream'), pa('media_player.media_play_pause', P + 'none'), pa('light.turn_off', 'light.a'), say({ action: 'navigate' })].flat(), ['same', `media_player.media_stop ${P}stream`, `more ${P}none`, 'same', 'same'], 'play and pause');
  return { passed, failed, messages };
}
