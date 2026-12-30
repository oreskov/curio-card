/* "Ryd op": finds what version 2 does not use, or reads only under an old name, and says what it will do about it.
   The rule: whatever version 2 has a clear successor for is converted. Some old names the card reads already, so nothing
   changes; the others start to work again, and the card can change its look (look: true). What version 2 does by itself,
   or no longer has, is removed, which changes nothing. Where the card cannot know what was meant (controls: [] meant
   "none" in v1 and means "all" in v2), it asks. Valid v2 settings are never touched: where the old and the new name are
   both there, the new one stays. */
import type { CardConfig } from '../types';
import { V1_CTL, legacyRows } from '../render/item';
import { SEP_KEYS, SEP_MINE, SEP_NUMS, isSeparator } from '../separator';
import { CARD_MINE } from '../personal-card';
import { WEL_KEYS, isWelcome } from '../welcome-data';
import { FRAME_KEYS, isFrame } from '../frame';
import { isMessages, MSG_KEYS, MSG_LOOKS } from '../messages-data';

/** every key version 2 understands on the card; anything else is left over, usually from version 1 */
export const KNOWN = new Set(['buttons_color', 'slider_style', 'reveal', 'type', 'mode', 'looks', 'for', 'not_for', 'section_style', 'line_theme', 'line_motion', 'line_motion_speed', 'line_motion_strength', 'select_style', 'title', 'theme', 'scheme', 'layout', 'density', 'columns', 'entities', 'filter', 'color_rules', 'group_by', 'sort_by', 'filter_show_all', 'sort_dir', 'color_mode', 'color', 'show_graph', 'value_scale', 'graph_hours', 'show_controls', 'show_icon', 'show_state', 'show_value', 'only_active', 'hide_unavailable', 'hide_when_empty', 'empty_text', 'max_items', 'card_background', 'card_opacity', 'hide_border', 'hide_shadow', 'card_radius', 'item_radius', 'title_size', 'title_align', 'show_summary', 'summary_size', 'summary_text', 'summary_text_one', 'summary_color', 'summary_tap', 'title_buttons', 'title_buttons_pos', 'value_style', 'value_color', 'size', 'item_style', 'item_fill', 'item_glow', 'level_bar', 'item_border', 'long_text', 'show_name', 'icon_style', 'name_mode', 'name_hide_device', 'group_count', 'group_collapsible', 'group_closed', 'group_size', 'group_color', 'group_style', 'group_align', 'group_rules', 'group_order', 'group_look', 'group_rest_label', 'group_rest_show', 'secondary_info', 'secondary_attribute', 'secondary_entity', 'secondary_color', 'icon_tap_action', 'icon_hold_action', 'icon_double_tap_action', 'buttons', 'button_names', 'buttons_fit', 'customize', 'align', 'text_align', 'buttons_align', 'controls', 'wide_items', 'item_width', 'title_color', 'title_accent', 'title_decoration', 'title_animation', 'title_animate_when', 'title_speed', 'icon_position', 'icon_size', 'button_size', 'indicator', 'indicator_position', 'bubble_text', 'stripe_shape', 'stripe_gap', 'media_compact', 'media_time', 'media_skip', 'media_cover', 'buttons_order', 'button_layout', 'button_look', 'device_controls', 'image_height', 'image_fit', 'title_style', 'show_toggle', 'sliders', 'slider_autoclose', 'tap_action', 'hold_action', 'double_tap_action', 'view_layout', 'grid_options', 'visibility']);

/** keys one entity (or a customize entry) can have */
const ROW_KEYS = new Set(['entity', 'buttons_color', 'for', 'not_for', 'select_style', 'only_if', 'value_style', 'value_color', 'level_bar', 'name', 'icon', 'color', 'show_icon', 'show_name', 'name_mode', 'name_hide_device', 'show_state', 'show_value', 'show_controls', 'show_graph', 'value_scale', 'show_toggle', 'indicator', 'indicator_position', 'bubble_text', 'media_compact', 'media_time', 'media_skip', 'media_cover', 'stripe_shape', 'stripe_gap', 'buttons_order', 'image_height', 'image_fit', 'button_rows', 'button_look', 'device_controls', 'device_numbers', 'device_switches', 'secondary', 'secondary_attribute', 'secondary_info', 'secondary_entity', 'secondary_color', 'wide', 'controls', 'sliders', 'text_align', 'buttons_align', 'buttons', 'hide_buttons', 'color_rules', 'tap_action', 'hold_action', 'double_tap_action', 'icon_tap_action', 'icon_hold_action', 'icon_double_tap_action']);
const CUSTOMIZE_KEYS = new Set([...ROW_KEYS, 'conditions']);
const SECTION_KEYS = new Set(['type', 'label', 'for', 'not_for']);
const BUTTON_KEYS = new Set(['icon', 'name', 'color', 'entity', '_dev', 'tap_action', 'hold_action', 'double_tap_action', 'show_if', 'for', 'not_for']);
const TITLE_BUTTON_KEYS = new Set([...BUTTON_KEYS, 'place', 'type', 'show', 'when', 'confirm']);
const RULE_KEYS = new Set(['conditions', 'color', 'animation', 'speed', 'affects']);

/** the values version 2 knows, for keys with a fixed set */
const VALUES: Record<string, string[]> = {
  scheme: ['auto', 'dark', 'light'],
  mode: ['separator', 'welcome'], section_style: ['plain', 'quiet', 'clear'], theme: ['glass', 'instrument', 'pulse', 'aurora', 'thermal'], layout: ['tiles', 'list', 'grid', 'chips'], density: ['compact', 'normal', 'airy'],
  group_by: ['none', 'area', 'floor', 'device', 'domain', 'device_class', 'state', 'custom'], sort_by: ['name', 'state', 'last_changed', 'entity_id', 'none'], sort_dir: ['asc', 'desc'],
  color_mode: ['entity', 'theme', 'fixed'], indicator: ['none', 'dot', 'badge', 'ring', 'stripe', 'bubble'], indicator_position: ['top_right', 'top_left', 'bottom_right', 'bottom_left'],
  stripe_shape: ['auto', 'curved', 'straight'], group_size: ['s', 'm', 'l', 'xl'], group_style: ['plain', 'line', 'fill', 'quiet', 'clear'], group_align: ['left', 'center', 'right'],
  image_height: ['auto', 's', 'm', 'l'], image_fit: ['fit', 'fill'], card_background: ['theme', 'none', 'transparent'], title_size: ['s', 'm', 'l'], title_align: ['left', 'center', 'right'],
  title_decoration: ['plain', 'line', 'fill'], title_animation: ['none', 'pulse', 'blink', 'glow'], title_animate_when: ['always', 'attention'], title_speed: ['slow', 'normal', 'fast'], icon_size: ['auto', 's', 'm', 'l', 'xl'],
  button_size: ['auto', 's', 'm', 'l', 'xl'], line_motion: ['none', 'event', 'active', 'always'], line_theme: ['theme', 'glass', 'aurora', 'pulse', 'instrument', 'thermal'], slider_style: ['theme', 'bar', 'glass', 'aurora', 'pulse', 'instrument', 'thermal'], title_style: ['theme', 'glass', 'aurora', 'pulse', 'instrument', 'thermal'], align: ['stretch', 'start', 'center', 'end'],
  text_align: ['auto', 'left', 'center', 'right'], buttons_align: ['auto', 'left', 'center', 'right', 'inline'], title_buttons_pos: ['after', 'before'], summary_tap: ['none', 'all_off'],
  icon_position: ['left', 'right', 'top', 'top_left', 'top_center', 'top_right'], summary_size: ['auto', 's', 'm', 'l', 'xl'], size: ['s', 'm', 'l'], item_style: ['theme', 'outline', 'plain'],
  value_style: ['quiet', 'auto', 'hero'], long_text: ['scroll', 'truncate'], name_mode: ['full', 'entity', 'device', 'area'], icon_style: ['theme', 'engrave', 'display', 'key', 'icon'], select_style: ['pills', 'menu', 'auto'], sliders: ['tap', 'always'],
  button_names: ['auto', 'always', 'never'], media_time: ['auto', 'show', 'hide'], media_skip: ['auto', 'seconds', 'tracks', 'both'], media_cover: ['none', 'calm', 'strong'], buttons_fit: ['smart', 'icons', 'wrap'],
};
/** the same for a welcome */
const WEL_VALUES: Record<string, string[]> = { theme: VALUES.theme, scheme: VALUES.scheme, size: ['normal', 'compact'], sky: ['day', 'calm', 'dawn', 'noon', 'dusk', 'night', 'none'], sky_motion: ['normal', 'slow', 'none'], card_background: ['theme', 'none', 'transparent'], density: ['compact', 'normal', 'airy'], text_align: ['left', 'center', 'right'] };
/** the same for messages */
const MSG_VALUES: Record<string, string[]> = { theme: VALUES.theme, scheme: VALUES.scheme, look: MSG_LOOKS, when_ok: ['say'] };
/** the same for a separator */
const SEP_VALUES: Record<string, string[]> = { theme: VALUES.theme, scheme: VALUES.scheme, style: ['line', 'heading', 'meter', 'live'], look: ['quiet', 'clear'], align: ['left', 'center', 'right'], title_align: ['left', 'center', 'right'], ends: ['round', 'straight', 'fade', 'marks'], motion: ['none', 'event', 'always', 'number'], source: ['number', 'sun'], buttons_place: ['left', 'center', 'right', 'spread'], buttons_look: ['both', 'icon', 'name'], space: ['tight', 'normal', 'airy'] };
const RULE_VALUES: Record<string, string[]> = { animation: ['pulse', 'blink', 'glow', 'spin', ''], speed: ['slow', 'normal', 'fast'], affects: ['all', 'icon', 'indicator'] };
const V2_CTL = new Set(['brightness', 'kelvin', 'color', 'cover_buttons', 'cover_position', 'cover_tilt', 'fan_speed', 'fan_buttons', 'media_buttons', 'media_progress', 'media_volume', 'media_source', 'climate_target', 'climate_modes', 'vacuum_buttons', 'vacuum_fan', 'vacuum_rooms', 'lock', 'select', 'number_slider', 'alarm_home', 'alarm_away', 'alarm_night', 'alarm_vacation', 'alarm_bypass', 'timer_buttons', 'timer_time', 'humidity_target', 'humidity_modes', 'update_install', 'update_backup', 'update_skip', 'date_day', 'date_time']);

export interface Change {
  /** convert: goes on under the new name. same: version 2 does it by itself, so the line goes. remove: gone in v2. ask: the person decides */
  kind: 'convert' | 'same' | 'remove' | 'ask';
  /** convert: the card did not read the old name, so its look can change */
  look?: boolean;
  /** where it sits: '' for the card, else the entity's name or id, or "knap X" */
  where: string;
  from: string;
  to?: string;
  /** for ask: the path of the setting, so the answer can be applied, and what is asked */
  path?: (string | number)[];
  ask?: 'controls' | 'affects';
}

const show = (v: unknown): string => (typeof v === 'string' ? v : Array.isArray(v) && v.every((x) => typeof x !== 'object') ? `[${v.join(', ')}]` : JSON.stringify(v));
const kv = (k: string, v: unknown) => `${k}: ${show(v)}`;

/** version 1's shapes in px. Its pill was as round as it gets, which is where the editor's slider ends */
const SHAPE: Record<string, number> = { square: 4, rounded: 12, pill: 40 };
/** version 1's gap: from this many px and down it is compact, from this many and up airy. In between is version 2's normal */
const GAP: Record<string, [number, number]> = { tiles: [4, 14], grid: [4, 14], chips: [3, 12], list: [1, 8] };
/** version 1's names in buttons_order: the group of buttons each is part of now */
const orderKey = (x: unknown) => (typeof x === 'string' && !V2_CTL.has(x) && V1_CTL[x] ? V1_CTL[x][0] : x);

/** what Ryd op will do, and the config after the converts and removes (asks are left as they are) */
export function audit(cfg: CardConfig, nameOf: (id: string) => string = (id) => id): { next: CardConfig; changes: Change[] } {
  const changes: Change[] = [];
  const next: any = structuredClone(cfg);

  // so does a welcome, a frame and messages. What stands inside a block or in a card is the person's own, so it is left alone
  if (isWelcome(next) || isFrame(next) || isMessages(next)) {
    const [keys, values] = isFrame(next) ? [FRAME_KEYS, {} as typeof WEL_VALUES] : isMessages(next) ? [MSG_KEYS, MSG_VALUES] : [WEL_KEYS, WEL_VALUES];
    for (const k of Object.keys(next)) if (!keys.has(k) || (values[k] && !values[k].includes((next as any)[k]))) { changes.push({ kind: 'remove', where: '', from: kv(k, next[k]) }); delete next[k]; }
    return { next, changes };
  }
  // a separator reads only its own few settings; anything else changes nothing
  if (isSeparator(next)) {
    for (const k of Object.keys(next)) {
      const bad = (SEP_VALUES[k] && !SEP_VALUES[k].includes(next[k])) || (SEP_NUMS.has(k) && !isFinite(Number(next[k])));
      if (!SEP_KEYS.has(k) || bad) { changes.push({ kind: 'remove', where: '', from: kv(k, next[k]) }); delete next[k]; }
    }
    // the same inside what a person has of their own. null means "nothing here" and is read
    const looks = next.looks && typeof next.looks === 'object' && !Array.isArray(next.looks) ? next.looks : undefined;
    if (next.looks !== undefined && !looks) { changes.push({ kind: 'remove', where: '', from: kv('looks', next.looks) }); delete next.looks; }
    for (const [who, l] of Object.entries<any>(looks ?? {})) for (const k of Object.keys(l ?? {})) {
      const bad = l[k] !== null && ((SEP_VALUES[k] && !SEP_VALUES[k].includes(l[k])) || (SEP_NUMS.has(k) && !isFinite(Number(l[k]))));
      if (!SEP_MINE.keys.has(k) || bad) { changes.push({ kind: 'remove', where: who, from: kv(k, l[k]) }); delete l[k]; }
    }
    // the names from the first versions, with the same meaning
    const conv = (k: string, to: Record<string, unknown>) => { changes.push({ kind: 'convert', where: '', from: kv(k, next[k]), to: Object.entries(to).map(([a, b]) => kv(a, b)).join(', ') }); delete next[k]; Object.assign(next, to); };
    if (next.style === 'live') conv('style', { style: 'meter' });
    if (next.title_align !== undefined) conv('title_align', { align: next.align ?? next.title_align });
    if (next.space !== undefined) { const n = next.space === 'tight' ? 0 : next.space === 'airy' ? 18 : 6; conv('space', { space_top: next.space_top ?? n, space_bottom: next.space_bottom ?? n }); }
    return { next, changes };
  }

  // values: an unknown value of a known key is never read, so it goes
  const values = (o: any, where: string, allowed: Set<string>) => {
    for (const [k, list] of Object.entries(VALUES)) {
      if (!allowed.has(k) || o[k] === undefined) continue;
      if (typeof o[k] !== 'string' || !list.includes(o[k])) { changes.push({ kind: 'remove', where, from: kv(k, o[k]) }); delete o[k]; }
    }
  };
  const rules = (list: any, where: string) => {
    if (!Array.isArray(list)) return;
    for (const r of list) {
      if (!r || typeof r !== 'object') continue;
      if (r.animation === 'pulse_size') { changes.push({ kind: 'convert', look: true, where, from: 'color_rules: animation: pulse_size', to: 'animation: pulse' }); r.animation = 'pulse'; }
      for (const k of Object.keys(r)) if (!RULE_KEYS.has(k)) { changes.push({ kind: 'remove', where, from: `color_rules: ${kv(k, r[k])}` }); delete r[k]; }
      for (const [k, vals] of Object.entries(RULE_VALUES)) if (r[k] !== undefined && !vals.includes(r[k])) { changes.push({ kind: 'remove', where, from: `color_rules: ${kv(k, r[k])}` }); delete r[k]; }
    }
  };
  const buttons = (list: any, where: string, keys: Set<string>) => {
    if (!Array.isArray(list)) return;
    for (const b of list) {
      if (!b || typeof b !== 'object') continue;
      const bw = `${where ? where + ', ' : ''}${b.name ?? b.icon ?? 'knap'}`;
      for (const k of Object.keys(b)) if (!keys.has(k)) { changes.push({ kind: 'remove', where: bw, from: kv(k, b[k]) }); delete b[k]; }
    }
  };
  // controls: v1 names that v2 reads as its own; [] meant none in v1 but shows all in v2
  const controls = (o: any, where: string, path: (string | number)[]) => {
    if (o.controls === undefined) return;
    if (!Array.isArray(o.controls)) { changes.push({ kind: 'remove', where, from: kv('controls', o.controls) }); delete o.controls; return; }
    if (!o.controls.length) { changes.push({ kind: 'ask', ask: 'controls', where, from: 'controls: []', path: [...path, 'controls'] }); return; }
    const mapped = [...new Set((o.controls as string[]).flatMap((x) => V1_CTL[x] ?? (V2_CTL.has(x) ? [x] : [])))];
    const same = mapped.length === o.controls.length && mapped.every((x, i) => x === o.controls[i]);
    if (same) return;
    if (!mapped.length) { changes.push({ kind: 'remove', where, from: kv('controls', o.controls) }); delete o.controls; return; }
    changes.push({ kind: 'convert', where, from: kv('controls', o.controls), to: kv('controls', mapped) });
    o.controls = mapped;
  };
  // version 1's settings that version 2 has under another name or value, on the card and on entities
  const legacy = (o: any, where: string, card: boolean) => {
    const layout: string = VALUES.layout.includes(next.layout) ? next.layout : 'tiles';
    const tiled = layout === 'tiles' || layout === 'grid';
    /** the old lines go, and the new ones come where they are not set already. An empty to: v2 does it by itself. None: it is gone */
    const move = (keys: string[], to?: Record<string, unknown>) => {
      const from = keys.filter((k) => o[k] !== undefined).map((k) => kv(k, o[k])).join(', ');
      const put = Object.entries(to ?? {}).filter(([k]) => o[k] === undefined || keys.includes(k));
      for (const k of keys) delete o[k];
      for (const [k, v] of put) o[k] = v;
      if (put.length) changes.push({ kind: 'convert', look: true, where, from, to: put.map(([k, v]) => kv(k, v)).join(', ') });
      else changes.push({ kind: to && !Object.keys(to).length ? 'same' : 'remove', where, from });
    };
    const has = (k: string) => o[k] !== undefined;
    const num = (v: unknown, def: number) => { const n = v === undefined || v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? Math.max(0, n) : def; };

    if (card) {
      if (has('card_plain')) move(['card_plain'], o.card_plain === true ? { card_background: 'none' } : {});
      if (has('card_corners')) move(['card_corners'], o.card_corners === 'square' ? { card_radius: 0 } : o.card_corners === 'custom' && !has('card_radius') ? { card_radius: 12 } : {});
      if (has('shape')) {
        const own = o.shape === 'custom', usual = o.shape === (layout === 'chips' ? 'pill' : 'rounded');
        const px = own ? num(o.radius, 12) : SHAPE[o.shape as string];
        // rows in a list have no shape in version 2
        move(own ? ['shape', 'radius'] : ['shape'], usual ? {} : px === undefined || layout === 'list' ? undefined : { item_radius: px });
      }
      if (has('radius')) move(['radius']);
      if (has('background')) {
        const b = o.background;
        // rows in a list have no background in version 2, as they had none by themselves in version 1
        move(['background'], b === (layout === 'list' ? 'transparent' : 'filled') ? {} : layout === 'list' ? undefined : b === 'outlined' ? { item_fill: false } : b === 'transparent' ? { item_fill: false, item_border: false } : undefined);
      }
      if (has('gap')) {
        const n = num(o.gap, NaN), [lo, hi] = GAP[layout];
        move(['gap'], Number.isNaN(n) ? undefined : n <= lo ? { density: 'compact' } : n >= hi ? { density: 'airy' } : {});
      }
      if (o.size === 'xs' || o.size === 'xl') move(['size'], { size: o.size === 'xs' ? 's' : 'l' });
      if (o.title_size === 'xl') move(['title_size'], { title_size: 'l' });
      if (o.color_mode === 'state') move(['color_mode'], {});
      if (o.color_mode === 'static') move(['color_mode'], { color_mode: 'fixed', ...(o.color ? {} : { color: 'primary' }) });
      if (has('button_color')) move(['button_color'], o.button_color ? { buttons_color: o.button_color } : {});
      if (has('controls_autoclose')) { const n = num(o.controls_autoclose, NaN); move(['controls_autoclose'], Number.isNaN(n) ? undefined : { slider_autoclose: n }); }
      // version 2 sorts the entities you picked as soon as sort_by is there. Version 1 sorted by name without it
      if (has('sort_manual')) move(['sort_manual'], o.sort_manual !== true ? undefined : has('sort_by') ? {} : { sort_by: 'name' });
      // only tiles and lists had the switch
      if (has('show_switch') && (layout === 'tiles' || layout === 'list')) move(['show_switch'], o.show_switch === false ? { show_toggle: false } : {});
    }
    // an empty list shows nothing under the name, in both versions, but the editor keeps no empty lists on the card
    if (card && Array.isArray(o.secondary_info) && !o.secondary_info.length) { changes.push({ kind: 'convert', where, from: 'secondary_info: []', to: 'secondary_info: none' }); o.secondary_info = 'none'; }
    // the older name of an entity's id, which version 1 took too
    if (!card && typeof o.entity_id === 'string' && !has('entity')) move(['entity_id'], { entity: o.entity_id });
    if (has('big_value')) {
      // only tiles and the grid had it. false on an entity matters only where the card's values are big
      const lifted = !card && next.value_style === 'hero';
      move(['big_value'], !tiled ? undefined : o.big_value === true ? (lifted ? {} : { value_style: 'hero' }) : lifted ? { value_style: 'quiet' } : {});
    }
    if (o.indicator === 'corner_badge') move(['indicator'], { indicator: 'badge' });
    // the state in words is always on the item now. On an entity it also took the place of the card's marker
    if (o.indicator === 'state_label') move(['indicator'], !card && next.indicator && next.indicator !== 'none' ? { indicator: 'none' } : {});
    if (has('buttons_position')) {
      const v = o.buttons_position;
      const moved = !card && next.buttons_align && next.buttons_align !== 'auto';
      move(['buttons_position'], v === 'auto' ? {}
        : layout === 'list' ? (v === 'right' ? {} : undefined)
        : !tiled ? undefined
        : v === 'right' ? { buttons_align: layout === 'tiles' ? 'inline' : 'right' }
        : v === 'left' ? { buttons_align: 'left' }
        : v === 'below' ? (moved ? { buttons_align: 'left' } : {}) : undefined);
    }
    if (Array.isArray(o.buttons_order)) {
      const l = [...new Set(o.buttons_order.map(orderKey))];
      if (JSON.stringify(l) !== JSON.stringify(o.buttons_order)) move(['buttons_order'], { buttons_order: l });
    }
    if (has('device_controls_order')) move(['device_controls_order'], o.device_controls_order === 'buttons' ? {} : undefined);
    if (o.media_cover === true) move(['media_cover'], {});
    if (o.media_title_as_name === true) move(['media_title_as_name'], {});
    if (layout === 'tiles' && ['low', 'medium', 'high'].includes(o.media_cover_bg)) move(['media_cover_bg'], {});
  };

  // old spellings that v2 still reads, on the card and on entities
  const spellings = (o: any, where: string, card: boolean) => {
    if (o.show_switch !== undefined) {
      if (o.show_toggle === undefined && !card) { changes.push({ kind: 'convert', where, from: kv('show_switch', o.show_switch), to: kv('show_toggle', o.show_switch) }); o.show_toggle = o.show_switch; }
      else changes.push({ kind: 'remove', where, from: kv('show_switch', o.show_switch) });
      delete o.show_switch;
    }
    if (o.name_hide_device !== undefined && o.name_mode === undefined && (o.name_hide_device || !card)) {
      const m = o.name_hide_device ? 'entity' : 'full';
      changes.push({ kind: 'convert', where, from: kv('name_hide_device', o.name_hide_device), to: kv('name_mode', m) }); o.name_mode = m; delete o.name_hide_device;
    } else if (o.name_hide_device !== undefined) { changes.push({ kind: 'remove', where, from: kv('name_hide_device', o.name_hide_device) }); delete o.name_hide_device; }
    if (o.item_style !== undefined && card) {
      const st = o.item_style;
      const fill = st === 'theme', border = st !== 'plain';
      const parts: string[] = [];
      if (o.item_fill === undefined && !fill) { o.item_fill = false; parts.push('item_fill: false'); }
      if (o.item_border === undefined && !border) { o.item_border = false; parts.push('item_border: false'); }
      changes.push(parts.length ? { kind: 'convert', where, from: kv('item_style', st), to: parts.join(', ') } : { kind: 'remove', where, from: kv('item_style', st) });
      delete o.item_style;
    }
    if (o.icon_style === 'icon') { changes.push({ kind: 'convert', where, from: 'icon_style: icon', to: 'icon_style: engrave' }); o.icon_style = 'engrave'; }
    if (o.card_background === 'transparent') { changes.push({ kind: 'convert', where, from: 'card_background: transparent', to: 'card_background: none' }); o.card_background = 'none'; }
    if (card && (o.title_style === 'line' || o.title_style === 'fill')) {
      if (o.title_decoration === undefined) { changes.push({ kind: 'convert', where, from: kv('title_style', o.title_style), to: kv('title_decoration', o.title_style) }); o.title_decoration = o.title_style; }
      else changes.push({ kind: 'remove', where, from: kv('title_style', o.title_style) });
      delete o.title_style;
    }
    // one line split with gaps: read as lanes, so it becomes the entity's own button lines
    if (!card && Array.isArray(o.buttons_order) && o.button_rows === undefined) {
      const rows = legacyRows(o.buttons_order);
      if (rows) { changes.push({ kind: 'convert', where, from: kv('buttons_order', o.buttons_order), to: 'button_rows' }); o.button_rows = rows; delete o.buttons_order; }
    }
  };

  legacy(next, '', true);
  spellings(next, '', true);
  for (const k of Object.keys(next)) if (!KNOWN.has(k)) { changes.push({ kind: 'remove', where: '', from: kv(k, next[k]) }); delete next[k]; }
  values(next, '', KNOWN);
  // what a person has of their own. null means "nothing here" and is read
  if (next.looks !== undefined && (!next.looks || typeof next.looks !== 'object' || Array.isArray(next.looks))) { changes.push({ kind: 'remove', where: '', from: kv('looks', next.looks) }); delete next.looks; }
  for (const [who, l] of Object.entries<any>(next.looks ?? {})) {
    if (!l || typeof l !== 'object') { changes.push({ kind: 'remove', where: who, from: kv('looks', l) }); delete next.looks[who]; continue; }
    for (const k of Object.keys(l)) if (!CARD_MINE.keys.has(k)) { changes.push({ kind: 'remove', where: who, from: kv(k, l[k]) }); delete l[k]; }
    values(l, who, CARD_MINE.keys);
  }
  rules(next.color_rules, '');
  buttons(next.buttons, '', BUTTON_KEYS);
  buttons(next.title_buttons, '', TITLE_BUTTON_KEYS);
  controls(next, '', []);

  // entities and customize entries
  const row = (o: any, where: string, keys: Set<string>, path: (string | number)[]) => {
    legacy(o, where, false);
    spellings(o, where, false);
    for (const k of Object.keys(o)) if (!keys.has(k)) { changes.push({ kind: 'remove', where, from: kv(k, o[k]) }); delete o[k]; }
    values(o, where, keys);
    rules(o.color_rules, where);
    buttons(o.buttons, where, BUTTON_KEYS);
    controls(o, where, path);
  };
  (next.entities ?? []).forEach((e: any, i: number) => {
    if (!e || typeof e !== 'object') return;
    if (e.type === 'section' || e.type === 'divider') {
      for (const k of Object.keys(e)) if (!SECTION_KEYS.has(k)) { changes.push({ kind: 'remove', where: e.label ?? e.type, from: kv(k, e[k]) }); delete e[k]; }
      return;
    }
    row(e, e.name ?? (e.entity ?? e.entity_id ? nameOf(e.entity ?? e.entity_id) : `#${i + 1}`), ROW_KEYS, ['entities', i]);
  });
  (next.customize ?? []).forEach((e: any, i: number) => { if (e && typeof e === 'object') row(e, e.entity ?? `customize #${i + 1}`, CUSTOMIZE_KEYS, ['customize', i]); });

  // a colour rule that only colours the indicator does nothing where there is no indicator
  const noInd = (v: unknown) => v === undefined || v === 'none';
  const affects = (list: any, where: string, path: (string | number)[], ind: unknown) => {
    if (!Array.isArray(list) || !noInd(ind)) return;
    list.forEach((r: any, i: number) => { if (r?.affects === 'indicator') changes.push({ kind: 'ask', ask: 'affects', where, from: 'affects: indicator', path: [...path, i, 'affects'] }); });
  };
  const cardInd = next.indicator;
  const anyRowInd = (next.entities ?? []).some((e: any) => e && typeof e === 'object' && !noInd(e.indicator)) || (next.customize ?? []).some((e: any) => !noInd(e?.indicator));
  if (!anyRowInd) affects(next.color_rules, '', ['color_rules'], cardInd);
  (next.entities ?? []).forEach((e: any, i: number) => { if (e && typeof e === 'object' && e.entity) affects(e.color_rules, e.name ?? nameOf(e.entity), ['entities', i, 'color_rules'], e.indicator ?? cardInd); });

  return { next, changes };
}

/** answer an ask. controls: [] becomes "no buttons" (show_controls: false) or goes, so every button shows.
    affects: indicator goes, so the rule colours the whole item, or (yes false) the card or entity gets a dot to colour */
export function answer(cfg: CardConfig, c: Change, yes: boolean): CardConfig {
  const next: any = structuredClone(cfg);
  if (!c.path) return next;
  let o = next;
  for (const p of c.path.slice(0, -1)) o = o?.[p];
  if (!o) return next;
  if (c.ask === 'affects') {
    if (yes) delete o.affects;
    else { const owner = c.path[0] === 'entities' ? next.entities[c.path[1] as number] : next; owner.indicator = 'dot'; }
    return next;
  }
  delete o.controls;
  if (yes) o.show_controls = false;
  return next;
}
