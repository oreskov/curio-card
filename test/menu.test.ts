/* Buttons with a menu: who gets which rows, what a row tells, what a press does, and that nothing else changed. */
import { actOf, btnsOf, withMenus } from '../src/buttons';
import { opensUp, bands, cells, columns, fielded, glowOf, inColumns, ownCorners, perLine, split, staysOpen } from '../src/menu';
import { translator } from '../src/i18n';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; messages.push(m); } };
  const eq = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);
  const so = (entity_id: string, state: string, attributes: object = {}) => [entity_id, { entity_id, state, attributes }];
  const hass: any = { language: 'da', locale: { language: 'da' }, states: Object.fromEntries([
    so('light.a', 'on', { friendly_name: 'A', brightness: 128 }), so('light.b', 'off', { friendly_name: 'B' }), so('light.gone', 'unavailable'), so('switch.s', 'on'), so('cover.c', 'open', { current_position: 60 }), so('scene.film', '2026-12-20T10:00:00'),
    so('media_player.p', 'playing', { volume_level: 0.35 }), so('media_player.off', 'off', { volume_level: 0.8 }), so('sensor.t', '21.4', { device_class: 'temperature', unit_of_measurement: '°C' }), so('sensor.h', '46', { device_class: 'humidity', unit_of_measurement: '%' }), so('sensor.dead', 'unavailable', { device_class: 'humidity' }), so('climate.k', 'heat', { current_temperature: 20.5 }),
  ]), formatEntityState: (x: any) => `${x.state.replace('.', ',')}${x.attributes.unit_of_measurement ? ` ${x.attributes.unit_of_measurement}` : ''}` };
  const alma = { id: 'u1', name: 'Alma' }, viggo = { id: 'u2', name: 'Viggo' };
  const of = (l: any, u = alma) => btnsOf(hass, l, u, 's'); const rows = (m: any[], u = alma) => of([{ name: 'M', menu: m }], u)[0]?.menu ?? [];

  // who
  const m = [{ name: 'alle' }, { name: 'v', for: ['u2'] }, { name: 'ikke a', not_for: ['alma'] }];
  eq([rows(m).map((x) => x.name), rows(m, viggo).map((x) => x.name)], [['alle'], ['alle', 'v', 'ikke a']], 'each sees their own rows');
  eq([of([{ name: 'M', menu: [m[1]] }]).length, of([{ name: 'M', menu: [m[1]] }], viggo).length], [0, 1], 'nobody gets a menu with nothing in it');
  eq(of([{ name: 'M', menu: [] }]).map((x) => x.dead), [true], 'one that is not filled yet stands there and cannot be pressed');
  eq(of([{ name: 'M', for: ['u2'], menu: [{ name: 'x' }] }]).length, 0, 'the menu button has its own who');
  eq(rows([{ name: 'inner', menu: [{ name: 'deep' }] }])[0].menu, undefined, 'one level');
  eq(rows([{ entity: 'light.a', show_if: [{ conditions: [{ field: 'state', operator: 'is', value: 'off' }] }] }]).length, 0, 'show_if in a menu');
  eq(withMenus([{ name: 'a', menu: [{ name: 'b' }, null as any] }, null as any, { name: 'c' }]).map((x) => x.name), ['a', 'b', 'c'], 'withMenus');
  for (const junk of [null, 'x', 5, {}, [null], ['x']]) ok(Array.isArray(of([{ name: 'M', menu: junk }])), `junk ${JSON.stringify(junk)}`);

  // headings and lines
  { const S = (label?: string, o = {}) => ({ type: 'section', ...(label ? { label } : {}), ...o }); const n = (l: any[], u = alma) => rows(l, u).map((x) => (x.head ? `[${x.name}]` : x.name)).join(' ');
    const A = { name: 'a' }, B = { name: 'b' }, V = { name: 'v', for: ['u2'] };
    eq(n([S('Ned'), A, S(), B, { type: 'divider' }, A, S('Op'), B]), '[Ned] a [] b [] a [Op] b', 'as they are written');
    eq([n([S('Ned'), V, S('Op'), A]), n([S('Ned'), V, S('Op'), A], viggo)], ['[Op] a', '[Ned] v [Op] a'], 'no heading over nothing');
    eq([n([S(), A, S('x')]), n([A, S(), S(), B]), n([A, S(), S('x'), B]), n([V, S(), A]), n([S('x', { for: ['u2'] }), A])], ['a', 'a [] b', 'a [x] b', 'a', 'a'], 'first, last, two in a row');
    eq([of([{ name: 'M', menu: [S('x')] }]).map((x) => x.dead), of([{ name: 'M', menu: [S('x'), V] }]).length, of([S('x')]).length], [[true], 0, 0], 'only headings'); }

  // light and level
  eq(of([{ menu: [{ entity: 'light.b' }] }, { menu: [{ entity: 'light.a' }] }, { menu_lit: false, menu: [{ entity: 'light.a' }] }]).map((x) => x.on), [false, true, false], 'lights up');
  eq(rows(['light.a', 'light.b', 'light.gone', 'switch.s', 'cover.c', 'media_player.p', 'media_player.off', 'scene.film'].map((entity) => ({ entity }))).map((x) => x.lv), [50, 0, null, 100, 60, 35, 0, null], 'levels');

  // what a row tells
  const v = (values: any, more: object = {}) => { const x: any = rows([{ entity: 'light.a', values, ...more }])[0]; return { ...x, ...(x.vals ? { vals: x.vals.map(({ n: _n, ...c }: any) => c) } : {}) }; };
  eq(v(['sensor.t', 'sensor.h']).vals, [{ k: 'temperature', v: '21,4°' }, { k: 'humidity', v: '46 %' }], 'values');
  eq([v(['climate.k']).vals, v(['sensor.dead']).vals, v(['sensor.nope']).vals, v([]).vals, v('sensor.t').vals?.length, v(['sensor.t', 'sensor.h', 'light.a']).vals?.length], [[{ k: 'temperature', v: '20,5°' }], [{ k: 'humidity', v: '–' }], undefined, undefined, 1, 2], 'odd values');
  // two of a kind, such as the heat in two bathrooms, share a column in the order they were chosen
  const two: any = rows([{ entity: 'light.a', values: ['climate.k', 'sensor.t'] }])[0];
  eq([two.vals.map((x: any) => x.n), columns([two]), inColumns(cells(two), ['humidity', 'temperature']).map((l) => l.map((x) => x.v))], [['climate.k', 'sensor.t'], ['temperature'], [[], ['20,5°', '21,4°']]], 'two of the same kind');
  eq([undefined, null, '', 'x', -1, 0, '0', 12, 99].map((menu_radius) => ownCorners({ b: { menu_radius } } as any)), [undefined, undefined, undefined, undefined, undefined, 0, 0, 12, 40], 'corners');
  eq([cells(v([])), cells(v(['sensor.t'])).map((c) => c.k), cells(v(['sensor.t'], { state: true })).map((c) => c.k), cells(v([], { state: false }))], [[{ k: 'state', v: '50 %' }], ['temperature'], ['state', 'temperature'], []], 'state only where there is nothing else, or when it is chosen');
  // a card that is out: the word when the row says nothing else, and the light always, unless the state is turned off
  { const c = (o: object, on = true) => cells({ b: {}, state: '', card: { on, say: on ? 'Vist' : 'Skjult' }, ...o } as any); const vals = [{ k: 'temperature', v: '21°' }];
    eq([c({}), c({}, false), c({ state: 'I dok' }), c({ state: 'I dok' }, false), c({ vals }), c({ vals }, false), c({ b: { state: false } })],
      [[{ k: 'state', v: 'Vist', out: 'Vist' }], [{ k: 'state', v: 'Skjult' }], [{ k: 'state', v: 'I dok', out: 'Vist' }], [{ k: 'state', v: 'I dok' }], [{ k: 'state', v: '', out: 'Vist' }, ...vals], vals, []], 'a card that is out or away'); }
  const both = v(['sensor.t', 'sensor.h']), t = v(['sensor.t']), h = v(['sensor.h']), none = v([]);
  eq([columns([both, t, none]), columns([both, h, h]), columns([both, both]), columns([none]), columns([t, h])], [['humidity', 'temperature'], ['temperature', 'humidity'], ['humidity', 'temperature'], [], ['humidity', 'temperature']], 'the most common stands at the edge');

  // fields
  eq([[undefined, 5], [undefined, 6], ['list', 20], ['fields', 1], ['x', 6]].map(([menu_layout, n]) => fielded({ menu_layout } as any, n as number)), [false, true, false, true, true], 'list or fields');
  eq([1, 4, 5, 7, 9, 10, 11].map((n) => split(Array.from({ length: n }), 4).map((x) => x.length).join('+')), ['1', '4', '3+2', '4+3', '3+3+3', '4+3+3', '4+4+3'], 'every line is full');
  eq(split([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]], 'in the order they were written');
  eq([bands([3, 2, 2, 4], 4), bands([1, 1, 1, 1, 1], 4), bands([5, 1], 4), bands([3, 1], 2), bands([], 4)], [[[0], [1, 2], [3]], [[0, 1, 2, 3], [4]], [[0], [1]], [[0], [1]], []], 'small groups share a line');
  eq([perLine(340, [11]), perLine(520, [11]), perLine(900, [11]), perLine(900, [9]), perLine(900, [8]), perLine(900, [3, 6]), perLine(0, [6])], [2, 3, 4, 3, 4, 4, 2], 'fields on a line');
  eq([undefined, null, '', 'x', -5, 0, '35', 100, 400].map((menu_glow) => glowOf({ menu_glow } as any)), [60, 60, 60, 60, 0, 0, 35, 100, 100], 'light');

  // presses
  const b = (x: any) => rows([x])[0];
  eq((actOf(of([{ menu: [{ name: 'x' }], tap_action: { action: 'navigate' } }])[0], 'tap') as any).action, 'menu', 'a tap opens the menu');
  eq([{ entity: 'light.a' }, { entity: 'media_player.p' }, { entity: 'scene.film' }, { entity: 'sensor.t' }, { name: 'n', tap_action: { action: 'navigate' } }, { name: 'c', tap_action: { action: 'call-service', service: 'light.turn_off' } }, { name: 'c', tap_action: { action: 'perform-action', perform_action: 'script.turn_on' } }].map((x) => staysOpen(b(x))), [true, true, false, false, false, true, false], 'what leaves it open');
  ok(!staysOpen(b({ entity: 'light.a' }), 'hold'), 'details close it');

  // on a phone under the button when two thirds can be seen there, on a computer when all of it can. Otherwise where there is more room
  const at = [[400, 500, 900], [400, 270, 900], [400, 260, 900], [400, 260, 200], [400, 60, 50], [150, 101, 600]]; const ups = (phone: boolean) => at.map(([h, b, o]) => opensUp(h, b, o, phone));
  eq(ups(true), [false, false, true, false, false, false], 'which side on a phone'); eq(ups(false), [false, true, true, false, false, true], 'which side on a computer');

  const da = translator('da'), en = translator('en');
  for (const k of ['bm_layout', 'bm_layout_auto', 'bm_layout_list', 'bm_layout_fields', 'bm_layout_auto_l', 'bm_layout_auto_f', 'bm_layout_list_d', 'bm_layout_fields_d', 'bm_glow', 'bm_glow_off', 'bm_glow_when', 'bm_glow_open', 'bm_glow_always', 'bm_menu', 'bm_does', 'bm_does1', 'bm_vals', 'bm_lines', 'bm_close_fit_d', 'clipn_menu', 'clipn_values']) ok(da(k) !== k && en(k) !== k && da(k) !== en(k), `text ${k}`);
  return { passed, failed, messages };
}
