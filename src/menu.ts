/* The menu of a button, on the separator and in Welcome. It grows out of the button: the theme's own line comes down and runs along
   the top of the menu, and a row that can be more or less on carries a line of its own.
   MenuKeeper belongs to the line or the welcome and knows which menu is open. CurioMenu is the menu itself. It lies in the browser's top
   layer, so nothing on the dashboard can cut it. A browser without one (before Safari 17, Firefox 125) gets it last in the page. */
import { LitElement, css, html, nothing } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { HomeAssistant, ThemeId } from './types';
import { actOf, inertBtn, type Btn, type Cell, type WelcomeButton } from './buttons';
import { cssColor } from './engine/color';
import { loadScaleFont } from './fonts/scale-font';
import { translator } from './i18n';
import { interact, type Gesture } from './interact';
import { keepPixels } from './pixels';
import { glide } from './render/glide';
import { byFinger, onPage, windowSize } from './stick';
import { BEAT, DROPS, FIRE, RAYS, beat, palette } from './separator-style';

/** from this width of the line a menu can stand beside it. Under it, it is as wide as the line */
const NARROW = 480;
/** so many rows in one column */
const COLUMN = 8;
const GAPS: Partial<Record<ThemeId, number>> = { pulse: 22, thermal: 19 };

/** the small arrow on a button with a menu */
export const chev = (theme: ThemeId) => html`<svg class="chev" viewBox="0 0 10 10" aria-hidden="true"><path class=${theme === 'instrument' || theme === 'thermal' ? 'f' : ''} d=${theme === 'instrument' || theme === 'thermal' ? 'M1 3H9L5 8Z' : 'M1 3L5 7L9 3'}></path></svg>`;
export const chevCss = css`.chev { width: 9px; height: 9px; margin: 0 -2px 0 1px; flex: none; overflow: visible; transition: transform .3s cubic-bezier(.3, 1.4, .5, 1); opacity: .75; } .chev path { fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; } .chev path.f { fill: currentColor; stroke: none; } .bt.open .chev { transform: rotate(180deg); opacity: 1; }`;

/** a press that turns something on or off leaves the menu open, so more can be pressed. The rest goes somewhere or opens something */
export function staysOpen(x: Btn, g: Gesture = 'tap'): boolean {
  const a: any = actOf(x, g); const s = String(a?.perform_action ?? a?.service ?? '');
  return a?.action === 'toggle' || (/^(perform-action|call-service)$/.test(a?.action) && !/^(scene|script)\./.test(s) && /\.(toggle|turn_on|turn_off|media_play_pause|media_play|media_pause|volume_\w+|open_cover|close_cover|stop_cover|lock|unlock)$/.test(s));
}

/** the kinds of values in a menu, in the order of their columns. The one most rows have stands at the edge, so a missing one leaves its
    hole inside and not at the end */
export function columns(items: Btn[]): string[] {
  const n = new Map<string, number>(); for (const x of items) for (const k of new Set((x.vals ?? []).map((v) => v.k))) n.set(k, (n.get(k) ?? 0) + 1);
  // many kinds make no table
  return n.size > 2 ? [] : [...n.keys()].sort((a, b) => n.get(a)! - n.get(b)! || +(a === 'temperature') - +(b === 'temperature'));
}
/** where a browser without a top layer of its own for menus can show one: last in the page, or in the open dialog that covers the page */
function pageOf(e: Element): Element {
  for (let n: Node | null = e; n; n = (n as Element).assignedSlot ?? n.parentNode ?? (n as ShadowRoot).host ?? null) if (n instanceof HTMLDialogElement && n.open) return n;
  return document.body;
}
/** what stands at the end of a row. A card that is out has a small light, and the word for it when the row has nothing else to say */
export function cells(x: Btn): Cell[] {
  const d = (x.e || x.s || '').split('.')[0]; const vals = x.vals ?? [];
  const st = x.lv && ['light', 'fan', 'cover', 'valve'].includes(d) ? `${x.lv} %` : x.state;
  const c = x.b.state === false ? undefined : x.card; const say = (x.b.state ?? !vals.length) ? st || c?.say : '';
  return [...(say || c?.on ? [{ k: 'state', v: say || '', ...(c?.on ? { out: c.say } : {}) }] : []), ...vals];
}
/** the cells of a row under the menu's columns. Two of the same kind, such as the heat in two bathrooms, share their column in the order
    they were chosen, and a column the row has nothing for keeps its place */
export const inColumns = (cs: Cell[], cols: string[]): Cell[][] => [...cs.filter((v) => v.k === 'state').map((v) => [v]), ...cols.map((k) => cs.filter((v) => v.k === k))];

/** the corners chosen for the menu, in px. Anything that is no number is no choice */
export const ownCorners = (x?: Btn): number | undefined => { const r = x?.b.menu_radius as unknown; const n = r === null || r === '' || r === undefined ? NaN : Number(r); return Number.isFinite(n) && n >= 0 ? Math.min(40, n) : undefined; };

/** how much of the menu there must be room for under its button. With less it opens over it, if there is more room there.
    On a phone it is scrolled with a thumb anyway, on a computer and a tablet it is nicer to see all of it */
export const BELOW = { phone: 2 / 3, computer: 1 };
export const opensUp = (h: number, below: number, above: number, phone: boolean): boolean => below < h * BELOW[phone ? 'phone' : 'computer'] && above > below;
/** a small screen used with a finger, also when it is held sideways. A narrow window on a computer is no phone */
const onPhone = () => Math.min(innerWidth, innerHeight) < 600 && byFinger();
/** from so many buttons a menu that chooses for itself shows fields */
export const FIELDS = 6;
export const fielded = (b: WelcomeButton | undefined, n: number): boolean => b?.menu_layout === 'fields' || (b?.menu_layout !== 'list' && n >= FIELDS);
/** how strong the menu's light is, 0 to 100. Anything that is no number is no choice */
export const glowOf = (b: WelcomeButton | undefined): number => { const v = b?.menu_glow as unknown; const n = v === null || v === '' || v === undefined ? NaN : Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 60; };
/** shares the fields out on lines of at most c, so that every line is full and the longest come first */
export function split<T>(l: T[], c: number): T[][] {
  const rows = Math.ceil(l.length / c); const o: T[][] = []; let i = 0;
  for (let k = 0; k < rows; k++) { const n = Math.floor(l.length / rows) + (k < l.length % rows ? 1 : 0); o.push(l.slice(i, i + n)); i += n; }
  return o;
}
/** small groups that fit beside each other share a line. sizes: how many fields each has. Gives which groups stand together */
export function bands(sizes: number[], c: number): number[][] {
  const o: number[][] = []; let room = 0;
  sizes.forEach((n, i) => { if (o.length && n <= room) { o[o.length - 1].push(i); room -= n; } else { o.push([i]); room = Math.max(0, c - n); } });
  return o;
}
/** how many fields on a line. One group alone is shared out in threes when that comes out even */
export function perLine(width: number, sizes: number[]): number {
  if (width < NARROW) return 2; const max = Math.max(2, Math.min(4, Math.floor((width - 16) / 160)));
  return sizes.length === 1 && max === 4 && sizes[0] % 4 && !(sizes[0] % 3) ? 3 : max;
}

interface Look { theme: ThemeId; cls: string; vars: Record<string, string> }
export interface MenuHost {
  host: LitElement; items(): Btn[]; hass(): HomeAssistant; look(): Look;
  /** what the menu keeps within */
  edge(): HTMLElement | null;
  press(x: Btn, g: Gesture, el: Element): void; armed(): string; calm(): boolean;
  /** in the editor: the first menu stands open and cannot be pressed */
  still(): boolean;
  /** draws the host again when a menu opens or closes */
  again?(): void;
}
export class MenuKeeper {
  key = '';
  private _el?: CurioMenu;
  private _soon = 0;
  constructor(private h: MenuHost) {}
  private _at = (k = this.key) => this.h.host.renderRoot.querySelector<HTMLElement>(`[data-b="${k}"]`);
  private _up() { if (this.h.again) this.h.again(); else this.h.host.requestUpdate(); }
  toggle(key: string, focus?: boolean) {
    if (this.key === key) return this.shut(true);
    this._gone(); const on = focus ?? !!this._at(key)?.matches(':focus-visible');
    this.key = key; this._up();
    if (on) this.h.host.updateComplete.then(() => this._el?.updateComplete.then(() => this._el?.focusRow(0)));
  }
  /** the arrow down opens it, as in any menu */
  keys(e: KeyboardEvent, key: string) { if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); if (this.key !== key) this.toggle(key, true); else this._el?.focusRow(0); } }
  /** after every drawing of the host: the menu shows what is true now, or goes away when its button has */
  sync() {
    if (this.h.still()) this.key = this.h.items().find((b) => b.menu?.length)?.key ?? '';
    if (!this.key) return;
    const x = this.h.items().find((b) => b.key === this.key);
    if (!x?.menu?.length || !this._at()) { this.drop(); this._up(); return; }
    const el = (this._el ??= this._make()); const l = this.h.look();
    Object.assign(el, { hass: this.h.hass(), item: x, theme: l.theme, cls: l.cls, vars: l.vars, armed: this.h.armed(), calm: this.h.calm() });
    if (!el.isConnected) (el.far ? pageOf(this.h.host) : this.h.host.renderRoot).append(el);
  }
  private _make() {
    const el = document.createElement('curio-menu') as CurioMenu;
    // in the editor it lies in the line itself, so it goes where the line goes when anything around it scrolls
    if (this.h.still()) this.h.host.style.position = 'relative';
    el.still = this.h.still(); el.far = !el.still && typeof (el as any).showPopover !== 'function';
    // last in the page it no longer stands among the card's own variables
    if (el.far) { const s = getComputedStyle(this.h.host); for (const k of ['--curio-font', '--curio-accent', '--curio-accent2', '--curio-led', '--primary-text-color', '--secondary-text-color']) { const v = s.getPropertyValue(k); if (v) el.style.setProperty(k, v); } }
    el.at = () => this._at(); el.edge = () => this.h.edge(); el.close = (f) => this.shut(f);
    el.room = (px) => { this.h.host.style.paddingBottom = `${px}px`; };
    el.press = (y, g, e) => {
      const own = this.h.items().find((b) => b.key === this.key)?.b; const ask = g === 'tap' && !!y.b.confirm && this.h.armed() !== y.key;
      this.h.press(y, g, e);
      if (!ask && own?.menu_close !== 'never' && (own?.menu_close === 'always' || !staysOpen(y, g))) this.shut(false);
    };
    // another menu's button takes over with the same press
    el.out = (px, py) => {
      const o = this.h.items().find((b) => { if (!b.menu || b.key === this.key) return false; const r = this._at(b.key)?.getBoundingClientRect(); return !!r && px >= r.left && px <= r.right && py >= r.top && py <= r.bottom; });
      if (o) this.toggle(o.key, false); else this.shut(false);
    };
    return el;
  }
  shut(focus: boolean) {
    const el = this._el; if (!el) return;
    if (focus) this._at()?.focus({ preventScroll: true });
    this._el = undefined; this.key = ''; el.setAttribute('out', ''); this._up(); this._soon = window.setTimeout(() => el.remove(), 140); this._last = el;
  }
  private _last?: CurioMenu;
  private _gone() { clearTimeout(this._soon); this._last?.remove(); this._last = undefined; this._el?.remove(); this._el = undefined; }
  drop() { this._gone(); this.key = ''; }
}

export class CurioMenu extends LitElement {
  static properties = { hass: { attribute: false }, item: { attribute: false }, theme: {}, cls: {}, vars: { attribute: false }, still: { type: Boolean, reflect: true }, far: { type: Boolean, reflect: true }, armed: {}, calm: { type: Boolean } };
  hass?: HomeAssistant; item!: Btn; theme: ThemeId = 'glass'; cls = ''; vars: Record<string, string> = {}; still = false; far = false; armed = ''; calm = false;
  at!: () => HTMLElement | null; edge!: () => HTMLElement | null;
  close!: (focus: boolean) => void; press!: (x: Btn, g: Gesture, el: Element) => void; out!: (x: number, y: number) => void; room!: (px: number) => void;
  private _typed = ''; private _tt?: number; private _ro?: ResizeObserver; private _off?: () => void; private _raf = 0; private _hot = false;

  private get _items() { return this.item?.menu ?? []; }
  private _q<T extends HTMLElement>(s: string) { return this.renderRoot.querySelector<T>(s); }
  private get _rows() { return [...this.renderRoot.querySelectorAll<HTMLElement>('.r:not(:disabled)')]; }
  /** how many fields on a line, or nothing when the menu is a list */
  private _per?: number;
  private _fields(): number | undefined { const g = this._groups(this._items); return fielded(this.item?.b, this._items.filter((x) => !x.head).length) ? perLine(this.edge()?.getBoundingClientRect().width ?? 0, g.map(([, l]) => l.length)) : undefined; }
  private _fielded(items: Btn[], c: number, lines: boolean, light: boolean) {
    const g = this._groups(items);
    return bands(g.map(([, l]) => l.length), c).map((b, i) => html`${i && b.every((k) => !g[k][0]?.name) ? this._head(g[b[0]][0], items) : nothing}<div class="bd">${b.map((k) => { const [h, l] = g[k]; return html`<div class="gr" role=${h?.name ? 'group' : 'none'} aria-label=${h?.name || nothing} style="flex:${Math.min(l.length, c)} 1 0">${h?.name ? this._head(h, items) : nothing}${split(l, c).map((x) => html`<div class="rw" style="--k:${x.length}">${x.map((y) => this._row(y, items.indexOf(y), [], lines, light, true))}</div>`)}</div>`; })}</div>`);
  }
  private _head = (h: Btn | undefined, items: Btn[]) => (h ? html`<div class="h ${h.name ? '' : 'bare'}" aria-hidden="true" style="--i:${items.indexOf(h)}">${h.name ? html`<span class="n"><span class="mq">${h.name}</span></span>` : nothing}<i></i></div>` : nothing);
  /** the light plays for a moment */
  private _st?: number;
  private _show() { clearTimeout(this._st); this.setAttribute('show', ''); this._st = window.setTimeout(() => { this.removeAttribute('show'); if (this.still) this._mark(this._q('.r')); }, 2000); }
  private _glow = '';
  /** which side it is on, chosen before it is first seen. It is chosen again when the window
      gets another size. With a finger only the width counts, or a phone's address bar would move it */
  private _up?: boolean; private _screen = '';
  /** the room on that side and where the button was, both from when the side was chosen */
  private _room = 0; private _from = { left: 0, top: 0 };
  /** the button goes with the page when it scrolls, see onPage */
  private _paged = false;
  private _fonts = () => this._place();
  /** Escape closes it wherever the focus is. After a press with the mouse it is on the button, and in Safari nowhere */
  private _esc = (e: KeyboardEvent) => { if (e.key !== 'Escape' || this.hasAttribute('out')) return; e.preventDefault(); e.stopPropagation(); this.close(true); };
  connectedCallback() { super.connectedCallback(); if (!this.still) document.addEventListener('keydown', this._esc, true); this._off = keepPixels(this); document.fonts?.addEventListener?.('loadingdone', this._fonts); }
  disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener('keydown', this._esc, true); this._off?.(); this._ro?.disconnect(); cancelAnimationFrame(this._raf); clearTimeout(this._tt); clearTimeout(this._st); document.fonts?.removeEventListener?.('loadingdone', this._fonts); }
  protected firstUpdated() {
    if (!this.still && !this.far) (this._q('.lay') as any).showPopover();
    this._ro = new ResizeObserver(() => { if (this._fields() !== this._per) this.requestUpdate(); else this._place(); }); const e = this.edge(); if (e) this._ro.observe(e);
    if (this.still) return;
    const by = this.at(); this._paged = !this.far && !!by && onPage(by);
    this._show(); this.setAttribute('in', ''); setTimeout(() => this.removeAttribute('in'), 1100);
    // something above the line grows, or a box around it scrolls: the menu goes with its button.
    // The page's own scrolling is left to the browser, for a script is always a little behind the finger
    let was = '';
    const eye = () => { if (!this.isConnected) return; const b = this.at()?.getBoundingClientRect(); const p = this._scrolled(); const k = b ? `${Math.round(b.left + p.x)},${Math.round(b.top + p.y)},${b.width},${innerWidth},${innerHeight},${this._gone(b)}` : ''; if (k !== was) { const first = !was; was = k; if (!first) this._place(); } this._raf = requestAnimationFrame(eye); }; eye();
  }
  /** a field can get another place on the lines when a button comes or goes. The browser then has a new one, and the keyboard is to stay on it */
  private _held?: string;
  protected willUpdate() { this._held = ((this.renderRoot as ShadowRoot | undefined)?.activeElement as HTMLElement | null)?.dataset.m; }
  protected updated() {
    if (this._held && !(this.renderRoot as ShadowRoot).activeElement) this._q(`[data-m="${this._held}"]`)?.focus({ preventScroll: true });
    this._place(); glide(this.renderRoot, !this.calm);
    // in the editor a new choice for the light is seen at once
    const b = this.item?.b; const k = JSON.stringify([b?.menu_glow, b?.menu_glow_when]); if (this.still && k !== this._glow) { this._show(); if (this._glow) this._mark(this._q('.r'), true); } this._glow = k;
  }
  focusRow(i: number) { this._hot = true; this._rows[i]?.focus(); }

  private _scrolled = () => (this._paged ? { x: scrollX, y: scrollY } : { x: 0, y: 0 });
  private _gone = (b: DOMRect) => b.bottom < 0 || b.top > innerHeight;
  /** under the button, or over it, see BELOW. What doesn't fit is scrolled to inside the menu */
  private _place = () => {
    const b = this.at()?.getBoundingClientRect(); const l = this.edge()?.getBoundingClientRect(); const lay = this._q('.lay'); const pn = this._q('.pn'); const ls = this._q('.ls'); if (!b || !l || !lay || !pn || !ls) return;
    const gap = GAPS[this.theme] ?? 16;
    const W = this.still ? 1e5 : document.documentElement.clientWidth; const H = this.still ? 1e5 : innerHeight;
    if (!this.still && !this.hasAttribute('out') && this._gone(b)) return this.close(false);
    const items = this._items.filter((x) => !x.head); const n = items.length; const small = l.width < NARROW; const many = n > COLUMN;
    // side by side on a phone there is room for the name only
    const per = this._per; const tiles = !per && small && many && !items.some((x) => x.vals || x.b.state); const two = !per && !small && many;
    pn.classList.toggle('tiles', tiles); pn.classList.toggle('two', two); pn.style.setProperty('--n', String(Math.ceil(n / 2)));
    // every group is shared out by itself
    ls.querySelectorAll<HTMLElement>('.gr').forEach((g) => g.style.setProperty('--n', String(Math.ceil(g.querySelectorAll('.r').length / 2))));
    // every column is as wide as its widest value on any row
    const cols = per ? [] : columns(items);
    for (const k of cols) { const c = [...ls.querySelectorAll<HTMLElement>(`.v [data-k="${k}"]`)]; c.forEach((e) => e.style.removeProperty('--w')); const w = Math.ceil(Math.max(0, ...c.map((e) => e.getBoundingClientRect().width))); c.forEach((e) => e.style.setProperty('--w', `${w}px`)); }
    const wide = (q: string) => Math.ceil(Math.max(0, ...[...ls.querySelectorAll<HTMLElement>(q)].map((e) => e.getBoundingClientRect().width)));
    const own = per ? 0 : wide('.r .n .mq') + wide('.v') + 22 + 22 + 11 + 34 + (this.theme === 'instrument' ? 22 : 0);
    const w = small ? Math.min(l.width, W - 16) : Math.min(l.width, per ? per * 176 + 16 + (this.theme === 'instrument' ? 22 : 0) : two ? Math.max(560, Math.min(720, own * 2 + 10)) : Math.max(pn.classList.contains('lines') ? 320 : 240, Math.min(420, own)));
    const c = b.left + b.width / 2; const x = small ? Math.max(8, Math.min(W - 8 - w, l.left)) : Math.max(8, l.left, Math.min(W - 8 - w, l.right - w, c - w / 2));
    pn.style.width = `${w}px`; ls.style.maxHeight = ''; ls.classList.remove('more');
    const h = pn.offsetHeight; const screen = this.still ? '' : windowSize();
    if (this._up === undefined || screen !== this._screen) {
      const below = H - b.bottom - gap - 10; const above = b.top - gap - 10;
      this._up = opensUp(h, below, above, onPhone()); this._room = this._up ? above : below; this._from = { left: b.left, top: b.top }; this._screen = screen;
      if (!this.still) { lay.style.width = `${W}px`; lay.style.height = `${H}px`; }
    }
    const up = this._up; const room = this._room;
    if (!this.still) { const p = this._scrolled(); lay.style.position = this._paged ? 'absolute' : 'fixed'; lay.style.left = `${b.left - this._from.left + p.x}px`; lay.style.top = `${b.top - this._from.top + p.y}px`; }
    const o = lay.getBoundingClientRect();
    if (h > room) { const top = ls.scrollTop; ls.style.maxHeight = `${Math.max(96, room - (h - ls.offsetHeight))}px`; ls.classList.add('more'); ls.scrollTop = top; }
    // turned to another side with the screen it is just there
    if (up !== pn.classList.contains('up') && pn.style.top) this.removeAttribute('in');
    pn.classList.toggle('up', up); pn.style.setProperty('--last', String(this._items.length - 1)); pn.style.setProperty('--ph', `${pn.offsetHeight - 40}px`);
    pn.style.left = `${x - o.left}px`; pn.style.top = `${(up ? b.top - gap - pn.offsetHeight : b.bottom + gap) - o.top}px`;
    // where it comes down there has to be a straight edge to meet, and Pulse's beat needs one on both sides
    const corner = ownCorners(this.item); const side = this.theme === 'pulse' ? Math.min(w / 2, (corner ?? 20) + 36) : Math.max(16, corner ?? 0);
    pn.style.setProperty('--gap', `${gap}px`); pn.style.setProperty('--sx', `${Math.max(side, Math.min(w - side, c - x)).toFixed(1)}px`);
    if (this.still) this.room(h + gap + 8);
    // a row that got a line or a value, or a new one above it, has another place now
    const m = this._q('.mk')!; if (!m.style.height) this._mark(this._q('.r')); else if (this._lit) this._mark(this._lit.isConnected ? this._lit : this._q(`[data-m="${this._lit.dataset.m}"]`) ?? this._q('.r'), m.classList.contains('on'));
  };
  /** the light follows the row under the finger or the keyboard */
  private _lit?: HTMLElement; private _was?: HTMLElement;
  private _mark(r: HTMLElement | null, on = false) {
    const m = this._q('.mk'); const pn = this._q('.pn'); const ls = this._q('.ls'); if (!r || !m || !pn || !ls) return; for (const x of this._rows) x.toggleAttribute('hit', on && x === r); this._lit = r;
    // Pulse's beat is drawn again on every new button
    if (r !== this._was) { this._was = r; m.classList.toggle('b'); }
    m.style.height = `${r.offsetHeight}px`; m.style.width = `${r.offsetWidth}px`; m.style.transform = `translate(${r.offsetLeft}px, ${r.offsetTop}px)`; m.classList.toggle('on', on);
    const y = r.offsetTop - ls.scrollTop + r.offsetHeight / 2; pn.classList.toggle('hot', on);
    for (const [k, v] of [['--my', y], ['--hx', ls.offsetLeft + r.offsetLeft + r.offsetWidth / 2], ['--hy', ls.offsetTop + y], ['--hw', r.offsetWidth], ['--hh', r.offsetHeight]] as [string, number][]) pn.style.setProperty(k, `${v}px`);
  }
  private _key = (e: KeyboardEvent) => {
    e.stopPropagation(); if (this.still) return; this._hot = true;
    const r = this._rows; const i = r.indexOf((this.renderRoot as ShadowRoot).activeElement as HTMLElement); const pn = this._q('.pn')!; const tiles = pn.matches('.tiles'); const half = pn.matches('.two') ? Math.ceil(this._items.length / 2) : 0; const fields = !!this._per; const groups = fields || ((tiles || !!half) && !!this._q('.gr'));
    const go = (n: number) => { e.preventDefault(); r[(n + r.length) % r.length]?.focus(); }; const step = tiles ? 2 : 1;
    // with headings between them the rows of two columns aren't evenly spaced, so it goes by where they stand
    const near = (dx: number, dy: number) => {
      const a = r[i].getBoundingClientRect(); let best = -1, far = Infinity;
      r.forEach((x, k) => { const b = x.getBoundingClientRect(); const h = b.left - a.left, v = b.top - a.top; if (k === i || (dx ? h * dx < 1 : v * dy < 1)) return; const d = dx ? Math.abs(v) : Math.abs(v) * 10 + Math.abs(h); if (d < far) { far = d; best = k; } });
      go(best < 0 ? (dx ? i : dy > 0 ? 0 : -1) : best);
    };
    if (e.key === 'Escape') { e.preventDefault(); this.close(true); } else if (e.key === 'Tab') this.close(true);
    else if (groups && i >= 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) near(e.key === 'ArrowLeft' ? -1 : 1, 0); else if (groups && (tiles || fields) && i >= 0 && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) near(0, e.key === 'ArrowUp' ? -1 : 1);
    else if (e.key === 'ArrowDown') go(i < 0 ? 0 : i + step < r.length ? i + step : i % step); else if (e.key === 'ArrowUp') go(i < 0 ? -1 : i - step >= 0 ? i - step : r.length - 1);
    else if (e.key === 'ArrowRight' && (tiles || half)) go(Math.min(r.length - 1, i + (tiles ? 1 : half))); else if (e.key === 'ArrowLeft' && (tiles || half)) go(Math.max(0, i - (tiles ? 1 : half)));
    else if (e.key === 'Home') go(0); else if (e.key === 'End') go(-1);
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // the first letters of a name go to it
      clearTimeout(this._tt); this._typed += e.key.toLowerCase(); this._tt = window.setTimeout(() => (this._typed = ''), 700);
      const at = this._items.filter((x) => !x.dead).findIndex((x) => x.name.toLowerCase().startsWith(this._typed)); if (at >= 0) go(at);
    }
  };
  private _stop = (e: Event) => e.stopPropagation();
  /** a press beside the menu only closes it. What lies under it is not pressed */
  private _side = false;
  private _down = (e: PointerEvent) => { e.stopPropagation(); this._side = (e.target as HTMLElement).classList.contains('by'); };
  private _click = (e: MouseEvent) => { e.stopPropagation(); if (!this._side || !(e.target as HTMLElement).classList.contains('by')) return;
    const hit = (el: Element) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    // a quick finger can reach a row that the opening hasn't uncovered yet
    if (hit(this._q('.pn')!)) this._rows.find(hit)?.click(); else this.out(e.clientX, e.clientY);
  };

  private _row(x: Btn, i: number, cols: string[], lines: boolean, light: boolean, field = false) {
    const hass = this.hass!; const t = translator(hass.locale?.language ?? hass.language ?? 'en'); const T = this.theme; const so = hass.states[x.e || x.s || '']; const armed = this.armed === x.key;
    const has = lines && x.lv !== null && x.lv !== undefined; const lv = x.lv ?? 0; const c = x.b.color ? (x.b.color === 'accent' ? 'var(--a)' : cssColor(x.b.color)) : ''; const col = x.b.color === 'accent' ? undefined : x.b.color; const inert = inertBtn(x);
    const cs = armed ? [{ k: 'state', v: t('tb_again') }] : cells(x);
    const line = !has ? nothing : html`<span class="g" inert>${T === 'pulse' && !lv ? html`<i class="flat"></i>` : html`<curio-line .hass=${{ ...hass, states: { 'sensor.m': { entity_id: 'sensor.m', state: String(lv), attributes: { unit_of_measurement: '%' } } } }} .config=${{ type: '', mode: 'separator', style: 'meter', theme: T, scheme: light ? 'light' : 'dark', level_entity: 'sensor.m', space_top: 0, space_bottom: 0, motion: !this.calm && lv > 0 ? 'always' : 'none', ...(col ? { color: col } : this.vars['--c1'] ? { color: this.vars['--c1'], color_end: this.vars['--c2'] } : {}) }}></curio-line>`}</span>`;
    // a row with its state alone has it at the edge
    const vals = cols.length && x.vals && !armed ? inColumns(cs, cols) : cs.map((v) => [v]); const keys = cols.length && x.vals && !armed ? [...cs.filter((v) => v.k === 'state').map(() => 'state'), ...cols] : cs.map((v) => v.k);
    // which reading is which can be read by pointing at it and by a screen reader
    const told = cs.some((v) => v.n || (v.out && v.out !== v.v)) ? [x.name || x.e, ...cs.map((v) => (v.n ? `${v.n} ${v.v}` : v.out && v.out !== v.v ? [v.v, v.out].filter(Boolean).join(', ') : v.v))].join(', ') : nothing;
    return html`<button class="r ${field ? 'fd' : ''} ${x.on ? 'on' : ''} ${armed ? 'armed' : ''} ${so || (x.card && x.b.state !== false) ? '' : 'plain'} ${has ? 'has' : ''} ${inert ? 'inert' : ''}" role="menuitem" aria-label=${told} tabindex="-1" ?disabled=${x.dead} style="--i:${i};${field ? `--lv:${x.on ? (x.lv ?? 100) / 100 : 0};` : ''}${c ? `--bt:${c}` : ''}" data-m=${x.key}
      @pointerenter=${(e: Event) => this._mark(e.currentTarget as HTMLElement, true)} @focus=${(e: Event) => this._mark(e.currentTarget as HTMLElement, this._hot)} ${interact({ on: (g) => { const el = this._q(`[data-m="${x.key}"]`); if (el && !this.still) this.press(x, g, el); }, double: !!actOf(x, 'double_tap'), inert })}>
      ${field ? html`<span class="gl">${T === 'pulse' ? html`<i class="eg"><b></b></i>` : nothing}</span>` : nothing}${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : so ? html`<ha-state-icon .hass=${hass} .stateObj=${so}></ha-state-icon>` : html`<ha-icon icon="mdi:gesture-tap-button"></ha-icon>`}
      <span class="n"><span class="mq">${x.name || x.e}</span></span><span class="v">${vals.map((l, i) => html`<span class="k-${keys[i]} ${l[0]?.out ? 'out' : ''}" data-k=${keys[i]} title=${l.filter((v) => v.n).map((v) => `${v.n}: ${v.v}`).join('\n') || (l[0]?.out && l[0].out !== l[0].v ? l[0].out : nothing)}>${l.map((v) => v.v).join(' · ')}</span>`)}</span>${line}</button>`;
  }
  /** the rows under each heading, and first the ones that have none */
  private _groups(items: Btn[]): [Btn | undefined, Btn[]][] {
    const g: [Btn | undefined, Btn[]][] = []; for (const x of items) if (x.head) g.push([x, []]); else { if (!g.length) g.push([undefined, []]); g[g.length - 1][1].push(x); }
    return g;
  }
  protected render() {
    if (!this.hass || !this.item) return nothing;
    const T = this.theme; const items = this._items; const headed = items.some((x) => x.head); if (T === 'instrument') loadScaleFont();
    // the heat's buttons are dark plates on a light dashboard too, and so is its menu
    const light = T !== 'thermal' && this.cls.includes('lt'); const cls = T === 'thermal' ? this.cls.replace(/\blt\b/, '') : this.cls;
    const lines = this.item.b.menu_lines !== false && items.some((x) => x.lv !== null && x.lv !== undefined); const cols = columns(items);
    const rad = ownCorners(this.item); const per = (this._per = this._fields()); const b = this.item.b; const glow = glowOf(b);
    const how = [b.menu_glow_when === 'always' ? '' : 'once', glow ? '' : 'dark', glow ? 'near' : ''].join(' '); const sub = items.some((x) => !x.head && (cells(x).length > 0 || this.armed === x.key));
    const vars = { ...this.vars, '--fx': String(glow / 100), ...(T === 'pulse' ? { '--texb': beat(1.6, 0.45, false) } : {}), ...(T === 'aurora' ? { '--texd': DROPS(), '--texr': RAYS() } : T === 'thermal' ? { '--texf': FIRE() } : {}) };
    return html`<div class="lay ${T} ${cls} ${this.still ? 'still' : ''} ${this.calm ? 'calm' : ''} ${how}" style=${Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';')} popover=${this.still || this.far ? nothing : 'manual'} @pointerdown=${this._down} @pointerup=${this._stop} @click=${this._click} @keydown=${this._key}>${this.still ? nothing : html`<div class="by"></div>`}
      <div class="pn ${per ? `fields ${per === 2 ? 'sm' : ''} ${sub ? 'sub' : ''}` : ''} ${lines ? 'lines' : ''} ${rad === undefined ? '' : 'rad'}" style=${rad === undefined ? nothing : styleMap({ '--R': `${rad}px` })}><div class="bg"></div><div class="fxs"><div class="v1"></div><div class="v2"></div></div>
        <div class="ls" role="menu" aria-label=${this.item.name || nothing} @scroll=${() => this._mark((this.renderRoot as ShadowRoot).activeElement as HTMLElement, this._hot)} @pointerleave=${() => { this._q('.mk')!.classList.remove('on'); this._q('.pn')!.classList.remove('hot'); this._rows.forEach((x) => x.removeAttribute('hit')); }}><div class="mk"><i class="eg"><b></b></i></div>${per ? this._fielded(items, per, lines, light) : this._groups(items).map(([hd, l]) => { const rows = l.map((x) => this._row(x, items.indexOf(x), cols, lines, light)); return !headed ? rows : html`<div class="gr" role=${hd?.name ? 'group' : 'none'} aria-label=${hd?.name || nothing}>${this._head(hd, items)}${rows}</div>`; })}</div>
        <div class="top"><div class="ec"><div class="e"></div></div>${T === 'pulse' ? html`<svg class="bt" width="72" height="30" viewBox="0 0 72 30"><path d=${BEAT}></path></svg>` : T === 'thermal' ? html`<div class="fire"></div>` : T === 'instrument' ? html`<div class="tk"></div><div class="tn"></div>` : nothing}</div><div class="stem"></div>
        ${T === 'instrument' ? html`<div class="gauge"><i></i></div>` : nothing}<div class="sweep"></div></div></div>`;
  }

  static styles = css`
    :host { display: contents; } :host([still]) { display: block; position: absolute; inset: 0; pointer-events: none; }
    /* a browser without a top layer: the menu lies last in the page instead */
    :host([far]) { display: block; position: fixed; inset: 0; z-index: 9999; }
    * { box-sizing: border-box; }
    .lay { position: fixed; inset: 0; width: auto; height: auto; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: none; color: var(--t); overflow: hidden; font-family: var(--f); cursor: default; --f: var(--curio-font, Inter, 'SF Pro Display', 'Segoe UI Variable', 'Segoe UI', Roboto, system-ui, sans-serif); --c3: var(--c2); --a: var(--c1); }
    ${palette}
    .still { position: absolute; overflow: visible; } .still .pn { pointer-events: none; }
    .lay::backdrop { background: none; }
    /* takes the presses beside the menu. The layer itself goes with the page */
    .by { position: fixed; inset: 0; }
    .pn { --R: 18px; --gap: 16px; position: absolute; pointer-events: auto; padding: 8px; border-radius: var(--R); isolation: isolate; }
    .bg { position: absolute; inset: 0; border-radius: inherit; z-index: -2; box-shadow: 0 28px 60px -18px #000000b8, 0 8px 20px -10px #00000080; } .lt .bg { box-shadow: 0 24px 50px -20px #1b1b3059, 0 6px 16px -8px #1b1b3033; }
    .fxs { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; z-index: -1; pointer-events: none; }
    .ls { position: relative; display: grid; gap: 2px; overflow: hidden; scrollbar-width: none; overscroll-behavior: contain; } .ls::-webkit-scrollbar { display: none; }
    .two .ls { grid-auto-flow: column; grid-template-rows: repeat(var(--n), auto); grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 10px; } .tiles .ls { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
    /* a heading over some of the rows, or a line between them: the theme's hand, but far quieter than the line along the top */
    .gr { display: grid; gap: 2px; min-width: 0; } .two .ls:has(> .gr), .tiles .ls:has(> .gr) { display: grid; grid-auto-flow: row; grid-template: none / minmax(0, 1fr); gap: 2px; }
    .two .gr { grid-auto-flow: column; grid-template-rows: auto repeat(var(--n), auto); grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 10px; } .two .gr:not(:has(> .h)) { grid-template-rows: repeat(var(--n), auto); } .tiles .gr { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; } :is(.two, .tiles) .h { grid-column: 1 / -1; }
    .h { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 11px 12px 4px 10px; font: 500 12px/1.3 var(--f); color: var(--m); cursor: default; } .gr:first-of-type > .h:not(.bare), .mk + .gr > .h { padding-top: 5px; } .h .n { flex: 0 1 auto; } .h.bare { padding: 7px 12px 7px 10px; }
    .h i { flex: 1 1 0; min-width: 14px; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--t) 20%, transparent), color-mix(in srgb, var(--t) 5%, transparent)); }
    .aurora .h { font-weight: 400; letter-spacing: .03em; } .aurora .h i { background: linear-gradient(90deg, var(--c1), var(--c2), transparent); opacity: .34; }
    .pulse .h i { background: linear-gradient(90deg, color-mix(in srgb, var(--a) 42%, transparent), transparent); }
    .instrument .h { font-family: 'Curio Scale', 'Barlow Semi Condensed', 'Roboto Condensed', 'Arial Narrow', Inter, sans-serif; font-size: 13px; letter-spacing: .1em; text-transform: uppercase; } .instrument .h i { height: 5px; opacity: .3; background: repeating-linear-gradient(90deg var(--pxin), currentColor 0 var(--px1), transparent 0 var(--px7)); }
    .thermal .h { font-weight: 400; } .thermal .h i { background: linear-gradient(90deg, var(--c1), var(--c2) 45%, transparent); opacity: .42; }
    .ls.more { overflow-y: auto; } .more { padding-bottom: 22px; -webkit-mask: linear-gradient(#000 calc(100% - 34px), transparent); mask: linear-gradient(#000 calc(100% - 34px), transparent); }
    .r { position: relative; display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; align-items: center; gap: 0 11px; width: 100%; min-width: 0; height: 44px; padding: 0 12px 0 10px; border: 0; border-radius: calc(var(--R) - 8px); background: none; color: inherit; font: 500 14.5px/1.25 var(--f); text-align: left; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; outline: none; }
    .r:is(:disabled, .inert) { cursor: default; }
    .n { min-width: 0; overflow: hidden; white-space: nowrap; display: block; } .n .mq { display: inline-block; } .scroll { --cc-fr: 14px; -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 var(--cc-fl, 0px), #000 calc(100% - var(--cc-fr)), transparent 100%); mask-image: linear-gradient(90deg, transparent 0, #000 var(--cc-fl, 0px), #000 calc(100% - var(--cc-fr)), transparent 100%); }
    /* the values stand in columns, one for each kind. A row that only tells its state has it at the edge */
    .v { display: flex; justify-content: flex-end; gap: 12px; font-size: 13px; font-weight: 400; color: var(--m); white-space: nowrap; font-variant-numeric: tabular-nums; } .v > span { text-align: right; min-width: var(--w, 0); } .v .k-temperature, .r.on .v .k-state { color: var(--t); }
    .r :is(ha-icon, ha-state-icon) { --mdc-icon-size: 20px; width: 20px; height: 20px; line-height: 0; display: grid; place-items: center; color: var(--bt, var(--m)); transition: color .3s, filter .3s; } .r:not(.on, .plain) :is(ha-icon, ha-state-icon) { color: var(--m); } .r.on :is(ha-icon, ha-state-icon) { color: var(--bt, var(--a)); }
    .aurora.lt .r.on :is(ha-icon, ha-state-icon) { color: var(--bt, color-mix(in srgb, var(--a) 62%, #063c3a)); } .r:disabled { opacity: .4; } .r:focus-visible { outline: 2px solid var(--bt, var(--a)); outline-offset: -2px; } .r:not(:disabled, .inert):active { transform: scale(.985); }
    .r.armed .v { color: #ff9a6e; font-weight: 500; } .lt .r.armed .v { color: #c4461a; }
    /* a line runs the whole row, under the name and the values, and is equally long on every row */
    .lines .r { height: 60px; } .lines .r.has { grid-template-rows: 24px 20px; align-content: center; } .lines .r.has > :is(ha-icon, ha-state-icon) { grid-row: 1 / 3; } .g { grid-column: 2 / 4; min-width: 0; height: 20px; } curio-line { display: block; transition: opacity .3s; } .r:not(.on) curio-line { opacity: .62; }
    .flat { display: block; height: 2px; margin-top: 9px; border-radius: 2px; background: color-mix(in srgb, var(--t) 18%, transparent); }
    .tiles .r { padding: 0 9px; gap: 0 9px; } .tiles .r.has > :is(ha-icon, ha-state-icon) { grid-row: 1; } .tiles .g { grid-column: 1 / 4; } .tiles .r:not(.armed) .v:not(:has(.out)) { display: none; } .tiles .r:not(.armed) .v:has(.out) { font-size: 0; gap: 0; }
    /* the card is out: a small light in the button's colour, and the word in the same */
    .lay .r .v .out.out { --o: var(--bt, var(--a)); color: color-mix(in srgb, var(--o) 68%, var(--t)); } .out::before { content: ''; display: inline-block; vertical-align: middle; position: relative; top: -1px; width: 6px; height: 6px; margin-right: 7px; border-radius: 50%; background: var(--o); box-shadow: 0 0 8px 1px color-mix(in srgb, var(--o) 70%, transparent); animation: outlit .5s cubic-bezier(.2, .9, .3, 1); } @keyframes outlit { from { opacity: 0; scale: .2; } 55% { scale: 1.5; } }
    .out:empty { margin-right: -5px; } .out:empty::before, .tiles .out::before { margin-right: 2px; } .aurora.lt .r .v .out.out { --o: var(--bt, color-mix(in srgb, var(--a) 62%, #063c3a)); } .lay.lt .r .v .out.out { color: color-mix(in srgb, var(--o) 45%, var(--t)); } .lt .out::before { box-shadow: 0 0 0 2px color-mix(in srgb, var(--o) 22%, transparent); }
    .glass:not(.lt) .out::before { background: radial-gradient(circle at 35% 30%, #fff, var(--o) 65%); } .instrument .out::before { width: 13px; height: 3px; border-radius: 2px; } .thermal .out::before { background: radial-gradient(#fff3b0, var(--o) 55%, var(--bt, var(--c2))); }
    .mk { position: absolute; left: 0; top: 0; border-radius: calc(var(--R) - 8px); opacity: 0; transition: opacity .2s, transform .28s cubic-bezier(.2, .9, .3, 1), height .2s; pointer-events: none; background: color-mix(in srgb, var(--t) 8%, transparent); } .mk.on { opacity: 1; }
    /* the line: down from the button, and along the top of the menu */
    .stem { position: absolute; left: calc(var(--sx) - 1px); width: 2px; top: calc(var(--gap) * -1); height: var(--gap); background: var(--a); transform-origin: 50% 0; }
    .top { position: absolute; inset: 0 0 auto; height: 0; pointer-events: none; }
    /* it bends with the corners, on the menu's own edge, and fades out a little way down the sides */
    /* the outer one fades it down the sides, the inner one is the line itself. All of it in one mask makes Firefox lose the straight parts */
    .top .ec { position: absolute; left: -1px; right: -1px; top: -1px; height: calc(var(--R) + 15px); -webkit-mask: linear-gradient(#000 calc(var(--R) * .45), transparent), var(--hole, linear-gradient(#000 0 0)); -webkit-mask-composite: source-in; mask: linear-gradient(#000 calc(var(--R) * .45), transparent), var(--hole, linear-gradient(#000 0 0)); mask-composite: intersect; }
    .top .e { --w: 2px; position: absolute; inset: 0; padding: var(--w) var(--w) 0; border-radius: calc(var(--R) + 1px) calc(var(--R) + 1px) 0 0; --far: color-mix(in srgb, var(--a) 40%, transparent); background: linear-gradient(90deg, var(--far) calc(var(--sx) - 189px), var(--a) calc(var(--sx) - 23px), #fff calc(var(--sx) + 1px), var(--a) calc(var(--sx) + 25px), var(--far) calc(var(--sx) + 191px)); -webkit-mask: linear-gradient(#000 0 0), linear-gradient(#000 0 0) content-box; -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0), linear-gradient(#000 0 0) content-box; mask-composite: exclude; }
    .up .stem { top: auto; bottom: calc(var(--gap) * -1); transform-origin: 50% 100%; } .up .top { inset: auto 0 0; transform: scaleY(-1); } .up .fxs { transform: scaleY(-1); }
    .sweep { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }

    /* it comes out of the button */
    @keyframes grow { from { clip-path: inset(-20px calc(100% - var(--sx) - 22px) 100% calc(var(--sx) - 22px) round 16px); } 45% { clip-path: inset(-20px 0 55% 0 round 16px); } to { clip-path: inset(-60px -80px -90px -80px round 16px); } }
    @keyframes growup { from { clip-path: inset(100% calc(100% - var(--sx) - 22px) -20px calc(var(--sx) - 22px) round 16px); } to { clip-path: inset(-90px -80px -60px -80px round 16px); } }
    @keyframes drop { from { transform: scaleY(0); } }
    @keyframes rise { from { opacity: 0; transform: translateY(-10px); } }
    @keyframes away { to { opacity: 0; transform: translateY(-6px); } }
    :host([in]) .pn { animation: grow .46s cubic-bezier(.2, .85, .25, 1) both; } :host([in]) .pn.up { animation-name: growup; } :host([in]) .stem { animation: drop .16s ease-out both; }
    :host([in]) :is(.r, .h) { animation: rise .42s cubic-bezier(.2, .8, .3, 1) both; animation-delay: calc(90ms + var(--i) * 28ms); }
    :host([out]) .pn { animation: away .14s ease-in both; }

    /* glass: a clear pane. The light from the line breaks along its edge, and a gleam runs over it */
    .glass .bg { -webkit-backdrop-filter: blur(26px) saturate(1.6); backdrop-filter: blur(26px) saturate(1.6); background: linear-gradient(155deg, #ffffff2e, #ffffff0d 32%, #ffffff08 60%, #ffffff1c), #1d1d23a8; border: 1px solid #ffffff2b; border-top-color: #ffffff4d; }
    .glass.lt .bg { background: linear-gradient(155deg, #ffffffeb, #ffffffa8 45%, #ffffffd9); border-color: #fff; }
    .glass .stem { width: 1.5px; background: linear-gradient(var(--c1), #fff); box-shadow: 0 0 10px var(--c1); } .glass.lt .stem { background: var(--c1); }
    .glass .top .e { background: linear-gradient(90deg, transparent, #ffffff80 35%, #fff 50%, #ffffff80 65%, transparent) calc(var(--sx) - 129px) 0 / 260px 100% no-repeat, linear-gradient(90deg, var(--c1), transparent 40% 60%, var(--c2)); } .glass.lt .top .e { background: linear-gradient(90deg, var(--c1), color-mix(in srgb, var(--c1) 40%, var(--c2)), var(--c2)); }
    .glass .v1 { position: absolute; inset: 0; background: radial-gradient(42% 90px at var(--sx) 0, color-mix(in srgb, var(--c1) 34%, transparent), transparent), radial-gradient(60% 120px at 100% 100%, color-mix(in srgb, var(--c2) 26%, transparent), transparent); }
    .glass .v2 { position: absolute; left: calc(var(--sx) - 70px); top: 0; width: 140px; height: 26px; opacity: 0; filter: blur(3px); background: linear-gradient(90deg, transparent, #ff5a4e, #ffb53d, #7dff8a, #46d4ff, #6b7bff, #c76bff, transparent); -webkit-mask: linear-gradient(#000, transparent); mask: linear-gradient(#000, transparent); } :host([in]) .glass .v2 { animation: prism 1s .1s ease-out both; } @keyframes prism { 0% { opacity: 0; transform: scaleX(.3); } 35% { opacity: .6; } to { opacity: 0; transform: scaleX(2.4); } }
    .glass .pn:not(.lines) .r + .r::before { content: ''; position: absolute; left: 42px; right: 12px; top: -1.5px; height: 1px; background: linear-gradient(90deg, #ffffff24, #ffffff08); } .glass.lt .pn:not(.lines) .r + .r::before { background: #0000000f; }
    .glass .sweep::before { content: ''; position: absolute; inset: -20% -60%; background: linear-gradient(105deg, transparent 44%, #ffffff3d 49%, #ffffff73 50%, #ffffff1f 52%, transparent 57%); transform: translateX(-70%); } :host([in]) .glass .sweep::before { animation: shine 1s .12s cubic-bezier(.4, 0, .3, 1) both; }
    @keyframes shine { to { transform: translateX(70%); } }

    /* aurora: the curtain that stands on the line falls down through the menu */
    .aurora .bg { background: linear-gradient(#0a1519f5, #0b1a20fa 60%, #0a1418fa) padding-box, linear-gradient(160deg, var(--c1), color-mix(in srgb, var(--c2) 45%, transparent) 40%, color-mix(in srgb, var(--c3) 60%, transparent)) border-box; border: 1px solid transparent; } .aurora.lt .bg { background: linear-gradient(#fbfefef7, #f3f9fafa) padding-box, linear-gradient(160deg, var(--c1), var(--c2), var(--c3)) border-box; }
    .aurora .stem { background: linear-gradient(var(--c1), var(--c2)); box-shadow: 0 0 12px var(--c1); } .aurora .top .e { background: linear-gradient(90deg, var(--c1), var(--c2), var(--c3)); }
    .aurora .fxs > * { position: absolute; left: 0; top: 0; width: calc(100% + 640px); height: 100%; max-height: 210px; transform-origin: 50% 0; opacity: .5; background: linear-gradient(90deg, var(--c1), var(--c2) 33%, var(--c3) 66%, var(--c1)) 0 0 / 640px 100%; -webkit-mask: var(--texd) 0 0 / 640px 100% repeat-x; mask: var(--texd) 0 0 / 640px 100% repeat-x; animation: fall 34s linear infinite; } .aurora .fxs .v2 { opacity: .34; animation: fall 23s linear infinite reverse; } .aurora.lt .fxs > * { opacity: .3; } .aurora.lt .fxs .v2 { opacity: .2; }
    @keyframes fall { to { transform: translateX(-640px); } }
    /* each layer unrolls inside .fxs, which cuts it off at the menu's edge. It is made stronger by being denser: brightness() would wash the colours out */
    :host([in]) .aurora .fxs > * { animation: fall 34s linear infinite, curtain 1.05s cubic-bezier(.2, .7, .3, 1) both; } :host([in]) .aurora .fxs .v2 { animation: fall 23s linear infinite reverse, curtain 1.05s cubic-bezier(.2, .7, .3, 1) both; } @keyframes curtain { from { scale: 1 .2; opacity: 1; } 45% { scale: 1 1.9; opacity: .8; } to { scale: 1 1; } }
    .aurora .r { font-weight: 400; letter-spacing: .015em; } .aurora .r.on :is(ha-icon, ha-state-icon) { filter: drop-shadow(0 0 6px color-mix(in srgb, var(--bt, var(--c1)) 70%, transparent)); }

    /* pulse: the heartbeat comes along. The beat sits under the button, and every room that is on has its own */
    .pulse .bg { background: #1a1a1c; border: 1px solid #ffffff12; } .pulse.lt .bg { background: #fff; border-color: #0000000f; } .pulse .pn { --R: 20px; --gap: 22px; }
    .pulse .stem { display: none; } .pulse .top .ec { --hole: linear-gradient(90deg, #000 calc(var(--sx) - 34px), transparent 0 calc(var(--sx) + 36px), #000 0); } .pulse .top .e { background: linear-gradient(90deg, var(--far) calc(var(--sx) - 257px), var(--a) calc(var(--sx) - 135px) calc(var(--sx) + 137px), var(--far) calc(var(--sx) + 259px)); }
    .pulse .top .bt { position: absolute; left: calc(var(--sx) - 36px); top: -15px; overflow: hidden; } .pulse .bt path { fill: none; stroke: var(--a); stroke-width: 2; stroke-linejoin: round; }
    .pulse .bg::before { content: ''; position: absolute; left: calc(var(--sx) - 34px); top: -2px; width: 68px; height: 3px; background: inherit; }
    .pulse .v1 { position: absolute; left: calc(var(--sx) - 110px); top: -60px; width: 220px; height: 120px; background: radial-gradient(closest-side, color-mix(in srgb, var(--a) 26%, transparent), transparent); animation: thump 1.5s ease-out infinite; } @keyframes thump { 0% { opacity: .35; } 12% { opacity: 1; } to { opacity: .35; } }
    .pulse .bt path { stroke-dasharray: 180; } :host([in]) .pulse .bt path { animation: trace .6s .05s linear both; } @keyframes trace { from { stroke-dashoffset: 180; } to { stroke-dashoffset: 0; } }

    /* instrument: a drawer of the same panel. The needle at its side points at the row */
    .instrument .pn { --R: 9px; padding: 14px 8px 8px 30px; } .instrument .bg { background: linear-gradient(180deg, #37383e, #26272b 30%, #1f2024); border: 1px solid #0b0b0c; box-shadow: inset 0 1px 0 #ffffff2b, inset 0 0 0 1px #ffffff0d, 0 28px 50px -16px #000000d9; } .instrument.lt .bg { background: linear-gradient(180deg, #fdfcf9, #e9e7e1); border-color: #b9b7af; box-shadow: inset 0 1px 0 #fff, 0 20px 40px -16px #00000059; }
    .instrument .r { font-family: 'Curio Scale', 'Barlow Semi Condensed', 'Roboto Condensed', 'Arial Narrow', Inter, sans-serif; font-weight: 400; font-size: 17px; letter-spacing: .03em; border-radius: 4px; } .instrument .v { font-size: 14.5px; }
    .instrument .pn:not(.lines) .r + .r { box-shadow: 0 -1.5px 0 -.5px #0a0a0b80, 0 -2.5px 0 -1.5px #ffffff14; } .instrument.lt .pn:not(.lines) .r + .r { box-shadow: 0 -1px 0 #0000001a; } .instrument .pn:is(.two, .tiles) .r.r.r + .r { box-shadow: none; }
    .instrument .mk { border-radius: 4px; background: linear-gradient(90deg, color-mix(in srgb, var(--a) 20%, transparent), #ffffff08 60%); }
    .instrument .stem { width: 2.5px; border-radius: 2px; box-shadow: 0 0 8px color-mix(in srgb, var(--a) 60%, transparent); } .instrument .top .ec { left: 0; right: 0; top: 0; } .instrument .top .e { --w: 1.5px; border-radius: var(--R) var(--R) 0 0; }
    .instrument .tk { position: absolute; left: 10px; right: 10px; top: 3px; height: 7px; overflow: hidden; background: repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), color-mix(in srgb, var(--t) 34%, transparent) 0 calc(var(--pxo) + var(--px1)), transparent 0 var(--px10)) 0 0 / var(--pxall) 4px no-repeat, repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), color-mix(in srgb, var(--t) 55%, transparent) 0 calc(var(--pxo) + var(--px1)), transparent 0 calc(var(--px10) * 5)) 0 0 / var(--pxall) 100% no-repeat; }
    .gauge { position: absolute; left: 9px; top: 18px; bottom: 12px; width: 13px; border-right: 1px solid color-mix(in srgb, var(--t) 30%, transparent); background: repeating-linear-gradient(180deg var(--pxin), transparent 0 var(--pxo), color-mix(in srgb, var(--t) 34%, transparent) 0 calc(var(--pxo) + var(--px1)), transparent 0 var(--px7)) 100% 0 / 5px var(--pxall) no-repeat, repeating-linear-gradient(180deg var(--pxin), transparent 0 var(--pxo), color-mix(in srgb, var(--t) 60%, transparent) 0 calc(var(--pxo) + var(--px1)), transparent 0 calc(var(--px7) * 5)) 100% 0 / 10px var(--pxall) no-repeat; }
    .gauge i { position: absolute; left: -1px; right: -6px; height: 2.5px; margin-top: -5px; border-radius: 2px; top: 0; transform: translateY(var(--my, 21px)); background: var(--a); box-shadow: 0 0 9px var(--a); transition: transform .5s cubic-bezier(.3, 1.6, .5, 1); } .up .gauge { top: 14px; } .instrument .pn.up { padding: 8px 8px 14px 30px; }
    :host([in]) .gauge i { animation: seek .9s cubic-bezier(.4, 0, .2, 1) both; } @keyframes seek { from { transform: translateY(0); } 50% { transform: translateY(var(--ph)); } to { transform: translateY(var(--my, 21px)); } }
    :host([in]) .instrument .r.on :is(ha-icon, ha-state-icon) { animation: lamp .5s steps(3) both; animation-delay: calc(240ms + var(--i) * 70ms); } @keyframes lamp { from { color: var(--m); filter: none; } 60% { filter: brightness(1.9); } }
    .instrument .r.on :is(ha-icon, ha-state-icon) { filter: drop-shadow(0 0 5px color-mix(in srgb, var(--bt, var(--a)) 60%, transparent)); } .instrument.lt .r.on :is(ha-icon, ha-state-icon) { color: color-mix(in srgb, var(--bt, var(--a)) 62%, #000); filter: none; }

    /* thermal: the heat runs down through a dark plate, and flames stand where the line meets it */
    .thermal .pn { --R: 5px; --gap: 19px; } .thermal .bg { background: linear-gradient(180deg, #571733, #2b1027 34%, #170b1a) padding-box, linear-gradient(180deg, #ff9a1f, #c0267a80 40%, #7a1a9a4d) border-box; border: 1px solid transparent; } .thermal.lt .bg { background: linear-gradient(180deg, #fff1e2, #fffaf6 40%, #fff) padding-box, linear-gradient(180deg, #ff9a1f, #e2432a80) border-box; }
    .thermal { --t: #fbeee4; --m: #c4a99a; } .thermal .r { font-size: 14px; font-weight: 400; letter-spacing: .01em; } .thermal .v { font-size: 12.5px; }
    .thermal .stem { width: 2px; background: linear-gradient(var(--c2), var(--c1), #fff3b0); box-shadow: 0 0 10px var(--c2); } .thermal .top .e { background: linear-gradient(90deg, #7a1a9a, var(--c2) calc(var(--sx) - 90px), #ffe39a var(--sx), var(--c2) calc(var(--sx) + 90px), #7a1a9a); }
    .thermal .fire { position: absolute; left: max(0px, var(--sx) - 90px); right: max(0px, 100% - var(--sx) - 90px); bottom: 0; height: 18px; overflow: hidden; -webkit-mask: radial-gradient(50% 130% at 50% 100%, #000 20%, transparent); mask: radial-gradient(50% 130% at 50% 100%, #000 20%, transparent); transform-origin: 50% 100%; animation: flick 1.6s ease-in-out infinite alternate; }
    .thermal .fire::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 820px; background: linear-gradient(0deg, #ffe896, var(--c1) 16%, #ff6a1f 40%, var(--c2) 72%); -webkit-mask: var(--texf) 0 100% / 640px 100% repeat-x; mask: var(--texf) 0 100% / 640px 100% repeat-x; animation: fall 20s linear infinite; } @keyframes flick { from { transform: scaleY(.65); } to { transform: scaleY(1.1); } }
    .thermal .v1 { position: absolute; inset: 0; background: radial-gradient(70% 110px at var(--sx) 0, color-mix(in srgb, var(--c1) 34%, transparent), transparent); }
    /* corners of its own choice: the rows follow them, and Instrument's scale stays on the straight part of the side */
    .pn.pn.rad :is(.r, .mk) { border-radius: max(0px, var(--R) - 8px); } .rad .gauge { top: max(18px, var(--R) * .7); bottom: max(12px, var(--R) * .7); }
    .thermal .pn:not(.lines) .r + .r::before { content: ''; position: absolute; left: 10px; right: 10px; top: -1.5px; height: 1px; background: linear-gradient(90deg, #ff9a1f33, #ff9a1f0a); }
    .pn:is(.two, .tiles) .r.r.r + .r::before { display: none; }
    .thermal .sweep::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 90px; opacity: 0; background: linear-gradient(0deg, #fff3b0b0, #ff9a1f80 8%, #e2432a40 40%, transparent); } :host([in]) .thermal .sweep::before { animation: front .85s cubic-bezier(.3, .4, .4, 1) both; } @keyframes front { from { transform: translateY(-90px); opacity: 1; } 80% { opacity: .8; } to { transform: translateY(520px); opacity: 0; } }
    @keyframes cool { from { color: #ffd08a; } } :host([in]) .thermal .r { animation: rise .42s ease-out both, cool 1.1s ease-out both; animation-delay: calc(90ms + var(--i) * 34ms), calc(150ms + var(--i) * 34ms); }
    /* over the button everything comes from below: the light, and the buttons nearest first. Nothing may animate the transform of .fxs itself, since that is what turns it over */
    .up .sweep { transform: scaleY(-1); } :host([in]) .up :is(.r, .h) { --i0: calc(var(--last) - var(--i)); animation-name: riseup; animation-delay: calc(90ms + var(--i0) * 28ms); } :host([in]) .thermal .up .r { animation-name: riseup, cool; animation-delay: calc(90ms + var(--i0) * 34ms), calc(150ms + var(--i0) * 34ms); }
    :host([out]) .pn.up { animation-name: awayup; } :host([in]) .up .gauge i { animation-name: seekup; } @keyframes seekup { from { transform: translateY(var(--ph)); } 50% { transform: translateY(0); } to { transform: translateY(var(--my, 21px)); } } @keyframes riseup { from { opacity: 0; transform: translateY(10px); } } @keyframes awayup { to { opacity: 0; transform: translateY(6px); } }
    /* fields: every button has its own, with what it tells under the name. The lines are always full */
    .fields .ls { gap: 7px; } .bd { display: flex; gap: 7px; align-items: flex-end; min-width: 0; } .fields .gr { gap: 7px; } .rw { display: grid; grid-template-columns: repeat(var(--k), minmax(0, 1fr)); gap: 7px; min-width: 0; }
    .fields .h { padding: 6px 4px 0 6px; } .fields .h.bare { padding: 3px 6px; } .fields .mk + .bd .h { padding-top: 2px; }
    .r > .gl { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; } .fields .r > :not(.gl) { position: relative; z-index: 2; } .fields .mk { z-index: 1; }
    .r.fd { --k: var(--bt, var(--a)); --p: calc(.5 + .5 * var(--lv)); grid-template-columns: 22px minmax(0, 1fr); height: 50px; gap: 1px 11px; align-content: center; padding: 0 10px 0 12px; } .sub .r.fd { height: 60px; }
    /* placed by hand: left to itself the icon gives way to the line and ends on the right, and the name gets the icon's narrow column */
    .r.fd > :is(ha-icon, ha-state-icon) { grid-column: 1; grid-row: 1; } .r.fd > .n { grid-column: 2; grid-row: 1; } .r.fd > .v { grid-row: 2; }
    .r.fd .v { grid-column: 2; justify-content: flex-start; gap: 9px; font-size: 13px; line-height: 1.3; min-width: 0; overflow: hidden; } .r.fd .v:empty { display: none; } .r.fd:has(> .v:not(:empty)) > :is(ha-icon, ha-state-icon) { grid-row: 1 / 3; }
    .r.fd.r.has { height: 78px; grid-template-rows: auto auto 18px; } .r.fd.has .g { grid-row: 3; grid-column: 1 / 3; height: 18px; } .r.fd.has:not(:has(> .v:not(:empty))) { grid-template-rows: auto 18px; } .r.fd.has:not(:has(> .v:not(:empty))) .g { grid-row: 2; }
    .fields .v .k-temperature, .fields .r.on .v .k-state { color: color-mix(in srgb, var(--t) 78%, var(--m)); }

    /* the fields: quiet when nothing is on, each theme lights its own way */
    .glass .r.fd { background: linear-gradient(160deg, #ffffff14, #ffffff08 60%); box-shadow: inset 0 1px 0 #ffffff33, inset 0 0 0 1px #ffffff12; } .glass.lt .r.fd { background: linear-gradient(160deg, #fff, #ffffff80); box-shadow: inset 0 0 0 1px #0000000f, 0 2px 6px -4px #0004; }
    .glass .r.on.fd .gl { opacity: var(--p); background: radial-gradient(36px 44px at 22px 50%, color-mix(in srgb, var(--k) 52%, transparent), transparent), linear-gradient(100deg, color-mix(in srgb, var(--k) 9%, transparent), #ffffff05 75%); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--k) 72%, #fff3), inset 0 1px 0 #ffffffa6, 0 0 14px -4px var(--k); } .glass.lt .r.on.fd .gl { opacity: calc(var(--p) * .8); }
    .aurora .r.fd { background: #10232bd9; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c2) 15%, transparent); } .aurora.lt .r.fd { background: #ffffffe0; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c2) 26%, transparent); }
    .aurora .r.on.fd .gl { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--k) 52%, transparent), inset 0 14px 22px -14px var(--k); opacity: calc(.4 + .6 * var(--p)); } .aurora .r.on.fd .gl::before { content: ''; position: absolute; left: calc(var(--i) * -47px); top: 0; width: 1900px; height: 130%; background: linear-gradient(90deg, var(--bt, var(--c1)), var(--bt, var(--c2)) 33%, var(--bt, var(--c3)) 66%, var(--bt, var(--c1))) 0 0 / 640px 100%; -webkit-mask: var(--texd) 0 0 / 640px 100% repeat-x; mask: var(--texd) 0 0 / 640px 100% repeat-x; opacity: .62; animation: fall 40s linear infinite; } .aurora.lt .r.on.fd .gl::before { opacity: .34; }
    .pulse .r.fd { border-radius: 13px; background: color-mix(in srgb, var(--t) 6%, transparent); } .pulse .r.on.fd .gl { background: color-mix(in srgb, var(--k) calc(30% * var(--p)), transparent); } .pulse .r.on.fd:not(.has) .gl .eg { display: block; opacity: calc(.25 + .6 * var(--lv)); } .pulse .gl b { background: var(--k); } .pulse .r.on.fd:not(.has) .gl::after { content: ''; position: absolute; left: calc(50% - 16.2px); width: 32.4px; bottom: -4px; height: 13.5px; background: var(--k); -webkit-mask: var(--texb); mask: var(--texb); opacity: calc(.25 + .6 * var(--lv)); }
    .instrument .fields .r.fd { background: linear-gradient(#484a51, #33343a 45%, #2a2b30); box-shadow: inset 0 1px 0 #ffffff38, inset 0 -1px 0 #0006, 0 1px 2px #000a, 0 0 0 1px #0b0b0cb0; } .instrument.lt .fields .r.fd { background: linear-gradient(#fff, #f1efe9 50%, #e2dfd7); box-shadow: inset 0 1px 0 #fff, 0 1px 3px #0003, 0 0 0 1px #b9b7afb0; }
    .instrument .r.fd .gl::before { content: ''; position: absolute; right: 8px; top: 7px; width: 15px; height: 3px; border-radius: 2px; background: #0c0c0e; box-shadow: 0 1px 0 #ffffff24; } .instrument.lt .r.fd .gl::before { background: #c5c2b9; } .instrument .r.on.fd .gl::before { background: var(--k); box-shadow: 0 0 9px 1px var(--k); }
    .instrument .r.on.fd .gl { background: radial-gradient(90% 130% at 100% 0, color-mix(in srgb, var(--k) calc(34% * var(--p)), transparent), transparent 75%), linear-gradient(0deg, color-mix(in srgb, var(--k) 16%, transparent), transparent 60%); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--k) 34%, transparent); }
    .fields.pn.pn .r.r + .r::before { display: none; } .sm .r.fd.r { padding: 0 3px 0 9px; column-gap: 8px; font-size: 13.5px; } .sm :is(.rw, .bd) { gap: 6px; } .instrument .sm .r.fd.r { font-size: 16px; }
    .thermal .r.fd { background: linear-gradient(#ffffff0f, #00000038); box-shadow: inset 0 0 0 1px #ff9a1f24; } .thermal .r.on.fd .gl { background: linear-gradient(0deg, color-mix(in srgb, var(--bt, var(--c2)) calc(41% * var(--p)), transparent), color-mix(in srgb, var(--bt, var(--c2)) 14%, transparent) 90%); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--bt, var(--c1)) 40%, transparent), inset 0 -2px 0 var(--bt, var(--c1)); }
    .thermal .r.on.fd:not(.has) .gl::before { content: ''; position: absolute; left: calc(var(--i) * -53px); bottom: 0; width: 1900px; height: calc(6px + 9px * var(--lv)); background: linear-gradient(0deg, #ffe896, var(--bt, var(--c1)) 24%, #ff6a1f 55%, var(--c2)); -webkit-mask: var(--texf) 0 100% / 640px 100% repeat-x; mask: var(--texf) 0 100% / 640px 100% repeat-x; animation: fall 26s linear infinite; }
    .thermal .r.on .v { color: #ffe3cf; }

    /* the readings are read on top of light, so they are nearer the names' colour than elsewhere */
    .lay .v { color: color-mix(in srgb, var(--t) 80%, var(--m)); } .lay.lt .v { color: color-mix(in srgb, var(--t) 55%, var(--m)); }
    .glass:not(.lt) :is(.n, .v), .pulse:not(.lt) :is(.n, .v), .instrument:not(.lt) :is(.n, .v) { text-shadow: 0 0 6px #0009, 0 1px 2px #0008; }
    .glass:not(.lt) .bg { background: linear-gradient(155deg, #ffffff24, #ffffff08 32%, #ffffff05 60%, #ffffff14), #17171cc4; }

    /* wider than the menu, so its ends stay outside while it sways */
    :is(.glass, .thermal) .fxs .v1 { inset: 0 -6%; }
    /* Firefox does not blur what lies behind something in the top layer, so its pane is nearly solid */
    @supports (-moz-appearance: none) { .glass:not(.lt) .bg { background: linear-gradient(155deg, #ffffff24, #ffffff08 32%, #ffffff05 60%, #ffffff14), #19191ff7; } .glass.lt .bg { background: linear-gradient(155deg, #fff, #f7f5f3 45%, #fff); } }

    /* the light: how strong (--fx), only when the menu opens or all the time. What lights up at the button pointed at follows the strength too */
    .fxs { opacity: var(--fx); } .sweep { opacity: min(1, calc(var(--fx) * 1.5)); } .thermal .fire { opacity: min(1, calc(var(--fx) * 1.5)); }
    .aurora .fxs > * { opacity: .45; max-height: 250px; } .aurora .fxs .v2 { opacity: .4; } .aurora.lt .fxs > * { opacity: .5; } .aurora.lt .fxs .v2 { opacity: .34; }
    .glass .v1 { background: radial-gradient(48% 120px at var(--sx) 0, color-mix(in srgb, var(--c1) 25%, transparent), transparent), radial-gradient(64% 150px at 100% 100%, color-mix(in srgb, var(--c2) 38%, transparent), transparent); animation: sway 9s ease-in-out infinite alternate; } @keyframes sway { from { transform: translateX(-4%); opacity: .75; } to { transform: translateX(4%); opacity: 1; } }
    .pulse .v1 { left: calc(var(--sx) - 190px); top: -110px; width: 380px; height: 220px; background: radial-gradient(closest-side, color-mix(in srgb, var(--a) 38%, transparent), transparent); }
    .instrument .v1 { position: absolute; inset: 0; background: radial-gradient(60% 140px at var(--sx) 0, color-mix(in srgb, var(--a) 26%, transparent), transparent); }
    .thermal .v1 { background: radial-gradient(75% 150px at var(--sx) 0, color-mix(in srgb, var(--c1) 40%, transparent), transparent); animation: sway 5s ease-in-out infinite alternate; }
    :host(:not([show])) .once :is(.fxs, .fire) { opacity: 0; transition: opacity 1.5s; } :host(:not([show])) .once :is(.fxs, .fxs *, .fire, .fire::before, .gl::before) { animation-play-state: paused; } .dark :is(.fxs *, .gl::before) { animation: none; }
    .aurora :is(.n, .v), .thermal :is(.n, .v) { text-shadow: 0 0 5px var(--hal), 0 0 2px var(--hal); } .aurora { --hal: #0a1519; } .aurora.lt { --hal: #fff; } .thermal { --hal: #2b1027; }
    .near .mk::after { content: ''; position: absolute; opacity: min(1, calc(.2 + var(--fx))); }
    .glass .mk b { background: linear-gradient(90deg, #ff5a4e, #ffb53d 20%, #7dff8a 38%, #46d4ff 56%, #6b7bff 76%, #c76bff); }
    /* a low curtain that stands on the edge, in the line's own colours */
    .aurora .mk b { background: linear-gradient(90deg, var(--c1), var(--c2) 50%, var(--c3)); } .aurora.near .mk { overflow: hidden; } .aurora.near .mk::after { left: 0; bottom: 0; width: 1900px; height: 20px; transform-origin: 0 100%; background: linear-gradient(90deg, var(--c1), var(--c2) 33%, var(--c3) 66%, var(--c1)) 0 0 / 320px 100%; -webkit-mask: var(--texr) 0 0 / 320px 100% repeat-x; mask: var(--texr) 0 0 / 320px 100% repeat-x; animation: near 14s linear infinite, dance 2.4s ease-in-out infinite alternate; } @keyframes dance { from { scale: 1 .6; } to { scale: 1 1.1; } } @keyframes near { to { transform: translateX(-320px); } }
    .pulse.near .mk::after { left: calc(50% - 16.2px); width: 32.4px; bottom: -4px; height: 13.5px; background: var(--a); -webkit-mask: var(--texb); mask: var(--texb); animation: draw1 .16s .2s linear both; } .pulse.near .mk .eg { animation: draw1 .7s ease-out both; } .pulse.near .mk.b::after, .pulse.near .mk.b .eg { animation-name: draw2; } @keyframes draw1 { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } } @keyframes draw2 { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
    .instrument.near .mk::after { left: max(8px, var(--rr)); right: max(8px, var(--rr)); bottom: 3px; height: 4px; background: repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), var(--a) 0 calc(var(--pxo) + var(--px1)), transparent 0 var(--px5)) 0 0 / var(--pxall) 100% no-repeat; }
    .tn { position: absolute; left: -1px; top: 1px; width: 2.5px; height: 11px; border-radius: 2px; background: var(--a); box-shadow: 0 0 9px var(--a); transform: translateX(var(--hx, 0px)); opacity: 0; transition: transform .5s cubic-bezier(.3, 1.6, .5, 1), opacity .3s; } .near .hot .tn { opacity: 1; }
    .thermal.near .mk { overflow: hidden; } .thermal.near .mk::after { left: 0; bottom: 0; width: 1900px; height: 13px; background: linear-gradient(0deg, #ffe896, var(--c1) 24%, #ff6a1f 55%, var(--c2)); -webkit-mask: var(--texf) 0 100% / 640px 100% repeat-x; mask: var(--texf) 0 100% / 640px 100% repeat-x; animation: fall 14s linear infinite; }

    /* pointed at: the whole button gets lighter, evenly and only itself. In fields the mark doesn't travel over the ones between */
    .lay:not(.instrument) .mk { background: color-mix(in srgb, var(--h, var(--a)) var(--hp, 13%), transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--h, var(--a)) var(--ho, 34%), transparent); }
    .glass { --h: #fff; --hp: 11%; } .glass.lt { --h: var(--c1); --hp: 9%; } .aurora { --hp: 15%; } .pulse { --hp: 16%; --ho: 0%; } .thermal { --h: var(--c2); --hp: 30%; }
    /* the line along the bottom bends with the corners and dies out up the sides. Two elements, as for the menu's own line. --rr is the button's corner, never more than half its height */
    .pn { --rc: calc(var(--R) - 8px); } .instrument .pn { --rc: 4px; } .pulse .fields { --rc: 13px; } .pn.pn.rad { --rc: max(0px, var(--R) - 8px); } .pulse .fields .mk { border-radius: var(--rc); }
    .mk { --rr: min(var(--rc), var(--hh, 44px) / 2); } .r.fd .gl { --rr: min(var(--rc), 25px); } .sub .r.fd .gl { --rr: min(var(--rc), 30px); }
    .eg { --in: 0px; --w: 2px; --q: max(0px, var(--rr) - var(--in)); display: none; position: absolute; left: var(--in); right: var(--in); bottom: var(--in); height: calc(var(--q) + var(--w)); -webkit-mask: linear-gradient(0deg, #000 calc(var(--w) + var(--q) * .2), transparent), var(--hole, linear-gradient(#000 0 0)); -webkit-mask-composite: source-in; mask: linear-gradient(0deg, #000 calc(var(--w) + var(--q) * .2), transparent), var(--hole, linear-gradient(#000 0 0)); mask-composite: intersect; }
    .eg b { position: absolute; inset: 0; padding: 0 var(--w) var(--w); border-radius: 0 0 var(--q) var(--q); background: var(--a); -webkit-mask: linear-gradient(#000 0 0), linear-gradient(#000 0 0) content-box; -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0), linear-gradient(#000 0 0) content-box; mask-composite: exclude; }
    .near:is(.glass, .aurora, .pulse) .mk .eg { display: block; opacity: min(1, calc(.2 + var(--fx))); }
    .pulse .eg { --in: 2px; --w: 1.6px; --hole: linear-gradient(90deg, #000 calc(50% - 15.7px), transparent 0 calc(50% + 15.7px), #000 0); }
    .fields .mk { transition: opacity .2s; animation: lift1 .22s ease-out; } .fields .mk.b { animation-name: lift2; } @keyframes lift1 { from { opacity: 0; } } @keyframes lift2 { from { opacity: 0; } }
    .r :is(ha-icon, ha-state-icon) { transition: filter .2s; } .near .r[hit] :is(ha-icon, ha-state-icon) { filter: drop-shadow(0 0 5px color-mix(in srgb, var(--bt, var(--a)) 75%, transparent)); }
    /* Nordlys: the fields are panes, and one curtain hangs behind them all */
    .aurora .r.fd { background: #10232b5c; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c2) 26%, transparent), inset 0 1px 0 #ffffff14; } .aurora.lt .r.fd { background: #ffffff7a; }
    .aurora .fields .fxs > * { max-height: 420px; }

    .calm.once .fxs, .calm.once .fire { opacity: 0; }
    .calm *, .calm *::before, .calm *::after { animation: none !important; transition: none !important; }
  `;
}
if (!customElements.get('curio-menu')) customElements.define('curio-menu', CurioMenu);
