/* Changes to what the rules find: the room as a name, one entity's own changes, and entries for several. */
import { createItemSource } from '../src/engine/items';
import { addShared, changed, inherited, saveSolo, soloAt, soloId, whomEntry, whomOf, whoms, without } from '../src/editor/found';
import { audit } from '../src/editor/migrate';
import { translator } from '../src/i18n';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  const states: any = {}, entities: any = {}, devices: any = {};
  const add = (id: string, name: string, area?: string, a: any = {}, dev?: string) => { states[id] = { entity_id: id, state: 'playing', attributes: { friendly_name: name, ...a }, last_changed: '2026-01-01T00:00:00Z', last_updated: '2026-01-01T00:00:00Z' }; entities[id] = { entity_id: id, area_id: area ?? null, device_id: dev, labels: [] }; if (dev) devices[dev] = { id: dev, name: dev }; };
  add('media_player.a', 'Radio', 'kitchen', { media_title: 'Song', media_artist: 'Band' }, 'Cast A'); add('media_player.b', 'Radio', 'office'); add('media_player.x', 'Travel radio');
  add('light.k', 'Kitchen Ceiling', 'kitchen'); add('light.t', 'Table', 'kitchen'); add('media_player.c', 'Radio', 'kitchen', {}, 'Cast C'); add('light.r', 'Kitchen', 'kitchen'); add('light.kk', 'Kitchenette', 'kitchen');
  const hass: any = { states, entities, devices, floors: {}, areas: { kitchen: { area_id: 'kitchen', name: 'Kitchen' }, office: { area_id: 'office', name: 'Office' } }, language: 'en', locale: { language: 'en' } };
  const t = translator('en');
  const items = (c: any) => createItemSource({ type: 'x', ...c }, undefined)(hass, t, 'en').rows as any[];
  const names = (c: any) => items(c).map((r) => r.name);
  const room = { name_mode: 'area' };
  eq(names({ ...room, entities: ['media_player.a', 'media_player.b', 'media_player.x'] }), ['Kitchen', 'Office', 'Travel radio'], 'the room, and its own name without one');
  eq(names({ ...room, entities: ['media_player.a', 'light.k', 'light.t'] }), ['Kitchen · Radio', 'Kitchen · Ceiling', 'Kitchen · Table'], 'several in a room');
  eq(names({ ...room, entities: ['media_player.a', 'media_player.c'] }), ['Kitchen · Cast A', 'Kitchen · Cast C'], 'the same name too: the devices');
  eq(names({ ...room, entities: ['light.r', 'light.t', 'light.kk'] }), ['Kitchen', 'Kitchen · Table', 'Kitchen · Kitchenette'], 'called the same as the room, and a word that only begins like it');
  eq(names({ ...room, entities: ['media_player.a', 'media_player.a'] }), ['Kitchen', 'Kitchen'], 'the same one twice');
  eq(names({ ...room, group_by: 'area', entities: ['media_player.a', 'light.t'] }), ['Kitchen · Radio', 'Kitchen · Table'], 'grouped by room too');
  eq(names({ ...room, entities: [{ entity: 'media_player.a', name: 'Mine' }, { entity: 'media_player.b', name_mode: 'full' }] }), ['Mine', 'Radio'], 'a name of its own wins');
  eq([items({ entities: ['media_player.a'] })[0].sub, items({ ...room, entities: ['media_player.a'] })[0].sub, items({ ...room, entities: [{ entity: 'media_player.a', secondary_info: ['area'] }] })[0].sub], ['Band · Kitchen', 'Band', 'Kitchen'], 'the room is not said twice, unless asked for');
  eq(names({ entities: ['media_player.a', 'media_player.b'] }), ['Radio', 'Radio'], 'without it: as before, the line says the room');
  eq(names({ entities: ['media_player.a', 'media_player.b'], customize: [{ entity: 'media_player.a', ...room }] }), ['Kitchen', 'Radio'], 'on one of them');
  eq(audit({ type: 'x', ...room, entities: ['light.t'] } as any).changes, [], 'Clean up knows it');
  // one entity's own entry
  const all = { entity: '*', name: 'All', color: 'red' }, A = 'media_player.a';
  eq(saveSolo([], A, { name: 'N' }), [{ entity: A, name: 'N' }], 'new');
  eq(saveSolo([{ entity: A, name: 'N' }, all], A, { name: 'N', icon: 'mdi:x' } as any), [{ entity: A, name: 'N', icon: 'mdi:x' }, all], 'stays where it is');
  eq(saveSolo([{ entity: A, icon: 'mdi:x' }, all], A, { icon: 'mdi:x', color: 'blue' } as any), [all, { entity: A, icon: 'mdi:x', color: 'blue' }], 'goes last when something below would win');
  eq(saveSolo([{ entity: A, icon: 'mdi:x' }, all], A, { icon: 'mdi:x', name_mode: 'area' } as any), [all, { entity: A, icon: 'mdi:x', name_mode: 'area' }], 'a kind of name against a name');
  eq(saveSolo([all, { entity: A, name: 'N' }], A, {}), [all], 'nothing left');
  eq(saveSolo([all, { entity: A, for: ['u1'] }], A, { entity: A, for: [] } as any), [all, { entity: A, for: [] }], 'nobody is a change');
  eq(names({ entities: [A], customize: [all, { entity: A, name: '', name_mode: 'area' }] }), ['Kitchen'], 'an empty name takes the shared one away');
  eq([soloAt([{ entity: A }, { entity: `${A}, light.t` }, { entity: A }], A), soloId({ entity: 'light.*' }), soloId({ entity: A, conditions: [{ field: 'state', operator: 'is', value: 'on' }] }), soloId(null as any)], [2, null, null, null].map((x) => x ?? undefined), 'whose it is');
  eq(inherited([all, { entity: A, color: 'blue' }], A, hass), { name: 'All', color: 'red' }, 'what the others give');
  eq(addShared([{ entity: 'light.*' }, { entity: A }, { entity: 'light.t' }], { entity: '*' }), [[{ entity: 'light.*' }, { entity: '*' }, { entity: A }, { entity: 'light.t' }], 1], 'a shared one before the single ones');
  eq([changed({ entity: A, conditions: [], name_mode: 'area', tap_action: {}, wide: true, for: [] }), without({ entity: A, name: 'a', name_mode: 'full', icon: 'b' }, 'name')], [['name', 'who', 'shows', 'taps'], { name: undefined, name_mode: undefined }], 'parts');
  // who
  const w = whoms(['media_player.a', 'media_player.b', 'light.t'], hass);
  eq(w.map((x) => [x.kind, x.value, x.ids.length]), [['all', '', 3], ['domain', 'media_player', 2], ['domain', 'light', 1], ['area', 'kitchen', 2], ['area', 'office', 1]], 'suggestions from the card');
  eq(whoms([A], hass).length, 1, 'only one: nothing to tell apart'); eq(w.map((x) => { const y = whomOf(whomEntry(x)); return y?.kind === x.kind && y.value === x.value; }), w.map(() => true), 'and read back');
  eq([whomOf({ entity: 'light.*' }), whomOf({ entity: '*', conditions: whomEntry(w[1]).conditions }), whomOf({ conditions: [{ field: 'area', operator: 'is', value: 'kitchen', entity: 'light.t' }] }), whomOf({ conditions: [{ field: 'domain', operator: 'is', value: 'light, fan' }] })], [undefined, undefined, undefined, undefined], 'anything else is a pattern or conditions');
  for (const x of w) eq(createItemSource({ type: 'x', entities: ['media_player.a', 'media_player.b', 'light.t'], customize: [{ ...whomEntry(x), color: 'red' }] } as any)(hass, t, 'en').rows.filter((r: any) => r.row.color).length, x.ids.length, `works on the card: ${x.kind} ${x.value}`);
  return { passed, failed, messages };
}
