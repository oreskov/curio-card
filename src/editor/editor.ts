/* The visual editor: a recipe first, then three steps (Content, Look, Taps and buttons) and Advanced.
   It only stores what differs from the defaults. */
import { LitElement, html, nothing, css, unsafeCSS, type TemplateResult } from 'lit';
import type { Customize, EntityOverrides, CustomButton, TitleButton, CardConfig, Condition, EntityRow, HomeAssistant, Rule, SectionRow, ColorRule, GroupRule, GroupLook, ThemeId, LayoutId } from '../types';
import { SECONDARY, SECONDARY_FOR, deviceStatus } from '../engine/secondary';
import { translator, fill, type Translator } from '../i18n';
import { FIELDS, OPERATORS, FIELD_BY_ID, OPERATOR_BY_ID, createFilterEngine, createRequire, cleanRules, splitList, condComplete, condMatches, areaName, parseFor, formatFor, resolveTarget } from '../engine/filter';
import { keepPixels } from '../pixels';
import { cssColor, HA_COLOR_NAMES } from '../engine/color';
import { isId, swapEntity } from './swap';
import { aimAt, opsFor, isList, rawValue, valueTokens, oddOf, skipped, targetsOf, targetCount, isWild, stateWord, regWord, scopeOf, wildCount, forWords, FOR_PRESETS, dcWord, attrWord } from './sentence';
import { RECIPES, RECIPE_CATS } from './recipes';
import { leftovers } from './leftovers';
import { MODES as AL_MODES, AI as AL_ICON } from '../render/alarm';
import { COLOR_PRESETS } from './rule-presets';
import { KNOWN, audit, answer, type Change } from './migrate';
import { isSeparator, lessMotion, tryInner, SEP_KEYS, type SeparatorConfig } from '../separator';
import { ranOn } from '../runs';
import { sayReveal } from '../engine/action';
import { isWelcome, WEL_KEYS, type WelcomeConfig } from '../welcome-data';
import { AS, sees } from '../viewer';
import { asNow, both, seeAs } from './viewers';
import { stay } from './stay';
import { within } from '../arrange';
import { flick, keyPress } from './flick';
import { FRAME_KEYS, heldIn, isFrame, type Held } from '../frame';
import { cardsCss, cardsPage, type CardsState } from './cards-editor';
import { alone, cardUsers, cardWho, forPerson, peopleCss, peopleTop, whoField, whoMark, withWho, type PeopleHost } from './card-people';
import { coverAuto, COVERS, filled } from '../render/cover';
import { CARD_MINE, GROUP_BTN, limited, PARTS, SEEK, dropWho, whoSet } from '../personal-card';
import { whoText, type User } from './viewers';
import type { Who } from '../types';
import { cardKind, switchKind, type CardKind, type Stash } from './kinds';
import { buttonGone, boardItem, welcomePage, welEdCss, type WelHost, type WelState } from './welcome-editor';
import { messagesPage } from './messages-editor';
import { isMessages, MSG_KEYS, SHOW } from '../messages-data';
import { laneBoard, placed } from './lanes';
import { separatorPage, separatorWho, sepCss, sepFor, type SepHost } from './separator-editor';
import { separatorRecipes, sepRecipeCss, type SepRecipe, type SepRecipeState } from './separator-recipes';
import { addShared, areaLabel, changed, exactIds, inherited, PARTS as CHANGES, saveSolo, soloAt, soloId, whomEntry, whomOf, whoms, without, type Part, type Whom } from './found';
import { customizeMatches, FILTER_LIMIT, groupOf, groupLabel, sortGroups, createItemSource } from '../engine/items';
import { itemName, kindOf, nameMode, type NameMode } from '../engine/model';
import { chosenSwitches, deviceSiblings, deviceNumbers, deviceSwitches, devLook, devWho, isRole, roleOf, rowsHere, shortName, shownSiblings } from '../render/device';
import { autoPlace, legacyRows, looksOf, placeIn, rowsOf, LANES, type Lane } from '../render/item';
import type { ButtonLook, ButtonRow, ControlId, HassEntity, Kind } from '../types';

/** a number that can be set. A sensor can't */
const SETTABLE = /^(number|input_number)\./;
const VC = ['auto', 'item', 'title', 'neutral'];
const CONTROL_GROUPS: [Kind, ControlId[]][] = [
  ['light', ['brightness', 'kelvin', 'color']], ['cover', ['cover_buttons', 'cover_position', 'cover_tilt']], ['fan', ['fan_speed', 'fan_buttons']],
  ['media', ['media_buttons', 'media_progress', 'media_volume', 'media_source']], ['climate', ['climate_target', 'climate_modes']], ['vacuum', ['vacuum_buttons', 'vacuum_fan', 'vacuum_rooms']], ['lock', ['lock']], ['alarm', ['alarm_home', 'alarm_away', 'alarm_night', 'alarm_vacation', 'alarm_bypass']], ['select', ['select']], ['number', ['number_slider']],
  ['timer', ['timer_buttons', 'timer_time']], ['humidifier', ['humidity_target', 'humidity_modes']], ['update', ['update_install', 'update_backup', 'update_skip']], ['date', ['date_day', 'date_time']],
];
import { I } from '../render/icons';
import { moveFocus } from '../focus';
import { isRange, MI } from '../render/more';

import { canVideo } from '../engine/video';
import { barStyle } from '../render/meter';
import { fieldText, hassWordsReady, loadHassWords, domainName, domIcon, optText, svcText } from './pickers';
import { THING_ICON } from './rich';
import { fieldCss, fieldInput, thingChips } from './fields';
import { leadsTo, loadViews, namedOf, pageName } from './pages';
import { fullName, idOf, joinNamed, outersFor, sameName, type RevealAct, type Reveal } from '../reveal';
import { labelsOf, loadLabels } from './labels';
import { asState, homeOf, secretAttr, suggest } from './suggest';
import { fold, rank, type Hay } from './search';
import { placeFloat, holds, floatWatch, anchorHidden, keepInView, FLOAT_CSS } from './float';
import { at, cutFrom, follow, moveUnder, putUnder, standsIn, takeOut, under, type Cut } from './clip-cut';
import { clipGet, clipKeep, clipSet, clipClear, clipTake, clipWatch, type ClipFrom, type ClipKind } from './clip';
import { fitButton, fitRules, type ClipNote, type Spot, type Subject } from './clip-fit';
import { THEMES } from '../themes/index';
import { LIGHT_THEMES } from '../scheme';

const DEFAULTS: Record<string, unknown> = {
  section_style: 'plain', line_theme: 'theme', line_motion: 'none', image_height: 'auto', image_fit: 'fit', theme: 'glass', scheme: 'auto', layout: 'tiles', density: 'normal', color_mode: 'entity', group_by: 'none', show_graph: true, value_scale: true, show_controls: true, sliders: 'tap', slider_autoclose: 8,
  show_icon: true, show_state: true, show_value: true, sort_dir: 'asc', graph_hours: 24, card_background: 'theme', only_active: false,
  hide_unavailable: false, hide_when_empty: false, max_items: 0, columns: 0, title: '', empty_text: '', color: '',
  card_opacity: 100, hide_border: false, hide_shadow: false, card_radius: -1, title_size: 'm', title_align: 'left', show_summary: true,
  size: 'm', item_style: 'theme', button_names: 'auto', align: 'stretch', text_align: 'auto', show_name: true, group_count: true, group_collapsible: true, group_closed: false,
};
/** how many names already in use are offered at first */
const RV_NAMES = 8;
const ON_OFF = ['light', 'switch', 'fan', 'input_boolean', 'siren', 'humidifier', 'group', 'cover', 'valve', 'lock', 'media_player', 'climate', 'automation'];
/** how a suggestion is shown: its name, what is really stored, a picture and where it belongs */
interface Sugg { name: string; sub?: string; icon?: string; so?: HassEntity; tag?: string }
const KIND_ICON: Record<string, string> = { '': 'mdi:auto-fix', none: 'mdi:cancel', toggle: 'mdi:power', 'more-info': 'mdi:information-outline', navigate: 'mdi:view-dashboard-outline', curio: 'mdi:eye-outline', url: 'mdi:open-in-new', 'perform-action': 'mdi:play-circle-outline', assist: 'mdi:microphone-outline' };
const FIELD_ICON: Record<string, string> = { state: 'mdi:circle-slice-8', domain: 'mdi:shape-outline', entity_id: 'mdi:identifier', name: 'mdi:format-text', area: 'mdi:sofa', floor: 'mdi:home-floor-1', label: 'mdi:label-outline', device: 'mdi:devices', device_class: 'mdi:tag-outline', attribute: 'mdi:code-braces', last_changed: 'mdi:clock-outline', last_updated: 'mdi:update' };
const CONTENT_KEYS = ['entities', 'filter', 'for', 'not_for'];
/** what a reset of the look leaves alone */
const WEL_CONTENT = ['mode', 'for', 'not_for', 'blocks', 'weather', 'temperature', 'lights'];
const FRAME_CONTENT = ['mode', 'cards', 'for', 'not_for'];
const MSG_CONTENT = ['mode', 'messages', 'for', 'not_for'];
const SEP_CONTENT = ['mode', 'style', 'title', 'subtitle', 'icon', 'source', 'values', 'level_entity', 'level_min', 'level_max', 'buttons', 'for', 'not_for'];
/** Home Assistant makes a new editor when the person looks at the YAML and comes back. The settings put aside by a switch
    between card, separator and welcome are found again as long as the card is the one that was left */
const KEPT: { cfg: string; stash: Stash } = { cfg: '', stash: {} };

/** what an entity must be able to do for a single button to be there */
const PART_FEAT: Record<string, number> = { [GROUP_BTN]: 524288, 'climate_modes:preset': 16, 'climate_modes:fanm': 8, media_prev: 16, media_next: 32, [SEEK]: 2, cover_stop: 8, fan_swing: 2, fan_direction: 4 };
const PART_NAME: Record<string, string> = { [GROUP_BTN]: 'c_media_group', 'climate_modes:hvac': 'hvac_mode', 'climate_modes:preset': 'preset', 'climate_modes:fanm': 'fan_mode', media_prev: 'prev', media_play: 'pc_play', media_next: 'next', [SEEK]: 'pc_seek', cover_open: 'open', cover_stop: 'stop', cover_close: 'close', fan_swing: 'swing', fan_direction: 'pc_dir', vacuum_start: 'start', vacuum_dock: 'dock', vacuum_locate: 'locate', timer_play: 'tm_playpause', timer_stop: 'tm_stop', timer_add: 'tm_add', vacuum_map: 'map' };
const dom = (so: HassEntity) => so.entity_id.split('.')[0];
const feat = (so: HassEntity) => Number(so.attributes.supported_features ?? 0);
const cmodes = (so: HassEntity) => (so.attributes.supported_color_modes ?? []) as string[];
const many = (so: HassEntity, a: string) => Array.isArray(so.attributes[a]) && so.attributes[a].length > 1;
/** a player with video that lets its app or source be chosen */
const canSource = (so: HassEntity, hass?: HomeAssistant) => canVideo(so, hass) && !!(feat(so) & 2048);
/** the built-in pieces of the button area, the type they belong to, and whether an entity can do them */
const CAN: [string, Kind, (so: HassEntity, hass?: HomeAssistant) => boolean][] = [
  ['brightness', 'light', (so) => dom(so) === 'light' && cmodes(so).some((x) => x !== 'onoff')],
  ['kelvin', 'light', (so) => dom(so) === 'light' && cmodes(so).includes('color_temp')],
  ['color', 'light', (so) => dom(so) === 'light' && cmodes(so).some((x) => ['hs', 'rgb', 'rgbw', 'rgbww', 'xy'].includes(x))],
  ['cover_position', 'cover', (so) => /^(cover|valve)$/.test(dom(so)) && !!(feat(so) & 4)],
  ['cover_tilt', 'cover', (so) => dom(so) === 'cover' && !!(feat(so) & 128)],
  ['cover_buttons', 'cover', (so) => /^(cover|valve)$/.test(dom(so))],
  ['fan_speed', 'fan', (so) => dom(so) === 'fan' && !!(feat(so) & 1)],
  ['fan_buttons', 'fan', (so) => dom(so) === 'fan' && !!(feat(so) & 6)],
  ['climate_target', 'climate', (so) => (dom(so) === 'climate' && (so.attributes.temperature != null || isRange(so))) || (dom(so) === 'water_heater' && so.attributes.temperature != null && !!(feat(so) & 1))],
  ['climate_modes', 'climate', (so) => dom(so) === 'climate' && (many(so, 'hvac_modes') || many(so, 'preset_modes') || many(so, 'fan_modes'))],
  ['vacuum_buttons', 'vacuum', (so) => /^(vacuum|lawn_mower)$/.test(dom(so))],
  ['vacuum_fan', 'vacuum', (so) => dom(so) === 'vacuum' && many(so, 'fan_speed_list')],
  ['vacuum_rooms', 'vacuum', (so) => dom(so) === 'vacuum' && !!(feat(so) & 16384)],
  ['number_slider', 'number', (so) => /^(number|input_number)$/.test(dom(so))],
  ['media_buttons', 'media', (so) => dom(so) === 'media_player'],
  ['media_volume', 'media', (so) => dom(so) === 'media_player' && !!(feat(so) & (4 | 1024))],
  ['media_source', 'media', (so, hass) => canSource(so, hass)],
  ['timer_buttons', 'timer', () => true], ['timer_time', 'timer', () => true],
  ['humidity_target', 'humidifier', (so) => so.attributes.humidity != null], ['humidity_modes', 'humidifier', (so) => !!(feat(so) & 1) && many(so, 'available_modes')],
  ['update_install', 'update', (so) => !!(feat(so) & 1)], ['update_backup', 'update', (so) => (feat(so) & 9) === 9], ['update_skip', 'update', (so) => !so.attributes.auto_update],
  ['date_day', 'date', (so) => dom(so) !== 'time' && so.attributes.has_date !== false], ['date_time', 'date', (so) => dom(so) !== 'date' && so.attributes.has_time !== false],
];
/** chips with a text of their own, which a name can replace (the modes of a thermostat are several chips, so not those) */
const NAMED = new Set(['brightness', 'kelvin', 'color', 'cover_position', 'cover_tilt', 'fan_speed', 'number_slider', 'media_volume', 'media_source', 'vacuum_fan', 'vacuum_rooms', 'timer_time', 'humidity_target', 'humidity_modes', 'update_install', 'update_backup', 'update_skip', 'date_day', 'date_time']);
/** the icon in front of each folding group's title */
const BLK_ICON: Record<string, string> = {
  base: 'mdi:palette-outline', title: 'mdi:format-title', items: 'mdi:view-grid-outline', colors: 'mdi:invert-colors', groups: 'mdi:layers-outline', 'card-who': 'mdi:account-eye-outline', reveal: 'mdi:eye-outline',
  'sep-title': 'mdi:format-title', 'sep-meter': 'mdi:gauge', 'sep-line': 'mdi:vector-line', 'sep-buttons': 'mdi:gesture-tap-button', 'sep-tap': 'mdi:gesture-tap', 'sep-motion': 'mdi:motion-outline', 'sep-space': 'mdi:arrow-expand-vertical', 'sep-who': 'mdi:account-eye-outline',
  'wel-sky': 'mdi:weather-partly-cloudy', 'wel-look': 'mdi:palette-outline', 'wel-more': 'mdi:home-lightbulb-outline', 'wel-who': 'mdi:account-eye-outline', 'msg-look': 'mdi:palette-outline',
};
/** kinds whose main value is a word, which a tile already keeps under the name */
const WORDS: string[] = ['alarm', 'person', 'text', 'vacuum', 'binary', 'lock'];
const LIST_NO = new Set(['media_progress', 'media_source', 'climate_modes', 'vacuum_fan', 'vacuum_rooms', 'fan_buttons', 'humidity_modes', 'update_backup', 'update_skip']);
/** the built-in controls there is room for: a list has no timeline, choices or extra buttons, and the grid and chips only what opens on a tap */
const ctlFits = (c: string, layout: string) => layout === 'tiles' || (layout === 'list' ? !LIST_NO.has(c) : c === 'select' || c.startsWith('alarm_'));
/** sliders that lie across the whole item when they are always shown, so they are no lane pieces then */
const WIDE = new Set(['brightness', 'kelvin', 'color', 'cover_position', 'cover_tilt', 'fan_speed', 'number_slider']);
const CTL_ICON: Record<string, unknown> = { brightness: I.sun, kelvin: I.thermo, color: I.palette, cover_position: I.updown, cover_tilt: I.tilt, cover_buttons: I.updown, fan_speed: I.fan, fan_buttons: I.swing,
  climate_target: I.thermo, climate_modes: I.mode, vacuum_buttons: I.play, vacuum_fan: I.fan, vacuum_rooms: I.rooms, number_slider: I.sliders, media_buttons: I.play, media_volume: I.vol, media_source: I.apps,
  timer_buttons: I.play, timer_time: MI.clock, humidity_target: MI.drop, humidity_modes: I.mode, update_install: MI.down, update_backup: I.check, update_skip: MI.skip, date_day: MI.day, date_time: MI.clock };

/** the blocks of the Look step, and the keys each one holds (a dot shows when one is set) */
const BLOCK_KEYS: Record<string, string[]> = {
  base: ['theme', 'scheme', 'layout', 'density', 'size'],
  title: ['title', 'title_size', 'title_align', 'title_style', 'title_accent', 'title_decoration', 'title_animation', 'title_animate_when', 'title_speed', 'title_color', 'show_summary', 'summary_color', 'summary_text', 'summary_text_one', 'summary_size', 'summary_tap', 'title_buttons', 'title_buttons_pos'],
  items: ['item_fill', 'item_border', 'item_radius', 'item_style', 'item_glow', 'icon_size', 'button_size', 'show_icon', 'icon_position', 'icon_style', 'show_name', 'name_mode', 'name_hide_device', 'long_text', 'show_state', 'show_value', 'value_style', 'value_color', 'value_scale', 'level_bar', 'image_height', 'image_fit', 'secondary_info', 'secondary_attribute', 'secondary_color', 'show_toggle', 'show_graph', 'media_compact', 'media_time', 'media_skip', 'media_cover', 'align', 'text_align', 'buttons_align', 'wide_items', 'columns', 'item_width'],
  colors: ['indicator', 'indicator_position', 'bubble_text', 'stripe_shape', 'stripe_gap', 'color_mode', 'color', 'color_rules'],
  groups: ['group_by', 'group_rules', 'group_order', 'group_look', 'group_rest_label', 'group_rest_show', 'group_count', 'group_collapsible', 'group_closed', 'group_size', 'group_align', 'group_style', 'line_theme', 'line_motion', 'line_motion_speed', 'line_motion_strength', 'group_color', 'card_background', 'card_opacity', 'card_radius', 'hide_border', 'hide_shadow'],
};
const BLOCKS = Object.entries(BLOCK_KEYS);
const BLK_STORE = 'curio-card-editor-blocks';

type Step = 'content' | 'look' | 'tap' | 'adv';
type RuleList = 'include' | 'exclude' | 'only_if';

const isEmpty = (v: unknown) =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v as object).length);

/** the settings without what Home Assistant itself writes in them */
const plain = (c: any) => JSON.stringify({ ...c, visibility: 0, grid_options: 0, layout_options: 0, view_layout: 0 });
function prune(cfg: CardConfig): CardConfig {
  const out: any = { ...cfg };
  for (const k of Object.keys(out)) {
    if (k === 'type') continue;
    if (k in DEFAULTS && JSON.stringify(out[k]) === JSON.stringify(DEFAULTS[k])) delete out[k];
    // an empty controls is from version 1, and stays until the box has asked what it shall do
    else if (isEmpty(out[k]) && k !== 'entities' && k !== 'blocks' && k !== 'controls' && !(k === 'cards' && out[k])) delete out[k];
  }
  if (out.filter) {
    const f: any = {};
    for (const l of ['include', 'exclude', 'only_if'] as RuleList[]) {
      const rules = (out.filter[l] ?? []).filter((r: Rule) => r?.conditions?.length);
      if (rules.length) f[l] = rules;
    }
    if (Object.keys(f).length) out.filter = f;
    else delete out.filter;
  }
  if (Array.isArray(out.entities) && !out.entities.length && out.filter) delete out.entities;
  return out;
}

async function loadHaComponents() {
  if (customElements.get('ha-entity-picker') && customElements.get('ha-form')) return;
  try {
    const helpers = await (window as any).loadCardHelpers?.();
    if (!helpers) return;
    const c = await helpers.createCardElement({ type: 'entities', entities: [] });
    await c?.constructor?.getConfigElement?.();
  } catch { /* the editor falls back to plain inputs */ }
}

export class CurioCardEditor extends LitElement {
  static properties = { hass: { attribute: false }, lovelace: { attribute: false }, _config: { state: true }, _sepR: { state: true }, _step: { state: true }, _src: { state: true }, _showChanged: { state: true }, _haReady: { state: true }, _open: { state: true }, _q: { state: true }, _ci: { state: true }, _openRow: { state: true }, _openBtn: { state: true }, _openCz: { state: true }, _fd: { state: true }, _czTo: { state: true }, _czNew: { state: true }, _copied: { state: true }, _blocks: { state: true }, _cp: { state: true }, _blTab: { state: true }, _blSel: { state: true }, _blAdd: { state: true }, _grpSel: { state: true }, _rcpOpen: { state: true }, _undo: { state: true }, _oldOpen: { state: true }, _cleanUndo: { state: true }, _swapped: { state: true }, _editVal: { state: true }, _rawVals: { state: true }, _crPick: { state: true } };

  hass?: HomeAssistant;
  /** the dashboard the card is on. Home Assistant gives it, and the editors of the cards in a frame ask for it */
  lovelace?: unknown;
  private _config?: CardConfig;
  private _step: Step = 'content';
  private _src: 'pick' | 'rule' = 'pick';
  private _showChanged = false;
  /** the open blocks of the Look step; kept between visits */
  private _blocks: Set<string> = (() => { try { const v = JSON.parse(localStorage.getItem(BLK_STORE) ?? 'null'); if (Array.isArray(v)) return new Set<string>(v); } catch { /* private mode */ } return new Set(['base']); })();
  /** "copy to other entities" for the open row */
  private _cp?: { row: string; what: string[]; to: number[]; mode: 'replace' | 'add'; done?: number };
  /** the recipe chooser: undefined follows whether the card has content */
  private _rcpOpen?: boolean;
  /** the card as it was before the last recipe, so it can be undone */
  private _undo?: { cfg: CardConfig; id: string; stash: Stash };
  /** what the welcome's page has open */
  private _wel: WelState = {};
  /** the settings of the kinds of card that are not in use (card, separator, welcome) */
  private _stash: Stash = {};
  private _oldOpen = false;
  /** the separator's own recipes: open or folded, and what the last one wrote by itself */
  private _sepR: SepRecipeState = {};
  private _sepBeat?: number;
  private _cleanUndo?: { cfg: CardConfig; n: number };
  private _haReady = false;
  private _srcSet = false;
  /** id of the open dropdown, and what is typed in an open value field */
  private _open: string | null = null;
  /** the value of a rule being typed right now (else it shows as a word) */
  private _editVal: string | null = null;
  /** rules show values as written (playing) instead of Home Assistant's words (Afspiller) */
  private _rawVals = (() => { try { return localStorage.getItem('curio-raw-values') === '1'; } catch { return false; } })();
  private _setRaw(v: boolean) { this._rawVals = v; try { localStorage.setItem('curio-raw-values', v ? '1' : '0'); } catch { /* private mode */ } }
  /** the switch between Home Assistant's words and the values as written, above a list of rules */
  private _rawOnce = false;
  private _forNoted = false;
  private _rawSwitch() {
    // one switch for the whole page: it sits above the first list of rules
    if (this._rawOnce) return nothing;
    this._rawOnce = true;
    const t = this.t;
    return html`<div class="rawsw" role="group" aria-label=${t('sn_show')}><button class=${this._rawVals ? '' : 'on'} aria-pressed=${this._rawVals ? 'false' : 'true'} @click=${() => this._setRaw(false)}>${t('sn_words')}</button><button class=${this._rawVals ? 'on' : ''} aria-pressed=${this._rawVals ? 'true' : 'false'} @click=${() => this._setRaw(true)}>${t('sn_raw')}</button></div>`;
  }
  /** what is typed in the search of an open menu */
  private _dq = '';
  /** fields of actions that are typed by hand */
  private _typedF = new Set<string>();
  /** the suggestion picked out with the arrow keys in an open text field, -1 for none */
  private _ci = -1;
  private _q = '';
  /** the entity row whose own settings are unfolded, and the button being edited */
  private _openRow: string | null = null;
  private _copied: string | null = null;
  private _unclip?: () => void;
  private _openBtn: string | null = null;
  /** the entry in Customise that is unfolded. Apart from the button, since an entry has buttons of its own */
  private _openCz: string | null = null;
  private _closeMenu = () => { if (this._open) this._open = null; };
  // Escape closes only the open menu: Home Assistant's dialog stays open, and focus goes back to the menu's button
  private _escMenu = (e: KeyboardEvent) => { if (e.key === 'Escape' && this._open) { e.preventDefault(); e.stopPropagation(); this._shut(true); } };

  setConfig(config: CardConfig) {
    if (!this._config && KEPT.cfg && JSON.stringify(config) === KEPT.cfg) this._stash = KEPT.stash;
    // another card in the same editor (a stack): what was cut is not here
    if (this._cut && plain(config) !== plain(this._config)) this._cut = undefined;
    this._config = config;
    if (!this._srcSet) {
      this._src = config.filter?.include?.length ? 'rule' : 'pick';
      this._srcSet = true;
    }
  }

  private _ran = () => this.requestUpdate();
  private _stay = (e: Event) => stay(e, this.renderRoot, () => this.updateComplete);
  private _pxOff?: () => void;
  /** the editor of a Curio card in a frame, inside the frame's own */
  private _inner = false;
  connectedCallback() {
    super.connectedCallback();
    this._inner = within(this, 'curio-card-editor');
    this._pxOff = keepPixels(this);
    document.addEventListener('click', this._closeMenu);
    this.addEventListener('click', this._stay, true);
    this.addEventListener('keydown', this._escMenu);
    this._unclip = clipWatch(() => this.requestUpdate()); ranOn.add(this._ran);
    loadHaComponents().then(() => (this._haReady = !!customElements.get('ha-entity-picker')));
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('click', this._closeMenu);
    this.removeEventListener('keydown', this._escMenu);
    this._unclip?.(); this._pxOff?.(); ranOn.delete(this._ran); SHOW.set();
    this._menuWatch?.(); this._menuWatch = undefined;
    clearInterval(this._sepBeat); this._sepBeat = undefined;
    // the next time the editor opens, the preview shows the card as the person sees it
    if (!this._inner) AS.set(null);
  }

  /* ---------------- dropdowns ----------------
     Our own menus, because the browser's own select box does not open reliably inside Home Assistant's dialog. */

  private _dd(id: string, value: string, opts: [string, string, string?][], pick: (v: string) => void, cls = 'tok b', shown?: string) {
    const open = this._open === id;
    // a long menu can be searched
    const long = opts.length > 10; const q = open && long ? this._dq.trim() : '';
    const list = !open ? [] : q ? rank(opts, (o): Hay => ({ n: fold(o[1]), id: fold(o[0]) }), q) : opts;
    const pics = opts.some((o) => o[2]);
    const cur = opts.find((o) => o[0] === value);
    const toggle = (e: Event) => { e.stopPropagation(); this._open = open ? null : id; this._dq = ''; if (!open) this._menuFocus = 'sel'; };
    return html`<span class="dd ${open ? 'open' : ''}">
      <button class="${cls} ddb" aria-haspopup="listbox" aria-expanded=${open ? 'true' : 'false'} @click=${toggle}
        @keydown=${(e: KeyboardEvent) => { if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); toggle(e); this._menuFocus = e.key === 'ArrowUp' && !cur ? 'last' : 'sel'; } }} title=${shown === '' && cur ? cur[1] : nothing}>${shown !== undefined ? shown : cur ? cur[1] : value || '–'}${I.chev}</button>
      ${open ? html`<div class="menu" role="listbox" popover="manual" @click=${(e: Event) => e.stopPropagation()} @keydown=${(e: KeyboardEvent) => this._ddKeys(e)}>
        ${long ? html`<div class="msr">${I.search}<input class="mq" .value=${this._dq} placeholder=${this.t('dd_search')} aria-label=${this.t('dd_search')} @input=${(e: Event) => { this._dq = (e.target as HTMLInputElement).value; this.requestUpdate(); }} /></div>` : nothing}
        ${list.map(([v, l, ic]) => html`<button role="option" aria-selected=${v === value ? 'true' : 'false'} class="${v === value ? 'on' : ''} ${pics ? 'pic' : ''}"
          @click=${(e: MouseEvent) => { this._shut(e.detail === 0); if (v !== value) pick(v); }}>${pics ? html`<ha-icon .icon=${ic ?? ''}></ha-icon><span>${l}</span>` : l}</button>`)}
        ${list.length ? nothing : html`<div class="mnote">${this.t('dd_none')}</div>`}
      </div>` : nothing}
    </span>`;
  }

  /** keys in an open dropdown: arrows, Home/End and the first letter move between the choices, Enter or Space picks
      (the button's own click), Escape closes only the menu, Tab closes it and moves on from its button */
  private _ddKeys(e: KeyboardEvent) {
    const menu = e.currentTarget as HTMLElement;
    const bs = [...menu.querySelectorAll<HTMLButtonElement>('button')];
    const at = bs.indexOf(this.renderRoot instanceof ShadowRoot ? (this.renderRoot.activeElement as HTMLButtonElement) : (null as any));
    const find = menu.querySelector<HTMLInputElement>('.mq'); const typing = !!find && e.composedPath()[0] === find;
    const go = (i: number) => { e.preventDefault(); const b = bs[(i + bs.length) % bs.length]; b?.focus({ preventScroll: true }); keepInView(menu, b, find ? 46 : 4); };
    if (typing && !['ArrowDown', 'ArrowUp', 'Tab', 'Enter'].includes(e.key)) return;
    if (typing && e.key === 'Enter') { e.preventDefault(); bs[0]?.click(); return; }
    // letters go to the search field where there is one
    if (find && !typing && ((e.key.length === 1 && /\S/.test(e.key)) || e.key === 'Backspace')) { find.focus({ preventScroll: true }); return; }
    if (e.key === 'ArrowDown') go(at + 1);
    else if (e.key === 'ArrowUp') go(at < 0 ? bs.length - 1 : at - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(bs.length - 1);
    else if (e.key === 'Tab') this._shut(true);
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      const k = fold(e.key);
      const i = bs.findIndex((b, j) => j > at && fold(b.textContent?.trim() ?? '').startsWith(k));
      const j = i >= 0 ? i : bs.findIndex((b) => fold(b.textContent?.trim() ?? '').startsWith(k));
      if (j >= 0) go(j);
    }
  }

  /** close the open menu; with refocus, focus goes back to its button or field (after a pick or Escape from the keyboard) */
  private _shut(refocus = false) {
    if (refocus) this._menuBack = this.renderRoot.querySelector<HTMLElement>('.dd.open > .ddb, .dd.open > input') ?? undefined;
    this._open = null;
  }

  /** a word in a rule becomes the field it is written in. all: what stands there is marked, so typing replaces it */
  private _typeIn(e: Event, id: string, all = false) {
    // the press stops here, or the editor's own click would close the list as it opens
    e.stopPropagation();
    this._editVal = id;
    this.updateComplete.then(() => { const i = this.renderRoot.querySelector<HTMLInputElement>(`input[data-id="${CSS.escape(id)}"]`); i?.focus(); if (all) i?.select(); });
  }

  /** a text field that suggests values from the house while you type */
  private _combo(id: string, value: string, from: string[] | (() => { list: string[]; rest: string[] }), set: (v: string) => void, placeholder: string, cls = 'tok in', about?: (v: string) => Sugg) {
    const open = this._open === id;
    const q = open ? this._q.trim() : '';
    // what fits is found when the menu opens. The rest is there for whoever types
    const { list: near, rest } = !open ? { list: [], rest: [] } : typeof from === 'function' ? from() : { list: from, rest: [] };
    // an entity is shown by its name, picture and room, whatever the list is for
    const info = (v: string): Sugg => { if (about) return about(v); const so = this.hass?.states?.[v]; return so ? { name: String(so.attributes.friendly_name ?? v), sub: v, so, tag: areaName(this.hass!, v) } : { name: v }; };
    // the same search as the pickers: any word order, Danish words, a typo forgiven
    const find = (l: string[]) => rank(l, (v): Hay => { const x = info(v); return { n: fold(x.name), id: fold(v), x: fold(x.tag ?? '') }; }, q);
    const full = !open ? [] : q && q !== value ? [...find(near), ...find(rest)] : near.length ? near : rest;
    const list = full.slice(0, 60);
    const hi = open && this._ci < list.length ? this._ci : -1;
    // the search word is taken out first: Chrome says "change" when the field goes, and it would be saved over the choice
    const take = (v: string, i: HTMLInputElement) => { this._open = null; this._ci = -1; i.value = value; set(v); };
    return html`<span class="dd ${open ? 'open' : ''}">
      <input class=${cls} data-id=${id} .value=${value} placeholder=${placeholder} autocomplete="off" role="combobox" aria-expanded=${open && list.length ? 'true' : 'false'}
        @click=${(e: Event) => { e.stopPropagation(); if (!open) { this._q = (e.target as HTMLInputElement).value; this._ci = -1; this._open = id; } }}
        @focus=${(e: Event) => { this._q = (e.target as HTMLInputElement).value; this._ci = -1; this._open = id; }}
        @input=${(e: Event) => { this._q = (e.target as HTMLInputElement).value; this._ci = -1; this._open = id; }}
        @keydown=${(e: KeyboardEvent) => {
          const n = list.length;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) { this._q = (e.target as HTMLInputElement).value; this._ci = -1; this._open = id; return; }
            if (n) this._ci = e.key === 'ArrowDown' ? (hi + 1) % n : hi <= 0 ? n - 1 : hi - 1;
          } else if (e.key === 'Enter') {
            if (hi >= 0) { e.preventDefault(); take(list[hi], e.target as HTMLInputElement); }
            else (e.target as HTMLInputElement).blur();
          }
        }}
        @change=${(e: Event) => set((e.target as HTMLInputElement).value)}
        @blur=${() => setTimeout(() => {
          if (this._open === id) this._open = null;
          // left without a new choice, it is the word again
          if (this._editVal === id && ((this.renderRoot as ShadowRoot).activeElement as HTMLElement | null)?.dataset.id !== id) this._editVal = null;
        }, 180)} />
      ${open && list.length ? html`<div class="menu wide" role="listbox" popover="manual" @mousedown=${(e: Event) => e.preventDefault()} @click=${(e: Event) => e.stopPropagation()}>
        ${list.map((v, i) => {
          const x = info(v); const pic = x.so || x.icon; const two = !!x.sub && x.sub !== x.name;
          return html`<button role="option" tabindex="-1" class="${v === value ? 'on' : ''} ${two || pic || x.tag ? 'rich' : ''} ${i === hi ? 'hi' : ''}" title=${v} @click=${(e: Event) => take(v, (e.currentTarget as HTMLElement).closest('.dd')!.querySelector('input')!)}>${x.so ? html`<ha-state-icon .hass=${this.hass} .stateObj=${x.so}></ha-state-icon>` : x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : nothing}<span class="mt2"><span class="mn">${x.name}</span>${two ? html`<span class="ms">${x.sub}</span>` : nothing}</span>${x.tag ? html`<span class="mtag">${x.tag}</span>` : nothing}</button>`;
        })}
        ${full.length > list.length ? html`<div class="mnote">${this.t('cb_more').replace('{n}', String(full.length - list.length))}</div>` : nothing}
      </div>` : nothing}
    </span>`;
  }

  /* the open menu lives in the top layer, placed by its button, so Home Assistant's dialog never cuts it off */
  private _menuWatch?: () => void;
  /** what to focus in a menu that just opened from the keyboard */
  private _menuFocus?: 'sel' | 'last';
  /** the button or field to give focus back to once its menu has closed */
  private _menuBack?: HTMLElement;
  private _placeDd() {
    const menu = this.renderRoot.querySelector<HTMLElement>('.dd.open > .menu');
    const anchor = menu?.previousElementSibling as HTMLElement | null;
    if (!menu || !anchor) return false;
    const wide = menu.classList.contains('wide');
    placeFloat(menu, anchor, { minW: wide ? 0 : 170, maxW: wide ? 360 : 280, fitContent: true, listMax: 330, listMin: 120 });
    return true;
  }
  protected updated() {
    this.toggleAttribute('lt', this.hass?.themes?.darkMode === false);
    this._sepDemo();
    const placed = this._open ? this._placeDd() : false;
    if (placed && !this._menuWatch) {
      this._menuWatch = floatWatch((scrolled) => {
        const a = this.renderRoot.querySelector<HTMLElement>('.dd.open > .ddb, .dd.open > input');
        if (!a || (scrolled && anchorHidden(a))) { this._open = null; return; }
        if (!scrolled || !holds(this.renderRoot.querySelector<HTMLElement>('.dd.open > .menu'))) this._placeDd();
      });
    } else if (!placed && this._menuWatch) { this._menuWatch(); this._menuWatch = undefined; }
    if (placed && this._menuFocus) {
      const menu = this.renderRoot.querySelector<HTMLElement>('.dd.open > .menu')!;
      const bs = [...menu.querySelectorAll<HTMLButtonElement>('button')];
      const b = this._menuFocus === 'last' ? bs[bs.length - 1] : (menu.querySelector<HTMLButtonElement>('button.on') ?? bs[0]);
      this._menuFocus = undefined;
      moveFocus(b); keepInView(menu, b);
    }
    const hi = placed ? this.renderRoot.querySelector<HTMLElement>('.dd.open > .menu > .hi') : null;
    if (hi) keepInView(hi.parentElement as HTMLElement, hi);
    if (!this._open && this._menuBack) { moveFocus(this._menuBack); this._menuBack = undefined; }
  }

  private get t(): Translator {
    return translator(this.hass?.locale?.language ?? this.hass?.language);
  }

  /* persons: who can be chosen, whose settings are shown, and who sees what */
  private _pplOpen = false;
  private _us?: User[];
  private _ph(): PeopleHost { return { hass: this.hass, t: this.t, s: this._wel, up: () => this.requestUpdate(), c: this._config ?? ({} as CardConfig), put: (p) => this._set(p) }; }
  private _users() { return (this._us ??= cardUsers(this._ph())); }
  /** the settings as the person in "Se som" has them */
  private _eff() { return forPerson(this._ph()); }
  /** a change to a setting that can be somebody's own: theirs when they have a look, else everybody's */
  private _put(patch: Partial<CardConfig>) { forPerson(this._ph()).put(patch); }
  private _anyTheme(...ids: string[]) {
    const c = this._config; const looks = Object.values(c?.looks ?? {}).map((l) => l?.theme).filter(Boolean) as string[];
    return [c?.theme ?? 'glass', ...looks].some((x) => ids.includes(x));
  }
  private _whose(label: string) { const n = this._eff().name; return html`${label}${n ? html`<em class="wat">${this.t('we_only').replace('{n}', n)}</em>` : nothing}`; }
  private _who(w: Who, set: (w: Who) => void, label = this.t('we_who')) { return whoField(this._ph(), this._users(), w, set, label); }
  /** changes for several can limit who sees an entity too, and both have to fit. Then that is said under its own choice */
  private _whoToo(id?: string) {
    const h = this.hass; const us = this._users(); if (!id || !h) return nothing;
    const l = (this._config?.customize ?? []).filter((c) => c && limited(c) && soloId(c) !== id && customizeMatches(c, id, h));
    return l.length ? html`<p class="hint whotoo">${this.t('pc_too').replace('{n}', whoText(this.t, l.reduce<Who>((a, c) => both(a, c, us), {}), us))}</p>` : nothing;
  }
  private _mark(w: Who) { return whoMark(this._ph(), this._users(), w); }

  private _set(patch: Partial<CardConfig>) {
    let all = { ...this._config!, ...patch } as CardConfig;
    if (this._moving) all = takeOut(all, this._config, this._moving);
    const next = prune(all);
    this._config = next;
    this._undo = undefined;
    this._cleanUndo = undefined;
    this._swapped = undefined;
    this._keep(next);
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: next }, bubbles: true, composed: true }));
  }
  /** the page of a frame: which of its cards is open */
  private _frm: CardsState = {};
  private _keep(c: CardConfig) {
    const has = Object.keys(this._stash).length > 0 && Object.keys(c).length > 1;
    KEPT.cfg = has ? JSON.stringify(c) : ''; KEPT.stash = has ? this._stash : {};
  }

  /** apply a clean up, with Undo back to how the card was */
  private _clean(next: CardConfig, n: number) {
    const before = this._config!;
    this._oldOpen = false;
    this._config = next;
    this._set({});
    this._cleanUndo = { cfg: before, n };
  }

  /** Undo after a clean up: the card exactly as it was, also what the editor would have left out */
  private _unclean() {
    const { cfg } = this._cleanUndo!;
    this._cleanUndo = undefined;
    this._undo = undefined;
    this._config = cfg;
    this._keep(cfg);
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: cfg }, bubbles: true, composed: true }));
  }

  private _changedKeys() {
    return Object.keys(this._config ?? {}).filter((k) => k !== 'type' && k !== 'mode');
  }

  /* ---------------- top ---------------- */

  private _top() {
    const t = this.t;
    const keys = this._changedKeys();
    const nameOf = (id: string) => (this.hass?.states[id]?.attributes.friendly_name as string) || id;
    const { next: clean, changes } = this._config ? audit(this._config, nameOf) : { next: undefined, changes: [] as Change[] };
    const fixes = changes.filter((c) => c.kind !== 'ask');
    const asks = changes.filter((c) => c.kind === 'ask');
    return html`<div class="top">
      <div class="logo">${I.sparkle}</div>
      <div class="tt"><b>Curio Card</b><span>${t('ed_tagline')}</span></div>
      <button class="chg ${this._showChanged ? 'open' : ''}" @click=${() => (this._showChanged = !this._showChanged)}>${I.undo}${t('ed_changed')} · <b>${keys.length}</b></button>
    </div>
    ${fixes.length ? html`<div class="oldk"><div class="ok-h">${I.undo}<span>${fill(t(`${fixes.length === 1 ? 'ed_old1' : 'ed_old'}${fixes.some((c) => c.look) ? '_l' : ''}`), fixes.length)}</span>
        <button class="link" @click=${() => (this._oldOpen = !this._oldOpen)}>${t(this._oldOpen ? 'ed_old_hide' : 'ed_old_show')}</button>
        <button @click=${() => this._clean(clean!, fixes.length)}>${t('ed_old_btn')}</button></div>
      ${this._oldOpen ? html`<div class="ok-l">${[...new Set(fixes.map((c) => c.where))].map((w) => html`<div class="ok-w">${w || t('ed_old_card')}</div>
        <ul>${([['ed_old_new', (c: Change) => c.kind === 'convert' && !!c.look], ['ed_old_ren', (c: Change) => c.kind === 'convert' && !c.look]] as [string, (c: Change) => boolean][]).map(([k, is]) => {
            const l = fixes.filter((c) => c.where === w && is(c));
            return l.length ? html`<li><span class="ok-rm">${t(k)}</span></li>${l.map((c) => html`<li><code>${c.from}</code> → <code>${c.to}</code></li>`)}` : nothing; })}
          ${(['same', 'remove'] as const).map((k) => {
            const l = fixes.filter((c) => c.where === w && c.kind === k);
            return l.length ? html`<li><span class="ok-rm">${t(k === 'same' ? 'ed_old_same' : 'ed_old_rm')}</span>${l.map((c) => html`<code class="del">${c.from}</code>`)}</li>` : nothing; })}</ul>`)}</div>` : nothing}</div>` : nothing}
    ${asks.map((c) => html`<div class="oldk"><div class="ok-h">${I.undo}<span>${fill(t(c.ask === 'affects' ? 'ed_old_aff' : 'ed_old_ctl'), c.where || t('ed_old_card'))}</span></div>
      <div class="ok-b"><button @click=${() => this._clean(answer(this._config!, c, true), 1)}>${t(c.ask === 'affects' ? 'ed_old_aff_all' : 'ed_old_none')}</button>
        <button @click=${() => this._clean(answer(this._config!, c, false), 1)}>${t(c.ask === 'affects' ? 'ed_old_aff_dot' : 'ed_old_all')}</button></div></div>`)}
    ${this._cleanUndo ? html`<div class="undo">${I.undo}<span>${fill(t(this._cleanUndo.n === 1 ? 'ed_old_done1' : 'ed_old_done'), this._cleanUndo.n)}</span>
      <button @click=${() => this._unclean()}>${t('ed_rcp_undo')}</button><button class="x" aria-label=${t('ed_rcp_hide')} @click=${() => (this._cleanUndo = undefined)}>${I.x}</button></div>` : nothing}
    ${this._showChanged ? html`<div class="chglist">
      ${keys.length ? keys.map((k) => html`<span class="ck ${(isSeparator(this._config) ? SEP_KEYS : cardKind(this._config) === 'welcome' ? WEL_KEYS : isFrame(this._config) ? FRAME_KEYS : isMessages(this._config) ? MSG_KEYS : KNOWN).has(k) ? '' : 'old'}"><code>${k}</code><button title=${t('ed_reset')} @click=${() => this._set({ [k]: undefined } as any)}>${I.x}</button></span>`) : html`<span class="hint">–</span>`}
      ${keys.length ? html`<button class="ghost" @click=${() => { const keep: any = { type: this._config!.type }; for (const k of isSeparator(this._config) ? SEP_CONTENT : cardKind(this._config) === 'welcome' ? WEL_CONTENT : isFrame(this._config) ? FRAME_CONTENT : isMessages(this._config) ? MSG_CONTENT : CONTENT_KEYS) if ((this._config as any)[k]) keep[k] = (this._config as any)[k]; this._config = keep; this._set({}); }}>${t('ed_reset_all')}</button>` : nothing}
    </div>` : nothing}`;
  }

  private _steps() {
    const t = this.t;
    const s = (id: Step, n: string, label: string, extra = '') => html`<button class="${this._step === id ? 'on' : ''} ${extra}" @click=${() => (this._step = id)}>${n ? html`<span class="n">${n}</span>` : nothing}${label}</button>`;
    return html`<div class="steps">${s('content', '1', t('step_content'))}${s('look', '2', t('step_look'))}${s('tap', '3', t('step_tap'))}${s('adv', '', t('step_adv'), 'adv')}</div>`;
  }

  /* ---------------- step 1: content ---------------- */

  private _applyRecipe(id: string) {
    const r = RECIPES.find((x) => x.id === id)!;
    const t = this.t;
    const before = this._config!;
    const kept = this._stash;
    const kind = cardKind(before);
    const was = kind !== 'card';
    if (id === 'separator' || id === 'welcome' || id === 'cards' || id === 'messages') {
      if (kind === id) { this._rcpOpen = false; return; }
      this._swap(switchKind(before, kept, id as CardKind), id);
      return;
    }
    const patch: any = { ...r.config };
    // from another kind of card the card's own look comes back, and a separator's title follows along
    if (was) { const s = switchKind(before, kept, 'card'); this._stash = s.stash; this._config = s.next as unknown as CardConfig; }
    if (kind === 'separator' && before.title) delete patch.title;
    else if (id !== 'own') patch.title = t('r_' + id);
    for (const k of ['sort_by', 'sort_dir', 'only_active', 'color_rules', 'group_by']) if (!(k in patch)) patch[k] = undefined;
    // what belonged to the old content goes along with it
    const old = this._config!;
    if (this._hasContent(old)) {
      const inc = r.config.filter?.include;
      Object.assign(patch, leftovers(old, inc, !!inc && JSON.stringify(old.filter?.include) === JSON.stringify(inc), this.hass));
      // an empty card keeps a title the user wrote, but not the one a recipe gave it
      if (id === 'own' && RECIPES.some((x) => x.id !== 'own' && t('r_' + x.id) === old.title)) patch.title = undefined;
    }
    this._src = id === 'own' ? 'pick' : 'rule';
    this._set(patch);
    // a recipe replaces what the card shows, so it can be undone until the next change
    if (was || this._hasContent(before)) this._undo = { cfg: before, id, stash: kept };
    this._rcpOpen = false;
  }

  /** from one kind of card to another, with Undo */
  private _swap(s: { next: Record<string, unknown>; stash: Stash }, id: string) {
    const before = this._config!;
    const kept = this._stash;
    this._stash = s.stash;
    this._config = s.next as unknown as CardConfig;
    this._set({});
    this._src = this._config.filter?.include?.length && !this._config.entities?.length ? 'rule' : 'pick';
    if (Object.keys(before).length > 1) this._undo = { cfg: before, id, stash: kept };
    this._rcpOpen = id === 'back' ? undefined : false;
    this._step = 'content';
    this._oldOpen = false;
    this._frm = {};
  }

  private _applySepRecipe(id: SepRecipe, patch: Partial<SeparatorConfig>, s: SepRecipeState, put: SepHost['put']) {
    const before = this._config!;
    put(patch);
    this._undo = { cfg: before, id: 'sr_' + id, stash: this._stash };
    this._sepR = { ...s, open: false };
  }

  /** the small version of the recipe that waits for something shows now and then what happens */
  private _sepDemo() {
    const line = () => this.renderRoot.querySelector<HTMLElement & { react(): void }>('.sr[data-r="home"] curio-line');
    if (line() && !this._sepBeat) { this._sepBeat = window.setInterval(() => line()?.react(), 3500); } else if (!line() && this._sepBeat) { clearInterval(this._sepBeat); this._sepBeat = undefined; }
  }

  private _hasContent(c?: CardConfig) {
    return !!(c?.entities?.length || c?.filter?.include?.length);
  }

  private _undoRecipe() {
    const u = this._undo;
    if (!u) return;
    this._config = u.cfg;
    this._stash = u.stash;
    this._keep(u.cfg);
    this._undo = undefined;
    this._rcpOpen = undefined;
    this._sepR = {}; this._frm = {};
    this._src = u.cfg.filter?.include?.length && !u.cfg.entities?.length ? 'rule' : 'pick';
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: u.cfg }, bubbles: true, composed: true }));
  }

  /** the recipe chooser. Folded to one line once the card has content, so a stray tap can't replace it */
  private _recipes(active?: string) {
    const t = this.t;
    const kind = cardKind(this._config);
    const sep = kind !== 'card';
    const has = sep || this._hasContent(this._config);
    const back = sep && this._hasContent(this._stash.card as unknown as CardConfig | undefined);
    const open = this._rcpOpen ?? !has;
    const ar = RECIPES.find((r) => r.id === active);
    const u = this._undo;
    const undo = u && !u.id.startsWith('sr_') ? html`<div class="undo">${I.undo}<span>${u.id === 'back' ? t('ed_back_msg') : u.id === 'separator' ? t('ed_sep_msg') : u.id === 'welcome' ? t('ed_wel_msg') : u.id === 'cards' ? t('ed_crd_msg') : u.id === 'messages' ? t('ed_msg_msg') : fill(t('ed_rcp_undo_msg'), t('r_' + u.id))}</span>
      <button @click=${() => this._undoRecipe()}>${t('ed_rcp_undo')}</button><button class="x" aria-label=${t('ed_rcp_hide')} @click=${() => (this._undo = undefined)}>${I.x}</button></div>` : nothing;
    if (!open) return html`<div class="rcpbar">
        <div class="ri" style="--rc:${ar?.color ?? 'var(--t2)'}">${ar ? html`<ha-icon .icon=${ar.icon}></ha-icon>` : I.sparkle}</div>
        <div class="rt"><small>${t(sep ? 'ed_shows' : 'ed_rcp_lbl')}</small><b>${ar ? t('r_' + ar.id) : t('ed_rcp_none')}</b></div>
        <button class="link" @click=${() => (this._rcpOpen = true)}>${t(sep ? 'ed_change' : 'ed_rcp_change')}${I.chev}</button>
      </div>${undo}<div class="gap"></div>`;
    const card = (r: (typeof RECIPES)[number]) => html`<button class="rcp ${active === r.id ? 'on' : ''}" style="--rc:${r.color}" @click=${() => this._applyRecipe(r.id)}>
        <div class="ri"><ha-icon .icon=${r.icon}></ha-icon></div><b>${t('r_' + r.id)}</b><span>${t('r_' + r.id + '_d')}</span></button>`;
    return html`<div class="rcph"><h3>${t('ed_what')}</h3>${has ? html`<button class="link" @click=${() => (this._rcpOpen = false)}>${t('ed_rcp_hide')}</button>` : nothing}</div>
      <p class="hint">${t(kind === 'welcome' ? 'ed_what_hint_wel' : kind === 'cards' ? 'ed_what_hint_crd' : kind === 'messages' ? 'ed_what_hint_msg' : sep ? 'ed_what_hint_sep' : has ? 'ed_what_hint_has' : 'ed_what_hint')}</p>${back && (u?.id === 'separator' || u?.id === 'welcome' || u?.id === 'cards' || u?.id === 'messages') ? nothing : undo}
      ${back ? html`<button class="rcpbar backc" @click=${() => this._swap(switchKind(this._config!, this._stash, 'card'), 'back')}><span class="ri" style="--rc:var(--acc)">${I.undo}</span><span class="rt"><b>${t('ed_back')}</b><small>${t('ed_back_d')}</small></span></button><div class="gap"></div>` : nothing}
      ${RECIPE_CATS.map((cat) => html`<div class="rcat">${t('rc_' + cat)}</div><div class="recipes">${RECIPES.filter((r) => r.cat === cat).map(card)}</div>`)}
      <div class="recipes">${RECIPES.filter((r) => r.cat === 'own').map(card)}</div>`;
  }

  private _activeRecipe() {
    if (cardKind(this._config) !== 'card') return cardKind(this._config);
    const f = JSON.stringify(this._config?.filter ?? null);
    return RECIPES.find((r) => r.config.filter && JSON.stringify(r.config.filter) === f)?.id;
  }

  private _content() {
    const t = this.t;
    const active = this._activeRecipe();
    return html`
      ${this._recipes(active)}
      <h3>${t('ed_which')}</h3><p class="hint">${t('ed_which_hint')}</p>
      <div class="seg2">
        <button class=${this._src === 'pick' ? 'on' : ''} @click=${() => (this._src = 'pick')}>${I.hand}${t('ed_pick')}${this._config?.entities?.length ? html`<span class="badge">${this._config.entities.length}</span>` : nothing}</button>
        <button class=${this._src === 'rule' ? 'on' : ''} @click=${() => (this._src = 'rule')}>${I.filter}${t('ed_rules')}${this._config?.filter?.include?.length ? html`<span class="badge">${this._config.filter.include.length}</span>` : nothing}</button>
      </div>
      ${this._src === 'pick' ? html`${this._entityList()}${this._rows().length || this._rules('only_if').length ? this._onlyIf() : nothing}` : this._rulesView()}
      ${this._cardWho()}
      <div class="cardwho">${this._revealBlk()}</div>
    `;
  }

  /** who the whole card is for. With one person in the house there is nothing to choose */
  private _cardWho() {
    const c = this._config; const us = this._users();
    if (!c || (us.length < 2 && !limited(c))) return nothing;
    return html`<div class="cardwho">${this._blk('card-who', this.t('pc_card'), whoText(this.t, c, us), ['for', 'not_for'], () => cardWho(this._ph(), us, c, (w) => this._set(w)), c)}</div>`;
  }

  /* entity list */

  private _rows(): (EntityRow | SectionRow)[] {
    return (this._config?.entities ?? []).map((r) => (typeof r === 'string' ? { entity: r } : r));
  }

  private _setRows(rows: (EntityRow | SectionRow)[]) {
    // plain entity ids are stored as strings, as in YAML
    this._set({ entities: rows.map((r) => ((r as EntityRow).entity && Object.keys(r).length === 1 ? (r as EntityRow).entity : r)) as any });
  }

  /** a copy button: puts it in the clipboard and shows a tick for a moment */
  private _clipBtn(kind: ClipKind, id: string, get: () => unknown, label: () => string, from?: ClipFrom, text?: string) {
    const t = this.t;
    const done = this._copied === id;
    return html`<button class="clipb ${done ? 'done' : ''}" title=${t('clip_copy_d')} aria-label=${text ? nothing : t('clip_copy_d')} @click=${(e: Event) => { e.stopPropagation(); clipSet(kind, get(), label(), from); this._copied = id; setTimeout(() => { if (this._copied === id) this._copied = null; }, 1400); }}>${done ? I.check : I.clip}${text ?? nothing}</button>`;
  }

  /** the cut button beside it: a second press lets go of it again */
  private _cutBtn(b: unknown, label: () => string, from?: ClipFrom) {
    const t = this.t; const on = this._isCut(b); const d = t(on ? 'clip_cut_undo' : 'clip_cut_d');
    return html`<button class="cutb ${on ? 'on' : ''}" title=${d} aria-label=${d} aria-pressed=${on} @click=${(e: Event) => { e.stopPropagation(); if (on) return clipClear(); clipSet('button', b, label(), from, true); this._cut = cutFrom(this._config, b, clipGet()!.at); this._copied = null; this.requestUpdate(); }}>${I.cut}</button>`;
  }
  private _cut?: Cut;
  /** the button that was cut here, as long as it is in the clipboard */
  private _cutNow(): Cut | undefined {
    if (!this._cut) return undefined;
    const c = clipGet();
    if (!c?.cut || c.at !== this._cut.at) return (this._cut = undefined);
    const n = follow(this._config, this._cut);
    // it was removed in the meantime: what is in the clipboard is a copy like any other
    if (!n) clipKeep({ cut: undefined }); else if (n.json !== this._cut.json) clipKeep({ data: JSON.parse(n.json) });
    return (this._cut = n);
  }
  private _isCut(b: unknown) { return !!this._cut && at(this._config, this._cut.path) === b; }
  /** paste it, and take it out of its old place in the same change */
  private _moveIn(paste: () => void, row?: unknown) {
    const now = this._cutNow(); if (!now) return paste();
    const c = row === undefined ? now : under(this._config, now, row);
    this._moving = c;
    try { paste(); } finally { this._moving = undefined; }
    // the lists it left are one shorter, so what is open in them stays open
    buttonGone(this._wel, c.now ?? c.path); this._openBtn = null; this._cut = undefined; clipClear();
  }
  private _moving?: Cut;
  /** the button on a row that pastes right under it. It is only there while something that fits is in the clipboard */
  private _pasteBtn(run: () => void, word = 'clip_under') {
    const d = this.t(word);
    return html`<button class="pasteb" title=${d} aria-label=${d} @click=${(e: Event) => { e.stopPropagation(); run(); }}>${I.paste}</button>`;
  }
  private _pasteUnder(spot: Spot, list: any[], i: number, set: (l: any[]) => void, came?: () => void, moved?: () => void) {
    const c = clipGet(); if (c?.kind !== 'button') return nothing;
    if (c.cut && this._cut && standsIn(this._config, this._cut, list)) {
      // in its own list it only changes place. Under itself, or under the one before it, it already is
      const k = list.indexOf(at(this._config, this._cut.path)); if (i === k || i === k - 1) return nothing;
      return this._pasteBtn(() => { this._openBtn = null; this._cut = undefined; clipClear(); moved?.(); set(moveUnder(list, k, i)); }, 'clip_under_cut');
    }
    const f = fitButton(this.hass, c.data, c.from?.spot ?? 'card', spot, c.from?.owner, list); if (!f.data) return nothing;
    const paste = () => { came?.(); set(putUnder(list, i, f.data)); };
    return c.cut && this._cut ? this._pasteBtn(() => this._moveIn(paste, list[i]), 'clip_under_cut') : this._pasteBtn(paste);
  }
  /** what is open under the rows stays open when one is put in above it */
  private _bump(key: string, i: number) { const n = this._openBtn?.startsWith(`${key}-`) ? Number(this._openBtn.slice(key.length + 1)) : NaN; if (n > i) this._openBtn = `${key}-${n + 1}`; }

  /** "In the clipboard: …  + Paste here" where that kind can go */
  private _clipBar(kind: ClipKind, paste: (data: any) => void, notes: ClipNote[] = [], fits = true, word = 'clip_paste') {
    const t = this.t;
    const c = clipGet();
    if (!c || c.kind !== kind) return nothing;
    return html`<div class="clipbar"><span class="ci">${c.cut ? I.cut : I.clip}</span><div class="cinfo"><small>${t(c.cut ? 'clip_cut_has' : 'clip_has')}</small><b>${c.label}</b>${notes.map((n) => html`<small class="cnote">${t(`clipn_${n}`)}</small>`)}</div>
      ${fits ? html`<button class="cpaste" @click=${() => { const d = clipTake(kind); if (d !== undefined) paste(d); }}>${t(word)}</button>` : nothing}
      <button class="cx" title=${t(c.cut ? 'clip_cut_undo' : 'clip_clear')} aria-label=${t(c.cut ? 'clip_cut_undo' : 'clip_clear')} @click=${() => clipClear()}>${I.x}</button></div>`;
  }

  /** a copied button, as it will be here, with a word about what it can't take along */
  private _btnBar(spot: Spot, list: any[], set: (l: any[]) => void) {
    const c = clipGet();
    if (c?.kind !== 'button') return nothing;
    const f = fitButton(this.hass, c.data, c.from?.spot ?? 'card', spot, c.from?.owner, list);
    const paste = () => { if (f.data) set([...list, f.data]); };
    if (!c.cut) return this._clipBar('button', paste, f.notes, !!f.data);
    // where it already stands there is nothing to paste. On another card it can only be copied, and that is said
    if (this._cut) return standsIn(this._config, this._cut, list) ? this._clipBar('button', paste, ['cut_home'], false) : this._clipBar('button', () => this._moveIn(paste), f.notes, !!f.data, 'clip_move');
    return this._clipBar('button', paste, f.data ? [...f.notes, 'cut_else'] : f.notes, !!f.data);
  }

  /** a copied set of conditions, where a list of them can take it */
  private _rulesBar(rules: Rule[], set: (r: Rule[]) => void, about: Subject = 'item', one = false) {
    const c = clipGet();
    if (c?.kind !== 'rules') return nothing;
    const f = fitRules(c.data, c.from?.subject, about, one, rules.length);
    return this._clipBar('rules', () => { if (f.data) set([...rules, ...f.data]); }, f.notes, !!f.data, rules.length ? 'clip_paste_or' : 'clip_paste');
  }
  private _rulesBtn(key: string, rules: Rule[], subject: Subject = 'item', text?: string) {
    const label = () => {
      const all = rules.flatMap((r) => r.conditions); const v = all[0]?.value;
      return this.t(all.length === 1 ? 'clip_rules_1' : 'clip_rules_n').replace('{n}', String(all.length)) + (v !== undefined && v !== '' ? ` · ${v}` : '');
    };
    return this._clipBtn('rules', `r-${key}`, () => rules, label, { subject }, text);
  }

  private _entityList() {
    const t = this.t;
    const rows = this._rows();
    const move = (i: number, d: number) => { const r = [...rows]; const j = i + d; if (j < 0 || j >= r.length) return; [r[i], r[j]] = [r[j], r[i]]; this._setRows(r); };
    const remove = (i: number) => this._setRows(rows.filter((_, k) => k !== i));
    const patch = (i: number, p: object) => this._setRows(rows.map((r, k) => (k === i ? { ...r, ...p } : r)));
    return html`<div class="elist">
      ${rows.map((r, i) => {
        const tools = html`<div class="tools">
          <button title=${t('ed_up')} ?disabled=${i === 0} @click=${() => move(i, -1)}>${I.up}</button>
          <button title=${t('ed_down')} ?disabled=${i === rows.length - 1} @click=${() => move(i, 1)}>${I.down}</button>
          ${clipGet()?.kind === 'entity' ? this._pasteBtn(() => { const d = clipTake<EntityRow>('entity'); if (!d) return; const [n] = (this._openRow ?? '').split(':'); if (Number(n) > i) this._openRow = `${Number(n) + 1}${this._openRow!.slice(n.length)}`; this._setRows(putUnder(rows, i, d)); }) : nothing}
          ${(r as EntityRow).entity ? this._clipBtn('entity', `ent-${i}`, () => r, () => (r as EntityRow).name || (this.hass?.states[(r as EntityRow).entity]?.attributes.friendly_name as string) || (r as EntityRow).entity) : nothing}
          <button title=${t('ed_remove')} @click=${() => remove(i)}>${I.x}</button></div>`;
        if (!(r as EntityRow).entity) {
          const s = r as SectionRow;
          const sk = `${i}:section`; const so = this._openRow === sk;
          return s.type === 'divider'
            ? html`<div class="erow sect"><span class="lbl">— ${t('ed_divider')}</span>${tools}</div>`
            : html`<div class="erow sect ${so ? 'open' : ''}"><input class="txt" .value=${s.label ?? ''} placeholder=${t('ed_section')} @change=${(e: Event) => patch(i, { label: (e.target as HTMLInputElement).value })} />${this._mark(s)}
              ${alone(this._users(), this._config!) ? nothing : html`<button class="gear ${so ? 'on' : ''}" title=${t('we_who')} aria-label=${t('we_who')} aria-expanded=${so ? 'true' : 'false'} @click=${() => (this._openRow = so ? null : sk)}>${I.user}</button>`}${tools}</div>
              ${so ? html`<div class="rpanel">${this._who(s, (w) => this._setRows(rows.map((x, k) => (k === i ? (this._cleanRow({ ...x, ...w } as any) as unknown as SectionRow) : x))))}<p class="hint">${t('pc_sect')}</p></div>` : nothing}`;
        }
        const e = r as EntityRow;
        const so = this.hass?.states[e.entity];
        const rk = `${i}:${e.entity}`;
        const open = this._openRow === rk;
        const own = Object.keys(e).filter((k) => k !== 'entity' && k !== 'name').length;
        return html`<div class="erow ${open ? 'open' : ''}">
          <div class="eico" style=${e.color ? `color:${e.color}` : ''}><ha-state-icon .hass=${this.hass} .stateObj=${so} .icon=${e.icon}></ha-state-icon></div>
          <div class="einfo"><div class="ename"><input class="txt name" .value=${e.name ?? ''} placeholder=${so?.attributes.friendly_name ?? e.entity} @input=${(ev: Event) => { const f = ev.target as HTMLInputElement; (f.nextElementSibling as HTMLElement).dataset.text = f.value || f.placeholder; }} @change=${(ev: Event) => patch(i, { name: (ev.target as HTMLInputElement).value || undefined })} /><span class="epen" data-text=${e.name || (so?.attributes.friendly_name ?? e.entity)}>${I.edit}</span></div>${this._idField(i, e, rows)}</div>${this._mark(e)}
          <button class="gear ${open ? 'on' : ''}" title=${t('ed_own_settings')} @click=${() => (this._openRow = open ? null : rk)}>${I.sliders}${own ? html`<span class="badge">${own}</span>` : nothing}</button>
          ${tools}</div>${this._swapBar(i)}
          ${open ? html`${this._rowPanel(e, (p: Partial<EntityRow>) => this._setRows(rows.map((x, k) => (k === i ? this._cleanRow({ ...(x as EntityRow), ...p }) : x))))}${this._copyPanel(i, rk, rows)}` : nothing}`;
      })}
      ${this._clipBar('entity', (d: EntityRow) => this._setRows([...rows, d]))}
      ${this._picker((id) => id && this._setRows([...rows, { entity: id }]))}
      <div class="adds"><button @click=${() => this._setRows([...rows, { type: 'section', label: '' }])}>${t('ed_add_section')}</button><button @click=${() => this._setRows([...rows, { type: 'divider' }])}>${t('ed_add_divider')}</button></div>
      ${(this._config?.group_by ?? 'none') === 'none' && rows.some((r) => !(r as EntityRow).entity) ? html`<div class="field mt"><label>${t('ed_secstyle')}<small>${t('ed_secstyle_d')}</small></label>${this._segv(this._config?.section_style ?? 'plain', [['plain', t('ed_sec_plain')], ['quiet', t('sp_quiet')], ['clear', t('sp_clear')]], (v) => this._set({ section_style: v as any }))}</div>${this._lineTheme(this._config?.section_style)}` : nothing}
    </div>`;
  }

  /** the entity's id under its name. Pressed, it is the field where another one is chosen: everything set on the row stays, and so does a name
      that was written there. Without one the name is the new entity's own */
  private _idField(i: number, e: EntityRow, rows: (EntityRow | SectionRow)[]) {
    const t = this.t; const id = `row-${i}-id`; const h = this.hass;
    if (this._editVal !== id) return html`<button class="eid" title=${t('ed_swap')} aria-label=${`${t('ed_swap')}: ${e.entity}`} @click=${(ev: Event) => this._typeIn(ev, id, true)}>${e.entity}</button>`;
    const pick = (v: string) => {
      const to = v.trim(); const cfg = this._config!; this._editVal = null;
      if (to === e.entity || !isId(to)) return;
      if (this._openRow === `${i}:${e.entity}`) this._openRow = `${i}:${to}`;
      this._set(swapEntity(cfg, i, to, h)); this._swapped = { cfg, i, from: e.entity, to };
    };
    // the same type first, and those that are already on the card not at all
    const from = () => {
      const has = new Set(rows.map((r) => (r as EntityRow).entity)); const l = Object.keys(h?.states ?? {}).filter((x) => x === e.entity || !has.has(x)).sort();
      const same = (x: string) => x.split('.')[0] === e.entity.split('.')[0]; return { list: l.filter(same), rest: l.filter((x) => !same(x)) };
    };
    return this._combo(id, e.entity, from, pick, 'light.*', 'txt eidf');
  }

  /** the row that just got another entity, and the card as it was. Any other change puts it out of reach */
  private _swapped?: { cfg: CardConfig; i: number; from: string; to: string };
  private _swapBar(i: number) {
    const s = this._swapped; if (s?.i !== i) return nothing;
    const back = () => { if (this._openRow === `${i}:${s.to}`) this._openRow = `${i}:${s.from}`; this._config = s.cfg; this._set({}); };
    return html`<div class="undo">${I.undo}<span>${fill(this.t('ed_swapped'), s.from)}</span><button @click=${back}>${this.t('ed_rcp_undo')}</button></div>`;
  }

  /** which theme draws the headings and lines. Only the separator's look has a theme, so it shows with that */
  private _lineTheme(look?: string) {
    if (look !== 'quiet' && look !== 'clear') return nothing;
    const t = this.t;
    const v = this._config?.line_theme;
    return html`<div class="field"><label>${t('ed_linetheme')}<small>${t('ed_linetheme_d')}</small></label>${this._dd('line-theme', v && (THEMES as string[]).includes(v) ? v : 'theme', [['theme', t('ov_card_theme')], ...THEMES.map((id) => [id, t('t_' + id)] as [string, string])], (x) => this._set({ line_theme: x === 'theme' ? undefined : x as any }))}</div>${this._lineMotion()}`;
  }

  /** the motion of the headings and lines, below their theme */
  private _lineMotion() {
    const t = this.t; const c = this._config!;
    const m = c.line_motion ?? 'none';
    const pct = (k: 'line_motion_speed' | 'line_motion_strength', label: string, lo: number, hi: number, step: number) => { const v = c[k] ?? 100; return html`<div class="field"><label class="rl" for="r-${k}"><span>${label}</span><b>${v} %</b></label>
      <input id="r-${k}" type="range" class="range" min=${lo} max=${hi} step=${step} .value=${String(v)} @input=${(e: Event) => { const n = Number((e.target as HTMLInputElement).value); this._set({ [k]: n === 100 ? undefined : n } as any); }} /></div>`; };
    return html`<div class="field lmo"><label>${t('ed_linemotion')}</label>${this._segv(m, [['none', t('sp_m_none')], ['event', t('sp_m_event')], ['active', t('ed_lm_active')], ['always', t('sp_m_always')]], (v) => this._set({ line_motion: v === 'none' ? undefined : v as any, ...(v === 'none' ? { line_motion_speed: undefined, line_motion_strength: undefined } : v === 'event' ? { line_motion_speed: undefined } : {}) }))}
      ${m === 'event' || m === 'active' ? html`<p class="hint">${t(`ed_lm_${m}_d`)}</p>` : nothing}
      ${m !== 'none' && lessMotion() ? html`<p class="hint warn">${t('sp_less')}</p>` : nothing}
      ${m === 'event' ? html`<div class="adds"><button @click=${() => tryInner()}>${t('sp_try')}</button></div>` : nothing}</div>
      ${m === 'active' || m === 'always' ? pct('line_motion_speed', t('sp_pace'), 25, 250, 25) : nothing}
      ${m !== 'none' ? pct('line_motion_strength', t('sp_strength'), 20, 100, 10) : nothing}`;
  }

  /** copy what one entity has set up to others: overrides, colour rules, buttons and "show only if". Name and icon stay */
  private _copyPanel(i: number, rk: string, rows: (EntityRow | SectionRow)[]) {
    const t = this.t;
    const src = rows[i] as EntityRow;
    const others = rows.map((r, k) => [r, k] as [EntityRow, number]).filter(([r, k]) => k !== i && r.entity);
    if (!others.length) return nothing;
    const SKIP = ['entity', 'name', 'icon', 'for', 'not_for', 'color_rules', 'buttons', 'buttons_order', 'hide_buttons', 'only_if'];
    const ovKeys = Object.keys(src).filter((k) => !SKIP.includes(k));
    const parts: [string, number][] = ([['ov', ovKeys.length], ['cr', src.color_rules?.length ?? 0], ['btn', src.hide_buttons ? 1 : src.buttons?.length ?? 0], ['only', src.only_if?.length ?? 0], ['who', src.for || src.not_for ? 1 : 0]] as [string, number][]).filter(([, n]) => n > 0);
    if (!parts.length) return nothing;
    const cp = this._cp?.row === rk ? this._cp : undefined;
    if (!cp) return html`<div class="cpp"><button class="link" @click=${() => (this._cp = { row: rk, what: parts.map(([k]) => k), to: [], mode: 'replace' })}>${I.copy}${t('cp_open')}</button></div>`;
    const upd = (p: Partial<NonNullable<typeof this._cp>>) => (this._cp = { ...cp, done: undefined, ...p });
    const tog = <T,>(l: T[], v: T) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
    const name = (r: EntityRow) => r.name || (this.hass?.states[r.entity]?.attributes.friendly_name as string) || r.entity;
    const lists = cp.what.some((w) => w !== 'ov' && w !== 'who');
    const run = () => {
      const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
      const next = rows.map((r, k) => {
        if (!cp.to.includes(k)) return r;
        const o: any = { ...(r as EntityRow) };
        if (cp.what.includes('ov')) for (const key of ovKeys) o[key] = clone((src as any)[key]);
        const list = (key: 'color_rules' | 'only_if' | 'buttons') => { const v = clone((src as any)[key] ?? []); o[key] = cp.mode === 'add' && Array.isArray(o[key]) ? [...o[key], ...v] : v; };
        if (cp.what.includes('cr')) list('color_rules');
        if (cp.what.includes('only')) list('only_if');
        if (cp.what.includes('who')) { delete o.for; delete o.not_for; if (src.for) o.for = clone(src.for); else o.not_for = clone(src.not_for); }
        if (cp.what.includes('btn')) {
          if (src.hide_buttons) { o.hide_buttons = true; delete o.buttons; delete o.buttons_order; }
          else { list('buttons'); delete o.hide_buttons; if (cp.mode === 'replace' && src.buttons_order) o.buttons_order = clone(src.buttons_order); else delete o.buttons_order; }
        }
        return this._cleanRow(o);
      });
      this._setRows(next);
      this._cp = { ...cp, to: [], done: cp.to.length };
    };
    return html`<div class="cpp open">
      <div class="cph"><b>${I.copy}${t('cp_open')}</b><button class="x" aria-label=${t('ed_rcp_hide')} @click=${() => (this._cp = undefined)}>${I.x}</button></div>
      <div class="cpl">${t('cp_what')}</div>
      <div class="cur-o">${parts.map(([k, n]) => html`<button class=${cp.what.includes(k) ? 'on' : ''} @click=${() => upd({ what: tog(cp.what, k) })}>${cp.what.includes(k) ? I.check : I.plus}${t('cp_' + k)}<small>${n}</small></button>`)}</div>
      <div class="cpl">${t('cp_to')}<button class="link" @click=${() => upd({ to: cp.to.length === others.length ? [] : others.map(([, k]) => k) })}>${cp.to.length === others.length ? t('cp_none') : t('cp_all')}</button></div>
      <div class="cur-o">${others.map(([r, k]) => html`<button class=${cp.to.includes(k) ? 'on' : ''} title=${r.entity} @click=${() => upd({ to: tog(cp.to, k) })}>${cp.to.includes(k) ? I.check : I.plus}${name(r)}</button>`)}</div>
      ${lists ? html`<div class="cpl">${t('cp_mode')}</div>${this._segv(cp.mode, [['replace', t('cp_replace')], ['add', t('cp_add')]], (v) => upd({ mode: v as 'replace' | 'add' }))}` : nothing}
      <div class="cpgo">${cp.done ? html`<span>${I.check}${fill(t(cp.done === 1 ? 'cp_done1' : 'cp_done'), cp.done)}</span>` : html`<span></span>`}
        <button ?disabled=${!cp.to.length || !cp.what.length} @click=${run}>${cp.to.length ? fill(t(cp.to.length === 1 ? 'cp_go1' : 'cp_go'), cp.to.length) : t('cp_pick')}</button></div>
    </div>`;
  }

  // an empty name beside a name_mode stays: it says that the name a shared customize entry gives isn't used here
  private _cleanRow(r: EntityRow): EntityRow {
    const out: any = {};
    for (const [k, v] of Object.entries(r)) if (v !== undefined && (v !== '' || (k === 'name' && r.name_mode)) && !(k !== 'buttons' && k !== 'only_if' && k !== 'for' && Array.isArray(v) && !v.length)) out[k] = v;
    return out;
  }

  /** an entity's own settings: look, what it shows, taps, buttons, colour rules and when it is shown.
      Used for an entity in the list (with only_if) and for a customize entry. */
  private _rowPanel(e: EntityOverrides & { entity?: string; only_if?: Rule[] }, set: (p: any) => void, opts: { onlyIf?: boolean; key?: string; name?: boolean; parts?: Part[]; kind?: Kind; inh?: EntityOverrides } = { onlyIf: true }) {
    const t = this.t;
    const key = opts.key ?? `r-${e.entity}`;
    const btnMode = e.hide_buttons ? 'none' : Array.isArray(e.buttons) ? 'own' : 'card';
    const onlyMode = Array.isArray(e.only_if) ? 'own' : 'card';
    const layout = this._config?.layout ?? 'tiles';
    const ek = e.entity && !e.entity.includes('*') && !e.entity.includes(',') && this.hass?.states[e.entity] ? new Set<string>([kindOf(e.entity, this.hass.states[e.entity])]) : opts.kind ? new Set<string>([opts.kind]) : undefined;
    const R = this._rel(ek ?? new Set(), !ek);
    const valueOn = (e.show_value ?? this._config?.show_value) !== false;
    // shown whole, or only the parts asked for, whose headings stand where they are asked for
    const on = (...ps: Part[]) => !opts.parts || ps.some((x) => opts.parts!.includes(x));
    const head = (label: string) => (opts.parts ? nothing : html`<div class="sub-h">${label}</div>`);
    const tri = (k: keyof EntityOverrides, label: string) => {
      const v = (e as any)[k];
      const cur = v === true ? 'on' : v === false ? 'off' : 'card';
      return html`<div class="tri"><span>${label}</span>${this._segv(cur, [['card', t('ov_card')], ['on', t('ov_on')], ['off', t('ov_off')]], (x) => set({ [k]: x === 'card' ? undefined : x === 'on' }))}</div>`;
    };
    return html`<div class=${opts.parts ? 'rparts' : 'rpanel'}>
      ${opts.parts ? nothing : html`${this._who(e, (w) => set(w))}${this._whoToo(e.entity)}`}
      ${opts.name ? html`<div class="field"><label>${t('ov_name')}</label><input class="txt wide" .value=${e.name ?? ''} placeholder=${t('ed_name_ph')} @change=${(ev: Event) => set({ name: (ev.target as HTMLInputElement).value || undefined })} /></div>` : nothing}
      ${opts.parts ? nothing : html`<div class="two">
        <div class="field"><label>${t('ed_icon_own')}</label>
          <curio-icon-pick .hass=${this.hass} .value=${e.icon ?? ''} .fallback=${(e.entity && this.hass?.states[e.entity]?.attributes.icon) || ''} @value-changed=${(ev: CustomEvent) => { ev.stopPropagation(); set({ icon: ev.detail.value || undefined }); }}></curio-icon-pick>
        </div>
        <div class="field"><label>${t('ed_color_own')}</label>${this._swatches(e.color, (c) => set({ color: c }))}</div>
      </div>`}

      ${head(t('ov_shows'))}
      ${on('shows') ? html`${tri('show_icon', t('ed_icon'))}
      ${tri('show_name', t('ed_name'))}
      ${e.show_name !== false && !opts.parts ? html`<div class="tri"><span>${t('ed_name_mode')}</span>${this._segv(e.name_mode ?? (e.name_hide_device !== undefined ? (e.name_hide_device ? 'entity' : 'full') : 'card'), [['card', t('ov_card')], ['full', t('nm_full')], ['entity', t('nm_entity')], ['device', t('nm_device')], ['area', t('nm_area')]], (x) => set({ name_mode: x === 'card' ? undefined : x as any, name_hide_device: undefined }))}</div>` : nothing}
      ${tri('show_state', t(layout === 'chips' ? 'ov_state_c' : 'ov_state'))}
      ${this._canHide(ek, layout, e) ? tri('show_value', t('ov_value')) : nothing}` : nothing}
      ${on('ctl') ? html`
      ${this._hasCtl(ek, layout, e.entity) ? tri('show_controls', t('ed_controls')) : nothing}
      ${layout !== 'chips' && this.hass && e.entity && (this.hass.states[e.entity] ? deviceSiblings(this.hass, e.entity).length > 0 : !ek) ? tri('device_controls', t('ed_devctl_short')) : nothing}
      ${this._devNumbers(e, set, layout, 'device_switches')}
      ${this._devNumbers(e, set, layout)}
      ${e.show_controls !== false ? this._controlsPicker(e.controls ?? this._config?.controls, (l) => set({ controls: l }),
        e.entity && !e.entity.includes('*') && !e.entity.includes(',') && this.hass?.states[e.entity] ? new Set([kindOf(e.entity, this.hass.states[e.entity])]) : opts.kind ? new Set([opts.kind]) : new Set(CONTROL_GROUPS.map(([k]) => k)),
        this._config?.controls && !e.controls ? t('ctl_inherit') : undefined, { e, set, inh: opts.inh, more: e.entity && this.hass?.states[e.entity] && !e.hide_buttons ? this._devKeys(e.entity, e) : [] }) : nothing}
      ${e.show_controls !== false && this._hasSliders(ek, layout, e.entity) ? html`<div class="tri"><span>${t('ed_sliders')}</span>${this._segv(e.sliders ?? 'card', [['card', t('ov_card')], ['tap', t('sl_tap')], ['always', t('sl_always')]], (x) => set({ sliders: x === 'card' ? undefined : x as any }))}</div>` : nothing}` : nothing}
      ${on('shows') ? html`
      ${(layout === 'tiles' || layout === 'list') && R.toggle ? tri('show_toggle', t('ed_toggle')) : nothing}
      ${(layout === 'tiles' || layout === 'grid') && R.graph ? tri('show_graph', t('ed_graphs')) : nothing}
      ${valueOn && this._scales(ek ?? new Set(['number', 'climate', 'light', 'fan', 'cover']), layout, e.value_style ?? this._config?.value_style) ? tri('value_scale', t('ed_scale')) : nothing}
      ${layout === 'chips' || !valueOn || !this._hasValue(ek, layout, e) ? nothing : html`<div class="tri"><span>${t('ed_vsize')}</span>${this._segv(e.value_style ?? 'card', [['card', t('ov_card')], ...this._vstyles(e.value_style, ek && [...ek][0])], (x) => set({ value_style: x === 'card' ? undefined : x as any }))}</div>
        ${(e.value_style ?? this._config?.value_style) === 'hero' ? html`<div class="tri"><span>${t('ed_vcolor')}</span>${this._segv(e.value_color && !VC.includes(e.value_color) ? 'own' : e.value_color ?? 'card', [['card', t('ov_card')], ...this._vcolors()], (x) => set({ value_color: x === 'card' ? undefined : x === 'own' ? '#ffb347' : x }))}</div>
          ${e.value_color && !VC.includes(e.value_color) ? html`<div class="field mt">${this._swatches(e.value_color, (c) => set({ value_color: c || undefined }))}</div>` : nothing}` : nothing}`}
      ${e.entity && this.hass?.states[e.entity] && kindOf(e.entity, this.hass.states[e.entity]) === 'battery' && layout !== 'chips' ? tri('level_bar' as any, t('ed_lvl')) : nothing}
      ${e.entity && this.hass?.states[e.entity] && (layout === 'tiles' || layout === 'grid' ? ['image', 'vacuum'] : layout === 'list' ? ['vacuum'] : []).includes(kindOf(e.entity, this.hass.states[e.entity])) ? html`<div class="field mt"><label>${t('ed_img_h')}<small>${t('ed_img_h_d')}</small></label>${this._segv(e.image_height ?? 'card', [['card', t('ov_card')], ['auto', t('ih_auto')], ['s', 'S'], ['m', 'M'], ['l', 'L']], (v) => set({ image_height: v === 'card' ? undefined : (v as any) }))}</div>
        ${(e.image_height ?? this._config?.image_height ?? 'auto') !== 'auto' ? html`<div class="field mt"><label>${t('ed_img_fit')}</label>${this._segv(e.image_fit ?? 'card', [['card', t('ov_card')], ['fit', t('if_fit')], ['fill', t('if_fill')]], (v) => set({ image_fit: v === 'card' ? undefined : (v as any) }))}</div>` : nothing}` : nothing}
      ${layout === 'tiles' && R.media ? html`${tri('media_compact', t('ed_media_compact'))}<div class="tri"><span>${t('ed_mtime')}</span>${this._segv(e.media_time ?? 'card', [['card', t('ov_card')], ...this._mtimes()], (x) => set({ media_time: x === 'card' ? undefined : x as any }))}</div>` : nothing}
      ${layout !== 'chips' && R.media ? html`<div class="tri"><span>${t('ed_mcover')}</span>${this._segv(e.media_cover ?? 'card', [['card', t('ov_card')], ...this._mcovers()], (x) => set({ media_cover: x === 'card' ? undefined : x as any }))}</div>` : nothing}
` : nothing}
      ${on('ctl') ? html`${(layout === 'tiles' || layout === 'list') && R.media && e.show_controls !== false && this._hasVideo(e.entity && this.hass?.states[e.entity] ? [e.entity] : undefined) ? html`<div class="tri"><span>${t('ed_mskip')}</span>${this._segv(e.media_skip ?? 'card', [['card', t('ov_card')], ...this._mskips()], (x) => set({ media_skip: x === 'card' ? undefined : x as any }))}</div>` : nothing}
      ${R.select && (e.show_controls ?? this._config?.show_controls) !== false ? html`<div class="tri"><span>${t('ed_selstyle')}</span>${this._segv(e.select_style ?? 'card', [['card', t('ov_card')], ...this._selstyles()], (x) => set({ select_style: x === 'card' ? undefined : x as any }))}</div>` : nothing}` : nothing}
      ${on('shows') ? html`<div class="field mt"><label>${t('ed_indicator')}</label>${this._dd(`${key}-ind`, e.indicator ?? 'card', [['card', t('ov_card')], ...this._inds(e.indicator).map((k) => [k, t('ind_' + k)] as [string, string])], (v) => set({ indicator: v === 'card' ? undefined : v as any }), 'tok')}</div>` : nothing}
      ${on('line') ? (() => { const legacy = e.secondary && e.secondary !== 'auto' ? (e.secondary === 'none' ? 'none' : [e.secondary]) : undefined;
        return this._secPicker(key, e.secondary_info ?? legacy, (v) => set({ secondary_info: v, secondary: undefined }), e.secondary_attribute, (v) => set({ secondary_attribute: v }), e.entity ?? '', t('ov_card'), e.secondary_entity, (v) => set({ secondary_entity: v })); })() : nothing}
      ${on('line') && this._hasLine(e) ? this._lineColor(e.secondary_color, (v) => set({ secondary_color: v }), !!this._config?.secondary_color) : nothing}
      ${layout === 'chips' || !on('shows') ? nothing : html`<div class="field mt"><label>${t('ed_text_align')}</label>${this._segv(e.text_align ?? 'card', [['card', t('ov_card')], ['left', t('al_left')], ['center', t('al_center')], ['right', t('al_right')]], (v) => set({ text_align: v === 'card' ? undefined : v }))}</div>`}
      ${R.align && on('btn') ? html`<div class="field mt"><label>${t('ed_btn_align')}</label>${this._segv(e.buttons_align ?? 'card', [['card', t('ov_card')], ['left', t('al_left')], ['center', t('al_center')], ['right', t('al_right')], ...(R.inline || e.buttons_align === 'inline' ? [['inline', t('ba_inline')]] as [string, string][] : [])], (v) => set({ buttons_align: v === 'card' ? undefined : v as any }))}</div>` : nothing}
      ${(layout === 'tiles' || layout === 'grid') && on('shows') ? flick(t('ov_wide'), t('ov_wide_d'), !!e.wide, (v) => set({ wide: v || undefined })) : nothing}

      ${on('taps') ? html`${head(t('ed_tap_title'))}
      ${this._actions(key, e, (v) => set(v), ['tap_action', 'hold_action', 'double_tap_action', 'icon_tap_action', 'icon_hold_action', 'icon_double_tap_action'], e.entity && !e.entity.includes('*') && !e.entity.includes(',') ? e.entity : undefined)}` : nothing}

      ${on('btn') ? html`${head(t('ed_buttons'))}
      <div class="field">${this._segv(btnMode, [['card', t('eb_card')], ['own', t('eb_own')], ['none', t('eb_none')]], (v) =>
        set(v === 'card' ? { buttons: undefined, hide_buttons: undefined } : v === 'none' ? { buttons: undefined, hide_buttons: true } : { buttons: e.buttons ?? [...(this._config?.buttons ?? [])].map((b) => JSON.parse(JSON.stringify(b))), hide_buttons: undefined }))}</div>
      ${layout === 'chips' ? html`<p class="hint">${t('ed_buttons_chips')}</p>` : nothing}${btnMode === 'own' ? this._buttonsEditor(`${key}-b`, e.buttons ?? [], (b) => set({ buttons: b }), e.entity) : nothing}
      ${this._tints(e.entity && this.hass?.states[e.entity] ? [e.entity] : this._allIds(), btnMode === 'none' ? [] : btnMode === 'own' ? e.buttons : this._config?.buttons, e) ? this._btnColor(e.buttons_color, (v) => set({ buttons_color: v }), true) : nothing}
      ${e.entity && (((this._config?.layout ?? 'tiles') === 'tiles' && this._pieces(e.entity, e as EntityRow).length) || (this.hass?.states[e.entity] && kindOf(e.entity, this.hass.states[e.entity]) === 'alarm')) ? html`<button class="link mt bljump" @click=${() => { this._step = 'tap'; this._blTab = e.entity!; this._blSel = null; this._blAdd = 0; this.updateComplete.then(() => this.shadowRoot?.querySelector('.bl')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }}>${t('bl_jump')} →</button>` : nothing}` : nothing}

      ${on('rules') ? html`${head(t('ed_color_rules'))}
      <p class="hint">${t('ov_color_rules_d')}</p>
      ${this._colorRules(`${key}-cr`, e.color_rules ?? [], (r) => set({ color_rules: r.length ? r : undefined }), false, e.entity)}` : nothing}

      ${opts.onlyIf && on('only') ? html`${head(t('ed_only_if'))}
      <div class="field">${this._segv(onlyMode, [['card', t('eo_card')], ['own', t('eo_own')]], (v) => set({ only_if: v === 'own' ? e.only_if ?? [] : undefined }))}</div>
      ${onlyMode === 'own' ? html`<p class="hint">${t('eo_own_d')}</p>${this._rulesEditor(`${key}-o`, e.only_if ?? [], (r) => set({ only_if: r }), t('sn_show_when'), t('ed_add_only_if'), { field: 'state', operator: 'is_not', value: 'unavailable' }, e.entity)}` : nothing}` : nothing}
    </div>`;
  }

  /** does the item have a line at all? A chip has one only when its parts are chosen */
  private _hasLine(e: EntityOverrides) {
    if ((e.show_state ?? this._config?.show_state) === false) return false;
    const l = e.secondary_info ?? (e.secondary && e.secondary !== 'auto' ? e.secondary : this._config?.secondary_info);
    if (l === undefined) return this._config?.layout !== 'chips';
    return Array.isArray(l) ? l.length > 0 && !l.includes('none') : l !== 'none' && (this._config?.layout !== 'chips' || e.secondary_info !== undefined || !e.secondary);
  }
  private _lineColor(cur: string | undefined, set: (v: string | undefined) => void, inherit = false) {
    return html`<div class="field mt"><label>${this.t('ed_line_color')}<small>${this.t(inherit ? 'ed_line_color_i' : 'ed_line_color_d')}</small></label>${this._swatches(cur, set, true)}</div>`;
  }

  /** secondary_info: tap the parts in the order they should stand, tap again to take one away */
  private _secPicker(at: string, cur: string[] | string | undefined, set: (v: string[] | string | undefined) => void, attr: string | undefined, setAttr: (v: string | undefined) => void, entity?: string, inherit?: string, other?: string, setOther?: (v: string | undefined) => void) {
    const t = this.t;
    const kinds: Set<string> = entity && this.hass?.states[entity] ? new Set([kindOf(entity, this.hass.states[entity])]) : this._kinds();
    const list = cur === undefined ? undefined : Array.isArray(cur) ? cur : [cur];
    const none = !!list && (list.includes('none') || !list.length);
    const sel = list && !none ? list : [];
    // the device's status only where a device has one
    const ids = entity ? [entity] : this._allIds();
    const status = !!this.hass && ids.some((id) => deviceStatus(this.hass!, id));
    const opts = SECONDARY.filter((k) => { if (k === 'dev_status') return status || sel.includes(k); const f = SECONDARY_FOR[k]; return !f || f.some((x) => kinds.has(x)) || sel.includes(k); });
    const tap = (k: string) => set(sel.includes(k) ? (sel.length > 1 ? sel.filter((x) => x !== k) : undefined) : [...sel, k]);
    return html`<div class="field mt ${entity !== undefined ? 'lone' : ''}"><label>${t((this._config?.layout === 'chips') ? 'ed_secondary_c' : entity !== undefined ? 'ov_secondary' : 'ed_secondary')}<small>${t('ed_secondary_d')}</small></label>
      <div class="secp">
        <button class="sp ${list === undefined ? 'on' : ''}" @click=${() => set(undefined)}>${inherit ?? t('sec_default')}</button>
        <button class="sp ${none ? 'on' : ''}" @click=${() => set('none')}>${t('sec_none')}</button>
        ${opts.map((k) => { const i = sel.indexOf(k); return html`<button class="sp ${i >= 0 ? 'on' : ''}" @click=${() => tap(k)}>${i >= 0 ? html`<i>${i + 1}</i>` : nothing}${t('sec_' + k)}</button>`; })}
      </div>
      ${sel.includes('entity') && setOther ? html`<div class="mt"><curio-entity-pick .hass=${this.hass} .value=${other ?? ''} .placeholder=${t('sec_entity_pick')} clearable @value-changed=${(e: CustomEvent) => { e.stopPropagation(); setOther(e.detail?.value || undefined); }}></curio-entity-pick></div>` : nothing}
      ${sel.includes('attribute') ? html`<div class="mt">${this._combo(`${at}-sec-attr`, attr ?? '', entity && this.hass?.states[entity] ? Object.keys(this.hass.states[entity].attributes) : () => suggest({ field: 'attribute', operator: 'is', value: '' }, [], this.hass, undefined, 'attributes'), (v) => setAttr(v || undefined), t('ed_attr'), 'tok in', (v) => this._attrAbout(v, entity && this.hass?.states[entity] ? [this.hass.states[entity]] : []))}</div>` : nothing}
    </div>`;
  }

  /** an entity's own built-in controls: only kinds that have some, and in the grid and chips only a choice list (it opens on a tap) */
  private _hasCtl(ek: Set<string> | undefined, layout: string, id?: string) {
    if (!ek) return true;
    const k = [...ek][0];
    if (layout === 'grid' || layout === 'chips') return k === 'select' || k === 'alarm' || (k === 'media' && this._groups(id));
    if (k === 'number') return !id || SETTABLE.test(id);
    return ['light', 'fan', 'cover', 'climate', 'media', 'vacuum', 'lock', 'alarm', 'select', 'number', 'timer', 'humidifier', 'update', 'date'].includes(k);
  }
  /** sliders exist on tiles and list rows for lights, fans and covers, and on the player tile */
  private _hasSliders(ek: Set<string> | undefined, layout: string, id?: string) {
    if (layout === 'grid' || layout === 'chips') return false;
    if (!ek) return true;
    const k = [...ek][0];
    if (k === 'number') return !id || SETTABLE.test(id);
    return ['light', 'fan', 'cover'].includes(k) || (k === 'media' && layout === 'tiles');
  }
  /** the main value can be lifted or kept quiet: not on scenes and pictures, which show none, nor where a choice list's own button shows it */
  private _hasValue(ek: Set<string> | undefined, layout: string, e: EntityOverrides) {
    if (!ek) return true;
    const k = [...ek][0];
    if (k === 'scene' || k === 'image') return false;
    // with its controls out a player's or an alarm's row has buttons where the value would be
    const ctl = (e.show_controls ?? this._config?.show_controls) !== false; const off = !!(e as EntityRow).entity && this.hass?.states[(e as EntityRow).entity!]?.state === 'off';
    if (k === 'media' && (layout !== 'list' || (ctl && !off))) return false;
    if ((k === 'alarm' || k === 'vacuum') && layout === 'list' && ctl) return false;
    if (k === 'select' && (layout === 'tiles' || layout === 'list') && (e.show_controls ?? this._config?.show_controls) !== false) return false;
    return true;
  }

  /** would show_value: false take anything away here? Not on scenes and pictures, which show no value, nor where a choice list's own
      button says it, nor where the state is hidden already */
  private _canHide(ek: Set<string> | undefined, layout: string, e: EntityOverrides) {
    const state = (e.show_state ?? this._config?.show_state) !== false;
    if (layout === 'chips' && !state) return false;
    if (!ek) return true;
    const k = [...ek][0];
    if (k === 'scene' || k === 'image') return false;
    if (layout === 'chips') return true;
    const ctl = (e.show_controls ?? this._config?.show_controls) !== false;
    if (k === 'select' && layout !== 'grid' && ctl) return false;
    const style = e.value_style ?? this._config?.value_style;
    const own = (e.secondary_info ?? (e.secondary ? undefined : this._config?.secondary_info)) !== undefined;
    if (layout === 'list') return k === 'toggle' ? e.value_style === 'hero' && state : k === 'media' ? this._hasValue(ek, layout, e) : (state && !own) || !((k === 'alarm' || k === 'vacuum') && ctl);
    if (k === 'media' && layout === 'tiles') return false;
    // a line of the user's own never holds the value by itself, so a value that is only on the line isn't there
    if (own && (style === 'quiet' || (layout === 'tiles' && style !== 'hero' && (k === 'update' || WORDS.includes(k))))) return false;
    // a tile's words follow the state, its numbers don't
    return state || ['number', 'battery', 'climate', 'light', 'fan', 'cover', 'humidifier', 'timer', 'date'].includes(k);
  }
  private _canHideAny() {
    const ks = [...this._kinds()]; const lay = this._config?.layout ?? 'tiles';
    return this._config?.show_value === false || (ks.length ? ks.some((k) => this._canHide(new Set([k]), lay, {})) : this._canHide(undefined, lay, {}));
  }

  /** Instrument draws a scale under a big number; a battery has its level bar instead */
  private _scales(kinds: Set<string>, layout: string, style?: string) {
    return this._anyTheme('instrument') && (layout === 'tiles' || layout === 'grid') && style !== 'quiet' && ['number', 'climate', 'light', 'fan', 'cover'].some((k) => kinds.has(k));
  }

  /** is there a slider that slider_style changes. A light's colour sliders don't count, nor a player that only takes up and down */
  private _styledSliders() {
    const lay = this._config?.layout ?? 'tiles'; if (!this.hass || (lay !== 'tiles' && lay !== 'list')) return false;
    if (this._rows().some((r) => (r as EntityRow).device_numbers?.length) || this._config?.customize?.some((c) => c.device_numbers?.length)) return true;
    return this._allIds().some((id) => {
      const so = this.hass!.states[id]; const f = Number(so?.attributes.supported_features ?? 0);
      switch (kindOf(id, so)) {
        case 'light': return !!so?.attributes.supported_color_modes?.some((m: string) => m !== 'onoff');
        case 'fan': return !!(f & 1);
        case 'cover': return !!(f & (4 | 128));
        case 'media': return !!(f & 4) || (!(f & 1024) && so?.attributes.volume_level !== undefined);
        case 'humidifier': return true;
        default: return SETTABLE.test(id);
      }
    });
  }
  /** the look of the sliders, with the chosen one drawn under the menu */
  private _sliderStyle() {
    const t = this.t; const c = this._config!; const style = barStyle(c); const now = c.slider_style && c.slider_style !== 'theme' && (c.slider_style === 'bar' || (THEMES as string[]).includes(c.slider_style)) ? c.slider_style : 'theme';
    return html`<div class="field mt"><label>${t('ed_slider_style')}<small>${t('ed_slider_style_d')}</small></label>
      ${this._dd('slider-style', now, [['theme', t('ov_card_theme')], ...THEMES.map((id) => [id, t('t_' + id)] as [string, string]), ['bar', t('sls_bar')]], (v) => this._set({ slider_style: v === 'theme' ? undefined : v as any }))}
      <div class="slsee" aria-hidden="true">${style === 'bar' ? html`<b></b>` : html`<curio-meter .level=${{ v: 0.62, theme: style, light: this.hass?.themes?.darkMode === false }}></curio-meter>`}</div></div>`;
  }

  /** which settings can do anything for these kinds of entity, so the editor only shows those */
  private _rel(kinds: Set<string>, all = false) {
    const c = this._config ?? ({} as CardConfig);
    const has = (...k: string[]) => all || k.some((x) => kinds.has(x));
    const lay = c.layout ?? 'tiles';
    const ownBtns = !!c.buttons?.length || this._rows().some((r) => Array.isArray((r as EntityRow).buttons) && (r as EntityRow).buttons!.length || !!(r as EntityRow).device_switches?.length) || !!c.device_controls;
    return {
      toggle: has('light', 'toggle', 'fan', 'humidifier'),
      graph: has('number'),
      sliders: (lay === 'tiles' || lay === 'list') && (has('light', 'fan', 'cover') || (lay === 'tiles' && has('media')) || (all ? true : has('number') && this._allIds().some((id) => SETTABLE.test(id)))),
      buttons: lay === 'tiles' || lay === 'list' ? ownBtns || has('light', 'fan', 'cover', 'media', 'climate', 'vacuum', 'lock', 'alarm', 'select', 'timer', 'humidifier', 'update', 'date') : (lay === 'grid' && ownBtns) || has('select'),
      // what buttons_align moves: a lock's button stands by the name, an alarm and a choice list fill the width, and the grid has only the buttons that were added
      align: lay === 'tiles' ? ownBtns || has('light', 'fan', 'cover', 'media', 'climate', 'vacuum', 'timer', 'humidifier', 'update', 'date') : lay === 'grid' && ownBtns,
      // beside the name there is no room for a player's or a thermostat's wide controls
      inline: lay === 'tiles' && (ownBtns || has('light', 'fan', 'cover', 'vacuum')),
      media: has('media'),
      select: has('select'),
    };
  }

  /** the entities in the card right now */
  private _allIds(): string[] {
    if (!this.hass) return [];
    const ids = this._rows().map((r) => (r as EntityRow).entity).filter(Boolean);
    const eng = createFilterEngine(this._config?.filter);
    if (eng) ids.push(...eng.update(this.hass));
    return [...new Set(ids)];
  }

  private _kinds(): Set<Kind> {
    const out = new Set<Kind>();
    if (!this.hass) return out;
    for (const id of this._allIds()) out.add(kindOf(id, this.hass.states[id]));
    return out;
  }

  /** pick which built-in controls are shown, as pills grouped by type */
  private _controlsPicker(list: ControlId[] | undefined, set: (l: ControlId[] | undefined) => void, kinds: Set<Kind>, inherit?: string, row?: { e: EntityOverrides; set: (p: Partial<EntityOverrides>) => void; more?: string[]; inh?: EntityOverrides }) {
    const t = this.t;
    // numbers: only number and input_number can be set; a sensor can't
    const settable = () => this._allIds().some((id) => SETTABLE.test(id));
    const lay = this._config?.layout ?? 'tiles';
    const grouping = kinds.has('media') && this._groups(row ? (row.e as EntityRow).entity ?? '*' : undefined);
    const gb = grouping ? this._groupBtn(row) : null;
    const groups = CONTROL_GROUPS.map(([k, cs]) => [k, cs.filter((c) => ctlFits(c, lay))] as [Kind, ControlId[]]).filter(([k, cs]) => (cs.length > 0 || (k === 'media' && grouping)) && kinds.has(k) && (k !== 'number' || settable()));
    if (!groups.length) return row ? nothing : this._ctlWho([]); // the whole group, also what this layout has no room for
    const grp = (c: ControlId) => CONTROL_GROUPS.find(([, x]) => x.includes(c))![1];
    // a list only limits the types it names
    const on = (c: ControlId) => !list?.length || !grp(c).some((x) => list.includes(x)) || list.includes(c);
    const toggle = (c: ControlId) => {
      const g = grp(c);
      const mine = g.filter(on);
      const nextMine = on(c) ? mine.filter((x) => x !== c) : [...mine, c];
      if (!nextMine.length) return; // at least one; turn the controls off with the switch above instead
      const rest = (list ?? []).filter((x) => !g.includes(x));
      const next = nextMine.length === g.length ? rest : [...rest, ...g.filter((x) => nextMine.includes(x))];
      set(next.length ? next : undefined);
    };
    const has = (c: ControlId) => { const b = ({ alarm_home: 1, alarm_away: 2, alarm_night: 4, alarm_vacation: 32, alarm_bypass: 16 } as Record<string, number>)[c]; if (c === 'media_source') return this._allIds().some((id) => { const so = this.hass?.states[id]; return !!so && canSource(so, this.hass); }); return !b || this._allIds().some((id) => id.startsWith('alarm_control_panel.') && (Number(this.hass?.states[id]?.attributes.supported_features ?? 0) & b)); };
    return html`<div class="ctlp">
      ${inherit ? html`<p class="hint">${inherit}</p>` : nothing}
      ${groups.map(([k, cs]) => html`<div class="ctlg"><span>${t('k_' + k)}</span><div class="cur-o">
        ${cs.filter(has).map((c) => html`<button class=${on(c) ? 'on' : ''} @click=${() => toggle(c)}>${on(c) ? I.check : I.plus}${t('c_' + c)}</button>`)}
        ${k === 'media' && gb ? html`<button class=${gb.look.hidden ? '' : 'on'} @click=${() => gb.set({ hidden: !gb.look.hidden })}>${gb.look.hidden ? I.plus : I.check}${t('c_media_group')}</button>` : nothing}</div></div>`)}
      ${gb && !gb.look.hidden ? this._groupPlace(gb, row) : nothing}
      ${list ? html`<button class="ghost" @click=${() => set(undefined)}>${t('ctl_reset')}</button>` : nothing}
      ${groups.some(([, cs]) => cs.length) ? html`<p class="hint">${kinds.has('alarm') && kinds.size === 1 ? t('ctl_alarm') : t('ctl_hint')}</p>` : nothing}
      ${this._ctlWho(groups.map(([k, cs]) => [k, cs.filter((c) => has(c) && on(c))]), row)}
    </div>`;
  }

  /** is there a player here that can play along with others? id: this one alone. A pattern can be about anything */
  private _groups(id?: string) {
    if (this._config?.layout === 'chips') return false;
    const one = id !== undefined && this.hass?.states[id];
    if (id !== undefined && !one) return true;
    return (one ? [one] : this._allIds().map((x) => this.hass?.states[x])).some((so) => !!so && dom(so) === 'media_player' && !!(feat(so) & PART_FEAT[GROUP_BTN]));
  }
  /** the look of the button that groups speakers, for the card or one entity, and a way to change it */
  private _groupBtn(row?: { e: EntityOverrides; set: (p: Partial<EntityOverrides>) => void; inh?: EntityOverrides }) {
    const cc = this._config!; const all = looksOf(cc, {}, 'media')[GROUP_BTN] ?? {};
    const mine = row?.e.button_look ?? row?.inh?.button_look;
    const look: ButtonLook = mine?.[GROUP_BTN] ?? all;
    const set = (p: Partial<ButtonLook>) => {
      const n: ButtonLook = { ...look, ...p };
      // what is as usual isn't written, unless the card has it otherwise and this is one entity
      if (!n.hidden && !(row && all.hidden)) delete n.hidden;
      if (n.place === 'beside' && !(row && all.place)) delete n.place;
      const same = JSON.stringify(Object.entries(n).sort()) === JSON.stringify(row ? Object.entries(all).sort() : []);
      const l = { ...(row ? mine : cc.button_look?.media) }; if (same) delete l[GROUP_BTN]; else l[GROUP_BTN] = n;
      const left = Object.keys(l).length ? l : undefined;
      if (row) return row.set({ button_look: left });
      const looks = { ...cc.button_look }; if (left) looks.media = left; else delete looks.media;
      this._set({ button_look: Object.keys(looks).length ? looks : undefined });
    };
    return { look, set };
  }
  /** where it stands: on a list row among the player's buttons, in the grid among the own ones. A tile has it in its corner */
  private _groupPlace(gb: { look: ButtonLook; set: (p: Partial<ButtonLook>) => void }, row?: { e: EntityOverrides }) {
    const t = this.t; const lay = this._config?.layout; const at = gb.look.place ?? 'beside';
    const ids = row ? [(row.e as EntityRow).entity ?? ''] : this._allIds();
    if (lay !== 'list' && !(lay === 'grid' && ids.some((id) => this._groups(id) && this._pieces(id, { ...this._effOf(id), entity: id } as EntityRow).some((p) => /^(btn|dev):/.test(p.k))))) return nothing;
    const l: [NonNullable<ButtonLook['place']>, string][] = lay === 'list' ? [['start', t('gp_start')], ['beside', t('gp_beside')], ['end', t('gp_end')]] : [['start', t('gp_first')], ['beside', t('gp_last')]];
    return html`<div class="field mt"><label>${t('gp_title')}</label>${this._segv(lay === 'grid' && at === 'end' ? 'beside' : at, l, (v) => gb.set({ place: v as ButtonLook['place'] }))}</div>`;
  }

  /** who sees each of the device's own controls. On the card it goes for every entity of the type, else for this entity */
  private _cwSel: string | null = null;
  /** the sorts of buttons the entities get from their devices, for each type: Autoplay on two players is one sort */
  private _devRoles(): Map<Kind, Map<string, string[]>> {
    const out = new Map<Kind, Map<string, string[]>>(); const cc = this._config!; const h = this.hass;
    if (!h || cc.layout === 'chips') return out;
    for (const id of this._allIds()) {
      const own = (cc.entities ?? []).find((r) => typeof r === 'object' && (r as EntityRow).entity === id) as EntityRow | undefined;
      const row = Object.assign({}, ...(cc.customize ?? []).filter((c) => c && customizeMatches(c, id, h)), own) as EntityOverrides;
      if (row.hide_buttons || !h.states[id]) continue;
      const k = kindOf(id, h.states[id]);
      for (const key of this._devKeys(id, row)) { const d = key.slice(4); const m = out.get(k) ?? new Map<string, string[]>(); out.set(k, m); m.set(roleOf(h, d), [...new Set([...(m.get(roleOf(h, d)) ?? []), d])]); }
    }
    // a choice already made is still there when nothing has the button right now, as on a card with only what plays
    for (const [k, l] of Object.entries(cc.button_look ?? {})) if (l && typeof l === 'object') for (const c of Object.keys(l)) if (isRole(c)) { const m = out.get(k as Kind) ?? new Map<string, string[]>(); out.set(k as Kind, m); if (!m.has(c)) m.set(c, []); }
    return out;
  }
  /** who sees a sort of device button, on every entity of the type. What was chosen for single ones on the card gives way */
  private _putRole(kind: Kind, role: string, w: Who) {
    const all = { ...(this._config!.button_look ?? {}) } as Record<string, any>; let mine: Record<string, ButtonLook> | undefined = withWho(all[kind], role, all[kind]?.[role] ?? {}, w);
    for (const k of Object.keys(mine ?? {})) if (k.startsWith('dev:') && !isRole(k) && roleOf(this.hass!, k.slice(4)) === role) mine = withWho(mine, k, mine![k], {});
    if (mine) all[kind] = mine; else delete all[kind];
    this._set({ button_look: Object.keys(all).length ? (all as CardConfig['button_look']) : undefined });
  }
  private _ctlWho(groups: [Kind, string[]][], row?: { e: EntityOverrides; set: (p: Partial<EntityOverrides>) => void; more?: string[]; inh?: EntityOverrides }) {
    const t = this.t; const cc = this._config!;
    if (alone(this._users(), cc)) return nothing;
    const card = (k: Kind, c: string): ButtonLook => looksOf(cc, {}, k)[c] ?? {};
    // the entity's looks as the card uses them: its own, or those of an entry for several
    const mine = row?.e.button_look ?? row?.inh?.button_look;
    const roles = row ? undefined : this._devRoles(); const devs = (k: Kind, c: string) => roles?.get(k)?.get(c) ?? [];
    // a device's button is as it is in "Flyt knapperne": chosen for it alone, or for all of its sort
    const shared = (k: Kind, c: string) => (c.startsWith('dev:') && !isRole(c) ? devWho(this.hass!, looksOf(cc, {}, k), c.slice(4)) : card(k, c));
    const at = (k: Kind, c: string): ButtonLook => {
      if (isRole(c)) { const l = devs(k, c).map((d) => devWho(this.hass!, looksOf(cc, {}, k), d)); return l.find(limited) ?? l[0] ?? card(k, c); }
      if (!row || !c.startsWith('dev:')) return mine?.[c] ?? card(k, c);
      const { for: f, not_for: n } = devWho(this.hass!, looksOf(cc, { button_look: mine }, k), c.slice(4)); const { for: _f, not_for: _n, ...look } = mine?.[c] ?? card(k, c); return { ...look, ...(f ? { for: f } : n?.length ? { not_for: n } : {}) };
    };
    const put = (k: Kind, c: string, w: Who) => (isRole(c) && !row ? this._putRole(k, c, w) : putAll(k, { [c]: w }));
    const putAll = (k: Kind, ws: Record<string, Who>) => {
      const add = (l: Record<string, ButtonLook> | undefined, free: (c: string) => boolean) => Object.entries(ws).reduce((m, [c, w]) => withWho(m, c, at(k, c), w, free(c) || keeps(c, w)), l);
      // "everybody may" is written for moving in time, since nothing written means that it follows the buttons
      const keeps = (c: string, w: Who) => c === SEEK && Array.isArray(w.not_for);
      if (row) return row.set({ button_look: add(mine, (c) => limited(shared(k, c))) });
      const all = { ...(cc.button_look ?? {}) } as Record<string, any>; const next = add(all[k], () => false);
      if (next) all[k] = next; else delete all[k];
      this._set({ button_look: Object.keys(all).length ? (all as CardConfig['button_look']) : undefined });
    };
    const pre = `${row ? (row.e as { entity?: string }).entity ?? 'x' : ''}|`;
    const ids = row ? [(row.e as { entity?: string }).entity ?? ''] : this._allIds();
    const states = ids.map((id) => this.hass?.states[id]).filter((x): x is HassEntity => !!x);
    // a group of buttons is followed by its single buttons, the ones something here has. A pattern can be about anything
    const has = (k: Kind, p: string) => !states.length || states.some((so) => kindOf(so.entity_id, so) === k && (!PART_FEAT[p] || feat(so) & PART_FEAT[p]));
    // the button for grouping speakers belongs to no group of buttons
    const byItself = (k: Kind) => (k === 'media' && cc.layout !== 'chips' && has(k, GROUP_BTN) && !at(k, GROUP_BTN).hidden ? [GROUP_BTN] : []);
    const list = groups.flatMap(([k, cs]) => [...cs, ...byItself(k), ...(k === groups[0][0] ? row?.more ?? [] : []), ...(roles?.get(k)?.keys() ?? [])].map((c) => ({ k, c, id: `${pre}${k}:${c}` })));
    // a type without controls of its own, or with them turned off, can still have its device's buttons
    for (const [k, m] of roles ?? []) if (!groups.some(([g]) => g === k)) for (const c of m.keys()) list.push({ k, c, id: `${pre}${k}:${c}` });
    if (!list.length) return nothing;
    const sel = list.find((x) => x.id === this._cwSel);
    const secs = this._skipsSecs(states);
    const name = (c: string) => (c.startsWith('dev:') ? shortName(this.hass!, (isRole(c) && [...(roles?.values() ?? [])].flatMap((m) => m.get(c) ?? [])[0]) || (isRole(c) ? c.split(':').pop()!.replace(/_/g, ' ') : c.slice(4))) : t(PART_NAME[c] ?? 'c_' + c));
    // an entity with a choice of its own keeps it, and that is said
    const keysOf = (k: Kind, c: string) => (isRole(c) ? [c, ...devs(k, c).map((d) => `dev:${d}`)] : [c, ...(PARTS[c] ?? [])]);
    const deciders = (k: Kind, c: string) => (row ? [] : states.filter((so) => kindOf(so.entity_id, so) === k && keysOf(k, c).some((x) => whoSet(this._effOf(so.entity_id).button_look?.[x]))).map((so) => so.entity_id));
    const follow = (keys: string[]) => { const f = (r: any) => { if (!r?.button_look) return r; const { button_look: l, ...x } = r; const n = dropWho(l, keys); return n ? { ...x, button_look: n } : x; };
      this._set({ ...(cc.entities ? { entities: cc.entities.map((r) => { const n = f(r); return n !== r && n.entity && Object.keys(n).length === 1 ? n.entity : n; }) } : {}), ...(cc.customize ? { customize: cc.customize.map(f) } : {}) }); };
    return html`<div class="field mt cwho"><label>${t('pc_ctl')}<small>${t('pc_ctl_d')}</small></label>
      <div class="cur-o">${list.map((x) => html`<button class=${x === sel ? 'on' : ''} aria-expanded=${x === sel ? 'true' : 'false'} @click=${() => { this._cwSel = x === sel ? null : x.id; this._cwPart = null; this.requestUpdate(); }}>${name(x.c)}${this._mark(at(x.k, x.c))}${(PARTS[x.c] ?? []).some((p) => has(x.k, p) && limited(at(x.k, p))) || deciders(x.k, x.c).length ? html`<small class="pcs">${t('pc_split')}</small>` : nothing}</button>`)}</div>
      ${sel ? this._who(at(sel.k, sel.c), (w) => put(sel.k, sel.c, w), fill(t('pc_ctl_who'), name(sel.c))) : nothing}
      ${sel ? this._whoParts(sel.c, (p) => has(sel.k, p), (p) => at(sel.k, p), (ws) => putAll(sel.k, ws), secs, !row || !whoSet(card(sel.k, SEEK))) : nothing}
      ${sel && row ? this._whoFrom(sel.k, [sel.c, ...(PARTS[sel.c] ?? [])], row.e.button_look, row.inh?.button_look, () => row.set({ button_look: dropWho(row.e.button_look, [sel.c, ...(PARTS[sel.c] ?? [])]) })) : nothing}
      ${(() => { const l = sel ? deciders(sel.k, sel.c) : []; return l.length ? html`<p class="hint">${fill(t('pc_dev_own'), l.map((id) => this._nameHere(id)).join(', '))}. <button class="link" @click=${() => follow(keysOf(sel!.k, sel!.c))}>${t('pc_follow')}</button></p>` : nothing; })()}
      ${sel && isRole(sel.c) ? (() => { const differ = new Set(devs(sel.k, sel.c).map((d) => JSON.stringify(((l) => [l.for, l.not_for?.length ? l.not_for : undefined])(devWho(this.hass!, looksOf(cc, {}, sel.k), d))))).size > 1;
        return html`${devs(sel.k, sel.c).length > 1 ? html`<p class="hint">${t(differ ? 'pc_dev_mix' : 'pc_dev_all')}</p>` : nothing}`; })() : nothing}</div>`;
  }

  /** where films can skip in seconds, that button goes with the previous or next one */
  private _skipsSecs(states: HassEntity[]) { return states.some((so) => canVideo(so, this.hass) && !!(feat(so) & 2)); }
  private _cwPart: string | null = null;
  /** where the choice for an entity's button is made: here, in an entry for several, or for all of its type */
  private _whoFrom(k: Kind, keys: string[], own: Record<string, ButtonLook> | undefined, inh: Record<string, ButtonLook> | undefined, clear: () => void) {
    const t = this.t; const has = (l?: Record<string, ButtonLook>) => keys.some((x) => whoSet(l?.[x]));
    if (alone(this._users(), this._config!)) return nothing;
    return html`<p class="hint wfrom">${has(own) ? html`${t('pc_from_own')} <button class="link" @click=${clear}>${t('pc_from_back')}</button>` : !own && has(inh) ? t('pc_from_many') : fill(t('pc_from_all'), t('blk_' + k).toLowerCase())}</p>`;
  }
  /* The single buttons in a group of buttons, under the group's own "Hvem ser den?". The group comes first: someone it is hidden
     from sees none of them, and that is how they are shown here. Letting that person see one of them moves the group's
     choice out to its buttons, so exactly that one comes back and the rest stay as they were. */
  private _whoParts(c: string, has: (p: string) => boolean, at: (p: string) => ButtonLook, put: (ws: Record<string, Who>) => void, secs = false, back = true) {
    const t = this.t; const us = this._users(); const g = at(c);
    const ps = (PARTS[c] ?? []).filter(has);
    if (alone(us, this._config!) || !ps.length || (ps.length < 2 && !limited(at(ps[0])))) return nothing;
    const name = (p: string) => t(sec && (p === 'media_prev' || p === 'media_next') ? (p === 'media_prev' ? 'pc_prev_s' : 'pc_next_s') : PART_NAME[p] ?? 'c_' + p);
    const own = whoSet(at(SEEK)); const sec = secs && !own;
    const now = (p: string): Who => (p === SEEK && !own ? both(g, both(at('media_prev'), at('media_next'), us), us) : both(g, at(p), us));
    const full = (p: string, w: Who): Who => (p === SEEK && !limited(w) ? { for: undefined, not_for: [] } : w);
    const set = (p: string, n: Who, w = full(p, n)) => put(limited(g) ? { [c]: { for: undefined, not_for: undefined }, ...Object.fromEntries((PARTS[c] ?? []).map((x) => [x, x === p ? w : full(x, now(x))])) } : { [p]: w });
    return html`<div class="wparts"><div class="wph"><b>${t('pc_each')}</b><small>${t('pc_each_d')}</small></div>
      ${ps.map((p) => { const on = this._cwPart === p; const w = now(p); return html`<button class="wpr ${on ? 'on' : ''}" aria-expanded=${on ? 'true' : 'false'} @click=${() => { this._cwPart = on ? null : p; this.requestUpdate(); }}><span>${name(p)}${p === SEEK ? html`<small>${t(secs ? 'pc_seek_v' : 'pc_seek_d')}</small>` : nothing}</span>${limited(w) ? this._mark(w) : html`<small>${t('we_all')}</small>`}${on ? I.up : I.chev}</button>
        ${on ? html`${this._who(w, (n) => set(p, n), '')}${p !== SEEK ? nothing : own && back && !limited(g) ? html`<button class="link" @click=${() => put({ [SEEK]: { for: undefined, not_for: undefined } })}>${t('pc_seek_back')}</button>` : own ? nothing : html`<p class="hint">${t('pc_seek_f')}</p>`}` : nothing}`; })}</div>`;
  }

  /* ---------------- changes to what the card shows: one entity from the found list, or several at once ---------------- */

  private _cust(next: Customize[]) {
    // the open entry stays open when others come and go
    const list = (this._config?.customize ?? []) as Customize[];
    const was = this._openCz;
    if (was) {
      const at = next.indexOf(list[Number(was.slice(3))]);
      if (at >= 0) {
        const id = `cz-${at}`; if (this._czTo === was) this._czTo = id;
        if (this._openBtn?.startsWith(`${was}-`)) this._openBtn = id + this._openBtn.slice(was.length);
        this._openCz = id;
      } else if (next.length < list.length) this._openCz = null;
    }
    this._set({ customize: next });
  }

  /** where one entity's own changes are: its row when it is picked by hand, else its own entry in customize */
  private _ownOf(id: string): { e: EntityRow; inh: EntityOverrides; save(p: Partial<EntityRow>): void; clear(): void; row: boolean } {
    const rows = this._rows(); const ri = rows.findIndex((r) => (r as EntityRow).entity === id);
    const list = (this._config?.customize ?? []) as Customize[]; const at = soloAt(list, id);
    if (ri >= 0) {
      const put = (r: EntityRow) => this._setRows(rows.map((x, k) => (k === ri ? r : x)));
      return { e: rows[ri] as EntityRow, inh: { ...inherited(list, id, this.hass!), ...(at >= 0 ? list[at] : {}) }, save: (p) => put(this._cleanRow({ ...(rows[ri] as EntityRow), ...p })), clear: () => put({ entity: id }), row: true };
    }
    const e = { ...(at >= 0 ? list[at] : {}), entity: id } as EntityRow;
    return { e, inh: inherited(list, id, this.hass!), save: (p) => this._cust(saveSolo(list, id, this._cleanRow({ ...e, ...p }))), clear: () => this._cust(saveSolo(list, id, {})), row: false };
  }

  private _more: Record<string, Part[]> = {};
  private _partWords(e: object) { return changed(e).map((p) => this.t(`pw_${p}`)).join(', '); }

  /** the changes themselves: only what is changed or asked for. For one entity the name, the icon and the colour are there at once */
  private _changes(e: EntityOverrides & { entity?: string }, set: (p: any) => void, o: { key: string; id?: string; inh?: EntityOverrides; row?: boolean; kind?: Kind; foot?: unknown }) {
    const t = this.t; const h = this.hass!; const { key, id } = o; const inh = o.inh ?? {};
    const layout = this._config?.layout ?? 'tiles';
    const has = changed(e); const more = this._more[key]; const asked = more ?? [];
    const kind = id && h.states[id] ? kindOf(id, h.states[id]) : o.kind;
    const can = CHANGES.filter((p) => has.includes(p) || (p === 'only' ? !!o.row : p === 'who' ? !alone(this._users(), this._config!) : p === 'ctl' ? !kind || this._hasCtl(new Set([kind]), layout, id) || (!!id && layout !== 'chips' && deviceSiblings(h, id).length > 0) : true)).sort((a, b) => Number(b === 'who') - Number(a === 'who'));
    const first: Part[] = id ? ['who', 'name', 'icon', 'color'] : [];
    const show = can.filter((p) => !first.includes(p) && (has.includes(p) || asked.includes(p)));
    const left = can.filter((p) => !first.includes(p) && !show.includes(p));
    const ask = (l: Part[]) => { this._more = { ...this._more, [key]: l }; this.requestUpdate(); };
    const icon = html`<curio-icon-pick .hass=${h} .value=${e.icon ?? ''} .fallback=${inh.icon || (id && (h.states[id]?.attributes.icon as string)) || ''} @value-changed=${(ev: CustomEvent) => { ev.stopPropagation(); set({ icon: ev.detail.value || undefined }); }}></curio-icon-pick>`;
    const color = () => this._swatches(e.color, (c) => set({ color: c }));
    const body = (p: Part) => (p === 'name' ? this._nameField(e, set, undefined, inh).input : p === 'icon' ? icon : p === 'color' ? color() : p === 'who' ? this._who(e, (w) => set(w), '')
      : this._rowPanel(e, set, { onlyIf: p === 'only', key, parts: [p], kind, inh }));
    const nf = id ? this._nameField(e, set, id, inh) : undefined;
    return html`${nf ? html`${this._who(e, (w) => set(w))}${this._whoToo(id)}<div class="fone"><div class="field"><label>${t('ov_name')}</label>${nf.input}</div>
        <div class="field"><label>${t('ed_icon_own')}</label>${icon}</div><div class="field fnm">${nf.more}</div></div>
        <div class="field"><label>${t('ed_color_own')}</label>${color()}</div>` : nothing}
      ${show.map((p) => html`<div class="prt"><div class="prt-h"><b>${t(`pt_${p}`)}</b><button class="xs" title=${t('pt_off')} aria-label=${t('pt_off')} @click=${() => { ask(asked.filter((x) => x !== p)); set(without(e, p)); }}>${I.x}</button></div>${body(p)}</div>`)}
      ${!left.length || (id && !more) ? nothing : html`<div class="prt-add">${id ? nothing : html`<label>${t(show.length ? 'cz_also' : 'cz_what')}</label>`}<div class="adds">${left.map((p) => html`<button @click=${() => ask([...asked, p])}>+ ${t(`pt_${p}`)}</button>`)}</div></div>`}
      ${id && ((left.length && !more) || (o.foot && o.foot !== nothing)) ? html`<div class="ffoot">${left.length && !more ? html`<button class="link fmore" @click=${() => ask([])}>${t('fd_more')}</button>` : nothing}${o.foot ?? nothing}</div>` : nothing}`;
  }

  /** a name: typed, or one of those Home Assistant already has, shown as they will read */
  private _nameField(e: EntityOverrides, set: (p: any) => void, id: string | undefined, inh: EntityOverrides): { input: unknown; more?: unknown } {
    const t = this.t; const h = this.hass!;
    const card = nameMode(inh, this._config!);
    const own = e.name_mode !== undefined || e.name_hide_device !== undefined ? nameMode(e, {} as CardConfig) : undefined;
    const type = (v: string) => set({ name: v || undefined, name_mode: undefined, name_hide_device: undefined });
    const input = (ph: string) => html`<input class="txt wide nm" .value=${e.name ?? ''} placeholder=${ph} aria-label=${t('ov_name')} @input=${(ev: Event) => type((ev.target as HTMLInputElement).value)} />`;
    if (!id) {
      const cur = e.name ? '' : own ?? 'card';
      return { input: html`<div class="secp">${([['card', t('ov_card')], ...this._modes()] as [string, string][]).map(([k, l]) => html`<button class="sp ${cur === k ? 'on' : ''}" aria-pressed=${cur === k} @click=${() => set({ name: undefined, name_mode: k === 'card' ? undefined : k, name_hide_device: undefined })}>${l}</button>`)}</div>
        ${own === 'area' ? this._twiceNote() : nothing}
        <div class="field mt"><label>${t('cz_same')}</label>${input('')}</div>` };
    }
    const full = String(h.states[id]?.attributes.friendly_name || id);
    const say = (m: NameMode) => itemName(h, id, full, m);
    // a name a shared entry gives is in the way of the others, so choosing one of them takes it away here
    const cur = e.name ? undefined : own ?? (inh.name ? undefined : card);
    const pick = (m: NameMode) => set({ name: inh.name ? '' : undefined, name_mode: m === card && !inh.name ? undefined : m, name_hide_device: undefined });
    const room = areaName(h, id);
    const opts = this._modes().filter(([m]) => m !== 'area' || room || cur === 'area').filter(([m], i, l) => m === cur || (l.findIndex(([x]) => say(x) === say(m)) === i && (cur === undefined || say(cur) !== say(m))));
    return { input: input(cur ? say(cur) : inh.name || full), more: html`${opts.length > 1 ? html`<div class="secp nms">${opts.map(([m, l]) => html`<button class="sp ${cur === m ? 'on' : ''}" aria-pressed=${cur === m} title=${l} @click=${() => { if (cur !== m) pick(m); }}><small>${t(`nk_${m}`)}</small>${say(m)}</button>`)}</div>` : nothing}
      ${room ? nothing : html`<p class="hint">${t('fd_noarea')}</p>`}${cur === 'area' && room && own ? this._twiceNote() : nothing}` };
  }

  /** the entry being chosen for, and how: a suggestion, single ones, or a pattern and conditions */
  private _czTo: string | null = null;
  private _czNew = false;
  private _czTab: 'pick' | 'adv' | '' = '';
  private _czAll = false;

  private _whomText(c: Customize): string {
    const t = this.t; const w = whomOf(c); const ids = exactIds(c);
    if (w) return w.kind === 'all' ? t('cz_all') : w.kind === 'area' ? areaLabel(this.hass!, w.value) : t((w.kind === 'domain' ? 'domain_' : 'class_') + w.value, w.value);
    if (ids.length) return ids.length < 3 ? ids.map((id) => this._nameHere(id)).join(', ') : fill(t('cz_n'), ids.length);
    return [c.entity, c.conditions?.length ? t('cz_by_rule') : ''].filter(Boolean).join(' · ') || t('cz_new');
  }

  /** who an entry is for */
  private _whom(c: Customize, key: string, save: (p: Partial<Customize>, stay: boolean) => void) {
    const t = this.t; const h = this.hass!; const hits = this._hits();
    const rows = this._rows().map((r) => (r as EntityRow).entity).filter((id) => id && h.states[id]);
    const ids = [...new Set([...rows, ...(hits?.ids ?? []), ...(hits?.later ?? [])])];
    const now = whomOf(c); const picked = exactIds(c); const l = whoms(ids, h);
    const same = (w: Whom) => !!now && now.kind === w.kind && (now.value === w.value || (w.kind === 'area' && now.value.toLowerCase() === areaLabel(h, w.value).toLowerCase()));
    const few = this._czAll ? l : l.filter((w, i) => i < 8 || same(w));
    const tab = this._czTab;
    const names = [...picked.filter((id) => !ids.includes(id)), ...ids];
    const some = this._czAll ? names : names.filter((id, i) => i < 16 || picked.includes(id));
    const dom = ids.length ? `${ids[0].split('.')[0]}.*` : 'light.*';
    return html`<div class="field mt"><label>${t('cz_who')}</label><div class="secp">
        ${few.map((w) => html`<button class="sp ${same(w) ? 'on' : ''}" aria-pressed=${same(w)} @click=${() => { this._czTab = ''; save(whomEntry(w), false); }}>${w.kind === 'all' ? nothing : html`<small>${t(`cz_k_${w.kind}`)}</small>`}${this._whomText(whomEntry(w))}<small>${w.ids.length}</small></button>`)}
        ${few.length < l.length ? html`<button class="link" @click=${() => { this._czAll = true; this.requestUpdate(); }}>${fill(t('fd_all'), l.length)}</button>` : nothing}
        <button class="sp ${tab === 'pick' ? 'on' : ''}" aria-expanded=${tab === 'pick'} @click=${() => { this._czTab = tab === 'pick' ? '' : 'pick'; this.requestUpdate(); }}>${t('cz_pick')} …</button>
        <button class="sp ${tab === 'adv' ? 'on' : ''}" aria-expanded=${tab === 'adv'} @click=${() => { this._czTab = tab === 'adv' ? '' : 'adv'; this.requestUpdate(); }}>${t('cz_adv')} …</button></div></div>
      ${tab === 'pick' ? html`<div class="field"><div class="cur-o czp">${some.map((id) => { const on = picked.includes(id); return html`<button class=${on ? 'on' : ''} aria-pressed=${on} title=${id} @click=${() => { const x = on ? picked.filter((y) => y !== id) : [...picked, id]; save({ entity: x.join(', ') || undefined, conditions: undefined }, true); }}>${on ? I.check : I.plus}${this._nameHere(id)}</button>`; })}</div>
        ${some.length < names.length ? html`<button class="link" @click=${() => { this._czAll = true; this.requestUpdate(); }}>${fill(t('fd_all'), names.length)}</button>` : nothing}</div>` : nothing}
      ${tab === 'adv' ? html`<div class="field"><label>${t('cz_which')}<small>${t('cz_which_d')}</small></label>
          ${this._combo(`${key}-e`, c.entity ?? '', Object.keys(h.states).sort(), (v) => save({ entity: v || undefined }, true), dom, 'txt wide')}</div>
        ${this._rulesEditor(`${key}-c`, c.conditions?.length ? [{ conditions: c.conditions }] : [], (r) => save({ conditions: r[0]?.conditions?.length ? r[0].conditions : undefined }, true), c.entity ? t('cz_and_where') : t('cz_where'), t('cz_add_cond'), { field: 'state', operator: 'is', value: '' }, undefined, true)}` : nothing}`;
  }

  /** one kind for sure, from the types the entry names, so only what they can do is offered */
  private _kindFor(c: Customize, ids: string[]): Kind | undefined {
    const doms = c.entity ? c.entity.split(',').map((x) => x.trim().split('.')[0]) : (c.conditions ?? []).filter((x) => x.field === 'domain' && x.operator === 'is' && x.entity === undefined).map((x) => String(x.value));
    const ks = new Set(ids.map((id) => kindOf(id, this.hass!.states[id])));
    return doms.length && doms.every((d) => d === doms[0]) && !/[*,]|^(sensor|binary_sensor|number|input_number)$/.test(doms[0]) && ks.size === 1 ? [...ks][0] : undefined;
  }

  private _customize() {
    const t = this.t; const h = this.hass; if (!h) return nothing;
    const list = (this._config?.customize ?? []) as Customize[];
    const upd = (i: number, p: any) => this._cust(list.map((c, k) => (k === i ? (this._cleanRow({ ...c, ...p } as any) as Customize) : c)));
    const all = this._allIds().filter((id) => h.states[id]);
    const shut = () => { this._czTo = null; this._czTab = ''; this._czAll = false; };
    return html`<div class="sub-h">${t('cz_title')}</div>
      <p class="hint">${t('cz_hint')}</p>
      <div class="blist">
      ${list.map((c, i) => {
        if (!c) return nothing;
        const id = `cz-${i}`; const open = this._openCz === id; const solo = soloId(c); const so = solo ? h.states[solo] : undefined;
        const hit = all.filter((x) => customizeMatches(c, x, h)); const words = this._partWords(c);
        const where = solo ? (!so ? t('cz_gone') : hit.length ? '' : t('cz_off')) : hit.length === 1 ? t('cz_now1') : fill(t('cz_now'), hit.length);
        const to = this._czTo === id;
        const press = () => { shut(); this._openBtn = null; this._openCz = open ? null : id; };
        return html`<div class="bcard ${open ? 'open' : ''}">
          <div class="bhead" role="button" tabindex="0" aria-expanded=${open} @click=${press} @keydown=${keyPress(press)}>
            <span class="bprev" style="--c:${c.color ? cssColor(c.color) : 'var(--acc)'}">${solo ? html`<ha-state-icon .hass=${h} .stateObj=${so} .icon=${c.icon}></ha-state-icon>` : c.icon ? html`<ha-icon .icon=${c.icon}></ha-icon>` : I.sliders}</span>
            <div class="einfo"><b>${this._whomText(c)}</b><small>${[words || t('cz_nothing'), where].filter(Boolean).join(' · ')}</small></div>${this._mark(c)}
            <div class="tools" @click=${(e: Event) => e.stopPropagation()}>
              <button title=${t('ed_up')} ?disabled=${i === 0} @click=${() => { const r = [...list]; [r[i - 1], r[i]] = [r[i], r[i - 1]]; this._cust(r); }}>${I.up}</button>
              <button title=${t('ed_duplicate')} @click=${() => this._cust([...list.slice(0, i + 1), JSON.parse(JSON.stringify(c)), ...list.slice(i + 1)])}>${I.copy}</button>
              <button title=${t('ed_remove')} @click=${() => this._cust(list.filter((_, k) => k !== i))}>${I.x}</button>
            </div>
          </div>
          ${open ? html`<div class="bbody">
            <div class="czfor"><span>${t('cz_for')}</span><b>${this._whomText(c)}</b><button class="link" aria-expanded=${to ? 'true' : 'false'} @click=${() => { if (to) return shut(); this._czTo = id; this._czTab = whomOf(c) ? '' : exactIds(c).length ? 'pick' : 'adv'; }}>${t(to ? 'cz_done' : 'cz_change')}</button></div>
            ${to ? this._whom(c, id, (p, stay) => { if (!stay) shut(); upd(i, p); }) : nothing}
            ${this._changes(c, (p) => upd(i, p), { key: id, id: solo && so ? solo : undefined, inh: solo && so ? inherited(list.filter((_, k) => k !== i), solo, h) : undefined, kind: this._kindFor(c, hit) })}
          </div>` : nothing}
        </div>`;
      })}
      ${this._czNew ? html`<div class="bcard open"><div class="bhead"><span class="bprev" style="--c:var(--acc)">${I.sliders}</span><div class="einfo"><b>${t('cz_new')}</b></div>
          <div class="tools"><button title=${t('ed_remove')} @click=${() => { shut(); this._czNew = false; }}>${I.x}</button></div></div>
          <div class="bbody">${this._whom({}, 'cz-new', (p, stay) => {
            const c = this._cleanRow({ ...p } as any) as Customize; if (!c.entity && !c.conditions) return;
            const [next, at] = addShared(list, c);
            this._more = {}; this._czNew = false; this._openCz = this._openBtn = null;
            if (stay) this._czTo = `cz-${at}`; else shut();
            this._cust(next); this._openCz = `cz-${at}`;
          })}</div></div>` : html`<div class="adds"><button @click=${() => { shut(); this._openCz = this._openBtn = null; this._czNew = true; }}>${t('cz_add')}</button></div>`}
      </div>`;
  }

  /** a segmented control for a value that is not a top-level key */
  private _segv(cur: string, opts: [string, string][], pick: (v: string) => void) {
    return html`<div class="segx">${opts.map(([v, l]) => html`<button class=${cur === v ? 'on' : ''} @click=${() => cur !== v && pick(v)}>${l}</button>`)}</div>`;
  }

  /** the elements' own corners: the theme's, or any from sharp to round */
  private _iradius() {
    const t = this.t; const r = this._config?.item_radius ?? -1; const own = r >= 0;
    return html`<div class="field mt"><label>${t('ed_iradius')}${own ? html`<small>${r} px</small>` : html`<small>${t('ed_iradius_d')}</small>`}</label>
      ${this._segv(own ? 'own' : 'theme', [['theme', t('bg_theme')], ['own', t('rad_own')]], (v) => this._set({ item_radius: v === 'own' ? 12 : undefined }))}
      ${own ? html`<input type="range" class="range" style="margin-top:10px" min="0" max="40" step="1" .value=${String(r)} @input=${(e: Event) => this._set({ item_radius: Number((e.target as HTMLInputElement).value) })} />` : nothing}</div>`;
  }
  private _selstyles(): [string, string][] { return [['pills', this.t('sst_pills')], ['menu', this.t('sst_menu')], ['auto', this.t('ed_auto')]]; }

  /** films and series among the players: is there one that could skip in seconds? */
  private _hasVideo(ids = this._allIds()) { return ids.some((id) => canVideo(this.hass?.states[id], this.hass)); }
  private _mskips(): [string, string][] { const t = this.t; return [['auto', t('ed_auto')], ['seconds', t('msk_seconds')], ['tracks', t('msk_tracks')], ['both', t('msk_both')]]; }
  private _mtimes(): [string, string][] { const t = this.t; return [['auto', t('ed_auto')], ['show', t('mt_show')], ['hide', t('mt_hide')]]; }
  private _mcovers(): [string, string][] { return COVERS.map((v) => [v, this.t('mcv_' + v)]); }
  /** a player's tile has its picture in a fixed place */
  private _onlyMedia() { const ks = this._kinds(); return ks.size === 1 && ks.has('media'); }
  /** does the card's own "Fremhævet" lift anything? A plain on or off is only lifted when it is chosen on the item itself, and players, scenes and pictures have no main value */
  private _lifts() {
    const ks = [...this._kinds()]; const lay = this._config?.layout ?? 'tiles';
    return !ks.length || ks.some((k) => k !== 'toggle' && this._hasValue(new Set([k]), lay, {})) || this._rows().some((r) => (r as EntityRow).value_style === 'hero');
  }
  /** the card's choices for the main value, without the ones that would do nothing for what it shows */
  /** in a list the value is as quiet as it can be from the start, and so is a word on a tile */
  private _vopts() {
    const cur = this._config?.value_style; const ks = [...this._kinds()]; const lay = this._config?.layout ?? 'tiles';
    // what a quieter value would change: a tile's word is quiet already, and a picture has none
    const quiet = !ks.length || ks.some((k) => (lay === 'tiles' ? !WORDS.includes(k) && this._hasValue(new Set([k]), lay, {}) : k !== 'image'));
    return this._vstyles(cur).filter(([v]) => v === cur || (v === 'hero' ? this._lifts() : v === 'quiet' ? quiet : true));
  }
  /** is there a button here that takes the shared colour: a chip or a choice of its own kind, or an own button without a colour */
  private _tints(ids: string[], own: CustomButton[] | undefined, e: EntityOverrides = {}) {
    const c = this._config ?? ({} as CardConfig); const lay = c.layout ?? 'tiles';
    if (lay === 'chips') return false;
    if (own?.some((b) => b && !b.color) || e.device_controls || e.device_switches?.length || c.device_controls || e.buttons_color || c.buttons_color) return true;
    if ((e.show_controls ?? c.show_controls) === false) return false;
    const tap = (e.sliders ?? c.sliders ?? 'tap') === 'tap'; const many = (v: unknown) => Array.isArray(v) && v.length > 1;
    return ids.some((id) => {
      const so = this.hass?.states[id]; if (!so) return false;
      const k = kindOf(id, so); const a = so.attributes;
      if (k === 'select') return lay === 'tiles' || lay === 'list';
      if (lay !== 'tiles') return false;
      return k === 'climate' ? many(a.hvac_modes) || many(a.preset_modes) || many(a.fan_modes) : k === 'vacuum' ? many(a.fan_speed_list) || !!(feat(so) & 16384)
        : tap && (k === 'light' ? cmodes(so).some((m) => m !== 'onoff') : k === 'cover' ? !!(feat(so) & 4) : k === 'fan' ? !!(feat(so) & 1) : k === 'media' ? a.volume_level !== undefined || !!(feat(so) & 4) : k === 'number' && SETTABLE.test(id));
    });
  }
  /** the buttons' colour: automatic, the theme's, neutral or one's own. inherit: for one item, where the card's choice is the first */
  private _btnColor(cur: string | undefined, set: (v: string | undefined) => void, inherit = false) {
    const t = this.t; const v = !cur ? (inherit ? 'card' : 'auto') : ['auto', 'accent', 'neutral'].includes(cur) ? cur : 'own';
    const opts: [string, string][] = [...(inherit ? [['card', t('ov_card')] as [string, string]] : []), ['auto', t('btc_auto')], ['accent', t('vc_auto')], ['neutral', t('vc_neutral')], ['own', t('vc_own')]];
    return html`<div class="field mt"><label>${t('ed_btc')}<small>${t('ed_btc_d')}</small></label>${this._segv(v, opts, (x) => set(x === 'card' || (x === 'auto' && !inherit) ? undefined : x === 'own' ? 'orange' : x))}
      ${v === 'own' ? this._swatches(cur, (col) => set(col || undefined)) : nothing}</div>`;
  }
  private _vstyles(cur?: string, kind?: string): [string, string][] { const t = this.t; return [...(cur !== 'quiet' && ((this._config?.layout ?? 'tiles') === 'list' || ((this._config?.layout ?? 'tiles') === 'tiles' && WORDS.includes(kind ?? ''))) ? [] : [['quiet', t('vs_quiet')] as [string, string]]), ['auto', t('vs_auto')], ['hero', t('vs_hero')]]; }
  private _vcolors(): [string, string][] { const t = this.t; return [['auto', t('vc_auto')], ['item', t('vc_item')], ['title', t('vc_title')], ['neutral', t('vc_neutral')], ['own', t('vc_own')]]; }

  /** item: also offer the colour each item has */
  private _swatches(cur: string | undefined, pick: (c: string | undefined) => void, item = false) {
    const list: [string, string][] = [['', 'transparent'], ['accent', 'var(--acc)'], ['red', '#ff5f57'], ['orange', '#ff9a3c'], ['amber', '#ffc233'], ['green', '#4cc38a'], ['teal', '#2ec4b6'], ['blue', '#4c9aff'], ['purple', '#9b6bff'], ['pink', '#ff6fae'], ['grey', '#8e8e93']];
    if (item) list.splice(1, 0, ['item', 'linear-gradient(135deg, #ff9a3c 0 33%, #4cc38a 33% 66%, #4c9aff 66%)']);
    const custom = !!cur && !list.some(([v]) => v === cur);
    return html`<div class="swatches">
      ${list.map(([v, c]) => html`<button class="swc ${(cur ?? '') === v ? 'on' : ''} ${v ? '' : 'none'}" title=${v === 'item' ? this.t('ed_line_item') : v ? this.t('col_' + v) : this.t('ed_none')} style="--c:${c}" @click=${() => pick(v || undefined)}></button>`)}
      <label class="swc pick ${custom ? 'on' : ''}" style="--c:${custom ? cur : 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)'}" title=${this.t('ed_own_color')}>
        <input type="color" .value=${custom && cur!.startsWith('#') ? cur! : '#ee9b5d'} @change=${(ev: Event) => pick((ev.target as HTMLInputElement).value)} /></label>
    </div>`;
  }

  /** Home Assistant's own action pickers for the given keys. at: whose they are, so the same press in two places has a menu each */
  private _actions(at: string, data: any, set: (v: any) => void, keys: string[], ownEntity?: string, lone = false) {
    const t = this.t;
    const labels: Record<string, string> = { tap_action: t('ed_tap'), hold_action: t('ed_hold'), double_tap_action: t('ed_double'), icon_tap_action: t('ed_icon_tap'), icon_hold_action: t('ed_icon_hold'), icon_double_tap_action: t('ed_icon_double') };
    return html`<div class="acts">${keys.map((k) => this._action(`${at}-${k}`, labels[k], data?.[k], (a) => set({ [k]: a }), ownEntity, undefined, lone))}</div>`;
  }

  /* One action, drawn like the rest of the editor: what it does, then only the fields that kind of action has.
     Run an action searches every action in the house, scripts by their own names, and lists its fields by type. */
  /* lone: a button that belongs to no element, so there is no entity to fall back on, and nothing chosen means nothing happens */
  private _action(id: string, label: string, a: any, set: (a: any) => void, ownEntity?: string, only?: string[], lone = false) {
    const t = this.t;
    const kind: string = lone && !a?.action ? 'none' : a?.action === 'fire-dom-event' && a.curio ? 'curio' : a?.action === 'call-service' ? 'perform-action' : a?.action ?? '';
    const words: [string, string][] = [['', t('act_default')], ['none', t('act_none')], ['toggle', t('a2_toggle')], ['more-info', t('act_more')], ['navigate', t('act_navigate')], ['curio', t('rv_act')], ['url', t('act_url')], ['perform-action', t('act_perform')], ['assist', t('a2_assist')]];
    const every = words.map(([k, l]) => [k, l, KIND_ICON[k]] as [string, string, string]);
    const kinds = only ? every.filter(([k]) => only.includes(k) || k === kind) : lone ? every.filter(([k]) => k) : every;
    const pick = (v: string) => {
      if (!v) return set(undefined);
      const keep = a?.confirmation ? { confirmation: a.confirmation } : {};
      if (v === 'curio') return set({ action: 'fire-dom-event', ...keep, curio: kind === 'curio' ? a.curio : { card: '' } });
      set({ action: v, ...keep, ...(v === 'perform-action' && kind === 'perform-action' ? { perform_action: a.perform_action ?? a.service, target: a.target, data: a.data } : {}) });
    };
    const svc: string = a?.perform_action ?? a?.service ?? '';
    const [sd, ss] = svc.split('.');
    const def = svc ? (this.hass as any)?.services?.[sd]?.[ss] : undefined;
    const data: Record<string, any> = a?.data ?? {};
    const setData = (k: string, v: unknown) => { const nd = { ...data }; if (v === undefined || v === '') delete nd[k]; else nd[k] = v; set({ ...a, action: 'perform-action', perform_action: svc, service: undefined, data: Object.keys(nd).length ? nd : undefined }); };
    const fields: [string, any][] = Object.entries(def?.fields ?? {}).flatMap(([k, f]: [string, any]) => (f?.fields && !f.selector ? Object.entries(f.fields) : [[k, f]])) as [string, any][];
    // what Home Assistant itself keeps folded away stays so here too, until it is used or asked for
    const deep = new Set(Object.values(def?.fields ?? {}).flatMap((f: any) => (f?.fields && !f.selector && f.collapsed ? Object.keys(f.fields) : [])).filter((k) => data[k] === undefined));
    const allF = this._typedF.has(`${id}-all`);
    const field = ([k, f]: [string, any]) => {
      const sel = f?.selector ?? {};
      const v = data[k];
      const ft = fieldText(this.hass, sd, ss, k, f);
      if (v === 'current') return nothing;
      const fid = `${id}-f-${k}`;
      if ('boolean' in sel && (v === undefined || typeof v === 'boolean')) {
        // one that is on by itself has to be told when it should be off
        const std = f?.default === true; const on = v ?? std;
        return flick(ft.name, ft.desc, on, (v) => setData(k, v === std && !f?.required ? undefined : v));
      }
      return fieldInput({ hass: this.hass, t, id: fid, name: html`${ft.name}${f?.required ? ' *' : ''}`, desc: ft.desc, label: ft.name, example: f?.example === undefined ? undefined : typeof f.example === 'object' ? JSON.stringify(f.example) : String(f.example),
        dd: (a1, b1, c1, d1) => this._dd(a1, b1, c1, d1), typed: this._typedF.has(fid), type: (on) => { if (on) this._typedF.add(fid); else this._typedF.delete(fid); this.requestUpdate(); } },
        sel, v, (x) => setData(k, x), (key, o) => optText(this.hass, sd, key, o));
    };
    if (kind === 'perform-action' && !hassWordsReady()) loadHassWords(this.hass, () => this.requestUpdate());
    const known = new Set(fields.map(([k]) => k));
    const extra = Object.keys(data).filter((k) => !known.has(k) && data[k] !== 'current');
    const tgt = a?.target?.entity_id;
    // what it is done to: entities, devices, rooms, floors and labels. A single one is written as text, several as a list
    const tOf = (k: string): string[] => { const x = a?.target?.[`${k}_id`]; return x === undefined || x === null || x === '' ? [] : ([x].flat() as string[]).flatMap((y) => String(y).split(',').map((z) => z.trim()).filter(Boolean)); };
    const tgs = (['entity', 'device', 'area', 'floor', 'label'] as const).flatMap((k) => tOf(k).map((x) => [k, x] as [typeof k, string]));
    const tdom = [def?.target?.entity ?? []].flat().flatMap((x: any) => x?.domain ?? []) as string[];
    const setT = (k: string, l: string[]) => { const tg = { ...(a?.target ?? {}) }; if (l.length) tg[`${k}_id`] = l.length === 1 ? l[0] : l; else delete tg[`${k}_id`]; set({ ...a, target: Object.keys(tg).length ? tg : undefined }); };
    return html`<div class="act ${kind ? 'set' : ''}">
      <div class="acth"><span>${label}</span>${this._dd(`${id}-k`, kind, kinds, pick, 'tok b')}</div>
      ${kind === 'navigate' ? html`<div class="field mt"><curio-page-pick .hass=${this.hass} .value=${a?.navigation_path ?? ''} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); set({ ...a, navigation_path: e.detail.value || undefined }); }}></curio-page-pick></div>` : nothing}
      ${kind === 'curio' ? this._revealAct(id, a, set) : nothing}
      ${kind === 'url' ? html`<div class="field mt"><input class="txt wide" .value=${a?.url_path ?? ''} placeholder="https://" @change=${(e: Event) => set({ ...a, url_path: (e.target as HTMLInputElement).value || undefined })} /></div>` : nothing}
      ${kind === 'more-info' ? html`<div class="field mt"><label>${t('act_entity')}${(only || lone) && !ownEntity ? nothing : html`<small>${t('act_entity_d')}</small>`}</label><curio-entity-pick .hass=${this.hass} .value=${a?.entity ?? ''} .placeholder=${ownEntity ?? (only || lone ? '' : t('act_own'))} clearable @value-changed=${(e: CustomEvent) => { e.stopPropagation(); set({ ...a, entity: e.detail.value || undefined }); }}></curio-entity-pick></div>` : nothing}
      ${kind === 'toggle' && (lone || a?.entity) ? html`<div class="field mt"><label>${t('act_entity')}</label><curio-entity-pick .hass=${this.hass} .value=${typeof a?.entity === 'string' ? a.entity : ''} .domains=${ON_OFF} clearable @value-changed=${(e: CustomEvent) => { e.stopPropagation(); set({ ...a, entity: e.detail.value || undefined }); }}></curio-entity-pick></div>` : nothing}
      ${kind === 'perform-action' ? html`
        <div class="field mt"><curio-service-pick .hass=${this.hass} .value=${svc} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); const nv: string = e.detail.value ?? ''; const [nd, ns] = nv.split('.'); const nt = (this.hass as any)?.services?.[nd]?.[ns]?.target; set({ action: 'perform-action', perform_action: nv, ...(a?.target && nt ? { target: a.target } : {}), ...(a?.confirmation ? { confirmation: a.confirmation } : {}) }); }}></curio-service-pick></div>
        ${svc && (def?.target || tgs.length) && !(tgs.length === 1 && tgt === 'current') ? html`<div class="field mt"><label>${t('cur_target')}</label>${thingChips({ hass: this.hass, t }, tgs, ['entity', 'device', 'area', 'floor', 'label'], (k, x) => setT(k, [...tOf(k), x]), (k, x) => setT(k, tOf(k).filter((y) => y !== x)), tdom.length ? tdom : undefined)}</div>` : nothing}
        ${fields.filter(([k]) => allF || !deep.has(k)).map(field)}
        ${deep.size ? html`<div class="adds mt"><button @click=${() => { if (allF) this._typedF.delete(`${id}-all`); else this._typedF.add(`${id}-all`); this.requestUpdate(); }}>${allF ? t('act_less') : t('act_more_f').replace('{n}', String(deep.size))}</button></div>` : nothing}
        ${extra.length ? html`<div class="field mt"><label>${t('act_extra')}</label><textarea class="txt json" .value=${JSON.stringify(Object.fromEntries(extra.map((k) => [k, data[k]])), null, 2)} @change=${(e: Event) => { try { const o = JSON.parse((e.target as HTMLTextAreaElement).value); const nd = { ...Object.fromEntries(Object.entries(data).filter(([k]) => !extra.includes(k))), ...o }; set({ ...a, data: Object.keys(nd).length ? nd : undefined }); } catch { /* left as typed */ } }}></textarea></div>` : nothing}
        ${only || (lone && !JSON.stringify([a?.target, a?.data]).includes('"current"')) ? nothing : this._currentPicker(a, set, ownEntity)}` : nothing}
    </div>`;
  }

  /* ---------------- show and hide a card ---------------- */
  private _rvAt = 0;
  /** the dashboard's named cards. The one on the screen is asked again now and then, since a card may just have got its name */
  private _named() {
    const fresh = Date.now() - this._rvAt > 10000; if (fresh) this._rvAt = Date.now();
    loadViews(this.hass, () => this.requestUpdate(), fresh); return namedOf(this.hass);
  }
  /** the button's side: which card, and what the press does */
  private _revealAct(id: string, a: any, set: (a: any) => void) {
    const t = this.t; const l = this._named(); const cur: RevealAct = a.curio; const key = (n: string, p?: string) => `${p ?? ''}|${sameName(n)}`;
    // the same name can be inside several cards. A press is for the one that can be seen, so it is one choice
    const alike = (x: (typeof l)[number]) => l.filter((y) => y.view === x.view && sameName(y.card.name) === sameName(x.card.name));
    const opts = l.filter((x) => alike(x)[0] === x).map((x): [string, string, string] => {
      const all = alike(x); const n = all.reduce((s, y) => s + y.card.n, 0); const name = all.length > 1 ? x.card.name : fullName(x.card);
      return [key(x.card.name, x.here ? undefined : x.view.path), x.here ? `${name}${n > 1 ? ` (${fill(t('rv_n'), n)})` : ''}` : `${name} · ${fill(t('rv_on'), x.view.name)}`, x.here ? 'mdi:card-outline' : 'mdi:view-dashboard-outline'];
    });
    // the card that is being edited may have its name without being saved yet
    const own = this._config?.reveal?.name; if (own && !opts.some(([k]) => k === key(own))) opts.unshift([key(own), own, 'mdi:card-outline']);
    const val = cur.card ? key(cur.card, cur.page) : ''; const known = !cur.card || opts.some(([k]) => k === val);
    const put = (p: Partial<RevealAct>) => { const n: any = { ...cur, ...p }; for (const k of Object.keys(n)) if (n[k] === undefined) delete n[k]; set({ ...a, curio: n }); };
    const choose = (v: string) => {
      const x = l.find((y) => key(y.card.name, y.here ? undefined : y.view.path) === v);
      if (x) put(x.here ? { card: x.card.name, page: undefined } : { card: x.card.name, page: x.view.path, do: undefined }); else if (own && v === key(own)) put({ card: own, page: undefined });
    };
    const list: [string, string, string][] = [...(cur.card ? [] : [['', t('rv_pick'), 'mdi:card-outline'] as [string, string, string]]), ...opts, ...(known ? [] : [[val, cur.card, 'mdi:alert-outline'] as [string, string, string]])];
    return html`<div class="field mt"><label>${t('rv_which')}</label>${opts.length || cur.card ? this._dd(`${id}-rv`, val, list, choose) : html`<p class="hint">${t('rv_none')}</p>`}
        ${known ? nothing : html`<p class="rvh hint warn">${t(cur.page ? 'rv_gone_there' : 'rv_gone')}</p>`}</div>
      ${cur.card && cur.page ? html`<p class="hint">${t('rv_opens')}</p>` : nothing}
      ${cur.card && !cur.page ? html`<div class="field"><label>${t('rv_do')}</label>${this._segv(cur.do ?? 'flip', [['flip', t('rv_flip')], ['show', t('rv_only_show')], ['hide', t('rv_only_hide')]], (v) => put({ do: v === 'flip' ? undefined : (v as 'show' | 'hide') }))}</div>` : nothing}`;
  }
  /** the name the card had when the editor opened, and what it had before it was switched off */
  private _rvSaved?: string;
  private _rvKept?: Reveal;
  /** the card's side: the name, and how it behaves */
  private _revealBlk() {
    const t = this.t; const c = this._config!; const r = c.reveal && typeof c.reveal === 'object' ? c.reveal : undefined; const mine = idOf(r); const inside = sameName(r?.within) && sameName(r?.within) !== sameName(r?.name) ? r!.within!.trim() : '';
    this._rvSaved ??= mine;
    return this._blk('reveal', t('rv_t'), r ? `${fullName(r) || t('rv_noname')} · ${t(r.start === 'hidden' ? 'rv_sum_hid' : 'rv_sum_on')}` : t('rv_always'), ['reveal'], () => {
      const l = this._named().filter((x) => x.here).map((x) => x.card); const me = l.find((x) => idOf(x) === mine);
      const others = me ? me.n - (this._rvSaved === mine ? 1 : 0) : 0;
      const mates = l.filter((x) => x.turns && sameName(x.within) === sameName(inside) && idOf(x) !== mine && !(x.n === 1 && idOf(x) === this._rvSaved)).map((x) => x.name);
      const lang = this.hass?.locale?.language ?? this.hass?.language ?? 'en';
      const put = (p: Partial<Reveal>) => { const n: any = { ...r, ...p }; for (const k of Object.keys(n)) if (n[k] === undefined) delete n[k]; this._set({ reveal: n }); };
      const free = (): string => {
        const base = String(c.title || t(isSeparator(c) ? 'rv_sep' : isWelcome(c) ? 'r_welcome' : isFrame(c) ? 'fr_name' : isMessages(c) ? 'r_messages' : 'rv_card')).trim(); let n = base;
        for (let i = 2; l.some((x) => sameName(x.name) === sameName(n)); i++) n = `${base} ${i}`;
        return n;
      };
      const rename = (e: Event) => { const f = e.target as HTMLInputElement; const v = f.value.trim(); if (v) put({ name: v, ...(sameName(v) === sameName(inside) ? { within: undefined } : {}) }); else f.value = r?.name ?? ''; };
      // the names on the page, each with the cards that would have it: this one counts where it is now, not where it was saved
      const used = l.map((x) => { const on = idOf(x) === mine; return { x, on, n: x.n - (idOf(x) === this._rvSaved ? 1 : 0) + (on ? 1 : 0) }; }).filter((u) => !u.on || u.n > 1);
      const all = used.length <= RV_NAMES || this._typedF.has('rv-all'); const shown = all ? used : used.filter((u, i) => i < RV_NAMES || u.on);
      // the field keeps the focus, or a half-written name would be saved and move the buttons away under the press
      const stay = (e: Event) => e.preventDefault();
      const useName = (e: Event, u: (typeof used)[number]) => { (e.currentTarget as HTMLElement).closest('.field')!.querySelector('input')!.value = u.x.name; if (!u.on) put(joinNamed(u.x)); };
      // the card it is inside. Its own name can be chosen while others have it: they are the card, and this one gets a name of its own
      const outers = outersFor(l, r?.name).map((n): [string, string] => [sameName(n), n]); const own = !inside && others > 0 ? sameName(r?.name) : '';
      const ins: [string, string][] = [['', t('rv_in_no')], ...(own ? [[own, fill(t('rv_in_own'), r!.name!)] as [string, string]] : []), ...outers, ...(inside && !outers.some(([k]) => k === sameName(inside)) ? [[sameName(inside), inside] as [string, string]] : [])];
      const goIn = (v: string) => put(own && v === own ? { name: free(), within: r!.name, turns: undefined } : { within: outers.find(([k]) => k === v)?.[1] });
      return html`${flick(t('rv_can'), t('rv_can_d'), !!r, () => { if (r) { this._rvKept = r; this._set({ reveal: undefined }); } else this._set({ reveal: this._rvKept ?? { name: free() } }); })}
        ${r ? html`<div class="field mt"><label>${t('rv_name')}<small>${t('rv_name_d')}</small></label><input class="txt wide" .value=${r.name ?? ''} aria-label=${t('rv_name')} @change=${rename} />
            ${used.length ? html`<div class="rvn" role="group" aria-label=${t('rv_used')}><small>${t('rv_used')}</small>
              <div class="cur-o" @mousedown=${stay}>${shown.map((u) => html`<button class=${u.on ? 'on' : ''} aria-pressed=${u.on} title=${fullName(u.x)} @click=${(e: Event) => useName(e, u)}>${u.on ? I.check : nothing}<span>${fullName(u.x)}</span>${u.n > 1 ? html`<small>· ${fill(t('rv_n'), u.n)}</small>` : nothing}</button>`)}
                ${all ? nothing : html`<button class="link" @click=${() => { this._typedF.add('rv-all'); this.requestUpdate(); }}>${fill(t('rv_all'), used.length)}</button>`}</div></div>` : nothing}
            ${!sameName(r.name) ? html`<p class="rvh hint warn">${t('rv_needs')}</p>` : others > 0 ? html`<p class="rvh hint">${fill(t('rv_same'), others + 1)}</p>` : nothing}</div>
          ${ins.length > 1 ? html`<div class="field"><label>${t('rv_in')}<small>${t('rv_in_d')}</small></label>${this._dd('rv-in', sameName(inside), ins, goIn)}
            ${!inside ? nothing : l.some((x) => sameName(x.name) === sameName(inside)) ? html`<p class="rvh hint">${t('rv_in_say').replace(/\{n\}/g, inside)}</p>` : html`<p class="rvh hint warn">${fill(t('rv_in_gone'), inside)}</p>`}</div>` : nothing}
          <div class="field"><label>${t('rv_start')}</label>${this._segv(r.start === 'hidden' ? 'hidden' : 'shown', [['shown', t('rv_shown')], ['hidden', t('rv_hidden')]], (v) => put({ start: v === 'hidden' ? 'hidden' : undefined }))}
            ${r.start === 'hidden' && mine && !me?.by && !leadsTo(this.hass, r).leads.length ? html`<p class="rvh hint">${t('rv_nobtn')}</p>` : nothing}</div>
          ${flick(t('rv_turns'), !r.turns ? t('rv_turns_d') : mates.length ? t('rv_mates').replace('{n}', new Intl.ListFormat(lang, { type: 'conjunction' }).format(mates)) : inside ? fill(t('rv_mates_in'), inside) : t('rv_nomates'), !!r.turns, (v) => put({ turns: v || undefined }))}
          ${flick(t('rv_keep'), t('rv_keep_d'), !!r.remember, (v) => put({ remember: v || undefined }))}` : nothing}`;
    });
  }

  /* ---------------- your own buttons ---------------- */

  /* Buttons on the title's line: Turn all off, which the card works out itself, and your own buttons, edited like the other buttons */
  private _titleBtns() {
    const t = this.t;
    const list: TitleButton[] = this._config?.title_buttons ?? [];
    const set = (l: TitleButton[]) => this._set({ title_buttons: l.length ? l : undefined });
    const upd = (i: number, p: Partial<TitleButton>) => set(list.map((b, k) => { if (k !== i) return b; const n: any = { ...b, ...p }; for (const x of Object.keys(n)) if (n[x] === undefined || n[x] === '') delete n[x]; return n; }));
    const beside = (i: number, d: number) => { const l = this._titleLane(list[i]).lane; let j = i + d; while (list[j] && this._titleLane(list[j]).lane !== l) j += d; return list[j] ? j : -1; };
    const move = (i: number, d: number) => { const r = [...list]; const j = beside(i, d); if (j < 0) return; this._tbLane.lane = undefined; [r[i], r[j]] = [r[j], r[i]]; set(r); };
    return html`<div class="sub-h">${t('tb_head')}</div><p class="hint">${t('tb_head_d')}</p>
      <div class="blist">${list.map((b, i) => {
        const id = `tb-${i}`;
        const open = this._openBtn === id;
        const off = b.type === 'all_off';
        const label = b.name || (off ? t('tb_all_off') : t('ed_button_n').replace('{n}', String(i + 1)));
        const what = off ? t('tb_all_off_d') : b.tap_action && b.tap_action.action !== 'none' ? this._actionText(b.tap_action) : t('eb_nothing');
        const col = b.color === 'accent' ? 'var(--acc)' : b.color ? `var(--${b.color}-color, ${b.color})` : 'var(--t2)';
        const when = b.when ?? (off ? 'on' : 'always');
        const confirm = b.confirm ?? off;
        const press = () => { this._openBtn = open ? null : id; };
        return html`<div class="bcard ${open ? 'open' : ''} ${this._isCut(b) ? 'iscut' : ''}">
          <div class="bhead" role="button" tabindex="0" aria-expanded=${open} @click=${press} @keydown=${keyPress(press)}>
            <span class="bprev" style="--c:${col}"><ha-icon .icon=${b.icon || (off ? 'mdi:power' : 'mdi:gesture-tap-button')}></ha-icon></span>
            <div class="einfo"><b>${label}</b><small>${this._isCut(b) ? html`${t('clip_cut_is')} · ` : nothing}${what}${when === 'on' ? html` · ${t('tb_when_on_s')}` : nothing}${confirm ? html` · ${t('tb_confirm_s')}` : nothing}</small></div>${this._mark(b)}
            <div class="tools" @click=${(e: Event) => e.stopPropagation()}>
              <button title=${t('ed_up')} ?disabled=${beside(i, -1) < 0} @click=${() => move(i, -1)}>${I.up}</button>
              <button title=${t('ed_down')} ?disabled=${beside(i, 1) < 0} @click=${() => move(i, 1)}>${I.down}</button>
              ${this._pasteUnder('title', list, i, set, () => this._bump('tb', i), () => { this._tbLane.lane = undefined; })}${this._clipBtn('button', `tb-c${i}`, () => b, () => label, { spot: 'title' })}${this._cutBtn(b, () => label, { spot: 'title' })}
              <button title=${t('ed_remove')} @click=${() => set(list.filter((_, k) => k !== i))}>${I.x}</button>
            </div>
          </div>
          ${open ? html`<div class="bbody">
            ${this._who(b, (w) => upd(i, w))}
            <div class="two"><div class="field"><label>${t('eb_name')}</label><input class="txt wide" .value=${b.name ?? ''} placeholder=${off ? t('tb_all_off') : t('eb_name')} @change=${(ev: Event) => upd(i, { name: (ev.target as HTMLInputElement).value || undefined })} /></div>
              <div class="field"><label>${t('ed_icon_own')}</label><curio-icon-pick align-right .hass=${this.hass} .value=${b.icon ?? ''} .fallback=${off ? 'mdi:power' : ''} @value-changed=${(ev: CustomEvent) => { ev.stopPropagation(); upd(i, { icon: ev.detail.value || undefined }); }}></curio-icon-pick></div></div>
            <div class="field"><label>${t('bl_show')}</label>${this._segv(b.show ?? 'auto', [['auto', t('bl_show_auto')], ['both', t('bl_show_both')], ['icon', t('bl_show_icon')], ['text', t('bl_show_text')]], (v) => upd(i, { show: v === 'auto' ? undefined : v as any }))}</div>
            <div class="field"><label>${t('ed_color_own')}</label>${this._swatches(b.color, (c) => upd(i, { color: c }))}</div>
            ${flick(t('tb_when_on'), t('tb_when_on_d'), when === 'on', (v) => { const nw = v ? 'on' : 'always'; upd(i, { when: nw === (off ? 'on' : 'always') ? undefined : nw }); })}
            ${flick(t('tb_confirm'), t('tb_confirm_d'), confirm, (v) => upd(i, { confirm: v === off ? undefined : v }))}
            ${off ? nothing : this._actions(id, b, (v) => upd(i, v), ['tap_action', 'hold_action', 'double_tap_action'], b.entity, !b.entity)}
          </div>` : nothing}
        </div>`;
      })}
      ${this._btnBar('title', list, set)}
      <div class="adds">
        ${list.some((b) => b.type === 'all_off') ? nothing : html`<button @click=${() => { set([...list, { type: 'all_off' }]); this._openBtn = `tb-${list.length}`; }}>+ ${t('tb_all_off')}</button>`}
        <button @click=${() => { set([...list, { icon: 'mdi:star', tap_action: { action: 'none' } }]); this._openBtn = `tb-${list.length}`; }}>${t('eb_add')}</button>
      </div></div>${this._titleBoard(list, set)}
      ${list.length && this._titleLane(list[0]).pill ? html`<div class="field"><label>${t('sp_bplace')}</label>${this._segv(list.some((b) => this._titleLane(b).lane !== this._titleLane(b).base) ? '-' : this._config?.title_buttons_pos ?? 'after', [['before', t('tb_before')], ['after', t('tb_after')]], (v) => this._set({ title_buttons_pos: v === 'after' ? undefined : (v as any), title_buttons: list.map(({ place: _p, ...b }) => b) }))}</div>` : nothing}`;
  }

  /** the summary's own words. Without the first text there is none for one either */
  private _sumText(k: 'summary_text' | 'summary_text_one', label: string, ph: string) {
    return html`<div class="field"><label>${this.t(label)}</label><input class="txt wide" .value=${this._config?.[k] ?? ''} placeholder=${ph} aria-label=${this.t(label)}
      @change=${(e: Event) => { const v = (e.target as HTMLInputElement).value.trim() || undefined; this._set({ [k]: v, ...(k === 'summary_text' && !v ? { summary_text_one: undefined } : {}) }); }} /><p class="rvh hint">${this.t(label + '_d')}</p></div>`;
  }

  /** where the buttons on the title's line stand: by the title, or on one of the sides of the summary */
  private _titleLane(b: TitleButton) {
    const pill = this._config?.show_summary !== false && !!this._eff().c.title;
    const base = this._config?.title_buttons_pos === 'before' ? 'before' : 'after';
    const v = b.place === 'left' || b.place === 'before' || b.place === 'after' ? b.place : base;
    return { pill, base, lane: !pill && v === 'before' ? 'after' : v };
  }
  private _titleBoard(list: TitleButton[], set: (l: TitleButton[]) => void) {
    if (!list.length) return nothing;
    const t = this.t; const { pill, base } = this._titleLane(list[0]); const right = this._config?.title_align === 'right';
    const names: [string, string][] = [['left', t(this._eff().c.title ? 'tb_by' : right ? 'bl_right' : 'bl_left')], ...(pill ? [['before', t('lb_before')] as [string, string]] : []), ['after', pill ? t('lb_after') : t(right ? 'bl_left' : 'bl_right')]];
    const us = this._users();
    const items = list.map((b, i) => ({ ...boardItem({ hass: this.hass, t }, { ...b, type: undefined, place: undefined, show: undefined, name: b.name || (b.type === 'all_off' ? t('tb_all_off') : ''), icon: b.icon || (b.type === 'all_off' ? 'mdi:power' : undefined) }, i, this._titleLane(b).lane, us) }));
    // a title to the right has its line the other way round
    return laneBoard({ t, s: this._tbLane, up: () => this.requestUpdate() }, t('lb_title'), t('lb_d'), right ? names.reverse() : names, items, (o) => { this._openBtn = null; set(placed(list, o, () => (pill ? base : 'after'))); }, pill ? { after: right ? 0 : 1, body: html`<span class="blsum" title=${t('lb_sumt')}>${t('lb_sum')}</span>` } : undefined,
      (k) => this._who(list[k], (w) => set(list.map((b, i) => { if (i !== k) return b; const n: any = { ...b, ...w }; for (const x of ['for', 'not_for']) if (n[x] === undefined) delete n[x]; return n; }))));
  }
  private _tbLane: { lane?: number } = {};

  private _buttonsEditor(key: string, list: CustomButton[], set: (b: CustomButton[]) => void, ownEntity?: string) {
    const t = this.t;
    const upd = (i: number, p: Partial<CustomButton>) => set(list.map((b, k) => { if (k !== i) return b; const n: any = { ...b, ...p }; for (const x of Object.keys(n)) if (n[x] === undefined || (n[x] === '' && x !== 'entity')) delete n[x]; return n; }));
    const move = (i: number, d: number) => { const r = [...list]; const j = i + d; if (j < 0 || j >= r.length) return; [r[i], r[j]] = [r[j], r[i]]; set(r); };
    const from: ClipFrom = { spot: ownEntity ? 'row' : 'card', owner: ownEntity && !/[*,]/.test(ownEntity) ? ownEntity : undefined };
    return html`<div class="blist">
      ${list.map((b, i) => {
        const id = `${key}-${i}`;
        const open = this._openBtn === id;
        const so = b.entity ? this.hass?.states[b.entity] : undefined;
        const label = b.name || (so?.attributes.friendly_name as string) || t('ed_button_n').replace('{n}', String(i + 1));
        const what = b.entity ? fill(t('eb_shows'), (so?.attributes.friendly_name as string) || b.entity) : b.tap_action ? this._actionText(b.tap_action) : t('eb_nothing');
        const mode = b.entity !== undefined ? 'entity' : 'action';
        const col = b.color === 'accent' ? 'var(--acc)' : b.color ? `var(--${b.color}-color, ${b.color})` : 'var(--t2)';
        const press = () => { this._openBtn = open ? null : id; };
        return html`<div class="bcard ${open ? 'open' : ''} ${this._isCut(b) ? 'iscut' : ''}">
          <div class="bhead" role="button" tabindex="0" aria-expanded=${open} @click=${press} @keydown=${keyPress(press)}>
            <span class="bprev" style="--c:${col}">${b.icon ? html`<ha-icon .icon=${b.icon}></ha-icon>` : so ? html`<ha-state-icon .hass=${this.hass} .stateObj=${so}></ha-state-icon>` : html`<ha-icon icon="mdi:gesture-tap-button"></ha-icon>`}</span>
            <div class="einfo"><b>${label}</b><small>${this._isCut(b) ? html`${t('clip_cut_is')} · ` : nothing}${what}${b.show_if?.length ? html` · ${t('eb_conditional')}` : nothing}</small></div>${this._mark(b)}
            <div class="tools" @click=${(e: Event) => e.stopPropagation()}>
              <button title=${t('ed_up')} ?disabled=${i === 0} @click=${() => move(i, -1)}>${I.up}</button>
              <button title=${t('ed_down')} ?disabled=${i === list.length - 1} @click=${() => move(i, 1)}>${I.down}</button>
              <button title=${t('ed_duplicate')} @click=${() => set([...list.slice(0, i + 1), JSON.parse(JSON.stringify(b)), ...list.slice(i + 1)])}>${I.copy}</button>
              ${this._pasteUnder(from.spot!, list, i, set, () => this._bump(key, i))}${this._clipBtn('button', `${key}-b${i}`, () => b, () => label, from)}${this._cutBtn(b, () => label, from)}
              <button title=${t('ed_remove')} @click=${() => set(list.filter((_, k) => k !== i))}>${I.x}</button>
            </div>
          </div>
          ${open ? html`<div class="bbody">
            ${this._who(b, (w) => upd(i, w))}
            <div class="field"><label>${t('eb_what')}</label>${this._segv(mode, [['action', t('eb_action')], ['entity', t('eb_entity')]], (v) => upd(i, v === 'entity' ? { entity: '', tap_action: undefined } : { entity: undefined }))}</div>
            ${mode === 'entity' ? html`<p class="hint">${t('eb_entity_d')}</p>` : nothing}
            ${mode === 'entity' ? html`<div class="field"><label>${t('eb_entity_pick')}</label><curio-entity-pick .hass=${this.hass} .value=${b.entity ?? ''} .domains=${['select', 'input_select']} @value-changed=${(ev: CustomEvent) => { ev.stopPropagation(); upd(i, { entity: ev.detail.value ?? '' }); }}></curio-entity-pick></div>` : nothing}
            <div class="two"><div class="field"><label>${t('eb_name')}</label><input class="txt wide" .value=${b.name ?? ''} placeholder=${t('eb_name')} @change=${(ev: Event) => upd(i, { name: (ev.target as HTMLInputElement).value || undefined })} /></div>
              <div class="field"><label>${t('ed_icon_own')}</label><curio-icon-pick align-right .hass=${this.hass} .value=${b.icon ?? ''} @value-changed=${(ev: CustomEvent) => { ev.stopPropagation(); upd(i, { icon: ev.detail.value || undefined }); }}></curio-icon-pick></div></div>
            <div class="field"><label>${t('ed_color_own')}</label>${this._swatches(b.color, (c) => upd(i, { color: c }))}</div>
            ${this._actions(id, b, (v) => upd(i, v), mode === 'entity' ? ['hold_action', 'double_tap_action'] : ['tap_action', 'hold_action', 'double_tap_action'], ownEntity)}

            <div class="sub-h">${t('eb_show_if')}</div>
            ${this._rulesEditor(`bs-${id}`, b.show_if ?? [], (r) => upd(i, { show_if: r.length ? r : undefined }), t('ed_where'), t('eb_add_show_if'), { field: 'state', operator: 'is', value: '' })}
          </div>` : nothing}
        </div>`;
      })}
      ${this._btnBar(ownEntity ? 'row' : 'card', list, set)}
      <div class="adds"><button @click=${() => { set([...list, { icon: 'mdi:star', tap_action: { action: 'toggle' } }]); this._openBtn = `${key}-${list.length}`; }}>${t('eb_add')}</button></div>
    </div>`;
  }

  /** Where the item's own entity goes: pick the fields of the action that should get it ("current"),
      so one button works on every item of the card. */
  private _currentPicker(a: any, set: (a: any) => void, ownEntity?: string) {
    const t = this.t;
    if (!a || (a.action !== 'perform-action' && a.action !== 'call-service')) return nothing;
    const svc: string | undefined = a.perform_action ?? a.service;
    if (!svc) return nothing;
    const [d, s] = svc.split('.');
    const def = (this.hass as any)?.services?.[d]?.[s];
    const fields: Record<string, any> = def?.fields ?? {};
    const data: Record<string, any> = a.data ?? {};
    const isEnt = (k: string) => { const sel = fields[k]?.selector; return !!sel && ('entity' in sel || 'target' in sel); };
    const keys = [...new Set([...Object.keys(fields).filter(isEnt), ...Object.keys(data).filter((k) => data[k] === 'current' || (Array.isArray(data[k]) && data[k].includes('current')))])];
    const targetOn = a.target?.entity_id === 'current' || (Array.isArray(a.target?.entity_id) && a.target.entity_id.includes('current'));
    const opts: { id: string; label: string; on: boolean; toggle: () => void }[] = [];
    if (def?.target || targetOn) opts.push({ id: '@target', label: t('cur_target'), on: targetOn,
      toggle: () => {
        const tg = { ...(a.target ?? {}) };
        if (targetOn) { if (Array.isArray(tg.entity_id)) { tg.entity_id = tg.entity_id.filter((x: string) => x !== 'current'); if (!tg.entity_id.length) delete tg.entity_id; } else delete tg.entity_id; }
        else tg.entity_id = 'current';
        set({ ...a, target: tg });
      } });
    for (const k of keys) {
      const on = data[k] === 'current' || (Array.isArray(data[k]) && data[k].includes('current'));
      opts.push({ id: k, label: fieldText(this.hass, d, s, k, fields[k]).name, on, toggle: () => {
        const nd = { ...data };
        if (on && Array.isArray(nd[k])) { nd[k] = nd[k].filter((x: string) => x !== 'current'); if (!nd[k].length) delete nd[k]; }
        else if (on) delete nd[k]; else nd[k] = 'current';
        set({ ...a, data: nd });
      } });
    }
    const any = opts.some((o) => o.on);
    return html`<div class="cur ${any ? 'on' : ''}">
      <div class="cur-h">${I.target}<div><b>${t('cur_title')}</b><small>${ownEntity ? fill(t('cur_hint_one'), ownEntity) : t('cur_hint')}</small></div></div>
      ${opts.length ? html`<div class="cur-o">${opts.map((o) => html`<button class=${o.on ? 'on' : ''} @click=${o.toggle}>${o.on ? I.check : I.plus}${o.label}</button>`)}</div>`
        : html`<p class="hint">${t('cur_none')}</p>`}
      ${any ? html`<p class="hint">${t('cur_notfound')}</p>` : nothing}
    </div>`;
  }

  private _actionText(a: any) {
    const t = this.t;
    if (!a?.action) return t('eb_nothing');
    if (a.action === 'perform-action' || a.action === 'call-service') {
      const svc = String(a.perform_action ?? a.service ?? ''); const [d, s] = svc.split('.');
      if (!s) return svc || t('a2_perform');
      if (!hassWordsReady()) loadHassWords(this.hass, () => this.requestUpdate());
      return (this.hass as any)?.services?.[d]?.[s] ? svcText(this.hass, d, s).name : svc;
    }
    if (a.action === 'navigate') { loadViews(this.hass, () => this.requestUpdate()); return `${t('a2_navigate')} ${pageName(this.hass, a.navigation_path).name || (a.navigation_path ?? '')}`; }
    if (a.action === 'fire-dom-event' && a.curio) return a.curio.card ? sayReveal(t, a.curio) : t('rv_pick');
    if (a.action === 'url') return a.url_path ?? 'URL';
    return t('a2_' + a.action.replace('-', '_'), a.action);
  }

  private _picker(onPick: (id: string) => void) {
    const t = this.t;
    return html`<curio-entity-pick class="picker" .hass=${this.hass} .value=${''} .placeholder=${'+ ' + t('ed_add_entity')} .exclude=${this._rows().map((r) => (r as EntityRow).entity).filter(Boolean)}
      @value-changed=${(e: CustomEvent) => { e.stopPropagation(); const v = e.detail?.value; if (v) { onPick(v); (e.target as any).value = ''; } }}></curio-entity-pick>`;
  }

  /* rule builder */

  private _rules(l: RuleList): Rule[] {
    return (this._config?.filter?.[l] ?? []) as Rule[];
  }

  private _setRules(l: RuleList, rules: Rule[]) {
    this._set({ filter: { ...(this._config?.filter ?? {}), [l]: rules } });
  }

  /** a suggested value of a field: its name, picture and where it belongs. Without a name of its own it is its value */
  private _about(field: string, v: string): Sugg {
    const h = this.hass; const t = this.t;
    if (field === 'domain') return { name: domainName(h, t, v), icon: domIcon(v) };
    if (field === 'entity_id') { const so = h?.states[v]; return { name: String(so?.attributes.friendly_name ?? v), so, tag: so ? areaName(h!, v) : '' }; }
    if (field === 'area') { const a = Object.values(h?.areas ?? {}).find((x) => x.name === v); return { name: v, icon: a?.icon || THING_ICON.area, tag: a?.floor_id ? h?.floors?.[a.floor_id]?.name : '' }; }
    if (field === 'floor') return { name: v, icon: (Object.values(h?.floors ?? {}).find((x) => x.name === v) as any)?.icon || THING_ICON.floor };
    if (field === 'label') { const l = Object.values(labelsOf(h)).find((x) => x.label_id === v || x.name === v) as any; return { name: l?.name ?? v, sub: l?.description || undefined, icon: l?.icon || THING_ICON.label }; }
    if (field === 'device') { const d = Object.values(h?.devices ?? {}).find((x) => (x.name_by_user || x.name) === v); return { name: v, icon: THING_ICON.device, tag: d?.area_id ? h?.areas?.[d.area_id]?.name : '' }; }
    return { name: v };
  }
  /** an attribute: Home Assistant's name for it, its key, and what it is right now */
  private _attrAbout(v: string, own: HassEntity[]): Sugg {
    const so = own.find((x) => v in x.attributes); const at = so?.attributes[v]; const f = (this.hass as any)?.formatEntityAttributeName;
    let name = v; if (so && !this._rawVals && typeof f === 'function') try { name = String(f(so, v) || v); } catch { /* the key says it */ }
    const now = at === undefined || at === null || secretAttr(v) ? '' : typeof at === 'object' ? (Array.isArray(at) ? at.join(', ') : '{…}') : String(at);
    return { name, sub: name === v ? undefined : v, tag: now.slice(0, 40) };
  }

  /* One condition as a sentence: [who] [field] [comparison] [values]. Each piece is its own menu or field, so every
     field, comparison and value can be picked or typed. Only the piece that is edited changes;
     anything the sentence can't show is shown as written and kept. */
  private _cond(key: string, set: (r: Rule[]) => void, ri: number, ci: number, c: Condition, rules: Rule[], ownId?: string) {
    const t = this.t;
    const put = (next: Condition) => set(rules.map((r, i) => (i === ri ? { ...r, conditions: r.conditions.map((x, j) => (j === ci ? next : x)) } : r)));
    const upd = (p: Partial<Condition>) => put({ ...c, ...p });
    const del = () => set(rules.map((r, i) => (i === ri ? { ...r, conditions: r.conditions.filter((_, j) => j !== ci) } : r)).filter((r) => r.conditions.length));
    const listId = `${key}-${ri}-${ci}`;
    const odd = oddOf(c);
    const raw = this._rawVals;
    const rule = rules[ri]?.conditions ?? [];
    const other = c.entity !== undefined;
    // the field: every field, and the one written in YAML if the card doesn't know it
    const fields: [string, string, string?][] = FIELDS.map((x) => [x.id, t('fd_' + x.id), FIELD_ICON[x.id] ?? 'mdi:help-circle-outline']);
    if (odd.field) fields.unshift([c.field ?? '', `${c.field || '?'} ⚠`]);
    const ops: [string, string][] = (FIELD_BY_ID[c.field] ? opsFor(c.field) : OPERATORS.map((o) => o.id)).map((o) => [o, t('o_' + o)]);
    if (!ops.some(([o]) => o === c.operator)) ops.unshift([c.operator ?? '', `${c.operator || '?'} ⚠`]);
    // the words for a value: Home Assistant's own, for showing only
    const scope = scopeOf(c, rule, this.hass, ownId);
    if ((c.field === 'device_class' || c.field === 'attribute') && !hassWordsReady()) loadHassWords(this.hass, () => this.requestUpdate());
    const word = (v: string) => (raw ? v : c.field === 'state' ? stateWord(this.hass, v, scope.domain || scope.ids.length ? scope : { domain: homeOf(this.hass, v) }) : c.field === 'domain' ? domainName(this.hass, t, v)
      : c.field === 'device_class' ? dcWord(this.hass, v, scope.domain) : c.field === 'attribute' ? attrWord(this.hass, c.attribute, v, scope.ids) : regWord(this.hass, c.field, v));
    if (c.field === 'label') loadLabels(this.hass, () => this.requestUpdate());
    const own = scope.ids.map((x) => this.hass?.states[x]).filter(Boolean) as HassEntity[];
    // what the rest of the rule leaves to choose from
    let got: ReturnType<typeof suggest> | undefined;
    const offer = () => (got ??= suggest(c, rule, this.hass, ownId));
    let said: Set<string> | undefined;
    const now = () => { const p = offer().pool; return (said ??= new Set(c.field === 'state' && p?.narrow ? p.ents.map((x) => x.state) : c.field === 'attribute' && c.attribute && p?.picked ? p.ents.map((x) => String(x.attributes[c.attribute!])) : [])); };
    const about = (v: string): Sugg => {
      const x = this._about(c.field, v);
      if (c.field === 'state') {
        // a state is shown the way the type that has it would show it
        const p = offer().pool; const d = homeOf(this.hass, v, p?.narrow ? p.domains : undefined); const so = this.hass && (p?.narrow || d) ? asState(this.hass, v, p?.narrow ? p : undefined, d) : undefined;
        const w = word(v);
        return { name: w, sub: w.toLowerCase() === v.toLowerCase() ? undefined : v, so, icon: so ? undefined : 'mdi:circle-slice-8', tag: now().has(v) ? t('fx_now') : !p?.narrow && d ? domainName(this.hass, t, d) : undefined };
      }
      const w = raw ? v : x.name !== v ? x.name : word(v);
      return { ...x, name: w, sub: x.sub ?? (w.toLowerCase() === v.toLowerCase() ? undefined : v), tag: now().has(v) ? t('fx_now') : x.tag };
    };
    const label = (v: string) => word(v);
    // a label typed by its name is stored by its id when only that is known to the card
    const known = (v: string) => (c.field === 'label' && !this.hass?.labels ? Object.values(labelsOf(this.hass)).find((l) => fold(l.name) === fold(v))?.label_id ?? v : v);
    const n = targetCount(c, this.hass);
    const vid = `v-${listId}`;
    // one value: a word to tap; while editing (or empty) a field that takes any text, with suggestions
    const single = () => {
      const v = rawValue(c);
      const typed = odd.type;
      if (this._editVal === vid || !v.trim() || typed) {
        return html`${this._combo(vid, v, offer, (x) => { this._editVal = null; if (x !== v) upd({ value: known(x) }); }, t('ed_value'), 'tok in sv', about)}`;
      }
      return html`<button class="tok sv" title=${t('sn_edit')} @click=${(e: Event) => this._typeIn(e, vid)}>${label(v.trim())}</button>${isWild(v) ? html`<span class="wc" title=${t('sn_wild')}>✱${other ? '' : ` ${wildCount(c, this.hass)}`}</span>` : nothing}`;
    };
    // several values: one chip each, × takes one out, the field adds one
    const list = () => {
      const vs = valueTokens(c);
      const save = (next: string[]) => upd({ value: (Array.isArray(c.value) ? next : next.join(', ')) as Condition['value'] });
      return html`${vs.map((v, k) => html`${k > 0 && k === vs.length - 1 ? html`<span class="lbl">${t('sn_or')}</span>` : nothing}<span class="tok sv chipv ${k < vs.length - 2 ? 'cm' : ''}">${label(v)}${isWild(v) ? html`<span class="wc">✱</span>` : nothing}<button class="cx" aria-label=${t('ed_remove')} @click=${() => save(vs.filter((_, j) => j !== k))}>${I.x}</button></span>`)}`;
    };
    const listAdd = () => {
      const vs = valueTokens(c);
      const save = (next: string[]) => upd({ value: (Array.isArray(c.value) ? next : next.join(', ')) as Condition['value'] });
      return html`${this._combo(vid, '', () => { const o = offer(); const has = new Set(vs.map((x) => x.toLowerCase())); const left = (l: string[]) => l.filter((x) => !has.has(x.toLowerCase())); return { list: left(o.list), rest: left(o.rest) }; }, (x) => { const add = splitList(x).map(known); if (add.length) save([...vs, ...add]); }, vs.length ? t('sn_more') : t('ed_value'), 'tok in sv add', about)}`;
    };
    // how long it must have held: "i mere end 10 min". Offered for state and attribute; shown for any field that has it
    const hasFor = c.for !== undefined && c.for !== null && c.for !== '';
    const fid = `d-${listId}`;
    const forText = (v: unknown) => { const ms = parseFor(v); return ms ? forWords(ms, t) : String(typeof v === 'object' ? JSON.stringify(v) : v); };
    const saveFor = (x: string) => {
      this._editVal = null;
      const v = x.trim();
      if (!v) return upd({ for: undefined });
      const pre = FOR_PRESETS.find((ms) => forWords(ms, t) === v);
      const ms = pre ?? parseFor(v);
      upd({ for: ms ? formatFor(ms) : v });
    };
    const dur = () => {
      if (!hasFor) return nothing;
      const typed = typeof c.for === 'object';
      const editing = this._editVal === fid;
      return html`<span class="lbl">${t('du_for')}</span>${editing
        ? this._combo(fid, forText(c.for), FOR_PRESETS.map((ms) => forWords(ms, t)), saveFor, '10 min', 'tok in sv sm')
        : html`<span class="tok sv chipv"><button class="cv" title=${t('sn_edit')} @click=${(e: Event) => this._typeIn(e, fid)}>${raw && !typed ? String(c.for) : forText(c.for)}</button><button class="cx" title=${t('du_off')} aria-label=${t('du_off')} @click=${() => upd({ for: undefined })}>${I.x}</button></span>`}`;
    };
    const canFor = !hasFor && (c.field === 'state' || c.field === 'attribute');
    const note = odd.field ? fill(t('sn_unknown_field'), c.field || '?') : odd.operator && !OPERATOR_BY_ID[c.operator] ? fill(t('sn_unknown_op'), c.operator || '?') : odd.value ? t('sn_unfinished') : odd.for ? fill(t('du_bad'), String(c.for)) : odd.type || odd.extra || odd.match || odd.entity ? t('sn_kept') : hasFor && !odd.for && !this._forNoted && (this._forNoted = true) ? t('du_note') : '';
    // Who the condition is about. With a name to say (the entity of an entity's own rules, or one other entity), the
    // sentence starts with that name: "Kort er ikke Utilgængelig", "S8 MaxV Ultra er ikke I dock". The field is then a
    // small menu after the name, or the words "typen på" before it. "mindst én af" is only shown when it matters:
    // several entities, a pattern, or a match other than any already written in the YAML.
    const nm = this._namer();
    const tg = targetsOf(c);
    const oneT = other && tg.length === 1 && !isWild(tg[0]) && !odd.entity ? tg[0] : '';
    // none chosen yet: just a place to choose one, and no talk of several
    const none = other && typeof c.entity === 'string' && !c.entity.trim();
    const showMatch = other && ((!oneT && !none) || odd.match || (c.match !== undefined && c.match !== 'any'));
    const eid = `e-${listId}`;
    const self = !other && !!ownId;
    const fieldDd = (named: boolean) => this._dd(`f-${listId}`, c.field ?? '', named ? fields.map(([id, l, ic]) => [id, id === 'state' ? t('fd_state') : l, ic]) : fields, (v) => upd({ field: v, value: '' }), named && c.field === 'state' ? 'tok so sfn' : 'tok b sf', named && c.field === 'state' ? '' : undefined);
    const pickEntity = (x: string) => {
      this._editVal = null;
      const next = aimAt(c, x, this.hass, ownId);
      if (next !== c) put(next);
    };
    const entityTok = () => {
      const [v, id] = other ? [String(c.entity), oneT] : [ownId!, ownId!];
      if (this._editVal === eid || !id || raw || !this.hass?.states[id]) return this._combo(eid, v, Object.keys(this.hass?.states ?? {}).sort(), pickEntity, none ? t('sn_pick') : 'light.*', 'tok in wide se');
      return html`<button class="tok se${other ? '' : ' self'}" title=${`${t('sn_edit')} · ${id}`} @click=${(e: Event) => this._typeIn(e, eid, true)}>${nm(id)}</button>`;
    };
    // the attribute by Home Assistant's name for it ("hvac_action" → "Aktuel handling"); the key itself under Rå værdier or while typing
    const aid = `a-${listId}`;
    const attrName = () => {
      const a = c.attribute ?? '';
      const f = (this.hass as any)?.formatEntityAttributeName;
      if (!a || typeof f !== 'function') return a;
      const so = [...scope.ids, ...(ownId ? [ownId] : [])].map((x) => this.hass!.states[x]).find((x) => x && a in x.attributes) ?? Object.values(this.hass!.states).find((x) => x && a in x.attributes);
      try { return so ? String(f(so, a) || a) : a; } catch { return a; }
    };
    const attrTok = c.field !== 'attribute' ? nothing
      : this._editVal === aid || raw || !c.attribute || attrName() === c.attribute
        ? this._combo(aid, c.attribute ?? '', () => suggest({ ...c, attribute: undefined }, rule.filter((x) => x !== c), this.hass, ownId, 'attributes'), (v) => { this._editVal = null; upd({ attribute: v }); }, t('ed_attr'), 'tok in sm sf', (v) => this._attrAbout(v, own))
        : html`<button class="tok sv sf" title=${`${t('sn_edit')} · ${c.attribute}`} @click=${(e: Event) => this._typeIn(e, aid)}>${attrName()}</button>`;
    const named = self || (other && !!oneT && !showMatch);
    const subject = self
      ? (c.field === 'state' ? html`<span class="keep">${entityTok()}${fieldDd(true)}</span>` : html`${fieldDd(false)}${attrTok}<span class="lbl">${t('sn_of')}</span>${entityTok()}`)
      : other
        ? html`${c.field === 'state' && named ? nothing : html`${fieldDd(false)}${attrTok}<span class="lbl">${t('sn_of')}</span>`}
          ${showMatch ? this._dd(`m-${listId}`, odd.match ? String(c.match) : c.match ?? 'any', [...(odd.match ? [[String(c.match), `${c.match} ⚠`] as [string, string]] : []), ['any', t('m_any')], ['all', t('m_all')], ['none', t('m_none')]], (v) => upd({ match: v as any }), 'tok so') : nothing}
          <span class="keep">${entityTok()}${tg.some(isWild) ? html`<span class="wc" title=${t('sn_wild')}>✱ ${n}</span>` : nothing}${c.field === 'state' && named ? fieldDd(true) : nothing}</span>`
        : html`${fieldDd(false)}${attrTok}`;
    return html`<span class="cond ${skipped(c) ? 'skip' : ''}">
      ${ci > 0 ? html`<span class="lbl">${t('ed_and_word')}</span>` : nothing}
      ${subject}
      ${isList(c.operator) && !odd.type ? html`${this._dd(`o-${listId}`, c.operator ?? '', ops, (v) => upd({ operator: v }), 'tok so', OPERATOR_BY_ID[c.operator] ? t('so_' + c.operator) : undefined)}${list()}` : nothing}
      <span class="keep">${isList(c.operator) && !odd.type ? nothing : this._dd(`o-${listId}`, c.operator ?? '', ops, (v) => upd({ operator: v }), 'tok so', OPERATOR_BY_ID[c.operator] ? t('so_' + c.operator) : undefined)}${isList(c.operator) && !odd.type ? listAdd() : single()}${hasFor ? nothing : html`${canFor ? html`<button class="xs clk" title=${t('du_add')} aria-label=${t('du_add')} @click=${() => { upd({ for: formatFor(600000) }); }}>${I.clock}</button>` : nothing}<button class="xs" title=${t('ed_remove')} @click=${del}>${I.x}</button>`}</span>
      ${hasFor ? html`<span class="keep">${dur()}<button class="xs" title=${t('ed_remove')} @click=${del}>${I.x}</button></span>` : nothing}
      ${note ? html`<span class="snote ${skipped(c) ? 'warn' : ''}">${note}</span>` : nothing}
    </span>`;
  }

  /** a list of rules written as sentences. key keeps ids unique, set stores the new list. ownId is the entity the
      rules are tested on when there is one (an entity's own Vis kun hvis), for its words and its answer right now */
  private _rulesEditor(key: string, rules: Rule[], set: (r: Rule[]) => void, lead: string, addLabel: string, first: Condition = { field: 'domain', operator: 'is', value: '' }, ownId?: string, one = false) {
    const t = this.t;
    const h = this.hass;
    // a rule that only looks at other entities has one answer for everything: say what it is right now
    const now = (r: Rule) => {
      if (!h || !r.conditions.length) return nothing;
      const own = r.conditions.some((c) => c.entity === undefined);
      if (own && !ownId) {
        if (key !== 'only_if') return nothing;
        // tested on every entity of the card: how many of them pass right now
        const req = createRequire([r]);
        const ids = this._allIds().filter((id) => h.states[id]);
        if (!req || !ids.length) return nothing;
        const yes = ids.filter((id) => req({ id, so: h.states[id], hass: h })).length;
        return html`<div class="snow">${fill(fill(t('sn_now_n'), yes).replace('{m}', String(ids.length)), yes)}</div>`;
      }
      const req = createRequire([r]);
      if (!req) return nothing;
      const id = ownId ?? Object.keys(h.states)[0];
      const so = h.states[id];
      if (!so) return nothing;
      const yes = req({ id, so, hass: h });
      const why = yes ? '' : this._why(r.conditions, id, !!ownId);
      return html`<div class="snow">${ownId && !key.startsWith('wy-') ? (yes ? t('sn_now_shown') : why ? fill(t('sn_now_hidden_why'), why) : t('sn_now_hidden')) : yes ? t('sn_now_yes') : why ? fill(t('sn_now_no_why'), why) : t('sn_now_no')}</div>`;
    };
    // where there is no entity of its own to speak of, one more condition is about the same entity as the last one
    const same = (r: Rule): Partial<Condition> => { const e = r.conditions[r.conditions.length - 1]?.entity; return ownId || first.entity === undefined || e === undefined ? {} : { entity: e }; };
    // what a condition without an entity is about here
    const about: Subject = ownId ? { id: ownId } : first.entity !== undefined && !key.startsWith('wa-') ? 'none' : 'item';
    return html`<div class="rules">
      ${rules.length ? this._rawSwitch() : nothing}
      ${rules.map((r, ri) => html`
        ${ri > 0 ? html`<div class="or">${t('ed_or_word')}</div>` : nothing}
        <div class="rule"><span class="rtools">${one ? nothing : html`<button class="xs" title=${t('sn_dup')} aria-label=${t('sn_dup')} @click=${() => set([...rules.slice(0, ri + 1), JSON.parse(JSON.stringify(r)), ...rules.slice(ri + 1)])}>${I.copy}</button>`}<button class="rdel" title=${t('ed_remove_rule')} @click=${(e: Event) => { e.stopPropagation(); set(rules.filter((_, i) => i !== ri)); }}>${I.x}</button></span>
          <span class="lbl">${lead}</span> ${r.conditions.map((c, ci) => this._cond(key, set, ri, ci, c, rules, ownId))}
          <span class="addrow"><button class="addc" @click=${() => set(rules.map((x, i) => (i === ri ? { ...x, conditions: [...x.conditions, { field: 'state', operator: 'is', value: '', ...same(x) }] } : x)))}>${t('ed_and')}</button>
          <button class="addc" @click=${() => set(rules.map((x, i) => (i === ri ? { ...x, conditions: [...x.conditions, { field: 'state', operator: 'is', value: '', entity: '', match: 'any' } as Condition] } : x)))}>${t('ed_and_other')}</button></span>
          ${now(r)}
        </div>`)}
      ${this._rulesBar(rules, set, about, one)}
      ${one && rules.length ? html`<div class="adds">${this._rulesBtn(key, rules, about, t('clip_rules'))}</div>` : html`<div class="adds"><button @click=${() => set([...rules, { conditions: [{ ...first }] }])}>${rules.length ? t('ed_or') : addLabel}</button>${rules.length ? this._rulesBtn(key, rules, about, t('clip_rules')) : nothing}</div>`}
    </div>`;
  }

  private _ruleBox(l: RuleList, lead: string) {
    const t = this.t;
    return this._rulesEditor(l, this._rules(l), (r) => this._setRules(l, r), lead, l === 'include' ? t('ed_add_rule') : l === 'exclude' ? t('ed_add_except') : t('ed_add_only_if'));
  }

  /* What the rules find right now, as a list: name, area and state. "Tag ud" leaves one out with an
     Undtagen rule on its id; what was left out that way can be taken back in. */
  private _foundAll = false;
  private _laterOpen = false;
  /** the found entity that is open for changes. The list keeps its order while it is, so a new name doesn't move the row away */
  private _fd: string | null = null;
  private _fdOrder: string[] = [];

  /** what the rules find now, and what they would find if its state fitted */
  private _hits(): { ids: string[]; later: string[]; out: string[] } | null {
    const h = this.hass; const eng = h && createFilterEngine(this._config?.filter);
    if (!h || !eng) return null;
    const ids = [...eng.update(h)];
    const out = this._rules('exclude').map((r) => this._outRule(r)).filter((id) => id && h.states[id]);
    // what the rules would find if the entity's own state/attribute matched: shown dimmed as "not right now", so a
    // player that is paused can be changed or left out too. The count and the card are not changed by this
    const live = (c: Condition) => c.entity === undefined && (c.field === 'state' || c.field === 'attribute');
    const f = this._config?.filter;
    const loose = f?.include?.some((r) => r?.conditions?.some(live)) ? createFilterEngine({
      include: f.include.map((r) => ({ ...r, conditions: (r.conditions ?? []).filter((c) => !live(c)) })).filter((r) => r.conditions.length),
      exclude: (f.exclude ?? []).filter((r) => !r?.conditions?.some(live)),
    }) : null;
    const now = new Set(ids);
    return { ids, out, later: loose ? loose.update(h).filter((id) => !now.has(id) && !out.includes(id)) : [] };
  }
  /** Undtagen rules that are just "entity-id is <one id>": the ones taken out by hand */
  private _outRule(r: Rule) { return r.conditions.length === 1 && r.conditions[0].field === 'entity_id' && r.conditions[0].operator === 'is' && r.conditions[0].entity === undefined && !isWild(rawValue(r.conditions[0])) ? rawValue(r.conditions[0]).trim() : ''; }

  private _found() {
    const t = this.t;
    const h = this.hass;
    if (!h) return nothing;
    const hits = this._hits();
    if (!hits) { const k = this._config?.entities?.length ?? 0; return html`<div class="found">${k ? fill(t(k === 1 ? 'ed_found_pick1' : 'ed_found_pick'), k) : t('ed_found_norule')}</div>`; }
    const { ids, later, out } = hits;
    const n = ids.length;
    const exc = this._rules('exclude');
    const coll = new Intl.Collator(h.locale?.language ?? h.language, { numeric: true, sensitivity: 'base' });
    const nm = (id: string) => this._nameHere(id);
    const at = (id: string) => { const i = this._fd ? this._fdOrder.indexOf(id) : -1; return i < 0 ? Infinity : i; };
    const order = (a: string, b: string) => { const x = at(a), y = at(b); return x !== y ? x - y : coll.compare(nm(a), nm(b)); };
    ids.sort(order); later.sort(order);
    const shown = this._foundAll ? ids : ids.slice(0, 20);
    const state = (id: string) => { const so = h.states[id]; try { return h.formatEntityState ? h.formatEntityState(so) : so.state; } catch { return so.state; } };
    const takeOut = (id: string) => { this._fd = null; this._setRules('exclude', [...exc, { conditions: [{ field: 'entity_id', operator: 'is', value: id }] }]); };
    const takeIn = (id: string) => this._setRules('exclude', exc.filter((r) => this._outRule(r) !== id));
    const toggle = (id: string) => {
      if (this._fd === id) { this._fd = null; return; }
      this._fdOrder = [...ids, ...later]; this._fd = id;
      // ready to type in, but no keyboard jumps up on a phone
      if (window.matchMedia?.('(hover: hover)').matches) this.updateComplete.then(() => { const i = this.renderRoot.querySelector<HTMLInputElement>('.fpan input.nm'); i?.focus({ preventScroll: true }); i?.select(); });
    };
    const row = (id: string, off: boolean, dim = false) => {
      const so = h.states[id]; const full = String(so.attributes.friendly_name ?? id); const name = nm(id); const room = areaName(h, id);
      const eff = this._effOf(id); const own = !off && this._ownOf(id); const open = !off && this._fd === id; const words = own ? this._partWords(own.e) : '';
      const sub = [name.startsWith(full) ? '' : full, room && !name.split(' · ').includes(room) ? room : '', state(id)].filter(Boolean).join(' · ');
      const inner = html`<i class=${words ? 'dot' : ''} style=${eff.color ? `color:${cssColor(eff.color)}` : ''}><ha-state-icon .hass=${h} .stateObj=${so} .icon=${eff.icon}></ha-state-icon></i>
        <span class="fn"><b>${name}</b><small>${sub}</small></span>`;
      return html`<div class="frow ${off ? 'off' : ''} ${dim ? 'dim' : ''} ${open ? 'open' : ''}">
        ${off ? html`<div class="fgo">${inner}</div>` : html`<button class="fgo" aria-expanded=${open ? 'true' : 'false'} title=${words ? fill(t('fd_changed'), words) : t('fd_edit')} @click=${() => toggle(id)}>${inner}<span class="fpen">${open ? I.up : I.edit}</span></button>`}
        <button class="fx" @click=${() => (off ? takeIn(id) : takeOut(id))}>${off ? t('fd_in') : t('fd_out')}</button></div>
        ${open && own ? html`<div class="fpan">${this._changes(own.e, own.save, { key: `fd-${id}`, id, inh: own.inh, row: own.row, foot: !words ? nothing : html`<button class="link fundo" @click=${() => { this._more = { ...this._more, [`fd-${id}`]: [] }; own.clear(); }}>${I.undo}${t('fd_undo')}</button>` })}</div>` : nothing}`;
    };
    const laterRows = !later.length ? nothing : later.length <= 3 || this._laterOpen
      ? html`<div class="fsub">${t('fd_notnow_h')}</div>${later.map((id) => row(id, false, true))}${later.length > 3 ? html`<button class="link" @click=${() => { this._laterOpen = false; this.requestUpdate(); }}>${t('fd_less')}</button>` : nothing}`
      : html`<button class="link" @click=${() => { this._laterOpen = true; this.requestUpdate(); }}>${fill(t('fd_notnow_n'), later.length)}</button>`;
    return html`<div class="found">
      <div class="avs">${ids.slice(0, 6).map((id) => html`<i><ha-state-icon .hass=${h} .stateObj=${h.states[id]}></ha-state-icon></i>`)}</div>
      ${n === 0 ? t('ed_found_none') : n === 1 ? t('ed_found_one') : fill(t('ed_found'), n)}
    </div>
    ${n || out.length || later.length ? html`${n || later.length ? html`<p class="hint ftip">${t('fd_tip')}</p>` : nothing}<div class="flist">${shown.map((id) => row(id, false))}${laterRows}${out.length && later.length ? html`<div class="fsub">${t('fd_out_h')}</div>` : nothing}${out.map((id) => row(id, true))}
      ${n > 20 ? html`<button class="link" @click=${() => { this._foundAll = !this._foundAll; this.requestUpdate(); }}>${this._foundAll ? t('fd_less') : fill(t('fd_all'), n)}</button>` : nothing}
      ${(n || later.length) && this._config?.show_name !== false ? html`<div class="fnames"><span>${t('fd_names')}</span><div class="secp">${this._modes().map(([k, l]) => html`<button class="sp ${this._nameMode() === k ? 'on' : ''}" aria-pressed=${this._nameMode() === k} @click=${() => this._setNames(k)}>${l}</button>`)}</div>${this._namesNote()}</div>` : nothing}</div>` : nothing}
    ${n > FILTER_LIMIT || this._config?.filter_show_all ? html`<div class="oldk lim">${I.filter}<span>${this._config?.filter_show_all ? fill(t('ed_lim_all'), n) : fill(t('ed_lim'), n)}</span>
      <button @click=${() => this._set({ filter_show_all: this._config?.filter_show_all ? undefined : true })}>${this._config?.filter_show_all ? t('ed_lim_back') : fill(t('ed_lim_btn'), n)}</button></div>` : nothing}`;
  }

  /* ---------------- names ---------------- */
  private _modes(): [NameMode, string][] { const t = this.t; return [['full', t('nm_full')], ['entity', t('nm_entity')], ['device', t('nm_device')], ['area', t('nm_area')]]; }
  private _nameMode(): NameMode { return nameMode({}, this._config ?? ({} as CardConfig)); }
  private _setNames(v: string) { this._set({ name_mode: v === 'full' ? undefined : (v as NameMode), name_hide_device: undefined }); }
  /** the room's name for everything: who has no room, and a heading that already says it */
  private _namesNote() {
    const h = this.hass; if (this._nameMode() !== 'area' || !h) return nothing;
    const n = this._allIds().filter((id) => h.states[id] && !areaName(h, id)).length;
    return html`${n ? html`<p class="hint">${fill(this.t(n === 1 ? 'fd_noroom1' : 'fd_noroom'), n)}</p>` : nothing}${this._twiceNote()}`;
  }
  private _twiceNote() {
    if (this._config?.group_by !== 'area') return nothing;
    return html`<p class="hint">${this.t('fd_twice')} <button class="link" @click=${() => this._set({ group_by: undefined })}>${this.t('fd_ungroup')}</button></p>`;
  }
  /** what an entity ends up with: the shared changes, its own, and its own row */
  private _effOf(id: string): EntityOverrides {
    const list = (this._config?.customize ?? []) as Customize[]; const at = soloAt(list, id);
    return { ...inherited(list, id, this.hass!), ...(at >= 0 ? list[at] : {}), ...((this._rows().find((r) => (r as EntityRow).entity === id) as EntityRow) ?? {}) };
  }
  /** the name an entity has on the card, or would have if it were there now */
  private _nameHere(id: string): string {
    const h = this.hass!; this._namer();
    const e = this._effOf(id);
    return this._names!.map.get(id) || e.name || itemName(h, id, String(h.states[id]?.attributes.friendly_name || id), nameMode(e, this._config!));
  }

  /* Vis kun hvis works on every entity of the card, the hand-picked ones too, so it is under both Vælg selv and Find med regler */
  private _onlyIf() {
    const t = this.t;
    const only = this._rules('only_if');
    return html`<div class="sub-h">${t('ed_only_if')}</div>
      ${only.length ? this._ruleBox('only_if', t('sn_show_when')) : html`${this._rulesBar([], (r) => this._setRules('only_if', r))}<div class="adds"><button @click=${() => this._setRules('only_if', [{ conditions: [{ field: 'state', operator: 'is_not', value: 'unavailable' }] }])}>${t('ed_add_only_if')}</button></div>`}`;
  }

  private _rulesView() {
    const t = this.t;
    const exc = this._rules('exclude');
    return html`
      ${this._ruleBox('include', `${t('ed_show_all')} ${t('ed_where')}`)}
      ${this._found()}
      ${this._customize()}
      <div class="sub-h">${t('ed_except')}</div>
      ${exc.length ? this._ruleBox('exclude', t('ed_where')) : html`${this._rulesBar([], (r) => this._setRules('exclude', r))}<div class="adds"><button @click=${() => this._setRules('exclude', [{ conditions: [{ field: 'name', operator: 'contains', value: '' }] }])}>${t('ed_add_except')}</button></div>`}
      ${this._onlyIf()}
    `;
  }

  /* ---------------- step 2: look ---------------- */

  private _seg<T extends string>(key: keyof CardConfig, opts: [T, string][], def: T) {
    const own = CARD_MINE.keys.has(key);
    const cur = (((own ? this._eff().c : this._config) as any)?.[key] ?? def) as T;
    return html`<div class="segx">${opts.map(([v, l]) => html`<button class=${cur === v ? 'on' : ''} @click=${() => (own ? this._put({ [key]: v } as any) : this._set({ [key]: v } as any))}>${l}</button>`)}</div>`;
  }

  private _toggle(key: keyof CardConfig, label: string, desc: string, def: boolean) {
    const on = ((this._config as any)?.[key] ?? def) as boolean;
    return flick(label, desc, on, (v) => this._set({ [key]: v } as any));
  }

  private _setBlocks(ids: string[]) {
    this._blocks = new Set(ids);
    try { localStorage.setItem(BLK_STORE, JSON.stringify(ids)); } catch { /* private mode */ }
  }

  /** a block of the Look step that folds. Closed it shows a short summary, and a dot when something in it is changed */
  private _blk(id: string, title: string, sum: string, keys: string[], body: () => unknown, set: object | undefined = cardKind(this._config) === 'card' ? this._eff().c : this._config) {
    const open = this._blocks.has(id);
    const changed = keys.some((k) => (set as any)?.[k] !== undefined);
    return html`<section class="blk ${open ? 'open' : ''}">
      <button class="bh" aria-expanded=${open ? 'true' : 'false'} @click=${() => this._setBlocks(open ? [...this._blocks].filter((x) => x !== id) : [...this._blocks, id])}>
        <span class="bic"><ha-icon .icon=${BLK_ICON[id] ?? 'mdi:tune-variant'}></ha-icon></span><b>${title}</b>${changed ? html`<i class="cdot" title=${this.t('ed_blk_changed')}></i>` : nothing}<span class="bs">${sum}</span>${I.chev}</button>
      ${open ? html`<div class="bb">${body()}</div>` : nothing}
    </section>`;
  }

  private _look() {
    const t = this.t;
    const c = this._eff().c;
    const theme = (c.theme ?? 'glass') as ThemeId;
    const layout = (this._config?.layout ?? 'tiles') as LayoutId;
    const R = this._rel(this._kinds());
    const lays: [LayoutId, TemplateResult][] = [
      ['tiles', html`<div class="g tl"><i></i><i></i><i></i><i></i></div>`],
      ['list', html`<div class="g ls"><i></i><i></i><i></i></div>`],
      ['grid', html`<div class="g gr"><i></i><i></i><i></i><i></i><i></i><i></i></div>`],
      ['chips', html`<div class="g ch"><i></i><i></i><i></i><i></i><i></i></div>`],
    ];
    const noBg = c.card_background === 'none' || c.card_background === 'transparent';
    const cnt = (keys: string[]) => keys.filter((k) => (c as any)[k] !== undefined).length;
    const n = (keys: string[]) => { const x = cnt(keys); return x ? fill(t(x === 1 ? 'ed_blk_n1' : 'ed_blk_n'), x) : t('ed_blk_def'); };
    const K = BLOCK_KEYS;
    const nRules = (c.color_rules ?? []).length;
    return html`
      <div class="blk-all"><button class="link" @click=${() => this._setBlocks(BLOCKS.map(([id]) => id))}>${t('ed_blk_open_all')}</button><button class="link" @click=${() => this._setBlocks([])}>${t('ed_blk_close_all')}</button></div>
      ${this._blk('base', t('ed_blk_base'), `${t('t_' + theme)} · ${t('l_' + layout)}`, K.base, () => html`
      <div class="field"><label>${this._whose(t('ed_theme'))}</label>
        <div class="thumbs">${THEMES.map((id) => html`<button class="thumb ${theme === id ? 'on' : ''}" @click=${() => this._put({ theme: id })}><div class="sw8 t-${id}"><div class="mt"></div></div><b>${t('t_' + id)}</b><span>${t('t_' + id + '_d')}</span></button>`)}</div>
      </div>
      ${(LIGHT_THEMES as string[]).includes(theme) ? html`<div class="field"><label>${t('ed_scheme')}<small>${t('ed_scheme_d')}</small></label>${this._seg('scheme', [['auto', t('sc_auto')], ['dark', t('sc_dark')], ['light', t('sc_light')]], 'auto')}</div>` : nothing}
      <div class="field"><label>${t('ed_layout')}</label>
        <div class="lays">${lays.map(([id, g]) => html`<button class="lay ${layout === id ? 'on' : ''}" @click=${() => this._set({ layout: id })}>${g}${t('l_' + id)}</button>`)}</div>
      </div>
      <div class="two">
        <div class="field"><label>${t('ed_density')}</label>${this._seg('density', [['compact', t('d_compact')], ['normal', t('d_normal')], ['airy', t('d_airy')]], 'normal')}</div>
        <div class="field"><label>${t('ed_size')}</label>${this._seg('size', [['s', t('sz_s')], ['m', t('sz_m')], ['l', t('sz_l')]], 'm')}</div>
      </div>`)}
      ${this._blk('title', t('ed_blk_title'), c.title ? `“${c.title}”` : t('ed_blk_notitle'), K.title, () => html`
      <div class="field"><label>${this._whose(t('ed_title'))}</label><input class="txt wide" .value=${c.title ?? ''} placeholder=${t('ed_title_ph')} @change=${(e: Event) => this._put({ title: (e.target as HTMLInputElement).value })} /></div>
      ${c.title ? html`<div class="two">
        <div class="field"><label>${t('ed_title_size')}</label>${this._seg('title_size', [['s', 'S'], ['m', 'M'], ['l', 'L']], 'm')}</div>
        <div class="field"><label>${t('ed_title_align')}</label>${this._seg('title_align', [['left', t('al_left')], ['center', t('al_center')], ['right', t('al_right')]], 'left')}</div>
      </div>
      <div class="field"><label>${t('ed_title_style')}<small>${t('ed_title_style_d')}</small></label>${this._dd('title-style', c.title_style && (THEMES as string[]).includes(c.title_style) ? c.title_style : 'theme', [['theme', t('ov_card_theme')], ...THEMES.map((id) => [id, t('t_' + id)] as [string, string])], (v) => this._set({ title_style: v === 'theme' ? undefined : v as any }))}</div>
      ${(c.title_style && (THEMES as string[]).includes(c.title_style) ? c.title_style !== 'glass' : this._anyTheme('aurora', 'pulse', 'instrument', 'thermal')) ? this._toggle('title_accent', t('ed_title_accent'), t('ed_title_accent_d'), true) : nothing}
      ${(() => { const dec = c.title_decoration ?? ((c.title_style as string) === 'line' || (c.title_style as string) === 'fill' ? c.title_style as string : 'plain');
        return html`<div class="field"><label>${t('ed_title_deco')}</label>${this._segv(dec, [['plain', t('gst_plain')], ['line', t('gst_line')], ['fill', t('gst_fill')]], (v) => this._set({ title_decoration: v === 'plain' ? undefined : v as any, ...((c.title_style as string) === 'line' || (c.title_style as string) === 'fill' ? { title_style: undefined } : {}) }))}</div>`; })()}
      <div class="two"><div class="field"><label>${t('ed_title_anim')}</label>${this._dd('title-anim', c.title_animation ?? 'none', ['none', 'pulse', 'blink', 'glow'].map((a) => [a, t('a_' + a)] as [string, string]), (v) => this._set({ title_animation: v === 'none' ? undefined : v as any, ...(v === 'none' ? { title_speed: undefined, title_animate_when: undefined } : {}) }), 'tok')}</div>
        ${c.title_animation && c.title_animation !== 'none' ? html`<div class="field"><label>${t('ed_anim_speed')}</label>${this._dd('title-speed', c.title_speed ?? 'normal', [['slow', t('sp_slow')], ['normal', t('sp_normal')], ['fast', t('sp_fast')]], (v) => this._set({ title_speed: v === 'normal' ? undefined : v as any }), 'tok')}</div>` : nothing}</div>
      ${c.title_animation && c.title_animation !== 'none' ? html`<div class="field"><label>${t('ed_anim_when')}<small>${t((c.title_animate_when ?? 'always') === 'attention' ? 'aw_attention_d' : 'aw_always_d')}</small></label>${this._segv(c.title_animate_when ?? 'always', [['always', t('aw_always')], ['attention', t('aw_attention')]], (v) => this._set({ title_animate_when: v === 'always' ? undefined : (v as 'attention') }))}</div>` : nothing}
      <div class="field"><label>${t('ed_title_color')}</label>${this._swatches(c.title_color, (v) => this._set({ title_color: v }))}</div>
      ${this._toggle('show_summary', t('ed_summary'), t('ed_summary_d'), true)}
      ${c.show_summary !== false ? html`<div class="field"><label>${t('ed_summary_color')}<small>${t('ed_summary_color_d')}</small></label>${this._swatches(c.summary_color, (v) => this._set({ summary_color: v }))}</div>${this._sumText('summary_text', 'ed_summary_text', t('ed_auto'))}${c.summary_text ? this._sumText('summary_text_one', 'ed_summary_one', c.summary_text) : nothing}<div class="field"><label>${t('ed_summary_size')}</label>${this._seg('summary_size' as any, [['auto', t('ed_auto_title')], ['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL']], 'auto')}</div>
        <div class="field"><label>${t('ed_summary_tap')}<small>${t('ed_summary_tap_d')}</small></label>${this._segv(c.summary_tap ?? 'none', [['none', t('act_none')], ['all_off', t('tb_all_off')]], (v) => this._set({ summary_tap: v === 'none' ? undefined : v as any }))}</div>` : nothing}<div class="gap"></div>` : nothing}
      ${this._titleBtns()}`)}
      ${this._blk('items', t('ed_items'), n(K.items), K.items, () => html`
      ${layout === 'list' ? nothing : (() => { const c0 = this._config ?? ({} as CardConfig); const fill = filled(c0); const bord = c0.item_border ?? c0.item_style !== 'plain';
        const tg = (on: boolean, label: string, desc: string, patch: (v: boolean) => Partial<CardConfig>) => flick(label, desc, on, (v) => this._set({ item_style: undefined, ...patch(v) }));
        return html`${tg(fill, t('ed_item_fill'), t('ed_item_fill_d'), (v) => ({ item_fill: v ? undefined : false, item_border: bord ? undefined : false }))}${fill && layout === 'tiles' && this._anyTheme('glass', 'aurora', 'pulse') ? tg(c0.item_glow !== false, t(c.theme === 'pulse' ? 'ed_item_bar' : 'ed_item_glow'), t(c.theme === 'pulse' ? 'ed_item_bar_d' : 'ed_item_glow_d'), (v) => ({ item_glow: v ? undefined : false })) : nothing}${fill && bord && layout === 'tiles' && !this._anyTheme('glass', 'aurora', 'instrument', 'thermal') ? nothing : tg(bord, t('ed_item_border'), t('ed_item_border_d'), (v) => ({ item_border: v ? undefined : false, item_fill: fill ? undefined : false }))}${fill || bord ? this._iradius() : nothing}`; })()}
      <div class="two mt">
        <div class="field"><label>${t('ed_icon_size')}</label>${this._segv(c.icon_size && c.icon_size !== 'm' ? c.icon_size : 'auto', [['auto', t('ed_auto')], ['s', 'S'], ['l', 'L'], ['xl', 'XL']], (v) => this._set({ icon_size: v === 'auto' ? undefined : v as any }))}</div>
        ${R.buttons ? html`<div class="field"><label>${t('ed_button_size')}</label>${this._segv(c.button_size && c.button_size !== 'm' ? c.button_size : 'auto', [['auto', t('ed_auto')], ['s', 'S'], ['l', 'L'], ['xl', 'XL']], (v) => this._set({ button_size: v === 'auto' ? undefined : v as any }))}</div>` : nothing}
      </div>
      <div class="sub-h">${t('ed_blk_text')}</div>
      ${this._toggle('show_icon', t('ed_icon'), '', true)}
      ${c.show_icon !== false && !(layout === 'tiles' && this._onlyMedia()) ? (() => { const opts: [string, string][] = layout === 'grid' ? [['top_left', t('al_left')], ['top_center', t('al_center')], ['top_right', t('al_right')]]
          : layout === 'tiles' ? [['left', t('al_left')], ['top', t('ip_top')], ['right', t('al_right')]] : [['left', t('al_left')], ['right', t('al_right')]];
        const cur = c.icon_position ?? opts[0][0];
        const shown = opts.some(([v]) => v === cur) ? cur : layout === 'grid' ? (cur === 'top_center' ? cur : cur.includes('right') ? 'top_right' : 'top_left') : cur.includes('right') ? 'right' : cur.startsWith('top') && layout === 'tiles' ? 'top' : 'left';
        return html`<div class="field"><label>${t('ed_icon_pos')}</label>${this._segv(shown, opts, (v) => this._set({ icon_position: v === opts[0][0] ? undefined : v as any }))}</div>`; })() : nothing}
      ${c.show_icon !== false && this._anyTheme('instrument') ? this._icoPicker() : nothing}
      ${this._toggle('show_name', t('ed_name'), '', true)}
      ${c.show_name !== false ? html`<div class="field mt"><label>${t('ed_name_mode')}<small>${t('ed_name_mode_d')}</small></label>${this._segv(this._nameMode(), [['full', t('nm_full')], ['entity', t('nm_entity')], ['device', t('nm_device')], ['area', t('nm_area')]], (v) => this._setNames(v))}${this._namesNote()}</div>` : nothing}
      ${flick(t('ed_long'), t('ed_long_d'), c.long_text !== 'truncate', (v) => this._set({ long_text: v ? undefined : 'truncate' }))}
      ${this._toggle('show_state', t(layout === 'chips' ? 'ed_state_c' : 'ed_state'), '', true)}
      ${this._canHideAny() ? this._toggle('show_value', t('ed_sval'), t('ed_sval_d'), true) : nothing}
      ${layout !== 'chips' && c.show_value !== false ? html`${this._vopts().length > 1 ? html`<div class="field mt"><label>${t('ed_vsize')}<small>${t('ed_vsize_d')}</small></label>${this._segv(c.value_style ?? 'auto', this._vopts(), (v) => this._set({ value_style: v === 'auto' ? undefined : v as any }))}</div>` : nothing}
        ${c.value_style === 'hero' && this._lifts() ? html`<div class="field mt"><label>${t('ed_vcolor')}<small>${t('ed_vcolor_d')}</small></label>${this._segv(c.value_color && !VC.includes(c.value_color) ? 'own' : c.value_color ?? 'auto', this._vcolors(), (v) => this._set({ value_color: v === 'auto' ? undefined : v === 'own' ? '#ffb347' : v }))}
          ${c.value_color && !VC.includes(c.value_color) ? this._swatches(c.value_color, (col) => this._set({ value_color: col || undefined })) : nothing}</div>` : nothing}` : nothing}
      ${c.show_value !== false && this._scales(this._kinds(), layout, c.value_style) ? this._toggle('value_scale', t('ed_scale'), t('ed_scale_d'), true) : nothing}
      ${this._kinds().has('battery') && layout !== 'chips' ? this._toggle('level_bar' as any, t('ed_lvl'), '', true) : nothing}
      ${(this._kinds().has('image') && (layout === 'tiles' || layout === 'grid')) || (this._kinds().has('vacuum') && layout !== 'chips') ? html`<div class="field mt"><label>${t('ed_img_h')}<small>${t('ed_img_h_d')}</small></label>${this._seg('image_height' as any, [['auto', t('ih_auto')], ['s', 'S'], ['m', 'M'], ['l', 'L']] as any, 'auto' as any)}</div>
        ${(this._config?.image_height ?? 'auto') !== 'auto' ? html`<div class="field mt"><label>${t('ed_img_fit')}</label>${this._seg('image_fit' as any, [['fit', t('if_fit')], ['fill', t('if_fill')]] as any, 'fit' as any)}</div>` : nothing}` : nothing}
      ${c.show_state !== false ? this._secPicker('card', c.secondary_info, (v) => this._set({ secondary_info: v }), c.secondary_attribute, (v) => this._set({ secondary_attribute: v }), undefined, undefined, c.secondary_entity, (v) => this._set({ secondary_entity: v })) : nothing}
      ${this._hasLine({}) || this._rows().some((r) => this._hasLine(r as EntityRow)) ? this._lineColor(c.secondary_color, (v) => this._set({ secondary_color: v })) : nothing}
      ${(layout === 'tiles' || layout === 'list') && R.toggle ? this._toggle('show_toggle', t('ed_toggle'), t('ed_toggle_d'), true) : nothing}
      ${(layout === 'tiles' || layout === 'grid') && R.graph ? this._toggle('show_graph', t('ed_graphs'), t('ed_graphs_d'), true) : nothing}
      ${layout === 'tiles' && R.media ? html`${this._toggle('media_compact', t('ed_media_compact'), t('ed_media_compact_d'), false)}<div class="field mt"><label>${t('ed_mtime')}<small>${t('ed_mtime_d')}</small></label>${this._segv(c.media_time ?? 'auto', this._mtimes(), (v) => this._set({ media_time: v === 'auto' ? undefined : v as any }))}</div>` : nothing}
      ${layout !== 'chips' && R.media ? html`<div class="field mt"><label>${t('ed_mcover')}<small>${t('ed_mcover_d')}</small></label>${this._segv(c.media_cover ?? coverAuto(c), this._mcovers(), (v) => this._set({ media_cover: v === coverAuto(c) ? undefined : v as any }))}</div>` : nothing}
      ${(layout === 'tiles' || layout === 'list') && R.media && c.show_controls !== false && this._hasVideo() ? html`<div class="field mt"><label>${t('ed_mskip')}<small>${t('ed_mskip_d')}</small></label>${this._segv(c.media_skip ?? 'auto', this._mskips(), (v) => this._set({ media_skip: v === 'auto' ? undefined : v as any }))}</div>` : nothing}
      ${R.select && c.show_controls !== false ? html`<div class="field mt"><label>${t('ed_selstyle')}<small>${t('ed_selstyle_d')}</small></label>${this._segv(c.select_style ?? 'pills', this._selstyles(), (v) => this._set({ select_style: v === 'pills' ? undefined : v as any }))}</div>` : nothing}
      <div class="sub-h">${t('ed_blk_place')}</div>
      <div class="two">
        <div class="field"><label>${t('ed_align')}<small>${t('ed_align_d')}</small></label>${layout === 'chips' ? this._segv(c.align === 'center' || c.align === 'end' ? c.align : 'stretch', [['stretch', t('al_left')], ['center', t('al_center')], ['end', t('al_right')]], (v) => this._set({ align: v === 'stretch' ? undefined : v as any })) : this._seg('align', [['stretch', t('al_stretch')], ['start', t('al_left')], ['center', t('al_center')], ['end', t('al_right')]], 'stretch')}</div>
        ${layout === 'chips' ? nothing : html`<div class="field"><label>${t('ed_text_align')}<small>${t('ed_text_align_d')}</small></label>${this._seg('text_align', [['auto', t('ed_auto')], ['left', t('al_left')], ['center', t('al_center')], ['right', t('al_right')]], 'auto')}</div>`}
        ${R.align ? html`<div class="field"><label>${t('ed_btn_align')}<small>${t('ed_btn_align_d')}</small></label>${this._seg('buttons_align', [['auto', t('ed_auto')], ['left', t('al_left')], ['center', t('al_center')], ['right', t('al_right')], ...(R.inline || c.buttons_align === 'inline' ? [['inline', t('ba_inline')]] as [string, string][] : [])], 'auto')}</div>` : nothing}
      </div>
      ${layout === 'tiles' || layout === 'grid' ? (() => { const on = c.wide_items ?? layout === 'tiles'; return html`${flick(t('ed_wide'), t('ed_wide_d'), on, (v) => this._set({ wide_items: v === (layout === 'tiles') ? undefined : v }))}<div class="gap"></div>`; })() : nothing}
      ${layout === 'tiles' || layout === 'grid' ? html`<div class="field"><label>${t('ed_columns')}</label>${this._seg('columns' as any, [[0 as any, t('ed_auto')], [1 as any, '1'], [2 as any, '2'], [3 as any, '3'], [4 as any, '4'], [6 as any, '6']], 0 as any)}</div>` : nothing}
      ${(layout === 'tiles' || layout === 'grid') && !c.columns ? html`<div class="field"><label>${t('ed_item_width')}<small>${c.item_width ? `${c.item_width} px` : t('ed_auto')}</small></label>
        <input type="range" class="range" min="90" max="600" step="10" .value=${String(c.item_width ?? 90)}
          @input=${(e: Event) => { const v = Number((e.target as HTMLInputElement).value); this._set({ item_width: v >= 100 ? v : undefined }); }} />
        <p class="hint">${t('ed_item_width_d')}</p></div>` : nothing}`)}
      ${this._blk('colors', t('ed_blk_ind_col'), `${t('ind_' + (c.indicator ?? 'none'))} · ${t('c_' + (c.color_mode ?? 'entity'))}${nRules ? ' · ' + fill(t(nRules === 1 ? 'ed_blk_r1' : 'ed_blk_r'), nRules) : ''}`, K.colors, () => html`
      ${this._indicatorPicker(c.indicator ?? 'none', c.indicator_position, c.bubble_text, (p) => this._set(p))}
      ${c.indicator === 'stripe' && layout !== 'chips' ? html`<div class="field mt"><label>${t('ed_stripe_shape')}<small>${t('ed_stripe_shape_d')}</small></label>${this._segv(c.stripe_shape ?? 'auto', [['auto', t('ed_auto')], ['curved', t('sts_curved')], ['straight', t('sts_straight')]], (v) => this._set({ stripe_shape: v === 'auto' ? undefined : v as any }))}</div>` : nothing}
      ${c.indicator === 'stripe' && layout === 'list' ? html`<div class="field mt"><label>${t('ed_stripe_gap')}<small>${c.stripe_gap ?? 8} px</small></label><input type="range" class="range" min="0" max="24" step="1" .value=${String(c.stripe_gap ?? 8)} @input=${(e: Event) => { const v = Number((e.target as HTMLInputElement).value); this._set({ stripe_gap: v === 8 ? undefined : v }); }} /></div>` : nothing}
      <div class="sub-h">${t('ed_blk_colors')}</div>
      <div class="field"><label>${this._whose(t('ed_colors'))}<small>${t('ed_colors_d')}</small></label>${this._seg('color_mode', [['entity', t('c_entity')], ['theme', t('c_theme')], ['fixed', t('c_fixed')]], 'entity')}
        ${c.color_mode === 'fixed' ? html`<input type="color" class="color" .value=${c.color || '#ee9b5d'} @change=${(e: Event) => this._put({ color: (e.target as HTMLInputElement).value })} />` : nothing}
      </div>
      ${this._colorRules()}`)}
      ${this._blk('groups', t('ed_blk_grp_card'), `${t('g_' + (c.group_by ?? 'none'))} · ${noBg ? t('bg_none') : `${t('bg_theme')} · ${c.card_opacity ?? 100} %`}`, K.groups, () => html`
      <div class="field">${this._seg('group_by', [['none', t('g_none')], ['area', t('g_area')], ['floor', t('g_floor')], ['device', t('g_device')], ['domain', t('g_domain')], ['device_class', t('g_device_class')], ['state', t('g_state')], ['custom', t('g_custom')]], 'none')}</div>
      ${c.group_by === 'custom' ? this._groupRules() : c.group_by && c.group_by !== 'none' ? this._groupOrder(c.group_by) : nothing}
      ${c.group_by && c.group_by !== 'none' ? html`
        ${this._toggle('group_count', t('ed_group_count'), '', true)}
        ${this._toggle('group_collapsible', t('ed_group_fold'), t('ed_group_fold_d'), true)}
        ${c.group_collapsible !== false ? this._toggle('group_closed', t('ed_group_closed'), '', false) : nothing}
        <div class="two mt">
          <div class="field"><label>${t('ed_group_size')}</label>${this._seg('group_size' as any, [['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL']], 'm')}</div>
          <div class="field"><label>${t('ed_group_align')}</label>${this._seg('group_align' as any, [['left', t('al_left')], ['center', t('al_center')], ['right', t('al_right')]], 'left')}</div>
        </div>
        <div class="field"><label>${t('ed_group_style')}</label>${this._seg('group_style' as any, [['plain', t('gst_plain')], ['line', t('gst_line')], ['fill', t('gst_fill')], ['quiet', t('gst_quiet')], ['clear', t('gst_clear')]], 'line')}</div>
        ${this._lineTheme(c.group_style)}
        <div class="field"><label>${t('ed_group_color')}</label>${this._swatches(c.group_color, (v) => this._set({ group_color: v }))}</div>` : nothing}
      <div class="sub-h">${t('ed_card')}</div>
      <div class="field"><label>${t('ed_bg')}</label>${this._seg('card_background', [['theme', t('bg_theme')], ['none', t('bg_none')]], 'theme')}</div>
      ${noBg ? html`<p class="hint">${t('bg_none_d')}</p>` : html`
        <div class="field"><label>${t('ed_opacity')}<small>${c.card_opacity ?? 100} %</small></label>
          <input type="range" class="range" min="0" max="100" step="5" .value=${String(c.card_opacity ?? 100)}
            @input=${(e: Event) => this._set({ card_opacity: Number((e.target as HTMLInputElement).value) })} /></div>
        ${(() => { const r = c.card_radius ?? -1; const own = r >= 0; return html`<div class="field"><label>${t('ed_radius')}${own ? html`<small>${r} px</small>` : nothing}</label>
          ${this._segv(own ? 'own' : 'theme', [['theme', t('bg_theme')], ['own', t('rad_own')]], (v) => this._set({ card_radius: v === 'own' ? 12 : -1 }))}
          ${own ? html`<input type="range" class="range" style="margin-top:10px" min="0" max="40" step="1" .value=${String(r)} @input=${(e: Event) => this._set({ card_radius: Number((e.target as HTMLInputElement).value) })} />` : nothing}</div>`; })()}
        ${this._toggle('hide_border', t('ed_hide_border'), '', false)}
        ${c.hide_shadow || this._anyTheme('glass', 'aurora', 'instrument', 'thermal') ? this._toggle('hide_shadow', t('ed_hide_shadow'), '', false) : nothing}`}`)}
    `;
  }

  /** Instrument's four looks for an icon, drawn as small previews: the lamp, or the real icon engraved, in a display or on a key */
  private _icoPicker() {
    const t = this.t;
    const v = this._config?.icon_style;
    const cur = v === 'icon' ? 'engrave' : v === 'engrave' || v === 'display' || v === 'key' ? v : 'theme';
    const bulb = html`<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21Z"/></svg>`;
    return html`<div class="field mt"><label>${t('ed_icostyle')}</label><div class="inds four">${(['theme', 'engrave', 'display', 'key'] as const).map((k) => html`<button class="indp ${cur === k ? 'on' : ''}" aria-pressed=${cur === k ? 'true' : 'false'} @click=${() => this._set({ icon_style: k === 'theme' ? undefined : k })}>
        <span class="ixp ixp-${k}">${k === 'theme' ? html`<i></i>` : html`<i>${bulb}</i>`}</span><b>${t('ix_' + k)}</b></button>`)}</div>
      <p class="hint">${t('ed_icostyle_d')}</p></div>`;
  }

  /** six markers, drawn as small previews */
  /** a chip has neither a corner nor a side for the soft corner and the stripe */
  private _inds(cur?: string) { return ['none', 'dot', 'badge', 'ring', 'stripe', 'bubble'].filter((k) => k === cur || (this._config?.layout ?? 'tiles') !== 'chips' || (k !== 'badge' && k !== 'stripe')); }
  private _indicatorPicker(cur: string, pos: string | undefined, bubbleText: boolean | undefined, set: (p: Partial<CardConfig>) => void, inherit = false) {
    const t = this.t;
    const opts = [...(inherit ? ['card'] : []), ...this._inds(cur)]; const lay = this._config?.layout ?? 'tiles';
    return html`<div class="inds">${opts.map((k) => html`<button class="indp ${cur === k ? 'on' : ''}" @click=${() => set({ indicator: k === 'card' ? undefined : k === 'none' && !inherit ? undefined : k as any })}>
        <span class="ipv iv-${k}"><i></i></span><b>${t('ind_' + k)}</b></button>`)}</div>
      ${cur === 'dot' || (cur === 'badge' && lay !== 'chips') || cur === 'bubble' ? html`<div class="field mt"><label>${t('ed_ind_pos')}</label>${this._segv(pos ?? 'top_right', [['top_left', t('ip_tl')], ['top_right', t('ip_tr')], ['bottom_left', t('ip_bl')], ['bottom_right', t('ip_br')]], (v) => set({ indicator_position: v === 'top_right' ? undefined : v as any }))}</div>` : nothing}
      ${cur === 'bubble' && (lay === 'tiles' || lay === 'grid') ? flick(t('ed_bubble_text'), t('ed_bubble_text_d'), !!bubbleText, (v) => set({ bubble_text: v || undefined })) : nothing}
      <p class="hint">${t('ed_indicator_d')}</p>`;
  }

  /* ---------------- the buttons on the card: lines of three lanes ---------------- */

  /** what an entity shows in its button area: the built-in controls it can do, its own buttons and its device's */
  private _pieces(id: string, row: EntityRow | undefined): { k: string; label: string; icon: unknown; tag: string }[] {
    const t = this.t;
    const cc = this._config ?? ({} as CardConfig);
    const so = this.hass?.states[id];
    if (!so) return [];
    const kind = kindOf(id, so);
    const out: { k: string; label: string; icon: unknown; tag: string }[] = [];
    const ctlOn = (row?.show_controls ?? cc.show_controls) !== false;
    if (ctlOn) {
      const ctls = row?.controls ?? cc.controls;
      const allowed = (cid: string) => !ctls?.length || !CONTROL_GROUPS.some(([k, ids]) => k === kind && (ids as string[]).some((x) => ctls.includes(x as any))) || ctls.includes(cid as any);
      // the wide sliders stand above the lanes, when they are always shown
      const wide = (row?.sliders ?? cc.sliders ?? 'tap') !== 'tap';
      for (const [cid, k, ok] of CAN) if (k === kind && ok(so, this.hass) && allowed(cid) && !(wide && WIDE.has(cid))) out.push({ k: cid, label: t('c_' + cid), icon: CTL_ICON[cid] ?? I.sliders, tag: t('ed_builtin') });
    }
    if (!row?.hide_buttons) {
      const src = Array.isArray(row?.buttons) ? row!.buttons : cc.buttons ?? [];
      src.forEach((b, i) => out.push({ k: `btn:${i}`, label: b.name || (b.entity && this.hass?.states[b.entity]?.attributes.friendly_name) || t('ed_button_n').replace('{n}', String(i + 1)), icon: b.icon ? html`<ha-icon .icon=${b.icon}></ha-icon>` : html`<ha-icon icon="mdi:gesture-tap-button"></ha-icon>`, tag: t('ed_own_btn') }));
      if ((row?.device_controls ?? cc.device_controls) && this.hass)
        for (const d of shownSiblings(this.hass, id)) out.push({ k: `dev:${d}`, label: shortName(this.hass, d), icon: html`<ha-state-icon .hass=${this.hass} .stateObj=${this.hass.states[d]}></ha-state-icon>`, tag: t('ed_dev_btn') });
      if (this.hass) for (const d of chosenSwitches(this.hass, id, row?.device_switches, !!(row?.device_controls ?? cc.device_controls))) out.push({ k: `dev:${d}`, label: shortName(this.hass, d), icon: html`<ha-state-icon .hass=${this.hass} .stateObj=${this.hass.states[d]}></ha-state-icon>`, tag: t('ds_tag') });
      if (this.hass) for (const d of (Array.isArray(row?.device_numbers) ? row!.device_numbers : [])) if (this.hass.states[d]) out.push({ k: `dev:${d}`, label: shortName(this.hass, d), icon: html`<ha-state-icon .hass=${this.hass} .stateObj=${this.hass.states[d]}></ha-state-icon>`, tag: t('dn_tag') });
    }
    return out;
  }

  /** the buttons an entity gets from its device: other entities and numbers */
  private _devKeys(id: string, row: EntityOverrides) {
    const h = this.hass!;
    const auto = !!(row.device_controls ?? this._config?.device_controls);
    return [...(auto ? shownSiblings(h, id) : []), ...chosenSwitches(h, id, row.device_switches, auto), ...(Array.isArray(row.device_numbers) ? row.device_numbers.filter((d) => h.states[d]) : [])].map((d) => `dev:${d}`);
  }

  private _blTab: string | null = null;
  private _blSel: string | null = null;
  private _blAdd = 0;

  /* A small copy of the card's button area for one entity at a time. Every line has a left, a middle and a right lane;
     a piece is dragged, or tapped and then tapped where it should go. It starts as the card looks now, so nothing changes
     until something is moved. The result is saved for this entity only, or for every entity of its type. */
  private _btnLayout() {
    const t = this.t;
    const cc = this._config;
    if (!cc || !this.hass) return nothing;
    const tiles = (cc.layout ?? 'tiles') === 'tiles';
    const rows = this._rows();
    const ids = [...new Set(this._allIds())].filter((id) => this.hass!.states[id]);
    // what the entity ends up with: its row, or what is changed on it in the found list, or an entry for several
    const rowOf = (id: string) => ({ ...this._effOf(id), entity: id }) as EntityRow | undefined;
    // an alarm's buttons: its modes (as Automatiske styringer chose them) and Frakobl. They stay a bar of their own,
    // so they get a name, an icon, text or both, and hiding a mode, but no place in the lanes
    const alarmKeys = (id: string) => {
      const so = this.hass!.states[id];
      if (kindOf(id, so) !== 'alarm') return [];
      const r = rowOf(id);
      if ((r?.show_controls ?? cc.show_controls) === false) return [];
      const ctls = (r?.controls ?? cc.controls) as string[] | undefined;
      const picked = ctls?.some((c) => c.startsWith('alarm_'));
      const f = Number(so.attributes.supported_features) || 0;
      const ms = AL_MODES.filter((m) => f & m.f && (!picked || ctls!.includes(`alarm_${m.id}`))).map((m) => `alarm_${m.id}`);
      return ms.length ? [...ms, 'alarm_disarm'] : [];
    };
    const tabs = ids.map((id) => ({ id, pieces: tiles ? this._pieces(id, rowOf(id)) : [], alarm: alarmKeys(id) })).filter((x) => x.pieces.length > 0 || x.alarm.length > 0).slice(0, 40);
    if (!tabs.length) return nothing;
    const tab = tabs.find((x) => x.id === this._blTab) ?? tabs[0];
    const id = tab.id;
    const so = this.hass.states[id];
    const kind = kindOf(id, so);
    const row = rowOf(id);
    const ri = rows.findIndex((r) => (r as EntityRow).entity === id);
    const mine = this._ownOf(id);
    // an alarm without lane pieces has only its looks: "Kun denne" means the entity keeps looks of its own
    const alOnly = !tab.pieces.length;
    const own = alOnly ? !!row?.button_look && Object.keys(row.button_look).some((k) => k.startsWith('alarm_')) : !!row?.button_rows?.length;
    // where the lines are now: the entity's own, its type's, an old order with spaces, or where the card puts them by itself
    const mcfg = { ...cc, ...(row?.buttons_order ? { buttons_order: row.buttons_order } : {}), ...(row?.media_compact !== undefined ? { media_compact: row.media_compact } : {}) } as CardConfig;
    const h = this.hass;
    const raw = rowsOf(mcfg, row ?? {}, kind);
    const devOf = (k: string) => (k.startsWith('dev:') ? k.slice(4) : '');
    const devsIn = (x: { pieces: { k: string }[] }) => x.pieces.map((p) => devOf(p.k)).filter(Boolean);
    const set = raw && rowsHere(h, raw, devsIn(tab));
    const auto = (k: string) => () => autoPlace(mcfg, kind, k, k.startsWith('dev:') ? 'devices' : undefined, row?.buttons_align);
    const keys = tab.pieces.map((p) => p.k);
    const base = set ?? [{}];
    const legacyOrder = !set && Array.isArray(mcfg.buttons_order) ? mcfg.buttons_order : [];
    const placed = keys.map((k, n) => {
      const [line, lane, j] = set ? placeIn(set, auto(k), k, k.startsWith('dev:') ? 'devices' : undefined) : [...auto(k)(), 100] as [number, Lane, number];
      const lo = legacyOrder.indexOf(k);
      return { k, line, lane, o: j < 100 ? j : lo >= 0 ? lo : 100 + n };
    });
    const nLines = Math.max(base.length, ...placed.map((p) => p.line + 1)) + this._blAdd;
    const lines: ButtonRow[] = Array.from({ length: nLines }, (_, i) => {
      const r: ButtonRow = {};
      for (const ln of LANES) r[ln] = placed.filter((p) => p.line === i && p.lane === ln).sort((a, b) => a.o - b.o).map((p) => p.k);
      return r;
    });
    // a button's own name and look, saved where the lines are saved: this entity, or the card
    const looks = (own ? row?.button_look : { ...Object.fromEntries(Object.entries((cc.button_look ?? {}) as Record<string, ButtonLook>).filter(([k]) => k.includes(':') || k.includes('_'))), ...(cc.button_look?.[kind] ?? {}) }) ?? {};
    const lookIn = (l: Record<string, ButtonLook>, k: string) => (devOf(k) ? devLook(h, l, devOf(k)) : l[k]);
    const shared = (k: string) => lookIn(looksOf(cc, {}, kind), k);
    // "Alle" shows and changes what goes for all of them. What this one has of its own is said below
    const lookAt = (k: string) => (own ? lookIn(looksOf(cc, row ?? {}, kind), k) : shared(k));
    // a device's button goes by its sort when the choice is for all. Two of the same sort on one device keep their own names
    const sortOf = (k: string) => { if (!devOf(k)) return k; const r = roleOf(h, devOf(k)); return keys.filter((x) => devOf(x) && roleOf(h, devOf(x)) === r).length > 1 ? k : r; };
    // a button with "show only if", its own or one that comes by itself: shown now or not, from the entity's state right now
    const btnSrc: CustomButton[] = Array.isArray(row?.buttons) ? row!.buttons! : cc.buttons ?? [];
    const btnOf = (k: string) => (k.startsWith('btn:') ? btnSrc[Number(k.slice(4))] : undefined);
    const condOf = (k: string): null | { now: boolean } => {
      const req = createRequire((btnOf(k) ?? lookAt(k))?.show_if);
      return req ? { now: req({ id, so, hass: this.hass! }) } : null;
    };
    // the same words on every chip: an eye when it is only shown sometimes, dimmed while it isn't
    const cndCls = (cd: ReturnType<typeof condOf>) => (cd ? (cd.now ? 'cnd' : 'cnd off') : '');
    const cndTip = (cd: ReturnType<typeof condOf>) => (cd ? ` · ${t(cd.now ? 'cw_now_shown' : 'cw_now_hidden')}` : '');
    const cndEye = (cd: ReturnType<typeof condOf>) => (cd ? (cd.now ? I.eye : I.eyeOff) : nothing);
    const label = (k: string) => { const p = tab.pieces.find((x) => x.k === k); const l = lookAt(k); return p && (l?.name || l?.icon) ? { ...p, label: l.name || p.label, icon: l.icon ? html`<ha-icon .icon=${l.icon}></ha-icon>` : p.icon } : p; };
    const whoOf = (k: string): Who => btnOf(k) ?? lookAt(k) ?? {};
    const setWho = (k: string, w: Who) => {
      const b = btnOf(k);
      const one = mine.save;
      if (b) {
        const l = btnSrc.map((x) => { if (x !== b) return x; const n: CustomButton = { ...x, ...w }; if (!n.for) delete n.for; if (!n.not_for) delete n.not_for; return n; });
        return Array.isArray(row?.buttons) ? one({ buttons: l }) : this._set({ buttons: l });
      }
      // a device's button: here alone, or on every entity of the type, which is the same choice as in "Hvem ser styringerne?"
      if (devOf(k)) {
        const l = row?.button_look?.[k];
        return own ? one({ button_look: withWho(row?.button_look, k, l ?? lookAt(k) ?? {}, w, limited(devWho(this.hass!, looksOf(cc, {}, kind), devOf(k)))) }) : this._putRole(kind, roleOf(this.hass!, devOf(k)), w);
      }
      if (own && row?.button_look?.[k]) return one({ button_look: withWho(row.button_look, k, row.button_look[k], w, limited(looksOf(cc, {}, kind)[k])) });
      setLook(k, w);
    };
    /** a group and its single buttons at once, where the looks of the entity or of its type are */
    const setWhos = (ws: Record<string, Who>) => {
      if (!own || !Object.keys(ws).some((k) => row?.button_look?.[k])) return setLooks(ws);
      mine.save({ button_look: Object.entries(ws).reduce((m, [k, w]) => withWho(m, k, lookAt(k) ?? {}, w, limited(looksOf(cc, {}, kind)[k]) || (k === SEEK && Array.isArray(w.not_for))), row!.button_look) });
    };
    const setLook = (k: string, patch: Partial<ButtonLook>) => setLooks({ [k]: patch });
    const setLooks = (patches: Record<string, Partial<ButtonLook>>) => {
      const next = { ...looks };
      for (const [k, patch] of Object.entries(patches)) {
        const key = own ? k : sortOf(k);
        const all = own ? shared(k) : undefined;
        const cur = { ...(own ? lookAt(k) : looks[key]), ...patch } as ButtonLook;
        if (!cur.for) delete cur.for;
        if (!cur.not_for) delete cur.not_for;
        // taken away here, though all the others have it: that has to be written
        if (!cur.name) { if (all?.name) cur.name = ''; else delete cur.name; }
        if (!cur.icon) { if (all?.icon) cur.icon = ''; else delete cur.icon; }
        if (!cur.show) { if (all?.show) cur.show = '' as ButtonLook['show']; else delete cur.show; }
        if (!cur.hidden) { if (all?.hidden) cur.hidden = false; else delete cur.hidden; }
        if (!cur.show_if?.length) { if (all?.show_if?.length) cur.show_if = []; else delete cur.show_if; }
        if (Object.keys(cur).length) next[key] = cur; else delete next[key];
        // chosen for all: an older choice of the same thing for one device's button gives way
        if (key !== k) for (const x of Object.keys(next)) if (devOf(x) && !isRole(x) && roleOf(h, devOf(x)) === key) {
          const o = Object.fromEntries(Object.entries(next[x]).filter(([f]) => !(f in patch))) as ButtonLook; if (Object.keys(o).length) next[x] = o; else delete next[x];
        }
      }
      const val = Object.keys(next).length ? next : undefined;
      if (own) mine.save({ button_look: val });
      else {
        // looks saved the older way, for every type at once, go to each type in the card, then this type gets its new ones
        const all = { ...(cc.button_look ?? {}) } as Record<string, any>;
        const flat = Object.keys(all).filter((k) => k.includes(':') || k.includes('_'));
        if (flat.length) {
          const old = Object.fromEntries(flat.map((k) => [k, all[k]]));
          flat.forEach((k) => delete all[k]);
          for (const kd of this._kinds()) if (kd !== kind) all[kd] = { ...old, ...(all[kd] ?? {}) };
        }
        if (val) all[kind] = val; else delete all[kind];
        this._set({ button_look: Object.keys(all).length ? (all as CardConfig['button_look']) : undefined });
      }
    };
    /** the lines as they are kept for all: a device's button by its sort, and the places of what only others of the type have */
    const forAll = (next: ButtonRow[]) => {
      const out = next.map((r) => Object.fromEntries(LANES.map((ln) => [ln, (r[ln] ?? []).map(sortOf)])) as ButtonRow);
      const has = new Set([...keys, ...out.flatMap((r) => LANES.flatMap((ln) => r[ln]!))]);
      (rowsOf(cc, {}, kind) ?? []).forEach((r, i) => LANES.forEach((ln) => (Array.isArray(r[ln]) ? r[ln]! : []).forEach((k, j) => {
        const s = devOf(k) && !isRole(k) && h.states[devOf(k)] ? roleOf(h, devOf(k)) : k;
        if (has.has(k) || has.has(s) || (k.startsWith('btn:') && !(cc.buttons ?? [])[Number(k.slice(4))])) return;
        has.add(s); while (out.length <= i) out.push({ left: [], center: [], right: [] }); out[i][ln]!.splice(j, 0, s);
      })));
      return out;
    };
    const save = (lines: ButtonRow[], scope = own ? 'one' : 'kind') => {
      const next = scope === 'kind' ? forAll(lines) : lines;
      this._blSel = null;
      this._blAdd = 0;
      // empty lines go, and empty lanes are left out
      const clean = next.filter((r) => LANES.some((ln) => r[ln]?.length)).map((r) => Object.fromEntries(LANES.filter((ln) => r[ln]?.length).map((ln) => [ln, r[ln]])) as ButtonRow);
      const patch: Partial<CardConfig> = {};
      // an old order with spaces is moved to lines for every type it served, so nothing else changes, and the old key goes
      const old = legacyRows(cc.buttons_order);
      if (old) {
        const layout = { ...(cc.button_layout ?? {}) };
        for (const k of this._kinds()) if (!layout[k]) layout[k] = old;
        patch.button_layout = layout;
        patch.buttons_order = undefined;
      }
      if (scope === 'one') mine.save({ button_rows: clean, buttons_order: undefined });
      else {
        patch.button_layout = { ...(patch.button_layout ?? cc.button_layout ?? {}), [kind]: clean };
      }
      if (Object.keys(patch).length) this._set(patch);
    };
    // take a piece out and put it at a lane, before another piece or at the end
    const move = (k: string, line: number, lane: Lane, before?: string) => {
      if (before === k) { this._blSel = null; this.requestUpdate(); return; }
      const next = lines.map((r) => Object.fromEntries(LANES.map((ln) => [ln, (r[ln] ?? []).filter((x) => x !== k)])) as ButtonRow);
      const l = next[line][lane]!;
      const at = before ? l.indexOf(before) : -1;
      l.splice(at < 0 ? l.length : at, 0, k);
      save(next);
    };
    const setScope = (s: string) => {
      if (s === (own ? 'one' : 'kind')) return;
      if (alOnly) {
        const rest = Object.fromEntries(Object.entries(row?.button_look ?? {}).filter(([k]) => !k.startsWith('alarm_')));
        const card = Object.fromEntries(Object.entries(looksOf(cc, {}, kind)).filter(([k]) => k.startsWith('alarm_')));
        const next = s === 'one' ? { ...rest, ...(Object.keys(card).length ? card : { alarm_disarm: {} }) } : rest;
        mine.save({ button_look: Object.keys(next).length ? (next as any) : undefined }); return;
      }
      if (s === 'one') save(lines, 'one');
      else mine.save({ button_rows: undefined });
    };
    const reset = () => {
      this._blSel = null;
      this._blAdd = 0;
      if (own) { mine.save({ button_rows: undefined, buttons_order: undefined }); return; }
      const layout = { ...(cc.button_layout ?? {}) };
      delete layout[kind];
      this._set({ button_layout: Object.keys(layout).length ? layout : undefined, buttons_order: legacyRows(cc.buttons_order) ? undefined : cc.buttons_order });
    };
    const custom = own || !!cc.button_layout?.[kind] || !!legacyRows(mcfg.buttons_order);
    const sel = this._blSel && (keys.includes(this._blSel) || tab.alarm.includes(this._blSel)) ? this._blSel : null;
    const alName = (k: string) => (k === 'alarm_disarm' ? t('al_disarm') : t('al_' + k.slice(6)));
    const alIcon = (k: string) => { const l = lookAt(k); return l?.show === 'text' ? nothing : l?.icon ? html`<ha-icon .icon=${l.icon}></ha-icon>` : k === 'alarm_disarm' ? I.unlock : (AL_ICON as any)[k.slice(6)]; };
    const drag = (e: DragEvent, k: string) => { e.dataTransfer?.setData('text/plain', k); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; this._blSel = null; };
    const drop = (e: DragEvent, line: number, lane: Lane, before?: string) => { e.preventDefault(); e.stopPropagation(); this.shadowRoot?.querySelectorAll('.bl .over').forEach((x) => x.classList.remove('over')); const k = e.dataTransfer?.getData('text/plain'); if (k && keys.includes(k)) move(k, line, lane, before); };
    const over = (e: DragEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).classList.add('over'); };
    const leave = (e: DragEvent) => (e.currentTarget as HTMLElement).classList.remove('over');
    const kindName = t('blk_' + kind);
    const plain = (i: string) => (h.states[i]?.attributes.friendly_name as string) || i;
    // two with the same name are told apart by their rooms
    const name = (i: string) => { const room = areaName(h, i); return room && tabs.some((x) => x.id !== i && plain(x.id) === plain(i)) ? `${plain(i)} · ${room}` : plain(i); };
    // what one has of its own, though the rest of the type share it
    const same = (a: unknown, b: unknown) => { const f = (l: any) => JSON.stringify(Object.entries(l ?? {}).filter(([, v]) => v && !(Array.isArray(v) && !v.length)).sort(([x], [y]) => (x < y ? -1 : 1))); return f(a) === f(b); };
    const differs = (x: { id: string; pieces: { k: string }[] }) => {
      const r = rowOf(x.id) ?? ({} as EntityRow); const k = kindOf(x.id, h.states[x.id]); const all = looksOf(cc, {}, k); const its = looksOf(cc, r, k);
      return x.pieces.map((p) => p.k).filter((p) => (p.startsWith('btn:') ? Array.isArray(r.buttons) && !!cc.buttons?.length : [p, ...(PARTS[p] ?? [])].some((q) => !same(lookIn(its, q), lookIn(all, q)))));
    };
    const ownRows = (i: string) => !!rowOf(i)?.button_rows?.length;
    const its = own ? [] : differs(tab);
    const pieceName = (k: string) => label(k)?.label ?? k;
    const itsKeys = its.flatMap((k) => [k, ...(PARTS[k] ?? []), ...(devOf(k) ? [roleOf(h, devOf(k))] : [])]);
    const canFollow = itsKeys.some((k) => mine.e.button_look?.[k]);
    const follow = () => mine.save({ button_look: (() => { const l = Object.fromEntries(Object.entries(mine.e.button_look ?? {}).filter(([k]) => !itsKeys.includes(k))); return Object.keys(l).length ? l : undefined; })() });
    // older choices for one device's button, made while "Alle" was chosen: the others never got them
    const others = own ? [] : tabs.filter((x) => x.id !== id && kindOf(x.id, h.states[x.id]) === kind && !ownRows(x.id));
    const cardLooks = looksOf(cc, {}, kind);
    const mixed = keys.filter((k) => devOf(k) && sortOf(k) !== k && others.some((x) => devsIn(x).some((d) => {
      if (roleOf(h, d) !== sortOf(k)) return false;
      if (!same(devLook(h, cardLooks, d), devLook(h, cardLooks, devOf(k)))) return true;
      if (!raw) return false;
      const a = placeIn(set!, auto(k), k, 'devices'); const b = placeIn(rowsHere(h, raw, devsIn(x)), auto(`dev:${d}`), `dev:${d}`, 'devices');
      return a[0] !== b[0] || a[1] !== b[1];
    })));
    const alike = () => {
      const all = { ...(cc.button_look ?? {}) } as Record<string, any>; const l = { ...(all[kind] ?? {}) } as Record<string, ButtonLook>;
      for (const k of mixed) {
        const s = sortOf(k); const look = shared(k);
        for (const x of Object.keys(l)) if (devOf(x) && !isRole(x) && roleOf(h, devOf(x)) === s) delete l[x];
        if (look && Object.keys(look).length) l[s] = look; else delete l[s];
      }
      if (Object.keys(l).length) all[kind] = l; else delete all[kind];
      this._set({ button_look: Object.keys(all).length ? (all as CardConfig['button_look']) : undefined, ...(cc.button_layout?.[kind] ? { button_layout: { ...cc.button_layout, [kind]: forAll(lines) } } : {}) });
    };
    // what is chosen here is about this entity only: a scope of its own, or no other of the type in the card
    const oneHere = own || tabs.filter((x) => kindOf(x.id, h.states[x.id]) === kind).length < 2;
    /** "show only if" for a button that comes by itself. For all of a type each one is asked about itself, so no entity is named */
    const showIf = (k: string) => html`<div class="sub-h">${t('eb_show_if')}</div>
      ${this._rulesEditor(`bl-${id}-${k}`, lookAt(k)?.show_if ?? [], (r) => setLook(k, { show_if: r }), t('ed_where'), t('eb_add_show_if'), { field: 'state', operator: 'is', value: '' }, oneHere ? id : undefined)}`;
    return html`<div class="field mt bl"><label>${t('bl_title')}<small>${t('bl_d')}</small></label>
      ${tabs.length > 1 ? html`<div class="bltabs">${tabs.map((x) => html`<button class=${x.id === id ? 'on' : ''} @click=${() => { this._blTab = x.id; this._blSel = null; this._blAdd = 0; this.requestUpdate(); }}><ha-state-icon .hass=${this.hass} .stateObj=${this.hass!.states[x.id]}></ha-state-icon><span>${name(x.id)}</span>${ownRows(x.id) || differs(x).length ? html`<i class="blown" title=${t('bl_has_own')}></i>` : nothing}</button>`)}</div>` : nothing}
      <div class="blscope">${this._segv(own ? 'one' : 'kind', [['one', t('bl_one')], ['kind', fill(t('bl_kind'), kindName)]], setScope)}</div>
      <div class="blcard ${sel ? 'picking' : ''}">
        <div class="blhead"><ha-state-icon .hass=${this.hass} .stateObj=${so}></ha-state-icon><b>${oneHere || alOnly ? name(id) : fill(t('bl_kind'), kindName)}</b></div>
        ${tab.alarm.length ? html`<div class="blline blal">${tab.alarm.map((k) => { const cd = k === 'alarm_disarm' ? null : condOf(k); return html`<span class="blchip ${sel === k ? 'sel' : ''} ${lookAt(k)?.hidden ? 'hid' : ''} ${cndCls(cd)}" title=${`${alName(k)}${cndTip(cd)}`}
            @click=${(e: Event) => { e.stopPropagation(); this._blSel = sel === k ? null : k; this.requestUpdate(); }}>${alIcon(k)}<span>${lookAt(k)?.name || alName(k)}</span>${cndEye(cd)}${this._mark(whoOf(k))}</span>`; })}</div>` : nothing}
        ${!tab.pieces.length ? nothing : lines.map((r, i) => html`<div class="blline">${LANES.map((ln) => html`<div class="bllane l-${ln}" @dragover=${over} @dragleave=${leave} @drop=${(e: DragEvent) => drop(e, i, ln)}
            @click=${() => { if (sel) move(sel, i, ln); }}>
            <span class="blname">${t('bl_' + ln)}</span>
            ${(r[ln] ?? []).map((k) => { const p = label(k)!; const cd = condOf(k); return html`<span class="blchip ${k.startsWith('btn:') ? 'own' : ''} ${sel === k ? 'sel' : ''} ${lookAt(k)?.hidden ? 'hid' : ''} ${cndCls(cd)}" draggable="true" title=${`${p.label} · ${p.tag}${cndTip(cd)}`}
              @dragstart=${(e: DragEvent) => drag(e, k)} @dragend=${() => this.shadowRoot?.querySelectorAll('.bl .over').forEach((x) => x.classList.remove('over'))} @dragover=${over} @dragleave=${leave} @drop=${(e: DragEvent) => drop(e, i, ln, k)}
              @click=${(e: Event) => { e.stopPropagation(); this._blSel = sel === k ? null : k; this.requestUpdate(); }}>${p.icon}<span>${p.label}</span>${cndEye(cd)}${this._mark(whoOf(k))}</span>`; })}
          </div>`)}</div>`)}
      </div>
      ${its.length ? html`<p class="hint blsay"><b>${name(id)}</b> ${fill(t('bl_own'), its.map(pieceName).join(', '))} ${canFollow ? html`<button class="link" @click=${follow}>${t('bl_follow')}</button>` : nothing}</p>` : nothing}
      ${mixed.length ? html`<p class="hint blsay">${fill(t('bl_mix'), mixed.map(pieceName).join(', '))} <button class="link" @click=${alike}>${t('bl_alike')}</button></p>` : nothing}
      ${sel && sel.startsWith('alarm_') ? (() => {
        const lk = lookAt(sel) ?? {};
        const dis = sel === 'alarm_disarm';
        return html`<div class="bllook">
          <div class="blltop">${alIcon(sel)}<b>${lk.name || alName(sel)}</b><small>${t('k_alarm')}</small></div>
          ${dis ? nothing : html`${flick(t('bl_hide'), t('bl_al_hide_d'), !!lk.hidden, (v) => setLook(sel, { hidden: v || undefined }))}${lk.hidden ? nothing : this._who(lk, (w) => setWho(sel, w))}`}
          <div class="bltwo"><div class="field"><label>${t('bl_name')}</label><input class="txt" .value=${lk.name ?? ''} placeholder=${alName(sel)}
            @change=${(e: Event) => setLook(sel, { name: (e.target as HTMLInputElement).value.trim() || undefined })} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></div>
            <div class="field"><label>${t('bl_icon')}</label><curio-icon-pick .hass=${this.hass} .value=${lk.icon ?? ''} align-right @value-changed=${(ev: CustomEvent) => { ev.stopPropagation(); setLook(sel, { icon: ev.detail.value || undefined }); }}></curio-icon-pick></div></div>
          <div class="field"><label>${t('bl_show')}</label>${this._segv(lk.show === 'text' ? 'text' : '', [['', t('bl_show_both')], ['text', t('bl_show_text')]], (v) => setLook(sel, { show: (v || undefined) as ButtonLook['show'] }))}</div>
          ${(() => { const me = (lk.name || alName(sel)).trim().toLowerCase(); const twin = tab.alarm.find((k) => k !== sel && (lookAt(k)?.name || alName(k)).trim().toLowerCase() === me); return twin ? html`<small class="blnote warn">${fill(t('bl_al_same'), lk.name || alName(sel))}</small>` : nothing; })()}
          <small class="blnote">${t(dis ? 'bl_al_dis_d' : 'bl_al_d')}</small>
          ${dis || lk.hidden ? nothing : showIf(sel)}
        </div>`;
      })() : sel ? (() => {
        const p = tab.pieces.find((x) => x.k === sel)!;
        const lk = lookAt(sel) ?? {};
        // a name and an icon fit buttons and chips; a group of buttons (play, open/stop/close ...) has neither
        const btn = sel.startsWith('btn:') || sel.startsWith('dev:') || NAMED.has(sel);
        // its place in its lane: one step earlier or later
        const li = lines.findIndex((r) => LANES.some((ln) => r[ln]?.includes(sel)));
        const lane = LANES.find((ln) => lines[li]?.[ln]?.includes(sel))!;
        const lst = lines[li]?.[lane] ?? [];
        const at = lst.indexOf(sel);
        const step = (d: number) => { const next = lines.map((r) => ({ ...r, [lane]: [...(r[lane] ?? [])] })) as ButtonRow[]; const l = next[li][lane]!; [l[at], l[at + d]] = [l[at + d], l[at]]; const keep = sel; save(next); this._blSel = keep; };
        return html`<div class="bllook">
          <div class="blltop">${lk.icon ? html`<ha-icon .icon=${lk.icon}></ha-icon>` : p.icon}<b>${lk.name || p.label}</b><small>${p.tag}</small>${lst.length > 1 ? html`<button class="gx l" ?disabled=${at <= 0} aria-label=${t('bl_earlier')} title=${t('bl_earlier')} @click=${() => step(-1)}>${I.chev}</button><button class="gx r" ?disabled=${at >= lst.length - 1} aria-label=${t('bl_later')} title=${t('bl_later')} @click=${() => step(1)}>${I.chev}</button>` : nothing}<button class="gx" aria-label=${t('close')} @click=${() => { this._blSel = null; this.requestUpdate(); }}>${I.x}</button></div>
          ${flick(t('bl_hide'), t('bl_hide_d'), !!lk.hidden, (v) => setLook(sel, { hidden: v || undefined }))}
          ${lk.hidden ? nothing : html`${this._who(whoOf(sel), (w) => setWho(sel, w))}${this._whoParts(sel, (p) => !PART_FEAT[p] || !!(feat(so) & PART_FEAT[p]), (p) => lookAt(p) ?? {}, setWhos, this._skipsSecs([so]), !own || !whoSet(looksOf(cc, {}, kind)[SEEK]))}${own ? this._whoFrom(kind, [sel, ...(PARTS[sel] ?? [])], mine.e.button_look, mine.inh.button_look, () => mine.save({ button_look: dropWho(mine.e.button_look, [sel, ...(PARTS[sel] ?? [])]) })) : nothing}`}
          ${(() => {
            const b = btnOf(sel); const cd = condOf(sel);
            if (!b || !cd) return nothing;
            const bi = Number(sel.slice(4));
            const fromRow = Array.isArray(row?.buttons);
            const nowVal = (() => { try { return this.hass!.formatEntityState?.(so) ?? so.state; } catch { return so.state; } })();
            const edit = () => {
              if (fromRow && ri >= 0) { this._step = 'content'; this._openRow = `${ri}:${id}`; this._openBtn = `r-${id}-b-${bi}`; }
              else if (fromRow) { this._step = 'content'; this._src = 'rule'; this._fd = id; this._openBtn = `fd-${id}-b-${bi}`; }
              else this._openBtn = `card-${bi}`;
              this.updateComplete.then(() => this.renderRoot.querySelector('.bcard.open')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
            };
            return html`<div class="blcond ${cd.now ? '' : 'off'}">${cd.now ? I.eye : I.eyeOff}<div><b>${t(cd.now ? 'cw_now_shown' : 'cw_now_hidden')}</b>
              <small>${fill(t('cw_only_when'), this._ruleWords(b.show_if, id))}${cd.now ? '' : ` ${fill(t('cw_state_now'), nowVal)}`}</small>
              <button class="link" @click=${edit}>${t('cw_edit')}</button></div></div>`;
          })()}
          ${btn ? html`<div class="bltwo"><div class="field"><label>${t('bl_name')}</label><input class="txt" .value=${lk.name ?? ''} placeholder=${p.label}
            @change=${(e: Event) => setLook(sel, { name: (e.target as HTMLInputElement).value.trim() || undefined })} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></div>
            <div class="field"><label>${t('bl_icon')}</label><curio-icon-pick .hass=${this.hass} .value=${lk.icon ?? ''} align-right @value-changed=${(ev: CustomEvent) => { ev.stopPropagation(); setLook(sel, { icon: ev.detail.value || undefined }); }}></curio-icon-pick></div></div>
            ${NAMED.has(sel) ? html`<small class="blnote">${t('bl_name_chip')}</small>` : nothing}` : nothing}
          <div class="field"><label>${t('bl_show')}</label>${this._segv(lk.show ?? '', [['', t('bl_show_auto')], ['both', t('bl_show_both')], ['icon', t('bl_show_icon')], ['text', t('bl_show_text')]], (v) => setLook(sel, { show: (v || undefined) as ButtonLook['show'] }))}</div>
          ${btnOf(sel) || lk.hidden ? nothing : showIf(sel)}
        </div>`;
      })() : nothing}
      <div class="orow">${alOnly ? nothing : html`<button class="link" @click=${() => { this._blAdd++; this.requestUpdate(); }}>+ ${t('bl_line')}</button>`}
        ${custom ? html`<button class="link" @click=${reset}>${t('bl_reset')}</button>` : nothing}
        <small class="blhint">${sel ? t('bl_pick') : t('bl_hint')}</small></div>
    </div>`;
  }

  /** "show only if" in plain words, for a button's panel: "the state is at most 0 d", with and / or between the parts.
      Values are written the way Home Assistant shows them (on is "Tændt", 0 gets its unit) when the entity is known. */
  private _ruleWords(rules: Rule[] | undefined, ownId: string): string {
    const t = this.t, h = this.hass!;
    const fmt = (id: string | undefined, v: string) => {
      const so = id ? h.states[id] : undefined;
      try { if (so && h.formatEntityState) return h.formatEntityState(so, v); } catch { /* old HA */ }
      return v;
    };
    const nameOf = (id: string) => (h.states[id]?.attributes.friendly_name as string) || id;
    const cond = (c: Condition) => {
      const targets = c.entity ? splitList(c.entity) : [];
      const one = targets.length === 1 && !targets[0].includes('*') ? targets[0] : undefined;
      const valId = c.field === 'state' ? (c.entity ? one : ownId) : undefined;
      const raw = String(c.value ?? '').trim();
      const vs = splitList(raw).map((x) => fmt(valId, x));
      const val = c.operator === 'in' || c.operator === 'not_in' ? (vs.length > 1 ? `${vs.slice(0, -1).join(', ')} ${t('sn_or')} ${vs[vs.length - 1]}` : vs.join('')) : fmt(valId, raw);
      const ms = parseFor(c.for);
      const dur = ms ? ` ${t('du_for')} ${forWords(ms, t)}` : '';
      let who = c.field === 'attribute' ? fill(t('cw_attribute'), c.attribute ?? '') : t('cw_' + c.field, t('f_' + c.field));
      if (targets.length) {
        const list = targets.map((x) => (x.includes('*') ? x : nameOf(x))).join(', ');
        const mode = c.match === 'all' || c.match === 'none' ? c.match : 'any';
        who += ` ${t('cw_on')} ${one && mode === 'any' ? list : `${t('m_' + mode)} ${list}`}`;
      }
      return `${who} ${t(OPERATOR_BY_ID[c.operator] ? 'so_' + c.operator : 'o_' + c.operator)} ${val}${dur}`;
    };
    return cleanRules(rules).map((conds) => conds.map(cond).join(` ${t('ed_and_word')} `)).join(t('cw_or'));
  }

  /** the device's numbers (bass, a delay, a sensitivity ...) to show on the item as buttons with their value, or its switches as
      buttons that are lit while on. Only where the item has a device with some and shows buttons; none chosen means none shown */
  private _devNumbers(e: EntityOverrides & { entity?: string }, set: (p: any) => void, layout: string, key: 'device_numbers' | 'device_switches' = 'device_numbers') {
    const t = this.t, h = this.hass;
    if (!h || !e.entity || !h.states[e.entity] || layout === 'chips' || e.hide_buttons) return nothing;
    const sw = key === 'device_switches', saved = e[key];
    // a switch that comes by itself with the device's buttons is not offered here too
    const auto = sw && (e.device_controls ?? this._config?.device_controls) ? deviceSiblings(h, e.entity) : [];
    const all = (sw ? deviceSwitches : deviceNumbers)(h, e.entity).filter((x) => !auto.includes(x));
    const chosen = (Array.isArray(saved) ? saved : []).filter((x) => typeof x === 'string');
    const gone = chosen.filter((x) => !all.includes(x) && !auto.includes(x));
    if (!all.length && !gone.length) return nothing;
    const val = (id: string) => { const so = h.states[id]; if (!so) return ''; try { return h.formatEntityState ? h.formatEntityState(so) : so.state; } catch { return so.state; } };
    const flip = (id: string) => { const next = chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]; set({ [key]: next.length ? next : undefined }); };
    return html`<div class="field mt"><label>${t(sw ? 'ds_title' : 'dn_title')}<small>${t(sw ? 'ds_d' : 'dn_d')}</small></label>
      <div class="dnpick">${[...all, ...gone].map((id) => html`<button class="${chosen.includes(id) ? 'on' : ''} ${gone.includes(id) ? 'gone' : ''}" aria-pressed=${chosen.includes(id) ? 'true' : 'false'} title=${id} @click=${() => flip(id)}>
        ${h.states[id] ? html`<ha-state-icon .hass=${h} .stateObj=${h.states[id]}></ha-state-icon>` : nothing}<span>${h.states[id] ? shortName(h, id) : id}</span><b>${val(id)}</b></button>`)}</div></div>`;
  }

  /* Colour rules as sentences: "Når [conditions], så [colour] [animation] [speed] på [what]". The first rule that
     matches decides, so they can be moved up and down. A rule may animate without a colour. Under each
     rule: what it matches on the card right now. */
  private _crPick: string | null = null;
  /* Why a rule is not met right now, in words: the first condition that fails. "S8 MaxV Ultra er I dock",
     "ingen af de 3 i media_player.* passer", "vacuum.x findes ikke", or that the time has not passed yet. */
  private _why(conds: Condition[], id: string, own: boolean): string {
    const h = this.hass!, t = this.t, nm = this._namer();
    const list = cleanRules([{ conditions: conds }])[0] ?? [];
    for (const c of list) {
      const ctx = { id, so: h.states[id], hass: h };
      if (c.entity === undefined && !own) continue;
      if (condMatches(c, ctx)) continue;
      const tg = targetsOf(c);
      const ids = c.entity === undefined ? [id] : [...new Set(tg.flatMap((x) => resolveTarget(x, h)))];
      const pat = tg.join(', ');
      if (!ids.length) return fill(t('wy_missing'), pat);
      const noTime = { ...c, for: undefined };
      const cur = (eid: string) => {
        const so = h.states[eid];
        if (c.field === 'state') { try { return h.formatEntityState ? h.formatEntityState(so) : so.state; } catch { return so.state; } }
        const f = FIELD_BY_ID[c.field];
        const v = f ? f.get({ id: eid, so, hass: h }, c) : [];
        const a = (Array.isArray(v) ? v : [v]).filter((x) => x !== undefined && x !== null && x !== '').map((x) => (c.field === 'domain' ? domainName(h, t, String(x)) : c.field === 'device_class' ? dcWord(h, String(x), eid.split('.')[0]) : c.field === 'attribute' ? attrWord(h, c.attribute, String(x), [eid]) : regWord(h, c.field, String(x))));
        return a.length ? a.join(', ') : '–';
      };
      const say = (eid: string) => (c.field === 'state' ? `${nm(eid)} ${t('wy_is')} ${cur(eid)}` : `${t('fd_' + c.field)}${c.field === 'attribute' && c.attribute ? ` ${c.attribute}` : ''} ${t('sn_of')} ${nm(eid)} ${t('wy_is')} ${cur(eid)}`);
      const single = ids.length === 1 && (c.entity === undefined || (tg.length === 1 && !isWild(tg[0])));
      if (single) {
        const m = c.match === 'none' ? !condMatches({ ...noTime, match: 'any' }, ctx) : condMatches(noTime, ctx);
        if (m && parseFor(c.for)) return fill(t('wy_wait'), nm(ids[0])).replace('{t}', forWords(parseFor(c.for)!, t));
        return say(ids[0]);
      }
      const hit = ids.filter((x) => condMatches({ ...c, entity: undefined, match: undefined }, { id: x, so: h.states[x], hass: h })).length;
      const mode = c.match === 'all' || c.match === 'none' ? c.match : 'any';
      return mode === 'any' ? fill(t('wy_none_of'), ids.length).replace('{p}', pat) : mode === 'all' ? fill(t('wy_not_all'), ids.length - hit).replace('{m}', String(ids.length)).replace('{p}', pat) : fill(t('wy_some'), hit).replace('{m}', String(ids.length)).replace('{p}', pat);
    }
    return '';
  }

  /* the names the card itself shows (an entity row's name, customize, name_mode), so "Rammer nu" and the found list
     use the same words as the card. What the card doesn't show right now gets its Home Assistant name */
  private _names?: { cfg: unknown; hass: unknown; map: Map<string, string> };
  private _namer() {
    const h = this.hass!;
    const cfg = this._config;
    if (!this._names || this._names.cfg !== cfg || this._names.hass !== h) {
      const map = new Map<string, string>();
      try {
        if (cfg) for (const r of createItemSource(cfg as CardConfig)(h, this.t, h.locale?.language ?? h.language ?? 'en').rows) { const it = r as any; if (!it.section && it.so && it.name && !map.has(it.so.entity_id)) map.set(it.so.entity_id, it.name); }
      } catch { /* the names fall back to Home Assistant's */ }
      // what the card hides right now still has the name written for it on the card
      for (const r of (cfg?.entities ?? []) as (string | EntityRow)[]) if (r && typeof r === 'object' && r.entity && r.name && !map.has(r.entity)) map.set(r.entity, r.name);
      for (const c of (cfg?.customize ?? []) as Customize[]) if (c && (c as any).name) for (const id of Object.keys(h.states)) if (!map.has(id) && customizeMatches(c, id, h)) map.set(id, (c as any).name);
      this._names = { cfg, hass: h, map };
    }
    const m = this._names.map;
    return (id: string) => m.get(id) || (h.states[id]?.attributes.friendly_name as string) || id;
  }

  /* ready-made rules under "+ farveregel": each says how many it hits now in this card, and is an ordinary rule once added */
  private _presets(rules: ColorRule[], set: (r: ColorRule[]) => void, ids: string[]) {
    const t = this.t;
    const h = this.hass;
    const have = new Set(rules.map((r) => JSON.stringify(r.conditions)));
    const list = COLOR_PRESETS.filter((p) => !have.has(JSON.stringify(p.rule.conditions)));
    if (!list.length) return nothing;
    const hits = (r: ColorRule) => (h ? ids.filter((id) => h.states[id] && r.conditions.every((c) => condMatches(c, { id, so: h.states[id], hass: h }))).length : 0);
    return html`<div class="presets"><span class="lbl">${t('pr_title')}</span>${list.map((p) => {
      const n = hits(p.rule);
      return html`<button class="pre" title=${t('pr_' + p.id + '_d')} @click=${() => set([...rules, JSON.parse(JSON.stringify(p.rule))])}><span class="pdot" style="background:${p.rule.color}"></span>${t('pr_' + p.id)}${n ? html`<small>${n}</small>` : nothing}</button>`;
    })}</div>`;
  }

  private _colorRules(key = 'cr', rules: ColorRule[] = (this._config?.color_rules ?? []) as ColorRule[], set: (r: ColorRule[]) => void = (r) => this._set({ color_rules: r }), label = true, ownId?: string) {
    const t = this.t;
    const h = this.hass;
    const upd = (i: number, p: Partial<ColorRule>) => set(rules.map((r, k) => (k === i ? { ...r, ...p } : r)));
    const move = (i: number, d: number) => { const l = [...rules]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; set(l); };
    const ANIMS = ['', 'pulse', 'blink', 'glow', 'spin'];
    const ids = h ? (ownId ? [ownId] : this._allIds()) : [];
    const hits = (r: ColorRule) => {
      if (!h || !r.conditions.length || !r.conditions.every(condComplete)) return nothing;
      const found = ids.filter((id) => h.states[id] && r.conditions.every((c) => condMatches(c, { id, so: h.states[id], hass: h })));
      const nm = this._namer();
      return html`<div class="snow">${found.length ? html`${t('sn_hits')}: ${found.slice(0, 6).map((id) => html`<span class="hitc">${nm(id)}</span>`)}${found.length > 6 ? ` +${found.length - 6}` : ''}` : t('sn_hits_none')}</div>`;
    };
    const swatch = (c?: string) => (c ? cssColor(c) : 'transparent');
    return html`<div class="field cr">${label ? html`<label>${t('ed_color_rules')}<small>${t('ed_color_rules_d')}${rules.length > 1 ? `. ${t('sn_first_wins')}` : ''}</small></label>` : nothing}
      ${rules.length ? this._rawSwitch() : nothing}
      ${rules.map((r, i) => {
        const pid = `${key}-${i}`;
        const anims: [string, string][] = ANIMS.map((a) => [a, t('a_' + (a || 'none'))]);
        if (r.animation && !ANIMS.includes(r.animation)) anims.unshift([r.animation, `${r.animation} ⚠`]);
        return html`<div class="rule crow"><span class="rtools">
          <button class="xs" ?disabled=${i === 0} title=${t('sn_up')} aria-label=${t('sn_up')} @click=${() => move(i, -1)}>${I.up}</button>
          <button class="xs" ?disabled=${i === rules.length - 1} title=${t('sn_down')} aria-label=${t('sn_down')} @click=${() => move(i, 1)}>${I.down}</button>
          <button class="xs" title=${t('sn_dup')} aria-label=${t('sn_dup')} @click=${() => set([...rules.slice(0, i + 1), JSON.parse(JSON.stringify(r)), ...rules.slice(i + 1)])}>${I.copy}</button>
          ${clipGet()?.kind === 'color' ? this._pasteBtn(() => { const d = clipTake<ColorRule>('color'); if (!d) return; this._crPick = null; set(putUnder(rules, i, d)); }) : nothing}
          <span class="rclip">${this._clipBtn('color', `${key}-c${i}`, () => r, () => t('clip_color_n').replace('{n}', String(i + 1)) + (r.conditions[0]?.value !== undefined && r.conditions[0]?.value !== '' ? ` · ${r.conditions[0].value}` : ''))}</span>
          <button class="rdel" title=${t('ed_remove_rule')} @click=${() => set(rules.filter((_, k) => k !== i))}>${I.x}</button></span>
          <span class="lbl">${t('ed_when')}</span>
          ${r.conditions.map((c, ci) => this._cond(`${key}${i}`, (x) => set(x as ColorRule[]), i, ci, c, rules as unknown as Rule[], ownId))}
          <span class="addrow"><button class="addc" @click=${() => upd(i, { conditions: [...r.conditions, { field: 'state', operator: 'is', value: '' }] })}>${t('ed_and')}</button>
          <button class="addc" @click=${() => upd(i, { conditions: [...r.conditions, { field: 'state', operator: 'is', value: '', entity: '', match: 'any' } as Condition] })}>${t('ed_and_other')}</button></span>
          <span class="then"><span class="lbl">${t('cr_then')}</span>
            <button class="tok sc" aria-expanded=${this._crPick === pid ? 'true' : 'false'} @click=${() => (this._crPick = this._crPick === pid ? null : pid)}><i class="scw ${r.color ? '' : 'none'}" style="--c:${swatch(r.color)}"></i>${r.color ? (r.color.startsWith('#') || r.color.includes('(') ? t('cr_color') : this._rawVals || !HA_COLOR_NAMES.includes(r.color.trim()) && r.color.trim() !== 'accent' ? r.color : t('col_' + r.color.trim())) : t('cr_nocolor')}</button>
            ${this._dd(`${key}a-${i}`, r.animation ?? '', anims, (v) => upd(i, { animation: (v || undefined) as any, speed: v ? r.speed : undefined }), 'tok so')}
            ${r.animation ? this._dd(`${key}s-${i}`, r.speed ?? 'normal', [['slow', t('sp_slow')], ['normal', t('sp_normal')], ['fast', t('sp_fast')]], (v) => upd(i, { speed: v === 'normal' ? undefined : v as any }), 'tok so') : nothing}
            <span class="keep"><span class="lbl">${t('cr_on')}</span>
            ${this._dd(`${key}f-${i}`, r.affects ?? 'all', [['all', t('af_all')], ['icon', t('af_icon')], ['indicator', t('af_indicator')]], (v) => upd(i, { affects: v === 'all' ? undefined : v as any }), 'tok so')}</span></span>
          ${this._crPick === pid ? html`<div class="crpick">${this._swatches(r.color, (v) => upd(i, { color: v || undefined }))}</div>` : nothing}
          ${!r.color && !r.animation ? html`<div class="snote warn">${t('cr_needs')}</div>` : hits(r)}
        </div>`;
      })}
      ${this._clipBar('color', (d: ColorRule) => set([...rules, d]))}
      <div class="adds"><button @click=${() => set([...rules, { conditions: [{ field: 'state', operator: 'lt', value: '' }], color: '#ff6b5e' }])}>${t('ed_add_color_rule')}</button></div>
      ${this._presets(rules, set, ids)}
    </div>`;
  }

  private _grpSel: string | null = null;

  /* The groups an automatic grouping makes: chips to drag, or tap one and move it with the arrows. Untouched, they go by
     name and Andet is last. A tapped group also gets this card's own name, icon or hidden; that is stored by the group's
     id (area, floor, device ...), never by its name, so it survives a rename in Home Assistant and works in every language.
     Nothing in Home Assistant is ever changed. One list per grouping, like the order. */
  private _groupOrder(gb: string) {
    const t = this.t;
    if (!this.hass) return nothing;
    const seen = new Map<string, string>();
    const cnt = new Map<string, number>();
    for (const id of this._allIds()) {
      const so = this.hass.states[id];
      if (!so) continue;
      const [k, l] = groupOf({ id, domain: id.split('.')[0], so }, gb, this.hass, t);
      if (!seen.has(k)) seen.set(k, l);
      cnt.set(k, (cnt.get(k) ?? 0) + 1);
    }
    const looks = this._config?.group_look?.[gb] ?? {};
    // a group with own settings stays in the list, also when nothing is in it right now, so it can be brought back
    for (const k of Object.keys(looks)) if (!seen.has(k)) seen.set(k, groupLabel(gb, k, this.hass, t));
    if (!seen.size || (seen.size === 1 && !Object.keys(looks).length && seen.has('~'))) return nothing;
    const order = this._config?.group_order?.[gb];
    const list = sortGroups([...seen].map(([key, label]) => ({ key, label })), order, new Intl.Collator(this.hass.locale?.language ?? this.hass.language, { numeric: true, sensitivity: 'base' }));
    const save = (keys: string[] | undefined) => {
      const all = { ...(this._config?.group_order ?? {}) };
      if (keys) all[gb] = keys; else delete all[gb];
      this._set({ group_order: Object.keys(all).length ? all : undefined });
    };
    const setLook = (k: string, p: GroupLook) => {
      const mine = { ...(looks[k] ?? {}), ...p };
      (Object.keys(mine) as (keyof GroupLook)[]).forEach((x) => mine[x] === undefined && delete mine[x]);
      const g = { ...looks };
      if (Object.keys(mine).length) g[k] = mine; else delete g[k];
      const all = { ...(this._config?.group_look ?? {}) };
      if (Object.keys(g).length) all[gb] = g; else delete all[gb];
      this._set({ group_look: Object.keys(all).length ? all : undefined });
    };
    const keys = list.map((g) => g.key).filter((k) => k !== '~');
    const move = (k: string, to: number) => { const l = keys.filter((x) => x !== k); l.splice(Math.max(0, Math.min(to, l.length)), 0, k); save(l); };
    const sel = this._grpSel && seen.has(this._grpSel) ? this._grpSel : null;
    const at = sel ? keys.indexOf(sel) : -1;
    const shown = (k: string) => looks[k]?.name?.trim() || seen.get(k) || k;
    const lk = sel ? looks[sel] ?? {} : {};
    const n = sel ? cnt.get(sel) ?? 0 : 0;
    const twin = sel && !lk.hidden ? list.find((g) => g.key !== sel && !looks[g.key]?.hidden && shown(g.key).toLowerCase() === shown(sel).toLowerCase()) : undefined;
    let num = 0;
    return html`<div class="field mt"><label>${t('go_title')}<small>${t('go_d2')}</small></label>
      <div class="grpord">${list.map((g) => {
        const k = g.key; const fixed = k === '~'; const l = looks[k] ?? {};
        return html`<span class="blchip ${sel === k ? 'sel' : ''} ${l.hidden ? 'hid' : ''} ${l.name || l.icon ? 'own' : ''}" draggable=${fixed ? 'false' : 'true'}
          @dragstart=${(e: DragEvent) => { if (fixed) { e.preventDefault(); return; } e.dataTransfer?.setData('text/plain', k); this._grpSel = null; }}
          @dragover=${(e: DragEvent) => { if (fixed) return; e.preventDefault(); (e.currentTarget as HTMLElement).classList.add('over'); }}
          @dragleave=${(e: DragEvent) => (e.currentTarget as HTMLElement).classList.remove('over')}
          @drop=${(e: DragEvent) => { e.preventDefault(); this.shadowRoot?.querySelectorAll('.grpord .over').forEach((x) => x.classList.remove('over')); const d = e.dataTransfer?.getData('text/plain'); if (d && keys.includes(d) && d !== k && !fixed) move(d, keys.filter((x) => x !== d).indexOf(k)); }}
          @click=${() => { this._grpSel = sel === k ? null : k; this.requestUpdate(); }}>${fixed ? nothing : html`<b class="gon">${++num}</b>`}${l.icon ? html`<ha-icon .icon=${l.icon}></ha-icon>` : nothing}<span>${shown(k)}</span>${this._mark(l)}</span>`;
      })}</div>
      ${sel ? html`<div class="bllook">
          <div class="blltop">${lk.icon ? html`<ha-icon .icon=${lk.icon}></ha-icon>` : nothing}<b>${shown(sel)}</b><small>${lk.hidden ? t('gl_hidden') : fill(n === 1 ? t('gl_n1') : t('gl_n'), n)}</small></div>
          ${flick(t('gl_hide'), t('gl_hide_d'), !!lk.hidden, (v) => setLook(sel, { hidden: v || undefined }))}
          ${lk.hidden ? nothing : this._who(lk, (w) => setLook(sel, w))}
          <div class="bltwo"><div class="field"><label>${t('bl_name')}</label><input class="txt" .value=${lk.name ?? ''} placeholder=${seen.get(sel) ?? ''}
            @change=${(e: Event) => setLook(sel, { name: (e.target as HTMLInputElement).value.trim() || undefined })} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></div>
            <div class="field"><label>${t('bl_icon')}</label><curio-icon-pick .hass=${this.hass} .value=${lk.icon ?? ''} align-right @value-changed=${(ev: CustomEvent) => { ev.stopPropagation(); setLook(sel, { icon: ev.detail.value || undefined }); }}></curio-icon-pick></div></div>
          ${twin ? html`<small class="blnote warn">${fill(t('gl_same'), shown(sel))}</small>` : nothing}
          <small class="blnote">${t('gl_d')}</small>
        </div>` : nothing}
      <div class="orow">${sel && sel !== '~' && keys.length > 1 ? html`<button class="link" ?disabled=${at <= 0} @click=${() => move(sel, at - 1)}>← ${t('bl_earlier')}</button><button class="link" ?disabled=${at >= keys.length - 1} @click=${() => move(sel, at + 1)}>${t('bl_later')} →</button>` : nothing}
        ${order?.length ? html`<button class="link" @click=${() => { this._grpSel = null; save(undefined); }}>${t('go_reset')}</button>` : nothing}</div>
    </div>`;
  }

  /** group_by: custom. Each group has a name, a heading colour and conditions; an item goes in the first that matches */
  private _groupRules() {
    const t = this.t;
    const c = this._config ?? ({} as CardConfig);
    const rules = (c.group_rules ?? []) as GroupRule[];
    const set = (r: GroupRule[]) => this._set({ group_rules: r.length ? r : undefined });
    const upd = (i: number, p: Partial<GroupRule>) => set(rules.map((r, k) => (k === i ? { ...r, ...p } : r)));
    const move = (i: number, d: number) => { const l = [...rules]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; set(l); };
    return html`<div class="field cr"><label>${t('ed_grp_rules')}<small>${t('ed_grp_rules_d')}</small></label>
      ${rules.map((r, i) => html`<div class="rule crow grule"><button class="rdel" title=${t('ed_remove_rule')} @click=${() => set(rules.filter((_, k) => k !== i))}>${I.x}</button>
          <div class="gr-top"><span class="on">${i + 1}</span><input class="txt" .value=${r.name ?? ''} placeholder=${fill(t('grp_n'), i + 1)} @change=${(e: Event) => upd(i, { name: (e.target as HTMLInputElement).value || undefined })} />
            <button class="xs" ?disabled=${i === 0} @click=${() => move(i, -1)} title=${t('sn_up')} aria-label=${t('sn_up')}>${I.up}</button><button class="xs" ?disabled=${i === rules.length - 1} @click=${() => move(i, 1)} title=${t('sn_down')} aria-label=${t('sn_down')}>${I.down}</button>${this._rulesBtn(`gr${i}`, [{ conditions: r.conditions }])}</div>
          <span class="lbl">${t('ed_when')}</span>
          ${r.conditions.map((cd, ci) => this._cond(`gr${i}`, (x) => set(x as unknown as GroupRule[]), i, ci, cd, rules as unknown as Rule[]))}
          <button class="addc" @click=${() => upd(i, { conditions: [...r.conditions, { field: 'state', operator: 'is', value: '' }] })}>${t('ed_and')}</button>
          <button class="addc" @click=${() => upd(i, { conditions: [...r.conditions, { field: 'state', operator: 'is', value: '', entity: '', match: 'any' } as Condition] })}>${t('ed_and_other')}</button>
          <div class="gr-col"><span class="lbl">${t('ed_group_color')}</span>${this._swatches(r.color, (v) => upd(i, { color: v || undefined }))}</div>
          ${this._who(r, (w) => set(rules.map((x, k) => { if (k !== i) return x; const n: any = { ...x, ...w }; for (const q of ['for', 'not_for']) if (n[q] === undefined) delete n[q]; return n; })))}
        </div>`)}
      ${this._rulesBar([], (r) => set([...rules, { name: '', conditions: r[0].conditions }]), 'item', true)}
      <div class="adds"><button @click=${() => set([...rules, { name: '', conditions: [{ field: 'state', operator: 'is', value: '' }] }])}>${t('ed_add_group')}</button></div>
      <div class="two mt"><div class="field"><label>${t('ed_grp_rest')}</label><input class="txt" .value=${c.group_rest_label ?? ''} placeholder=${t('other')} @change=${(e: Event) => this._set({ group_rest_label: (e.target as HTMLInputElement).value || undefined })} /></div></div>
      ${this._toggle('group_rest_show' as any, t('ed_grp_rest_show'), t('ed_grp_rest_show_d'), true)}
      ${c.group_rest_show === false ? nothing : this._who(c.group_look?.custom?.['~'] ?? {}, (w) => {
        const all: any = { ...c.group_look }; const rest: any = { ...all.custom?.['~'], ...w };
        for (const q of ['for', 'not_for']) if (rest[q] === undefined) delete rest[q];
        const mine: any = { ...all.custom }; if (Object.keys(rest).length) mine['~'] = rest; else delete mine['~'];
        if (Object.keys(mine).length) all.custom = mine; else delete all.custom;
        this._set({ group_look: Object.keys(all).length ? all : undefined });
      }, t('pc_rest'))}
    </div>`;
  }

  /* ---------------- step 3: taps ---------------- */

  private _taps() {
    const t = this.t;
    const lay = this._config?.layout ?? 'tiles'; const roomy = lay === 'tiles' || lay === 'list'; const kinds = this._kinds(); const R = this._rel(kinds);
    return html`
      <h3>${t('ed_tap_title')}</h3><p class="hint">${t('ed_tap_hint')}</p>
      ${this._actions('card', this._config, (v) => this._set(v), ['tap_action', 'hold_action', 'double_tap_action', 'icon_tap_action', 'icon_hold_action', 'icon_double_tap_action'])}
      <div class="gap"></div>
      ${roomy || kinds.has('select') || kinds.has('alarm') || this._groups() ? this._toggle('show_controls', t('ed_controls'), t('ed_controls_d'), true) : nothing}
      ${this._config?.show_controls !== false ? html`${this._controlsPicker(this._config?.controls, (l) => this._set({ controls: l }), this._kinds())}
        ${R.sliders ? html`<div class="field mt"><label>${t('ed_sliders')}<small>${t('ed_sliders_d')}</small></label>${this._seg('sliders', [['tap', t('sl_tap')], ['always', t('sl_always')]], 'tap')}</div>` : nothing}
        ${(R.sliders && (this._config?.sliders ?? 'tap') === 'tap') || (lay === 'list' && (kinds.has('climate') || kinds.has('media'))) ? html`<div class="field mt"><label>${t('ed_autoclose')}</label>${this._segv(String(this._config?.slider_autoclose ?? 8), [['4', '4 s'], ['8', '8 s'], ['15', '15 s'], ['0', t('ac_never')]], (v) => this._set({ slider_autoclose: Number(v) }))}</div>` : nothing}
        ${this._styledSliders() ? this._sliderStyle() : nothing}` : this._ctlWho([])}
      <h3 class="mt">${t('ed_buttons')}</h3><p class="hint">${t(lay === 'chips' ? 'ed_buttons_chips' : 'ed_buttons_hint')}</p>
      ${this._buttonsEditor('card', this._config?.buttons ?? [], (b) => this._set({ buttons: b }))}
      ${this._config?.buttons?.length && lay !== 'chips' ? html`<div class="field mt"><label>${t('ed_button_names')}</label>${this._seg('button_names', [['auto', t('bn_auto')], ['always', t('bn_always')], ['never', t('bn_never')]], 'auto')}</div>` : nothing}
      ${this._tints(this._allIds(), this._config?.buttons) ? this._btnColor(this._config?.buttons_color, (v) => this._set({ buttons_color: v })) : nothing}
      ${R.buttons && lay !== 'chips' ? html`<div class="field mt"><label>${t('ed_fit')}<small>${t('ed_fit_d')}</small></label>${this._seg('buttons_fit', [['smart', t('fit_smart')], ['icons', t('fit_icons')], ['wrap', t('fit_wrap')]], 'smart')}</div>` : nothing}
      ${(this._config?.layout ?? 'tiles') !== 'chips' && (this._config?.device_controls || (this.hass && this._allIds().some((id) => !!this.hass!.states[id] && deviceSiblings(this.hass!, id).length > 0))) ? this._toggle('device_controls', t('ed_devctl'), t('ed_devctl_d'), false) : nothing}
      ${this._btnLayout()}
    `;
  }

  /* ---------------- advanced ---------------- */

  private _adv() {
    const t = this.t;
    return html`
      <p class="hint">${t('ed_adv_hint')}</p>
      <div class="field"><label>${t('ed_sort')}</label>${this._seg('sort_by' as any, [['', t('s_none')], ['name', t('s_name')], ['state', t('s_state')], ['last_changed', t('s_last_changed')]] as any, '' as any)}</div>
      ${this._config?.sort_by ? flick(t('ed_desc'), '', this._config?.sort_dir === 'desc', (v) => this._set({ sort_dir: v ? 'desc' : 'asc' })) : nothing}
      ${this._toggle('only_active', t('ed_only_active'), t('ed_only_active_d'), false)}
      ${this._toggle('hide_unavailable', t('ed_hide_unavail'), '', false)}
      ${this._toggle('hide_when_empty', t('ed_hide_empty'), '', false)}
      <div class="two">
        <div class="field"><label>${t('ed_empty_text')}</label><input class="txt wide" .value=${this._config?.empty_text ?? ''} placeholder=${t('empty')} @change=${(e: Event) => this._set({ empty_text: (e.target as HTMLInputElement).value })} /></div>
        <div class="field"><label>${t('ed_max')}</label><input class="txt wide" type="number" min="0" .value=${String(this._config?.max_items ?? '')} placeholder="∞" @change=${(e: Event) => this._set({ max_items: Number((e.target as HTMLInputElement).value) || 0 })} /></div>
      </div>
      ${['tiles', 'grid'].includes(this._config?.layout ?? 'tiles') && (!this._kinds().size || this._kinds().has('number')) ? html`<div class="field"><label>${t('ed_graph_hours')}</label>${this._seg('graph_hours' as any, [[6, '6'], [12, '12'], [24, '24'], [48, '48']] as any, 24 as any)}</div>` : nothing}
      <p class="hint">${t('ed_yaml_hint')}</p>
    `;
  }

  /** a frame with other cards: its list, the picker, or the editor of the card that is open */
  private _cards() {
    const c = this._config!; const us = this._users(); const s = this._frm; const list = heldIn(c); const me = asNow(this._ph());
    const put = (l: Held[]) => this._set({ cards: l });
    const page = cardsPage({
      hass: this.hass, lovelace: this.lovelace, t: this.t, list, put, s, up: () => this.requestUpdate(), root: () => this.renderRoot,
      who: (w, set) => this._who(w, set, this.t('pc_card')), mark: (w) => this._mark(w), unseen: (w) => (us.length < 2 || sees(w, me) ? undefined : me.name),
      copy: (id, x, label) => this._clipBtn('card', id, () => x, () => label),
      pasteUnder: (i) => (clipGet()?.kind === 'card' ? this._pasteBtn(() => { const d = clipTake<Held>('card'); if (d) put(putUnder(list, i, d)); }) : nothing),
      clipBar: () => this._clipBar('card', (d) => put([...list, d])),
    });
    if (list[s.at ?? -1] || s.pick) return page;
    return html`${alone(us, c) ? nothing : html`<div class="oc-seen">${seeAs(this._ph(), us)}</div>`}${page}${this._cardWho()}${this._revealBlk()}`;
  }

  /** what the pages for a welcome and for messages borrow from this editor */
  private _wh(): WelHost {
    return {
      hass: this.hass, t: this.t, c: this._config as unknown as WelcomeConfig, s: this._wel, up: () => this.requestUpdate(), host: this, root: () => this.renderRoot as ShadowRoot,
      put: (p) => this._set(p as any), segv: (a, b, c) => this._segv(a, b, c), dd: (a, b, c, d) => this._dd(a, b, c, d), blk: (a, b, c, d, e) => this._blk(a, b, c, d, e),
      swatches: (a, b) => this._swatches(a, b), action: (a, b, c, d, e, f, g) => this._action(a, b, c, d, e, f, g), rules: (a, b, c, d, e, f, g) => this._rulesEditor(a, b, c, d, e, f, g),
      does: (a) => (a && a.action !== 'none' ? this._actionText(a) : this.t('eb_nothing')),
      clip: { btn: (id, b, spot, label, at) => html`${this._pasteUnder(spot, at.l, at.i, at.put, at.came, at.moved)}${this._clipBtn('button', id, () => b, () => label, { spot })}${this._cutBtn(b, () => label, { spot })}`, cut: (b) => this._isCut(b), bar: (spot, l, set) => this._btnBar(spot, l, set) },
    };
  }

  protected render() {
    this._rawOnce = false;
    this._forNoted = false;
    this._us = undefined;
    if (!this._config) return nothing;
    this._cutNow();
    // a welcome is built of blocks and has its own page
    if (cardKind(this._config) === 'welcome') return html`<div class="ed">${this._top()}<div class="pane seppane">${this._recipes('welcome')}${this._rcpOpen ? nothing : welcomePage(this._wh())}${this._rcpOpen ? nothing : this._revealBlk()}</div></div>`;
    if (isMessages(this._config)) return html`<div class="ed">${this._top()}<div class="pane seppane">${this._recipes('messages')}${this._rcpOpen ? nothing : html`${messagesPage(this._wh())}${this._revealBlk()}`}</div></div>`;
    if (isFrame(this._config)) return html`<div class="ed">${this._top()}<div class="pane seppane">${this._recipes('cards')}${this._rcpOpen ? nothing : this._cards()}</div></div>`;
    // a separator has no entities, layout or groups, so it gets one short page instead of the steps
    if (isSeparator(this._config)) {
      const shared: SepHost = {
        hass: this.hass, t: this.t, c: this._config as unknown as SeparatorConfig, put: (p) => this._set(p as any),
        segv: (a, b, c) => this._segv(a, b, c), dd: (a, b, c, d) => this._dd(a, b, c, d), action: (a, b, c, d, e, f, g) => this._action(a, b, c, d, e, f, g),
        blk: (a, b, c, d, e, f) => this._blk(a, b, c, d, e, f), swatches: (a, b) => this._swatches(a, b),
        s: this._wel, up: () => this.requestUpdate(), root: () => this.renderRoot as ShadowRoot, rules: (a, b, c, d, e, f, g) => this._rulesEditor(a, b, c, d, e, f, g),
        does: (a) => (a && a.action !== 'none' ? this._actionText(a) : this.t('eb_nothing')),
        clip: { btn: (id, b, spot, label, at) => html`${this._pasteUnder(spot, at.l, at.i, at.put, at.came, at.moved)}${this._clipBtn('button', id, () => b, () => label, { spot })}${this._cutBtn(b, () => label, { spot })}`, cut: (b) => this._isCut(b), bar: (spot, l, set) => this._btnBar(spot, l, set) },
      };
      // with a version of their own chosen, the recipes and every setting are about that person
      const { h, me, us } = sepFor(shared);
      return html`<div class="ed">${this._top()}<div class="pane seppane">${this._recipes('separator')}${this._rcpOpen ? nothing : html`${separatorWho(shared, us, me)}${separatorRecipes({
        hass: this.hass, t: this.t, c: h.c, s: this._sepR, used: this._undo?.id.startsWith('sr_') ? this._undo.id.slice(3) as SepRecipe : undefined,
        set: (s) => (this._sepR = s), apply: (a, b, c) => this._applySepRecipe(a, b, c, h.put), undo: () => this._undoRecipe(), hide: () => (this._undo = undefined),
      })}${separatorPage(h)}${this._revealBlk()}`}</div></div>`;
    }
    const body = this._step === 'content' ? this._content() : this._step === 'look' ? this._look() : this._step === 'tap' ? this._taps() : this._adv();
    return html`<div class="ed">${this._top()}${peopleTop(this._ph(), this._users(), this._pplOpen, (o) => { this._pplOpen = o; this.requestUpdate(); })}${this._steps()}<div class="pane">${body}</div></div>`;
  }

  static styles = [cardsCss, welEdCss, sepCss, sepRecipeCss, peopleCss, css`
    button.rcpbar { width: 100%; text-align: left; } button.rcpbar:hover { border-color: var(--acc); } button.rcpbar .rt > * { display: block; }
    /* --ew is the colour of the faint lines and fills: white on a dark dashboard, black on a light one */
    :host([lt]) { --ew: 0, 0, 0; --efill: 0, 0, 0, 0.035; }
    :host { display: block; --ew: 255, 255, 255; --acc: var(--curio-editor-accent, #ee9b5d); --t1: var(--primary-text-color, #f2f2f2); --t2: var(--secondary-text-color, #9a9aa3);
      --s1: color-mix(in srgb, var(--t1) 4%, transparent); --s2: color-mix(in srgb, var(--t1) 7%, transparent); --b1: color-mix(in srgb, var(--t1) 9%, transparent); }
    * { box-sizing: border-box; }
    button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
    .ci { width: 16px; height: 16px; flex: none; }
    .ed { color: var(--t1); font-family: var(--paper-font-body1_-_font-family, Inter, Roboto, system-ui, sans-serif); }
    .top { display: flex; align-items: center; gap: 12px; padding: 4px 2px 0; }
    .logo { width: 36px; height: 36px; border-radius: 11px; display: grid; place-items: center; background: linear-gradient(135deg, var(--acc), color-mix(in srgb, var(--acc) 40%, #7c4dff)); color: #160b04; }
    .logo .ci { width: 18px; height: 18px; }
    .tt b { display: block; font-size: 16px; font-weight: 600; } .tt span { font-size: 12px; color: var(--t2); }
    .chg { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 12px; padding: 6px 11px; border-radius: 99px; color: var(--acc);
      border: 1px solid color-mix(in srgb, var(--acc) 35%, transparent); background: color-mix(in srgb, var(--acc) 10%, transparent); }
    .chg .ci { width: 13px; height: 13px; }
    .chglist { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 0; padding: 10px; border-radius: 12px; background: var(--s1); }
    .ck { display: inline-flex; align-items: center; gap: 4px; padding: 3px 4px 3px 9px; border-radius: 8px; background: var(--s2); font-size: 12px; }
    .ck button { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 6px; color: var(--t2); } .ck button:hover { color: var(--t1); background: var(--s2); }
    .ck .ci { width: 12px; height: 12px; }
    h3.mt, .mt { margin-top: 22px; }
    .gear { position: relative; width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; color: var(--t2); flex: none; }
    .gear:hover, .gear.on { color: var(--acc); background: color-mix(in srgb, var(--acc) 12%, transparent); }
    .gear .badge { position: absolute; top: -4px; right: -4px; font-size: 9.5px; padding: 0 5px; min-width: 15px; line-height: 15px; text-align: center; }
    .erow.open { border-color: color-mix(in srgb, var(--acc) 40%, transparent); border-bottom-left-radius: 4px; border-bottom-right-radius: 4px; }
    .rpanel { margin: -3px 0 4px; padding: 14px 14px 6px; border-radius: 0 0 14px 14px; border: 1px solid color-mix(in srgb, var(--acc) 40%, transparent); border-top: 0;
      background: linear-gradient(180deg, color-mix(in srgb, var(--acc) 6%, transparent), var(--s1)); animation: fade 0.2s; }
    .rpanel .sub-h:first-of-type { margin-top: 8px; }
    .swatches { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    /* status indicator picker: tiny previews of each marker */
    .inds { display: grid; grid-template-columns: repeat(auto-fill, minmax(82px, 1fr)); gap: 8px; }
    .indp { display: flex; flex-direction: column; align-items: center; gap: 7px; padding: 10px 6px 9px; border-radius: 12px; background: rgba(var(--ew, 255, 255, 255), 0.03); border: 1px solid rgba(var(--ew, 255, 255, 255), 0.07); color: inherit; font: inherit; cursor: pointer; transition: border-color 0.2s, background 0.2s; }
    .indp b { font-size: 11.5px; font-weight: 500; opacity: 0.8; }
    .indp:hover { background: rgba(var(--ew, 255, 255, 255), 0.06); }
    .indp.on { border-color: #ee9b5d; background: rgba(238, 155, 93, 0.1); } .indp.on b { opacity: 1; }
    .inds.four { grid-template-columns: repeat(4, 1fr); }
    .ixp { position: relative; display: grid; place-items: center; width: 52px; height: 34px; border-radius: 8px; background: linear-gradient(180deg, #2a2b2f, #1d1e21); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07); color: #f0b04f; }
    .ixp i { display: grid; place-items: center; } .ixp svg { width: 16px; height: 16px; display: block; }
    .ixp-theme i { width: 9px; height: 9px; border-radius: 50%; background: #f0b04f; box-shadow: 0 0 8px #f0b04f; }
    .ixp-engrave svg { filter: drop-shadow(0 0 1.5px rgba(240, 176, 79, 0.9)) drop-shadow(0 0 4px rgba(240, 176, 79, 0.45)); }
    .ixp-display i { width: 24px; height: 24px; border-radius: 6px; background: #070707; box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.9); }
    .ixp-display svg { width: 14px; height: 14px; filter: drop-shadow(0 0 4px rgba(240, 176, 79, 0.7)); }
    .ixp-key i { position: relative; width: 24px; height: 24px; box-sizing: border-box; border-radius: 6px; background: linear-gradient(180deg, #34353a, #26272b); border: 1px solid #44454b; color: #e9e6df; box-shadow: 0 2px 3px rgba(0, 0, 0, 0.5); }
    .ixp-key svg { width: 13px; height: 13px; }
    .ixp-key i::after { content: ''; position: absolute; top: 3px; right: 3px; width: 3px; height: 3px; border-radius: 50%; background: #f0b04f; box-shadow: 0 0 4px #f0b04f; }
    .ipv { position: relative; width: 52px; height: 34px; border-radius: 8px; background: rgba(var(--ew, 255, 255, 255), 0.06); overflow: hidden; }
    .ipv::before { content: ''; position: absolute; left: 7px; top: 9px; width: 16px; height: 16px; border-radius: 5px; background: rgba(var(--ew, 255, 255, 255), 0.14); }
    .ipv i { position: absolute; }
    .iv-dot i { top: 5px; right: 5px; width: 6px; height: 6px; border-radius: 50%; background: #ee9b5d; box-shadow: 0 0 6px #ee9b5d; }
    .iv-badge i { top: 0; right: 0; border-style: solid; border-width: 0 12px 12px 0; border-color: transparent #ee9b5d transparent transparent; }
    .iv-ring::before { box-shadow: 0 0 0 2px #ee9b5d; }
    .iv-stripe i { left: 0; top: 0; bottom: 0; width: 3px; background: #ee9b5d; }
    .iv-bubble i { left: 19px; top: 5px; width: 7px; height: 7px; border-radius: 50%; background: #ee9b5d; border: 2px solid #2a2b2f; }
    .secp { display: flex; flex-wrap: wrap; gap: 6px; }
    .sp { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: 99px; font: inherit; font-size: 12.5px; color: var(--t2); background: rgba(var(--ew, 255, 255, 255), 0.04); border: 1px solid rgba(var(--ew, 255, 255, 255), 0.08); cursor: pointer; }
    .sp.on { color: var(--t1); background: color-mix(in srgb, var(--acc) 16%, transparent); border-color: color-mix(in srgb, var(--acc) 45%, transparent); }
    .sp i { font-style: normal; font-size: 10.5px; font-weight: 600; min-width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center; background: var(--acc); color: #1a1a1a; }
    .grule .gr-top { display: flex; align-items: center; gap: 8px; width: 100%; margin-bottom: 4px; padding-right: 26px; box-sizing: border-box; } .grule .gr-top .txt { flex: 1; }
    .grule .gr-top .on { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 600; background: rgba(var(--ew, 255, 255, 255), 0.07); flex: none; }
    .grule .gr-col { width: 100%; margin-top: 8px; display: flex; flex-direction: column; gap: 6px; }
    .orow { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 8px; }
    .bltabs { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 8px; scrollbar-width: thin; }
    .bltabs button { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px 0 8px; border-radius: 99px; border: 1px solid rgba(var(--ew, 255, 255, 255), 0.08); background: rgba(var(--ew, 255, 255, 255), 0.03); color: inherit; font: inherit; font-size: 12.5px; cursor: pointer; --mdc-icon-size: 18px; }
    .bltabs button span { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bltabs button.on { border-color: var(--primary-color, #03a9f4); background: color-mix(in srgb, var(--primary-color, #03a9f4) 14%, transparent); }
    .bltabs button .blown { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--acc); }
    .bl .blsay { margin: 8px 0 0; }
    .blscope { margin-bottom: 10px; }
    .blcard { padding: 12px; border-radius: 16px; background: rgba(var(--ew, 255, 255, 255), 0.035); border: 1px solid rgba(var(--ew, 255, 255, 255), 0.07); display: flex; flex-direction: column; gap: 8px; }
    .blhead { display: flex; align-items: center; gap: 8px; font-size: 13px; --mdc-icon-size: 20px; opacity: 0.85; margin-bottom: 2px; }
    .blhead b { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .blline { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
    .bllane { position: relative; min-height: 44px; padding: 18px 6px 6px; border-radius: 12px; border: 1.5px dashed rgba(var(--ew, 255, 255, 255), 0.13); display: flex; flex-wrap: wrap; align-content: flex-start; gap: 5px; transition: background 0.15s, border-color 0.15s; }
    .lb .blchip { font-size: 12px; color: inherit; } .lb .blchip:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; } .lb .wavs { display: flex; padding-left: 4px; }
    /* the people go on a line of their own under a name there is no room for them beside, and a long name takes two lines */
    .lb .blchip { flex-wrap: wrap; height: auto; min-height: 30px; padding-block: 3px; border-radius: 15px; row-gap: 3px; } .lb .l-center .blchip { justify-content: center; } .lb .blchip .nm { display: inline-flex; align-items: center; gap: 5px; min-width: 0; max-width: 100%; font-weight: inherit; text-align: left; line-height: 1.2; }
    .lb .blchip .nm span { white-space: normal; overflow-wrap: anywhere; hyphens: auto; } .lb .wav { flex: none; }
    .blfix .blsum { border: 1px solid currentColor; border-radius: 99px; padding: 1px 8px; font-size: 11px; }
    .lb .blname { letter-spacing: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    .blfix { align-self: center; display: flex; align-items: center; gap: 5px; max-width: 110px; padding: 0 4px; font-size: 12px; opacity: 0.6; --mdc-icon-size: 16px; } .blfix span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bllane.l-center { justify-content: center; } .bllane.l-right { justify-content: flex-end; }
    .bllane.over, .blcard.picking .bllane:hover { border-color: var(--primary-color, #03a9f4); background: color-mix(in srgb, var(--primary-color, #03a9f4) 10%, transparent); }
    .blcard.picking .bllane { cursor: pointer; border-color: color-mix(in srgb, var(--primary-color, #03a9f4) 45%, transparent); }
    .blname { position: absolute; top: 4px; left: 8px; right: 8px; font-size: 9.5px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; opacity: 0.4; pointer-events: none; }
    .l-center .blname { text-align: center; } .l-right .blname { text-align: right; }
    .blnote.warn { color: var(--cc-warn, #ffb340); }
    .blal { flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 10px; background: rgba(var(--ew, 255, 255, 255), 0.03); }
    .blchip { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; min-width: 0; height: 30px; padding: 0 9px 0 7px; border-radius: 99px; font-size: 12px; background: rgba(var(--ew, 255, 255, 255), 0.08); border: 1px solid rgba(var(--ew, 255, 255, 255), 0.1); cursor: grab; user-select: none; --mdc-icon-size: 16px; }
    .blchip { height: auto; min-height: 30px; box-sizing: border-box; padding-block: 3px; } .blchip > span:not(.pcm) { min-width: 0; line-height: 1.2; overflow-wrap: anywhere; hyphens: auto; }
    .wparts { margin: 2px 0 14px; padding: 10px 12px 6px; border-radius: 12px; background: rgba(var(--ew, 255, 255, 255), 0.03); border: 1px solid var(--b1); } .wph b { display: block; font-size: 12.5px; font-weight: 600; } .wph small { display: block; font-size: 11.5px; line-height: 1.4; color: var(--t2); margin: 2px 0 6px; }
    .wpr { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 36px; padding: 4px 0; font: inherit; font-size: 13px; text-align: left; color: var(--t1); background: none; border: 0; border-top: 1px solid var(--b1); cursor: pointer; } .wpr > span:first-child { flex: 1; } .wpr > span small { display: block; font-size: 11.5px; } .wparts .link { margin: 0 0 10px; } .wpr small { color: var(--t2); font-size: 12px; } .wpr svg { width: 15px; height: 15px; color: var(--t2); } .wpr.on { color: var(--acc); }
    .wparts .pcwho { margin: 2px 0 10px; } .wparts .pcwho > label { display: none; } .prt .pcwho > label { display: none; } .prt .pcwho { margin-top: 0; } .pcs { opacity: 0.65; margin-left: 4px; }
    .blchip .ci, .blchip svg { width: 16px; height: 16px; flex: none; }
    .blchip ha-icon, .blchip ha-state-icon { flex: none; }
    .grpord { display: flex; flex-wrap: wrap; gap: 6px; }
    .grpord .gon { font-size: 10.5px; font-weight: 600; opacity: 0.5; }
    button.link[disabled] { opacity: 0.3; cursor: default; }
    .blchip.hid { opacity: 0.4; border-style: dashed; }
    .blchip.hid span { text-decoration: line-through; }
    .blchip.own { border-color: rgba(238, 155, 93, 0.35); }
    .dnpick { display: flex; flex-wrap: wrap; gap: 6px; }
    .dnpick button { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 11px 0 8px; border-radius: 99px; font-size: 12.5px; color: var(--t2); background: rgba(var(--ew, 255, 255, 255), 0.04); border: 1px solid rgba(var(--ew, 255, 255, 255), 0.1); --mdc-icon-size: 16px; }
    .dnpick button b { font-weight: 600; color: var(--t1); font-variant-numeric: tabular-nums; }
    .dnpick button.on { color: var(--t1); border-color: color-mix(in srgb, var(--acc) 55%, transparent); background: color-mix(in srgb, var(--acc) 14%, transparent); }
    .dnpick button.gone { opacity: 0.5; text-decoration: line-through; }
    /* shown only sometimes: an eye at the end; hidden right now: dimmed with the eye crossed out (Skjul på kortet stays dashed) */
    .blchip.cnd > svg:last-child { width: 13px; height: 13px; opacity: 0.55; margin-left: -1px; }
    .blchip.cnd.off { opacity: 0.55; }
    .blchip.cnd.off > svg:last-child { opacity: 0.9; }
    .blcond { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 11px; background: rgba(var(--ew, 255, 255, 255), 0.04); border: 1px solid rgba(var(--ew, 255, 255, 255), 0.08); }
    .blcond > svg { width: 18px; height: 18px; flex: none; margin-top: 1px; opacity: 0.75; }
    .blcond.off > svg { color: var(--acc); opacity: 1; }
    .blcond > div { display: flex; flex-direction: column; gap: 3px; min-width: 0; align-items: flex-start; }
    .blcond b { font-size: 12.5px; font-weight: 600; }
    .blcond small { font-size: 12px; color: var(--t2); line-height: 1.4; }
    .blcond .link { font-size: 12px; margin-top: 2px; }
    .blchip.sel { border-color: var(--primary-color, #03a9f4); background: color-mix(in srgb, var(--primary-color, #03a9f4) 28%, transparent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary-color, #03a9f4) 25%, transparent); }
    .blchip.over { box-shadow: -3px 0 0 var(--primary-color, #03a9f4); }
    .bllook { margin-top: 10px; padding: 12px; border-radius: 14px; border: 1px solid color-mix(in srgb, var(--primary-color, #03a9f4) 45%, transparent); background: color-mix(in srgb, var(--primary-color, #03a9f4) 6%, transparent); display: flex; flex-direction: column; gap: 10px; }
    .bllook .field { margin: 0; }
    .rvh.hint { margin-top: 8px; }
    .rvn { margin-top: 10px; } .rvn > small { font-size: 12px; color: var(--t2); } .rvn .cur-o { padding-left: 0; margin-top: 6px; }
    .rvn .cur-o button:not(.on) { padding-left: 11px; } .rvn .cur-o button { max-width: 100%; } .rvn .cur-o span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .rvn .cur-o button small { flex: none; opacity: 0.7; }
    .rvn .cur-o button.link { margin: 0; border: 0; color: #ee9b5d; }
    .acts { display: flex; flex-direction: column; gap: 8px; }
    .act { padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(var(--ew, 255, 255, 255), 0.07); background: rgba(var(--ew, 255, 255, 255), 0.02); }
    .act.set { border-color: rgba(var(--ew, 255, 255, 255), 0.12); }
    .acth { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 13px; }
    .act .field.mt { margin-top: 10px; }
    textarea.txt.json { width: 100%; min-height: 76px; font-family: ui-monospace, monospace; font-size: 12px; padding: 8px 10px; border-radius: 10px; border: 1px solid rgba(var(--ew, 255, 255, 255), 0.14); background: rgba(var(--efill, 0, 0, 0, 0.18)); color: inherit; resize: vertical; }
    .bllook .tgl { margin: 0; }
    .bltwo { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; }
    @media (max-width: 460px) { .bltwo { grid-template-columns: 1fr; } }
    .blnote { opacity: 0.5; font-size: 11.5px; margin-top: -4px; }
    .bljump { display: block; margin-top: 10px; }
    .bllook input.txt { width: 100%; box-sizing: border-box; height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid rgba(var(--ew, 255, 255, 255), 0.14); background: rgba(var(--efill, 0, 0, 0, 0.18)); color: inherit; font: inherit; font-size: 13px; }
    .bllook input.txt:focus { outline: none; border-color: var(--primary-color, #03a9f4); }
    .blltop { display: flex; align-items: center; gap: 8px; --mdc-icon-size: 18px; }
    .blltop svg, .blltop .ci { width: 18px; height: 18px; }
    .blltop b { font-weight: 500; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .blltop small { opacity: 0.5; font-size: 11.5px; margin-right: auto; }
    .blltop .gx { all: unset; cursor: pointer; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 8px; opacity: 0.7; }
    .blltop .gx svg { width: 16px; height: 16px; }
    .blltop .gx.l svg { rotate: 90deg; } .blltop .gx.r svg { rotate: -90deg; }
    .blltop .gx[disabled] { opacity: 0.25; cursor: default; }
    .blhint { opacity: 0.5; font-size: 11.5px; flex-basis: 100%; }
    @media (max-width: 460px) { .blchip { padding: 3px 7px; font-size: 11.5px; flex-wrap: wrap; } .blchip > span:not(.pcm) { flex: 1 1 0; min-width: 4em; } }
    @media (max-width: 460px) { .lb .blchip { padding: 3px 7px; } .lb .wavs { padding-left: 0; } .lb .wavs .wav + .wav { margin-left: -8px; } .lb .wavs .wav:first-child { margin-left: 0; } }
    button.link { margin-top: 8px; background: none; border: 0; color: #ee9b5d; font: inherit; font-size: 12.5px; cursor: pointer; padding: 0; }
    .swc { position: relative; width: 26px; height: 26px; border-radius: 50%; background: var(--c); border: 2px solid transparent; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12); cursor: pointer; overflow: hidden; transition: transform 0.15s; }
    .swc:hover { transform: scale(1.1); }
    .swc.on { border-color: var(--t1); box-shadow: 0 0 0 2px color-mix(in srgb, var(--t1) 20%, transparent); }
    .swc.none { background: repeating-linear-gradient(135deg var(--pxin), transparent 0 5px, color-mix(in srgb, var(--t1) 20%, transparent) 5px 6px); box-shadow: inset 0 0 0 1px var(--b1); }
    .swc.pick { background: var(--c); }
    .swc.pick input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .blist { display: flex; flex-direction: column; gap: 6px; }
    .bcard { border-radius: 14px; background: var(--s1); border: 1px solid var(--b1); transition: border-color 0.2s; }
    .bcard.open { border-color: color-mix(in srgb, var(--acc) 40%, transparent); }
    .bhead { display: flex; align-items: center; gap: 11px; padding: 9px 8px 9px 10px; cursor: pointer; }
    .bhead:focus-visible { outline: 2px solid var(--acc); outline-offset: 1px; border-radius: 12px; }
    .bhead b { font-size: 13px; font-weight: 600; padding-left: 2px; }
    .bprev { width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; flex: none; color: var(--c); --mdc-icon-size: 18px;
      background: color-mix(in srgb, var(--c) 15%, transparent); border: 1px solid color-mix(in srgb, var(--c) 25%, transparent); }
    .bbody { padding: 4px 14px 10px; border-top: 1px solid var(--b1); animation: fade 0.2s; }
    .bbody > .field:first-child { margin-top: 12px; }
    .bbody ha-form { margin-bottom: 14px; }
    .ctlp { margin: 2px 0 10px; } .ctlg { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 6px 0; }
    .ctlg > span { font-size: 12px; color: var(--t2); width: 86px; flex: none; } .ctlg .cur-o { margin: 0; padding: 0; }
    .cur { margin: 4px 0 14px; padding: 12px; border-radius: 14px; background: var(--s1); border: 1px solid var(--b1); transition: 0.25s; }
    .cur.on { border-color: color-mix(in srgb, var(--acc) 40%, transparent); background: color-mix(in srgb, var(--acc) 7%, transparent); }
    .cur-h { display: flex; gap: 10px; align-items: flex-start; font-size: 13px; }
    .cur-h > .ci { width: 18px; height: 18px; color: var(--acc); margin-top: 1px; }
    .cur-h small { display: block; color: var(--t2); font-size: 11.5px; margin-top: 2px; line-height: 1.45; }
    .cur-o { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; padding-left: 28px; }
    .cur-o button { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px 6px 8px; border-radius: 99px; font-size: 12.5px; color: var(--t2); border: 1px dashed color-mix(in srgb, var(--t1) 22%, transparent); }
    .cur-o button .ci { width: 13px; height: 13px; }
    .cur-o button.on { color: #160b04; background: var(--acc); border: 1px solid var(--acc); font-weight: 600; }
    .cur .hint { margin: 8px 0 0 28px; }
    .oldk { display: flex; align-items: center; gap: 10px; margin-top: 12px; padding: 10px 12px; border-radius: 12px; font-size: 12.5px; line-height: 1.4;
      color: color-mix(in srgb, #f0b04f 75%, var(--t1)); background: color-mix(in srgb, #f0b04f 10%, transparent); border: 1px solid color-mix(in srgb, #f0b04f 28%, transparent); }
    .oldk { flex-direction: column; align-items: stretch; }
    .oldk .ok-h { display: flex; align-items: center; gap: 10px; }
    .oldk .ok-h > span { flex: 1; }
    .oldk .ok-h .link { background: none; padding: 0; font-weight: 500; text-decoration: underline; }
    .oldk .ok-b { display: flex; gap: 8px; justify-content: flex-end; }
    .oldk .ok-l { display: flex; flex-direction: column; gap: 4px; font-size: 12px; padding-left: 4px; }
    .oldk .ok-l ul { margin: 0 0 4px; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; }
    .oldk .ok-l li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 6px; }
    .oldk .ok-w { opacity: 0.75; font-weight: 600; margin-top: 4px; }
    .oldk code { font-size: 11.5px; padding: 1px 5px; border-radius: 5px; background: color-mix(in srgb, currentColor 10%, transparent); overflow-wrap: anywhere; }
    .oldk code.del { text-decoration: line-through; opacity: 0.8; }
    .oldk .ok-rm { opacity: 0.8; }
    .oldk button { padding: 6px 11px; border-radius: 9px; font-size: 12px; font-weight: 600; background: color-mix(in srgb, #f0b04f 20%, transparent); white-space: nowrap; }
    .ck.old { text-decoration: line-through; opacity: 0.7; }
    .ghost { font-size: 12px; color: var(--acc); padding: 3px 8px; margin-left: auto; }
    .steps { display: flex; gap: 2px; margin-top: 14px; border-bottom: 1px solid var(--b1); overflow-x: auto; }
    .steps button { padding: 10px 11px 12px; font-size: 13px; color: var(--t2); position: relative; display: flex; gap: 7px; align-items: center; white-space: nowrap; }
    .steps .n { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; background: var(--s2); }
    .steps button.on { color: var(--t1); } .steps button.on .n { background: var(--acc); color: #160b04; font-weight: 700; }
    .steps button.on::after { content: ''; position: absolute; left: 8px; right: 8px; bottom: -1px; height: 2px; border-radius: 2px; background: var(--acc); }
    .steps .adv { margin-left: auto; }
    .pane { padding: 18px 2px 8px; animation: fade 0.25s; }
    @keyframes fade { from { opacity: 0; transform: translateY(3px); } }
    h3 { margin: 0 0 4px; font-size: 15px; font-weight: 600; }
    .hint { margin: 0 0 14px; font-size: 12.5px; color: var(--t2); line-height: 1.5; }
    .recipes { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; margin-bottom: 14px; }
    .rcph { display: flex; align-items: baseline; gap: 10px; } .rcph .link { margin-left: auto; }
    .rcat { font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--t2); margin: 4px 0 8px; }
    .rcpbar { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 14px; background: var(--s1); border: 1px solid var(--b1); }
    .rcpbar .ri { margin: 0; flex: none; } .rcpbar .ri svg { width: 17px; height: 17px; }
    .rcpbar .rt { flex: 1; min-width: 0; display: flex; flex-direction: column; } .rcpbar .rt small { font-size: 11px; color: var(--t2); } .rcpbar .rt b { font-size: 13px; font-weight: 600; }
    .rcpbar .link { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; } .rcpbar .link svg { width: 16px; height: 16px; }
    .undo { display: flex; align-items: center; gap: 10px; margin-top: 10px; padding: 9px 10px 9px 12px; border-radius: 12px; font-size: 12.5px; line-height: 1.4;
      background: color-mix(in srgb, var(--acc) 12%, transparent); border: 1px solid color-mix(in srgb, var(--acc) 35%, transparent); }
    .undo > svg { width: 16px; height: 16px; flex: none; color: var(--acc); } .undo span { flex: 1; }
    .undo button { padding: 6px 12px; border-radius: 9px; font-size: 12px; font-weight: 600; background: var(--acc); color: #160b04; white-space: nowrap; }
    .undo button.x { padding: 4px; background: none; color: var(--t2); display: grid; } .undo button.x svg { width: 14px; height: 14px; }
    .rcpbar .link, .rcph .link, .blk-all .link { margin-top: 0; }
    .blk-all { display: flex; justify-content: flex-end; gap: 14px; margin: -4px 0 6px; }
    .bh { position: relative; display: flex; align-items: center; gap: 8px; width: 100%; padding: 13px 2px; text-align: left; }
    .bh::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--acc) 75%, transparent), color-mix(in srgb, var(--acc) 22%, transparent) 55%, transparent); }
    .bic { display: grid; place-items: center; box-sizing: border-box; width: 32px; height: 32px; margin-right: 5px; flex: none; border-radius: 9px; border: 1px solid color-mix(in srgb, var(--acc) 26%, var(--b1)); background: color-mix(in srgb, var(--acc) 9%, var(--s1)); color: var(--acc); --mdc-icon-size: 18px; } .bic ha-icon { display: grid; width: 18px; height: 18px; }
    .bh b { font-size: 19px; font-weight: 300; line-height: 1.25; letter-spacing: 0.02em; min-width: 0; flex: 0 1 auto; } .blk.open > .bb { padding-top: 14px; }
    .bh .cdot { width: 6px; height: 6px; border-radius: 50%; background: var(--acc); flex: none; }
    .bh .bs { flex: 1 1000 0; min-width: 0; text-align: right; font-size: 12px; color: var(--t2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bh > svg { width: 18px; height: 18px; flex: none; color: var(--t2); transition: transform 0.2s; }
    .blk.open .bh > svg { transform: rotate(180deg); } .blk.open .bh .bs { visibility: hidden; }
    .bb { padding: 0 2px 18px; }
    .rcp { text-align: left; padding: 12px; border-radius: 14px; background: var(--s1); border: 1px solid var(--b1); transition: 0.2s; }
    .rcp:hover { background: var(--s2); }
    .rcp.on { border-color: var(--acc); background: color-mix(in srgb, var(--acc) 9%, transparent); }
    .ri { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; margin-bottom: 10px; color: var(--rc); background: color-mix(in srgb, var(--rc) 16%, transparent); --mdc-icon-size: 17px; }
    .rcp b { display: block; font-size: 12.5px; font-weight: 600; } .rcp span { font-size: 11px; color: var(--t2); }
    .seg2 { display: flex; gap: 6px; margin-bottom: 12px; }
    .seg2 button { flex: 1; padding: 10px; border-radius: 12px; font-size: 12.5px; background: var(--s1); border: 1px solid var(--b1); color: var(--t2); display: flex; gap: 8px; align-items: center; justify-content: center; }
    .seg2 button.on { color: var(--t1); border-color: color-mix(in srgb, var(--t1) 22%, transparent); background: var(--s2); }
    .badge { font-size: 10.5px; padding: 1px 7px; border-radius: 99px; background: var(--acc); color: #160b04; font-weight: 700; }
    .elist { display: flex; flex-direction: column; gap: 6px; }
    .erow { display: flex; align-items: center; gap: 10px; padding: 8px 8px 8px 10px; border-radius: 12px; background: var(--s1); border: 1px solid var(--b1); }
    .erow.sect { background: transparent; border-style: dashed; }
    .eico { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; background: var(--s2); color: var(--t2); --mdc-icon-size: 17px; flex: none; }
    .einfo { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .einfo small { font-size: 11px; color: var(--t2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-left: 2px; }
    .eid { align-self: flex-start; max-width: 100%; box-sizing: border-box; margin: -2px 0 -3px -4px; padding: 2px 6px 3px; border-radius: 6px; font-size: 11px; line-height: 15px; color: var(--t2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: left; }
    .eid:hover { background: var(--s2); color: var(--t1); } input.txt.eidf { font-size: 11px; line-height: 15px; margin: -2px 0 -3px -4px; padding: 1px 5px 2px; width: calc(100% + 4px); } .einfo > .dd { display: block; }
    .lbl { color: var(--t2); font-size: 13px; }
    .erow .lbl { flex: 1; }
    .tools { display: flex; gap: 2px; }
    .tools button { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--t2); } .tools button:hover:not([disabled]) { background: var(--s2); color: var(--t1); }
    .tools button[disabled] { opacity: 0.3; cursor: default; }
    input.txt { font: inherit; font-size: 13px; color: var(--t1); background: transparent; border: 1px solid transparent; border-radius: 8px; padding: 5px 6px; min-width: 0; width: 100%; outline: none; }
    input.txt:hover { border-color: var(--b1); } input.txt:focus { border-color: var(--acc); background: var(--s1); }
    input.txt.name { font-weight: 500; padding-right: 18px; }
    /* the pencil follows the name: a hidden copy of the text pushes it, and a long name stops it at the end of the field. Presses go through to the input */
    .ename { position: relative; }
    .epen { position: absolute; inset: 0; display: flex; align-items: center; padding: 0 3px 0 7px; font-size: 13px; font-weight: 500; pointer-events: none; }
    .epen::before { content: attr(data-text); visibility: hidden; white-space: pre; overflow: hidden; min-width: 0; }
    .epen .ci { flex: none; width: 11px; height: 11px; margin-left: 4px; color: var(--t2); opacity: 0.55; }
    .ename:hover .epen .ci, .ename:focus-within .epen .ci { opacity: 1; }
    /* on a small phone the buttons move closer, so the pencil takes no room from the name */
    @media (max-width: 400px) { .erow { gap: 6px; } .erow .tools { gap: 0; } }
    input.txt.wide { border-color: var(--b1); background: var(--s1); padding: 9px 10px; border-radius: 10px; }
    .erow.sect input.txt { flex: 1; text-transform: uppercase; letter-spacing: 0.1em; font-size: 12px; }
    .picker { display: block; margin-top: 4px; }
    .fallback input { border: 1px solid var(--b1); padding: 9px 10px; border-radius: 10px; }
    .adds { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    .cpp { margin: 2px 0 10px; } .cpp > .link { display: inline-flex; align-items: center; gap: 6px; margin-top: 0; } .cpp .ci { width: 14px; height: 14px; }
    .cpp.open { padding: 12px 14px 14px; border-radius: 14px; border: 1px solid var(--b1); background: var(--s1); }
    .cph { display: flex; align-items: center; } .cph b { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; flex: 1; }
    .cph .x { display: grid; padding: 4px; color: var(--t2); } .cph .x .ci { width: 14px; height: 14px; }
    .cpl { display: flex; align-items: baseline; gap: 10px; font-size: 12px; color: var(--t2); margin: 14px 0 0; } .cpl .link { margin: 0 0 0 auto; font-size: 12px; }
    .cpp .cur-o { padding-left: 0; margin-top: 8px; } .cpp .cur-o small { opacity: 0.6; margin-left: 2px; }
    .cpp .segx { margin-top: 8px; }
    .cpgo { display: flex; align-items: center; gap: 10px; margin-top: 14px; } .cpgo span { flex: 1; display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--acc); }
    .cpgo button { padding: 8px 14px; border-radius: 10px; font-size: 12.5px; font-weight: 600; background: var(--acc); color: #160b04; } .cpgo button:disabled { opacity: 0.4; cursor: default; }
    .adds button, .addc { font-size: 12px; color: var(--t2); padding: 6px 10px; border-radius: 9px; border: 1px dashed color-mix(in srgb, var(--t1) 18%, transparent); }
    .adds button:hover, .addc:hover { color: var(--t1); border-color: color-mix(in srgb, var(--t1) 35%, transparent); }
    .rules { display: flex; flex-direction: column; gap: 6px; }
    .rule { padding: 12px; border-radius: 14px; background: var(--s1); border: 1px solid var(--b1); font-size: 13px; line-height: 2.5; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .rule { position: relative; padding-right: 40px; }
    .rule:has(.rtools .xs) { padding-right: 12px; padding-top: 36px; }
    .rtools { position: absolute; top: 6px; right: 6px; display: flex; align-items: center; gap: 2px; line-height: 1; }
    .rtools .rdel { position: static; } .rtools .rclip { position: static; display: inline-flex; }
    .rtools > .xs, .rtools > .rdel, .rtools .clipb { width: 26px; height: 26px; border-radius: 8px; display: inline-grid; place-items: center; }
    .rtools .ci { width: 14px; height: 14px; }
    .rtools .xs:disabled { opacity: 0.3; cursor: default; }
    .rdel { position: absolute; top: 8px; right: 8px; width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; color: var(--t2); line-height: 1; }
    .rclip { position: absolute; top: 8px; right: 38px; }
    .rclip .clipb { width: 26px; height: 26px; border-radius: 8px; }
    .clipb { display: grid; place-items: center; color: var(--t2); }
    .gr-top .clipb { width: 26px; height: 26px; border-radius: 8px; flex: none; }
    .adds :is(.clipb, .play) { display: inline-flex; align-items: center; gap: 6px; } .adds :is(.clipb, .play) svg { width: 15px; height: 15px; }
    .clipbar .cnote { margin-top: 3px; line-height: 1.35; } .clipbar .cpaste { flex: none; }
    .clipb.done { color: #6fdc8c; }
    .tools .pasteb, .rtools .pasteb { color: var(--acc); background: color-mix(in srgb, var(--acc) 14%, transparent); } .rtools .pasteb { width: 26px; height: 26px; border-radius: 8px; display: inline-grid; place-items: center; } .tools .pasteb:hover:not([disabled]) { color: var(--acc); background: color-mix(in srgb, var(--acc) 26%, transparent); }
    /* on a phone the paste button takes its room from the others and the circles, never from the name */
    @media (max-width: 480px) { :is(.bhead, .erow):has(.pasteb) .tools { gap: 0; } :is(.bhead, .erow):has(.pasteb) .tools button { width: 25px; } :is(.bhead, .erow):has(.pasteb) .pcm { display: none; } }
    .cutb.on { color: var(--acc); background: color-mix(in srgb, var(--acc) 16%, transparent); }
    .lbmore { margin-top: 10px; padding: 11px 12px 12px; border-radius: 12px; border: 1px solid var(--b1); background: var(--s1); } .lbmore .nm { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; margin-bottom: 8px; } .lbmore .nm ha-icon, .lbmore .nm ha-state-icon { --mdc-icon-size: 17px; } .lbmore .field { margin: 0; }
    .iscut { border-style: dashed; } .iscut .wmain, .iscut .bprev, .iscut .einfo { opacity: 0.5; }
    .clipbar { display: flex; align-items: center; gap: 10px; margin: 8px 0; padding: 8px 8px 8px 12px; border-radius: 12px; border: 1px dashed color-mix(in srgb, var(--acc) 55%, transparent); background: color-mix(in srgb, var(--acc) 7%, transparent); }
    .clipbar .ci { color: var(--acc); display: grid; } .clipbar .ci svg { width: 18px; height: 18px; }
    .clipbar .cinfo { flex: 1; min-width: 0; display: flex; flex-direction: column; } .clipbar .cinfo small { color: var(--t2); font-size: 11px; } .clipbar .cinfo b { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .clipbar .cpaste { padding: 7px 12px; border-radius: 10px; background: var(--acc); color: #1a1a1a; font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; border: 0; }
    .clipbar .cx { width: 28px; height: 28px; display: grid; place-items: center; color: var(--t2); border-radius: 8px; }
    .rdel:hover { color: #ff7a6e; background: color-mix(in srgb, #ff7a6e 14%, transparent); }
    .rdel .ci { width: 14px; height: 14px; }
    .or { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--t2); text-align: center; }
    .cond { display: contents; }
    .chipv.cm { margin-right: 4px; } .chipv.cm::after { content: ','; position: absolute; right: -7px; bottom: 4px; color: var(--t2); font-size: 13px; }
    .chipv { position: relative; }
    .keep { display: inline-flex; align-items: center; gap: 6px; flex-wrap: nowrap; max-width: 100%; min-width: 0; }
    .keep > .tok.se, .keep > .dd { min-width: 0; }
    .keep > .tok.sv:not(.in) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tok.sfn { padding-left: 2px; padding-right: 4px; margin-left: -4px; }
    .tok { font: inherit; font-size: 13px; line-height: 1.4; padding: 4px 10px; border-radius: 9px; cursor: pointer; outline: none; appearance: none; -webkit-appearance: none;
      background: color-mix(in srgb, var(--acc) 14%, transparent); color: color-mix(in srgb, var(--acc) 70%, var(--t1)); border: 1px solid color-mix(in srgb, var(--acc) 28%, transparent); }
    .tok.b { background: color-mix(in srgb, #5b9cf0 14%, transparent); color: color-mix(in srgb, #5b9cf0 55%, var(--t1)); border-color: color-mix(in srgb, #5b9cf0 30%, transparent); }
    .tok option { color: #111; }
    .tok.in { cursor: text; width: 130px; } .tok.in.sm { width: 84px; } .tok.in.wide { width: 170px; }
    .tok:focus { border-color: var(--acc); }
    .dd { position: relative; display: inline-flex; }
    .ddb { display: inline-flex; align-items: center; gap: 4px; }
    .ddb .ci { width: 13px; height: 13px; opacity: 0.7; transition: transform 0.2s; }
    .dd.open .ddb .ci { transform: rotate(180deg); }
    .menu { ${unsafeCSS(FLOAT_CSS)} min-width: 170px; max-width: 280px; max-height: 330px; overflow-y: auto;
      padding: 5px; border-radius: 12px; display: flex; flex-direction: column; gap: 1px; line-height: 1.3;
      background: var(--card-background-color, #1f2023); border: 1px solid color-mix(in srgb, var(--t1) 14%, transparent);
      box-shadow: 0 18px 40px -12px rgba(0, 0, 0, 0.55); animation: fade 0.15s; }
    .menu button { flex: none; text-align: left; padding: 8px 10px; border-radius: 8px; font-size: 13px; color: var(--t1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .menu button:hover, .menu button:focus-visible, .menu button.hi { background: var(--s2); outline: none; }
    .menu.wide { min-width: 100%; max-width: 360px; width: max-content; }
    .menu button.rich, .menu button.pic { display: flex; align-items: center; gap: 10px; --mdc-icon-size: 18px; } .menu button.rich { padding: 7px 10px; } .menu :is(ha-icon, ha-state-icon) { flex: none; opacity: 0.8; width: 18px; }
    .menu button.pic > span { overflow: hidden; text-overflow: ellipsis; }
    .menu .mt2 { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; } .menu .mn, .menu .ms { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .menu .ms { font-size: 11px; color: var(--t2); } .menu .mtag { flex: none; max-width: 40%; overflow: hidden; text-overflow: ellipsis; font-size: 11px; color: var(--t2); padding: 2px 7px; border-radius: 6px; background: var(--s2); }
    .menu .mnote { padding: 7px 10px; font-size: 11.5px; color: var(--t2); }
    .menu .msr { position: sticky; top: -5px; z-index: 1; flex: none; display: flex; align-items: center; gap: 8px; margin: -5px -5px 3px; padding: 10px 13px 8px; background: var(--card-background-color, #1f2023); border-bottom: 1px solid color-mix(in srgb, var(--t1) 10%, transparent); } .menu .msr svg { width: 15px; height: 15px; flex: none; color: var(--t2); }
    .menu .mq { flex: 1; min-width: 0; width: 100%; border: 0; outline: none; background: none; color: inherit; font: inherit; font-size: 13px; padding: 2px 0; }
    ${unsafeCSS(fieldCss)}
    .menu button.on { color: var(--acc); background: color-mix(in srgb, var(--acc) 12%, transparent); }
    input.range { width: 100%; accent-color: var(--acc); }
    .field > .dd { display: flex; } .field > .dd > input { flex: 1; }
    .xs { width: 22px; height: 22px; border-radius: 6px; display: inline-grid; place-items: center; color: var(--t2); } .xs:hover { color: var(--t1); background: var(--s2); }
    .xs .ci { width: 12px; height: 12px; }
    .presets { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0 2px; }
    .presets .lbl { font-size: 12px; color: var(--t2); margin-right: 2px; }
    .presets .pre { display: inline-flex; align-items: center; gap: 6px; font: inherit; font-size: 12px; padding: 4px 10px; border-radius: 99px; color: var(--t2); border: 1px solid rgba(var(--ew, 255, 255, 255), 0.12); background: none; cursor: pointer; }
    .presets .pre:hover { color: var(--t1); border-color: rgba(var(--ew, 255, 255, 255), 0.25); }
    .presets .pre .pdot { width: 8px; height: 8px; border-radius: 50%; }
    .presets .pre small { font-size: 10.5px; padding: 0 5px; border-radius: 99px; background: rgba(var(--ew, 255, 255, 255), 0.08); color: var(--t1); }
    .chipv .cv { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; display: inline-flex; align-items: baseline; gap: 4px; }
    .xs.clk { opacity: 0.55; } .xs.clk:hover { opacity: 1; }
    .flist { display: flex; flex-direction: column; gap: 2px; margin: 4px 0 8px; padding: 6px; border-radius: 12px; background: rgba(var(--ew, 255, 255, 255), 0.025); border: 1px solid rgba(var(--ew, 255, 255, 255), 0.06); }
    .frow { display: flex; align-items: center; gap: 10px; padding: 5px 6px; border-radius: 9px; font-size: 13px; }
    .frow:hover { background: rgba(var(--ew, 255, 255, 255), 0.04); }
    .frow > i { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: rgba(var(--ew, 255, 255, 255), 0.06); flex: none; --mdc-icon-size: 17px; }
    .frow .fn { flex: 1; min-width: 0; display: flex; flex-direction: column; } .frow .fn b { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .frow .fn small { color: var(--t2); font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .frow .fx { flex: none; font: inherit; font-size: 11.5px; padding: 4px 10px; border-radius: 99px; color: var(--t2); border: 1px solid rgba(var(--ew, 255, 255, 255), 0.12); }
    .frow .fx:hover { color: var(--t1); border-color: rgba(var(--ew, 255, 255, 255), 0.25); }
    .frow.off > i, .frow.off .fn { opacity: 0.5; } .frow.off .fx { color: var(--acc); border-color: color-mix(in srgb, var(--acc) 40%, transparent); }
    .frow.dim > i, .frow.dim .fn { opacity: 0.55; }
    .fgo { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; padding: 0; margin: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; } button.fgo { cursor: pointer; }
    .fgo > i { position: relative; width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; background: rgba(var(--ew, 255, 255, 255), 0.06); flex: none; --mdc-icon-size: 18px; }
    .fgo > i.dot::after { content: ''; position: absolute; top: -2px; right: -2px; width: 7px; height: 7px; border-radius: 50%; background: var(--acc); box-shadow: 0 0 0 2px var(--card-background-color, #1c1c1e); }
    .fpen { flex: none; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 8px; color: var(--t2); opacity: 0.6; transition: 0.15s; } .fpen svg { width: 15px; height: 15px; }
    .fgo:hover .fpen, .frow.open .fpen { opacity: 1; color: var(--acc); background: color-mix(in srgb, var(--acc) 12%, transparent); }
    .frow.off .fgo { opacity: 0.5; } .frow.dim .fgo { opacity: 0.6; } .frow.dim.open .fgo { opacity: 1; }
    .frow.open { background: color-mix(in srgb, var(--acc) 7%, transparent); border-radius: 11px 11px 0 0; }
    .fpan { margin: -2px 0 6px; padding: 12px 12px 10px; border-radius: 0 0 11px 11px; background: color-mix(in srgb, var(--acc) 7%, transparent); animation: fade 0.2s; }
    .fone { display: grid; grid-template-columns: minmax(0, 1fr) minmax(130px, 170px); gap: 12px; } .fpan .field, .fone .field { margin-bottom: 14px; }
    @media (max-width: 480px) { .fone { grid-template-columns: 1fr; gap: 0; } }
    .nms { margin-top: 8px; } .sp small { font-size: 10.5px; opacity: 0.65; } .sp { max-width: 100%; text-align: left; } .nms + .hint, .secp + .hint { margin: 8px 0 0; }
    .fundo { display: inline-flex; align-items: center; gap: 6px; } .fundo svg { width: 14px; height: 14px; } .ffoot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 18px; padding-top: 2px; } .ffoot .link { margin: 0; align-self: center; } .fnm { grid-column: 1 / -1; } .fone { row-gap: 0; } .fnm .nms { margin-top: -6px; } .rparts > .lone > label { font-size: 0; } .rparts > .lone > label small { margin: 0 0 8px; } .hint .link { margin: 0; font-size: inherit; }
    .ftip { margin: 0 0 6px; }
    .fnames { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-top: 6px; padding: 10px 6px 4px; border-top: 1px solid rgba(var(--ew, 255, 255, 255), 0.06); } .fnames > span { font-size: 12px; color: var(--t2); } .fnames .hint { flex: 1 0 100%; margin: 0; }
    .rpanel > .pcwho:first-child, .fpan > .pcwho:first-child { margin-top: 0; }
    .prt { padding: 10px 0 2px; border-top: 1px solid var(--b1); } .prt-h { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; } .prt-h b { font-size: 12.5px; font-weight: 600; }
    .prt > .secp, .prt > .swatches, .prt > curio-icon-pick { margin-bottom: 14px; } .prt .rparts > .field.mt:first-child { margin-top: 0; }
    .prt-add { padding-top: 10px; border-top: 1px solid var(--b1); } .prt-add > label { font-size: 12px; color: var(--t2); }
    .czfor { display: flex; align-items: baseline; gap: 8px; padding: 10px 0 12px; font-size: 13px; } .czfor > span { color: var(--t2); font-size: 12px; } .czfor b { font-weight: 600; min-width: 0; overflow-wrap: anywhere; } .czfor .link { margin: 0 0 0 auto; flex: none; }
    .czp { padding-left: 0; margin: 0; }
    .fsub { font-size: 11px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--t2); margin: 8px 6px 2px; }
    .flist .link { align-self: flex-start; margin: 4px 6px; }
    .found { display: flex; align-items: center; gap: 10px; margin: 12px 0 4px; font-size: 12.5px; color: var(--t2); }
    .avs { display: flex; } .avs i { width: 26px; height: 26px; border-radius: 50%; margin-left: -7px; border: 2px solid var(--card-background-color, #1c1c1e); display: grid; place-items: center; background: var(--s2); color: var(--acc); --mdc-icon-size: 14px; }
    .avs i:first-child { margin-left: 0; }
    .sub-h { margin: 20px 0 8px; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--t2); }
    .field { margin-bottom: 18px; }
    .slsee { position: relative; height: 40px; margin: 10px 14px 0; --ec: #ee9b5d; } .slsee b { position: absolute; inset: 4px 0; border-radius: 12px; background: color-mix(in srgb, var(--primary-text-color) 9%, transparent); } .slsee b::before { content: ''; position: absolute; inset: 0 38% 0 0; border-radius: inherit; background: linear-gradient(90deg, color-mix(in srgb, var(--ec) 50%, transparent), var(--ec)); }
    .field > label { display: block; font-size: 12px; color: var(--t2); margin-bottom: 8px; letter-spacing: 0.02em; }
    .field > label small { display: block; font-size: 11.5px; opacity: 0.8; margin-top: 2px; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    @media (max-width: 480px) { .two { grid-template-columns: 1fr; } }
    .thumbs { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; }
    .thumb { padding: 7px; border-radius: 14px; border: 1px solid var(--b1); background: var(--s1); text-align: left; transition: 0.2s; }
    .thumb.on { border-color: var(--acc); box-shadow: 0 0 0 3px color-mix(in srgb, var(--acc) 20%, transparent); }
    .thumb b { font-size: 12px; font-weight: 600; display: block; } .thumb span { font-size: 10.5px; color: var(--t2); }
    .sw8 { height: 50px; border-radius: 9px; margin-bottom: 7px; position: relative; overflow: hidden; }
    .sw8 .mt { position: absolute; left: 7px; right: 7px; bottom: 7px; height: 18px; border-radius: 6px; background: rgba(255, 255, 255, 0.08); }
    .sw8 .mt::before { content: ''; position: absolute; left: 6px; top: 6px; width: 32%; height: 6px; border-radius: 3px; background: #ee9b5d; }
    .t-glass { background: radial-gradient(90% 90% at 0 0, #3a2414, transparent 60%), radial-gradient(90% 90% at 100% 0, #142436, transparent 60%), #101114; }
    .t-aurora { background: radial-gradient(90% 100% at 0 0, rgba(38, 190, 170, 0.55), transparent 60%), radial-gradient(90% 100% at 100% 0, rgba(124, 77, 255, 0.55), transparent 60%), #0b0d14; }
    .t-aurora .mt::before { background: #4fd6c4; }
    .t-pulse { background: #18181b; } .t-pulse .mt::after { content: ''; position: absolute; right: 6px; top: 4px; width: 36%; height: 9px; border-bottom: 1.5px solid #e8874a; border-radius: 0 0 40% 20%; }
    .t-instrument { background: linear-gradient(180deg, #2c2d31, #1d1e21); } .t-instrument .mt { background: #060606; border-radius: 4px; } .t-instrument .mt::before { background: repeating-linear-gradient(90deg, #f0b04f 0 var(--px4), transparent 0 var(--px6)); box-shadow: 0 0 6px #f0b04f; }
    .t-thermal { background: radial-gradient(70% 90% at 30% 70%, #ff9a1f, transparent 60%), radial-gradient(80% 90% at 80% 30%, #b0207a, transparent 65%), #1b0a3a; } .t-thermal .mt { background: rgba(0, 0, 0, 0.35); border-radius: 2px; } .t-thermal .mt::before { background: #fff3b0; }
    .lays { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .lay { padding: 10px 8px 8px; border-radius: 12px; border: 1px solid var(--b1); background: var(--s1); font-size: 11.5px; color: var(--t2); display: flex; flex-direction: column; gap: 8px; align-items: center; }
    .lay.on { border-color: var(--acc); color: var(--t1); }
    .lay .g { width: 100%; height: 32px; display: grid; gap: 3px; } .lay .g i { border-radius: 3px; background: color-mix(in srgb, var(--t1) 14%, transparent); }
    .lay.on .g i:first-child { background: var(--acc); }
    .g.tl { grid-template-columns: 1fr 1fr; } .g.ls { grid-template-rows: repeat(3, 1fr); } .g.gr { grid-template-columns: repeat(3, 1fr); }
    .g.ch { grid-template-columns: 1.2fr 0.8fr 1fr; grid-template-rows: 10px 10px; align-content: center; } .g.ch i { border-radius: 6px; }
    .segx { display: flex; flex-wrap: wrap; gap: 3px; padding: 3px; border-radius: 12px; background: var(--s1); }
    .segx button { flex: 1; padding: 7px 8px; border-radius: 9px; font-size: 12.5px; color: var(--t2); white-space: nowrap; }
    .segx button.on { background: color-mix(in srgb, var(--t1) 12%, transparent); color: var(--t1); }
    .tgl { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 2px; border-top: 1px solid var(--b1); font-size: 13px; cursor: pointer; }
    .tri { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 7px 2px; font-size: 13px; border-top: 1px solid var(--b1); }
    .tri .segx { flex: none; width: 220px; } .tri .segx button { padding: 5px 8px; font-size: 12px; }
    .tgl:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; border-radius: 8px; }
    .tgl small { display: block; color: var(--t2); font-size: 11.5px; margin-top: 2px; }
    .sw { width: 38px; height: 22px; border-radius: 11px; background: color-mix(in srgb, var(--t1) 16%, transparent); position: relative; flex: none; transition: 0.3s; }
    .sw::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform 0.3s cubic-bezier(0.3, 1.4, 0.5, 1); }
    .sw.on { background: var(--acc); } .sw.on::after { transform: translateX(16px); }
    input.color { width: 44px; height: 32px; border: 0; padding: 0; background: none; margin-top: 8px; cursor: pointer; }
    input.color.sm { width: 30px; height: 26px; margin: 0; }

    /* rules as sentences: blue field, a dashed word for the comparison, orange values, purple other entities */
    .cond { row-gap: 4px; }
    .cond > .dd { align-items: center; align-self: center; }
    .tok.so, .tok.sc, .tok.sf, .tok.se.self { white-space: nowrap; }
    .tok.so { background: none; border: 0; border-bottom: 1px dashed color-mix(in srgb, var(--t1) 40%, transparent); border-radius: 0; padding: 2px 2px; color: var(--t1); }
    .tok.so:hover, .dd.open > .tok.so { border-bottom-color: var(--acc); color: var(--acc); }
    .tok.se { background: color-mix(in srgb, #9b6bff 14%, transparent); color: color-mix(in srgb, #9b6bff 55%, var(--t1)); border-color: color-mix(in srgb, #9b6bff 32%, transparent); }
    .tok.sv { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; overflow-wrap: anywhere; text-align: left; }
    .tok.in.sv { width: 150px; } .tok.in.sv.add { width: 96px; border-style: dashed; background: none; }
    .chipv { cursor: default; padding-right: 4px; } .chipv .cx { width: 18px; height: 18px; border-radius: 5px; display: inline-grid; place-items: center; color: inherit; opacity: 0.6; }
    .chipv .cx:hover { opacity: 1; background: color-mix(in srgb, var(--t1) 12%, transparent); } .chipv .cx .ci { width: 11px; height: 11px; }
    .wc { font-size: 10.5px; font-weight: 700; line-height: 1; padding: 3px 6px; border-radius: 99px; background: #f2b84b; color: #1a1306; }
    .cond.skip > .tok:not(.xs) { opacity: 0.55; }
    .snote { flex: 1 1 100%; font-size: 11.5px; line-height: 1.45; color: var(--t2); }
    .snote.warn { color: #f2b84b; }
    .snow { flex: 1 1 100%; font-size: 11.5px; line-height: 1.5; color: var(--t2); display: flex; flex-wrap: wrap; gap: 4px 6px; align-items: center; }
    .hitc { padding: 1px 8px; border-radius: 99px; background: rgba(var(--ew, 255, 255, 255), 0.06); color: var(--t1); }
    .addrow { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; align-self: center; }
    .addrow .addc { padding: 0 10px; height: 28px; line-height: 26px; box-sizing: border-box; white-space: nowrap; }
    .rawsw { align-self: flex-end; display: inline-flex; gap: 2px; padding: 2px; border-radius: 99px; background: rgba(var(--ew, 255, 255, 255), 0.04); margin-bottom: 2px; }
    .rawsw button { font: inherit; font-size: 11.5px; padding: 3px 10px; border-radius: 99px; color: var(--t2); }
    .rawsw button.on { background: rgba(var(--ew, 255, 255, 255), 0.1); color: var(--t1); }
    .cr > .rawsw { display: flex; width: max-content; margin-left: auto; }
    .tok.sc { display: inline-flex; align-items: center; gap: 6px; }
    .scw { width: 12px; height: 12px; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1px rgba(var(--ew, 255, 255, 255), 0.2); }
    .scw.none { background: repeating-linear-gradient(135deg, transparent 0 3px, rgba(var(--ew, 255, 255, 255), 0.35) 3px 4px); }
    .crpick { flex: 1 1 100%; }
    .crow { line-height: 2.2; }
    .then { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; max-width: 100%; }
    .cr .rule { margin-bottom: 6px; }
    .gap { height: 12px; }
    ha-form { display: block; }
  `];
}

if (!customElements.get('curio-card-editor')) customElements.define('curio-card-editor', CurioCardEditor);
