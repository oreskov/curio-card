/* A copied button or set of conditions, fitted to where it is pasted. */
import { cutFrom, follow, moveUnder, putUnder, takeOut, under } from '../src/editor/clip-cut';
import { fitButton, fitRules, type Spot } from '../src/editor/clip-fit';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; messages.push(m); } };
  const eq = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);
  const so = (entity_id: string, a: object = {}) => ({ entity_id, state: 'on', attributes: a });
  const hass: any = { states: { 'light.sofa': so('light.sofa', { friendly_name: 'Sofa', icon: 'mdi:sofa' }), 'input_select.mode': so('input_select.mode', { friendly_name: 'Mode' }) },
    services: { light: { turn_on: { target: { entity: {} } } }, notify: { all: {} } } };
  const fit = (b: any, from: Spot, to: Spot, owner?: string, has: any[] = []) => fitButton(hass, b, from, to, owner, has);
  const spots: Spot[] = ['card', 'row', 'title', 'line', 'welcome', 'message'];
  const nav = { action: 'navigate', navigation_path: '/rum/entre' };

  // who sees it always comes along, and so do the plain things
  for (const a of spots) for (const b of spots) {
    const f = fit({ name: 'Entré', icon: 'mdi:coat-rack', color: 'red', tap_action: nav, for: ['u1'], not_for: ['u2'] }, a, b, a === 'row' ? 'light.sofa' : undefined);
    eq([f.data?.name, f.data?.icon, f.data?.color, f.data?.tap_action, f.data?.for, f.data?.not_for, f.notes], ['Entré', 'mdi:coat-rack', 'red', nav, ['u1'], ['u2'], []], `${a} to ${b}`);
  }
  // to and from a menu
  for (const a of spots) { eq(fit({ name: 'x', tap_action: nav, show: 'icon', place: 'left', for: ['u1'] }, a, 'menu', a === 'row' ? 'light.sofa' : undefined).data?.for, ['u1'], `${a} to a menu`); eq(fit({ name: 'x', tap_action: nav, values: ['sensor.t'], for: ['u1'] }, 'menu', a).data?.values, undefined, `a menu to ${a}`); eq(fit({ name: 'x', tap_action: nav, values: ['sensor.t'] }, 'menu', a).notes.includes('values'), true, `said, to ${a}`); }
  eq(fit({ name: 'x', entity: 'light.sofa', show: 'icon', place: 'left', state: true, confirm: true }, 'line', 'menu').data, { name: 'x', entity: 'light.sofa', state: true, confirm: true }, 'line to a menu');
  { const b = { name: 'M', menu: [{ name: 'x', values: ['sensor.t'] }], menu_lines: false }; for (const s of [...spots, 'menu'] as Spot[]) eq(fit(b, 'line', s), s === 'line' || s === 'welcome' ? { data: b, notes: [] } : { notes: ['menu'] }, `a menu button to ${s}`); }
  // a cut button: found again after other changes, and taken out only when it is certain which one it is
  { const A = { name: 'A' }, B = { name: 'B' }, M = { name: 'M', menu: [{ name: 'X' }] }; const cfg: any = { buttons: [A, B, M] }; const c = cutFrom(cfg, A, 1)!;
    eq(c.path, ['buttons', 0], 'where it stands'); eq(cutFrom(cfg, { name: 'A' }, 1), undefined, 'not one that only looks like it');
    eq(follow({ buttons: [B, A, M] }, c)?.path, ['buttons', 1], 'moved'); eq(follow({ buttons: [{ name: 'A2' }, B, M] }, c)?.json, '{"name":"A2"}', 'changed'); eq(follow({ buttons: [B, M] }, c), undefined, 'removed');
    eq(takeOut({ buttons: [{ ...A }, B, { ...M, menu: [...M.menu, { ...A }] }] }, cfg, c), { buttons: [B, { name: 'M', menu: [{ name: 'X' }, A] }] }, 'only the old one goes');
    eq(takeOut({ buttons: [B] }, cfg, c), { buttons: [B] }, 'not found: nothing goes'); eq(cfg.buttons.length, 3, 'the settings before are not touched');
    const m = cutFrom(cfg, M.menu[0], 1)!; eq(takeOut({ buttons: [A, B, { ...M }, { name: 'X' }] }, cfg, m), { buttons: [A, B, { name: 'M', menu: [] }, { name: 'X' }] }, 'out of a menu');
    const w: any = { blocks: [{ type: 'alert', alerts: [{ level: 'info', buttons: [A] }] }] }; eq(takeOut(w, w, cutFrom(w, A, 1)!), { blocks: [{ type: 'alert', alerts: [{ level: 'info' }] }] }, 'a message without buttons'); }
  { const S = { type: 'section', label: 'Stue' }; for (const s of [...spots, 'menu'] as Spot[]) eq(fit(S, 'menu', s), s === 'menu' ? { data: S, notes: [] } : { notes: ['head'] }, `a heading to ${s}`); }
  // the same kind of place: exactly as it was
  { const b = { name: 'x', place: 'left', show: 'icon', state: true, confirm: true, show_if: [{ conditions: [{ field: 'state', operator: 'is', value: 'on' }] }], tap_action: { action: 'toggle' } };
    for (const s of spots) eq(fit(b, s, s), { data: b, notes: [] }, `${s} to ${s}`); const was = JSON.stringify(b); fit(b, 'line', 'title'); eq(JSON.stringify(b), was, 'the copy itself is not touched'); }

  // an entity's own button keeps being about that entity
  { const f = fit({ name: 'Læs', tap_action: { action: 'perform-action', perform_action: 'light.turn_on', data: { brightness: 9 } }, hold_action: { action: 'toggle' }, show_if: [{ conditions: [{ field: 'state', operator: 'is', value: 'on' }, { field: 'state', operator: 'is', value: 'x', entity: 'sun.sun' }] }] }, 'row', 'line', 'light.sofa');
    eq(f.data.tap_action.target, { entity_id: 'light.sofa' }, 'target'); eq(f.data.hold_action, { action: 'toggle', entity: 'light.sofa' }, 'toggle'); eq(f.data.show_if[0].conditions.map((c: any) => c.entity), ['light.sofa', 'sun.sun'], 'conditions'); eq(f.notes, [], 'nothing to say'); }
  // the card's button is about each item, so on a line it has to be told
  { const f = fit({ name: 'Til', tap_action: { action: 'toggle' }, show_if: [{ conditions: [{ field: 'state', operator: 'is', value: 'on' }] }] }, 'card', 'line'); eq(f.notes, ['cond', 'target'], 'both are said'); eq(f.data.show_if[0].conditions[0].entity, '', 'left open'); }
  eq(fit({ tap_action: { action: 'perform-action', perform_action: 'light.turn_on', data: { entity_id: 'current' } } }, 'card', 'welcome').notes, ['target'], 'current');
  eq(fit({ tap_action: { action: 'perform-action', perform_action: 'notify.all' } }, 'card', 'welcome').notes, [], 'a service without a target');
  eq(fit({ tap_action: { action: 'toggle' } }, 'card', 'message').notes, [], 'a message is about something');
  eq(fit({ entity: 'input_select.mode', name: 'Valg' }, 'card', 'line'), { data: { entity: 'input_select.mode', name: 'Valg' }, notes: ['choices'] }, 'choices');
  eq(fit({ entity: 'input_select.mode' }, 'row', 'title', 'light.sofa').data.tap_action, { action: 'more-info', entity: 'input_select.mode' }, 'choices on the title');

  // a button with an entity of its own, onto an item
  { const f = fit({ entity: 'light.sofa', place: 'left', state: true, show: 'icon', confirm: true, show_if: [{ conditions: [{ field: 'state', operator: 'is', value: 'on' }] }] }, 'line', 'card');
    eq(f.data, { show_if: [{ conditions: [{ field: 'state', operator: 'is', value: 'on', entity: 'light.sofa' }] }], tap_action: { action: 'toggle', entity: 'light.sofa', confirmation: true }, hold_action: { action: 'more-info', entity: 'light.sofa' }, name: 'Sofa', icon: 'mdi:sofa' }, 'line to card'); eq(f.notes, [], 'all of it came along'); }
  eq(fit({ entity: 'input_select.mode' }, 'line', 'row').data, { entity: 'input_select.mode' }, 'a choice opens on the item');

  // the title's line
  { const f = fit({ entity: 'light.sofa', state: true, place: 'right', confirm: true, show_if: [{ conditions: [] }] }, 'welcome', 'title'); eq(f.data, { entity: 'light.sofa', confirm: true, tap_action: { action: 'toggle', entity: 'light.sofa' } }, 'to the title'); eq(f.notes, ['show_if'], 'its condition is left behind, and said'); }
  eq(fit({ type: 'all_off' }, 'title', 'line'), { notes: ['off'] }, 'turn all off only fits the title'); eq(fit({ type: 'all_off' }, 'title', 'title', undefined, [{ type: 'all_off' }]), { notes: ['off_two'] }, 'and only once'); eq(fit({ type: 'all_off' }, 'title', 'title').data, { type: 'all_off' }, 'to another card');
  eq(fit({ name: 'a', when: 'on', show: 'auto', place: 'before', tap_action: nav }, 'title', 'line'), { data: { name: 'a', tap_action: nav }, notes: ['when'] }, 'only while something is on');
  eq(fit({ name: 'a', place: 'left', tap_action: nav }, 'line', 'welcome').data.place, 'left', 'the same places'); eq(fit({ name: 'a', place: 'left', tap_action: nav }, 'line', 'title').data.place, undefined, 'other places');

  // conditions
  const own = [{ conditions: [{ field: 'state', operator: 'is', value: 'on' }] }], other = [{ conditions: [{ field: 'state', operator: 'is', value: 'on', entity: 'sun.sun' }] }];
  eq(fitRules(own, 'item', 'item'), { data: own, notes: [] }, 'list to list'); eq(fitRules(own, { id: 'light.sofa' }, { id: 'light.x' }), { data: own, notes: [] }, 'about the entity itself, here too');
  eq(fitRules(own, { id: 'light.sofa' }, 'none').data![0].conditions[0].entity, 'light.sofa', 'by name'); eq(fitRules(own, 'item', 'none'), { data: [{ conditions: [{ ...own[0].conditions[0], entity: '' }] }], notes: ['cond'] }, 'left open');
  eq(fitRules(other, 'none', 'item'), { data: other, notes: [] }, 'with a name'); eq(fitRules([...own, ...other], 'item', 'item', true), { notes: ['one'] }, 'room for one'); eq(fitRules(own, 'item', 'item', true, 1), { notes: ['one'] }, 'already one'); eq(fitRules('x', 'item', 'item'), { notes: [] }, 'nonsense');
  // pasted under a row: the button that was cut is found also when the new one pushes it down
  eq(putUnder(['a', 'b'], 0, 'x'), ['a', 'x', 'b'], 'put under'); eq(moveUnder(['a', 'b', 'c', 'd'], 3, 0), ['a', 'd', 'b', 'c'], 'moved up'); eq(moveUnder(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd'], 'moved down');
  const twin = () => ({ name: 'T' }); const deep = { buttons: [{ name: 'A' }, { name: 'M', menu: [twin()] }, { name: 'M', menu: [twin()] }] } as any; const dc = cutFrom(deep, deep.buttons[2].menu[0], 1)!;
  const after = { buttons: putUnder(deep.buttons, 0, twin() as any) }; eq(takeOut(after, deep, under(deep, dc, deep.buttons[0])).buttons.map((b: any) => b.menu?.length ?? b.name), ['A', 'T', 1, 0], 'the right one of two alike');
  eq(under(deep, dc, { name: 'unknown' }), dc, 'a row that is not on the card');
  return { passed, failed, messages };
}
