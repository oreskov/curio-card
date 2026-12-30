import { foretell, foretold, onNow, turnedBy, turnedOn } from '../src/engine/target';
import { btnsOf, canTell, pressedOf, showOf } from '../src/buttons';

/* A button without an entity of its own shows how what it turns on and off is. */
export async function run() {
  let passed = 0, failed = 0; const messages: string[] = [];
  const eq = (name: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${name}: ${JSON.stringify(a)} is not ${JSON.stringify(b)}`); } };
  const st = (id: string, state: string) => [id, { entity_id: id, state, attributes: { friendly_name: id } }];
  const hass: any = { language: 'en', states: Object.fromEntries([st('switch.a', 'on'), st('switch.b', 'off'), st('switch.dead', 'unavailable'), st('light.a', 'off'), st('light.b', 'on'), st('light.hid', 'on'), st('script.s', 'off'), st('cover.c', 'open'), st('lock.l', 'locked'), st('media_player.m', 'playing'), st('sensor.t', '21'), st('scene.x', 'unknown')]),
    entities: { 'light.a': { entity_id: 'light.a', area_id: 'r1' }, 'light.b': { entity_id: 'light.b', device_id: 'd1' }, 'light.hid': { entity_id: 'light.hid', area_id: 'r1', hidden: true }, 'switch.a': { entity_id: 'switch.a', area_id: 'r1', labels: ['x'] }, 'switch.b': { entity_id: 'switch.b', area_id: 'r1', entity_category: 'config', labels: ['x'] } },
    devices: { d1: { id: 'd1', area_id: 'r2' } }, areas: { r1: { area_id: 'r1', name: '1', floor_id: 'f' }, r2: { area_id: 'r2', name: '2', floor_id: 'f' } } };
  const act = (s: string, target?: any, data?: any): any => ({ action: 'perform-action', perform_action: s, target, data });
  const on = (a: any, own?: string) => turnedOn(hass, a, own)?.on;
  eq('one that is on', on(act('switch.toggle', { entity_id: 'switch.a' })), true);
  eq('one that is off', on(act('switch.toggle', { entity_id: 'switch.b' })), false);
  eq('the old name of an action', on({ action: 'call-service', service: 'switch.turn_on', service_data: { entity_id: 'switch.a' } }), true);
  eq('several, one is on', on(act('homeassistant.toggle', { entity_id: ['switch.b', 'light.b'] })), true);
  eq('several, none is on', on(act('homeassistant.turn_off', { entity_id: 'switch.b, light.a' })), false);
  eq('cannot be reached', on(act('switch.toggle', { entity_id: 'switch.dead' })), undefined);
  eq('is not there', on(act('switch.toggle', { entity_id: 'switch.none' })), undefined);
  eq('a script', on(act('script.turn_on', { entity_id: 'script.s' })), undefined);
  eq('a script by name', on(act('script.s')), undefined);
  eq('a scene', on(act('scene.turn_on', { entity_id: 'scene.x' })), undefined);
  eq('another action on something with a state', on(act('media_player.media_next_track', { entity_id: 'media_player.m' })), undefined);
  eq('a page', on({ action: 'navigate', navigation_path: '/x' }), undefined);
  eq('details', on({ action: 'more-info', entity: 'light.b' }), undefined);
  eq('play', on(act('media_player.media_play_pause', { entity_id: 'media_player.m' })), true);
  eq('a cover', on(act('cover.toggle', { entity_id: 'cover.c' })), true);
  eq('a lock', on(act('lock.unlock', { entity_id: 'lock.l' })), false);
  eq('toggle with an entity', on({ action: 'toggle', entity: 'light.b' }), true);
  eq('toggle on the element', on({ action: 'toggle' }, 'light.b'), true);
  eq('toggle on a sensor', on({ action: 'toggle' }, 'sensor.t'), undefined);
  eq('toggle on nothing', on({ action: 'toggle' }), undefined);
  eq('current', on(act('light.toggle', { entity_id: 'current' }), 'light.b'), true);
  eq('current in the data', on(act('homeassistant.toggle', undefined, { entity_id: 'current' }), 'light.a'), false);
  eq('no target goes to the element', on(act('light.toggle'), 'light.b'), true);
  eq('no target of another kind', on(act('light.toggle'), 'switch.a'), undefined);
  eq('a room', turnedBy(hass, act('light.turn_on', { area_id: 'r1' })), ['light.a']);
  eq('a room through the device', turnedBy(hass, act('light.turn_on', { area_id: 'r2' })), ['light.b']);
  eq('a device', turnedBy(hass, act('light.turn_on', { device_id: 'd1' })), ['light.b']);
  eq('a floor, every kind', turnedBy(hass, act('homeassistant.turn_off', { floor_id: 'f' })), ['light.a', 'light.b', 'switch.a']);
  eq('a label takes settings along', turnedBy(hass, act('switch.toggle', { label_id: 'x' })), ['switch.a', 'switch.b']);
  eq('all', turnedBy(hass, act('light.turn_off', { entity_id: 'all' })), ['light.a', 'light.b', 'light.hid']);
  const me = { id: 'u', name: 'U' }; const one = (b: any) => btnsOf(hass, [b], me, 'k')[0];
  const b = one({ name: 'TV', tap_action: act('switch.toggle', { entity_id: 'switch.a' }) });
  eq('the button is lit, with a state', [b.on, b.e, b.state, pressedOf(hass, b)], [true, '', 'on', 'true']);
  eq('a chosen entity wins', one({ entity: 'light.a', tap_action: act('switch.toggle', { entity_id: 'switch.a' }) }).on, false);
  eq('a button that runs a script has none', [one({ name: 'S', tap_action: act('script.s') }).on, pressedOf(hass, one({ name: 'S', tap_action: act('script.s') }))], [false, undefined]);
  eq('what a button shows: its own choice, else the shared one', [showOf({ show: 'icon' }, 'both'), showOf({ show: 'text' }, 'icon'), showOf({}, 'icon'), showOf(undefined, 'both'), showOf({ show: 'name' }, 'both')], ['icon', 'text', 'icon', 'both', 'both']);
  eq('which buttons have a state to show', [canTell(hass, { entity: 'light.a' }), canTell(hass, { entity: 'scene.x' }), canTell(hass, { tap_action: act('switch.toggle', { entity_id: 'switch.a' }) }), canTell(hass, { tap_action: act('script.s') }), canTell(hass, {})], [true, false, true, false, false]);
  // a press shows before Home Assistant has answered, and the answer always wins
  const house = (l: Record<string, string>): any => ({ language: 'en', states: Object.fromEntries(Object.entries(l).map(([id, s]) => st(id, s))) });
  const now = Date.now; const wait = globalThis.setTimeout; let at = 1e6, drawn = 0; const later: (() => void)[] = [];
  Date.now = () => at; (globalThis as any).setTimeout = (f: () => void) => { later.push(f); return 0; };
  try {
    const h = house({ 'light.p': 'on', 'light.q': 'off', 'lock.p': 'locked', 'cover.p': 'open', 'light.dead': 'unavailable' }); const draw = () => { drawn++; };
    const press = (a: any, own?: string) => foretell(h, a, own, draw); const p = act('light.toggle', { entity_id: 'light.p' });
    press(p); eq('off at once', [turnedOn(h, p)?.on, btnsOf(h, [{ entity: 'light.p' }], { id: 'u', name: 'U' } as any, 'k')[0].on, drawn], [false, false, 1]);
    press(p); eq('pressed again before the answer', turnedOn(h, p)?.on, true); press(p);
    eq('another one is left alone', foretold(h.states['light.q']), undefined);
    eq('the answer', [foretold({ ...h.states['light.p'], state: 'off' }), foretold(h.states['light.p'])], [undefined, undefined]);
    press(p); at += 2100; later.forEach((f) => f()); eq('no answer: back to how it is', [turnedOn(h, p)?.on, onNow(h.states['light.p'])], [true, true]);
    press({ action: 'toggle' }, 'light.q'); eq('the element itself', foretold(h.states['light.q']), true); at += 2100;
    press(act('light.turn_off', { entity_id: ['light.p', 'light.q'] })); eq('off for two', turnedOn(h, act('light.turn_off', { entity_id: ['light.p', 'light.q'] }))?.on, false); at += 2100;
    drawn = 0; for (const a of [act('lock.unlock', { entity_id: 'lock.p' }), act('cover.toggle', { entity_id: 'cover.p' }), act('light.toggle', { entity_id: 'light.dead' }), act('script.x'), { action: 'navigate', navigation_path: '/x' }]) press(a);
    eq('a lock, a cover and a script speak for themselves', [foretold(h.states['lock.p']), foretold(h.states['cover.p']), foretold(h.states['light.dead']), drawn], [undefined, undefined, undefined, 0]);
  } finally { Date.now = now; globalThis.setTimeout = wait; }
  return { passed, failed, messages };
}
