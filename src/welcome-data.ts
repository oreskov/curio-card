/* mode: welcome. The settings, who sees what, and every fact the card tells, worked out as plain data.
   Nothing here draws anything: welcome.ts does, and it only draws again when what comes out of here has changed. */
import type { ActionConfig, HassEntity, HomeAssistant, Rule, ThemeId } from './types';
import type { Reveal } from './reveal';
import { btnsOf, type Btn, type Lane, type WelcomeButton } from './buttons';
import { isIn, personal, sees, type Mine, type Viewer, type Who } from './viewer';
import { areaIdOf, clock, createFilterEngine, createRequire, resolveTarget, splitList, toNum } from './engine/filter';
import { fmtNum, stateText } from './engine/model';
import { countOf, foundOf, minuteOf, sunOf } from './engine/house';
import { momentIn } from './engine/dates';
import { lineOf, momentsOf, type MomentKind } from './moments';
import { guessStory, isTime, tellNow, type Tell } from './stories';
import { fold } from './editor/search';
import { forWords } from './editor/sentence';
import type { Translator } from './i18n';
import type { Screen } from './screen';

/* who sees what, and the buttons, are shared with the separator */
export { defaultTap, type Btn, type WelcomeButton } from './buttons';
export { AS, lookKey, sees, viewerOf, type Viewer, type Who } from './viewer';

export type BlockType = 'clock' | 'greeting' | 'sentence' | 'alert' | 'weather' | 'people' | 'buttons' | 'sun';
export const BLOCK_TYPES: BlockType[] = ['clock', 'greeting', 'sentence', 'alert', 'weather', 'people', 'buttons', 'sun'];
export type TopicType = 'weather' | 'lights' | 'open' | 'price' | 'calendar' | 'text' | 'sun' | 'story' | 'rooms';
export const TOPIC_TYPES: TopicType[] = ['weather', 'rooms', 'lights', 'open', 'price', 'calendar', 'sun', 'story', 'text'];

/** someone in Hvem er hjemme: any entity that tells whether they are home. person lends its picture and name to it, and
    name, picture and icon are its own. A picture of its own comes first, then the icon, then the person's picture */
export interface PersonRow { entity: string; person?: string; name?: string; picture?: string; icon?: string }
/** where a sentence can stand when it leaves the others: by the clock, under the greeting, over the sun, on the ground */
export const PLACES = ['clock', 'text', 'sun', 'ground'] as const;
export type TopicPlace = (typeof PLACES)[number];
export interface Topic {
  /** a place of its own. Without it the topic is part of the sentence, and the keys below do nothing */
  place?: TopicPlace;
  /** pill when not set */
  look?: 'text' | 'pill' | 'tile' | 'number';
  size?: 's' | 'm' | 'l' | 'xl';
  color?: string;
  /** none: no icon */
  icon?: string;
  /** your own small words by the value */
  label?: string;
  type: TopicType;
  entity?: string;
  /** text: your own words, with {state} and {name} from the entity */
  text?: string;
  /** lights, open: only in this area */
  area?: string;
  /** open: count only these, ids or patterns with *. Without it every door and window. rooms: thermometers and thermostats, else one from each area */
  entities?: string[];
  /** rooms: the average, each room, or only those that are colder than low or warmer than high */
  tell?: 'mean' | 'each' | 'odd';
  /** rooms: false says nothing about how many rooms are heating */
  heating?: boolean;
  /** rooms (by their thermometer) taken out of the house, or counted although the card would leave them out */
  without?: string[];
  also?: string[];
  /** price: cheap at or below low, expensive at or above high. Without them the day's own prices decide */
  low?: number;
  high?: number;
  /** price: which one. now when not set. The others need a sensor that knows the hours ahead */
  show?: PriceShow;
  /** price: the sensor's own number is that price, for a sensor that does not know the hours ahead */
  as_is?: boolean;
  /** price: false leaves the number out and only says whether it is cheap. Shown when not set */
  amount?: boolean;
  /** sun: only these moments. Without it all six */
  moments?: MomentKind[];
  /** story: what the entity says in each situation, the first that fits */
  tells?: Tell[];
  /** story from a moment in time: told only when there are at most this many hours left. 24 when not set, 0 for always */
  within?: number;
  /** told only while one of these rules is true */
  only_if?: Rule[];
}
export interface Alert extends Who {
  rules?: Rule[];
  /** with {name}, {state} and {time} */
  text?: string;
  icon?: string;
  color?: string;
  tap_action?: ActionConfig;
  /** the small second line: your own words, or false for none. Without it: how long it has lasted */
  sub?: string | false;
  /** how much it matters. An urgent one comes first and has no cross, a calm one comes last */
  level?: 'calm' | 'urgent';
  /** where it stands and how it looks, when it differs from the block's */
  place?: AlertPlace;
  look?: AlertLook;
  /** buttons of its own on the message */
  buttons?: WelcomeButton[];
  /** several that match become one message, with their names on the second line. A press unfolds them */
  join?: boolean;
}
/** text: under the greeting */
export type AlertPlace = 'text' | 'top' | 'clock' | 'sun' | 'ground';
export const ALERT_PLACES: AlertPlace[] = ['text', 'top', 'clock', 'sun', 'ground'];
export type AlertLook = 'card' | 'fill' | 'pill' | 'line';
export const ALERT_LOOKS: AlertLook[] = ['card', 'fill', 'pill', 'line'];
export interface BlockContent {
  /** greeting: who it greets, or your own text with {greeting} and {name} */
  name?: 'user' | 'home' | 'text';
  text?: string;
  /** greeting: your own text for each part of the day. A part without one uses text, or the usual greeting */
  texts?: Partial<Record<DayPart, string>>;
  /** greeting, people: who, by a person or any other entity. Without it every person */
  people?: (string | PersonRow)[];
  /** sentence */
  topics?: (Topic | TopicType)[];
}
export type DayPart = 'morning' | 'day' | 'evening' | 'night';
export const DAY_PARTS: DayPart[] = ['morning', 'day', 'evening', 'night'];
export const partOf = (min: number): DayPart => (min < 300 ? 'night' : min < 600 ? 'morning' : min < 1080 ? 'day' : 'evening');
export type DateFormat = 'long' | 'short' | 'week' | 'year';
export const DATE_FORMATS: DateFormat[] = ['long', 'short', 'week', 'year'];
export type ClockSpot = 'middle' | 'text';
export const clockSpot = (v: unknown): ClockSpot | undefined => {
  if (v === 'middle' || v === 'text') return v;
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : 0;
  return n >= 75 ? 'text' : n >= 25 ? 'middle' : undefined;
};
export interface Block extends BlockContent, Who {
  type: BlockType;
  /** one person's own content instead of the shared one, by user id */
  own?: Record<string, BlockContent>;
  alerts?: Alert[];
  tap_action?: ActionConfig;
  /** how big its text is, and its colour */
  size?: 's' | 'm' | 'l' | 'xl';
  color?: string;
  /** clock */
  date?: boolean;
  date_format?: DateFormat;
  seconds?: boolean;
  time_format?: '12' | '24';
  weight?: 'thin' | 'normal' | 'bold';
  /** clock, Instrument: the hour's scale under the time */
  scale?: boolean;
  /** sentence: every topic on a line of its own */
  lines?: boolean;
  /** alert: all of them below each other instead of one at a time, and without the cross that puts one aside */
  show_all?: boolean;
  dismiss?: boolean;
  /** alert: where the messages stand and how they look, unless one of them says something else */
  spot?: AlertPlace;
  style?: AlertLook;
  /** weather: another weather entity than the card's, what stands beside the temperature, and more numbers */
  entity?: string;
  note?: 'tomorrow' | 'now' | 'days' | 'none';
  wind?: boolean;
  humidity?: boolean;
  /** people: only their pictures, only those who are home, and whether it says where they are */
  look?: 'full' | 'faces' | 'pill' | 'tile' | 'icon';
  only_home?: boolean;
  where?: boolean;
  /** buttons, which use look too: side by side in their own width, or sharing the width, and whether the state is told */
  buttons?: WelcomeButton[];
  fill?: boolean;
  /** ground: along the bottom, on the ground of the drawing. text: in line with the blocks. side: beside the text when there is room */
  place?: 'ground' | 'text' | 'side';
  align?: 'left' | 'center' | 'right';
  /** clock: where it stands beside the text. None = at the edge, middle = midway between the edge and the text. A number from 0 to 100 is read as the nearest */
  inset?: ClockSpot | number;
  state?: boolean;
  /** only on these screens */
  screens?: Screen[];
  /** sun: the times below the ground, and the trees, which follow the house */
  times?: boolean;
  trees?: boolean;
  /** sun: a press on it takes the card through the next day and night */
  journey?: boolean;
  /** journey: false leaves out the dots on the line, the travelling by itself, or the small things that happen on the way */
  dots?: boolean;
  play?: boolean;
  events?: boolean;
  pace?: 'slow' | 'normal' | 'fast';
  /** sun: says it by itself when the real sun reaches a moment, in the line under the sun or where the greeting is */
  pass?: 'under' | 'greeting';
  /** sun: for so many minutes, 1 when not set */
  pass_time?: number;
}
export interface WelcomeConfig extends Who {
  /** a name makes the card something a press can show and hide */
  reveal?: Reveal;
  /** Home Assistant's own conditions, on its Visibility tab */
  visibility?: unknown;
  type: string;
  mode?: 'welcome';
  theme?: ThemeId;
  scheme?: 'auto' | 'dark' | 'light';
  size?: 'normal' | 'compact';
  /** day: follows the sun. calm: only day and night. dawn, noon, dusk, night: always that sky. none: the theme's own background */
  sky?: 'day' | 'calm' | 'dawn' | 'noon' | 'dusk' | 'night' | 'none';
  /** a person's own words for the sun's moments, with {in} for how long until. | between two lets them take turns */
  sun_texts?: Partial<Record<MomentKind, string>>;
  /** what is said in the minute a moment is reached */
  pass_texts?: Partial<Record<MomentKind, string>>;
  sky_motion?: 'normal' | 'slow' | 'none';
  stars?: boolean;
  house?: boolean;
  sky_weather?: boolean;
  weather?: string;
  /** your own thermometer, instead of the temperature the weather service gives */
  temperature?: string;
  /** which lamps count, for the sentence and the windows of the house: ids or patterns with *. Without it every light */
  lights?: string[];
  card_radius?: number;
  card_background?: 'theme' | 'none' | 'transparent';
  card_opacity?: number;
  hide_border?: boolean;
  hide_shadow?: boolean;
  /** the accent: the sun's line, the weather's icon, and the digits of Instrument */
  color?: string;
  text_align?: 'left' | 'center' | 'right';
  density?: 'compact' | 'normal' | 'airy';
  /** everything below each other, also where there is room side by side */
  stacked?: boolean;
  blocks?: (Block | BlockType)[];
  /** what is different on one kind of screen. Everything else is as above */
  screens?: Partial<Record<Screen, ScreenLook>>;
  /** a person's own theme instead of the shared one, by user id */
  looks?: Record<string, OwnLook>;
}
/** a look of one's own is whole: a scheme or a colour that is not here is the theme's, not the shared one */
export interface OwnLook { theme?: ThemeId; scheme?: 'auto' | 'dark' | 'light'; color?: string }
export type ScreenLook = Partial<Pick<WelcomeConfig, 'size' | 'sky' | 'sky_motion' | 'sky_weather' | 'stars' | 'color' | 'text_align' | 'density' | 'stacked' | 'card_background' | 'card_opacity' | 'card_radius' | 'hide_border' | 'hide_shadow'>>;
/** what can be different per screen, and what it is when nothing is chosen */
export const LOOK: Required<ScreenLook> = { size: 'normal', sky: 'day', sky_motion: 'normal', sky_weather: true, stars: true, color: '', text_align: 'left', density: 'normal', stacked: false, card_background: 'theme', card_opacity: 100, card_radius: -1, hide_border: false, hide_shadow: false };
/** the same settings give the very same object back, so the card can see that nothing has changed */
const forCache = new WeakMap<WelcomeConfig, Partial<Record<Screen, WelcomeConfig>>>();
/** the settings as they are on one kind of screen, with only the blocks that are shown there */
export function forScreen(c: WelcomeConfig, s: Screen): WelcomeConfig {
  let m = forCache.get(c); if (!m) forCache.set(c, m = {});
  return m[s] ??= screened(c, s);
}
function screened(c: WelcomeConfig, s: Screen): WelcomeConfig {
  const { screens, ...rest } = c; const l = screens?.[s]; const all = blocksOf(c);
  const blocks = all.filter((b) => !Array.isArray(b.screens) || b.screens.includes(s));
  if (!l && blocks.length === all.length) return c;
  return { ...rest, ...Object.fromEntries(Object.entries(l ?? {}).filter(([k]) => k in LOOK)), blocks };
}
export const isWelcome = (c?: { mode?: string }): boolean => c?.mode === 'welcome';
export const WEL_KEYS = new Set(['reveal', 'type', 'mode', 'theme', 'scheme', 'size', 'sky', 'house', 'sky_weather', 'weather', 'temperature', 'lights', 'card_radius', 'card_background', 'card_opacity', 'hide_border', 'hide_shadow', 'color', 'text_align', 'density', 'stacked', 'sky_motion', 'stars', 'sun_texts', 'pass_texts', 'screens', 'looks', 'for', 'not_for', 'blocks', 'view_layout', 'grid_options', 'visibility']);
/** doors that have been open for a while: a start most homes can use */
export const ALERT_PRESETS: Record<string, Alert> = {
  open: { rules: [{ conditions: [{ field: 'domain', operator: 'is', value: 'binary_sensor' }, { field: 'device_class', operator: 'in', value: 'door, window, garage_door, opening' }, { field: 'state', operator: 'is', value: 'on', for: '00:10:00' }] }] },
  battery: { rules: [{ conditions: [{ field: 'domain', operator: 'is', value: 'sensor' }, { field: 'device_class', operator: 'is', value: 'battery' }, { field: 'state', operator: 'lt', value: '15' }] }] },
  danger: { rules: [{ conditions: [{ field: 'domain', operator: 'is', value: 'binary_sensor' }, { field: 'device_class', operator: 'in', value: 'moisture, smoke, gas, carbon_monoxide' }, { field: 'state', operator: 'is', value: 'on' }] }] },
  lock: { rules: [{ conditions: [{ field: 'domain', operator: 'is', value: 'lock' }, { field: 'state', operator: 'in', value: 'unlocked, open, jammed', for: '00:10:00' }] }] },
  own: { rules: [{ conditions: [{ field: 'state', operator: 'is', value: '', entity: '', match: 'any' }] }] },
};
export const defaultBlocks = (): Block[] => [
  { type: 'clock' }, { type: 'greeting' }, { type: 'sentence', topics: [{ type: 'weather' }, { type: 'lights' }] },
  { type: 'alert', alerts: [JSON.parse(JSON.stringify(ALERT_PRESETS.open)), JSON.parse(JSON.stringify(ALERT_PRESETS.danger))] }, { type: 'people' }, { type: 'sun' },
];
const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : v === undefined || v === null || v === '' ? [] : [v as T]);
export const blocksOf = (c: WelcomeConfig): Block[] => (Array.isArray(c.blocks) ? c.blocks : defaultBlocks())
  .map((b) => (typeof b === 'string' ? { type: b } : b)).filter((b): b is Block => !!b && BLOCK_TYPES.includes(b.type));
export const topicsOf = (c: BlockContent): Topic[] => (Array.isArray(c.topics) ? c.topics : [{ type: 'weather' as TopicType }, { type: 'lights' as TopicType }])
  .map((x) => (typeof x === 'string' ? { type: x } : x)).filter((x): x is Topic => !!x && TOPIC_TYPES.includes(x.type));

/* ---------------- who ---------------- */
const ownKey = (b: Block, u: Viewer) => Object.keys(b.own ?? {}).find((k) => isIn([k], u));
export const contentFor = (b: Block, u: Viewer): Block => { const k = ownKey(b, u); return k === undefined ? b : { ...b, ...(b.own![k] ?? {}) }; };
/** the theme, light or dark and the accent can be a person's own. The rest of a welcome is made of blocks, which know their own people */
const MINE: Mine = { keys: new Set(['theme', 'scheme', 'color']), whole: ['scheme', 'color'] };
/** the settings with the theme this person sees. Someone without a look of their own gets the shared one */
export const forViewer = (c: WelcomeConfig, u: Viewer): WelcomeConfig => personal(c, u, MINE);


/* ---------------- time ---------------- */
const zone = (hass: HomeAssistant): string | undefined => ((hass.locale as any)?.time_zone === 'server' ? (hass as any).config?.time_zone : undefined);
/** 24 hours or 12, as the person has chosen in Home Assistant */
export function is12(hass: HomeAssistant, lang: string): boolean {
  const f = (hass.locale as any)?.time_format;
  if (f === '12') return true;
  if (f === '24') return false;
  try { return !!new Intl.DateTimeFormat(f === 'system' ? undefined : lang, { hour: 'numeric' }).resolvedOptions().hour12; } catch { return false; }
}
export function timeParts(min: number, h12: boolean): { time: string; ap?: string } {
  const m = ((Math.round(min) % 1440) + 1440) % 1440; const h = Math.floor(m / 60); const mm = String(m % 60).padStart(2, '0');
  return h12 ? { time: `${h % 12 || 12}:${mm}`, ap: h < 12 ? 'AM' : 'PM' } : { time: `${String(h).padStart(2, '0')}:${mm}` };
}
export const timeText = (min: number, h12: boolean) => { const p = timeParts(min, h12); return p.ap ? `${p.time}\u00a0${p.ap}` : p.time; };
/** the ISO week, as calendars here count it */
export function weekOf(key: string): number {
  const d = new Date(`${key}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return Math.ceil(((+d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}
export function dateText(hass: HomeAssistant, d: Date, f: DateFormat | undefined, t: Translator, lang: string): string {
  const w = f === 'short' ? 'short' : 'long';
  const s = new Intl.DateTimeFormat(lang, { weekday: w, day: 'numeric', month: w, ...(f === 'year' ? { year: 'numeric' as const } : {}), timeZone: zone(hass) }).format(d);
  return f === 'week' ? `${s} · ${t('wc_week').replace('{n}', String(weekOf(dayKey(d, hass))))}` : s;
}
export const dayKey = (d: Date, hass: HomeAssistant) => new Intl.DateTimeFormat('en-CA', { timeZone: zone(hass) }).format(d);
/** the day after. Counted in days and not in hours, as a day has 23 or 25 of them when the clocks change */
export const nextDay = (key: string) => new Date(Date.parse(`${key}T12:00:00Z`) + 864e5).toISOString().slice(0, 10);

/* ---------------- sentences: text with pieces that stand out and can be tapped ---------------- */
export interface Bit { /** a time that takes a small letter inside a sentence */ k?: boolean; v: string; b?: boolean; e?: string }
export function bits(tpl: string, vals: Record<string, Bit | string>): Bit[] {
  return tpl.split(/(\{[\w.]+\})/).filter(Boolean).map((s) => {
    const k = /^\{([\w.]+)\}$/.exec(s)?.[1];
    if (!k || !(k in vals)) return { v: s };
    const x = vals[k]; return typeof x === 'string' ? { v: x } : x;
  });
}
const gone = (so?: HassEntity) => !so || so.state === 'unavailable' || so.state === 'unknown';
export const nameOf = (hass: HomeAssistant, id: string) => String(hass.states[id]?.attributes.friendly_name ?? id);

/* ---------------- facts ---------------- */
const firstOf = (hass: HomeAssistant, d: string) => Object.keys(hass.states).filter((id) => id.startsWith(d + '.') && !hass.entities?.[id]?.hidden).sort()[0] as string | undefined;
export const weatherId = (hass: HomeAssistant, c: WelcomeConfig) => c.weather || firstOf(hass, 'weather');
export type SkyWeather = 'clear' | 'few' | 'cloud' | 'wind' | 'gale' | 'fog' | 'rain' | 'pour' | 'sleet' | 'snow' | 'hail' | 'thunder' | 'storm';
export const skyOf = (s?: string): SkyWeather => (({ cloudy: 'cloud', partlycloudy: 'few', fog: 'fog', windy: 'wind', 'windy-variant': 'gale', lightning: 'thunder', rainy: 'rain', hail: 'hail', pouring: 'pour', 'lightning-rainy': 'storm', snowy: 'snow', 'snowy-rainy': 'sleet' } as Record<string, SkyWeather>)[s ?? ''] ?? 'clear');
const MPS: Record<string, number> = { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.447, kn: 0.514, 'ft/s': 0.305 };
const POINTS = ['n', 'nne', 'ne', 'ene', 'e', 'ese', 'se', 'sse', 's', 'ssw', 'sw', 'wsw', 'w', 'wnw', 'nw', 'nnw'];
/** how far rain leans for each pixel it falls, below zero towards the left. The picture looks south, with sunrise at the left, so wind
    from the west comes in from the right. Wind towards or away from you still leans a little, and so does rain without a wind sensor */
export function leanOf(a: Record<string, any> = {}): number {
  const w = toNum(a.wind_speed), p = POINTS.indexOf(String(a.wind_bearing ?? '').toLowerCase()), b = p < 0 ? toNum(a.wind_bearing) : p * 22.5;
  if (w === null) return -0.12;
  const force = Math.min(0.62, (w * (MPS[a.wind_speed_unit] ?? 1 / 3.6)) / 22);
  return Math.round((b === null ? -force : force * Math.sin((b * Math.PI) / 180)) * 50) / 50 || -0.02;
}
const deg = (v: unknown, lang: string) => { const n = toNum(v as any); return n === null ? '' : `${fmtNum(Math.round(n), lang)}°`; };

const areaOf = (hass: HomeAssistant, id: string) => areaIdOf(hass, id) ?? undefined;
export interface Room { id: string; name: string; v: number }
type RoomPick = Pick<Topic, 'entities' | 'without' | 'also'>;
/** areas that are not a room to live in, whatever the season */
const NOT_ROOM = /^(ude|udenfor|udend.*|haven?|forhave|baghave|terrassen?|altanen?|garagen?|carporten?|skuret?|udhuset?|drivhuset?|poolen?|indk.rsel|outside|outdoors?|garden|back ?yard|front ?yard|yard|patio|terrace|balcony|garage|carport|shed|greenhouse|pool|driveway)$/i;
/** every room the card could count, and why some of them stay out: no thermostat while the rest have one, a place outside, or you took it out */
export function roomList(hass: HomeAssistant, x: RoomPick = {}): (Room & { out?: 'you' | 'heat' | 'place' })[] {
  const own = arr<string>(x.entities).flatMap((y) => splitList(String(y))).flatMap((y) => resolveTarget(y, hass));
  const why = new Map<string, 'you' | 'heat' | 'place'>(); let ids = own;
  if (!own.length) {
    const heat = Object.keys(hass.states).filter((y) => y.startsWith('climate.') && !(hass.entities as any)?.[y]?.hidden); const also = arr<string>(x.also), without = arr<string>(x.without);
    const warm = new Map(heat.map((y) => [areaOf(hass, y), y] as const).reverse()); const many = Object.values(hass.areas ?? {}).filter((a: any) => warm.has(a.area_id)).length > 2;
    ids = Object.values(hass.areas ?? {}).flatMap((a: any) => {
      const id = a.temperature_entity_id || warm.get(a.area_id); if (!id) return [];
      const no = without.includes(id) ? 'you' : also.includes(id) ? undefined : many && !warm.has(a.area_id) ? 'heat' : NOT_ROOM.test(String(a.name).trim()) ? 'place' : undefined;
      if (no) why.set(id, no); return [id];
    });
    if (!ids.length) { ids = heat; heat.filter((y) => without.includes(y)).forEach((y) => why.set(y, 'you')); }
  }
  return [...new Set(ids)].map((id) => {
    const so = hass.states[id]; if (gone(so)) return null; const v = toNum((id.startsWith('climate.') || id.startsWith('water_heater.') ? so!.attributes.current_temperature : so!.state) as any); const a = areaOf(hass, id);
    return v === null || v === undefined ? null : { id, v, name: (a && hass.areas?.[a]?.name) || nameOf(hass, id), out: why.get(id) };
  }).filter((y): y is NonNullable<typeof y> => !!y).map((y, _, l) => (l.filter((z) => z.name === y.name).length > 1 ? { ...y, name: nameOf(hass, y.id) } : y));
}
/** the rooms' temperatures: your own list, else the thermometer each area has in Home Assistant, else its thermostat */
export const roomsOf = (hass: HomeAssistant, x?: RoomPick): Room[] => roomList(hass, x).filter((y) => !y.out);
function heatingIn(hass: HomeAssistant, l: Room[]): number {
  const areas = new Set(l.map((x) => areaOf(hass, x.id)).filter(Boolean)); const on = Object.keys(hass.states).filter((id) => id.startsWith('climate.') && hass.states[id].attributes.hvac_action === 'heating' && (l.some((x) => x.id === id) || areas.has(areaOf(hass, id))));
  return new Set(on.map((id) => areaOf(hass, id) ?? id)).size;
}
export const temp1 = (v: number, lang: string) => `${fmtNum(Math.round(v * 10) / 10, lang)}°`;
/** what counts as cold and warm until you say otherwise */
export const roomLimits = (hass: HomeAssistant, x: Pick<Topic, 'low' | 'high'>) => { const f = (hass as any).config?.unit_system?.temperature === '°F'; return { low: x.low ?? (f ? 64 : 18), high: x.high ?? (f ? 77 : 25) }; };
/** the rooms that are told about, each on its own when it can stand on its own */
function oddRooms(hass: HomeAssistant, x: Topic) { const { low, high } = roomLimits(hass, x); const l = roomsOf(hass, x); return { cold: l.filter((r) => r.v < low), warm: l.filter((r) => r.v > high) }; }

/** how many of these are on or open. A group is left out when its own members are there, so nothing counts twice */
function idsIn(hass: HomeAssistant, list: string[], area?: string): string[] {
  const ids = [...new Set(list.flatMap((x) => splitList(String(x))).flatMap((x) => resolveTarget(x, hass)))];
  return ids.filter((id) => {
    const so = hass.states[id]; if ((so?.state !== 'on' && so?.state !== 'open') || (area && areaIdOf(hass, id) !== area)) return false;
    const kids = so.attributes.entity_id; return !(Array.isArray(kids) && kids.some((k: string) => ids.includes(k)));
  });
}
const countIn = (hass: HomeAssistant, list: string[], area?: string): number => idsIn(hass, list, area).length;
/** what stands open, in the words for it: two windows are windows, and only a mix is doors and windows */
const OPEN_KIND: Record<string, string> = { door: 'door', window: 'window', garage_door: 'gate', garage: 'gate', gate: 'gate' };
function openNow(hass: HomeAssistant, x: Topic, t: Translator): { n: number; kind: string; what: string; how: string } {
  const own = arr<string>(x.entities); const ids = own.length ? idsIn(hass, own, x.area) : foundOf(hass, { count: 'open', area: x.area });
  const kinds = [...new Set(ids.map((id) => OPEN_KIND[hass.states[id].attributes.device_class] ?? 'any'))]; const kind = kinds.length === 1 ? kinds[0] : 'any'; const n = ids.length;
  return { n, kind, what: t(`wc_o_${kind}${n === 1 ? '1' : ''}`), how: t(n === 1 ? `wc_y_${kind}` : 'wc_y') };
}
export const lampsOn = (hass: HomeAssistant, c: WelcomeConfig, area?: string): number => { const l = arr<string>(c.lights); return l.length ? countIn(hass, l, area) : countOf(hass, { count: 'light', area }); };
/** the temperature outside: your own thermometer while it has a number, else the weather's */
function tempOf(hass: HomeAssistant, c: WelcomeConfig, wid: string | undefined, lang: string): { d: string; e?: string } {
  const own = c.temperature ? hass.states[c.temperature] : undefined;
  const d = own ? deg(own.state, lang) : '';
  return d ? { d, e: c.temperature } : { d: deg(wid ? hass.states[wid]?.attributes.temperature : undefined, lang), e: wid };
}

export interface Slot { at: number; v: number }
const T_KEYS = ['start', 'start_time', 'hour', 'from', 'time', 'datetime', 'startsAt', 'starts_at', 'time_start'];
const V_KEYS = ['value', 'price', 'total', 'electricity_price', 'price_per_kwh'];
/** the prices ahead, in whichever attribute the integration keeps them (Nord Pool, Energi Data Service, Strømligning and others) */
export function priceSlots(so?: HassEntity): Slot[] {
  const out = new Map<number, number>();
  for (const v of Object.values(so?.attributes ?? {})) {
    if (!Array.isArray(v) || !v.length || typeof v[0] !== 'object' || !v[0]) continue;
    const tk = T_KEYS.find((k) => k in v[0]); const vk = V_KEYS.find((k) => k in v[0]);
    if (!tk || !vk) continue;
    for (const x of v) { const at = x?.[tk] instanceof Date ? +x[tk] : Date.parse(x?.[tk]); const n = Number(x?.[vk]); if (isFinite(at) && x?.[vk] !== null && isFinite(n)) out.set(at, n); }
  }
  return [...out].map(([at, v]) => ({ at, v })).sort((a, b) => a.at - b.at);
}
export type Level = 'low' | 'mid' | 'high';
export function priceNow(so: HassEntity, topic: Pick<Topic, 'low' | 'high'>, now: number, day: (d: Date) => string): { level?: Level; until?: number; today?: boolean; over?: boolean } {
  const slots = priceSlots(so); const cur = toNum(so.state);
  const own = topic.low !== undefined || topic.high !== undefined;
  const today = slots.filter((s) => day(new Date(s.at)) === day(new Date(now)));
  if (!own && today.length < 6) return {};
  const mean = today.reduce((a, s) => a + s.v, 0) / (today.length || 1);
  const band = Math.abs(mean) * 0.15;
  const lv = (v: number): Level => (own ? (topic.high !== undefined && v >= topic.high ? 'high' : topic.low !== undefined && v <= topic.low ? 'low' : 'mid') : v <= mean - band ? 'low' : v >= mean + band ? 'high' : 'mid');
  const at = [...slots].reverse().find((s) => s.at <= now);
  const v = own ? cur ?? at?.v : at?.v ?? cur;
  if (v === undefined || v === null) return {};
  const level = lv(v);
  const next = slots.find((s) => s.at > now && lv(s.v) !== level);
  // judged by today's prices alone, so the words must say so, and also when it lasts past midnight
  return { level, until: next?.at, today: !own, over: !own && !!next && day(new Date(next.at - 1)) !== day(new Date(now)) };
}

/** which price is told. now, the cheapest hour among all that are known, and the average, highest and lowest of the rest of today and of tomorrow */
export const PRICES = ['now', 'best', 'rest', 'max', 'min', 'tomorrow', 'tomorrow_max', 'tomorrow_min'] as const;
export type PriceShow = (typeof PRICES)[number];
/** Strømligning keeps tomorrow's prices on another entity of the same device. Real prices only, never a forecast */
const NEXT_DAY: [RegExp, string][] = [[/^current_price_/, 'tomorrow_available_'], [/^spotprice_/, 'tomorrow_spotprice_']];
export function pricesOf(hass: HomeAssistant, id: string): Slot[] {
  const own = priceSlots(hass.states[id]); const reg = hass.entities as any; const me = reg?.[id]; const key = NEXT_DAY.find(([r]) => r.test(me?.translation_key ?? '')); if (!own.length || !key || !me.device_id) return own;
  const want = me.translation_key.replace(key[0], key[1]); const other = Object.keys(reg).find((x) => reg[x].device_id === me.device_id && reg[x].translation_key === want); const so = other ? hass.states[other] : undefined;
  if (gone(so) || so!.attributes.forecast_data === true) return own;
  const last = own[own.length - 1].at; return [...own, ...priceSlots(so).filter((x) => x.at > last)];
}
/** when a sensor that holds one price says that price is: at 17:45:00, or a full time */
function ownTime(so: HassEntity, now: number, tomorrow: boolean, hass: HomeAssistant): number | undefined {
  const a = String(so.attributes.at ?? so.attributes.start ?? ''); const m = /^(\d\d?):(\d\d)/.exec(a);
  if (m) { const today = dayKey(new Date(now), hass); const [y, mo, d] = (tomorrow ? nextDay(today) : today).split('-').map(Number); return momentIn({ y, m: mo, d, h: Number(m[1]), mi: Number(m[2]) }, zone(hass)); }
  const at = Date.parse(a); return isFinite(at) ? at : undefined;
}
export function priceAhead(hass: HomeAssistant, x: Pick<Topic, 'entity' | 'show' | 'as_is'>, now: number): { v: number; at?: number } | null {
  const so = x.entity ? hass.states[x.entity] : undefined; if (gone(so)) return null; const show = x.show ?? 'now'; const tm = show.startsWith('tomorrow'); const mean = show === 'rest' || show === 'tomorrow';
  if (x.as_is) { const v = toNum(so!.state); return v === null || v === undefined ? null : { v, at: mean ? undefined : ownTime(so!, now, tm, hass) }; }
  const today = dayKey(new Date(now), hass); const all = pricesOf(hass, x.entity!).filter((s) => s.at > now);
  if (show === 'best') {
    // prices can come by the quarter, and a cheap quarter is no use to a machine that runs for an hour
    const gap = all.length > 1 ? Math.min(...all.slice(1).map((s, i) => s.at - all[i].at)) : 36e5; const n = Math.max(1, Math.round(36e5 / gap)); let best: Slot | undefined;
    for (let i = 0; i + n <= all.length; i++) { if (all[i + n - 1].at - all[i].at > 36e5) continue; const v = all.slice(i, i + n).reduce((a, s) => a + s.v, 0) / n; if (!best || v < best.v - 1e-9) best = { at: all[i].at, v }; }
    return best ?? null;
  }
  const l = all.filter((s) => (dayKey(new Date(s.at), hass) === today) !== tm); if (!l.length) return null;
  if (mean) return { v: l.reduce((a, s) => a + s.v, 0) / l.length };
  return l.reduce((a, s) => ((show.endsWith('max') ? s.v > a.v : s.v < a.v) ? s : a));
}
/** a sensor that holds one of the prices says so in its name */
export function guessPrice(hass: HomeAssistant, id: string): PriceShow | undefined {
  const w = `${(hass.entities as any)?.[id]?.translation_key ?? ''} ${id} ${nameOf(hass, id)}`.toLowerCase(); const has = (...l: string[]) => l.some((y) => w.includes(y));
  const tm = has('tomorrow', 'i morgen', 'i_morgen'); const k = has('max', 'highest', 'højest', 'hojest') ? 'max' : has('min', 'lowest', 'lavest') ? 'min' : has('mean', 'average', 'gennemsnit') ? 'rest' : undefined;
  return k && (tm ? (k === 'rest' ? 'tomorrow' : `tomorrow_${k}`) : k) as PriceShow | undefined;
}
/** kl. 22, i morgen kl. 3. The hour never moves to the next line alone */
const whenText = (hass: HomeAssistant, at: number, now: number, t: Translator, lang: string, plain = false) => { const d = new Date(at); return `${plain || dayKey(d, hass) === dayKey(new Date(now), hass) ? '' : `${t('wc_tomorrow')} `}${t('wc_at')}\u00a0${hourText(hass, at, lang)}`; };
/** a whole hour is said as an hour: kl. 20, 8 PM */
const hourText = (hass: HomeAssistant, ms: number, lang: string) => { const h12 = is12(hass, lang); const s = timeText(minuteOf(new Date(ms), hass), h12); return h12 ? s.replace(':00', '') : lang.startsWith('da') ? s.replace(':00', '').replace(/^0(\d)/, '$1') : s; };

/** the price as Home Assistant writes it. A long tail of digits is cut, unless the entity has its own number of decimals */
function priceText(hass: HomeAssistant, so: HassEntity, other?: number): string {
  if (other !== undefined) { const has = /\.(\d+)$/.exec(so.state)?.[1].length ?? 0; const most = Math.abs(other) < 0.1 ? 3 : 2; so = { ...so, state: other.toFixed(has || Math.abs(other) >= 20 ? Math.min(has, most) : most) }; }
  const v = toNum(so.state); const own = (hass.entities as any)?.[so.entity_id]?.display_precision;
  if (v === undefined || v === null || own !== undefined && own !== null || !/\.\d{3,}$/.test(so.state)) return stateText(hass, so);
  return stateText(hass, { ...so, state: v.toFixed(Math.abs(v) < 0.1 ? 3 : 2) });
}

const spanText = (ms: number, t: Translator) => { const n = Math.max(1, Math.round(ms / 6e4)); return n < 60 ? `${n} min` : n < 2880 ? `${Math.floor(n / 60)} ${t('sp_h')}${n % 60 ? ` ${n % 60} min` : ''}` : `${Math.round(n / 1440)} ${t('st_days')}`; };
/** how long until: Om lidt, Om 25 min, Om 2 t 25 min, Om 3 dage */
export const inText = (ms: number, t: Translator): string => (ms < 27e4 ? t('mo_soon') : t('mo_in').replace('{x}', spanText(ms, t)));

/** in the middle of a sentence it begins with a small letter */
const placed = (l: Bit[]): Bit[] => l.map((b, i) => { const before = l.slice(0, i).map((x) => x.v).join('').trimEnd(); return b.k && before && !/[.!?:]$/.test(before) ? { ...b, v: b.v[0].toLowerCase() + b.v.slice(1) } : b; });
/** the words for one of the sun's moments: the person's own, or the card's */
export function momentBits(c: WelcomeConfig, m: { k: MomentKind; at: number }, now: number, t: Translator): Bit[] {
  const v = { v: inText(m.at - now, t), b: true, k: true };
  return placed(bits(lineOf(String(c.sun_texts?.[m.k] || t(`mo_${m.k}_l`)), m.at), { om: v, in: v }));
}
/** ms until the moment an entity holds. A day without a time counts from midnight, where the house is */
function leftOf(so: HassEntity, now: number, hass: HomeAssistant): number | null {
  if (/^\d{4}-\d\d-\d\d$/.test(so.state)) return (Date.parse(`${so.state}T00:00Z`) - Date.parse(`${dayKey(new Date(now), hass)}T00:00Z`));
  const at = Date.parse(so.state.replace(' ', 'T')); return Number.isNaN(at) ? null : at - now;
}
/** a person's own words with {state}, {name}, {in} (also {om}), {since} and {sensor.any_other} in them */
function told(tpl: string, hass: HomeAssistant, id: string | undefined, now: number, t: Translator): Bit[] {
  const val = (e: string): Bit => { const so = hass.states[e]; return { v: gone(so) ? '–' : isTime(so) ? wait(so!) : stateText(hass, so), b: true, e, k: isTime(so) }; };
  const wait = (so: HassEntity) => {
    const ms = leftOf(so, now, hass); if (ms === null) return stateText(hass, so);
    if (/^\d{4}-\d\d-\d\d$/.test(so.state)) { const d = Math.round(ms / 864e5); return d <= 0 ? t('st_today') : d === 1 ? t('st_tomorrow') : t('mo_in').replace('{x}', `${d} ${t('st_days')}`); }
    return inText(ms, t);
  };
  const vals: Record<string, Bit | string> = {}; const so = id ? hass.states[id] : undefined;
  if (so) {
    vals.state = { v: stateText(hass, so), b: true, e: id }; vals.name = nameOf(hass, id!);
    if (isTime(so)) vals.in = vals.om = { v: wait(so), b: true, e: id, k: true };
    vals.since = { v: spanText(now - Date.parse(String(so.last_changed)), t), b: true, e: id };
  }
  for (const [, e = ''] of tpl.matchAll(/\{(\w+\.\w+)\}/g)) vals[e] = val(e);
  return placed(bits(tpl, vals));
}

/** one thing the sentence tells, or null while there is nothing to tell */
export function topicBits(hass: HomeAssistant, c: WelcomeConfig, x: Topic, t: Translator, lang: string): Bit[] | null {
  const now = clock.now();
  if (x.only_if?.length) { const req = createRequire(x.only_if); const own = x.entity && hass.states[x.entity] ? x.entity : Object.keys(hass.states)[0]; if (req && !(own && req({ id: own, so: hass.states[own], hass }))) return null; }
  const at = (ms: number) => hourText(hass, ms, lang);
  const dark = sunOf(hass, new Date(now))?.light === false;
  switch (x.type) {
    case 'weather': {
      const id = x.entity || weatherId(hass, c); const so = id ? hass.states[id] : undefined;
      const { d, e } = tempOf(hass, x.entity ? { ...c, temperature: undefined } : c, gone(so) ? undefined : id, lang);
      if (gone(so)) return d ? bits(t('wc_s_weather_t'), { t: { v: d, b: true, e } }) : null; // some services say sunny all night
      const w = t(`wc_w_${dark && so!.state === 'sunny' ? 'clear-night' : so!.state}`, '');
      return bits(t(d && w ? 'wc_s_weather' : d ? 'wc_s_weather_t' : 'wc_s_weather_w'), { t: { v: d, b: true, e }, w: { v: w, e: d ? undefined : id, b: !d } }).filter((b) => b.v);
    }
    case 'lights': {
      const n = lampsOn(hass, c, x.area); const a = x.area ? hass.areas?.[x.area]?.name : undefined;
      return bits(t(`wc_s_lights${n ? (n === 1 ? '1' : '') : '0'}${a ? '_a' : ''}`), { n: { v: n === 1 ? t('wc_one_lamp') : `${n}\u00a0${t('wc_lamps')}`, b: true }, off: { v: t('wc_off'), b: true }, a: a ?? '' });
    }
    case 'open': {
      const { n, what, how } = openNow(hass, x, t); const a = x.area ? hass.areas?.[x.area]?.name : undefined;
      return bits(t(`wc_s_open${n ? '' : '0'}${a ? '_a' : ''}`), { n: { v: String(n), b: true }, x: what, y: how, c: { v: t('wc_closed'), b: true }, a: a ?? '' });
    }
    case 'sun': {
      const own = arr<MomentKind>(x.moments); const m = momentsOf(hass, now).find((y) => !own.length || own.includes(y.k)); if (!m) return null;
      return momentBits(c, m, now, t);
    }
    case 'story': {
      const so = x.entity ? hass.states[x.entity] : undefined; const l = arr<Tell>(x.tells); if (gone(so)) return null;
      if (isTime(so)) { const left = leftOf(so!, now, hass); const most = toNum(x.within as any) ?? 24; if (left === null || left < 0 || (most > 0 && left > most * 36e5)) return null; }
      const tell = l[tellNow(hass, x.entity!, l)];
      return tell && !tell.quiet ? told(tell.text, hass, x.entity, now, t) : null;
    }
    case 'rooms': {
      const l = roomsOf(hass, x); if (!l.length) return null; const list = (r: Room[]) => r.flatMap((y, i): Bit[] => [{ v: `${i ? ', ' : ''}${y.name} ` }, { v: temp1(y.v, lang), b: true, e: y.id }]);
      if (x.tell === 'odd') { const { cold, warm } = oddRooms(hass, x); const out: Bit[] = []; if (cold.length) out.push({ v: `${t('wc_s_cold')} ` }, ...list(cold), { v: '.' }); if (warm.length) out.push({ v: `${out.length ? ' ' : ''}${t('wc_s_warm')} ` }, ...list(warm), { v: '.' }); return out.length ? out : null; }
      const n = x.heating === false ? 0 : heatingIn(hass, l); const many = { v: String(n), b: true };
      if (l.length === 1) return bits(t(n ? 'wc_s_room_h' : 'wc_s_room'), { r: l[0].name, t: { v: temp1(l[0].v, lang), b: true, e: l[0].id } });
      if (x.tell === 'each') return [...list(l), { v: '.' }, ...(n ? [{ v: ' ' }, ...bits(t(n === 1 ? 'wc_s_heat1' : 'wc_s_heat'), { n: many })] : [])];
      return bits(t(!n ? 'wc_s_rooms' : n === 1 ? 'wc_s_rooms_h1' : 'wc_s_rooms_h'), { t: { v: temp1(l.reduce((a, r) => a + r.v, 0) / l.length, lang), b: true }, n: many });
    }
    case 'price': {
      const so = x.entity ? hass.states[x.entity] : undefined;
      if (gone(so)) return null;
      if (x.show && x.show !== 'now') {
        const p = priceAhead(hass, x, now); if (!p) return null;
        return bits(t(`wc_s_${x.show}${p.at ? '' : '0'}`), { p: { v: priceText(hass, so!, p.v), b: true, e: x.entity }, u: p.at ? whenText(hass, p.at, now, t, lang, x.show !== 'best') : '' });
      }
      const p = priceNow(so!, x, now, (d) => dayKey(d, hass));
      if (!p.level) return bits(t('wc_s_price'), { p: { v: priceText(hass, so!), b: true, e: x.entity } });
      const n = x.amount !== false && typeof toNum(so!.state) === 'number';
      const w = { v: t(`wc_p_${p.level}${p.today ? '_d' : ''}`), b: true, e: x.entity };
      return bits(t(`wc_s_price_${n ? 'n' : ''}${p.level === 'mid' ? 'mid' : p.over ? 'o' : p.until ? 'u' : 'l'}${p.today && (p.level === 'mid' || !p.until) ? '_d' : ''}`), { n: { v: n ? priceText(hass, so!) : '', b: true, e: x.entity }, p: n ? { v: w.v, b: true } : w, u: p.until ? at(p.until) : '' });
    }
    case 'calendar': {
      const so = x.entity ? hass.states[x.entity] : undefined; const a = so?.attributes; const start = Date.parse(String(a?.start_time ?? '').replace(' ', 'T'));
      if (gone(so) || !a?.message || !isFinite(start)) return null;
      const m = { v: String(a.message), b: true, e: x.entity };
      if (so!.state === 'on') return bits(t('wc_s_cal_now'), { m });
      const d = new Date(start); const days = Math.round((Date.parse(dayKey(d, hass)) - Date.parse(dayKey(new Date(now), hass))) / 864e5);
      const when = days <= 0 ? t('wc_today') : days === 1 ? t('wc_tomorrow') : new Intl.DateTimeFormat(lang, days < 7 ? { weekday: 'long', timeZone: zone(hass) } : { day: 'numeric', month: 'long', timeZone: zone(hass) }).format(d);
      const W = when.charAt(0).toUpperCase() + when.slice(1);
      return bits(t(a.all_day ? 'wc_s_cal_day' : 'wc_s_cal'), { d: W, u: at(start), m });
    }
    case 'text': {
      const so = x.entity ? hass.states[x.entity] : undefined;
      if (x.entity && gone(so)) return null;
      const tpl = x.text || (so ? '{name}: {state}.' : '');
      return tpl ? told(tpl, hass, x.entity, now, t) : null;
    }
  }
}

export const personIds = (hass: HomeAssistant) => Object.keys(hass.states).filter((id) => id.startsWith('person.') && !hass.entities?.[id]?.hidden).sort();
export const rowsOf = (hass: HomeAssistant, l?: (string | PersonRow)[]): PersonRow[] => (Array.isArray(l) ? l.map((x) => (typeof x === 'string' ? { entity: x } : x)).filter((x) => !!x?.entity) : personIds(hass).map((entity) => ({ entity })));
const AWAY = new Set(['not_home', 'away', 'off', 'closed', 'unavailable', 'unknown', 'none', 'false', '0', '']);
/** is someone home by this entity? A person or a tracker says home, a switch or a presence sensor says on, and a sensor that names the room they are in says so as long as it names one */
export const isHome = (so: HassEntity) => { const s = String(so.state).toLowerCase(); return /^(sensor|input_select|select)\./.test(so.entity_id) ? !AWAY.has(s) : s === 'home' || s === 'on'; };
/** on and off are said as home and away. A person or a tracker is said in Home Assistant's own words, whatever its language */
export const whereOf = (hass: HomeAssistant, so: HassEntity, t: Translator) => (/^(person|device_tracker)\./.test(so.entity_id) && (hass as any).formatEntityState ? stateText(hass, so) : so.state === 'on' || so.state === 'home' ? t('wc_home') : so.state === 'off' || so.state === 'not_home' ? t('wc_away') : stateText(hass, so));
/** the person a tracker belongs to in Home Assistant, when it is one and only one */
export function ownerOf(hass: HomeAssistant, id: string): string | undefined {
  const l = id.startsWith('person.') ? [] : personIds(hass).filter((p) => (hass.states[p].attributes.device_trackers as unknown[] | undefined)?.includes?.(id));
  return l.length === 1 ? l[0] : undefined;
}
/** the person whose name stands in the row's name or entity: device_tracker.anna_phone_2, "Annas telefon". Only good for a question, so the card never acts on it */
export function guessOwner(hass: HomeAssistant, x: PersonRow): string | undefined {
  if (x.entity.startsWith('person.')) return undefined;
  const words = (s: string) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const said = [x.name ?? '', nameOf(hass, x.entity), x.entity.split('.')[1] ?? ''].flatMap(words);
  const l = personIds(hass).filter((p) => { const n = words(nameOf(hass, p))[0]; return !!n && n.length > 1 && said.some((w) => w === n || w === `${n}s`); });
  return l.length === 1 ? l[0] : undefined;
}
export const rowName = (hass: HomeAssistant, x: PersonRow) => x.name || nameOf(hass, x.person && hass.states[x.person] ? x.person : x.entity);
/** the picture a row gets, when no icon was chosen instead */
export function rowPic(hass: HomeAssistant, x: PersonRow): string | undefined {
  if (x.picture || x.icon) return x.picture || undefined;
  for (const id of [x.person, x.entity, ownerOf(hass, x.entity)]) { const p = id && hass.states[id]?.attributes.entity_picture; if (p) return String(p); }
  return undefined;
}
export const joinNames = (l: string[], and: string) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${and} ${l[l.length - 1]}`);

/* ---------------- what needs you ---------------- */
type Engine = ReturnType<typeof createFilterEngine>;
interface Seeker { engine: Engine; require: ReturnType<typeof createRequire>; target?: string }
/** One rule finds its own entities, like the card's filter. A rule that only looks at entities it names has one answer for the house */
const seekers = new WeakMap<Alert, Seeker[]>();
export function alertHits(hass: HomeAssistant, a: Alert): string[] {
  let l = seekers.get(a);
  if (!l) {
    l = arr<Rule>(a.rules).filter((r) => r?.conditions?.length).map((r) => (r.conditions.some((c) => !String(c.entity ?? '').trim())
      ? { engine: createFilterEngine({ include: [{ conditions: r.conditions }] }), require: null }
      : { engine: null, require: createRequire([r]), target: String(r.conditions[0].entity) }));
    seekers.set(a, l);
  }
  const out = new Set<string>();
  for (const s of l) {
    if (s.engine) s.engine.update(hass).filter((id) => !hass.entities?.[id]?.hidden).forEach((id) => out.add(id));
    else if (s.require) {
      const any = Object.keys(hass.states)[0];
      if (any && s.require({ id: any, so: hass.states[any], hass })) out.add(splitList(s.target!).flatMap((x) => resolveTarget(x, hass)).find((id) => hass.states[id]) ?? '');
    }
  }
  return [...out];
}
export interface Hit { key: string; id: string; title: string; sub: string; icon?: string; color?: string; tap?: ActionConfig; level?: 'calm' | 'urgent'; place?: AlertPlace; look?: AlertLook; btns?: Btn[]; many?: { id: string; name: string }[] }
export const OPENS = new Set(['door', 'window', 'garage_door', 'opening', 'gate']);
/** what a message can tell about an entity now: its name, its state, and how long it has been so. A number moves all the time, so it has no time */
export function factsOf(hass: HomeAssistant, id: string, t: Translator) {
  const so = hass.states[id]; const num = so ? toNum(so.state) !== null : false;
  const since = so && !num ? Date.parse(so.last_changed ?? '') : NaN; const ms = clock.now() - since;
  return { so, n: so ? nameOf(hass, id) : '', st: so ? stateText(hass, so) : '', num, ms, time: isFinite(ms) ? lasted(ms, t) : '' };
}
/** "12 min", or "just now" within the first */
export const lasted = (ms: number, t: Translator) => (ms < 60000 ? t('wc_just') : forWords(Math.floor(ms / 60000) * 60000, t).split(' ').slice(0, 4).join(' '));
/** between the keys of several gathered in one message */
export const ALSO = ' & ';
export function hitsOf(hass: HomeAssistant, alerts: Alert[], u: Viewer, t: Translator): Hit[] {
  const out: Hit[] = [];
  alerts.forEach((a, i) => {
    if (!a || !sees(a, u)) return;
    const mine: Hit[] = [];
    for (const id of alertHits(hass, a)) {
      const { so, n, st, num, ms, time } = factsOf(hass, id, t);
      const dc = so?.attributes.device_class;
      const title = a.text ? bits(a.text, { name: n, state: st, time, names: n, count: '1' }).map((b) => b.v).join('') : id.startsWith('binary_sensor.') && OPENS.has(dc) ? t(dc === 'window' ? 'wc_a_open_w' : 'wc_a_open').replace('{name}', n) : dc === 'battery' && num ? t(/batter/i.test(n) ? 'wc_a_batt_n' : 'wc_a_batt').replace('{name}', n).replace('{state}', st) : `${n}: ${st}`;
      // put aside with the cross it stays away until it happens again; a number moves all the time, so it stays away for half a day
      mine.push({ key: `${id}|${a.text ?? ''}|${num ? 'n' : so?.last_changed ?? ''}`, id, title, sub: a.sub === false ? '' : a.sub ? bits(a.sub, { name: n, state: st, time, names: n, count: '1' }).map((b) => b.v).join('') : time && !a.text?.includes('{time}') ? (ms < 60000 ? time : t('wc_a_for').replace('{time}', time)) : '', icon: a.icon, color: a.color, tap: a.tap_action });
    }
    if (a.join && mine.length > 1) {
      const l = mine.map((h) => ({ id: h.id, name: hass.states[h.id] ? nameOf(hass, h.id) : h.id })).filter((x) => x.name); const names = joinNames(l.map((x) => x.name), t('wc_and')); const dcs = new Set(mine.map((h) => hass.states[h.id]?.attributes.device_class));
      const kind = [...dcs].every((x) => x === 'window') ? 'w' : [...dcs].every((x) => x === 'door') ? 'd' : [...dcs].every((x) => x === 'battery') ? 'b' : [...dcs].every((x) => OPENS.has(x)) ? 'o' : 'x';
      mine.splice(0, mine.length, { ...mine[0], key: mine.map((h) => h.key).join(ALSO), many: l,
        // your own words, when they fit more than one: with {names} or {count}, or about none in particular
        title: a.text && !/\{(name|state|time)\}/.test(a.text) ? bits(a.text, { names, count: String(mine.length) }).map((b) => b.v).join('') : t('wc_j_' + kind).replace('{n}', String(mine.length)),
        sub: a.sub === false || a.text?.includes('{names}') ? '' : a.sub && !/\{(name|state|time)\}/.test(a.sub) ? bits(a.sub, { names, count: String(mine.length) }).map((b) => b.v).join('') : names });
    }
    out.push(...mine.map((h) => { const btns = arr<WelcomeButton>(a.buttons).length ? btnsOf(hass, a.buttons, u, `a${i}-${h.id}`) : []; return { ...h, ...(a.level ? { level: a.level } : {}), ...(a.place ? { place: a.place } : {}), ...(a.look ? { look: a.look } : {}), ...(btns.length ? { btns } : {}) }; }));
  });
  // what is urgent stands first and what is calm last. Otherwise the order in the editor counts
  const rank = (h: Hit) => (h.level === 'urgent' ? 0 : h.level === 'calm' ? 2 : 1);
  return out.map((h, i) => [h, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([h]) => h);
}
const HUSH = 'curio-welcome-hush';
const readHush = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(HUSH) ?? '{}') ?? {}; } catch { return {}; } };
let hushed: Record<string, number> | undefined;
/** a gathered message is put aside when each of its own is, so one that is new brings it back and one that is solved does not */
export const isHushed = (keys: string) => { hushed ??= readHush(); return keys.split(ALSO).every((key) => { const at = hushed![key]; return !!at && clock.now() - at < (key.endsWith('|n') ? 432e5 : 6048e5); }); };
export function hush(keys: string) {
  const now = clock.now(); const all = readHush();
  hushed = { ...Object.fromEntries(Object.entries(all).filter(([, at]) => now - at < 6048e5)), ...Object.fromEntries(keys.split(ALSO).map((k) => [k, now])) };
  try { localStorage.setItem(HUSH, JSON.stringify(hushed)); } catch { /* private mode: it stays away until the page is loaded again */ }
}

/** back again: what was put aside is told once more */
export function unhush(keys: string) {
  const all = readHush(); keys.split(ALSO).forEach((k) => delete all[k]); hushed = all;
  try { localStorage.setItem(HUSH, JSON.stringify(all)); } catch { /* private mode: it was only kept on this page */ }
}
/** the same thing under another key: it stays put aside, and no longer than it would have been */
export function hushAlso(key: string, from: string) {
  const at = hushedAt(from); if (!at) return;
  hushed = { ...readHush(), [key]: at };
  try { localStorage.setItem(HUSH, JSON.stringify(hushed)); } catch { /* private mode: it is only kept on this page */ }
}
/** when it was put aside, or 0 */
export const hushedAt = (key: string): number => (hushed ??= readHush())[key] ?? 0;

/* ---------------- everything the card draws ---------------- */
export interface Person { id: string; name: string; home: boolean; where: string; pic?: string; icon?: string }
export interface Forecast { temperature?: number; templow?: number; condition?: string; datetime?: string }
/** a sentence with a place of its own: the whole of it, and the same in few words */
export interface Note { v: string; l: string; icon: string; bits: Bit[]; at: TopicPlace; x: Topic }
export type Part = { type: BlockType; i: number; tap?: ActionConfig } & Partial<{ time: string; ap: string; sec: boolean; date: string; text: string; lines: Bit[][]; notes: Note[]; hits: Hit[]; own: boolean; people: Person[]; icon: string; temp: string; note: string; e: string; days: Day[]; btns: Btn[]; more: { icon: string; v: string }[]; one: Block }>;
export interface Day { d: string; icon: string; hi: string; lo: string }
export interface Model { parts: Part[]; min: number; rise: number; set: number; sun: boolean; left: number; up: boolean; lamps: number; weather: SkyWeather; /** how far rain leans, see leanOf */ lean: number; blank: boolean; h12: boolean }
const W_ICON: Record<string, string> = { 'clear-night': 'mdi:weather-night', cloudy: 'mdi:weather-cloudy', exceptional: 'mdi:alert-circle-outline', fog: 'mdi:weather-fog', hail: 'mdi:weather-hail', lightning: 'mdi:weather-lightning', 'lightning-rainy': 'mdi:weather-lightning-rainy', partlycloudy: 'mdi:weather-partly-cloudy', pouring: 'mdi:weather-pouring', rainy: 'mdi:weather-rainy', snowy: 'mdi:weather-snowy', 'snowy-rainy': 'mdi:weather-snowy-rainy', sunny: 'mdi:weather-sunny', windy: 'mdi:weather-windy', 'windy-variant': 'mdi:weather-windy-variant' };

/** the same fact in few words, for a sentence that has a place of its own: a value and what it is */
export function shortOf(hass: HomeAssistant, c: WelcomeConfig, x: Topic, b: Bit[], t: Translator, lang: string, dark: boolean): Pick<Note, 'v' | 'l' | 'icon'> {
  const so = x.entity ? hass.states[x.entity] : undefined; const bold = b.filter((y) => y.b).map((y) => y.v); const now = clock.now();
  const say = (v: string, l: string, icon: string) => ({ v, l: x.label || l, icon: x.icon === 'none' ? '' : x.icon || icon });
  switch (x.type) {
    case 'rooms': { const l = roomsOf(hass, x); const n = x.heating === false ? 0 : heatingIn(hass, l); return say(temp1(l.reduce((a, r) => a + r.v, 0) / (l.length || 1), lang), `${l.length === 1 ? l[0].name : t('wc_n_house')}${n ? ` · ${t(l.length === 1 ? 'wc_n_heat0' : n === 1 ? 'wc_n_heat1' : 'wc_n_heat').replace('{n}', String(n))}` : ''}`, n ? 'mdi:fire' : 'mdi:home-thermometer-outline'); }
    case 'weather': {
      const id = x.entity || weatherId(hass, c); const s = id ? hass.states[id]?.state ?? '' : ''; const k = dark && s === 'sunny' ? 'clear-night' : s; const w = t(`wc_w_${k}`, '');
      const d = tempOf(hass, x.entity ? { ...c, temperature: undefined } : c, id, lang).d;
      return say(d || w, d ? w : '', W_ICON[k] ?? 'mdi:thermometer');
    }
    case 'lights': { const n = lampsOn(hass, c, x.area); return say(String(n), withArea(hass, t(n === 1 ? 'wc_n_lamp' : 'wc_n_lamps'), x.area), n ? 'mdi:lightbulb-on-outline' : 'mdi:lightbulb-outline'); }
    case 'open': { const { n, kind, what, how } = openNow(hass, x, t); return say(String(n), withArea(hass, n && kind !== 'any' ? `${what} ${how}` : t(n === 1 ? 'wc_n_open1' : 'wc_n_open'), x.area), !n ? 'mdi:door-closed' : kind === 'window' ? 'mdi:window-open-variant' : kind === 'gate' ? 'mdi:garage-open-variant' : 'mdi:door-open'); }
    case 'price': {
      // in the editor a place can be chosen before the sensor
      if (!so) return say('', '', 'mdi:flash');
      if (x.show && x.show !== 'now') { const p = priceAhead(hass, x, now); if (!p) return say('', '', 'mdi:flash'); return say(priceText(hass, so!, p.v), `${t(`wc_n_${x.show}`)}${p.at ? ` ${whenText(hass, p.at, now, t, lang, x.show !== 'best')}` : ''}`, /min|best/.test(x.show) ? 'mdi:arrow-down-bold-circle-outline' : /max/.test(x.show) ? 'mdi:arrow-up-bold-circle-outline' : 'mdi:chart-line'); }
      const p = priceNow(so!, x, now, (d) => dayKey(d, hass)); const w = p.level ? t(`wc_n_${p.level}`) : t('wc_n_price');
      return x.amount === false && p.level ? say(w, p.today ? t('wc_n_day') : '', 'mdi:flash') : say(priceText(hass, so!), p.today ? t(`wc_n_${p.level}_d`) : w, 'mdi:flash'); }
    case 'calendar': return say(b.slice(0, b.findIndex((y) => y.b)).map((y) => y.v).join('').replace(/[:\s]+$/, ''), bold[0] ?? '', 'mdi:calendar-blank-outline');
    case 'sun': {
      const own = arr<MomentKind>(x.moments); const m = momentsOf(hass, now).find((y) => !own.length || own.includes(y.k)); if (!m) return say('', b.map((y) => y.v).join(''), 'mdi:weather-sunset');
      const soon = m.at - now < 9e4; const n = t(`mo_${m.k}`); const low = n.toLowerCase();
      return say(soon ? t('wc_n_soon') : spanText(m.at - now, t), soon ? n : t('wc_n_to').replace('{x}', low), M_ICON[m.k]);
    }
    default: {
      // your own words: the first thing that is set in bold is the value. Without one the whole sentence stands there
      const icon = String(so?.attributes.icon ?? '') || (isTime(so) ? 'mdi:clock-outline' : so?.entity_id.startsWith('vacuum.') ? 'mdi:robot-vacuum' : STORY_ICON[(so && guessStory(so)) ?? ''] ?? ''); const nm = so ? nameOf(hass, so.entity_id) : '';
      const v = bold.find((y) => y !== nm); return v ? say(v, nm, icon) : say('', b.map((y) => y.v).join(''), icon);
    }
  }
}
const withArea = (hass: HomeAssistant, s: string, a?: string) => (a && hass.areas?.[a]?.name ? `${s} · ${hass.areas[a].name}` : s);
const M_ICON: Record<MomentKind, string> = { dawn: 'mdi:weather-sunset-up', rising: 'mdi:weather-sunset-up', noon: 'mdi:white-balance-sunny', setting: 'mdi:weather-sunset-down', dusk: 'mdi:weather-sunset-down', midnight: 'mdi:weather-night' };
const STORY_ICON: Record<string, string> = { washer: 'mdi:washing-machine', dishes: 'mdi:dishwasher', car: 'mdi:car-electric', plant: 'mdi:flower', bin: 'mdi:trash-can-outline', vacuum: 'mdi:robot-vacuum' };
export function buildModel(hass: HomeAssistant, c: WelcomeConfig, u: Viewer, fc: Forecast[] | undefined, t: Translator, lang: string): Model {
  const all = blocksOf(c).filter((b) => sees(b, u));
  // 12 or 24 hours chosen on the clock counts for every time in the card
  const tf = all.find((b) => b.type === 'clock')?.time_format; const real = hass;
  if (tf) hass = { ...hass, locale: { ...hass.locale, time_format: String(tf) } } as HomeAssistant;
  const d = new Date(clock.now()); const min = minuteOf(d, hass); const h12 = is12(hass, lang);
  const sun = sunOf(hass, d); const wid = weatherId(hass, c);
  const parts: Part[] = [];
  all.forEach((b0, i) => {
    const b = contentFor(b0, u); const p: Part = { type: b.type, i, tap: b.tap_action, one: b0 };
    if (b.type === 'clock') {
      Object.assign(p, timeParts(min, h12));
      if (b.seconds) p.sec = true;
      if (b.date !== false) p.date = dateText(hass, d, b.date_format, t, lang);
    } else if (b.type === 'greeting') {
      const part = partOf(min); const hi = t(`wc_${part}`);
      const home = rowsOf(hass, b.people).filter((x) => hass.states[x.entity] && isHome(hass.states[x.entity])).map((x) => rowName(hass, x));
      const nm = b.name === 'home' ? joinNames(home, t('wc_and')) : u.name;
      const own = b.name === 'text' ? b.texts?.[part] || b.text : '';
      p.text = own ? bits(own, { greeting: hi, hilsen: hi, name: nm, navn: nm }).map((x) => x.v).join('') : nm ? `${hi}, ${nm}` : hi;
    } else if (b.type === 'sentence') {
      p.lines = []; p.notes = [];
      for (const x of topicsOf(b)) {
        const said = topicBits(hass, c, x, t, lang); if (!said?.length) continue;
        // room by room: each one stands on its own
        if (x.place && PLACES.includes(x.place) && x.type === 'rooms' && x.look !== 'text' && (x.tell === 'odd' || x.tell === 'each')) {
          const odd = oddRooms(hass, x); const one = (r: Room, icon: string) => p.notes!.push({ bits: [], at: x.place!, x: { ...x, entity: r.id }, v: temp1(r.v, lang), l: r.name, icon: x.icon === 'none' ? '' : x.icon || icon });
          if (x.tell === 'each') roomsOf(hass, x).forEach((r) => one(r, 'mdi:thermometer')); else { odd.cold.forEach((r) => one(r, 'mdi:snowflake')); odd.warm.forEach((r) => one(r, 'mdi:fire')); }
        } else if (x.place && PLACES.includes(x.place)) p.notes.push({ bits: said, at: x.place, x, ...shortOf(hass, c, x, said, t, lang, sun?.light === false) }); else p.lines.push(said);
      }
      if (!p.lines.length && !p.notes.length) return;
    } else if (b.type === 'alert') {
      p.hits = hitsOf(real, arr<Alert>(b.alerts), u, t).filter((h) => b.dismiss === false || h.level === 'urgent' || !isHushed(h.key));
      if (!p.hits.length) return;
    } else if (b.type === 'weather') {
      const id = b.entity || wid; const so = id ? hass.states[id] : undefined;
      if (gone(so)) return;
      p.e = id; p.icon = W_ICON[so!.state === 'sunny' && sun?.light === false ? 'clear-night' : so!.state] ?? 'mdi:weather-partly-cloudy';
      p.temp = tempOf(hass, b.entity ? { ...c, temperature: undefined } : c, id, lang).d;
      const today = dayKey(d, hass); const tm = nextDay(today); const f = fc?.find((x) => x.datetime && dayKey(new Date(x.datetime), hass) === tm);
      const fw = f?.condition ? t(`wc_w_${f.condition}`, '') : '';
      const now = stateText(hass, so);
      p.note = b.note === 'none' ? '' : b.note !== 'now' && b.note !== 'days' && f && f.temperature !== undefined && fw ? t('wc_tm').replace('{t}', deg(f.temperature, lang)).replace('{w}', fw) : now;
      if (b.note === 'days') {
        const seen = new Set<string>(); const wd = new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: zone(hass) });
        p.days = (fc ?? []).filter((x) => { const k = x.datetime ? dayKey(new Date(x.datetime), hass) : ''; return k > today && !seen.has(k) && !!seen.add(k); }).slice(0, 5)
          .map((x) => ({ d: wd.format(new Date(x.datetime!)).replace('.', ''), icon: W_ICON[x.condition ?? ''] ?? 'mdi:weather-partly-cloudy', hi: deg(x.temperature, lang), lo: deg(x.templow, lang) }));
      }
      const a = so!.attributes; const w = toNum(a.wind_speed as any), q = toNum(a.humidity as any);
      p.more = [...(b.wind && w !== null ? [{ icon: 'mdi:weather-windy', v: `${fmtNum(Math.round(w), lang)} ${a.wind_speed_unit ?? ''}`.trim() }] : []), ...(b.humidity && q !== null ? [{ icon: 'mdi:water-percent', v: `${fmtNum(Math.round(q), lang)} %` }] : [])];
    } else if (b.type === 'people') {
      p.people = rowsOf(hass, b.people).filter((x) => hass.states[x.entity]).map((x) => { const so = hass.states[x.entity]; return { id: x.entity, name: rowName(hass, x), home: isHome(so), where: whereOf(hass, so, t), icon: x.picture ? undefined : x.icon, pic: rowPic(hass, x) }; });
      if (!p.people.length) return;
      if (b.only_home) { p.people = p.people.filter((x) => x.home); if (!p.people.length) p.note = t('wc_nohome'); }
    }
    if (b.type === 'buttons') {
      p.btns = btnsOf(hass, b.buttons, u, `b${i}`);
      if (!p.btns.length) return;
    }
    parts.push(p);
  });
  const calm = sun ? sun : { rise: 0.25, set: 0.75, light: min >= 360 && min < 1080, left: 0 };
  const weather = c.sky_weather === false ? 'clear' : skyOf(wid ? hass.states[wid]?.state : undefined);
  return { parts, min, rise: calm.rise * 24, set: calm.set * 24, sun: !!sun, left: calm.left, up: calm.light, lamps: c.house === false ? 0 : Math.min(5, lampsOn(hass, c)), weather, lean: weather === 'clear' ? 0 : leanOf(hass.states[wid!]?.attributes), blank: !all.length, h12 };
}

/** the lane a block's buttons stand in without a place of their own, or nothing where there are no lanes: beside the text and in full width */
export const buttonLanes = (b: Block | undefined, c: WelcomeConfig): Lane | undefined => {
  if (!b || b.fill || b.place === 'side') return undefined;
  const a = b.align ?? c.text_align;
  return a === 'center' || a === 'right' ? a : 'left';
};
