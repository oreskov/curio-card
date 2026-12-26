/* What a rule's value field offers: it follows the rest of the rule, says each thing once, and never puts the house's
   times, addresses, codes and names on show. */
import { suggest, wordy, secretAttr } from '../src/editor/suggest';
import type { Condition } from '../src/types';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; messages.push(m); } };
  const eq = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);
  const states: any = {}, entities: any = {};
  const set = (id: string, state: string, attributes: any = {}, area_id?: string) => { states[id] = { entity_id: id, state, attributes: { friendly_name: id.split('.')[1], ...attributes }, last_changed: '', last_updated: '' }; entities[id] = { area_id }; };
  set('media_player.stue', 'playing', { source: 'Radio', source_list: ['Radio', 'TV'] }, 'stue'); set('media_player.kontor', 'standby', {}, 'kontor'); set('media_player.gang', 'unavailable', {}, 'stue');
  const ugly = ['2026-12-23T03:00:00+00:00', '03:15', '0:12:41', '192.0.2.17', '2001:db8::1', '00:00:5E:00:53:01', '00-00-5E-00-53-01', '2.4.1', 'v2.4.1', '--', '-', 'https://example.com', 'anna@example.com', 'router.example.lan', '55.10, 12.20', 'a1b2c3d4e5f6', 'Testvej 1234', '', 'B827', 'None'];
  ugly.forEach((v, i) => set(`sensor.u${i}`, v, {}, 'stue')); set('sensor.netnavn', 'Annas net', {}, 'stue'); set('sensor.sang', 'En lille sang', {}, 'stue');
  set('sensor.mode', 'Idle', { device_class: 'enum', options: ['Idle', 'full_power'] }, 'stue'); set('sensor.trin', 'rinsing', {}, 'kontor'); set('sensor.t', '21.4', { device_class: 'temperature' }, 'stue');
  set('light.a', 'on', { effect: 'Rolig', effect_list: ['Rolig', 'Fest'] }, 'stue'); set('climate.a', 'heat', { hvac_modes: ['off', 'heat'] }, 'stue'); set('person.anna', 'home', { latitude: 1.5, entity_picture: '/api/x?token=1' }); set('zone.home', '1', { friendly_name: 'Hjem' }); set('zone.w', '0', { friendly_name: 'Arbejde' });
  set('input_text.n', 'husk', {}, 'stue'); set('button.b', '2026-12-23T03:00:00+00:00', {}, 'stue'); set('binary_sensor.d', 'off', { device_class: 'door' }, 'kontor'); set('vacuum.r', 'docked');
  const hass: any = { states, entities, devices: {}, areas: { stue: { area_id: 'stue', name: 'Stue' }, kontor: { area_id: 'kontor', name: 'Kontor' }, tom: { area_id: 'tom', name: 'Tom' } }, floors: {}, labels: {} };
  const D = (value: string, operator = 'is'): Condition => ({ field: 'domain', operator, value }); const S = (o: any = {}): Condition => ({ field: 'state', operator: 'is', value: '', ...o });
  const L = (c: Condition, ...rest: Condition[]) => suggest(c, [...rest, c], hass).list; const end = ['unavailable', 'unknown'];
  const mp = ['playing', 'paused', 'idle', 'buffering', 'on', 'off', 'standby', ...end];
  eq(L(S(), D('media_player')), mp, 'what a media player can be'); eq(L(S(), D('media_player', 'in')), mp, 'is one of, with one type');
  eq(L(S({ operator: 'in', value: 'playing, paused' }), D('media_player'), { field: 'name', operator: 'contains', value: 'stue' }), mp.filter((x) => x !== 'standby'), 'a type and a name');
  eq(L(S(), D('media_player'), { field: 'name', operator: 'contains', value: 'findes ikke' }), mp, 'nothing fits the name: still the type'); eq(L(S(), D('lawn_mower')), ['mowing', 'docked', 'returning', 'paused', 'error', ...end], 'a type the house has none of');
  const free = L(S()); ok(free.includes('playing') && free.includes('docked') && !free.includes('Idle') && free.filter((x) => x.toLowerCase() === 'idle').length === 1, 'without a rule: known states, each once'); const all = [...free, ...L(S(), D('sensor')), ...L(S(), { field: 'area', operator: 'is', value: 'Stue' })];
  eq(all.filter((x) => ugly.includes(x) || ['Annas net', 'En lille sang', 'husk', '21.4'].includes(x)), [], 'nothing private, no times, no numbers'); ok(L(S(), D('sensor')).includes('rinsing') && L(S(), D('sensor')).includes('full_power'), 'the words sensors use');
  eq(L(S(), D('climate')), ['off', 'heat', ...end], 'the modes it has'); eq(L(S(), D('person')), ['home', 'not_home', 'Arbejde', ...end], 'the places a person can be'); eq(L(S(), { field: 'area', operator: 'is', value: 'Kontor' }).slice(0, 7).includes('playing'), true, 'by area');
  eq(L(S({ entity: 'media_player.*', match: 'any' }), D('light')), mp, 'another entity by a pattern'); eq(L(S({ entity: 'vacuum.r' })), ['cleaning', 'docked', 'returning', 'paused', 'idle', 'error', ...end], 'one other entity'); eq(L(S({ entity: 'sensor.u1' })), ['03:15', ...end], 'an entity that was chosen says what it says');
  eq(suggest(S(), [S()], hass, 'light.a').list, ['on', 'off', ...end], 'an entity of its own'); eq(L(S(), S({ value: 'playing' })), free, 'another state in the same rule does not narrow it');
  const A = (attribute: string, o: any = {}): Condition => ({ field: 'attribute', attribute, operator: 'is', value: '', ...o }); eq(L(A('source'), D('media_player')), ['Radio', 'TV'], 'attribute values with its list'); eq(L(A('effect')), ['Rolig', 'Fest'], 'attribute without a type'); eq(L(A('latitude')), [], 'a location is not put on show'); eq(L(A('entity_picture'), D('person')), [], 'nor a picture with a token');
  eq(suggest(A(''), [D('light')], hass, undefined, 'attributes').list, ['effect', 'effect_list', 'friendly_name'], 'the attributes a light has'); ok(suggest(A(''), [D('light')], hass, undefined, 'attributes').rest.includes('source'), 'and the others by typing');
  const F = (field: string): Condition => ({ field, operator: 'is', value: '' });
  eq(suggest(F('area'), [D('media_player')], hass), { list: ['Kontor', 'Stue'], rest: ['Tom'], pool: suggest(F('area'), [D('media_player')], hass).pool }, 'areas with one, the rest by typing'); eq(L(F('device_class'), D('binary_sensor')), ['door'], 'kinds of a type'); eq(L(F('entity_id'), D('light')), ['light.a'], 'entities'); eq(L(F('name'), D('vacuum')), ['r'], 'names'); ok(L(F('entity_id')).length === Object.keys(states).length, 'every entity without a rule');
  eq(['playing', 'full_power', 'Fuld kraft', 'Klar til brug', 'På pause', 'clear-night', 'trin 2'].filter((x) => !wordy(x)), [], 'words'); ok(secretAttr('access_token') && secretAttr('ip_address') && secretAttr('gps_accuracy') && !secretAttr('description') && !secretAttr('source') && !secretAttr('hvac_action'), 'private attributes');
  return { passed, failed, messages };
}
