/* mode: separator. The card as a line between the cards of a dashboard, in the same five themes.
   line: only the line. heading: a title with the line beside it. meter: a title, up to three values, and a line that follows a number or the sun.
   Each theme has its own idea, and its own motion: light in the glass, a curtain of light, a heartbeat, a needle, flames. */
import { ledBy, ledCss } from './leads';
import { loadScaleFont } from './fonts/scale-font';
import { LitElement, html, nothing } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { ActionConfig, HassEntity, HomeAssistant, ThemeId } from './types';
import { isLight } from './scheme';
import { translator, type Translator } from './i18n';
import { toNum } from './engine/filter';
import { levelOf } from './engine/level';
export { levelOf } from './engine/level';
import { fmtNum, stateText } from './engine/model';
import { countOf, sunOf } from './engine/house';
import { followed } from './follow';
import { THEMES } from './themes/index';
import { cssColor } from './engine/color';
import { interact, type Gesture } from './interact';
import type { Reveal } from './reveal';
import { actOf, btnsOf, inertBtn, laneOf, LANES, pressedOf, showOf, type Btn, type Lane, type WelcomeButton } from './buttons';
import { AS, personal, viewerOf, type Mine, type Viewer, type Who } from './viewer';
import { clock, takeWake } from './engine/filter';
import { resolveAction, tipOf } from './engine/action';
import { fitAction } from './engine/fit';
import { foretell } from './engine/target';
import { btnCss, fitButtons, placeBeat } from './separator-buttons';
import { measuring } from './size';
import { chev, MenuKeeper } from './menu';
import { moreButton } from './narrow';
import { glide } from './render/glide';
import { keepPixels } from './pixels';
import { BEAT, beat, beatSides, FIRE, RAYS, lineCss, scaleTex, rayTex } from './separator-style';

export type SepStyle = 'line' | 'heading' | 'meter';
export type SepEnds = 'round' | 'straight' | 'fade' | 'marks';
export type SepMotion = 'none' | 'event' | 'always' | 'number';
export interface SepValue {
  entity?: string;
  /** instead of an entity: how many lights are on, or how many doors and windows are open */
  count?: 'light' | 'open';
  /** count only in this area */
  area?: string;
  icon?: string;
}
export interface SeparatorConfig extends Who {
  /** a name makes the line something a press can show and hide */
  reveal?: Reveal;
  type: string;
  mode?: 'separator';
  /** scroll (default): a title or subtitle too long for the line glides; truncate ends it in … */
  long_text?: 'scroll' | 'truncate';
  theme?: ThemeId;
  /** light or dark: follow Home Assistant (auto), or always dark or light */
  scheme?: 'auto' | 'dark' | 'light';
  /** live is the older name of meter */
  style?: SepStyle | 'live';
  title?: string;
  /** a small line under the title */
  subtitle?: string;
  icon?: string;
  /** the title and its icon are those of the button whose card is out, and the numbers those of the room chosen on it */
  title_follow?: boolean;
  /** the title's size in px */
  title_size?: number;
  /** where the title sits, or a line that does not fill the width */
  align?: 'left' | 'center' | 'right';
  /** the older name of align */
  title_align?: 'left' | 'center' | 'right';
  /** the starting point for thickness and glow */
  look?: 'quiet' | 'clear';
  thickness?: number;
  /** percent of the width */
  length?: number;
  ends?: SepEnds;
  glow?: number;
  color?: string;
  color_end?: string;
  motion?: SepMotion;
  /** percent, 100 is the theme's own pace */
  motion_speed?: number;
  motion_strength?: number;
  /** event: what sets it off. number: what the pace follows */
  motion_entity?: string;
  /** event: only when it changes to this state */
  motion_to?: string;
  /** number: where the pace is highest */
  motion_max?: number;
  /** meter: a number, or the sun's way across the day */
  source?: 'number' | 'sun';
  values?: (SepValue | string)[];
  level_entity?: string;
  level_min?: number;
  level_max?: number;
  /** the older way to set both spaces */
  space?: 'tight' | 'normal' | 'airy';
  space_top?: number;
  space_bottom?: number;
  tap_action?: ActionConfig;
  /** buttons on the line, or beside the title of a meter, whose line has something to tell */
  buttons?: WelcomeButton[];
  /** where on the line they are */
  buttons_place?: 'left' | 'center' | 'right' | 'spread';
  /** what they show when there is room */
  buttons_look?: 'both' | 'icon' | 'name';
  /** the state in small letters after the name */
  buttons_state?: boolean;
  /** the title and the numbers always have a row of their own over the buttons, also where there is room for them side by side */
  two_lines?: boolean;
  /** false: a button that is on does not colour the line beside it */
  buttons_spill?: boolean;
  /** what a person has of their own, by user id or name. theme, scheme, color and color_end belong together there; the rest
      lies on top of the shared settings, and null is "nothing here" */
  looks?: Record<string, Partial<Record<keyof SeparatorConfig, any>>>;
}

export const isSeparator = (c?: { mode?: string }): boolean => c?.mode === 'separator';
/** the settings a separator reads */
export const SEP_KEYS = new Set(['reveal', 'type', 'mode', 'theme', 'scheme', 'title', 'subtitle', 'title_follow', 'title_size', 'style', 'icon', 'align', 'title_align', 'look', 'thickness', 'length', 'ends', 'glow', 'color', 'color_end', 'motion', 'motion_speed', 'motion_strength', 'motion_entity', 'motion_to', 'motion_max', 'source', 'values', 'level_entity', 'level_min', 'level_max', 'space', 'space_top', 'space_bottom', 'long_text', 'tap_action', 'buttons', 'buttons_place', 'buttons_look', 'buttons_state', 'buttons_spill', 'two_lines', 'for', 'not_for', 'looks', 'view_layout', 'grid_options', 'visibility']);
/** the buttons as they are laid out: one group, three lanes, or some before a title in the middle and the rest after it */
interface Plan { all: Btn[]; lanes?: Btn[][]; before?: Btn[] }
/** which places the line has. split: a title in the middle has its buttons on either side. A meter with its text in the middle has them by the title only */
export function laneRoom(c: SeparatorConfig): { lanes: boolean; split: boolean; base: Lane | 'spread' } {
  const style = sepStyle(c); const align = lineOf(c).align;
  if (style === 'meter') return { lanes: align !== 'center', split: false, base: align === 'right' ? 'right' : 'left' };
  if (style === 'heading' && align === 'center' && (c.title || c.icon || c.subtitle)) return { lanes: true, split: true, base: 'right' };
  return { lanes: true, split: false, base: ['left', 'right', 'spread'].includes(c.buttons_place!) ? c.buttons_place! : 'center' };
}
/** what can be somebody's own: everything but the list of buttons, where each button knows its own people, and what belongs to the dashboard */
export const SEP_MINE: Mine = { keys: new Set([...SEP_KEYS].filter((k) => !['type', 'mode', 'reveal', 'buttons', 'for', 'not_for', 'looks', 'view_layout', 'grid_options', 'visibility'].includes(k))), whole: ['scheme', 'color', 'color_end'] };
/** the line as this person gets it */
export const lineFor = (c: SeparatorConfig, u: Viewer): SeparatorConfig => personal(c, u, SEP_MINE);
export const SEP_NUMS = new Set(['title_size', 'thickness', 'length', 'glow', 'motion_speed', 'motion_strength', 'motion_max', 'level_min', 'level_max', 'space_top', 'space_bottom']);
/** the style to draw; without one it follows from what is filled in */
export const sepStyle = (c: SeparatorConfig): SepStyle =>
  c.style === 'line' || c.style === 'heading' || c.style === 'meter' ? c.style : c.style === 'live' || c.values?.length || c.level_entity || c.source ? 'meter' : c.title || c.icon || c.title_follow ? 'heading' : 'line';

const within = (v: unknown, lo: number, hi: number, d: number) => { const n = Number(v); return v === undefined || v === null || v === '' || !isFinite(n) ? d : Math.max(lo, Math.min(hi, n)); };
const THICK: Record<ThemeId, [quiet: number, clear: number, meter: number]> = { glass: [1, 3, 4], aurora: [1, 2, 3], pulse: [1, 2, 3], instrument: [1, 3, 4], thermal: [2, 4, 5] };
const SPACE = { tight: 0, normal: 6, airy: 18 };
/** the numbers behind the sliders: what is set, else what the theme and the look start from */
export function lineOf(c: SeparatorConfig, inner = false) {
  const theme: ThemeId = THEMES.includes(c.theme as ThemeId) ? c.theme! : 'glass';
  const quiet = c.look === 'quiet';
  const [q, k, m] = THICK[theme];
  const sp = SPACE[c.space ?? 'normal'] ?? 6;
  const a = c.align ?? c.title_align;
  return {
    theme, quiet,
    thickness: within(c.thickness, 1, 8, quiet ? q : inner ? Math.max(2, k - 1) : sepStyle(c) === 'meter' ? m : k),
    glow: within(c.glow, 0, 100, quiet ? 0 : inner ? 50 : 70),
    length: within(c.length, 20, 100, 100),
    top: within(c.space_top, 0, 80, sp), bottom: within(c.space_bottom, 0, 80, sp),
    align: a === 'center' || a === 'right' ? a : 'left' as const,
    ends: (['straight', 'fade', 'marks'] as SepEnds[]).includes(c.ends!) ? c.ends! : 'round' as SepEnds,
    motion: (['event', 'always', 'number'] as SepMotion[]).includes(c.motion!) ? c.motion! : 'none' as SepMotion,
    speed: within(c.motion_speed, 25, 250, 100), strength: within(c.motion_strength, 20, 100, 100),
  };
}
/** what the motion listens to: its own entity, else the number the line shows */
export const motionEntity = (c: SeparatorConfig) => c.motion_entity ?? (sepStyle(c) === 'meter' && c.source !== 'sun' ? c.level_entity : undefined);
export const motionMax = (c: SeparatorConfig): number => c.motion_max || (!c.motion_entity && c.level_max) || 100;

/** where the line is empty and full when nothing is chosen: the entity's own range, else 0 to 100 */
export const levelRange = (c: SeparatorConfig, so?: HassEntity): [number, number] => {
  const pct = levelOf(so)?.pct;
  const own = !pct && !!so && /^(number|input_number)\./.test(so.entity_id);
  return [c.level_min ?? (own ? toNum(so!.attributes.min) : null) ?? 0, c.level_max ?? (own ? toNum(so!.attributes.max) : null) ?? 100];
};

export const sepValues = (c: SeparatorConfig): SepValue[] => (Array.isArray(c.values) ? c.values : []).map((v) => (typeof v === 'string' ? { entity: v } : v)).filter((v) => v && (v.entity || v.count)).slice(0, 3);

export function valueText(hass: HomeAssistant, v: SepValue, t: Translator, lang: string): string {
  if (v.count) { const n = countOf(hass, v); return `${n} ${t(v.count === 'light' ? 'sp_on' : n === 1 ? 'sp_open1' : 'sp_open')}`; }
  const so = hass.states[v.entity!];
  if (!so) return '–';
  if (v.entity!.startsWith('climate.') && so.attributes.current_temperature != null) return `${fmtNum(so.attributes.current_temperature, lang)}°`;
  return stateText(hass, so).replace(/\s*°[CF]$/, '°');
}

/* lines that nobody can see stand still */
const eye = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver((es) => es.forEach((e) => (e.target as CurioLine).seen(e.isIntersecting)));
const less = typeof matchMedia === 'undefined' ? undefined : matchMedia('(prefers-reduced-motion: reduce)');
/** the device asks for less motion, so every line stands still */
export const lessMotion = () => !!less?.matches;
const live = new Set<CurioLine>();
less?.addEventListener?.('change', () => live.forEach((l) => l.requestUpdate()));
/** the editor's Try button: the lines drawn from this config react as if the entity had changed */
export const tryMotion = (c: SeparatorConfig) => { const s = JSON.stringify(c); live.forEach((l) => l.config && JSON.stringify(l.config) === s && l.react()); };
/** the same for the headings and lines inside cards, which listen to what is below them */
export const tryInner = () => live.forEach((l) => l.inner && l.config && lineOf(l.config).motion === 'event' && l.react());

/** draws the line inside curio-card; not a card of its own */
export class CurioLine extends LitElement {
  static properties = { hass: { attribute: false }, config: { attribute: false }, inner: { type: Boolean }, idle: { type: Boolean }, on: { type: String }, light: { type: Boolean }, preview: { type: Boolean } };
  static styles = [lineCss, btnCss, ledCss];
  /** a heading or line between the entities of a card: smaller, and on the card's background instead of the dashboard's */
  inner = false;
  /** nothing below the heading is on, so its motion rests */
  idle = false;
  /** the theme of the card around it, when the line is drawn in another one */
  on?: ThemeId;
  /** inside a card: the card shows its light version */
  light = false;
  /** in the editor's preview, where the card can be seen as somebody else sees it */
  preview = false;
  hass?: HomeAssistant;
  config?: SeparatorConfig;
  private _sig = '';
  private _heard?: string;
  private _pxOff?: () => void;
  private _clock?: number;
  private _runs = 0;

  /** the line as it is right now: the settings, or what they become while the title follows a card */
  private _now?: ReturnType<typeof followed>;
  private get _c(): SeparatorConfig { return this._now?.c ?? this.config!; }

  private get _lang() { return this.hass?.locale?.language ?? this.hass?.language ?? 'en'; }

  connectedCallback() {
    super.connectedCallback();
    live.add(this); AS.on.add(this._as);
    this._pxOff = keepPixels(this, () => this.requestUpdate());
    // the buttons get their real width when the font has arrived
    document.fonts?.addEventListener?.('loadingdone', this._fonts);
    eye?.observe(this);
    // Measured again every time it reports. Home Assistant moves the cards when a new window width gives another number of columns, and
    // a moved line is not drawn again, so the watch starts here and not with the drawing
    this._ro = new ResizeObserver(() => measuring(this, () => { this._fit(); this._glide(); }));
    this._ro.observe(this);
    // the sun moves by the minute, also when nothing else in the house changes
    this._clock = window.setInterval(() => { if (this.config?.source === 'sun') this.requestUpdate(); }, 60000);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    live.delete(this); this._pxOff?.(); AS.on.delete(this._as); document.fonts?.removeEventListener?.('loadingdone', this._fonts); clearTimeout(this._wake); clearTimeout(this._armT); this._armed = ''; this._menu.drop();
    eye?.unobserve(this);
    clearInterval(this._clock);
    this._ro?.disconnect(); this._ro = undefined;
  }
  seen(on: boolean) { this.toggleAttribute('away', !on); }

  /** Home Assistant sends every change in the house; only the ones this line shows or listens to draw it again */
  protected shouldUpdate(ch: Map<string, unknown>) {
    this._now = undefined;
    if (!this.config || !this.hass) return true;
    this._work(this.config);
    const c = (this._now = followed(this.hass, this.config, this._bt)).c;
    const meter = sepStyle(c) === 'meter';
    const t = translator(this._lang);
    const ear = motionEntity(c);
    const sig = [this._lang, this.hass.themes?.darkMode, this.light, c.scheme, meter && c.level_entity ? JSON.stringify(levelOf(this.hass.states[c.level_entity])) : '',
      meter && c.source === 'sun' ? this.hass.states['sun.sun']?.last_updated ?? this.hass.states['sun.sun']?.state : '',
      ear && lineOf(c).motion !== 'none' ? this.hass.states[ear]?.state + JSON.stringify(levelOf(this.hass.states[ear])) : '',
      this._bt.length ? JSON.stringify([this._bt, this._bt.flatMap((b) => [b, ...(b.menu ?? [])]).map((b) => (b.e && !b.icon ? this.hass!.states[b.e]?.attributes.icon : ''))]) : '', c.title_follow ? [c.title, c.icon].join() : '',
      ...(meter ? sepValues(c).map((v) => valueText(this.hass!, v, t, this._lang) + (v.entity ? this.hass!.states[v.entity]?.state + (this.hass!.states[v.entity]?.attributes.icon ?? '') : '')) : [])].join('|');
    const same = sig === this._sig;
    this._sig = sig;
    return !same || !(ch.size === 1 && ch.has('hass') && ch.get('hass'));
  }

  private _ro?: ResizeObserver;
  /** a title or subtitle too long for the line glides, like long names on the card, unless gliding is off */
  private _glide() { glide(this.renderRoot, this.config?.long_text !== 'truncate' && !lessMotion()); }

  protected updated() {
    const c = this.config;
    if (!c) return;
    measuring(this, () => { this._fit(); this._glide(); }); this._menu.sync();
    this._watch(); this._turned();
    const l = lineOf(c, this.inner);
    this._pace();
    // a change of the entity it listens to sets it off. The first state it sees, and one that comes back, are not changes
    const id = l.motion === 'event' ? c.motion_entity : undefined;
    const now = id ? `${id}=${this.hass?.states[id]?.state ?? 'unavailable'}` : undefined;
    const was = this._heard;
    this._heard = now;
    if (!id || !was || was === now || !was.startsWith(`${id}=`)) return;
    const to = now!.slice(id.length + 1);
    if (/=(unavailable|unknown)$/.test(was) || to === 'unavailable' || to === 'unknown' || (c.motion_to && c.motion_to !== to)) return;
    this.react();
  }

  private _title?: string;
  /** another card's title comes softly, and never the first one the page shows */
  private _turned() {
    const n = this.config!.title_follow ? this._c.title ?? '' : undefined; const was = this._title; this._title = n;
    if (n === undefined || was === undefined || n === was || lessMotion()) return;
    this.renderRoot.querySelectorAll<HTMLElement>('.tt, .vals').forEach((e) => e.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }));
  }

  private _anims() { return (this.renderRoot.querySelector('.s')?.getAnimations?.({ subtree: true }) ?? []).filter((a) => (a as CSSAnimation).animationName); }

  /** the pace of the motion. It changes without a jump, so a rising number speeds the line up smoothly */
  private _pace(k = 1) {
    const l = lineOf(this._c, this.inner);
    let r = l.speed / 100;
    if (l.motion === 'number') r = 0.35 + Math.min(1, Math.abs(this._flow() ?? 0) / motionMax(this._c)) * 3.2;
    for (const a of this._anims()) if (Math.abs(a.playbackRate - r * k) > 0.01) a.updatePlaybackRate(r * k);
  }
  private _flow(): number | null {
    const id = motionEntity(this._c);
    return (id ? levelOf(this.hass?.states[id])?.v : undefined) ?? null;
  }

  /** the line answers: light runs out from the middle, or from the finger, and the theme's motion wakes up for a moment */
  react(x?: number) {
    const s = this.renderRoot.querySelector('.s');
    if (!s || lessMotion() || !s.animate) return;
    const run = ++this._runs;
    s.querySelectorAll<HTMLElement>('.w').forEach((w) => {
      const r = w.getBoundingClientRect();
      const e = document.createElement('div');
      e.className = 'burst';
      e.style.setProperty('--x', `${x === undefined ? w.clientWidth / 2 : Math.max(0, Math.min(w.clientWidth, x - r.left))}px`);
      const light = e.appendChild(document.createElement('i'));
      const wave = e.appendChild(document.createElement('u'));
      w.append(e);
      light.animate([{ transform: 'scale(.05,.6)', opacity: 1 }, { transform: 'scale(1,.9)', opacity: 0.75, offset: 0.3 }, { transform: 'scale(1.15,.5)', opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'both' });
      wave.animate([{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.45 }, { transform: 'scaleX(1)', opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).onfinish = () => e.remove();
    });
    const event = lineOf(this.config!).motion === 'event';
    this.toggleAttribute('awake', true);
    if (event) for (const a of this._anims()) if (/^(sweep|beat|flash|thump|gleam|shimmer|needle)$/.test((a as CSSAnimation).animationName)) a.currentTime = 0;
    if (!event) this._pace(3);
    setTimeout(() => { if (run !== this._runs) return; this.toggleAttribute('awake', false); if (this.config) this._pace(); }, event ? 4600 : 1800);
  }

  private _more(entityId?: string) {
    if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true }));
  }

  private _tap(e?: PointerEvent | MouseEvent) {
    const c = this._c;
    if (lineOf(c).motion !== 'none') this.react(e?.clientX);
    const a: any = { ...c.tap_action };
    const own = sepStyle(c) === 'meter' ? c.level_entity ?? sepValues(c).find((v) => v.entity)?.entity : undefined;
    if (a.action === 'more-info') return this._more(a.entity ?? own);
    this._send(a, own);
  }

  /* ---------------- the buttons ---------------- */
  private _bt: Btn[] = [];
  private _wake?: ReturnType<typeof setTimeout>;
  /** the button that waits for its second press */
  private _armed = '';
  private _armT?: ReturnType<typeof setTimeout>;
  /** a card that one of the buttons shows or hides has come out or gone away */
  relight() { if (this.config?.buttons) this.requestUpdate(); }
  private _as = () => { if (this.preview && this.config?.buttons) this.requestUpdate(); };
  /** the buttons as they are right now, and the moment a rule with "for" comes true */
  private _work(c: SeparatorConfig) {
    clearTimeout(this._wake);
    if (this.inner || !Array.isArray(c.buttons) || !c.buttons.length) { this._bt = []; return; }
    takeWake();
    this._bt = btnsOf(this.hass!, c.buttons, (this.preview && AS.who) || viewerOf(this.hass), 's');
    const w = takeWake();
    if (this.isConnected && isFinite(w)) this._wake = setTimeout(() => this.requestUpdate(), Math.min(2147483647, Math.max(200, w - clock.now() + 250)));
  }
  private _arm(key: string) { clearTimeout(this._armT); this._armed = key; if (key) this._armT = setTimeout(() => this._arm(''), 3000); this.requestUpdate(); }
  private _press(x: Btn, g: Gesture, el: Element) {
    const a: any = actOf(x, g);
    if (!a) return;
    if (x.menu && g === 'tap') { if (lineOf(this.config!).motion !== 'none' && !this._menu.key) { const r = el.getBoundingClientRect(); this.react(r.left + r.width / 2); } return this._menu.toggle(x.key); }
    if (g === 'tap' && x.b.confirm && this._armed !== x.key) return this._arm(x.key);
    if (this._armed) this._arm('');
    // the light runs out from the button to both sides
    if (lineOf(this.config!).motion !== 'none') { const r = el.getBoundingClientRect(); this.react(r.left + r.width / 2); }
    if (a.action === 'more-info') return this._more(a.entity ?? x.e);
    this._send(x.e ? resolveAction(this.hass, x.e, a) : { ...a }, x.e || undefined);
  }
  private _send(a: any, own?: string) {
    if (a.action === 'call-service') { a.action = 'perform-action'; a.perform_action = a.service; delete a.service; }
    foretell(this.hass, a, own, () => this.requestUpdate());
    for (const y of fitAction(this.hass, a, own) as any[]) this.dispatchEvent(new CustomEvent('hass-action', { detail: { config: { entity: y.action === 'toggle' ? y.entity ?? own : own, tap_action: y }, action: 'tap' }, bubbles: true, composed: true }));
  }
  /** in the editor: the menu of the first button stands open under the line and cannot be pressed */
  still = false;
  private _cls = '';
  private _menu: MenuKeeper = new MenuKeeper({
    host: this, items: () => this._all(), press: (x, g, el) => this._press(x, g, el), armed: () => this._armed, still: () => this.still, hass: () => this.hass!, calm: () => lessMotion(),
    look: () => { const c = this.config!; const st = this.renderRoot.querySelector<HTMLElement>('.s')!.style; return { theme: lineOf(c).theme, cls: this._cls, vars: Object.fromEntries(c.color ? ['--c1', '--c2', '--c3'].map((k) => [k, st.getPropertyValue(k)]) : []) }; },
    edge: () => this.renderRoot.querySelector<HTMLElement>('.s'),
  });
  /** the buttons and, when some have no room, the one that holds them */
  private _all(): Btn[] {
    const gone = [...this.renderRoot.querySelectorAll<HTMLElement>('.bt.nfx')].map((e) => e.dataset.b); if (!gone.length || this.still) return this._bt;
    const menu = this._bt.filter((x) => gone.includes(x.key)); return [...this._bt, { key: 's-more', name: '', icon: '', e: '', on: menu.some((x) => x.on), dead: false, state: '', b: { menu_lines: false } as any, menu }];
  }
  private _dots(t: Translator) { return moreButton('bt', 's-more', t('btn_more'), (k) => this._menu.toggle(k), (e, k) => this._menu.keys(e, k)); }
  private _col(x: Btn) { const c = x.b.color; return c ? `--bt:${c === 'accent' ? 'var(--a)' : cssColor(c)}` : nothing; }
  /** where the buttons stand. Without a place of their own they are one group, and the line looks the way it always has */
  private _plan(): Plan {
    const c = this._c; const r = laneRoom(c); const n = (c.buttons as unknown[]).length;
    const at = (x: Btn) => laneOf(x.b, r.base, Number(x.key.slice(2)), n);
    if (!r.lanes || !this._bt.some((x) => LANES.includes(x.b.place!) && x.b.place !== laneOf(null, r.base, Number(x.key.slice(2)), n))) return { all: this._bt };
    if (r.split) return { all: this._bt.filter((x) => at(x) !== 'left'), before: this._bt.filter((x) => at(x) === 'left') };
    return { all: this._bt, lanes: LANES.map((l) => this._bt.filter((x) => at(x) === l)) };
  }
  private _buttons(p: Plan, before = false) {
    const c = this.config!; const t = translator(this._lang);
    let place = ['left', 'right', 'spread'].includes(c.buttons_place!) ? c.buttons_place : 'center';
    // on the other side of a title in the middle it is the other way round
    if (before && place !== 'center' && place !== 'spread') place = place === 'left' ? 'right' : 'left';
    const base = c.buttons_look === 'icon' ? 'icon' : c.buttons_look === 'name' ? 'text' : 'both';
    const one = (x: Btn) => {
      const armed = this._armed === x.key; const so = x.e ? this.hass!.states[x.e] : undefined; const inert = inertBtn(x); const show = showOf(x.b, base);
      const name = armed ? t('tb_again') : x.name;
      return html`<button class="bt ${x.on ? 'on' : ''} ${armed ? 'armed' : ''} ${inert ? 'inert' : ''} ${this._menu.key === x.key ? 'open' : ''} ${name ? '' : 'bare'} ${show === 'both' ? '' : `b-${show}`}" style=${this._col(x)} ?disabled=${x.dead} title=${name || tipOf(this.hass, t, actOf(x, 'tap'))} aria-label=${name || tipOf(this.hass, t, actOf(x, 'tap')) || x.icon || t('we_b_buttons')} aria-pressed=${pressedOf(this.hass!, x) ?? nothing} aria-haspopup=${x.menu ? 'menu' : nothing} aria-expanded=${x.menu ? String(this._menu.key === x.key) : nothing}
        @pointerdown=${(e: Event) => e.stopPropagation()} @keydown=${(e: KeyboardEvent) => { e.stopPropagation(); if (x.menu) this._menu.keys(e, x.key); }} ${interact({ on: (g) => { const el = this.renderRoot.querySelector(`[data-b="${x.key}"]`); if (el) this._press(x, g, el); }, double: !!actOf(x, 'double_tap'), inert })} data-b=${x.key} data-leads=${ledBy(x.b)}>${
        x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : so ? html`<ha-state-icon .hass=${this.hass} .stateObj=${so}></ha-state-icon>` : html`<ha-icon icon="mdi:gesture-tap-button"></ha-icon>`}${
        name ? html`<span>${name}${(x.b.state ?? c.buttons_state) && x.state && !armed ? html`<small>${x.state}</small>` : nothing}</span>` : nothing}${x.menu ? chev(lineOf(c).theme) : nothing}</button>`; };
    return p.lanes ? html`<div class="bs lanes">${p.lanes.map((l, i) => html`<div class="bg g-${LANES[i]}">${l.map(one)}${i === 2 ? this._dots(t) : nothing}</div>`)}</div>` : html`<div class="bs p-${place}">${(before ? p.before! : p.all).map(one)}${before ? nothing : this._dots(t)}</div>`;
  }
  private _fonts = () => { measuring(this, () => this._fit()); this._watch(); };
  /** makes it report once more. The buttons may have been measured at a width that was gone again before the frame was over */
  private _watch() { this._ro?.unobserve(this); this._ro?.observe(this); }
  private _fit() {
    const s = this.renderRoot.querySelector<HTMLElement>('.s');
    if (s && !this.inner) fitButtons(s, this.config!, !!this._armed);
    if (s) placeBeat(s, this.inner);
  }

  /** the line itself: the theme's drawing, and what moves on top of it */
  private _line(theme: ThemeId, ends: SepEnds, sun: boolean, moves: boolean, side = '', on?: Plan, before = false) {
    const bt = !on ? [] : before ? on.before! : on.lanes?.flat() ?? on.all;
    // a meter that follows a number is drawn as a real meter, also where it is empty: lines cut in glass, a curtain of rays, a thermometer's scale
    const lvl = !sun && sepStyle(this._c) === 'meter' && !!this._c.level_entity;
    const soft = (x: unknown) => (lvl && theme !== 'instrument' ? html`<div class="soft"><div class="un">${x}</div></div>` : x);
    const cut = lvl && theme === 'glass'; const heat = lvl && theme === 'thermal'; const rays = lvl && theme === 'aurora';
    const base = cut || heat ? html`<div class="ln base"></div><div class="scale on"><div class="fill"></div>${moves ? html`<div class="gleam"></div>` : nothing}</div>`
      : rays ? html`${soft(html`<div class="glow"></div>`)}<div class="ln base"></div><div class="rays"><div class="r1"></div><div class="r2"></div></div>`
      : theme === 'pulse' ? html`<div class="glow"></div>${soft(html`<div class="trace"><div class="base"></div></div>`)}`
      : theme === 'instrument' ? html`<div class="ln base"></div><div class="ticks"></div>`
      : html`${soft(html`<div class="glow"></div>`)}<div class="ln base"></div>`;
    const drift = html`<div class="drift"></div>`;
    const fx = rays || cut || heat ? nothing
      : theme === 'aurora' ? html`<div class="veil v1">${drift}</div>${moves ? html`<div class="veil v2">${drift}</div>` : nothing}`
      : theme === 'instrument' ? html`<div class="tm"><div class="lit"></div></div><div class="ndl"></div>`
      : !moves ? nothing
      : theme === 'glass' ? html`<div class="prism"></div><div class="halo"></div><div class="ln clip"><div class="run"></div></div>`
      : theme === 'pulse' ? html`<div class="flash"></div><div class="trace"><div class="run"></div></div>`
      : html`<div class="fl f1">${drift}</div><div class="fl f2">${drift}</div><div class="ln clip"><div class="run"></div><div class="run r2"></div></div>${[8, 23, 37, 52, 68, 79, 91].map((x, i) => html`<div class="em" style="left:${x}%;animation-delay:-${((i * 1.7) % 4).toFixed(1)}s;animation-duration:${(3.4 + (i % 3) * 0.7).toFixed(1)}s"></div>`)}`;
    return html`<div class="L ${side}"><div class="w ${ends}"><div class="tr ${theme === 'pulse' ? 'trace' : cut || heat ? 'ln scale' : 'ln'}"></div><div class="ink">${base}${soft(html`<div class="fx">${fx}</div>`)}${sun ? html`<div class="bead"></div>` : nothing}</div>${bt.length && this.config!.buttons_spill !== false ? bt.map((x) => html`<div class="spill ${x.on ? 'on' : ''}" style=${this._col(x)}><i></i><u></u></div>`) : nothing}${cut ? html`<div class="tip"><i></i><u></u></div>` : heat ? html`<div class="arrow"></div>` : rays ? html`<div class="tip"><u></u></div>` : lvl && theme === 'pulse' ? html`<svg class="hbeat" width="72" height="30" viewBox="0 0 72 30"><defs><linearGradient id="hb" gradientUnits="userSpaceOnUse" x1="44" x2="72"><stop></stop><stop offset="1" stop-opacity="0"></stop></linearGradient></defs><path class="rest" d="M55 15H72"></path><g><path d=${BEAT}></path></g></svg>` : nothing}</div>${bt.length ? this._buttons(on!, before) : nothing}</div>`;
  }

  protected render() {
    if (!this.config) return nothing;
    const c = this._c;
    const l = lineOf(c, this.inner);
    const { theme, align } = l;
    const style = sepStyle(c);
    const t = translator(this._lang);
    const act = c.tap_action?.action && c.tap_action.action !== 'none';
    const has = c.title || c.icon || c.subtitle; const own = this._now?.entity ? this.hass?.states[this._now.entity] : undefined;
    const head = style !== 'line' && has ? html`<div class="tt">${c.icon ? html`<ha-icon .icon=${c.icon}></ha-icon>` : own ? html`<ha-state-icon .hass=${this.hass} .stateObj=${own}></ha-state-icon>` : nothing}${c.title || c.subtitle ? html`<div class="tx">${c.title ? html`<div class="ti"><span class="mq">${c.title}</span></div>` : nothing}${c.subtitle ? html`<div class="st"><span class="mq">${c.subtitle}</span></div>` : nothing}</div>` : nothing}</div>` : nothing;
    if (theme === 'instrument') loadScaleFont();
    this._cls = `${isLight(c.scheme, this.hass) ? 'lt ' : ''}${c.scheme === 'dark' || c.scheme === 'light' ? 'sch ' : ''}${c.color ? 'own' : ''}`;
    const hb = this._bt.length > 0; const plan = hb ? this._plan() : undefined;
    const sunny = style === 'meter' && c.source === 'sun';
    const sun = sunny && this.hass ? sunOf(this.hass) : null;
    const motion = lessMotion() ? 'none' : l.motion;
    const flow = motion === 'number' ? this._flow() : null;
    // a number that is zero or missing is no flow at all
    const moves = motion !== 'none';
    const rest = this.idle ? moves : motion === 'number' && !flow;
    const cls = ['s', theme, style, l.quiet ? 'quiet' : '', align, `m-${motion}`, rest ? 'rest' : '', flow !== null && flow < 0 ? 'rev' : '', c.color ? 'own' : '', c.color && c.color_end && c.color_end !== c.color ? 'duo' : '', c.title_size ? 'fs' : '', sunny ? 'day' : style === 'meter' && c.level_entity ? 'lvl' : '', sun && !sun.light ? 'night' : '', act ? 'act' : '', hb ? 'hb' : '', plan?.before ? 'two' : '',
      // light: inside a card when the card shows its light version; on the dashboard by the line's own choice or Home Assistant's.
      // sch: the choice is the line's own, so its text does not take Home Assistant's colours
      this.inner ? `in${this.on && this.on !== theme ? ' mix' : ''}${this.light ? ' lt' : ''}` : isLight(c.scheme, this.hass) ? 'lt' : '',
      !this.inner && (c.scheme === 'dark' || c.scheme === 'light') ? 'sch' : ''].filter(Boolean).join(' ');
    const vars: Record<string, string> = { '--h': `${l.thickness}px`, '--g': String(l.glow / 100), '--len': `${l.length}%`, '--st': String(l.strength / 100), '--pt': `${l.top}px`, '--pb': `${l.bottom}px` };
    if (l.ends === 'straight') vars['--r'] = '0px';
    if (theme === 'aurora') vars['--tex'] = RAYS(); else if (theme === 'thermal' && moves) vars['--tex'] = FIRE();
    if (style === 'meter' && !sunny && c.level_entity) { if (theme === 'glass' || theme === 'thermal') { const d = l.thickness - THICK[theme][2]; const k = 1 + d * (d < 0 ? 0.1 : theme === 'glass' ? 0.18 : 0.23); vars['--k'] = k.toFixed(2); vars['--sc'] = scaleTex(theme, k); vars['--sc0'] = scaleTex(theme, k, true); } else if (theme === 'aurora') { vars['--r1'] = rayTex(1); vars['--r2'] = rayTex(7); } }
    if (theme === 'pulse') vars['--beat'] = style === 'meter' && !sunny && c.level_entity ? beatSides(l.thickness) : beat(l.thickness, this.inner ? 0.75 : 1, false);
    if (c.color) { const own = (v: string) => (v === 'accent' && !this.inner ? 'var(--curio-accent, #ee9b5d)' : cssColor(v)); vars['--c1'] = own(c.color); vars['--c2'] = vars['--c3'] = own(c.color_end || c.color); }
    if (c.color_end && theme === 'instrument') vars['--at'] = 'color-mix(in srgb, var(--c2) calc(var(--p) * 100%), var(--c1))';
    if (c.title_size) vars['--fs'] = `${within(c.title_size, 10, 48, 20)}px`;
    if (sun) { vars['--p'] = sun.p.toFixed(4); vars['--up'] = `${(sun.rise * 100).toFixed(1)}%`; vars['--dn'] = `${(sun.set * 100).toFixed(1)}%`; }
    let body;
    if (style === 'meter') {
      if (!sunny) {
        const so = c.level_entity ? this.hass?.states[c.level_entity] : undefined;
        const [lo, hi] = levelRange(c, so);
        const n = levelOf(so);
        // below zero the line shows how much, and the motion shows which way
        const v = n && n.v < 0 && c.level_min === undefined && !/^(number|input_number)\./.test(c.level_entity!) ? -n.v : n?.v;
        vars['--p'] = (!c.level_entity ? 1 : v === undefined || hi === lo ? 0 : Math.max(0, Math.min(1, (v - lo) / (hi - lo)))).toFixed(4);
      }
      const vals = this.hass ? sepValues(c) : [];
      const bb = plan ? this._buttons(plan) : nothing;
      const right = vals.length ? vals.map((v) => {
        const vs = v.entity ? this.hass!.states[v.entity] : undefined;
        const ic = v.icon || (v.count === 'light' ? 'mdi:lightbulb' : v.count === 'open' ? 'mdi:door-open' : '');
        const inner = html`${ic ? html`<ha-icon .icon=${ic}></ha-icon>` : vs ? html`<ha-state-icon .hass=${this.hass} .stateObj=${vs}></ha-state-icon>` : nothing}<b>${valueText(this.hass!, v, t, this._lang)}</b>`;
        return v.entity ? html`<button title=${vs?.attributes.friendly_name ?? v.entity} @click=${(e: Event) => { e.stopPropagation(); this._more(v.entity); }} @keydown=${(e: Event) => e.stopPropagation()}>${inner}</button>` : html`<span>${inner}</span>`;
      }) : sun && !sepValues(this.config).length ? html`<span class="sun">${t(sun.light ? 'sp_sun_down' : 'sp_sun_up')} <b>${sun.left >= 60 ? `${Math.floor(sun.left / 60)} ${t('sp_h')} ` : ''}${sun.left % 60} min</b></span>` : nothing;
      body = html`${head !== nothing || right !== nothing || bb !== nothing ? html`<div class="row">${head}${bb}<span class="sp"></span>${right === nothing ? nothing : html`<div class="vals">${right}</div>`}</div>` : nothing}${this._line(theme, l.ends, !!sun, moves)}`;
    } else {
      const left = style === 'heading' && has && align !== 'left';
      body = html`<div class="row">${left ? this._line(theme, l.ends, false, moves, 'l', align === 'right' || plan?.before ? plan : undefined, align !== 'right') : nothing}${head}<slot></slot>${left && align === 'right' ? nothing : this._line(theme, l.ends, false, moves, '', plan)}</div>`;
    }
    // a button cannot hold other buttons, so with buttons on it the line's own tap gets a button beside them for the keyboard
    if (act && hb) return html`<div class=${cls} style=${styleMap(vars)} @pointerdown=${(e: PointerEvent) => (this._at = e)} ${interact({ on: (g) => g === 'tap' && this._tap(this._at) })}>
        <button class="kb" aria-label=${c.title || t('ed_tap')} @click=${(e: Event) => { e.stopPropagation(); this._tap(); }}></button>${body}</div>`;
    return act
      ? html`<div class=${cls} style=${styleMap(vars)} role="button" tabindex="0" aria-label=${c.title || nothing}
          @keydown=${(e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), this._tap())} @pointerdown=${(e: PointerEvent) => (this._at = e)} ${interact({ on: (g) => g === 'tap' && this._tap(this._at) })}>${body}</div>`
      : html`<div class=${cls} style=${styleMap(vars)}>${body}</div>`;
  }
  private _at?: PointerEvent;
}

if (!customElements.get('curio-line')) customElements.define('curio-line', CurioLine);
