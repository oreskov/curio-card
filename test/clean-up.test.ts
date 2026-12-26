/* Ryd op on cards from version 1: what each setting becomes, that a second run finds nothing, and that version 2's own settings stay. */
import { audit, answer, KNOWN } from '../src/editor/migrate';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; messages.push(m); } };
  const eq = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);
  const sorted = (o: any): any => (Array.isArray(o) ? o.map(sorted) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, sorted(o[k])])) : o);
  /** the card after Ryd op, checked for a second run and for the original left alone */
  const clean = (c: any, m: string) => {
    const before = JSON.stringify(c);
    const a = audit(c);
    eq(JSON.stringify(c), before, `${m}: the config itself is not changed`);
    eq(audit(a.next).changes.filter((x) => x.kind !== 'ask'), [], `${m}: a second run finds nothing`);
    return a;
  };
  const E = { entities: ['light.a'] };
  /** [v1, v2, how it is told] on a card */
  const card: [any, any, string][] = [
    [{ card_plain: true }, { card_background: 'none' }, 'look'], [{ card_plain: false }, {}, 'same'],
    [{ card_plain: true, card_background: 'theme' }, { card_background: 'theme' }, 'remove'],
    [{ card_corners: 'square' }, { card_radius: 0 }, 'look'], [{ card_corners: 'custom' }, { card_radius: 12 }, 'look'], [{ card_corners: 'custom', card_radius: 20 }, { card_radius: 20 }, 'same'], [{ card_corners: 'theme' }, {}, 'same'],
    [{ shape: 'square' }, { item_radius: 4 }, 'look'], [{ shape: 'pill' }, { item_radius: 40 }, 'look'], [{ shape: 'rounded' }, {}, 'same'], [{ shape: 'custom', radius: 20 }, { item_radius: 20 }, 'look'], [{ shape: 'custom', radius: '20' }, { item_radius: 20 }, 'look'], [{ shape: 'custom' }, { item_radius: 12 }, 'look'], [{ radius: 20 }, {}, 'remove'], [{ shape: 'star' }, {}, 'remove'],
    [{ layout: 'chips', shape: 'pill' }, { layout: 'chips' }, 'same'], [{ layout: 'chips', shape: 'rounded' }, { layout: 'chips', item_radius: 12 }, 'look'], [{ layout: 'list', shape: 'square' }, { layout: 'list' }, 'remove'],
    [{ shape: 'square', item_radius: 9 }, { item_radius: 9 }, 'remove'],
    [{ background: 'filled' }, {}, 'same'], [{ background: 'outlined' }, { item_fill: false }, 'look'], [{ background: 'transparent' }, { item_fill: false, item_border: false }, 'look'], [{ layout: 'list', background: 'transparent' }, { layout: 'list' }, 'same'], [{ layout: 'list', background: 'filled' }, { layout: 'list' }, 'remove'],
    [{ gap: 2 }, { density: 'compact' }, 'look'], [{ gap: 0 }, { density: 'compact' }, 'look'], [{ gap: 10 }, {}, 'same'], [{ gap: 20 }, { density: 'airy' }, 'look'], [{ gap: 'x' }, {}, 'remove'], [{ gap: 20, density: 'normal' }, { density: 'normal' }, 'remove'], [{ layout: 'list', gap: 4 }, { layout: 'list' }, 'same'],
    [{ size: 'xs' }, { size: 's' }, 'look'], [{ size: 'xl' }, { size: 'l' }, 'look'], [{ title: 'T', title_size: 'xl' }, { title: 'T', title_size: 'l' }, 'look'],
    [{ color_mode: 'state' }, {}, 'same'], [{ color_mode: 'static', color: 'red' }, { color_mode: 'fixed', color: 'red' }, 'look'], [{ color_mode: 'static' }, { color_mode: 'fixed', color: 'primary' }, 'look'],
    [{ button_color: 'teal' }, { buttons_color: 'teal' }, 'look'], [{ controls_autoclose: 8 }, { slider_autoclose: 8 }, 'look'], [{ controls_autoclose: 0 }, { slider_autoclose: 0 }, 'look'],
    [{ sort_manual: true }, { sort_by: 'name' }, 'look'], [{ sort_manual: true, sort_by: 'state' }, { sort_by: 'state' }, 'same'], [{ sort_manual: false }, {}, 'remove'],
    [{ show_switch: false }, { show_toggle: false }, 'look'], [{ show_switch: true }, {}, 'same'], [{ layout: 'grid', show_switch: false }, { layout: 'grid' }, 'remove'],
    [{ big_value: true }, { value_style: 'hero' }, 'look'], [{ big_value: false }, {}, 'same'], [{ layout: 'list', big_value: true }, { layout: 'list' }, 'remove'],
    [{ indicator: 'corner_badge' }, { indicator: 'badge' }, 'look'], [{ indicator: 'state_label' }, {}, 'same'],
    [{ buttons_position: 'right' }, { buttons_align: 'inline' }, 'look'], [{ layout: 'grid', buttons_position: 'right' }, { layout: 'grid', buttons_align: 'right' }, 'look'], [{ buttons_position: 'left' }, { buttons_align: 'left' }, 'look'], [{ buttons_position: 'below' }, {}, 'same'], [{ buttons_position: 'above' }, {}, 'remove'], [{ layout: 'list', buttons_position: 'right' }, { layout: 'list' }, 'same'], [{ layout: 'list', buttons_position: 'below' }, { layout: 'list' }, 'remove'],
    [{ buttons_order: ['btn:0', 'media_next', 'media_prev', 'devices', 'cover_open', 'select_option', 'brightness'] }, { buttons_order: ['btn:0', 'media_buttons', 'devices', 'cover_buttons', 'select', 'brightness'] }, 'look'],
    [{ device_controls_order: 'values' }, {}, 'remove'], [{ device_controls_order: 'buttons' }, {}, 'same'],
    [{ media_cover: true }, {}, 'same'], [{ media_title_as_name: true }, {}, 'same'], [{ media_cover_bg: 'high' }, {}, 'same'], [{ media_play_emphasis: true }, {}, 'remove'], [{ button_press_feedback: false }, {}, 'remove'],
    [{ secondary_info: [] }, { secondary_info: 'none' }, 'rename'],
    [{ align: 'space-between' }, {}, 'remove'], [{ empty_size: 'l' }, {}, 'remove'], [{ empty_animation: 'pulse' }, {}, 'remove'], [{ data_source: 'manual' }, {}, 'remove'],
    [{ title: 'T', title_style: 'line' }, { title: 'T', title_decoration: 'line' }, 'rename'], [{ name_hide_device: true }, { name_mode: 'entity' }, 'rename'], [{ controls: ['media_prev', 'brightness'] }, { controls: ['media_buttons', 'media_progress', 'brightness'] }, 'rename'],
  ];
  for (const [a, b, how] of card) {
    const m = JSON.stringify(a);
    const { next, changes } = clean({ type: 'x', ...E, ...a }, m);
    eq(sorted(next), sorted({ type: 'x', ...E, ...b }), m);
    eq(changes.map((c) => (c.kind === 'convert' ? (c.look ? 'look' : 'rename') : c.kind)), [how], `${m}, how it is told`);
  }
  // one entity: [card, entity in v1, entity in v2]
  const row: [any, any, any][] = [
    [{}, { big_value: true }, { value_style: 'hero' }], [{ big_value: true }, { big_value: false }, { value_style: 'quiet' }], [{ big_value: true }, { big_value: true }, {}], [{}, { big_value: false }, {}],
    [{ indicator: 'dot' }, { indicator: 'state_label' }, { indicator: 'none' }], [{}, { indicator: 'corner_badge' }, { indicator: 'badge' }],
    [{ buttons_position: 'right' }, { buttons_position: 'below' }, { buttons_align: 'left' }], [{}, { buttons_position: 'right' }, { buttons_align: 'inline' }],
    [{}, { show_switch: true }, { show_toggle: true }], [{ show_switch: false }, { show_switch: true }, { show_toggle: true }], [{}, { buttons_order: ['dev:select.x', 'fan_oscillate'] }, { buttons_order: ['dev:select.x', 'fan_buttons'] }],
    [{}, { media_cover: true, media_play_emphasis: true, button_press_feedback: false }, {}], [{}, { color: 'red', text_align: 'center', bubble_text: true }, { color: 'red', text_align: 'center', bubble_text: true }],
  ];
  for (const [c, a, b] of row) eq(sorted((clean({ type: 'x', ...c, entities: [{ entity: 'light.a', ...a }] }, JSON.stringify([c, a])).next as any).entities[0]), sorted({ entity: 'light.a', ...b }), JSON.stringify([c, a]));
  eq((clean({ type: 'x', entities: [{ entity_id: 'light.a', name: 'A' }] }, 'entity_id').next as any).entities[0], { name: 'A', entity: 'light.a' }, 'entity_id is entity');
  const pulse = [{ conditions: [{ field: 'state', operator: 'is', value: 'on' }], color: 'red', animation: 'pulse_size', speed: 'fast' }];
  const pr = clean({ type: 'x', color_rules: pulse, entities: [{ entity: 'light.a', color_rules: pulse }] }, 'pulse_size').next as any;
  eq([pr.color_rules[0].animation, pr.entities[0].color_rules[0].animation], ['pulse', 'pulse'], 'pulse_size is pulse, everywhere');

  // a whole card, with everything that has to stay
  const rule = [{ conditions: [{ field: 'domain', operator: 'is', value: 'light' }, { field: 'area', operator: 'in', value: 'stue, kontor' }] }];
  const btn = { icon: 'mdi:power', name: 'Sluk', color: 'red', tap_action: { action: 'perform-action', perform_action: 'light.turn_off', target: {} }, hold_action: { action: 'more-info' }, show_if: rule };
  const whole = {
    type: 'custom:curio-card', layout: 'tiles', title: 'Stue', title_size: 'xl', title_style: 'fill', title_color: 'amber', columns: 2, gap: 16, shape: 'custom', radius: 24, background: 'outlined', card_plain: true, size: 'xl', color_mode: 'static', color: 'teal',
    big_value: true, secondary_info: ['state', 'last_changed'], indicator: 'corner_badge', indicator_position: 'top_left', controls: ['brightness', 'media_play_pause'], controls_autoclose: 8, button_color: 'blue', buttons_position: 'right', buttons_order: ['btn:0', 'media_play_pause', 'brightness'], buttons: [btn],
    empty_text: 'Alt er slukket', empty_size: 'l', data_source: 'manual', filter: { include: rule, exclude: rule, only_if: rule }, sort_by: 'name', max_items: 12, only_active: true, tap_action: { action: 'more-info' },
    entities: [{ type: 'section', label: 'Lys' }, 'light.a', { entity: 'media_player.b', name: 'Musik', controls: [], media_cover: true, only_if: rule, buttons: [] }, { type: 'divider' }, { entity: 'fan.c', hide_buttons: true, big_value: false }],
  };
  const w = clean(whole, 'whole card');
  eq(sorted(w.next), sorted({
    type: 'custom:curio-card', layout: 'tiles', title: 'Stue', title_size: 'l', title_decoration: 'fill', title_color: 'amber', columns: 2, density: 'airy', item_radius: 24, item_fill: false, card_background: 'none', size: 'l', color_mode: 'fixed', color: 'teal',
    value_style: 'hero', secondary_info: ['state', 'last_changed'], indicator: 'badge', indicator_position: 'top_left', controls: ['brightness', 'media_buttons', 'media_progress'], slider_autoclose: 8, buttons_color: 'blue', buttons_align: 'inline', buttons_order: ['btn:0', 'media_buttons', 'brightness'], buttons: [btn],
    empty_text: 'Alt er slukket', filter: whole.filter, sort_by: 'name', max_items: 12, only_active: true, tap_action: { action: 'more-info' },
    entities: [{ type: 'section', label: 'Lys' }, 'light.a', { entity: 'media_player.b', name: 'Musik', controls: [], only_if: rule, buttons: [] }, { type: 'divider' }, { entity: 'fan.c', hide_buttons: true, value_style: 'quiet' }],
  }), 'whole card');
  // the question about controls: [] still finds its place, before and after
  const ask = w.changes.filter((c) => c.kind === 'ask');
  eq(ask.length, 1, 'controls: [] is asked about');
  for (const c of [whole, w.next] as any[]) { const e = (answer(c, ask[0], true) as any).entities[2]; eq([e.controls, e.show_controls], [undefined, false], 'no buttons'); }

  // version 2's own settings, together, are left alone
  const v2: any = { type: 'x', layout: 'grid', theme: 'pulse', density: 'airy', size: 's', card_background: 'none', card_radius: 0, item_radius: 40, item_fill: false, item_border: false, value_style: 'hero', buttons_color: 'neutral', buttons_align: 'right', buttons_order: ['btn:0', 'media_buttons', 'devices'], slider_autoclose: 0, show_toggle: false, sort_by: 'none', indicator: 'badge', color_mode: 'fixed', color: 'red', color_rules: [{ conditions: [], animation: 'pulse' }], entities: [{ entity: 'light.a', value_style: 'quiet', buttons_align: 'left', indicator: 'none', show_toggle: true }] };
  eq(audit(v2).changes, [], 'v2 settings are left alone'); eq(audit(v2).next, v2, 'and nothing is changed');
  ok(card.every(([, b]) => Object.keys(b).every((k) => KNOWN.has(k))), 'every new name is one version 2 knows');
  return { passed, failed, messages };
}
