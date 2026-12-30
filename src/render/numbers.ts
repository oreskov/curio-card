/* The numbers on an open slider: what its lines stand for. Few and round, chosen after the room there is, and shared by the meter
   (render/meter.ts), which draws a tall line at each, and by the row of numbers under it. */
import { LitElement, css, html } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { ThemeId } from '../types';
import { onPixels } from '../pixels';

/** what a slider runs between, in what is shown: percent, kelvin, or a number's own limits */
export interface Span {
  min: number; max: number; lang?: string;
  /** what the value can be set to goes by this, so a number between two steps is never shown */
  step?: number;
  /** percent in this many speeds, as a fan has them */
  speeds?: number;
}
export const PERCENT: Span = { min: 0, max: 100 };
/** a fan with few speeds shows those, one with many shows quarters */
export const speedSpan = (step: unknown): Span => { const n = Math.round(100 / Number(step)); return n > 1 && n <= 10 ? { ...PERCENT, speeds: n } : PERCENT; };

/** how wide a digit is at most, and the air between two numbers: calm, and as little as it can be before fewer than three are left */
const DIGIT = 7, AIR = 26, TIGHT = 10;
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const write = (n: number, s: Span) => (s.max >= 1000 ? String(n) : n.toLocaleString(s.lang, { maximumFractionDigits: 2 }));

/** percent goes in quarters, everything else in 1, 2 or 5 of something */
function steps(s: Span): number[] {
  if (s.min === 0 && s.max === 100) return [25, 50, 100];
  const ten = 10 ** Math.floor(Math.log10((s.max - s.min) / 10)); const nice = [1, 2, 5, 10, 20, 50, 100];
  const own = s.step ?? 0; const hits = nice.map((k) => k * ten).filter((k) => !own || near(k / own, Math.round(k / own)));
  return hits.length ? hits : nice.map((k) => k * own);
}

export interface Mark { at: number; n: number; text: string }
/** the outermost numbers keep inside the slider's ends, as on a ruler */
const inside = (m: Mark, x: number, width: number) => { const half = (m.text.length * DIGIT) / 2 - 3; return Math.max(half, Math.min(width - half, x)); };
/** the numbers there is room for on a slider this wide */
export function marks(s: Span, width: number): Mark[] {
  const all = (step: number) => { const l: Mark[] = []; for (let i = Math.ceil(s.min / step - 1e-6); i * step <= s.max + 1e-6; i++) { const n = Number((i * step).toFixed(6)); l.push({ at: (n - s.min) / (s.max - s.min), n, text: write(n, s) }); } return l; };
  const x = (m: Mark) => inside(m, m.at * width, width);
  const fits = (l: Mark[], air: number) => l.every((m, i) => !i || x(m) - x(l[i - 1]) >= ((m.text.length + l[i - 1].text.length) / 2) * DIGIT + air);
  // Home Assistant rounds a speed's percent down: 33 and 66 for a fan with three
  const speed = (every: number) => Array.from({ length: s.speeds! / every + 1 }, (_, i) => { const n = Math.floor((i * every * 100) / s.speeds! + 1e-6); return { at: n / 100, n, text: String(n) }; });
  const list = s.speeds ? Array.from({ length: s.speeds }, (_, i) => i + 1).filter((k) => s.speeds! % k === 0).map(speed) : steps(s).map(all);
  const pick = (air: number) => list.find((l) => l.length > 1 && l.length <= 11 && fits(l, air));
  const calm = pick(AIR); if (calm && calm.length > 2) return calm;
  // hardly any room: the first and the last of the widest there are
  const ends = () => list.filter((l) => l.length > 1).map((l) => [l[0], l[l.length - 1]]).reverse().find((l) => fits(l, TIGHT));
  return (width > 0 && (pick(TIGHT) ?? ends())) || [];
}

/** the row of numbers in px (--nh in themes/base.ts), and how far from a number's middle a press still means that number */
const ROW = 14, REACH = 20;
/** the number under a press, if it was on one */
export function pressed(s: Span, ev: PointerEvent, r: DOMRect): Mark | undefined {
  if (ev.clientY < r.bottom - ROW - 2) return undefined;
  const off = (m: Mark) => Math.abs(r.left + m.at * r.width - ev.clientX);
  return marks(s, r.width).filter((m) => off(m) <= REACH).sort((a, b) => off(a) - off(b))[0];
}

/** every fine line of a slider that has numbers: the line nearest a number is tall, and one halfway to the next is a little tall */
export function ruler(s: Span, width: number, step: number): { big: Set<number>; mid: Set<number> } {
  const l = marks(s, width); const at = (p: number) => Math.round((p * width) / step);
  const big = new Set(l.map((m) => at(m.at))); const mid = new Set<number>();
  if (l.length > 1) {
    const gap = l[1].at - l[0].at; const parts = gap * width >= 5 * 24 ? 5 : 2;
    for (let p = l[0].at - gap; p <= 1; p += gap) for (let i = 1; i < parts; i++) { const x = p + (gap * i) / parts; if (x >= 0 && x <= 1) mid.add(at(x)); }
  }
  return { big, mid };
}
/** the looks made of even fine lines: there a number stands at the nearest line, at most half a gap away. The others have it exactly */
const LINED: (ThemeId | 'bar')[] = ['glass', 'instrument', 'thermal'];
export const markAt = (m: Mark, width: number, look: ThemeId | 'bar') => { const step = onPixels(5); return LINED.includes(look) ? Math.round((m.at * width) / step) * step : onPixels(m.at * width) * (m.at > 0 ? 1 : 0); };

export class CurioNumbers extends LitElement {
  static properties = { span: { attribute: false }, v: { type: Number }, look: {}, whole: { type: Boolean }, _w: { state: true } };
  declare span: Span; declare v: number; declare look: ThemeId | 'bar';
  /** the whole length is lit, so no number is behind the value */
  declare whole: boolean; declare _w: number;
  private _size?: ResizeObserver;
  connectedCallback() { super.connectedCallback(); this._size = new ResizeObserver(() => { this._w = this.clientWidth; }); this._size.observe(this); }
  disconnectedCallback() { super.disconnectedCallback(); this._size?.disconnect(); }
  render() {
    const w = this._w || this.clientWidth; if (!w) return html``;
    const now = this.v * (this.span.max - this.span.min) + this.span.min;
    return html`<div class=${this.look}>${marks(this.span, w).map((m) => html`<span class="${Math.abs(m.at - this.v) * w < 1.5 || near(m.n, now) ? 'is' : !this.whole && m.at <= this.v ? 'lit' : ''}" style=${styleMap({ left: `${inside(m, markAt(m, w, this.look), w)}px` })}>${m.text}</span>`)}</div>`;
  }
  static styles = css`
    :host { display: block; position: absolute; inset: auto 0 0; height: var(--nh); pointer-events: none; }
    span { position: absolute; bottom: 0; transform: translateX(-50%); font: 500 11px/1 var(--cc-font, inherit); font-variant-numeric: tabular-nums; white-space: nowrap;
      color: color-mix(in srgb, var(--cc-text, currentColor) 50%, transparent); transition: color 0.2s; }
    .lit { color: color-mix(in srgb, var(--cc-text, currentColor) 72%, transparent); } .is.is { color: var(--cc-text); font-weight: 700; }
    .instrument span { font: 500 13px/0.85 'Curio Scale', 'Barlow Semi Condensed', 'DIN Condensed', 'Roboto Condensed', 'Arial Narrow', sans-serif; letter-spacing: 0.02em; }
    .thermal span { font: 400 11px/1 'Share Tech Mono', 'JetBrains Mono', ui-monospace, monospace; }
    .aurora span, .pulse span { font-weight: 400; }
  `;
}
if (!customElements.get('curio-numbers')) customElements.define('curio-numbers', CurioNumbers);
