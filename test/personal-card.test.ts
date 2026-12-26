/* The ordinary card for each person: what somebody has of their own, and who sees which entities, headings and groups. */
import { createItemSource } from '../src/engine/items';
import { byPerson, cardFor, CARD_MINE, limits } from '../src/personal-card';
import { withWho } from '../src/editor/card-people';
import { buttonsFor } from '../src/render/buttons';
import { hasCtl } from '../src/render/item';
import { personal, putPersonal } from '../src/viewer';
import { audit } from '../src/editor/migrate';
import { switchKind } from '../src/editor/kinds';
import { translator } from '../src/i18n';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; messages.push(m); } };
  const eq = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);
  const A = { id: 'u1', name: 'Alma' }, V = { id: 'u2', name: 'Viggo' }, N = { id: 'new', name: 'Nora' };
  const states: any = {}, entities: any = {};
  const add = (id: string, state: string, area?: string, a: any = {}) => { states[id] = { entity_id: id, state, attributes: { friendly_name: id.split('.')[1], ...a }, last_changed: '2026-01-01T00:00:00Z', last_updated: '2026-01-01T00:00:00Z', context: { id: '1' } }; entities[id] = { entity_id: id, area_id: area ?? null, labels: [] }; };
  add('light.a', 'on', 'stue'); add('light.b', 'off', 'stue'); add('light.c', 'on', 'kontor'); add('lock.d', 'locked'); add('switch.e', 'on', 'kontor');
  const hass: any = { states, entities, devices: {}, floors: {}, areas: { stue: { area_id: 'stue', name: 'Stue' }, kontor: { area_id: 'kontor', name: 'Kontor' } }, language: 'en', locale: { language: 'en' } };
  const t = translator('en');
  const list = (c: any, u?: any) => createItemSource({ type: 'x', ...c }, u)(hass, t, 'en');
  const ids = (c: any, u?: any) => list(c, u).rows.map((r: any) => (r.section ? (r.divider ? '-' : `# ${r.label}`) : r.id));
  const every = { include: [{ conditions: [{ field: 'domain', operator: 'in', value: 'light, lock, switch' }] }] };
  const only = { for: ['u1'] }, but = { not_for: ['Viggo'] };

  // a card without persons
  const plain: any = { type: 'x', title: 'T', entities: ['light.a', { entity: 'lock.d', name: 'D' }], customize: [{ entity: 'light.*', color: 'red' }], group_look: { area: { stue: { name: 'S' } } } };
  ok(!byPerson(plain) && personal(plain, V, CARD_MINE) === plain, 'nothing about persons: the very same settings');
  for (const x of [null, {}, [], 'x', undefined]) ok(!byPerson({ ...plain, looks: x } as any), `looks ${JSON.stringify(x)} is nothing`);
  ok(!byPerson({ type: 'x', entities: [null, { entity: 'light.a', not_for: [] }], customize: [null], group_rules: [null], group_look: { area: null } } as any), 'empty and broken places are nothing');
  eq(limits({ type: 'x', entities: [{ entity: 'light.a', for: [] }], customize: [{ entity: 'x', ...but }], group_rules: [{ conditions: [], ...only }], group_look: { area: { stue: only }, custom: { '~': but } } } as any).length, 5, 'every place is found');

  // entities
  const e = { entities: ['light.a', { entity: 'light.c', ...only }, { entity: 'lock.d', ...but }] };
  eq([ids(e, A), ids(e, V), ids(e, N)], [['light.a', 'light.c', 'lock.d'], ['light.a'], ['light.a', 'lock.d']], 'only for, and everyone but');
  eq(list(e, V).count, 1, 'what is not seen is not counted');
  eq(ids({ ...e, filter: every }, V).includes('light.c'), false, 'the rules do not bring it back');

  // headings
  const s = { entities: [{ type: 'section', label: 'A', ...only }, 'light.a', { type: 'divider' }, 'light.b', { type: 'section', label: 'B' }, 'light.c'] };
  eq([ids(s, A), ids(s, V)], [['# A', 'light.a', '-', 'light.b', '# B', 'light.c'], ['# B', 'light.c']], 'a heading takes what is under it along, the line too');
  const last = { entities: ['light.a', { type: 'section', label: 'Z', ...only }], filter: every };
  eq([ids(last, V), ids({ ...last, group_by: 'area' }, V).length], [['light.a'], 5], 'what the rules find stands under the last heading, but not in groups');

  // customize
  eq(ids({ filter: every, customize: [{ entity: 'light.*', ...but }, { entity: 'light.a', color: 'red' }] }, V), ['lock.d', 'switch.e'], 'a pattern');
  eq(ids({ filter: every, customize: [{ entity: 'light.*', ...but }, { entity: 'light.a', ...only }] }, N), ['light.b', 'light.c', 'lock.d', 'switch.e'], 'all of them must say yes');
  eq(ids({ entities: ['light.a', 'light.b'], customize: [{ conditions: [{ field: 'state', operator: 'is', value: 'on' }], ...but }] }, V), ['light.b'], 'by condition, on picked entities too');

  // groups
  const g = (c: any, u: any) => (list({ filter: every, ...c }, u).groups ?? []).map((x) => x.key);
  const area = { group_by: 'area', group_look: { area: { kontor: only, '~': but } } };
  eq([g(area, A), g(area, V), g(area, N)], [['kontor', 'stue', '~'], ['stue'], ['stue', '~']], 'rooms, and the rest');
  { const l = list({ filter: every, ...area }, V); eq([l.count, l.rows.length], [2, 2], 'a group that is not seen is not counted'); }
  eq(g({ ...area, group_by: 'domain' }, V).length, 3, 'only the grouping in use counts');
  const cust = { group_by: 'custom', group_rules: [{ name: 'On', conditions: [{ field: 'state', operator: 'is', value: 'on' }], ...only }, { name: 'Lights', conditions: [{ field: 'domain', operator: 'is', value: 'light' }] }] };
  eq([g(cust, A), g(cust, V)], [['g0', 'g1', '~'], ['g1', '~']], 'own groups');
  { const l = list({ filter: every, ...cust }, V); eq(l.groups!.map((x) => x.items.map((i) => i.id)), [['light.b'], ['lock.d']], 'what is in a group that is not seen does not move to the next'); }
  eq(g({ ...cust, group_look: { custom: { '~': but } } }, V), ['g1'], 'the rest of the own groups');

  // limits: the test comes first, so a person's places are filled with what they see
  eq([list({ filter: every, customize: [{ entity: 'light.*', ...but }], max_items: 2 }, V).rows.map((r: any) => r.id), list({ filter: every, max_items: 2 }, V).rows.length], [['lock.d', 'switch.e'], 2], 'max_items');
  { const many: any = {}; for (let i = 0; i < 120; i++) many[`light.x${String(i).padStart(3, '0')}`] = { ...states['light.a'], entity_id: `light.x${String(i).padStart(3, '0')}` };
    const h = { ...hass, states: many }; const r = createItemSource({ type: 'x', filter: every, customize: [{ entity: 'light.x0*', ...but }] } as any, V)(h, t, 'en'); eq([r.count, r.limited], [20, false], 'the limit of the rules'); }

  // a look of one's own
  const c: any = { type: 'x', theme: 'glass', scheme: 'dark', color_mode: 'fixed', color: 'red', title: 'Hjemmet', layout: 'list', looks: { u2: { theme: 'aurora', title: 'Viggos', layout: 'grid' }, Nora: { title: null } } };
  const v: any = personal(c, V, CARD_MINE), n: any = personal(c, N, CARD_MINE);
  eq([v.theme, v.scheme, v.color_mode, v.color, v.title, v.layout], ['aurora', undefined, undefined, undefined, 'Viggos', 'list'], 'theme and colour are whole, the rest is shared');
  eq([n.theme, n.title, n.color], ['glass', undefined, undefined], 'by name, emptied title');
  ok(personal(c, A, CARD_MINE) === c, 'nobody in particular gets the shared one');
  // with more settings that can be somebody's own, what is saved today still reads the same
  const large = { keys: new Set([...CARD_MINE.keys, 'layout', 'density', 'size']), whole: CARD_MINE.whole };
  { const small: any = { ...c, looks: { u2: { theme: 'aurora', title: 'Viggos' } } }; eq(personal(small, V, large), personal(small, V, CARD_MINE), 'a look saved today is the same with more settings'); }
  const put = (p: any) => ({ ...c, ...putPersonal(c, 'u2', p, CARD_MINE) });
  { const x = put({ title: 'Mit', density: 'airy' }); eq([x.looks.u2.title, x.title, x.density], ['Mit', 'Hjemmet', 'airy'], 'a change lands in the right place'); }

  // buttons: one's own, the device's controls, and the ones on the title
  {
    const x = { name: 'x' }, y = { name: 'y', ...only }, z = { name: 'z', ...but };
    const its = (cfg: any, u: any) => { const m = cardFor({ type: 'x', ...cfg }, u); return { m, items: createItemSource(m, u)(hass, t, 'en').rows as any[] }; };
    const names = (cfg: any, u: any, i = 0) => { const { m, items } = its(cfg, u); return buttonsFor({ cfg: m, hass } as any, items[i]).map((b) => b.name).join(''); };
    const card = { entities: ['light.a', { entity: 'light.b', buttons: [z, x] }], buttons: [y, x, z] };
    eq([names(card, A), names(card, V), names(card, N), names(card, V, 1), names(card, N, 1)], ['yxz', 'x', 'xz', 'x', 'zx'], 'own buttons, the card\'s and the entity\'s');
    eq((its(card, V).items[0].row.buttons as any[]).indexOf(x), 1, 'the others keep their place, so their looks still fit');
    const ctl = (cfg: any, u: any, id: string, i = 0) => { const { m, items } = its(cfg, u); return hasCtl({ cfg: m, hass } as any, items[i], id as any); };
    const look = { filter: every, button_look: { light: { brightness: only, color: { name: 'F', ...but } } } };
    eq([ctl(look, A, 'brightness'), ctl(look, V, 'brightness'), ctl(look, V, 'color'), ctl(look, V, 'kelvin'), ctl(look, N, 'color')], [true, false, false, true, true], 'the controls of a type');
    const free = { ...look, filter: undefined, entities: [{ entity: 'light.a', button_look: { brightness: { not_for: [] } } }, { entity: 'light.b', button_look: { kelvin: but, 'dev:select.q': but } }] };
    eq([ctl(free, V, 'brightness'), ctl(free, V, 'brightness', 1), ctl(free, V, 'kelvin', 1), its(free, V).items[1].row.button_look['dev:select.q'].hidden], [true, false, false, true], 'an entity of its own, and the buttons of the device');
    { const r = (l: any) => its({ entities: [{ entity: 'light.a', button_look: l }] }, V).items[0].row._no; eq([r({ media_next: but }), r({ media_next: but, media_prev: but, media_play: but }), r({ media_next: only, media_prev: { name: 'x' } })], [['media_next'], ['media_next', 'media_prev', 'media_play', 'media_buttons'], ['media_next']], 'one button in a group, and the group when none is left'); }
    { const r = (l: any) => its({ entities: [{ entity: 'light.a', button_look: l }] }, V).items[0].row; eq([r({ media_group: but })._no, r({ media_group: but }).button_look.media_group.hidden, r({ 'climate_modes:preset': but })._no], [['media_group'], true, ['climate_modes:preset']], 'the button that groups speakers leaves the play buttons alone, and one of the thermostat\'s choices'); }
    { add('media_player.f', 'playing', 'stue', { media_content_type: 'movie' }); add('media_player.m', 'playing', 'stue', { media_content_type: 'music' }); const r = (l: any, id = 'media_player.m') => { const x = its({ entities: [{ entity: id, button_look: l }] }, V).items[0].row; return [x._seek ?? null, !!x._no?.includes('media_buttons')]; }; const B = { media_prev: but, media_play: but, media_next: but }, all = { not_for: [] };
      eq([r({ media_prev: but }), r({ media_seek: but }), r({ media_seek: all, media_next: but }), r(B), r({ ...B, media_seek: all }), r({ ...B, media_seek: all }, 'media_player.f'), r({ ...B, media_seek: but }, 'media_player.f'), r({ media_buttons: but, media_seek: all })],
        [[null, false], [false, false], [true, false], [null, true], [true, true], [true, false], [false, true], [false, true]], 'moving in time is a choice of its own, and follows the buttons until it is made'); delete states['media_player.f']; delete states['media_player.m']; }
    eq([its({ entities: ['light.a'], title_buttons: [y, x] }, V).m.title_buttons!.length, its({ entities: ['light.a'], title_buttons: [y, x] }, A).m.title_buttons!.length], [1, 2], 'on the title');
    for (const q of [{ buttons: [y] }, { title_buttons: [y] }, { entities: [{ entity: 'light.a', buttons: [y] }] }, { customize: [{ entity: 'x', button_look: { lock: only } }] }, look]) ok(byPerson({ type: 'x', ...q } as any), `found: ${JSON.stringify(q)}`);
    ok(!byPerson({ type: 'x', buttons: [x, null], title_buttons: [x], button_look: { light: { brightness: { name: 'a' } }, 'btn:0': { hidden: true } } } as any), 'ordinary looks are nothing about persons');
    eq(withWho({ a: { name: 'n' } }, 'a', { name: 'n' }, only), { a: { name: 'n', ...only } }, 'the name stays'); eq(withWho({ a: only }, 'a', only, {}), undefined, 'for everyone leaves nothing'); eq(withWho(undefined, 'a', only, {}, true), { a: { not_for: [] } }, 'for everyone here, though the type is not');
    const w2: any = { type: 'x', buttons: [y], title_buttons: [z], button_look: { light: { brightness: only } } }; eq(audit(w2).changes, [], 'Ryd op leaves them alone');
  }

  // Ryd op
  const w: any = { type: 'x', entities: [{ entity: 'light.a', ...only }, { type: 'section', label: 'S', ...but }], customize: [{ entity: 'light.*', ...only }], group_by: 'custom', group_rules: [{ conditions: [], ...only }], group_look: { area: { stue: but } }, looks: { u2: { theme: 'aurora', color_mode: 'fixed', title: null } } };
  eq(audit(w).changes, [], 'nothing about persons is seen as left over'); eq(audit(w).next, w, 'and nothing is changed');
  eq((audit({ ...w, looks: { u2: { theme: 'nope', layout: 'grid', scheme: 'light' }, u1: 4 } }).next as any).looks, { u2: { scheme: 'light' } }, 'what cannot be read goes');
  ok((audit({ ...w, looks: [] }).next as any).looks === undefined, 'looks that is not a list of people goes');
  // the whole card
  {
    const c: any = { type: 'x', entities: ['light.a'], for: ['u1'] };
    ok(byPerson(c) && byPerson({ type: 'x', not_for: ['u1'] } as any) && !byPerson({ type: 'x', not_for: [] } as any), 'a card for some is about persons');
    eq(limits(c), [c], 'the card counts as one of the things only some see');
    eq([audit(c).changes, audit({ type: 'x', mode: 'welcome', blocks: ['clock'], not_for: ['u1'] } as any).changes], [[], []], 'Ryd op leaves it alone');
    for (const to of ['welcome', 'separator', 'card'] as const) eq(switchKind(c, {}, to).next.for, ['u1'], `it follows along to ${to}`);
    eq(switchKind(switchKind(c, {}, 'welcome').next, { card: { entities: ['light.a'] } }, 'card').next, { type: 'x', entities: ['light.a'], for: ['u1'] }, 'and back');
  }
  // a device's buttons: one choice for Autoplay on every player, also one that comes later
  {
    const st: any = {}, en: any = {}; const put = (id: string, device_id: string, key?: string) => { st[id] = { entity_id: id, state: 'on', attributes: { friendly_name: id } }; en[id] = { entity_id: id, device_id, platform: 'music_assistant', translation_key: key }; };
    for (const d of ['a', 'b']) { put(`media_player.${d}`, d); put(`switch.${d}_auto`, d, 'queue_autoplay'); put(`switch.${d}_fade`, d, 'queue_crossfade'); put(`number.${d}_bass`, d, 'bass'); }
    const h: any = { ...hass, states: st, entities: en, devices: {} };
    const off = (look: any, rows: any = ['media_player.a', 'media_player.b'], u = A) => (createItemSource({ type: 'x', device_controls: true, entities: rows, button_look: { media: look } } as any, u)(h, t, 'en').rows as any[]).map((r) => Object.keys(r.row.button_look ?? {}).filter((k) => r.row.button_look[k].hidden));
    const R = 'dev:switch:queue_autoplay';
    eq(off({ [R]: { for: ['u2'] } }), [['dev:switch.a_auto'], ['dev:switch.b_auto']], 'all of the sort'); eq(off({ [R]: { for: ['u2'] } }, undefined, V), [[], []], 'the one it is for');
    eq(off({ [R]: { for: ['u2'] }, 'dev:switch.a_auto': { not_for: ['u9'] } }), [[], ['dev:switch.b_auto']], 'one alone wins'); eq(off({ 'dev:switch.a_auto': { for: ['u2'] } }), [['dev:switch.a_auto'], ['dev:switch.a_auto']], 'saved before v150');
    eq(off({ [R]: { for: ['u2'] } }, [{ entity: 'media_player.a', button_look: { 'dev:switch.a_auto': { not_for: [] } } }, { entity: 'media_player.b', button_look: { 'dev:switch.b_auto': { name: 'X' } } }]), [[], ['dev:switch.b_auto']], "the entity's own choice wins, a name alone does not");
    eq(off({ 'dev:number:bass': { for: [] } }, [{ entity: 'media_player.a', device_numbers: ['number.a_bass'] }]), [['dev:number.a_bass']], 'numbers too');
  }
  return { passed, failed, messages };
}
