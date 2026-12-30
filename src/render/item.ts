/* Item templates for the four layouts. Everything here reads an Item and the render context;
   all state (sliders being dragged, light modes) lives on the card and comes in through ctx. */
import { appIcon, appOf, isVideo, skips, videoText } from '../engine/video';
import { areaName, met } from '../engine/filter';
import { cssColor } from '../engine/color';
import { foretold } from '../engine/target';
import { html, nothing, svg, type LitElement, type TemplateResult } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { ButtonLook, ButtonRow, CardConfig, ControlId, CustomButton, HassEntity, HomeAssistant, Item, Kind, LayoutId } from '../types';
import { PERCENT, speedSpan, type Span } from './numbers';
import { barStyle, type Level } from './meter';
import { pictureFailed, pictureOf } from '../pictures';
import { ownButtons } from './buttons';
import { coverOf } from './cover';
import type { Translator } from '../i18n';
import { interact, type Gesture } from '../interact';
import { sparkPath } from '../engine/history';
import { drawScale, scaleOf } from './scale';
import { GROUP_BTN } from '../personal-card';
import { I } from './icons';
import { alarmBar, alarmPanel, alarmRow, alarmNews, alarmSub, count, timing, type ModeId } from './alarm';
export interface AlarmView { act: ModeId | 'disarm' | 'pick'; code: string; err?: string; busy?: boolean }
import { draft, later } from './pending';
import { dateControls, humidControls, isRange, limits, liveTimer, liveUpdate, rangeRow, rangeStepper, timerBar, timerButtons, timerTimes, updateBar, updateControls, MI } from './more';
import { hueName, stateText } from '../engine/model';
import { devIds, devLook, rowsHere } from './device';
const longestHue = (t: RenderCtx['t']) => Array.from({ length: 24 }, (_, i) => hueName(i * 15, t)).reduce((a, b) => (b.length > a.length ? b : a));
const hueLabel = (ctx: RenderCtx, h: number) => hueName(h, ctx.t);

export type LightMode = 'bri' | 'ct' | 'hue';

export interface RenderCtx {
  more?: (key: string) => unknown;
  hass: HomeAssistant;
  cfg: CardConfig;
  t: Translator;
  lang: string;
  layout: LayoutId;
  history: Record<string, number[]>;
  gesture: (it: Item, g: Gesture) => void;
  call: (domain: string, service: string, data: Record<string, unknown>) => void;
  lightMode: (it: Item) => LightMode;
  setLightMode: (it: Item, m: LightMode) => void;
  /** live value of a slider while it is dragged (0..1) */
  dragValue: (key: string) => number | undefined;
  slider: (key: string, el: HTMLElement, ev: PointerEvent, commit: (v: number) => void, scrolls?: boolean, span?: Span) => void;
  /** set when the card has its own action for a tap on the icon */
  iconTap?: (it: Item, g: Gesture) => void;
  /** which select entity has its choices open */
  selOpen: (it: Item) => boolean;
  toggleSel: (it: Item) => void;
  /** a select's menu closed by itself (a tap outside it, Escape) */
  menuClosed?: (it: Item) => void;
  /** run one of your own buttons */
  button: (it: Item, b: CustomButton, g: Gesture, index: number) => void;
  /** true for a moment after a button was pressed */
  flash: (key: string) => boolean;
  /** the arrow keys on a slider: it moves at once and is sent when the presses stop */
  nudge: (key: string, v: number, commit: (v: number) => void) => void;
  /** which slider is unfolded (tap mode) */
  ctlOpen: (key: string) => boolean;
  setCtl: (key: string | null) => void;
  al: {
    view: (it: Item) => AlarmView | null; open: (it: Item, act: AlarmView['act']) => void; close: (it: Item) => void;
    key: (it: Item, k: string) => void; text: (it: Item, v: string) => void; send: (it: Item, act: ModeId | 'disarm', code?: string) => void;
    armed: (k: string) => boolean; arm: (k: string | null) => void; failed: (it: Item) => boolean; hasDefault: (it: Item) => boolean;
  };
  /** draw the card again, for state that lives in the render code */
  refresh: () => void;
  /** the card itself, for what comes back later */
  host: LitElement;
}

const COLOR_MODES = ['hs', 'rgb', 'rgbw', 'rgbww', 'xy'];
export function lightCaps(it: Item) {
  const m: string[] = it.so?.attributes.supported_color_modes ?? [];
  return {
    bri: m.some((x) => x !== 'onoff'),
    ct: m.includes('color_temp'),
    hue: m.some((x) => COLOR_MODES.includes(x)),
  };
}

const stop = (e: Event) => e.stopPropagation();

/* A button line split by spaces in buttons_order is drawn one part at a time. While a part is drawn, segMode says which
   pieces belong in it. The wide sliders are not pieces of the line: they get a pass of their own above it. */
let segMode: { pre: boolean; fn: (key: string, group?: string) => boolean } | null = null;
/** pieces hidden with button_look, for the item being drawn */
let hideFn: ((key: string, group?: string) => boolean) | null = null;
export const want = (key: string, group?: string) => !hideFn?.(key, group) && (!segMode || (!segMode.pre && segMode.fn(key, group)));
const wantWide = () => !segMode || segMode.pre;
/** the order style of a piece of the button line */
export const ordSt = (ctx: RenderCtx, it: Item, key: string, group?: string) => { const o = orderOf(ctx, it, key, group); return o ? styleMap({ order: o }) : nothing; };
const controlsOn = (ctx: RenderCtx) => ctx.cfg.show_controls !== false;
export const CTL_GROUPS: ControlId[][] = [['brightness', 'kelvin', 'color'], ['cover_buttons', 'cover_position', 'cover_tilt'], ['fan_speed', 'fan_buttons'], ['media_buttons', 'media_progress', 'media_volume', 'media_source'], ['climate_target', 'climate_modes'], ['vacuum_buttons', 'vacuum_fan', 'vacuum_rooms'], ['lock'], ['select'], ['number_slider'], ['alarm_home', 'alarm_away', 'alarm_night', 'alarm_vacation', 'alarm_bypass'],
  ['timer_buttons', 'timer_time'], ['humidity_target', 'humidity_modes'], ['update_install', 'update_backup', 'update_skip'], ['date_day', 'date_time']];
/** names from v1 that mean a v2 control, so an old config keeps its controls */
export const V1_CTL: Record<string, ControlId[]> = {
  media_prev: ['media_buttons', 'media_progress'], media_play_pause: ['media_buttons', 'media_progress'], media_next: ['media_buttons', 'media_progress'], media_mute: ['media_buttons'],
  select_option: ['select'], cover_open_close: ['cover_buttons'], cover_buttons: ['cover_buttons'], fan_speed: ['fan_speed'], climate_target: ['climate_target'], lock: ['lock'],
  vacuum: ['vacuum_buttons'], vacuum_start_pause: ['vacuum_buttons'], vacuum_dock: ['vacuum_buttons'], vacuum_stop: ['vacuum_buttons'], vacuum_return: ['vacuum_buttons'], vacuum_locate: ['vacuum_buttons'],
  vacuum_fan_speed: ['vacuum_fan'], vacuum_clean_area: ['vacuum_rooms'], cover_open: ['cover_buttons'], cover_stop: ['cover_buttons'], cover_close: ['cover_buttons'],
  climate_mode: ['climate_modes'], climate_preset: ['climate_modes'], climate_fan: ['climate_modes'], fan_oscillate: ['fan_buttons'], fan_direction: ['fan_buttons'], fan_toggle: ['fan_speed'], lock_toggle: ['lock'],
};
const ctlCache = new WeakMap<object, string[]>();
const ctlList = (l: string[]) => {
  if (!ctlCache.has(l)) ctlCache.set(l, [...new Set(l.flatMap((x) => V1_CTL[x] ?? [x]))]);
  return ctlCache.get(l)!;
};
/** is this one button, inside a group of buttons, not for the one who looks? */
export const no = (it: Item, part: string) => !!it.row._no?.includes(part);
/** Is this built-in control shown? A list only limits the types it names: controls: [color] leaves a light with only the colour,
    and every other type keeps all of its controls. */
export const hasCtl = (ctx: RenderCtx, it: Item, id: ControlId) => {
  if (it.row._no?.includes(id)) return false;
  const raw = it.row.controls ?? ctx.cfg.controls;
  if (!Array.isArray(raw) || !raw.length) return true;
  const l = ctlList(raw as string[]) as ControlId[];
  const g = CTL_GROUPS.find((x) => x.includes(id));
  return !g || !g.some((x) => l.includes(x)) || l.includes(id);
};

/* ---------------- small parts ---------------- */

/** the picture that stands where the icon does: a cover, an image or a camera. Nothing when it can't be fetched */
function iconPic(ctx: RenderCtx, it: Item): string | undefined {
  const raw = it.kind === 'media' ? it.so?.attributes.entity_picture_local || it.so?.attributes.entity_picture : undefined;
  // an image or camera shows its picture large in tiles and the grid, and small where the icon sits elsewhere
  const url = raw ? (ctx.hass.hassUrl ? ctx.hass.hassUrl(raw) : raw) : it.kind === 'image' && (ctx.layout === 'list' || ctx.layout === 'chips') ? pictureUrl(ctx, it.so) : undefined;
  return pictureOf(url, it.id, ctx.host);
}

function icon(ctx: RenderCtx, it: Item) {
  if (ctx.cfg.show_icon === false) return nothing;
  const pic = iconPic(ctx, it);
  const face = html`${pic ? html`<img src=${pic} alt="" loading="lazy" @error=${() => pictureFailed(pic, it.id, ctx.host)} />` : nothing}
    <ha-state-icon .hass=${ctx.hass} .stateObj=${it.so} .icon=${it.icon}></ha-state-icon>`;
  const tap = ctx.iconTap;
  const ia = it.row.icon_tap_action ?? ctx.cfg.icon_tap_action;
  const ih = it.row.icon_hold_action ?? ctx.cfg.icon_hold_action;
  const idt = it.row.icon_double_tap_action ?? ctx.cfg.icon_double_tap_action;
  const has = (a?: { action?: string }) => !!a && a.action !== 'none';
  const own = has(ia) || has(ih) || has(idt);
  const inert = inertItem(ctx, it);
  if (ia?.action === 'none' && !own && !inert) {
    // the icon itself does nothing, while the rest of the item still does
    return html`<div class="ico noact ${pic ? 'pic' : ''}" @pointerdown=${stop} @click=${stop}>
    ${face}
  </div>`;
  }
  // the icon's own tap, hold and double tap; a gesture nothing is chosen for does what the item does, and one set to nothing does nothing
  if (tap && (own || ((ih || idt) && !inert))) {
    const idbl = it.row.double_tap_action ?? ctx.cfg.double_tap_action;
    return html`<div class="ico tap ${pic ? 'pic' : ''}" role="button" @pointerdown=${stop} ${interact({ on: (g) => tap(it, g), double: has(idt) || (!has(ia) && !idt && has(idbl)) })}>
    ${face}
  </div>`;
  }
  return html`<div class="ico ${pic ? 'pic' : ''}">
    ${face}
  </div>`;
}

function sw(ctx: RenderCtx, it: Item) {
  if (ctx.cfg.show_toggle === false) return nothing;
  return html`<span class="sw ${foretold(it.so) ?? it.active ? 'on' : ''}" aria-hidden="true"></span>`;
}

function bigValue(ctx: RenderCtx, it: Item, cls = 'big') {
  const isTemp = it.unit === '°' || it.unit === '°C' || it.unit === '°F';
  const vc = cls === 'big' ? '' : vcolor(ctx.cfg);
  // Instrument: the number's length, so it fits its tile, and the scale under it
  const panel = ctx.cfg.theme === 'instrument';
  const scale = panel && ctx.cfg.value_scale !== false ? scaleOf(it, ctx.history[it.id]) : null;
  const len = [...String(it.value)].reduce((n, c) => n + (/[.,:\s]/.test(c) ? 0.25 : c === '1' ? 0.4 : 0.5), 0);
  return html`<div class="${cls}${scale ? ' sc' : ''}" style=${panel || vc ? styleMap({ ...(vc ? { '--vc': vc } : {}), ...(panel ? { '--vl': (len + (isTemp ? 0.3 : it.unit ? 0.1 + it.unit.length * 0.23 : 0)).toFixed(2), '--vn': len.toFixed(2), '--un': String(isTemp ? 0 : it.unit.length) } : {}) }) : nothing}>
    <span class="v">${it.value}</span>${it.unit ? html`<span class="${isTemp ? 'deg' : 'u'}">${isTemp ? '°' : it.unit}</span>` : nothing}${scale ? drawScale(scale) : nothing}
  </div>`;
}

/** Instrument: a word in the display gets smaller until it fits its tile */
const wordFit = (ctx: RenderCtx, it: Item) => (ctx.cfg.theme === 'instrument' ? `--vl:${(longest(String(it.value)) * 0.37).toFixed(2)}` : nothing);
/** how much the main value stands out: quiet (on the line under the name), auto (big numbers, words under the name), hero (bigger, coloured; words a size up) */
export type ValueStyle = 'quiet' | 'auto' | 'hero';
const vstyle = (cfg: { value_style?: string }) => (cfg.value_style === 'quiet' || cfg.value_style === 'hero' ? cfg.value_style : 'auto') as ValueStyle;
/** the main value's own colour, when one is chosen: the item's, the title's, neutral or any colour */
function vcolor(cfg: { value_color?: string }): string {
  const v = cfg.value_color;
  if (!v || v === 'auto') return '';
  return v === 'item' ? 'var(--ec)' : v === 'title' ? 'var(--cc-title-c, var(--cc-acc))' : v === 'neutral' ? 'var(--cc-text)' : cssColor(v);
}
const vcStyle = (cfg: { value_color?: string }) => { const c = vcolor(cfg); return c ? styleMap({ '--vc': c }) : nothing; };
/** a switch, light or fan lifts its state word only when Fremhævet is chosen on that entity itself: on the whole card,
 * a big "Tændt" on every switch only repeats what the toggle already shows */
const ownHeroWord = (it: Item) => it.row.value_style === 'hero' && ['light', 'toggle', 'fan'].includes(it.kind) && !it.unit;
/** a word is the main value only where nothing else already says it: a switch shows on or off, media and pictures speak for themselves */
const wordy = (ctx: RenderCtx, it: Item) => ctx.cfg.show_state !== false && !it.unavailable && !!it.value && (ownHeroWord(it) || !['light', 'toggle', 'fan', 'media', 'scene', 'image', 'cover'].includes(it.kind));
/** the longest line a word needs: its longest part, or half of it on two lines */
const longest = (v: string) => Math.max(4, ...v.split(/\s+/).map((w) => w.length), Math.ceil(v.length / 2));
/** a word as the main value: sized to fit its tile, by its longest word and its length on two lines */
function heroWord(ctx: RenderCtx, it: Item) {
  const v = String(it.value);
  const wl = longest(v);
  const c = vcolor(ctx.cfg);
  return html`<div class="hword ${c ? 'vcx' : ''}" style=${styleMap({ '--wl': String(wl), ...(c ? { '--vc': c } : {}) })}>${it.value}</div>`;
}
/** a number as the main value, a step up and coloured with its unit */
const heroBig = (ctx: RenderCtx, it: Item) => bigValue(ctx, it, vcolor(ctx.cfg) ? 'big hero vcx' : 'big hero');

const hasBig = (it: Item) => ((it.kind === 'timer' || it.kind === 'date') && !it.unavailable && /\d/.test(it.value)) || ['number', 'battery', 'climate', 'light', 'fan', 'cover', 'humidifier'].includes(it.kind) && !it.unavailable && (it.unit !== '' || it.kind === 'number');

function graph(ctx: RenderCtx, it: Item, id: string) {
  const h = ctx.history[it.id];
  if (!h || h.length < 2 || ctx.cfg.show_graph === false) return nothing;
  const p = sparkPath(h, 100, 40, 8);
  return html`<svg class="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id=${id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ec)" stop-opacity=".34"></stop><stop offset="1" stop-color="var(--ec)" stop-opacity="0"></stop></linearGradient></defs>
    <path d=${p.area} fill="url(#${id})"></path><path class="ln" d=${p.line}></path>
  </svg>`;
}

/** text that glides when it doesn't fit (see the card's _fitMarquee) */
const mq = (text: unknown) => html`<span class="mq">${text}</span>`;

function levelBar(it: Item) {
  if (it.level === undefined) return nothing;
  return html`<div class="lvl"><div style="--p:${Math.round(it.level * 100)}%"></div></div>`;
}

/* ---------------- sliders ---------------- */

/** level: what the meter should know about the element. It keeps the element's own colour unless told otherwise, but on a Thermal card
    every level is shown in heat. The colour sliders (ct, hue) are their own scale and take no style */
export function slider(ctx: RenderCtx, key: string, value: number, cls: string, commit: (v: number) => void, label: string, level: Partial<Level> = {}) {
  const span = level.span;
  const v = ctx.dragValue(key) ?? value;
  const scale = cls === 'ct' || cls === 'hue' ? cls : undefined; const style = barStyle(ctx.cfg);
  const metered = style !== 'bar';
  // it moves the very value the item shows in large
  const same = /:(bri|pos|pct|num)$/.test(key);
  return html`<div class="slider ${cls} ${metered ? 'mtr' : 'flat'} ${same ? 'same' : ''} ${span ? 'nums' : ''}" role="slider" aria-label=${label} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(v * 100)} tabindex="0"
      @click=${stop} @pointerdown=${(e: PointerEvent) => { stop(e); ctx.slider(key, e.currentTarget as HTMLElement, e, commit, false, span); }}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        ctx.nudge(key, Math.max(0, Math.min(1, v + (e.key === 'ArrowRight' ? 0.05 : -0.05))), commit);
      }}>
    ${metered ? html`<curio-meter .level=${{ v: Math.max(0, Math.min(1, v || 0)), theme: style, scale, own: !(style === 'thermal' && ctx.cfg.theme === 'thermal'), ...level } as Level}></curio-meter>` : html`<div class="trk"><div class="fill" style="width:${(v * 100).toFixed(1)}%"></div>
    <div class="knob" style="left:${(v * 100).toFixed(1)}%"></div></div>`}
    ${span ? html`<curio-numbers .span=${span} .v=${v} .look=${style} .whole=${!!scale}></curio-numbers>` : nothing}
  </div>`;
}
/** an element with a colour of its own keeps it on the meter; the standard colour gives way to the theme's colours */
const ownColor = (it: Item) => it.color !== 'var(--cc-acc)';

const tapMode = (ctx: RenderCtx, it: Item) => (it.row.sliders ?? ctx.cfg.sliders ?? 'tap') === 'tap';

/* list rows have no room for chips: the value itself is the button, and the slider lies on top of the row */
let rowGate: { first?: string } | null = null;

/** the words in the card are short; a tooltip has room for the whole one */
const chipTip = (ctx: RenderCtx, c: { id: string; label: string }) => (c.id === 'bri' ? ctx.t('c_brightness') : c.id === 'ct' ? ctx.t('tip_ct') : c.label);

/** the words over an open slider: its name and what it is at. most: the longest it can be at, out of sight, see over.ts */
const overWords = (name: string, value: string, most?: string) => html`<span class="ovl-n"><span class="mq">${name}</span></span><b>${value}</b><i class="ovl-m" aria-hidden="true">${most ?? (/^\d+ ?%$/.test(value) ? value.replace(/\d+/, '100') : value)}</i>`;

/** A slider that waits behind a small button showing its value. Tapping opens it in place, × closes it. */
export function gated(ctx: RenderCtx, it: Item, chips: { id: string; icon: TemplateResult; label: string; value: string; most?: string; body: () => unknown }[], extra: unknown = nothing) {
  // a chip that isn't shown can't open its slider either, not even from the value on a list row
  if (rowGate && hideFn) chips = chips.filter((c) => !hideFn!(CHIP_KEY[c.id] ?? c.id));
  const open = chips.find((c) => ctx.ctlOpen(`${it.key}:${c.id}`));
  if (rowGate) { rowGate.first = chips[0]?.id; if (!open) return nothing; }
  // in a split line, only the chips of the part being drawn; the open slider goes with its chip
  if (segMode || hideFn) {
    chips = chips.filter((c) => want(CHIP_KEY[c.id] ?? c.id));
    if (!chips.length && extra === nothing) return nothing;
  }
  if (open && chips.includes(open)) {
    // the slider lies on top of the whole item, wide and easy to hit; the chips keep their place underneath
    return html`${rowGate ? nothing : html`<div class="ctl gate"><div class="chips">${chips.map((c) => html`<span class="gc ghost ${chipCls(ctx, it, CHIP_KEY[c.id] ?? c.id)}" data-k=${CHIP_KEY[c.id] ?? c.id} style=${orderOf(ctx, it, CHIP_KEY[c.id] ?? c.id) ? styleMap({ order: orderOf(ctx, it, CHIP_KEY[c.id] ?? c.id)! }) : nothing}>${face(ctx, it, CHIP_KEY[c.id] ?? c.id, c.icon, c.value)}</span>`)}${extra}</div></div>`}
      <div class="ovl" @click=${(e: Event) => { stop(e); if (e.target === e.currentTarget) ctx.setCtl(null); }} @pointerdown=${stop}>
        <div class="ovl-h">${open.icon}${overWords(open.label, open.value !== open.label ? open.value : '', open.most)}
          ${chips.length > 1 ? html`<span class="ovl-sw">${chips.map((c) => html`<button class=${c === open ? 'on' : ''} title=${chipTip(ctx, c)} aria-label=${chipTip(ctx, c)} @click=${(e: Event) => { stop(e); ctx.setCtl(`${it.key}:${c.id}`); }}>${c.icon}</button>`)}</span>` : nothing}
          <button class="gx" title=${ctx.t('close')} aria-label=${ctx.t('close')} @click=${(e: Event) => { stop(e); ctx.setCtl(null); }}>${I.x}</button></div>
        <div class="ovl-s">${open.body()}</div>
      </div>`;
  }
  return html`<div class="ctl gate">
    <div class="chips">${chips.map((c) => html`<button class="gc ${chipCls(ctx, it, CHIP_KEY[c.id] ?? c.id)}" data-k=${CHIP_KEY[c.id] ?? c.id} style=${orderOf(ctx, it, CHIP_KEY[c.id] ?? c.id) ? styleMap({ order: orderOf(ctx, it, CHIP_KEY[c.id] ?? c.id)! }) : nothing} title=${chipTip(ctx, c)} aria-label=${chipTip(ctx, c)} @click=${(e: Event) => { stop(e); ctx.setCtl(`${it.key}:${c.id}`); }}>${face(ctx, it, CHIP_KEY[c.id] ?? c.id, c.icon, c.value)}</button>`)}${extra}</div>
  </div>`;
}

function lightControls(ctx: RenderCtx, it: Item) {
  const lc = lightCaps(it);
  if (!lc.bri) return nothing;
  const caps = { bri: hasCtl(ctx, it, 'brightness'), ct: lc.ct && hasCtl(ctx, it, 'kelvin'), hue: lc.hue && hasCtl(ctx, it, 'color') };
  if (!caps.bri && !caps.ct && !caps.hue) return nothing;
  const a = it.so!.attributes;
  const want = ctx.lightMode(it);
  const mode: LightMode = (want === 'ct' && caps.ct) || (want === 'hue' && caps.hue) || (want === 'bri' && caps.bri) ? want : caps.bri ? 'bri' : caps.ct ? 'ct' : 'hue';
  const kmin = a.min_color_temp_kelvin ?? 2000, kmax = a.max_color_temp_kelvin ?? 6500;
  const on = it.so!.state === 'on';
  // where each slider stands, and what it sends
  const value = (m: LightMode): number => (m === 'ct' ? (a.color_temp_kelvin ? (a.color_temp_kelvin - kmin) / (kmax - kmin) : 0.4) : m === 'hue' ? (Array.isArray(a.hs_color) ? a.hs_color[0] / 360 : 0) : on ? it.level ?? 1 : 0);
  const send = (m: LightMode) => (v: number) => {
    if (m === 'ct') ctx.call('light', 'turn_on', { entity_id: it.id, color_temp_kelvin: Math.round(kmin + v * (kmax - kmin)) });
    else if (m === 'hue') ctx.call('light', 'turn_on', { entity_id: it.id, hs_color: [Math.round(v * 360), Math.max(60, a.hs_color?.[1] ?? 85)] });
    else if (v <= 0.005) ctx.call('light', 'turn_off', { entity_id: it.id });
    else ctx.call('light', 'turn_on', { entity_id: it.id, brightness_pct: Math.max(1, Math.round(v * 100)) });
  };
  const body = (m: LightMode, span?: Span) => slider(ctx, `${it.key}:${m}`, Math.max(0, Math.min(1, value(m))), m === 'bri' ? '' : m, send(m), ctx.t('m_' + m), { span });
  if (tapMode(ctx, it)) {
    const bri = ctx.dragValue(`${it.key}:bri`), ct = ctx.dragValue(`${it.key}:ct`);
    const kelvin = ct !== undefined ? kmin + ct * (kmax - kmin) : a.color_mode === 'color_temp' ? a.color_temp_kelvin : undefined;
    const chips = [
      caps.bri ? { id: 'bri', icon: I.sun, label: ctx.t('m_bri'), value: on || bri !== undefined ? `${Math.round((bri ?? it.level ?? 1) * 100)} %` : ctx.t('m_bri'), body: () => body('bri', PERCENT) } : null,
      caps.ct ? { id: 'ct', icon: I.thermo, label: ctx.t('m_ct'), value: kelvin ? `${Math.round(kelvin / 50) * 50} K` : ctx.t('m_ct'), most: `${kmax} K`, body: () => body('ct', { min: kmin, max: kmax }) } : null,
      caps.hue ? { id: 'hue', icon: I.palette, label: ctx.t('m_hue'), value: Array.isArray(a.hs_color) && a.color_mode !== 'color_temp' ? hueLabel(ctx, a.hs_color[0]) : ctx.t('m_hue'), most: longestHue(ctx.t), body: () => body('hue') } : null,
    ].filter(Boolean) as any[];
    return gated(ctx, it, chips);
  }
  if (!wantWide()) return nothing;
  const modes = [caps.bri ? ['bri', I.sun, ctx.t('m_bri')] : null, caps.ct ? ['ct', I.thermo, ctx.t('m_ct')] : null, caps.hue ? ['hue', I.palette, ctx.t('m_hue')] : null].filter(Boolean) as [LightMode, TemplateResult, string][];
  return html`<div class="ctl">
    ${body(mode)}
    ${modes.length > 1 ? html`<div class="modes">${modes.map(([id, ic, label]) => html`<button class="mode ${mode === id ? 'on' : ''}" @click=${(e: Event) => { stop(e); ctx.setLightMode(it, id); }}>${ic}<span>${label}</span></button>`)}</div>` : nothing}
  </div>`;
}

export function btn(content: TemplateResult, label: string, onClick: () => void, cls = '') {
  return html`<button class="mb ${cls}" aria-label=${label} title=${label} @click=${(e: Event) => { stop(e); onClick(); }}>${content}</button>`;
}

function coverControls(ctx: RenderCtx, it: Item, compact = false) {
  const f = it.so?.attributes.supported_features ?? 0;
  const d = it.domain;
  const svc = d === 'valve' ? ['open_valve', 'stop_valve', 'close_valve', 'set_valve_position'] : ['open_cover', 'stop_cover', 'close_cover', 'set_cover_position'];
  const buttons = html`<div class="mini" data-k=${compact ? nothing : 'cover_buttons'} style=${compact ? nothing : ordSt(ctx, it, 'cover_buttons')}>
    ${no(it, 'cover_open') ? nothing : btn(I.up, ctx.t('open'), () => ctx.call(d, svc[0], { entity_id: it.id }))}
    ${f & 8 && !no(it, 'cover_stop') ? btn(I.stop, ctx.t('stop'), () => ctx.call(d, svc[1], { entity_id: it.id })) : nothing}
    ${no(it, 'cover_close') ? nothing : btn(I.down, ctx.t('close'), () => ctx.call(d, svc[2], { entity_id: it.id }))}
  </div>`;
  const showB = hasCtl(ctx, it, 'cover_buttons'), showP = hasCtl(ctx, it, 'cover_position');
  if (!showB && (!showP || compact)) return nothing;
  if (compact || !showP || !(f & 4) || it.level === undefined) return showB ? (compact ? buttons : want('cover_buttons') ? html`<div class="ctl inl btns" data-k="cover_buttons" style=${ordSt(ctx, it, 'cover_buttons')}>${buttons}</div>` : nothing) : nothing;
  // tilt: a second slider when the cover can tilt
  const tiltV = it.so?.attributes.current_tilt_position;
  const tilt = d === 'cover' && f & 128 && typeof tiltV === 'number' && hasCtl(ctx, it, 'cover_tilt') ? tiltV / 100 : undefined;
  const tiltSet = (v: number) => ctx.call('cover', 'set_cover_tilt_position', { entity_id: it.id, tilt_position: Math.round(v * 100) });
  if (tapMode(ctx, it)) {
    const lvl = it.level; const at = ctx.dragValue(it.key + ':pos') ?? lvl, tilted = ctx.dragValue(it.key + ':tilt') ?? tilt ?? 0;
    return gated(ctx, it, [
      { id: 'pos', icon: I.updown, label: ctx.t('position'), value: `${Math.round(at * 100)} %`, body: () => slider(ctx, it.key + ':pos', lvl, 'pos', (v) => ctx.call(d, svc[3], { entity_id: it.id, position: Math.round(v * 100) }), ctx.t('open'), { span: PERCENT }) },
      ...(tilt !== undefined ? [{ id: 'tilt', icon: I.tilt, label: ctx.t('tilt'), value: `${Math.round(tilted * 100)} %`, body: () => slider(ctx, it.key + ':tilt', tilt, 'pos', tiltSet, ctx.t('tilt'), { span: PERCENT }) }] : []),
    ], showB && want('cover_buttons') ? buttons : nothing);
  }
  if (!wantWide()) return nothing;
  if (tilt !== undefined) return html`<div class="ctl">${slider(ctx, it.key + ':pos', it.level, 'pos', (v) => ctx.call(d, svc[3], { entity_id: it.id, position: Math.round(v * 100) }), ctx.t('open'))}</div>
    <div class="ctl inl">${slider(ctx, it.key + ':tilt', tilt, 'pos', tiltSet, ctx.t('tilt'))}${showB ? buttons : nothing}</div>`;
  if (!showB) return html`<div class="ctl">${slider(ctx, it.key + ':pos', it.level, 'pos', (v) => ctx.call(d, svc[3], { entity_id: it.id, position: Math.round(v * 100) }), ctx.t('open'))}</div>`;
  return html`<div class="ctl inl">
    ${slider(ctx, it.key + ':pos', it.level, 'pos', (v) => ctx.call(d, svc[3], { entity_id: it.id, position: Math.round(v * 100) }), ctx.t('open'))}
    ${buttons}
  </div>`;
}

function fanControls(ctx: RenderCtx, it: Item) {
  const f = it.so?.attributes.supported_features ?? 0;
  const a = it.so?.attributes ?? {};
  // swing and direction: small buttons that light up while on
  const extra = hasCtl(ctx, it, 'fan_buttons') && it.active && want('fan_buttons') ? html`<div class="mini" data-k="fan_buttons" style=${ordSt(ctx, it, 'fan_buttons')}>
    ${f & 2 && typeof a.oscillating === 'boolean' && !no(it, 'fan_swing') ? btn(I.swing, ctx.t('swing'), () => ctx.call('fan', 'oscillate', { entity_id: it.id, oscillating: !a.oscillating }), a.oscillating ? 'on' : '') : nothing}
    ${f & 4 && a.direction && !no(it, 'fan_direction') ? btn(I.turn, ctx.t(a.direction === 'reverse' ? 'dir_reverse' : 'dir_forward'), () => ctx.call('fan', 'set_direction', { entity_id: it.id, direction: a.direction === 'reverse' ? 'forward' : 'reverse' }), a.direction === 'reverse' ? 'on flip' : '') : nothing}
  </div>` : nothing;
  if (!(f & 1) || !hasCtl(ctx, it, 'fan_speed')) return extra === nothing ? nothing : html`<div class="ctl inl btns" data-k="fan_buttons" style=${ordSt(ctx, it, 'fan_buttons')}>${extra}</div>`;
  if (tapMode(ctx, it)) return gated(ctx, it, [{ id: 'pct', icon: I.fan, label: ctx.t('speed'), value: it.active ? `${Math.round((ctx.dragValue(it.key + ':pct') ?? it.level ?? 0) * 100)} %` : ctx.t('speed'), body: () => slider(ctx, it.key + ':pct', it.active ? it.level ?? 0 : 0, '', (v) => ctx.call('fan', 'set_percentage', { entity_id: it.id, percentage: Math.round(v * 100) }), '%', { span: speedSpan(a.percentage_step) }) }], extra);
  if (!wantWide()) return nothing;
  return html`<div class="ctl inl">${slider(ctx, it.key + ':pct', it.active ? it.level ?? 0 : 0, '', (v) => ctx.call('fan', 'set_percentage', { entity_id: it.id, percentage: Math.round(v * 100) }), '%')}${extra}</div>`;
}

/* ---------------- choices from the entity itself: climate modes, a vacuum's suction and rooms ---------------- */

interface Choice { id: string; icon: TemplateResult; label: string; value: string; options: [string, string][]; cur: string[]; multi?: boolean; pick: (v: string[]) => void; go?: string }
const choiceKey = (it: Item, c: Choice) => ({ key: `${it.key}:ch:${c.id}` }) as Item;
const picked = new Map<string, Set<string>>();

function fmtAttr(ctx: RenderCtx, it: Item, attr: string, v: string) {
  const f = (ctx.hass as any).formatEntityAttributeValue;
  if (typeof f === 'function' && it.so) { try { return String(f(it.so, attr, v)); } catch { /* plain */ } }
  return v.replace(/_/g, ' ');
}

/** rooms a vacuum can clean, from its area mapping in Home Assistant (needs HA's clean_area) */
const roomCache = new Map<string, { t: number; list: [string, string][] | null }>();
function vacuumRooms(ctx: RenderCtx, it: Item): [string, string][] | null {
  const hit = roomCache.get(it.id);
  if (hit && Date.now() - hit.t < 60000) return hit.list;
  const ws = (ctx.hass as any).callWS;
  if (typeof ws !== 'function') return null;
  roomCache.set(it.id, { t: Date.now(), list: hit?.list ?? null });
  ws({ type: 'config/entity_registry/get', entity_id: it.id }).then((r: any) => {
    const m = r?.options?.vacuum?.area_mapping;
    const list = m && typeof m === 'object' ? Object.keys(m).filter((k) => m[k] && (!Array.isArray(m[k]) || m[k].length))
      .map((k) => [k, ctx.hass.areas?.[k]?.name ?? k] as [string, string]).sort((a, b) => a[1].localeCompare(b[1], ctx.lang)) : null;
    roomCache.set(it.id, { t: Date.now(), list: list?.length ? list : null });
    ctx.refresh();
  }).catch(() => undefined);
  return hit?.list ?? null;
}

/** another time for a timer. A choice starts it */
export const timerChoice = (ctx: RenderCtx, it: Item): Choice => ({ id: 'dur', icon: MI.clock, label: ctx.t('tm_pick'), value: ctx.t('tm_other'), options: timerTimes(ctx, it), cur: [], pick: ([v]) => ctx.call('timer', 'start', { entity_id: it.id, duration: v }) });
export const timerPick = (ctx: Pick<RenderCtx, 'toggleSel'>, it: Item) => ctx.toggleSel({ key: `${it.key}:ch:dur` } as Item);

function choicesFor(ctx: RenderCtx, it: Item): Choice[] {
  const a = it.so?.attributes ?? {};
  const out: Choice[] = [];
  const list = (attr: string, cur: unknown, id: string, icon: TemplateResult, label: string, svc: [string, string, string], fmt: (v: string) => string) => {
    const l = Array.isArray(a[attr]) ? (a[attr] as unknown[]).map(String) : [];
    if (l.length < 2) return;
    const c = cur === undefined || cur === null ? '' : String(cur);
    out.push({ id, icon, label, value: c ? fmt(c) : label, options: l.map((v) => [v, fmt(v)]), cur: [c], pick: ([v]) => ctx.call(svc[0], svc[1], { entity_id: it.id, [svc[2]]: v }) });
  };
  if (it.kind === 'climate' && hasCtl(ctx, it, 'climate_modes')) {
    const fs = (ctx.hass as any).formatEntityState;
    list('hvac_modes', it.so?.state, 'hvac', I.mode, ctx.t('hvac_mode'), ['climate', 'set_hvac_mode', 'hvac_mode'], (v) => (typeof fs === 'function' && it.so ? String(fs({ ...it.so, state: v })) : v));
    list('preset_modes', a.preset_mode, 'preset', I.star, ctx.t('preset'), ['climate', 'set_preset_mode', 'preset_mode'], (v) => fmtAttr(ctx, it, 'preset_mode', v));
    list('fan_modes', a.fan_mode, 'fanm', I.fan, ctx.t('fan_mode'), ['climate', 'set_fan_mode', 'fan_mode'], (v) => fmtAttr(ctx, it, 'fan_mode', v));
  }
  if (it.kind === 'humidifier' && hasCtl(ctx, it, 'humidity_modes') && Number(a.supported_features ?? 0) & 1) list('available_modes', a.mode, 'hmode', I.mode, ctx.t('hum_mode'), ['humidifier', 'set_mode', 'mode'], (v) => fmtAttr(ctx, it, 'mode', v));
  if (it.kind === 'timer' && it.so?.state === 'idle' && hasCtl(ctx, it, 'timer_time')) out.push(timerChoice(ctx, it));
  if (it.kind === 'vacuum' && it.domain === 'vacuum') {
    if (hasCtl(ctx, it, 'vacuum_fan')) list('fan_speed_list', a.fan_speed, 'suction', I.fan, ctx.t('suction'), ['vacuum', 'set_fan_speed', 'fan_speed'], (v) => fmtAttr(ctx, it, 'fan_speed', v));
    const f = a.supported_features ?? 0;
    const rooms = f & 16384 && hasCtl(ctx, it, 'vacuum_rooms') ? vacuumRooms(ctx, it) : null;
    if (rooms) out.push({ id: 'rooms', icon: I.rooms, label: ctx.t('rooms'), value: ctx.t('rooms'), options: rooms, cur: [], multi: true, go: ctx.t('clean'),
      pick: (ids) => ctx.call('vacuum', 'clean_area', { entity_id: it.id, cleaning_area_id: ids }) });
  }
  return out;
}

/** the place of a choice chip in buttons_order: the climate's three share one entry */
const choiceOrd = (c: Choice): [string, string?] => (c.id === 'suction' ? ['vacuum_fan'] : c.id === 'rooms' ? ['vacuum_rooms'] : c.id === 'hmode' ? ['humidity_modes'] : c.id === 'dur' ? ['timer_time'] : [`climate_modes:${c.id}`, 'climate_modes']);

/** the choices as chips; a tap opens the list under the item */
function choiceChips(ctx: RenderCtx, it: Item, all: Choice[]) {
  const list = all.filter((c) => want(...choiceOrd(c)));
  if (!list.length) return nothing;
  return html`<div class="ctl gate choices"><div class="chips">${list.map((c) => {
    const open = ctx.selOpen(choiceKey(it, c));
    const n = picked.get(choiceKey(it, c).key)?.size;
    return html`<button class="gc ${open ? 'open' : ''} ${chipCls(ctx, it, choiceOrd(c)[1] ?? choiceOrd(c)[0])}" data-k=${choiceOrd(c)[1] ?? choiceOrd(c)[0]} style=${ordSt(ctx, it, ...choiceOrd(c))} aria-expanded=${open ? 'true' : 'false'} aria-label=${c.label} title=${c.label} @pointerdown=${stop}
      @click=${(e: Event) => { stop(e); ctx.toggleSel(choiceKey(it, c)); }}>${face(ctx, it, choiceOrd(c)[0], c.icon, c.multi && n ? `${c.value} · ${n}` : c.value)}</button>`;
  })}</div></div>`;
}

function choiceList(ctx: RenderCtx, it: Item, list: Choice[], cls = '') {
  const c = list.find((x) => ctx.selOpen(choiceKey(it, x)) && !hideFn?.(...choiceOrd(x)));
  if (!c) return nothing;
  const key = choiceKey(it, c);
  if (c.multi) {
    const sel = picked.get(key.key) ?? new Set<string>();
    picked.set(key.key, sel);
    return html`<div class="selopts multi ${cls}" @pointerdown=${stop} @click=${stop}>
      ${c.options.map(([v, l]) => html`<button class=${sel.has(v) ? 'on' : ''} aria-pressed=${sel.has(v) ? 'true' : 'false'}
        @click=${(e: Event) => { stop(e); if (sel.has(v)) sel.delete(v); else sel.add(v); ctx.refresh(); }}>${sel.has(v) ? I.check : nothing}${l}</button>`)}
      <button class="go" ?disabled=${!sel.size} @click=${(e: Event) => { stop(e); c.pick([...sel]); sel.clear(); ctx.toggleSel(key); }}>${I.play}${c.go}</button>
    </div>`;
  }
  return html`<div class="selopts ${cls}" role="listbox" @pointerdown=${stop} @click=${stop}>
    ${c.options.map(([v, l]) => html`<button role="option" class=${c.cur.includes(v) ? 'on' : ''} aria-selected=${c.cur.includes(v) ? 'true' : 'false'}
      @click=${(e: Event) => { stop(e); ctx.toggleSel(key); if (!c.cur.includes(v)) c.pick([v]); }}>${l}</button>`)}
  </div>`;
}

/* ---------------- number and input_number ---------------- */

function numberControls(ctx: RenderCtx, it: Item) {
  if (it.kind !== 'number' || (it.domain !== 'number' && it.domain !== 'input_number') || !hasCtl(ctx, it, 'number_slider')) return nothing;
  const a = it.so?.attributes ?? {};
  const min = Number(a.min ?? 0), max = Number(a.max ?? 100), step = Number(a.step) || 1;
  const cur = Number(it.so?.state);
  if (!(max > min) || Number.isNaN(cur)) return nothing;
  const dec = (String(step).split('.')[1] ?? '').length;
  const to = (v: number) => Number((Math.round((min + v * (max - min)) / step) * step).toFixed(dec));
  const commit = (v: number) => ctx.call(it.domain, 'set_value', { entity_id: it.id, value: Math.min(max, Math.max(min, to(v))) });
  const frac = Math.max(0, Math.min(1, (cur - min) / (max - min)));
  const shown = (f: number) => `${to(f).toLocaleString(ctx.lang, { maximumFractionDigits: dec })}${it.unit ? ' ' + it.unit : ''}`;
  const drag = ctx.dragValue(it.key + ':num');
  if (tapMode(ctx, it)) return gated(ctx, it, [{ id: 'num', icon: I.sliders, label: it.name, value: shown(drag ?? frac), most: [shown(0), shown(1)].sort((a, b) => b.length - a.length)[0], body: () => slider(ctx, it.key + ':num', frac, '', commit, it.name, { span: { min, max, step, lang: ctx.lang } }) }]);
  if (!wantWide()) return nothing;
  return html`<div class="ctl">${slider(ctx, it.key + ':num', frac, '', commit, it.name)}</div>`;
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
/** a press on − or + in an open overlay starts its wait again, so it doesn't close under the finger */
const hold = (ctx: RenderCtx, key: string) => { if (ctx.ctlOpen(key)) ctx.setCtl(key); };

function climateControls(ctx: RenderCtx, it: Item) {
  const a = it.so?.attributes ?? {};
  if (isRange(it.so)) return !hasCtl(ctx, it, 'climate_target') ? nothing : want('climate_target') ? rangeStepper(ctx, it) : nothing;
  if (a.temperature === undefined || a.temperature === null || !hasCtl(ctx, it, 'climate_target') || !want('climate_target')) return nothing;
  // a water heater that only tells its temperature refuses to be set
  if (it.domain === 'water_heater' && !(Number(a.supported_features ?? 0) & 1)) return nothing;
  const l = limits(ctx, it), step = Number(a.target_temp_step) || (it.domain === 'water_heater' ? 1 : l.step);
  const key = `${it.key}:tgt`, cur = draft(key, Number(a.temperature), near);
  const set = (dir: number) => {
    const v = Number(Math.max(l.min, Math.min(l.max, cur + dir * step)).toFixed(2));
    hold(ctx, key);
    later(ctx, key, v, (x) => ctx.call(it.domain, 'set_temperature', { entity_id: it.id, temperature: x }));
  };
  return html`<div class="ctl inl stepper" data-k="climate_target" style=${ordSt(ctx, it, 'climate_target')}>
    ${btn(I.minus, ctx.t('lower'), () => set(-1))}
    <span class="tgt"><small>${ctx.t('target')}</small>${String(cur).replace('.', ctx.lang.startsWith('en') ? '.' : ',')}°</span>
    ${btn(I.plus, ctx.t('raise'), () => set(1), 'acc')}
  </div>`;
}

/* ---------------- the device's numbers (device_numbers) ---------------- */

interface NumInfo { min: number; max: number; step: number; cur: number; dec: number; unit: string }
export function numInfo(so?: HassEntity): NumInfo | null {
  const a = so?.attributes ?? {};
  const min = Number(a.min ?? 0), max = Number(a.max ?? 100), step = Number(a.step) || 1, cur = Number(so?.state);
  if (!so || !(max > min) || Number.isNaN(cur)) return null;
  return { min, max, step, cur, dec: (String(step).split('.')[1] ?? '').length, unit: String(a.unit_of_measurement ?? '') };
}
export const numText = (ctx: RenderCtx, n: NumInfo, v = n.cur) => `${n.min < 0 && v > 0 ? '+' : ''}${v.toLocaleString(ctx.lang, { minimumFractionDigits: n.dec, maximumFractionDigits: n.dec })}${n.unit ? (n.unit === '%' ? ' %' : ' ' + n.unit) : ''}`;

/** few steps (a sensitivity 1-3, a bass -10..10) read best as − 4 +; a long range as a slider */
export const numStepper = (n: NumInfo) => (n.max - n.min) / n.step <= 20;

/** the open number of the item's device, on top of the item: a slider or − value +, and a way to the device's other numbers */
export function devNumberOverlay(ctx: RenderCtx, it: Item, ids: string[], names: Record<string, string>) {
  const open = ids.find((id) => ctx.ctlOpen(`${it.key}:dn:${id}`));
  const so = open ? ctx.hass.states[open] : undefined;
  const n = numInfo(so);
  if (!open || !so || !n) return nothing;
  const dom = open.split('.')[0];
  const key = `${it.key}:dn:${open}`;
  const set = (v: number) => ctx.call(dom, 'set_value', { entity_id: open, value: Number(Math.min(n.max, Math.max(n.min, v)).toFixed(n.dec)) });
  const drag = ctx.dragValue(key);
  const frac = (n.cur - n.min) / (n.max - n.min);
  const at = (f: number) => Math.round((n.min + f * (n.max - n.min)) / n.step) * n.step;
  const shown = drag !== undefined ? numText(ctx, n, at(drag)) : numText(ctx, n);
  const stepper = numStepper(n);
  const now = draft(key, n.cur, near);
  const step = (dir: number) => {
    hold(ctx, key);
    later(ctx, key, Number(Math.min(n.max, Math.max(n.min, now + dir * n.step)).toFixed(n.dec)), set);
  };
  return html`<div class="ovl dnov" @click=${(e: Event) => { stop(e); if (e.target === e.currentTarget) ctx.setCtl(null); }} @pointerdown=${stop}>
    <div class="ovl-h"><ha-state-icon .hass=${ctx.hass} .stateObj=${so}></ha-state-icon>${overWords(names[open], stepper ? '' : shown, stepper ? '' : [numText(ctx, n, n.min), numText(ctx, n, n.max)].sort((a, b) => b.length - a.length)[0])}
      ${ids.length > 1 ? html`<span class="ovl-sw">${ids.map((id) => html`<button class=${id === open ? 'on' : ''} aria-label=${names[id]} title=${names[id]} @click=${(e: Event) => { stop(e); ctx.setCtl(`${it.key}:dn:${id}`); }}><ha-state-icon .hass=${ctx.hass} .stateObj=${ctx.hass.states[id]}></ha-state-icon></button>`)}</span>` : nothing}
      <button class="gx" title=${ctx.t('close')} aria-label=${ctx.t('close')} @click=${(e: Event) => { stop(e); ctx.setCtl(null); }}>${I.x}</button></div>
    <div class="ovl-s">${stepper
      ? html`<div class="rstep"><div class="ctl inl stepper">${btn(I.minus, ctx.t('lower'), () => step(-1))}<span class="tgt">${numText(ctx, n, now)}</span>${btn(I.plus, ctx.t('raise'), () => step(1), 'acc')}</div></div>`
      : slider(ctx, key, frac, 'thin', (f) => set(at(f)), names[open], { own: ownColor(it), span: { min: n.min, max: n.max, step: n.step, lang: ctx.lang } })}</div>
  </div>`;
}

/** the picture of an image or camera entity, as a URL that changes when the picture does */
export function pictureUrl(ctx: RenderCtx, so?: HassEntity): string | undefined {
  const p = so?.attributes.entity_picture as string | undefined;
  if (!p || !so) return undefined;
  const u = ctx.hass.hassUrl ? ctx.hass.hassUrl(p) : p;
  return `${u}${u.includes('?') ? '&' : '?'}v=${encodeURIComponent(so.entity_id.startsWith('image.') ? so.state : so.last_updated ?? '')}`;
}

/** the image or camera of the same device, for example a vacuum's map */
function deviceMap(ctx: RenderCtx, it: Item): string | undefined {
  const reg = ctx.hass.entities;
  const dev = reg?.[it.id]?.device_id;
  if (!reg || !dev) return undefined;
  const l = Object.values(reg).filter((e) => e.device_id === dev && !e.hidden && /^(image|camera)\./.test(e.entity_id) && ctx.hass.states[e.entity_id]?.attributes.entity_picture);
  l.sort((a, b) => Number(/map|kort/i.test(b.entity_id)) - Number(/map|kort/i.test(a.entity_id)) || Number(b.entity_id.startsWith('image.')) - Number(a.entity_id.startsWith('image.')));
  return l[0]?.entity_id;
}

function picture(ctx: RenderCtx, so: HassEntity | undefined, cls = '') {
  const id = so?.entity_id ?? '';
  const u = pictureOf(pictureUrl(ctx, so), id, ctx.host);
  const h = ctx.cfg.image_height && ctx.cfg.image_height !== 'auto' ? `ih-${ctx.cfg.image_height}` : '';
  const f = ctx.cfg.image_fit === 'fill' && h ? 'ifill' : '';
  return u ? html`<div class="imgv ${cls} ${h} ${f}"><img src=${u} alt="" loading="lazy" @error=${() => pictureFailed(u, id, ctx.host)} /></div>` : nothing;
}

const mapKey = (it: Item) => ({ key: `${it.key}:map` }) as Item;

/** the vacuum's map, folded out under the item while its button is on */
function vacuumMap(ctx: RenderCtx, it: Item, cls = '') {
  if (it.kind !== 'vacuum' || no(it, 'vacuum_map') || !ctx.selOpen(mapKey(it))) return nothing;
  const m = deviceMap(ctx, it);
  return m ? picture(ctx, ctx.hass.states[m], `map ${cls}`) : nothing;
}

function vacuumControls(ctx: RenderCtx, it: Item, compact = false) {
  if (!hasCtl(ctx, it, 'vacuum_buttons') || !want('vacuum_buttons')) return nothing;
  const cleaning = it.so?.state === 'cleaning' || it.so?.state === 'mowing';
  const d = it.domain;
  const b = html`<div class="mini">
    ${no(it, 'vacuum_start') ? nothing : cleaning ? btn(I.pause, ctx.t('pause'), () => ctx.call(d, 'pause', { entity_id: it.id })) : btn(I.play, ctx.t('start'), () => ctx.call(d, d === 'lawn_mower' ? 'start_mowing' : 'start', { entity_id: it.id }))}
    ${no(it, 'vacuum_dock') ? nothing : btn(I.home, ctx.t('dock'), () => ctx.call(d, d === 'lawn_mower' ? 'dock' : 'return_to_base', { entity_id: it.id }))}
    ${d === 'vacuum' && !compact && !no(it, 'vacuum_locate') ? btn(I.locate, ctx.t('locate'), () => ctx.call(d, 'locate', { entity_id: it.id })) : nothing}
    ${deviceMap(ctx, it) && !no(it, 'vacuum_map') ? btn(I.map, ctx.t('map'), () => ctx.toggleSel(mapKey(it)), ctx.selOpen(mapKey(it)) ? 'on' : '') : nothing}
  </div>`;
  return compact ? b : html`<div class="ctl inl btns" data-k="vacuum_buttons" style=${ordSt(ctx, it, 'vacuum_buttons')}>${b}</div>`;
}

/** a locked lock asks for a second press within three seconds before it opens */
const armed = new Map<string, number>();
function lockControls(ctx: RenderCtx, it: Item) {
  if (!hasCtl(ctx, it, 'lock')) return nothing;
  const locked = it.so?.state === 'locked';
  if (!locked) return html`<div class="mini">${btn(I.lock, ctx.t('lock'), () => ctx.call('lock', 'lock', { entity_id: it.id }))}</div>`;
  const on = (armed.get(it.key) ?? 0) > Date.now();
  const press = () => {
    if ((armed.get(it.key) ?? 0) > Date.now()) { armed.delete(it.key); ctx.call('lock', 'unlock', { entity_id: it.id }); ctx.refresh(); return; }
    armed.set(it.key, Date.now() + 3000);
    ctx.refresh();
    setTimeout(() => { if ((armed.get(it.key) ?? 0) <= Date.now()) { armed.delete(it.key); ctx.refresh(); } }, 3050);
  };
  return html`<div class="mini"><button class="mb unl ${on ? 'armed' : ''}" aria-label=${on ? ctx.t('unlock_again') : ctx.t('unlock')} title=${on ? ctx.t('unlock_again') : ctx.t('unlock')}
    @click=${(e: Event) => { stop(e); press(); }}>${I.unlock}${on ? html`<span>${ctx.t('unlock_again')}</span>` : nothing}</button></div>`;
}

/* ---------------- time and video on a player ---------------- */

const can = (it: Item, bit: number) => !!((it.so?.attributes.supported_features ?? 0) & bit);
const SEEK = 2, VOL_SET = 4, VOL_STEP = 1024, SOURCE = 2048;
/** what plays, so a jump in one track never counts for the next */
const trackOf = (so?: HassEntity) => `${so?.attributes.media_title ?? ''}|${so?.attributes.media_artist ?? ''}`;
/** where a jump went, until the player tells its new position, so two quick presses count as two */
const jumped = new Map<string, { to: number; at: number; was: unknown; track: string }>();
function posNow(it: Item): number {
  const a = it.so!.attributes;
  const run = (from: number) => (it.so!.state === 'playing' && from ? (Date.now() - from) / 1000 : 0);
  const told = Number(a.media_position) + run(a.media_position_updated_at ? Date.parse(a.media_position_updated_at) : 0);
  const j = jumped.get(it.id);
  if (!j || j.track !== trackOf(it.so) || Date.now() - j.at > 5000) return told;
  // right after a jump the player may still be telling about the place before it, or about the jump before this one
  const to = j.to + run(j.at);
  return j.was !== a.media_position_updated_at && Math.abs(told - to) < 4 ? told : to;
}
const canSeek = (it: Item) => can(it, SEEK) && Number(it.so?.attributes.media_duration) > 0 && it.so?.attributes.media_position !== undefined;
/** who may move in time is chosen for itself. Until then, someone who may not skip can't drag the timeline either */
const mayDrag = (it: Item) => canSeek(it) && (it.row._seek ?? (!no(it, 'media_buttons') && !no(it, 'media_prev') && !no(it, 'media_next')));
function seekTo(ctx: RenderCtx, it: Item, s: number) {
  const a = it.so!.attributes;
  const to = Math.round(Math.max(0, Math.min(Number(a.media_duration) - 1, s)));
  jumped.set(it.id, { to, at: Date.now(), was: a.media_position_updated_at, track: trackOf(it.so) });
  ctx.call('media_player', 'media_seek', { entity_id: it.id, seek_position: to });
  ctx.refresh();
}

/** small: a list row or the compact player */
function videoButtons(ctx: RenderCtx, it: Item, big: boolean, small: boolean) {
  const st = it.so!.state;
  // the seconds are a choice of their own (_seek), or go with the previous and next button. Someone without them gets the
  // previous and next one instead
  const own = it.row._seek;
  const s = skips(ctx.cfg.media_skip, canSeek(it) && own !== false, !!it.so!.attributes.media_series_title, small);
  const sec = (p: string) => s.seconds && (own ?? !no(it, p));
  // a TV that is only "on" doesn't tell whether anything plays, so its button says both
  const known = st !== 'on';
  const playing = st === 'playing';
  const ord = big ? undefined : orderOf(ctx, it, 'media_buttons');
  const tap = (service: string) => () => ctx.call('media_player', service, { entity_id: it.id });
  const l = [
    s.tracks && can(it, 16) && !no(it, 'media_prev') ? btn(I.prev, ctx.t('prev'), tap('media_previous_track'), s.seconds ? 'far' : '') : nothing,
    sec('media_prev') ? btn(I.back10, ctx.t('sec_back'), () => seekTo(ctx, it, posNow(it) - 10), 'jmp') : nothing,
    can(it, 1 | 16384) && !no(it, 'media_play') ? btn(known ? (playing ? I.pause : I.play) : I.playpause, ctx.t(known ? (playing ? 'pause' : 'play') : 'play_pause'), tap('media_play_pause'), 'pp') : nothing,
    sec('media_next') ? btn(I.fwd10, ctx.t('sec_fwd'), () => seekTo(ctx, it, posNow(it) + 10), 'jmp') : nothing,
    s.tracks && can(it, 32) && !no(it, 'media_next') ? btn(I.next, ctx.t('next'), tap('media_next_track'), s.seconds ? 'far' : '') : nothing,
  ];
  if (l.every((x) => x === nothing)) return nothing;
  return html`<div class="mctl vid-c ${big ? 'lg' : ''}" data-k=${big ? nothing : 'media_buttons'} style=${ord ? styleMap({ order: ord }) : nothing}>${l}</div>`;
}

/** the player's apps and sources as the choices of a select, so they open in the same menu */
type SourceItem = Item & { source: true };
const isSource = (it: Item): it is SourceItem => (it as Partial<SourceItem>).source === true;
const sourceItem = (it: Item): SourceItem => ({ ...it, key: `${it.key}:src`, options: (it.so!.attributes.source_list as unknown[]).map(String), source: true });
const hasSource = (ctx: RenderCtx, it: Item) => isVideo(it.so, ctx.hass) && can(it, SOURCE) && Array.isArray(it.so!.attributes.source_list) && it.so!.attributes.source_list.length > 0 && hasCtl(ctx, it, 'media_source') && !hideFn?.('media_source');
function sourceButton(ctx: RenderCtx, it: Item) {
  if (!hasSource(ctx, it) || !want('media_source')) return nothing;
  const s = sourceItem(it);
  const app = appOf(it.so);
  // when the app is already the title, the button says what it does instead
  const name = videoText(it.so!, '').bare ? '' : app;
  const ic = name ? appIcon(app) : undefined;
  const open = ctx.selOpen(s);
  const ord = orderOf(ctx, it, 'media_source');
  return html`<div class="ctl gate"><div class="chips"><button class="gc srcb ${chipCls(ctx, it, 'media_source')} ${open ? 'open' : ''}" data-k="media_source" data-sk=${s.key} style=${ord ? styleMap({ order: ord }) : nothing}
    aria-haspopup="listbox" aria-expanded=${open ? 'true' : 'false'} title=${ctx.t('src_tip')} @pointerdown=${stop} @click=${(e: Event) => { stop(e); ctx.toggleSel(s); }}>${face(ctx, it, 'media_source', ic ? html`<ha-icon .icon=${ic}></ha-icon>` : I.apps, name || ctx.t('src_change'))}</button></div></div>`;
}
const sourceMenu = (ctx: RenderCtx, it: Item) => (hasSource(ctx, it) && ctx.selOpen(sourceItem(it)) ? selMenuView(ctx, sourceItem(it)) : nothing);

/** a picture's own shape, known once it has loaded: a wide still, a standing poster or a square. A new picture keeps the
    shape of the one before it until then, so the player doesn't jump */
type Shape = 'wide' | 'tall' | 'square';
const shapes = new Map<string, Shape>();
const lastShape = new Map<string, Shape>();
const shapeOf = (it: Item, pic?: string): Shape | '' => (pic ? shapes.get(pic) ?? lastShape.get(it.id) ?? 'square' : '');
const measure = (ctx: RenderCtx, it: Item, pic: string, drawn: Shape | 'broken' | '') => (e: Event) => {
  const i = e.target as HTMLImageElement;
  const r = i.naturalWidth / (i.naturalHeight || 1);
  const s: Shape = r >= 1.25 ? 'wide' : r > 0 && r <= 0.8 ? 'tall' : 'square';
  if (shapes.size > 200) shapes.clear();
  shapes.set(pic, s);
  lastShape.set(it.id, s);
  if (s !== drawn) ctx.refresh();
};

/** how a player's volume can be set: to any level, only up and down, or not at all. Some TVs tell their level but only take
    up and down, so a slider would do nothing. A player that names neither keeps its slider */
function volumeKind(ctx: RenderCtx, it: Item): 'set' | 'step' | '' {
  const known = it.so?.attributes.volume_level !== undefined;
  if (!can(it, VOL_SET) && can(it, VOL_STEP)) return known || isVideo(it.so, ctx.hass) ? 'step' : '';
  return known ? 'set' : '';
}
const volumeText = (ctx: RenderCtx, it: Item) => { const v = ctx.dragValue(it.key + ':vol') ?? it.so?.attributes.volume_level; return v !== undefined && v !== null ? `${Math.round(Number(v) * 100)} %` : ctx.t('volume'); };
function volumeBody(ctx: RenderCtx, it: Item, span?: Span) {
  if (volumeKind(ctx, it) === 'step') return html`<div class="rstep"><div class="ctl inl stepper">${btn(I.minus, ctx.t('lower'), () => ctx.call('media_player', 'volume_down', { entity_id: it.id }))}<span class="tgt">${volumeText(ctx, it)}</span>${btn(I.plus, ctx.t('raise'), () => ctx.call('media_player', 'volume_up', { entity_id: it.id }), 'acc')}</div></div>`;
  return slider(ctx, it.key + ':vol', Number(it.so!.attributes.volume_level), 'thin', (v) => ctx.call('media_player', 'volume_set', { entity_id: it.id, volume_level: Math.round(v * 100) / 100 }), ctx.t('volume'), { own: ownColor(it), live: it.so?.state === 'playing', span });
}

function mediaButtons(ctx: RenderCtx, it: Item, big = false, small = false) {
  if (!hasCtl(ctx, it, 'media_buttons') || !want('media_buttons')) return nothing;
  if (isVideo(it.so, ctx.hass)) return videoButtons(ctx, it, big, small);
  const f = it.so?.attributes.supported_features ?? 0;
  const playing = it.so?.state === 'playing';
  // on the compact line the play buttons take part in buttons_order like the rest
  const ord = big ? undefined : orderOf(ctx, it, 'media_buttons');
  return html`<div class="mctl ${big ? 'lg' : ''}" data-k=${big ? nothing : 'media_buttons'} style=${ord ? styleMap({ order: ord }) : nothing}>
    ${f & 16 && !no(it, 'media_prev') ? btn(I.prev, ctx.t('prev'), () => ctx.call('media_player', 'media_previous_track', { entity_id: it.id })) : nothing}
    ${no(it, 'media_play') ? nothing : btn(playing ? I.pause : I.play, playing ? ctx.t('pause') : ctx.t('play'), () => ctx.call('media_player', 'media_play_pause', { entity_id: it.id }), 'pp')}
    ${f & 32 && !no(it, 'media_next') ? btn(I.next, ctx.t('next'), () => ctx.call('media_player', 'media_next_track', { entity_id: it.id })) : nothing}
  </div>`;
}

/** a time in a track: an hour or more is h:mm:ss for both times, so they keep the same form while it plays */
function clock(s: number, dur: number) {
  const p2 = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return dur >= 3600 ? `${Math.floor(s / 3600)}:${p2((s % 3600) / 60)}:${p2(s % 60)}` : `${Math.floor(s / 60)}:${p2(s % 60)}`;
}

/** the progress line; times: none, under the line (large player) or beside it on the same row (compact player). It can be
    dragged where the player can jump in time, and a long video says when it ends */
function mediaProgress(ctx: RenderCtx, it: Item, times: boolean | 'inline' = true) {
  const a = it.so?.attributes ?? {};
  const dur = Number(a.media_duration);
  if (!dur || a.media_position === undefined) return nothing;
  const track = trackOf(it.so);
  const key = `${it.key}:seek:${track}`;
  const drag = mayDrag(it);
  const held = drag ? ctx.dragValue(key) : undefined;
  const pos = held !== undefined ? held * dur : Math.max(0, Math.min(dur, posNow(it)));
  // a finger let go after the next track has begun was meant for the one before
  const drop = (v: number) => { if (trackOf((ctx.host as unknown as { hass?: HomeAssistant }).hass?.states[it.id]) === track) seekTo(ctx, it, v * dur); };
  const fill = html`<div style="width:${((pos / dur) * 100).toFixed(2)}%"></div>`;
  const bar = !drag ? html`<div class="prog">${fill}</div>`
    : html`<div class="prog sk ${held !== undefined ? 'held' : ''}" role="slider" tabindex="0" aria-label=${ctx.t('c_media_progress')} aria-valuemin="0" aria-valuemax=${Math.round(dur)} aria-valuenow=${Math.round(pos)} aria-valuetext=${clock(pos, dur)}
        @click=${stop} @pointerdown=${(e: PointerEvent) => { stop(e); if (e.button === 0) ctx.slider(key, e.currentTarget as HTMLElement, e, drop, true); }}
        @keydown=${(e: KeyboardEvent) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); seekTo(ctx, it, posNow(it) + (e.key === 'ArrowRight' ? 10 : -10)); }}>${fill}</div>`;
  if (times === 'inline') return html`<div class="prow"><span>${clock(pos, dur)}</span>${bar}<span>−${clock(dur - pos, dur)}</span></div>`;
  const end = it.so?.state === 'playing' && dur >= 900 && isVideo(it.so, ctx.hass) ? new Date(Date.now() + (dur - pos) * 1000).toLocaleTimeString(ctx.lang, { hour: '2-digit', minute: '2-digit' }) : '';
  return html`${bar}${times ? html`<div class="times"><span>${clock(pos, dur)}</span>${end ? html`<span>${ctx.t('ends_at').replace('{t}', end)}</span>` : nothing}<span>−${clock(dur - pos, dur)}</span></div>` : nothing}`;
}

/* ---------------- layouts ---------------- */

/** the colour chosen for the buttons (buttons_color), for the item being drawn */
let btnTint = '';
/** buttons_color as css: nothing is automatic, neutral is the text's colour */
export const buttonsTint = (v?: string): string => (!v || v === 'auto' ? '' : v === 'neutral' ? 'var(--cc-text)' : cssColor(v));
function vars(it: Item, extra?: Record<string, string>) {
  return styleMap({ ...(extra ?? {}), ...(it.iconColor ? { '--icc': it.iconColor } : {}), ...(it.indColor ? { '--rc': it.indColor } : {}), ...(btnTint ? { '--btc': btnTint } : {}), ...(lineTint ? { '--lc': lineTint } : {}), '--ec': it.color, '--heat': String(it.heat.toFixed(3)), '--lvl': it.level !== undefined ? String(it.level.toFixed(3)) : '0', ...(it.animSpeed ? { '--asp': String(it.animSpeed) } : {}) });
}
let cardTextAlign: string | undefined;
/** the card's text alignment, set once per render */
let cardBtnAlign: string | undefined;
export function setTextAlign(v?: string, b?: string) { cardTextAlign = v; cardBtnAlign = b; }
const txa = (it: Item) => { const v = it.row.text_align && it.row.text_align !== 'auto' ? it.row.text_align : cardTextAlign; return v && v !== 'auto' ? `tx-${v}` : ''; };

const bta = (it: Item) => { const v = it.row.buttons_align && it.row.buttons_align !== 'auto' ? it.row.buttons_align : cardBtnAlign; return v && v !== 'auto' ? `ba-${v}` : ''; };

/** white or nearly white, which can't be seen on a light card */
function paleColor(c: string) {
  const m = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(c)?.slice(1).map(Number);
  return m ? Math.min(...m) >= 180 && Math.max(...m) - Math.min(...m) <= 70 : /^(var\(--white-color|white$|#fff(fff)?$)/i.test(c);
}
/** the colour chosen for the line of the item being drawn. An alarm that has something to tell, and one with open sensors, keep their own */
let lineTint = '';
const lineTintOf = (ctx: RenderCtx, it: Item) =>
  it.kind === 'alarm' && (it.attention || alarmNews(ctx, it) || (!it.active && !!it.so?.attributes.open_sensors)) ? '' : vcolor({ value_color: ctx.cfg.secondary_color });
function cls(it: Item, base: string) {
  return `it ${base} k-${it.kind} ${it.active ? 'on' : ''} ${it.active && paleColor(it.color) ? 'pale' : ''} ${it.attention ? 'alert' : ''} ${it.unavailable ? 'unavail' : ''} ${it.anim ? 'an-' + it.anim : ''} ${it.kind === 'alarm' && !it.active && it.so?.attributes.open_sensors ? 'opn' : ''} ${it.row.show_name === false ? 'hide-nm' : it.row.show_name === true ? 'show-nm' : ''} ${it.row.wide ? 'wide' : ''} ${it.iconColor ? 'icc' : ''} ${it.row.icon ? 'own-ico' : ''} ${lineTint ? 'lc ' : ''}${txa(it)} ${bta(it)}`;
}
const isNone = (a?: { action?: string }) => a?.action === 'none';
/** no gesture does anything. A double tap nothing is chosen for does nothing; a tap and a hold have something they do by themselves */
const inertItem = (ctx: RenderCtx, it: Item) =>
  isNone(it.row.tap_action ?? ctx.cfg.tap_action) && isNone(it.row.hold_action ?? ctx.cfg.hold_action) && ((a) => !a || isNone(a))(it.row.double_tap_action ?? ctx.cfg.double_tap_action);
const gestures = (ctx: RenderCtx, it: Item) => interact({ on: (g) => ctx.gesture(it, g), double: !isNone(it.row.double_tap_action ?? ctx.cfg.double_tap_action) && !!(it.row.double_tap_action ?? ctx.cfg.double_tap_action), inert: inertItem(ctx, it) });

/** is the main value shown? show_value: false takes it away and leaves the line. An alarm with news and an entity that can't be
    reached still say so: there the line has nothing else to tell */
const showsValue = (ctx: RenderCtx, it: Item) => ctx.cfg.show_value !== false || it.unavailable || (it.kind === 'alarm' && alarmNews(ctx, it));

function subLine(ctx: RenderCtx, it: Item, includeState = false, said = false) {
  if (ctx.cfg.show_state === false) return nothing;
  const hid = !showsValue(ctx, it);
  // an alarm that counts down, has gone off or could not be armed says so, whatever the line is set to show
  if (it.kind === 'alarm' && (alarmNews(ctx, it) || !it.subCustom)) { const s = alarmSub(ctx, it, said || hid); return s ? html`<div class="sub">${mq(s)}</div>` : nothing; }
  if (it.subCustom) return it.sub ? html`<div class="sub">${mq(it.sub)}</div>` : nothing;
  // includeState: the item shows no big value, so the value goes on this line
  const head = includeState && !hid && it.kind !== 'media' && it.kind !== 'scene' && it.kind !== 'select' ? `${it.value}${it.unit ? (it.unit === '%' || it.unit === '°' ? it.unit : ' ' + it.unit) : ''}` : '';
  // a word already put first is not said twice (a water heater without a temperature: "Øko · Mål 45°", not "Øko · Mål 45° · Øko")
  const rest = it.sub !== it.name ? (head ? it.sub.split(' · ').filter((x) => x !== head).join(' · ') : it.sub) : '';
  const parts = [head, rest].filter(Boolean);
  return parts.length ? html`<div class="sub">${mq(parts.join(' · '))}</div>` : nothing;
}

/* ---------------- player groups (Music Assistant, Cast, Sonos …) ---------------- */
const GROUPING = 524288;
const grpKey = (it: Item) => ({ key: `${it.key}:grp` }) as Item;

/** players this one can be grouped with: they can group too, and come from the same integration */
function groupable(ctx: RenderCtx, it: Item): string[] {
  if (!it.so || !((it.so.attributes.supported_features ?? 0) & GROUPING)) return [];
  const plat = ctx.hass.entities?.[it.id]?.platform;
  return Object.values(ctx.hass.states)
    .filter((s) => s.entity_id.startsWith('media_player.') && s.entity_id !== it.id && ((s.attributes.supported_features ?? 0) & GROUPING) && s.state !== 'unavailable'
      && (!plat || !ctx.hass.entities?.[s.entity_id]?.platform || ctx.hass.entities[s.entity_id].platform === plat) && !ctx.hass.entities?.[s.entity_id]?.hidden)
    .map((s) => s.entity_id)
    .sort((a, b) => String(ctx.hass.states[a].attributes.friendly_name ?? a).localeCompare(String(ctx.hass.states[b].attributes.friendly_name ?? b)));
}

/** can this one be grouped here and now, by the one who looks? */
const mayGroup = (ctx: RenderCtx, it: Item) => controlsOn(ctx) && !it.unavailable && it.so?.state !== 'off' && !hideFn?.(GROUP_BTN) && groupable(ctx, it).length > 0;

/** look: the class of the buttons it stands among */
function groupButton(ctx: RenderCtx, it: Item, look: 'mb' | 'rv tapv vb' | 'ob' = 'mb') {
  if (!mayGroup(ctx, it)) return nothing;
  const key = grpKey(it), open = ctx.selOpen(key);
  const n = (it.so?.attributes.group_members as string[] | undefined)?.filter((x) => x !== it.id).length ?? 0;
  return html`<button class="${look} grpb ${open ? (look === 'ob' ? 'open' : 'on') : ''}" data-sk=${key.key} aria-expanded=${open ? 'true' : 'false'} aria-label=${ctx.t('group')} title=${ctx.t('group')} @pointerdown=${stop} @click=${(e: Event) => { stop(e); ctx.toggleSel(key); }}>${I.speakers}${n ? html`<b>${n + 1}</b>` : nothing}</button>`;
}

/** the list of players with a tick for each one in the group */
function groupPanel(ctx: RenderCtx, it: Item, cls = '') {
  if (!ctx.selOpen(grpKey(it)) || !mayGroup(ctx, it)) return nothing;
  const members = new Set((it.so?.attributes.group_members as string[] | undefined) ?? []);
  const name = (id: string) => String(ctx.hass.states[id]?.attributes.friendly_name ?? id);
  const others = groupable(ctx, it);
  // players often share a name: say which room each is in, and the entity id when even that is the same
  const where = (id: string) => areaName(ctx.hass, id) ?? '';
  const label = (id: string) => `${name(id)}|${where(id)}`;
  const seen = new Map<string, number>();
  for (const x of [it.id, ...others]) seen.set(label(x), (seen.get(label(x)) ?? 0) + 1);
  const extra = (id: string) => [where(id), (seen.get(label(id)) ?? 0) > 1 ? id : ''].filter(Boolean).join(' · ');
  const row = (id: string, on: boolean, fixed = false) => html`<button class="gm ${on ? 'on' : ''}" ?disabled=${fixed} @pointerdown=${stop} title=${id}
      @click=${(e: Event) => { stop(e); if (on) ctx.call('media_player', 'unjoin', { entity_id: id }); else ctx.call('media_player', 'join', { entity_id: it.id, group_members: [id] }); }}>
      <ha-state-icon .hass=${ctx.hass} .stateObj=${ctx.hass.states[id]}></ha-state-icon><span>${name(id)}${extra(id) ? html`<em> · ${extra(id)}</em>` : nothing}</span><i class="tick">${on ? I.check : nothing}</i></button>`;
  return html`<div class="grp-panel ${cls}" @pointerdown=${stop} @click=${stop}>
    <small>${ctx.t('grp_in')}</small>${row(it.id, true, true)}${others.filter((x) => members.has(x)).map((x) => row(x, true))}
    ${others.some((x) => !members.has(x)) ? html`<small>${ctx.t('grp_players')}</small>${others.filter((x) => !members.has(x)).map((x) => row(x, false))}` : nothing}
  </div>`;
}
/** the same list as a menu by its button, over the card: a grid cell is too small to unfold it */
function groupMenu(ctx: RenderCtx, it: Item) {
  const list = groupPanel(ctx, it);
  const key = grpKey(it);
  return list === nothing ? nothing : html`<div class="selmenu" popover="auto" data-sk=${key.key} @pointerdown=${stop} @click=${stop} @keydown=${menuKeys} @toggle=${(e: ToggleEvent) => { if (e.newState === 'closed') ctx.menuClosed?.(key); }}>${list}</div>`;
}

function tileMedia(ctx: RenderCtx, it: Item) {
  const a = it.so?.attributes ?? {};
  const video = isVideo(it.so, ctx.hass);
  const said = video ? videoText(it.so!, stateText(ctx.hass, it.so!)) : null;
  const url: string | undefined = a.entity_picture ? (ctx.hass.hassUrl ? ctx.hass.hassUrl(a.entity_picture) : a.entity_picture) : undefined;
  // a cover that can't be fetched gives way to the player's icon, for music too
  const pic = pictureOf(url, it.id, ctx.host);
  const cover = coverOf(ctx.cfg, pic, it.so?.state === 'playing');
  const shape = !video ? '' : url && !pic ? 'broken' : shapeOf(it, url);
  const failed = () => pictureFailed(pic!, it.id, ctx.host);
  const title = (said ? said.title : a.media_title) || it.name;
  // the line under the title: the artist, or what secondary_info asks for
  const artist = it.subCustom ? it.sub : said ? said.line : a.media_title ? a.media_artist || a.media_album_name || '' : it.value;
  const showArt = ctx.cfg.show_icon !== false;
  const showSub = ctx.cfg.show_state !== false;
  const showName = it.row.show_name ?? ctx.cfg.show_name !== false;
  const compact = !!ctx.cfg.media_compact;
  const rows = rowsFor(ctx, it);
  const on = controlsOn(ctx) && !it.unavailable && it.so?.state !== 'off';
  const volume = () => on && volumeKind(ctx, it) && hasCtl(ctx, it, 'media_volume') && want('media_volume')
    ? tapMode(ctx, it) ? gated(ctx, it, [{ id: 'vol', icon: I.vol, label: ctx.t('volume'), value: volumeText(ctx, it), body: () => volumeBody(ctx, it, PERCENT) }])
      : html`<div class="vol" data-k="media_volume">${I.vol}${volumeBody(ctx, it)}</div>`
    : nothing;
  const source = () => (on && video ? sourceButton(ctx, it) : nothing);
  // the time: auto shows it under the line on the large player and leaves it out on the compact one
  const mt = ctx.cfg.media_time ?? 'auto';
  const tm: boolean | 'inline' = mt === 'hide' ? false : compact ? (mt === 'show' ? 'inline' : false) : true;
  // a wide still is a screen of its own on the large player: above the rest, or to the left where the tile is wide (see _fitWide)
  const screen = video && showArt && shape === 'wide' && !compact;
  const still = video && pic ? html`<img src=${pic} alt="" @load=${measure(ctx, it, pic, shape)} @error=${failed} />` : nothing;
  const app = video ? appOf(it.so) : '';
  const appArt = video ? appIcon(app) : undefined;
  // the app is said once: on its button, as the title when nothing else is known, or beside the player's name
  const also = said && !said.bare && !(on && hasSource(ctx, it)) && app !== it.name ? app : '';
  const inner = html`<div class="m-top">
      ${showArt && !screen ? html`<div class="art">${pic ? video ? still : html`<img src=${pic} alt="" @error=${failed} />` : html`<ha-state-icon .hass=${ctx.hass} .stateObj=${it.so} .icon=${it.icon ?? appArt}></ha-state-icon>`}</div>` : nothing}
      <div class="m-txt">
        ${showName ? html`<div class="eyebrow">${it.name}${also ? ` · ${also}` : ''}</div>` : nothing}
        <div class="m-title">${mq(title)}</div>
        ${showSub && artist ? html`<div class="m-artist">${mq(artist)}</div>` : nothing}
      </div>
      <div class="m-end">${it.so?.state === 'playing' && !video ? html`<span class="eq"><i></i><i></i><i></i></span>` : nothing}${groupButton(ctx, it)}</div>
    </div>
    ${rows
      // lines of lanes: the progress keeps its place above, the play buttons are big when they have a line of their own
      ? html`${on && hasCtl(ctx, it, 'media_progress') ? mediaProgress(ctx, it, tm) : nothing}${laneLines(ctx, it, rows, (ln, lane) => html`${on ? mediaButtons(ctx, it, !compact && lane === 'center' && aloneIn(rows[ln], 'media_buttons'), compact) : nothing}${volume()}${source()}${ownButtons(ctx, it, 'tile', want)}`, compact ? 'mline' : 'mfull')}`
      : compact
      ? html`${on && hasCtl(ctx, it, 'media_progress') ? mediaProgress(ctx, it, tm) : nothing}
        <div class="cbar mline">${on ? mediaButtons(ctx, it, false, true) : nothing}${volume()}${source()}${ownButtons(ctx, it, 'tile')}</div>`
      : html`${on ? html`${hasCtl(ctx, it, 'media_progress') ? mediaProgress(ctx, it, tm) : nothing}${mediaButtons(ctx, it, true)}${video ? html`<div class="cbar vline">${volume()}${source()}</div>` : volume()}` : nothing}
    ${ownButtons(ctx, it, 'tile')}`}`;
  return html`<div class="${cls(it, 'tile media')} ${video ? `vid v-${shape || 'none'} ${screen ? 'scr' : ''}` : ''} ${cover.cls} ${it.so?.state === 'playing' ? 'playing' : ''} ${compact ? 'compact' : ''}" style=${vars(it)} data-e=${it.id} ${gestures(ctx, it)}>
    ${cover.bg}
    ${indicator(ctx, it)}
    ${screen ? html`<div class="still">${still}</div><div class="vb">${inner}</div>` : inner}
    ${groupPanel(ctx, it)}${video ? sourceMenu(ctx, it) : nothing}
  </div>`;
}

/* ---------------- select: the choices open right in the card ---------------- */

function optLabel(ctx: RenderCtx, it: Item, o: string) {
  if (isSource(it)) return o;
  const f = (ctx.hass as any).formatEntityState;
  if (typeof f === 'function' && it.so) { try { return f({ ...it.so, state: o }) as string; } catch { /* plain text */ } }
  return o;
}

/** pills in the card (default), a menu by the button, or auto: pills up to six choices, a menu from seven */
export const selMenu = (ctx: RenderCtx, it: Item) => { const v = ctx.cfg.select_style; return v === 'menu' || (v === 'auto' && (it.options?.length ?? 0) > 6); };
/** the search text in an open menu, kept while the menu is open */
const menuQ = new Map<string, string>();
const fold = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** arrows, Home and End move between the choices; a letter jumps to the next choice that starts with it */
function menuKeys(e: KeyboardEvent) {
  const m = e.currentTarget as HTMLElement;
  const opts = Array.from(m.querySelectorAll<HTMLElement>('.sm-l button, .gm:not([disabled])'));
  const inQ = (e.target as HTMLElement).tagName === 'INPUT';
  const i = opts.indexOf(e.target as HTMLElement);
  const go = (n: number) => { e.preventDefault(); opts[(n + opts.length) % opts.length]?.focus(); };
  if (!opts.length) return;
  if (e.key === 'ArrowDown') go(inQ ? 0 : i + 1);
  else if (e.key === 'ArrowUp') { if (i === 0 && m.querySelector('input')) { e.preventDefault(); m.querySelector('input')!.focus(); } else go(i - 1); }
  else if (e.key === 'Home' && !inQ) go(0);
  else if (e.key === 'End' && !inQ) go(opts.length - 1);
  else if (e.key === 'Enter' && inQ) { e.preventDefault(); opts[0].click(); }
  else if (!inQ && e.key.length === 1 && /\S/.test(e.key)) {
    const k = fold(e.key); const n = opts.length;
    for (let s = 1; s <= n; s++) { const o = opts[(i + s) % n]; if (fold(o.textContent ?? '').trim().startsWith(k)) { e.preventDefault(); o.focus(); break; } }
  }
}

/** a select's choices as a menu by its button. It opens in the browser's top layer (popover), so no card edge or
 * dialog cuts it, and the card does not move. The card places it and keeps it on screen (see curio-card) */
function selMenuView(ctx: RenderCtx, it: Item) {
  const cur = isSource(it) ? appOf(it.so) : it.so?.state;
  const all = it.options ?? [];
  const long = all.length > 10;
  const q = long ? menuQ.get(it.key) ?? '' : '';
  const words = fold(q).split(/\s+/).filter(Boolean);
  const shown = words.length ? all.filter((o) => { const l = fold(`${optLabel(ctx, it, o)} ${o}`); return words.every((w) => l.includes(w)); }) : all;
  const pick = (o: string) => { menuQ.delete(it.key); ctx.toggleSel(it); if (isSource(it)) ctx.call('media_player', 'select_source', { entity_id: it.id, source: o }); else if (o !== cur) ctx.call(it.domain, 'select_option', { entity_id: it.id, option: o }); };
  return html`<div class="selmenu" popover="auto" data-sk=${it.key} @pointerdown=${stop} @click=${stop} @keydown=${menuKeys}
      @toggle=${(e: ToggleEvent) => { if (e.newState === 'closed') { menuQ.delete(it.key); ctx.menuClosed?.(it); } }}>
    ${long ? html`<label class="sm-q">${I.search}<input type="text" enterkeyhint="go" autocomplete="off" spellcheck="false" .value=${q} placeholder=${ctx.t('sel_search').replace('{n}', String(all.length))}
      @input=${(e: Event) => { menuQ.set(it.key, (e.target as HTMLInputElement).value); ctx.refresh(); }} /></label>` : nothing}
    <div class="sm-l" role="listbox" aria-label=${it.name}>${shown.map((o) => html`<button role="option" class=${o === cur ? 'on' : ''} aria-selected=${o === cur ? 'true' : 'false'}
      @click=${(e: Event) => { e.stopPropagation(); pick(o); }}><span>${optLabel(ctx, it, o)}</span>${o === cur ? I.check : nothing}</button>`)}</div>
    ${!shown.length ? html`<div class="sm-none">${ctx.t('sel_none')}</div>` : nothing}
  </div>`;
}

function selButton(ctx: RenderCtx, it: Item, wide = false) {
  const open = ctx.selOpen(it);
  return html`<button class="selb ${wide ? 'wide' : ''} ${open ? 'open' : ''}" data-sk=${it.key} aria-haspopup=${selMenu(ctx, it) ? 'listbox' : nothing} title=${it.value} aria-expanded=${open ? 'true' : 'false'} @pointerdown=${stop}
    @click=${(e: Event) => { e.stopPropagation(); ctx.toggleSel(it); }}><span>${it.value}</span>${I.chev}</button>`;
}

export function selOptions(ctx: RenderCtx, it: Item, cls = '') {
  if (!ctx.selOpen(it) || !it.options?.length) return nothing;
  if (selMenu(ctx, it)) return selMenuView(ctx, it);
  const cur = it.so?.state;
  return html`<div class="selopts ${cls}" role="listbox" @pointerdown=${stop} @click=${stop}>
    ${it.options.map((o) => html`<button role="option" class=${o === cur ? 'on' : ''} aria-selected=${o === cur ? 'true' : 'false'}
      @click=${(e: Event) => { e.stopPropagation(); ctx.toggleSel(it); if (o !== cur) ctx.call(it.domain, 'select_option', { entity_id: it.id, option: o }); }}>${optLabel(ctx, it, o)}</button>`)}
  </div>`;
}

function tile(ctx: RenderCtx, it: Item, idx: number) {
  if (it.kind === 'media') return tileMedia(ctx, it);
  const c = controlsOn(ctx) && !it.unavailable;
  const right =
    it.kind === 'light' || it.kind === 'toggle' || it.kind === 'fan' || it.kind === 'humidifier' ? sw(ctx, it)
    : it.kind === 'lock' && c ? lockControls(ctx, it)
    : it.kind === 'alarm' && timing(it) && vstyle(ctx.cfg) !== 'hero' ? count(it)
    : it.attention || (it.kind === 'binary' && it.active) ? html`<span class="dot"></span>`
    : it.kind === 'climate' && it.so?.attributes.hvac_action === 'cooling' && isRange(it.so) ? html`<span class="flame cold">${MI.snow}</span>`
    : it.kind === 'climate' && it.so?.attributes.hvac_action === 'heating' ? html`<span class="flame">${I.flame}</span>`
    : nothing;
  // the main value: auto keeps the big number for numbers and words under the name; hero lifts it; quiet keeps it on the line under the name
  const vs = vstyle(ctx.cfg);
  const shown = showsValue(ctx, it);
  const hero = vs === 'hero' && shown;
  const big = vs !== 'quiet' && shown;
  const selBtn = it.kind === 'select' && c && hasCtl(ctx, it, 'select');
  const showBig = big && hasBig(it);
  // a choice list already shows its state on its own button
  const word = hero && !showBig && wordy(ctx, it) && !selBtn;
  const offBig = shown && vs === 'auto' && !showBig && ctx.cfg.show_state !== false && (it.kind === 'light' || it.kind === 'toggle' || it.kind === 'fan' || it.kind === 'humidifier' || ((it.kind === 'timer' || it.kind === 'date') && !it.unavailable));
  const ch = c ? choicesFor(ctx, it) : [];
  const rows = rowsFor(ctx, it);
  // every piece of the button line; drawn once, or once for each lane of each line
  const line = () => html`${c && it.kind === 'light' ? lightControls(ctx, it) : nothing}${c && it.kind === 'fan' ? fanControls(ctx, it) : nothing}${c && it.kind === 'cover' ? coverControls(ctx, it) : nothing}${c && it.kind === 'climate' ? climateControls(ctx, it) : nothing}${c && it.kind === 'vacuum' ? vacuumControls(ctx, it) : nothing}${c ? numberControls(ctx, it) : nothing}${c && it.kind === 'humidifier' ? humidControls(ctx, it) : nothing}${c && it.kind === 'timer' ? timerButtons(ctx, it, () => timerPick(ctx, it)) : nothing}${c && it.kind === 'update' ? updateControls(ctx, it) : nothing}${c && it.kind === 'date' ? dateControls(ctx, it) : nothing}${ch.length ? choiceChips(ctx, it, ch) : nothing}${ownButtons(ctx, it, 'tile', segMode ? want : undefined)}`;
  const room = indRoom(ctx, it);
  return html`<div class="${cls(it, 'tile')} ${room ? room.cls : ''}" style=${vars(it, room ? { '--indr': room.w } : undefined)} data-e=${it.id} ${gestures(ctx, it)}>
    ${indicator(ctx, it)}
    <div class="th">${icon(ctx, it)}<div class="txt"><div class="nm">${mq(it.name)}</div>${subLine(ctx, it, !word && !showBig && !offBig, word)}</div>${right}</div>
    ${it.kind === 'alarm' && hero && timing(it) ? html`<div class="big hero cnt"><span class="v">${timing(it)!.text}</span></div>` : word ? heroWord(ctx, it) : showBig ? (hero ? heroBig(ctx, it) : bigValue(ctx, it)) : offBig ? html`<div class="big off" style=${wordFit(ctx, it)}><span class="v">${it.value}</span></div>` : nothing}
    ${it.kind === 'image' ? picture(ctx, it.so) : nothing}
    ${it.kind === 'battery' && ctx.cfg.level_bar !== false ? levelBar(it) : nothing}
    ${it.kind === 'select' && c && hasCtl(ctx, it, 'select') ? html`${selButton(ctx, it, true)}${selOptions(ctx, it)}` : it.kind === 'select' && shown && vs === 'auto' && ctx.cfg.show_state !== false ? html`<div class="big off" style=${wordFit(ctx, it)}><span class="v">${it.value}</span></div>` : nothing}
    ${it.kind === 'alarm' && c ? alarmBar(ctx, it) : nothing}${it.kind === 'timer' ? timerBar(it) : it.kind === 'update' ? updateBar(it) : nothing}
    ${rows ? laneLines(ctx, it, rows, line) : html`<div class="cbar ${ordered(ctx) ? 'ord' : ''}">${line()}</div>`}
    ${ch.length ? choiceList(ctx, it, ch) : nothing}
    ${(it.kind === 'light' || it.kind === 'toggle' || it.kind === 'fan') && ctx.cfg.show_toggle !== false ? html`<div class="swbar">${sw(ctx, it)}</div>` : nothing}
    ${vacuumMap(ctx, it)}
    ${it.kind === 'number' || it.kind === 'climate' ? graph(ctx, it, 'g' + idx) : nothing}
  </div>`;
}

/** the target temperature on a list row: hidden until the value is tapped, then − target + over the row */
function climateRowGate(ctx: RenderCtx, it: Item) {
  return gated(ctx, it, [{ id: 'tgt', icon: I.thermo, label: ctx.t('target'), value: ctx.t('target'), body: () => html`<div class="rstep">${climateControls(ctx, it)}</div>` }]);
}
/** a player's volume on a list row: hidden until its button is tapped, then a slider over the row */
function mediaRowGate(ctx: RenderCtx, it: Item) {
  return gated(ctx, it, [{ id: 'vol', icon: I.vol, label: ctx.t('volume'), value: volumeText(ctx, it), body: () => volumeBody(ctx, it, PERCENT) }]);
}

function rowSlider(ctx: RenderCtx, it: Item, c: boolean) {
  const num = it.kind === 'number' && (it.domain === 'number' || it.domain === 'input_number');
  const clim = it.kind === 'climate' && ((it.so?.attributes.temperature != null && (it.domain !== 'water_heater' || !!(Number(it.so?.attributes.supported_features ?? 0) & 1))) || isRange(it.so)) && hasCtl(ctx, it, 'climate_target');
  const humid = it.kind === 'humidifier' && it.so?.attributes.humidity != null, date = it.kind === 'date';
  const mvol = it.kind === 'media' && it.so?.state !== 'off' && !!volumeKind(ctx, it) && hasCtl(ctx, it, 'media_volume');
  // the target and the volume always wait for a tap on a row: there is no room for them beside the name
  if (!c || !(clim || mvol || humid || date || (tapMode(ctx, it) && (it.kind === 'light' || it.kind === 'fan' || it.kind === 'cover' || num)))) return null;
  rowGate = {};
  const ovl = it.kind === 'light' ? lightControls(ctx, it) : it.kind === 'fan' ? fanControls(ctx, it) : num ? numberControls(ctx, it)
    : humid ? humidControls(ctx, it) : date ? dateControls(ctx, it, true) : clim ? (isRange(it.so) ? rangeRow(ctx, it) : climateRowGate(ctx, it)) : mvol ? mediaRowGate(ctx, it) : coverControls(ctx, it);
  const first = rowGate.first;
  rowGate = null;
  return first ? { first, ovl } : null;
}

/** a player's buttons on a list row. The one that groups speakers stands beside the volume, or where button_look places it */
function mediaRight(ctx: RenderCtx, it: Item, vol?: string) {
  const at = lookOf(ctx, it, GROUP_BTN)?.place;
  const group = groupButton(ctx, it, 'rv tapv vb');
  // the slider lies over the whole row, so the list of speakers folds up first
  const volume = vol ? html`<button class="rv tapv vb" title=${ctx.t('volume')} aria-label=${ctx.t('volume')} @click=${(e: Event) => { stop(e); if (ctx.selOpen(grpKey(it))) ctx.toggleSel(grpKey(it)); ctx.setCtl(`${it.key}:${vol}`); }}>${I.vol}</button>` : nothing;
  // the two go together to the next line when there is no room
  const pair = at === 'start' || group === nothing ? volume : volume === nothing ? group : html`<div class="vgrp ${at === 'end' ? 'last' : ''}">${at === 'end' ? html`${volume}${group}` : html`${group}${volume}`}</div>`;
  return html`${at === 'start' ? group : nothing}${mediaButtons(ctx, it, false, true)}${pair}`;
}

function listRow(ctx: RenderCtx, it: Item) {
  const c = controlsOn(ctx) && !it.unavailable;
  const rs = rowSlider(ctx, it, c);
  // without the value, a button that opens a slider or a choice shows an icon instead
  const shown = showsValue(ctx, it);
  const rv = (show: boolean) => rs
    ? html`<button class="rv tapv" title=${ctx.t('ed_sliders')} aria-label=${ctx.t('ed_sliders')} @click=${(e: Event) => { stop(e); ctx.setCtl(`${it.key}:${rs.first}`); }}>${shown && (it.active || it.kind === 'cover') ? html`${it.value}<small>${it.unit}</small>` : I.sliders}</button>`
    : show && shown ? html`<span class="rv">${it.value}<small>${it.unit}</small></span>` : nothing;
  let right: unknown = nothing;
  const liftWord = shown && vstyle(ctx.cfg) === 'hero' && ownHeroWord(it) && ctx.cfg.show_state !== false && !it.unavailable;
  if (it.kind === 'light' || it.kind === 'toggle' || it.kind === 'fan') right = html`${liftWord ? html`<span class="rv txt">${mq(it.value)}</span>` : rv(!!(it.active && it.unit))}${sw(ctx, it)}`;
  else if (it.kind === 'cover' && c) right = html`${rv(!!it.unit)}${coverControls(ctx, it, true)}`;
  else if (it.kind === 'media' && c && it.so?.state !== 'off') right = mediaRight(ctx, it, rs?.first);
  else if (it.kind === 'climate' && rs) right = html`<button class="rv tapv" title=${ctx.t('target')} aria-label=${ctx.t('target')} @click=${(e: Event) => { stop(e); ctx.setCtl(`${it.key}:${rs.first}`); }}>${shown ? html`${it.value}<small>${it.unit === '°' ? '°' : it.unit ? ' ' + it.unit : ''}</small>` : I.thermo}</button>`;
  else if (it.kind === 'vacuum' && c) right = vacuumControls(ctx, it, true);
  else if (it.kind === 'lock' && c) right = html`${shown ? html`<span class="rv txt">${mq(it.value)}</span>` : nothing}${lockControls(ctx, it)}`;
  else if (it.kind === 'alarm' && c) right = alarmRow(ctx, it);
  else if (it.kind === 'humidifier') right = html`${rs ? html`<button class="rv tapv" title=${ctx.t('target')} aria-label=${ctx.t('target')} @click=${(e: Event) => { stop(e); ctx.setCtl(`${it.key}:${rs.first}`); }}>${it.unit && shown ? html`${it.value}<small>%</small>` : MI.drop}</button>` : it.unit && shown ? html`<span class="rv">${it.value}<small>%</small></span>` : nothing}${sw(ctx, it)}`;
  else if (it.kind === 'timer' && c) right = html`${it.so?.state === 'idle' && hasCtl(ctx, it, 'timer_time') ? html`<button class="rv tapv" title=${ctx.t('tm_pick')} aria-label=${ctx.t('tm_pick')} @click=${(e: Event) => { stop(e); timerPick(ctx, it); }}>${shown ? it.value : MI.clock}</button>` : shown ? html`<span class="rv">${it.value}</span>` : nothing}${timerButtons(ctx, it, () => timerPick(ctx, it), true)}`;
  else if (it.kind === 'update') { const u = c ? updateControls(ctx, it, true) : nothing; right = u !== nothing ? u : shown ? html`<span class="rv txt">${mq(it.value)}</span>` : nothing; }
  else if (it.kind === 'date' && rs) right = html`<button class="rv tapv" title=${ctx.t('dt_set')} aria-label=${ctx.t('dt_set')} @click=${(e: Event) => { stop(e); ctx.setCtl(`${it.key}:${rs.first}`); }}>${shown ? it.value : MI.day}</button>`;
  else if (it.kind === 'battery') right = html`${ctx.cfg.level_bar !== false ? levelBar(it) : nothing}${shown ? html`<span class="rv">${it.value}<small>${it.unit}</small></span>` : nothing}`;
  else if (it.kind === 'select' && c && hasCtl(ctx, it, 'select')) right = selButton(ctx, it);
  else if (rs && it.kind === 'number') right = html`<button class="rv tapv" title=${ctx.t('ed_sliders')} aria-label=${ctx.t('ed_sliders')} @click=${(e: Event) => { stop(e); ctx.setCtl(`${it.key}:${rs.first}`); }}>${shown ? html`${it.value}<small>${it.unit === '°' ? '°' : it.unit ? ' ' + it.unit : ''}</small>` : I.sliders}</button>`;
  else if (!shown) right = nothing;
  else if (hasBig(it)) right = html`<span class="rv">${it.value}<small>${it.unit === '°' ? '°' : it.unit ? ' ' + it.unit : ''}</small></span>`;
  else if (it.kind !== 'scene' && it.kind !== 'image') right = html`<span class="rv txt">${mq(it.value)}</span>`;
  const hl = vstyle(ctx.cfg) === 'hero' ? `hl ${vcolor(ctx.cfg) ? 'vcx' : ''}` : '';
  // a vacuum's buttons take the place of its state, so the state goes on the line, before the robot's own status
  const sub = it.kind === 'alarm' && (alarmNews(ctx, it) || !it.subCustom) ? alarmSub(ctx, it, !c || !shown) : it.subCustom ? it.sub : it.kind === 'media' || (it.kind === 'vacuum' && c) ? [it.value !== it.name && (shown || it.kind === 'media') ? it.value : '', it.sub].filter(Boolean).join(' · ') : it.sub;
  const cover = it.kind === 'media' ? coverOf(ctx.cfg, iconPic(ctx, it), it.so?.state === 'playing') : null;
  return html`<div class="${cls(it, 'row')} ${cover?.cls ?? ''}" style=${vars(it)} data-e=${it.id} ${gestures(ctx, it)}>
    ${cover?.bg ?? nothing}${indicator(ctx, it)}${icon(ctx, it)}<div class="txt"><div class="nm">${mq(it.name)}</div>${sub && sub !== it.name && ctx.cfg.show_state !== false ? html`<div class="sub">${mq(sub)}</div>` : nothing}</div>
    <div class="right ${hl}" style=${hl ? vcStyle(ctx.cfg) : nothing}>${ownButtons(ctx, it, 'row')}${right}</div>
    ${it.kind === 'select' && c ? selOptions(ctx, it, 'inrow') : nothing}
    ${it.kind === 'media' ? groupPanel(ctx, it, 'inrow') : nothing}${vacuumMap(ctx, it, 'inrow')}${it.kind === 'timer' ? html`${c && it.so?.state === 'idle' ? choiceList(ctx, it, [timerChoice(ctx, it)], 'inrow') : nothing}${timerBar(it)}` : it.kind === 'update' ? updateBar(it) : nothing}
    ${rs ? rs.ovl : nothing}
  </div>`;
}

function cell(ctx: RenderCtx, it: Item, idx: number) {
  const vs = vstyle(ctx.cfg);
  const shown = showsValue(ctx, it);
  const hero = vs === 'hero' && shown;
  const big = vs !== 'quiet' && shown;
  const showBig = big && hasBig(it);
  const own = hero && !showBig && wordy(ctx, it);
  const cover = it.kind === 'media' ? coverOf(ctx.cfg, iconPic(ctx, it), it.so?.state === 'playing') : null;
  const group = it.kind === 'media' ? groupButton(ctx, it, 'ob') : nothing;
  return html`<div class="${cls(it, 'cell')} ${cover?.cls ?? ''}" style=${vars(it)} data-e=${it.id} ${gestures(ctx, it)}>
    ${cover?.bg ?? nothing}${indicator(ctx, it)}
    <div class="ch">${icon(ctx, it)}<span class="st"></span></div>
    ${it.kind === 'image' ? picture(ctx, it.so) : it.kind === 'alarm' && big && timing(it) ? html`<div class="big cnt"><span class="v">${timing(it)!.text}</span></div>` : own || (it.kind === 'alarm' && big && ctx.cfg.show_state !== false && !it.unavailable) ? heroWord(ctx, it) : showBig ? (hero ? heroBig(ctx, it) : bigValue(ctx, it)) : big && ctx.cfg.show_state !== false ? html`<div class="big txtv" style=${wordFit(ctx, it)}><span class="v">${mq(it.value)}</span></div>` : nothing}
    <div class="nm">${mq(it.name)}</div>
    ${big || own ? (it.kind === 'alarm' && ctx.cfg.show_state !== false && alarmNews(ctx, it) ? html`<div class="sub">${mq(alarmSub(ctx, it, big))}</div>` : it.sub && it.sub !== it.name && ctx.cfg.show_state !== false ? html`<div class="sub">${mq(it.sub)}</div>` : nothing) : subLine(ctx, it, it.kind !== 'image', false)}
    ${it.kind === 'battery' && ctx.cfg.level_bar !== false ? levelBar(it) : nothing}
    ${it.kind === 'timer' ? timerBar(it) : it.kind === 'update' ? updateBar(it) : nothing}${ownButtons(ctx, it, 'cell', undefined, group === nothing ? undefined : { el: group, first: lookOf(ctx, it, GROUP_BTN)?.place === 'start' })}${it.kind === 'media' ? groupMenu(ctx, it) : nothing}
    ${vacuumMap(ctx, it)}
    ${it.kind === 'number' ? graph(ctx, it, 'c' + idx) : nothing}
  </div>`;
}

function ring(it: Item) {
  if (it.level === undefined || it.kind === 'light') return nothing;
  const v = Math.max(0, Math.min(1, it.level));
  return svg`<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" class="rt"></circle><circle cx="18" cy="18" r="16" class="rv" pathLength="100" stroke-dasharray="${(v * 100).toFixed(1)} 100" transform="rotate(-90 18 18)"></circle></svg>`;
}

function chip(ctx: RenderCtx, it: Item) {
  const val = it.kind === 'scene' ? '' : it.kind === 'alarm' && timing(it) ? timing(it)!.text : it.unit ? `${it.value}${it.unit === '°' ? '°' : ' ' + it.unit}` : it.value;
  const shown = showsValue(ctx, it);
  const line = it.subCustom ? it.sub : '';
  return html`<div class="${cls(it, 'chip')}" style=${vars(it)} data-e=${it.id} ${gestures(ctx, it)}>
    <div class="ico-wrap">${ring(it)}${icon(ctx, it)}${indicator(ctx, it)}</div>
    <span class="nm">${it.name}</span>${val && shown && ctx.cfg.show_state !== false ? html`<span class="cv">${mq(val)}</span>` : nothing}${line && ctx.cfg.show_state !== false ? html`<span class="cl">${line}</span>` : nothing}
  </div>`;
}

const PER_ITEM = ['buttons_color', 'secondary_color', 'media_time', 'media_skip', 'media_cover', 'select_style', 'value_style', 'value_color', 'value_scale', 'level_bar', 'media_compact', 'show_icon', 'show_state', 'show_value', 'show_controls', 'show_graph', 'show_toggle', 'indicator', 'indicator_position', 'bubble_text', 'buttons_order', 'device_controls', 'image_height', 'image_fit'] as const;

/** the status marker: a dot, corner badge, ring round the icon, stripe or notification bubble. Its colour follows the item,
    unless a colour rule targets the indicator alone. */
const indText = (ctx: RenderCtx, it: Item) => ctx.cfg.indicator === 'bubble' && ctx.cfg.bubble_text && (ctx.layout === 'tiles' || ctx.layout === 'grid') ? `${it.value}${it.unit ? (it.unit === '°' || it.unit === '%' ? it.unit : ' ' + it.unit) : ''}` : '';
/** a tile without an icon keeps its name clear of a dot or bubble in a top corner: the room it takes, and on which side */
function indRoom(ctx: RenderCtx, it: Item): { cls: string; w: string } | undefined {
  const k = ctx.cfg.indicator;
  if (ctx.cfg.show_icon !== false || (k !== 'dot' && k !== 'bubble')) return undefined;
  const pos = ctx.cfg.indicator_position ?? 'top_right';
  if (!pos.startsWith('top')) return undefined;
  const txt = indText(ctx, it);
  // the bubble's text is 10.5px; a little more than its width, plus the 10px it sits from the edge
  const w = txt ? Math.ceil(txt.length * 6.8 + 16 + 8) : 22;
  return { cls: pos === 'top_left' ? 'irl' : 'irr', w: `${w}px` };
}
function indicator(ctx: RenderCtx, it: Item) {
  const k = ctx.cfg.indicator;
  if (!k || k === 'none') return nothing;
  const pos = (ctx.cfg.indicator_position ?? 'top_right').replace('_', '-');
  const txt = indText(ctx, it);
  const c = it.indColor ?? (it.active || it.attention || it.indAnim ? 'var(--ec)' : '');
  return html`<span class="ind ind-${k} ip-${pos} ${c ? 'lit' : ''} ${txt ? 'txt' : ''} ${it.indAnim ? 'ia-' + it.indAnim : ''}" style=${c ? styleMap({ '--ic': c }) : nothing} aria-hidden="true">${txt}</span>`;
}

const isGap = (x: unknown) => typeof x === 'string' && x.startsWith('gap:');

/* ---------------- the button area: lines of three lanes ---------------- */

export type Lane = 'left' | 'center' | 'right';
export const LANES: Lane[] = ['left', 'center', 'right'];

/** An older way split one line with spaces in buttons_order. Read as lanes: the first part left, the last right, the rest centre */
export function legacyRows(l?: string[]): ButtonRow[] | null {
  if (!Array.isArray(l) || !l.some(isGap)) return null;
  const parts: string[][] = [[]];
  for (const x of l) { if (isGap(x)) parts.push([]); else parts[parts.length - 1].push(x); }
  if (parts.length === 2) return [{ left: parts[0], right: parts[1] }];
  return [{ left: parts[0], center: parts.slice(1, -1).flat(), right: parts[parts.length - 1] }];
}

/** the lines of an item's button area: its own, those of its type, or an old order with spaces. Null: the usual single line */
export function rowsOf(cfg: CardConfig, row: { button_rows?: ButtonRow[] }, kind: Kind): ButtonRow[] | null {
  if (Array.isArray(row.button_rows) && row.button_rows.length) return row.button_rows;
  const t = cfg.button_layout?.[kind];
  if (Array.isArray(t) && t.length) return t;
  return legacyRows(cfg.buttons_order);
}
const rowsFor = (ctx: RenderCtx, it: Item) => {
  const rows = rowsOf(ctx.cfg, it.row, it.kind);
  return rows && rowsHere(ctx.hass, rows, devIds(ctx.hass, it.id, it.row, !!ctx.cfg.device_controls));
};

/** Where a piece goes when no line names it. It is also where the editor starts, so it follows the card's usual look:
    a player's play buttons in the middle, choices of a vacuum or thermostat to the right, own buttons under the controls. */
export function autoPlace(cfg: CardConfig, kind: Kind, key: string, group?: string, align?: string): [number, Lane] {
  const own = key.startsWith('btn:') || key.startsWith('dev:');
  let line = 0;
  let lane: Lane = 'left';
  if (kind === 'media') {
    if (!cfg.media_compact) {
      if (key === 'media_buttons') lane = 'center';
      else { line = 1; if (key === 'media_volume') lane = 'right'; }
    }
  } else if (own && (kind === 'vacuum' || kind === 'climate')) line = 1;
  else if (['vacuum_fan', 'vacuum_rooms', 'climate_modes', 'timer_time', 'humidity_modes'].includes(group ?? key)) lane = 'right';
  const al = align && align !== 'auto' ? align : cfg.buttons_align;
  if (al === 'right' || al === 'center') lane = al;
  return [line, lane];
}

/** where a piece sits: [line, lane, place in the lane] */
export function placeIn(rows: ButtonRow[], auto: () => [number, Lane], key: string, group?: string): [number, Lane, number] {
  for (let i = 0; i < rows.length; i++) for (const ln of LANES) {
    const l = rows[i][ln];
    if (!Array.isArray(l)) continue;
    let j = l.indexOf(key);
    if (j < 0 && group) j = l.indexOf(group);
    if (j >= 0) return [i, ln, j];
  }
  const [line, lane] = auto();
  return [Math.min(line, rows.length - 1), lane, 100];
}

/** the lanes being drawn, so orderOf gives each piece its place in its lane */
let laneRows: { rows: ButtonRow[]; auto: (k: string, g?: string) => () => [number, Lane] } | null = null;
const aloneIn = (r: ButtonRow, key: string) => LANES.every((ln) => (ln === 'center' ? (r.center ?? []).every((k) => k === key) && (r.center ?? []).includes(key) : !(r[ln] ?? []).length));

/* The button area as lines, each with a left, a middle and a right lane. The wide sliders are no lane pieces: they get a pass of
   their own above. Each lane is drawn by the same function, which only draws the pieces placed in that lane. When a line is too
   narrow, its middle lane takes a line of its own, and the left and right share the next (see _fitSegs). */
function laneLines(ctx: RenderCtx, it: Item, rows: ButtonRow[], line: (ln: number, lane: Lane) => unknown, cls = '') {
  const align = it.row.buttons_align;
  const auto = (k: string, g?: string) => () => autoPlace(ctx.cfg, it.kind, k, g, align);
  try {
    laneRows = { rows, auto };
    segMode = { pre: true, fn: () => false };
    const pre = line(0, 'left');
    const out = rows.map((_, i) => html`<div class="cbar segs bline ${cls}">${LANES.map((ln) => {
      segMode = { pre: false, fn: (k, g) => { const p = placeIn(rows, auto(k, g), k, g); return p[0] === i && p[1] === ln; } };
      return html`<div class="seg s${ln[0]}">${line(i, ln)}${ctx.more?.(`${it.key}~${i}${ln[0]}`) ?? nothing}</div>`;
    })}</div>`);
    return html`<div class="cbar pre">${pre}</div>${out}`;
  } finally {
    segMode = null;
    laneRows = null;
  }
}
/** an order is set: the item's buttons and chips share one line, so the order can mix them */
const ordered = (ctx: RenderCtx) => Array.isArray(ctx.cfg.buttons_order) && ctx.cfg.buttons_order.length > 0 && !ctx.cfg.buttons_order.some(isGap);

/** where an id sits in buttons_order. Unlisted ones follow the listed, in their usual order */
export function orderOf(ctx: RenderCtx, it: Item, key: string, group?: string): string | undefined {
  if (laneRows) return String(placeIn(laneRows.rows, laneRows.auto(key, group), key, group)[2]);
  const l = ctx.cfg.buttons_order;
  if (!Array.isArray(l) || !l.length) return undefined;
  let i = l.indexOf(key);
  if (i < 0 && group) i = l.indexOf(group);
  return String(i < 0 ? 100 : i);
}
/** a button's own name and look: the entity's own, else the card's */
export const lookOf = (ctx: RenderCtx, it: Item, key: string): ButtonLook | undefined => { const l = looksOf(ctx.cfg, it.row, it.kind); return key.startsWith('dev:') && ctx.hass ? devLook(ctx.hass, l, key.slice(4)) : l[key]; };
/** not on the card now: hidden, or its "show only if" isn't met */
export const offNow = (ctx: RenderCtx, it: Item, l?: ButtonLook) => !!l && (!!l.hidden || !met(l.show_if, it.id, it.so, ctx.hass));
/** every button look for an item: the card's for its type (an older way kept them for all types at once), then its own */
export function looksOf(cfg: CardConfig, row: { button_look?: Record<string, ButtonLook> }, kind: Kind): Record<string, ButtonLook> {
  const all = (cfg.button_look ?? {}) as Record<string, any>;
  const flat = Object.fromEntries(Object.entries(all).filter(([k]) => k.includes(':') || k.includes('_')).filter(([, v]) => v && ('name' in v || 'show' in v || 'hidden' in v)));
  return { ...flat, ...(all[kind] ?? {}), ...(row.button_look ?? {}) };
}
export const lookCls = (show?: string) => (show === 'icon' ? 'lk-i' : show === 'text' ? 'lk-t' : '');
export const chipCls = (ctx: RenderCtx, it: Item, key: string) => lookCls(lookOf(ctx, it, key)?.show);
/** a chip's icon and text: its own, when button_look gives it one, else the icon and the value */
export const face = (ctx: RenderCtx, it: Item, key: string, icon: unknown, value: unknown) => {
  const l = lookOf(ctx, it, key);
  return html`${l?.icon ? html`<ha-icon .icon=${l.icon}></ha-icon>` : icon}<span>${l?.name || value}</span>`;
};
const CHIP_KEY: Record<string, string> = { bri: 'brightness', ct: 'kelvin', hue: 'color', pos: 'cover_position', tilt: 'cover_tilt', pct: 'fan_speed', vol: 'media_volume', num: 'number_slider', hum: 'humidity_target', day: 'date_day', tim: 'date_time', tgt: 'climate_target' };

export function renderItem(base: RenderCtx, it: Item, idx: number) {
  let ctx = base;
  if (it.kind === 'timer') it = liveTimer(ctx, it);
  if (it.kind === 'update') it = liveUpdate(ctx, it);
  const own = PER_ITEM.filter((k) => it.row[k] !== undefined);
  const v1sw = (it.row as any).show_switch;
  if (own.length || (v1sw !== undefined && it.row.show_toggle === undefined)) {
    const cfg: any = { ...base.cfg };
    for (const k of own) cfg[k] = it.row[k];
    // v1 called the on/off switch show_switch
    if (v1sw !== undefined && it.row.show_toggle === undefined) cfg.show_toggle = v1sw;
    ctx = { ...base, cfg };
  }
  const look = looksOf(ctx.cfg, it.row, it.kind);
  const hid = Object.keys(look).filter((k) => offNow(ctx, it, look[k]));
  hideFn = hid.length ? (k, g) => (k.startsWith('dev:') ? offNow(ctx, it, lookOf(ctx, it, k)) : hid.includes(k)) || (!!g && hid.includes(g)) : null;
  btnTint = buttonsTint(ctx.cfg.buttons_color);
  lineTint = it.unavailable ? '' : lineTintOf(ctx, it);
  try { return drawItem(ctx, it, idx); } finally { hideFn = null; btnTint = ''; lineTint = ''; }
}

function drawItem(ctx: RenderCtx, it: Item, idx: number) {
  const body = drawKind(ctx, it, idx);
  return it.kind === 'alarm' ? html`${body}${alarmPanel(ctx, it)}` : body;
}
function drawKind(ctx: RenderCtx, it: Item, idx: number) {
  switch (ctx.layout) {
    case 'list': return listRow(ctx, it);
    case 'grid': return html`${cell(ctx, it, idx)}${it.kind === 'select' && controlsOn(ctx) ? selOptions(ctx, it, 'span') : nothing}`;
    case 'chips': return html`${chip(ctx, it)}${it.kind === 'select' && controlsOn(ctx) ? selOptions(ctx, it, 'span') : nothing}`;
    default: return tile(ctx, it, idx);
  }
}
