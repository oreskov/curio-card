/* Buttons of your own, shared by the welcome's button block and the separator:
   what each button shows right now, and what a press does. How they look belongs to each of them. */
import type { ActionConfig, CustomButton, HassEntity, HomeAssistant } from './types';
import { litOf, revealAct, tellsCard } from './reveal';
import { translator } from './i18n';
import { sees, type Viewer, type Who } from './viewer';
import { createRequire, toNum } from './engine/filter';
import { levelOf } from './engine/level';
import { fmtNum, stateText } from './engine/model';
import { onNow, turnedBy, turnedOn } from './engine/target';

/** a button of your own, as on the other cards. With an entity it takes its name, icon and state from there, and a tap does what fits it */
export interface WelcomeButton extends CustomButton, Who {
  /** a second press within three seconds is needed */
  confirm?: boolean;
  /** where on the line it stands. Without it the button stands with the rest, where the card's own setting puts them */
  place?: Lane;
  /** what it shows: icon and name, one of them, or without it what the card's own setting says */
  show?: ButtonShow;
  /** in a menu only, and not a button: a small heading over the rows under it, or without a label a thin line */
  type?: 'section' | 'divider';
  label?: string;
  /** a press opens a menu with these. One level only: a button in a menu has no menu of its own */
  menu?: WelcomeButton[];
  /** false: no lines on the menu's rows */
  menu_lines?: boolean;
  /** false: the button doesn't light up when something in its menu is on */
  menu_lit?: boolean;
  /** when a press in the menu closes it. Without it: when the press goes somewhere or opens something, not when it turns something on or off */
  menu_close?: 'always' | 'never';
  /** the menu's corners in px, 0 is straight. Without it they are the theme's */
  menu_radius?: number;
  /** the menu is a list, or every button is a field. Without it: fields from six buttons */
  menu_layout?: 'list' | 'fields';
  /** how strong the theme's light in the menu is, 0 to 100. Without it 60 */
  menu_glow?: number;
  /** without it the light plays when the menu opens and then rests */
  menu_glow_when?: 'open' | 'always';
  /** in a menu: up to two entities whose values stand on the row, such as a room's temperature and humidity */
  values?: string[];
  /** on a separator whose title follows the card that is out: the room the numbers are about while this button's card is */
  area?: string;
  /** the state after the name, yes or no. Without it the card's own setting decides */
  state?: boolean;
}

export type ButtonShow = 'both' | 'icon' | 'text';
/** what a button shows. base: what the ones without a choice of their own show */
export const showOf = (b: { show?: unknown } | undefined | null, base: ButtonShow): ButtonShow => (b?.show === 'both' || b?.show === 'icon' || b?.show === 'text' ? b.show : base);

export type Lane = 'left' | 'center' | 'right';
export const LANES: Lane[] = ['left', 'center', 'right'];
/** the lane of a button. base: where the ones without a place of their own stand. spread shares them out, i of n */
export const laneOf = (b: { place?: unknown } | undefined | null, base: Lane | 'spread', i = 0, n = 1): Lane => (LANES.includes(b?.place as Lane) ? (b!.place as Lane) : base !== 'spread' ? base : LANES[Math.min(2, Math.floor((3 * (2 * i + 1)) / (2 * n)))]);

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : v === undefined || v === null || v === '' ? [] : [v as T]);
const nameOf = (hass: HomeAssistant, id: string) => String(hass.states[id]?.attributes.friendly_name ?? id);

/* ---------------- the buttons ---------------- */
const shows = new WeakMap<object, ReturnType<typeof createRequire>>();
/** show_if: a condition without an entity of its own is about the button's entity */
function showIf(hass: HomeAssistant, b: WelcomeButton): boolean {
  if (!Array.isArray(b.show_if) || !b.show_if.length) return true;
  if (!shows.has(b)) shows.set(b, createRequire(b.show_if));
  const req = shows.get(b); const id = b.entity && hass.states[b.entity] ? b.entity : Object.keys(hass.states)[0];
  return !req || (!!id && req({ id, so: hass.states[id], hass }));
}
/** what a tap does when nothing is chosen: what can be turned on and off is, what can be started is, and the rest opens */
export function defaultTap(e: string): ActionConfig {
  const d = e.split('.')[0];
  if (['light', 'switch', 'fan', 'input_boolean', 'siren', 'humidifier', 'group'].includes(d)) return { action: 'toggle' } as ActionConfig;
  const run = ({ scene: 'scene.turn_on', script: 'script.turn_on', button: 'button.press', input_button: 'input_button.press', media_player: 'media_player.media_play_pause' } as Record<string, string>)[d];
  return (run ? { action: 'perform-action', perform_action: run, target: { entity_id: e } } : { action: 'more-info' }) as ActionConfig;
}

/** it can have a state to tell: from its own entity, or from what its tap turns on and off */
export const canTell = (hass: HomeAssistant | undefined, x: WelcomeButton): boolean => (x.entity ? !['scene', 'button', 'input_button'].includes(x.entity.split('.')[0]) : !revealAct(x.tap_action) && turnedBy(hass, x.tap_action).length > 0);

/** a value on a row: its kind, what it says, and the name of what measures it */
export interface Cell { k: string; v: string; n?: string; /** the card is out: the word for it */ out?: string }
/** the card a button shows and hides: is it out, and the word for it */
export interface CardOut { on: boolean; say: string }
export const cardOut = (hass: HomeAssistant | undefined, on: boolean): CardOut => ({ on, say: translator(hass?.locale?.language ?? hass?.language ?? 'en')(on ? 'bm_out' : 'bm_away') });
/** a button as it is drawn now. key tells it from the others while it waits for its second press */
export interface Btn { /** in a menu: a heading, or a line when it has no name */ head?: boolean; /** the rows of its menu */ menu?: Btn[]; /** in a menu: how much it is on, 0 to 100, or null when that says nothing about it */ lv?: number | null; /** in a menu: its values, each with its kind, so the same kind stands in one column */ vals?: Cell[]; key: string; name: string; icon: string; e: string; on: boolean; dead: boolean; state: string; b: WelcomeButton; /** the entity its state comes from, when the tap says it and not an entity of its own */ s?: string; /** the card its tap shows and hides */ card?: CardOut }
/** the buttons of a list together with the ones in their menus */
export const withMenus = (l: unknown): WelcomeButton[] => arr<WelcomeButton>(l).filter((x) => x && typeof x === 'object').flatMap((x) => [x, ...arr<WelcomeButton>(x.menu).filter((y) => y && typeof y === 'object')]);
/** a heading or a line between the rows of a menu */
export const isHead = (x: unknown): boolean => { const k = (x as { type?: unknown } | null)?.type; return k === 'section' || k === 'divider'; };
/** a heading stands over at least one row, and a line between two: the others say nothing */
const heads = (l: Btn[]): Btn[] => l.filter((x, i) => !x.head || (!!l[i + 1] && !l[i + 1].head && (!!x.name || l.slice(0, i).some((y) => !y.head))));
/** what a row in a menu tells besides its name */
function row(hass: HomeAssistant, x: WelcomeButton, so: HassEntity | undefined, on: boolean): Pick<Btn, 'lv' | 'vals'> {
  const d = so?.entity_id.split('.')[0] ?? ''; const dead = !so || so.state === 'unavailable' || so.state === 'unknown';
  const lv = dead ? null : ['light', 'fan', 'cover', 'valve'].includes(d) ? Math.round(levelOf(so)?.v ?? 0) : d === 'media_player' ? (on ? Math.round(levelOf(so)?.v ?? 0) : 0) : ['switch', 'input_boolean', 'siren', 'humidifier', 'group', 'binary_sensor', 'lock', 'vacuum'].includes(d) ? (on ? 100 : 0) : null;
  const vals = arr<string>(x.values).filter((id) => typeof id === 'string' && !!hass.states[id]).slice(0, 2).map((id) => {
    const s = hass.states[id]; const a = s.attributes; const c = id.startsWith('climate.') && a.current_temperature != null;
    const off = s.state === 'unavailable' || s.state === 'unknown';
    return { n: nameOf(hass, id), k: c ? 'temperature' : String(a.device_class ?? a.unit_of_measurement ?? id.split('.')[0]), v: c ? `${fmtNum(a.current_temperature, hass.locale?.language ?? hass.language ?? 'en')}°` : off ? '–' : stateText(hass, s).replace(/\s*°[CF]$/, '°') };
  });
  return { lv, ...(vals.length ? { vals } : {}) };
}
/** the buttons this person sees right now. key tells whose they are */
export const btnsOf = (hass: HomeAssistant, list: unknown, u: Viewer, key: string, inner = false): Btn[] => arr<WelcomeButton>(list).flatMap((x, k): Btn[] => {
  if (!x || typeof x !== 'object' || !sees(x, u) || !showIf(hass, x)) return [];
  if (isHead(x)) return inner ? [{ key: `${key}-${k}`, name: x.type === 'section' ? String(x.label ?? '').trim() : '', icon: '', e: '', on: false, dead: true, state: '', b: x, head: true }] : [];
  const so = x.entity ? hass.states[x.entity] : undefined; const dom = x.entity?.split('.')[0] ?? '';
  // a menu lights up when something in it is on, and nobody gets one with nothing in it
  if (!inner && Array.isArray(x.menu)) {
    const m = heads(btnsOf(hass, x.menu, u, `${key}-${k}m`, true)); if (x.menu.some((y) => y && !isHead(y)) && !m.length) return [];
    return [{ key: `${key}-${k}`, name: x.name || '', icon: x.icon || 'mdi:menu-open', e: '', on: x.menu_lit !== false && m.some((y) => y.on), dead: !m.length, state: '', b: x, menu: m }];
  }
  const lit = litOf(x.tap_action); if (lit === 'closed') return [];
  // without an entity of its own it shows how what it turns on and off is
  const by = !x.entity && !lit ? turnedOn(hass, x.tap_action) : undefined;
  const act = dom !== 'scene' && dom !== 'button' && dom !== 'input_button' && dom !== 'script' || so?.state === 'on';
  const on = lit ? lit === 'on' : by ? by.on : !!so && act && onNow(so);
  return [{ key: `${key}-${k}`, name: x.name || (x.entity ? nameOf(hass, x.entity) : ''), icon: x.icon ?? '', e: x.entity ?? '', on, dead: lit === 'gone' || !!x.entity && (!so || so.state === 'unavailable'), state: by ? stateText(hass, by.so) : so && act ? stateText(hass, so) : '', b: x, ...(by ? { s: by.so.entity_id } : {}), ...((lit === 'on' || lit === 'off') && tellsCard(x.tap_action) ? { card: cardOut(hass, lit === 'on') } : {}), ...(inner ? row(hass, x, by?.so ?? so, on) : {}) }];
});
/** what a gesture on the button does, or nothing */
export function actOf(x: Btn, g: 'tap' | 'hold' | 'double_tap'): ActionConfig | undefined {
  if (x.menu && g === 'tap') return { action: 'menu' } as unknown as ActionConfig;
  const a = g === 'tap' ? x.b.tap_action ?? (x.e ? defaultTap(x.e) : undefined) : g === 'hold' ? x.b.hold_action ?? (x.e ? ({ action: 'more-info' } as ActionConfig) : undefined) : x.b.double_tap_action;
  return a?.action && a.action !== 'none' ? a : undefined;
}
/** no gesture does anything, so it is not to look like something to press */
export const inertBtn = (x: Btn): boolean => !actOf(x, 'tap') && !actOf(x, 'hold') && !actOf(x, 'double_tap');
/** on or off can be told to a screen reader */
export const pressedOf = (hass: HomeAssistant, x: Btn): 'true' | 'false' | undefined => { const rv = revealAct(x.b.tap_action); if (rv) return rv.do === 'hide' || rv.page ? undefined : (String(x.on) as 'true' | 'false'); const so = x.e || x.s ? hass.states[x.e || x.s!] : undefined; return so && toNum(so.state) === null && x.state ? (String(x.on) as 'true' | 'false') : undefined; };
