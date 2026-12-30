import type { Reveal } from './reveal';
import type { Held } from './frame';
export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
  last_changed?: string;
  last_updated?: string;
}

export interface HassEntityRegistryEntry {
  entity_id: string;
  device_id?: string | null;
  area_id?: string | null;
  labels?: string[];
  platform?: string;
  entity_category?: string | null;
  hidden?: boolean;
  name?: string | null;
  translation_key?: string | null;
}

export interface HassDevice {
  id: string;
  name?: string | null;
  name_by_user?: string | null;
  area_id?: string | null;
  manufacturer?: string | null;
  model?: string | null;
}

export interface HassArea { area_id: string; name: string; floor_id?: string | null; icon?: string | null }
export interface HassFloor { floor_id: string; name: string; level?: number | null }
export interface HassLabel { label_id: string; name: string; icon?: string | null; description?: string | null }

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  entities?: Record<string, HassEntityRegistryEntry>;
  devices?: Record<string, HassDevice>;
  areas?: Record<string, HassArea>;
  floors?: Record<string, HassFloor>;
  labels?: Record<string, HassLabel>;
  language?: string;
  locale?: { language: string };
  themes?: { darkMode?: boolean };
  callService(domain: string, service: string, data?: Record<string, any>, target?: Record<string, any>, notifyOnError?: boolean): Promise<any>;
  callWS<T = any>(msg: Record<string, any>): Promise<T>;
  formatEntityState?(stateObj: HassEntity, state?: string): string;
  formatEntityAttributeValue?(stateObj: HassEntity, attribute: string, value?: any): string;
  hassUrl?(path: string): string;
}

/** Home Assistant's own action format (tap_action etc.) */
export interface ActionConfig {
  action: string;
  [key: string]: unknown;
}

export type ThemeId = 'glass' | 'instrument' | 'pulse' | 'aurora' | 'thermal';
export type LayoutId = 'tiles' | 'list' | 'grid' | 'chips';
export type Density = 'compact' | 'normal' | 'airy';
export type GroupBy = 'none' | 'area' | 'floor' | 'device' | 'domain' | 'device_class' | 'state' | 'custom';

/** who sees it: everyone, everyone except not_for, or only for. Users are named by id, or by name */
export interface Who { for?: string[]; not_for?: string[] }

/** A group of your own: an item goes in the first group whose conditions all match */
export interface GroupRule extends Who {
  name?: string;
  color?: string;
  conditions: Condition[];
}
export type SortBy = 'name' | 'state' | 'last_changed' | 'entity_id' | 'none';
export type ColorMode = 'entity' | 'theme' | 'fixed';

export interface Condition {
  field: string;
  operator: string;
  value?: string | number;
  attribute?: string;
  /** Measure the condition on other entities. Comma separated, * allowed. */
  entity?: string;
  match?: 'any' | 'all' | 'none';
  /** Only true once the condition has held this long: "00:10:00", "10 min", 600 (seconds) or { minutes: 10 }. */
  for?: string | number | DurationObj;
}

export interface DurationObj { days?: number; hours?: number; minutes?: number; seconds?: number }

export interface Rule {
  conditions: Condition[];
}

export interface FilterConfig {
  include?: Rule[];
  exclude?: Rule[];
  only_if?: Rule[];
}

export type Indicator = 'none' | 'dot' | 'badge' | 'ring' | 'stripe' | 'bubble';

export interface ColorRule {
  conditions: Condition[];
  color?: string;
  animation?: 'pulse' | 'blink' | 'glow' | 'spin' | '';
  /** how fast the animation runs. Default normal */
  speed?: 'slow' | 'normal' | 'fast';
  /** what the rule colours: the whole item (default), only the icon, or only the status indicator */
  affects?: 'all' | 'icon' | 'indicator';
}

/** A button of your own. With entity (a select or number), a tap opens that entity's choices in the card. */
/** for, not_for: who sees the button */
export interface CustomButton extends Who {
  icon?: string;
  name?: string;
  /** accent, a Home Assistant colour name (red, green ...) or any css colour */
  color?: string;
  entity?: string;
  /** set on the device's own controls (device_controls) */
  _dev?: string;
  /** set on a number of the device (device_numbers): shows its value and opens a slider */
  _num?: boolean;
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
  /** shown only while one of the rules matches the item */
  show_if?: Rule[];
}

/** A button on the title's line. type all_off turns off everything the card shows that is on. */
export interface TitleButton extends CustomButton {
  /** left: by the title. before, after: beside the summary. Without it the button stands where title_buttons_pos says */
  place?: 'left' | 'before' | 'after';
  type?: 'all_off';
  /** auto: icon and name, only the icon when the line is narrow */
  show?: 'auto' | 'both' | 'icon' | 'text';
  /** on: only while something in the card is on (all_off's default) */
  when?: 'always' | 'on';
  /** a second press within three seconds is needed (all_off's default) */
  confirm?: boolean;
}

export type ControlId = 'brightness' | 'kelvin' | 'color' | 'cover_buttons' | 'cover_position' | 'cover_tilt' | 'fan_speed' | 'fan_buttons' | 'media_buttons' | 'media_progress' | 'media_volume' | 'media_source' | 'climate_target' | 'climate_modes' | 'vacuum_buttons' | 'vacuum_fan' | 'vacuum_rooms' | 'lock' | 'select' | 'number_slider' | 'alarm_home' | 'alarm_away' | 'alarm_night' | 'alarm_vacation' | 'alarm_bypass' | 'timer_buttons' | 'timer_time' | 'humidity_target' | 'humidity_modes' | 'update_install' | 'update_backup' | 'update_skip' | 'date_day' | 'date_time';

/** Settings one entity can have instead of the card's. */
export interface EntityOverrides extends Who {
  value_style?: 'quiet' | 'auto' | 'hero';
  value_color?: string;
  level_bar?: boolean;
  name?: string;
  icon?: string;
  color?: string;
  show_icon?: boolean;
  show_name?: boolean;
  /** full: the whole name. entity: without the device's name in front. device: only the device's name. area: the room it is in,
      or the whole name where it has no room */
  name_mode?: 'full' | 'entity' | 'device' | 'area';
  /** @deprecated v1 name, read as name_mode: entity */
  name_hide_device?: boolean;
  show_state?: boolean;
  /** false hides the main value (22.5°, On) and keeps the line under the name */
  show_value?: boolean;
  show_controls?: boolean;
  show_graph?: boolean;
  /** Instrument: the scale and needle under a number (tiles and grid) */
  value_scale?: boolean;
  /** the on/off switch in the corner of tiles and at the end of list rows */
  show_toggle?: boolean;
  /** a small status marker on the item */
  indicator?: Indicator;
  indicator_position?: 'top_right' | 'top_left' | 'bottom_right' | 'bottom_left';
  /** bubble indicator shows the state as text instead of a dot */
  bubble_text?: boolean;
  /** players: a small cover and all buttons on one line */
  media_compact?: boolean;
  /** the player's time: auto (under the line on the large player, none on the compact one), show (beside the line on the compact one) or hide */
  media_time?: 'auto' | 'show' | 'hide';
  /** films and series: auto (10 seconds back and forward; a series on the large player also has previous and next), seconds, tracks (previous and next) or both */
  media_skip?: 'auto' | 'seconds' | 'tracks' | 'both';
  /** players: the cover's colours behind the item. Empty: calm on filled tiles, none elsewhere */
  media_cover?: CoverBg;
  select_style?: 'pills' | 'menu' | 'auto';
  /** the stripe indicator: auto (straight in lists, along the corners elsewhere), curved or straight */
  stripe_shape?: 'auto' | 'curved' | 'straight';
  /** px between the stripe and the text in lists, default 8 */
  stripe_gap?: number;
  /** order of the controls and own buttons: brightness, kelvin, color, cover_position, fan_speed, media_volume, btn:0 ... */
  buttons_order?: string[];
  /** pictures and maps: auto (as tall as the picture, at most 460 px), s, m or l */
  image_height?: 'auto' | 's' | 'm' | 'l';
  /** fit shows the whole picture, fill covers the box and crops the edges */
  image_fit?: 'fit' | 'fill';
  /** where this entity's buttons and controls sit: lines of three lanes. Wins over button_layout */
  button_rows?: ButtonRow[];
  /** name and look of single buttons for this entity, by key (btn:0, dev:<entity>, vacuum_fan ...). Wins over the card's */
  button_look?: Record<string, ButtonLook>;
  /** worked out by the card: the controls the one who looks doesn't get */
  _no?: string[];
  /** may this person move in time on a player? Undefined: it follows the previous and next buttons */
  _seek?: boolean;
  /** numbers of the same device shown as buttons with their value, for example a speaker's bass: their entity ids */
  device_numbers?: string[];
  /** switches of the same device shown as buttons that are lit while on, for example a speaker's loudness: their entity ids */
  device_switches?: string[];
  /** also show the buttons and choices of the same device, for example a player's favourite button */
  device_controls?: boolean;
  /** the line under the name */
  secondary?: 'auto' | 'state' | 'area' | 'last_changed' | 'attribute' | 'none';
  secondary_attribute?: string;
  /** what the line under the name shows, in this order: state, area, brightness, kelvin, cover_position, ... or none */
  secondary_info?: string[] | string;
  /** colour of that line: item (the item's own) or any colour. Empty: the theme's */
  secondary_color?: string;
  /** another entity whose state the line under the name can show (secondary_info: entity) */
  secondary_entity?: string;
  /** a tile or cell that takes two columns */
  wide?: boolean;
  /** which of the built-in controls are shown; left out shows all the entity can do */
  controls?: ControlId[];
  /** tap: a slider shows up when you tap its button (safe when scrolling). always: sliders are always shown */
  sliders?: 'tap' | 'always';
  /** where the text sits in the item */
  text_align?: 'auto' | 'left' | 'center' | 'right';
  /** the colour of this item's buttons, see the card's buttons_color */
  buttons_color?: string;
  /** where the buttons sit in tiles and the grid. auto follows text_align, inline puts them on the name's row (tiles) */
  buttons_align?: 'auto' | 'left' | 'center' | 'right' | 'inline';
  /** own buttons instead of the card's; an empty list means none */
  buttons?: CustomButton[];
  hide_buttons?: boolean;
  /** checked before the card's colour rules */
  color_rules?: ColorRule[];
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
  icon_tap_action?: ActionConfig;
  icon_hold_action?: ActionConfig;
  icon_double_tap_action?: ActionConfig;
}

export interface EntityRow extends EntityOverrides {
  entity: string;
  only_if?: Rule[];
}

/** Overrides for every entity that matches, also the ones a filter finds.
    entity: ids or patterns (comma separated, * allowed). conditions: all must match. */
export interface Customize extends EntityOverrides {
  entity?: string;
  conditions?: Condition[];
}

export interface GroupLook extends Who { name?: string; icon?: string; hidden?: boolean }

/** for, not_for: who sees the heading and everything under it, down to the next heading */
export interface SectionRow extends Who {
  type: 'section' | 'divider';
  label?: string;
}

export interface CardConfig extends Who {
  /** a name makes the card something a press can show and hide */
  reveal?: Reveal;
  /** Home Assistant's own conditions, on its Visibility tab */
  visibility?: unknown;
  type: string;
  /** separator: the card is a line between other cards, see separator.ts for its settings.
      welcome: a clock, a greeting and a living sky, see welcome-data.ts
      cards: a frame that holds other cards, see frame.ts */
  mode?: 'separator' | 'welcome' | 'cards' | 'messages';
  /** mode: cards. The cards in the frame */
  cards?: Held[];
  title?: string;
  /** what a person has of their own, by user id or name, see personal-card.ts */
  looks?: Record<string, Partial<Pick<CardConfig, 'theme' | 'scheme' | 'color_mode' | 'color'>> & { title?: string | null }>;
  theme?: ThemeId;
  /** light or dark: follow Home Assistant (auto, default), or always dark or light. Thermal is always dark */
  scheme?: 'auto' | 'dark' | 'light';
  layout?: LayoutId;
  density?: Density;
  columns?: number;
  entities?: (string | EntityRow | SectionRow)[];
  /** headings and lines between the entities: plain, or drawn like mode: separator */
  section_style?: 'plain' | 'quiet' | 'clear';
  /** the theme that draws the headings and lines inside the card, when section_style or group_style is quiet or clear */
  line_theme?: 'theme' | ThemeId;
  /** motion in those headings and lines: when something below one changes, while something below it is on, or always */
  line_motion?: 'none' | 'event' | 'active' | 'always';
  /** percent, 100 is the theme's own pace */
  line_motion_speed?: number;
  line_motion_strength?: number;
  filter?: FilterConfig;
  color_rules?: ColorRule[];
  group_by?: GroupBy;
  sort_by?: SortBy;
  /** the filter shows at most 100 entities, to spare Home Assistant; true shows them all */
  filter_show_all?: boolean;
  sort_dir?: 'asc' | 'desc';
  color_mode?: ColorMode;
  color?: string;
  show_graph?: boolean;
  /** Instrument: the scale and needle under a number (tiles and grid) */
  value_scale?: boolean;
  /** the on/off switch in the corner of tiles and at the end of list rows */
  show_toggle?: boolean;
  /** a small status marker on the item */
  indicator?: Indicator;
  indicator_position?: 'top_right' | 'top_left' | 'bottom_right' | 'bottom_left';
  /** bubble indicator shows the state as text instead of a dot */
  bubble_text?: boolean;
  stripe_shape?: 'auto' | 'curved' | 'straight';
  stripe_gap?: number;
  media_time?: 'auto' | 'show' | 'hide';
  media_skip?: 'auto' | 'seconds' | 'tracks' | 'both';
  media_cover?: CoverBg;
  media_compact?: boolean;
  secondary_info?: string[] | string;
  /** colour of that line: item (the item's own) or any colour. Empty: the theme's */
  secondary_color?: string;
  /** another entity whose state the line under the name can show (secondary_info: entity) */
  secondary_entity?: string;
  secondary_attribute?: string;
  /** group headings: size, one colour, style and alignment */
  group_size?: 's' | 'm' | 'l' | 'xl';
  group_color?: string;
  group_style?: 'plain' | 'line' | 'fill' | 'quiet' | 'clear';
  group_align?: 'left' | 'center' | 'right';
  /** group_by: custom. Your groups, in order */
  group_rules?: GroupRule[];
  /** the order of the groups, per grouping: { area: [kitchen, living_room] }. Groups not named follow by name, Other last */
  group_order?: Partial<Record<string, string[]>>;
  /** per grouping, per group key (area/floor/device id, domain, device class, state, ~ for Other): this card's own name, icon or hidden */
  group_look?: Partial<Record<string, Record<string, GroupLook>>>;
  /** group_by: custom. Name of the group with the rest. Default: Other */
  group_rest_label?: string;
  /** group_by: custom. false hides everything no group took. Default true */
  group_rest_show?: boolean;
  /** order of the controls and own buttons: brightness, kelvin, color, cover_position, fan_speed, media_volume, btn:0 ... */
  buttons_order?: string[];
  /** pictures and maps: auto (as tall as the picture, at most 460 px), s, m or l */
  image_height?: 'auto' | 's' | 'm' | 'l';
  /** fit shows the whole picture, fill covers the box and crops the edges */
  image_fit?: 'fit' | 'fill';
  /** where the buttons and controls sit, per type of entity: lines of three lanes (left, center, right). Wins over buttons_order */
  button_layout?: Partial<Record<Kind, ButtonRow[]>>;
  /** name and look of single buttons, per type of entity, by key (btn:0, dev:<entity>, vacuum_fan ...) */
  button_look?: Partial<Record<Kind, Record<string, ButtonLook>>>;
  /** also show the buttons and choices of the same device, for example a player's favourite button */
  device_controls?: boolean;
  graph_hours?: number;
  show_controls?: boolean;
  show_icon?: boolean;
  show_state?: boolean;
  /** false hides the main value (22.5°, On) and keeps the line under the name */
  show_value?: boolean;
  only_active?: boolean;
  hide_unavailable?: boolean;
  hide_when_empty?: boolean;
  empty_text?: string;
  max_items?: number;
  /** theme: the theme's own background. none: no background, border or shadow (the items float on the dashboard). */
  card_background?: 'theme' | 'none' | 'transparent';
  /** strength of the card background, 0-100 */
  card_opacity?: number;
  hide_border?: boolean;
  hide_shadow?: boolean;
  /** corner radius of the card in px; unset follows the theme */
  card_radius?: number;
  /** corner radius of tiles, grid cells and chips in px; unset follows the theme (or card_radius, up to 18 px) */
  item_radius?: number;
  title_size?: 's' | 'm' | 'l';
  title_align?: 'left' | 'center' | 'right';
  /** borrow the title of another theme; empty = the card's own theme */
  title_color?: string;
  /** the theme's small mark in front of the title (dot, bar, star) */
  title_accent?: boolean;
  /** a line under the title, or a soft background behind it. Default plain */
  title_decoration?: 'plain' | 'line' | 'fill';
  /** an animation on the title. Default none */
  title_animation?: 'none' | 'pulse' | 'blink' | 'glow';
  /** always (default) or only while something needs attention */
  title_animate_when?: 'always' | 'attention';
  title_speed?: 'slow' | 'normal' | 'fast';
  icon_size?: 'auto' | 's' | 'm' | 'l' | 'xl';
  button_size?: 'auto' | 's' | 'm' | 'l' | 'xl';
  title_style?: 'theme' | 'glass' | 'aurora' | 'pulse' | 'instrument' | 'thermal';
  /** where the items sit when they do not fill the width: stretch fills it */
  align?: 'stretch' | 'start' | 'center' | 'end';
  /** where the text sits in each item; an entity can have its own */
  text_align?: 'auto' | 'left' | 'center' | 'right';
  /** where the buttons sit in tiles and the grid. auto follows text_align, inline puts them on the name's row (tiles) */
  buttons_align?: 'auto' | 'left' | 'center' | 'right' | 'inline';
  show_summary?: boolean;
  /** buttons on the title's line, beside the summary */
  title_buttons?: TitleButton[];
  /** where the title's buttons sit: after (right of) the summary, or before it */
  title_buttons_pos?: 'after' | 'before';
  /** what a tap on the summary does: all_off turns off what is on, after a second tap */
  summary_tap?: 'none' | 'all_off';
  /** where the icon sits. List and chips: left, right. Tiles: left, top, right. Grid: top_left, top_center, top_right */
  icon_position?: 'left' | 'right' | 'top' | 'top_left' | 'top_center' | 'top_right';
  /** your own words in the summary. {count}: how many are on, {total}: how many the card shows. Empty: the card's own words */
  summary_text?: string;
  /** the same when just one is on. Empty: summary_text */
  summary_text_one?: string;
  /** colour of the summary. Empty: the theme's. It is red all the same while something needs attention */
  summary_color?: string;
  /** size of the summary pill in the corner. Default auto: follows the title size */
  summary_size?: 'auto' | 's' | 'm' | 'l' | 'xl';
  /** size of items: icons, text and numbers */
  size?: 's' | 'm' | 'l';
  /** theme: filled items. outline: only a border. plain: no background */
  /** @deprecated use item_fill / item_border */
  item_style?: 'theme' | 'outline' | 'plain';
  item_fill?: boolean;
  /** Glass and Aurora: the coloured glow under a tile that is on. Pulse: its bar on the left. Default true */
  item_glow?: boolean;
  /** how much the main value stands out: quiet (on the line under the name), auto (big numbers, words under the name) or hero (bigger, coloured numbers; words a size up where nothing else already says them). Also per entity */
  value_style?: 'quiet' | 'auto' | 'hero';
  /** the main value's colour with hero: auto (the item's when on), item, title, neutral or any colour. Also per entity */
  value_color?: string;
  /** false hides the level bar of batteries. Also per entity */
  level_bar?: boolean;
  item_border?: boolean;
  /** long names and lines glide back and forth (default), or end in … */
  long_text?: 'scroll' | 'truncate';
  show_name?: boolean;
  name_mode?: 'full' | 'entity' | 'device' | 'area';
  /** @deprecated v1 name, read as name_mode: entity */
  name_hide_device?: boolean;
  /** Instrument: lamps (theme), or real icons engraved in the panel, in a display window or on a metal key. icon = engrave (older name) */
  icon_style?: 'theme' | 'engrave' | 'display' | 'key' | 'icon';
  /** how a select's choices open: pills in the card (default), a menu by the button, or auto (menu from 7 choices) */
  select_style?: 'pills' | 'menu' | 'auto';
  group_count?: boolean;
  group_collapsible?: boolean;
  group_closed?: boolean;
  icon_tap_action?: ActionConfig;
  icon_hold_action?: ActionConfig;
  icon_double_tap_action?: ActionConfig;
  /** buttons every item gets, unless the entity has its own */
  buttons?: CustomButton[];
  /** overrides for entities that match, in order; an entity's own settings win */
  customize?: Customize[];
  /** built-in controls for every item; an entity can have its own list */
  controls?: ControlId[];
  /** tap: a slider shows up when you tap its button, always: sliders are always shown */
  sliders?: 'tap' | 'always';
  /** the look of the sliders: the meter of the card's theme, of another theme, or a plain filled bar */
  slider_style?: 'theme' | 'bar' | 'glass' | 'aurora' | 'pulse' | 'instrument' | 'thermal';
  /** seconds before an open slider closes by itself; 0 keeps it open */
  slider_autoclose?: number;
  /** wider tiles and cells: on by default in tiles */
  wide_items?: boolean;
  /** minimum width of an item in px (tiles and grid). Empty = automatic, which makes room for the buttons */
  item_width?: number;
  /** show the names of the buttons next to the icons: auto shows them in tiles */
  button_names?: 'auto' | 'always' | 'never';
  /** the colour of the built-in chips and of own buttons without one: auto (the item's, own buttons neutral), neutral, accent or any colour */
  buttons_color?: string;
  /** when the buttons don't fit on their line: smart shows only icons if that is enough and otherwise wraps with names;
      icons keeps to icons; wrap always keeps the names and wraps */
  buttons_fit?: 'smart' | 'icons' | 'wrap';
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
}

/** one line of the button area: the keys of the pieces in each lane, in order (brightness, btn:0, dev:<id>, media_buttons ...) */
export interface ButtonRow {
  left?: string[];
  center?: string[];
  right?: string[];
}

/** a button's own name, and what it shows: icon and text, only the icon, or only the text */
export interface ButtonLook extends Who {
  name?: string;
  /** an icon of its own, mdi:... */
  icon?: string;
  show?: 'both' | 'icon' | 'text';
  /** not shown on the card */
  hidden?: boolean;
  /** only shown while this is met, as on a button of one's own */
  show_if?: Rule[];
  /** the button that groups speakers, in a list and a grid: before the other buttons, beside the volume or last */
  place?: 'start' | 'beside' | 'end';
}

export type CoverBg = 'none' | 'calm' | 'strong';

export type Kind =
  | 'light'
  | 'toggle'
  | 'cover'
  | 'media'
  | 'climate'
  | 'battery'
  | 'number'
  | 'binary'
  | 'lock'
  | 'alarm'
  | 'vacuum'
  | 'fan'
  | 'scene'
  | 'person'
  | 'select'
  | 'image'
  | 'timer'
  | 'humidifier'
  | 'update'
  | 'date'
  | 'text';

/** One entity as the card sees it: everything a layout needs to draw it. */
export interface Item {
  key: string;
  id: string;
  row: EntityRow;
  /** the name is the room's (name_mode: area) */
  byRoom?: boolean;
  so?: HassEntity;
  domain: string;
  kind: Kind;
  name: string;
  icon?: string;
  /** main value, e.g. "21,4" / "80" / "Tændt" */
  value: string;
  unit: string;
  /** the line comes from secondary_info */
  subCustom?: boolean;
  /** secondary line */
  sub: string;
  active: boolean;
  unavailable: boolean;
  /** 0..1 when the entity has a natural level (brightness, battery, position, volume) */
  level?: number;
  /** numeric state, if any */
  num?: number;
  /** colour of the entity itself (light colour, alert colour, rule colour) */
  color: string;
  /** css animation from a colour rule */
  anim?: string;
  /** animation speed from the colour rule, as a factor on the durations */
  animSpeed?: number;
  /** colour and animation a rule gave the status indicator or the icon alone */
  indColor?: string;
  indAnim?: string;
  iconColor?: string;
  /** 0..1 "warmth", used by the thermal theme */
  heat: number;
  attention: boolean;
  group?: string;
  /** the choices of a select entity */
  options?: string[];
}

export interface SectionItem {
  key: string;
  section: true;
  label?: string;
  divider?: boolean;
}
