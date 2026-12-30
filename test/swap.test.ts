/* Another entity on a row: what goes along to the new one, and what stays. */
import { swapEntity } from '../src/editor/swap';
import { createItemSource } from '../src/engine/items';

export async function run() {
  let passed = 0; const messages: string[] = [];
  const eq = (got: unknown, want: unknown, name: string) => { if (JSON.stringify(got) === JSON.stringify(want)) passed++; else messages.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const [A, B] = ['media_player.stue', 'media_player.entre']; const X = (o: object) => ({ type: 'custom:curio-card', ...o }) as any;
  const reg = (id: string, device_id: string, translation_key?: string) => [id, { entity_id: id, device_id, translation_key }];
  const ids = [[A, 'a'], ['number.stue_bas', 'a', 'bass'], ['switch.stue_loud', 'a', 'loudness'], [B, 'b'], ['number.entre_bas', 'b', 'bass'], ['light.x', 'c']] as const;
  const h: any = { entities: Object.fromEntries(ids.map(([i, d, k]) => reg(i, d, k))), devices: {}, areas: {}, states: Object.fromEntries(ids.map(([i]) => [i, { entity_id: i, state: 'on', attributes: { friendly_name: `N ${i}` } }])) };
  eq(swapEntity(X({ entities: ['light.x', A] }), 1, B, h).entities, ['light.x', B], 'an id alone');
  const go = (id: string) => ({ action: 'perform-action', perform_action: 'media_player.media_stop', target: { entity_id: [id] } });
  const row = (id: string, n: string, more = {}) => ({ entity: id, icon: 'mdi:star', color: 'red', buttons: [{ name: 'Stop', tap_action: go(id) }], color_rules: [{ conditions: [{ field: 'state', operator: 'is', value: 'on', entity: id }], color: 'blue' }], device_numbers: [n], button_look: { [`dev:${n}`]: { name: 'Bas' } }, ...more });
  eq(swapEntity(X({ entities: [row(A, 'number.stue_bas', { device_switches: ['switch.stue_loud'] })] }), 0, B, h).entities, [row(B, 'number.entre_bas')], 'all on the row, the device\'s number by its sort, and a switch the new one lacks goes');
  const card = (id: string) => X({ title: `{{ states('${id}') }}`, title_buttons: [{ name: 'Sluk', tap_action: go(id) }], customize: [{ entity: id, name: 'Lyd' }, { entity: `light.x, ${id}`, icon: 'mdi:a' }], filter: { exclude: [{ conditions: [{ field: 'entity_id', operator: 'is', value: A }] }] }, entities: [{ entity: id, name: 'Min' }, { entity: 'light.x', buttons: [{ tap_action: go(id) }] }] });
  eq(swapEntity(card(A), 0, B, h), card(B), 'the rest of the card too, but not the rules that find entities');
  eq(swapEntity(X({ title_buttons: [{ tap_action: go(A) }], entities: [A, { entity: A, name: 'To' }] }), 0, B, h), X({ title_buttons: [{ tap_action: go(A) }], entities: [B, { entity: A, name: 'To' }] }), 'the old one is still on the card: only the row');
  eq(swapEntity(X({ entities: [{ entity: 'light.a', x: 'light.a_2 my.light.a light.a' }] }), 0, 'light.b').entities, [{ entity: 'light.b', x: 'light.a_2 my.light.a light.b' }], 'only the whole id, and without a house');
  const name = (c: any) => createItemSource(c)(h, (k: string) => k, 'da').rows.map((r: any) => r.name);
  eq([name(swapEntity(X({ entities: [A] }), 0, B, h)), name(swapEntity(X({ entities: [{ entity: A, name: 'Musik' }] }), 0, B, h))], [[`N ${B}`], ['Musik']], 'the name follows, unless it was written');
  const lamp = { ...h, states: { 'light.x': { entity_id: 'light.x', state: 'on', attributes: { brightness: 191, friendly_name: 'L' } } } }; const line = (c: object) => (createItemSource(X({ entities: ['light.x'], ...c }))(lamp, (k: string) => k, 'da').rows[0] as any).sub;
  eq([line({ secondary_info: ['brightness'] }), line({ secondary_info: ['state', 'brightness'], value_style: 'hero' })], ['75 %', 'on · 75 %'], 'the line under the name: what is chosen is shown, also beside the same value');
  return { passed, failed: messages.length, messages };
}
