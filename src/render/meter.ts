/* The bar of a slider, drawn as the meter its theme has in the separators: slanted lines cut in glass, a curtain of rays, a heartbeat,
   a scale with a needle, a thermometer. A canvas, because the marks must land on whole pixels of the screen and follow a finger at once.
   The colours are worked out by CSS (the <i> elements) and read from there. */
import { LitElement, css, html } from 'lit';
import type { CardConfig, ThemeId } from '../types';
import { keepPixels, onPixels } from '../pixels';
import { markAt, marks as numbers, ruler, type Span } from './numbers';

const METERS: ThemeId[] = ['glass', 'aurora', 'pulse', 'instrument', 'thermal'];
/** the look of the card's sliders: a theme's meter (borrowed in slider_style, else the card's own), or a plain filled bar */
export function barStyle(cfg: CardConfig): ThemeId | 'bar' {
  if (cfg.slider_style === 'bar') return 'bar';
  return [cfg.slider_style, cfg.theme].find((x): x is ThemeId => METERS.includes(x as ThemeId)) ?? 'glass';
}

export interface Level {
  /** 0 to 1 */
  v: number;
  theme: ThemeId;
  /** a light's kelvin or colour: the whole length shows what can be chosen, and the mark stands at the choice */
  scale?: 'ct' | 'hue';
  /** what it runs between, when there are numbers under it: the tall lines then stand at the numbers */
  span?: Span;
  /** the element's own colour all the way, not the theme's colours */
  own?: boolean;
  /** quiet movement while music plays */
  live?: boolean;
  /** outside a card, where the card's classes can't tell */
  light?: boolean;
}

/** the colours of a scale, and where they stand */
const SCALES: Record<'ct' | 'hue', [number, string][]> = {
  ct: [[0, '#ff9f43'], [0.45, '#ffd9a8'], [0.7, '#f3f6ff'], [1, '#b9d6ff']],
  hue: ['#ff4d4d', '#ffb84d', '#f5ff4d', '#4dff88', '#4dd2ff', '#6b4dff', '#ff4dd8', '#ff4d4d'].map((c, i) => [i / 7, c]),
};
const SCALES_LIGHT: typeof SCALES = {
  ct: [[0, '#e8780f'], [0.45, '#e0a455'], [0.7, '#a9b4c8'], [1, '#5f95dc']],
  hue: ['#e02f2f', '#e08a10', '#b5b800', '#12b04c', '#1498cf', '#5636e8', '#d026ac', '#e02f2f'].map((c, i) => [i / 7, c]),
};
/** room on each side for what stands at 0 and 100 %: half a heartbeat, a leaning line */
const PAD = 14;
const COLORS = ['tx', 'e', 'hot', 'm0', 'm1', 'm2', 'm3', 'm4', 'm5'] as const;
type Color = (typeof COLORS)[number];
/** the heartbeat: across from the value in px, and up as a part of its height */
const BEAT: [number, number][] = [[-14, 0], [-10, -0.22], [-6, 0], [-3, 0.2], [1, -1], [6, 0.75], [10, 0], [14, -0.28], [18, 0]];
/** a number from 0 to 1 that is always the same for the same ray */
const chance = (i: number) => { const n = Math.sin((i + 1) * 127.1) * 43758.5; return n - Math.floor(n); };

export class CurioMeter extends LitElement {
  static properties = { level: { attribute: false } };
  declare level: Level;
  private _raf = 0; private _time = 0; private _last = 0; private _seen = false;
  private _col = {} as Record<Color, string>;
  private _size?: ResizeObserver; private _view?: IntersectionObserver; private _pxOff?: () => void;

  connectedCallback() {
    super.connectedCallback();
    this._size = new ResizeObserver(() => this._draw()); this._size.observe(this);
    this._view = new IntersectionObserver((e) => { this._seen = e[e.length - 1].isIntersecting; this._run(); }); this._view.observe(this);
    this._pxOff = keepPixels(this, () => this._draw());
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this._pxOff?.(); this._size?.disconnect(); this._view?.disconnect(); cancelAnimationFrame(this._raf); this._raf = 0;
  }

  render() {
    const l = this.level; const card = this.closest('ha-card'); const it = this.closest('.it');
    const cls = [l.theme, l.own ? 'own' : '', l.scale ? 'scale' : '', (card ? card.classList.contains('lt') : l.light) ? 'lt' : '', it && !it.classList.contains('on') && !this.closest('.pos') && !l.scale ? 'idle' : ''];
    return html`<div class=${cls.join(' ')}>${COLORS.map((c) => html`<i style="color:var(--${c})"></i>`)}</div><canvas aria-hidden="true"></canvas>`;
  }
  updated() {
    this.renderRoot.querySelectorAll('i').forEach((e, i) => { this._col[COLORS[i]] = getComputedStyle(e).color; });
    this._draw(); this._run();
  }

  /** moves only while it can be seen, and never for those who asked for less motion */
  private _run() {
    const go = !!this.level?.live && this._seen && this.clientHeight >= 30 && (this.level.theme === 'aurora' || this.level.theme === 'pulse') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!go) { cancelAnimationFrame(this._raf); this._raf = 0; return; }
    if (this._raf) return;
    this._last = performance.now();
    const step = (now: number) => {
      this._time += Math.min(0.1, (now - this._last) / 1000); this._last = now; this._draw();
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  private _draw() {
    const W = this.clientWidth, H = this.clientHeight, dpr = devicePixelRatio || 1;
    const el = this.renderRoot.querySelector('canvas'); const g = el?.getContext('2d');
    if (!g || !el || !W || !H || !this._col.e) return;
    const pw = Math.round((W + 2 * PAD) * dpr), ph = Math.round(H * dpr);
    if (el.width !== pw || el.height !== ph) { el.width = pw; el.height = ph; el.style.width = `${pw / dpr}px`; el.style.height = `${ph / dpr}px`; }
    const px = (x: number) => Math.round(x * dpr) / dpr;
    const c = this._col, { v, theme, span } = this.level, left = Math.round(PAD * dpr);
    // the size it is drawn for is the big slider's
    const k = Math.min(1.15, H / 46), step = onPixels(5), thin = onPixels(1), line = onPixels(2);
    const nums = span && ruler(span, W, step);
    /** how tall a fine line is: 2 at a number, 1 between two of them, 0 the rest. Without numbers it is a plain rhythm */
    const rank = (i: number, big = 10, mid = 5) => (nums ? (nums.big.has(i) ? 2 : nums.mid.has(i) ? 1 : 0) : i % big ? (i % mid ? 0 : 1) : 2);
    // on a number, the mark stands on the number's own line
    const list = span ? numbers(span, W) : []; const on = list.find((m) => Math.abs(m.at - v) * W < 1.5); const X = on ? markAt(on, W, theme) : px(v * W);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pw, ph); g.setTransform(dpr, 0, 0, dpr, left, 0);

    // a scale is lit all the way, and its colours are its own
    const scale = this.level.scale && (this.renderRoot.querySelector('.lt') ? SCALES_LIGHT : SCALES)[this.level.scale];
    const E = scale ? W : X, strip = scale ? onPixels(3) : line, lights = (x: number) => !!scale || (v > 0 && x <= X);
    const across = (from: number, to: number, ...stops: Color[]) => {
      if (scale) { const s = g.createLinearGradient(0, 0, W, 0); scale.forEach(([at, col]) => s.addColorStop(at, col)); return s; }
      const q = g.createLinearGradient(from, 0, Math.max(from + 1, to), 0);
      stops.forEach((s, i) => q.addColorStop(i / (stops.length - 1), c[s])); return q;
    };
    /** upright lines from one side of the value: how high, from where, and how strong */
    const marks = (lit: boolean, paint: string | CanvasGradient, one: (i: number) => { y: number; h: number; w?: number; a?: number }) => {
      g.fillStyle = paint;
      for (let i = 0; i * step <= (nums ? W + 1 : W - thin); i++) {
        const x = i * step; if (lit !== lights(x)) continue;
        const m = one(i); g.globalAlpha = m.a ?? 1; g.fillRect(x, px(m.y), m.w ?? thin, px(m.h));
      }
      g.globalAlpha = 1;
    };
    const rect = (x: number, y: number, w: number, h: number, paint: string | CanvasGradient, a = 1) => { g.globalAlpha = a; g.fillStyle = paint; g.fillRect(px(x), px(y), w, h); g.globalAlpha = 1; };

    /** where there are no fine lines, a short one leads down to each number */
    const feet = (y: number) => list.forEach((m) => rect(markAt(m, W, theme) - thin / 2, y, thin, H - y, c.tx, 0.4));

    if (theme === 'aurora') {
      const base = px(H * 0.78), ray = onPixels(4), sway = this._time;
      const rays = (lit: boolean) => {
        for (let i = 0; i * ray < W; i++) {
          const x = i * ray; if (lit !== lights(x)) continue;
          const fold = (0.5 + 0.5 * Math.sin(i * 0.19 + sway * 0.6)) * (0.5 + 0.5 * Math.sin(i * 0.31 - sway * 0.9));
          const h = base * (lit ? 0.3 + 0.4 * fold + 0.2 * chance(i) : 0.22), a = lit ? 0.6 + 0.4 * chance(i * 3) : 0.3;
          const q = g.createLinearGradient(0, base, 0, base - h);
          q.addColorStop(0, `rgb(0 0 0 / ${a})`); q.addColorStop(0.45, `rgb(0 0 0 / ${a * 0.8})`); q.addColorStop(1, 'rgb(0 0 0 / 0)');
          g.fillStyle = q; g.fillRect(x, base - h, onPixels(1.4 + chance(i)), h);
        }
      };
      // the rays are cut out first and then given their colours
      const tint = (paint: string | CanvasGradient) => { g.globalCompositeOperation = 'source-atop'; g.fillStyle = paint; g.fillRect(-PAD, 0, W + 2 * PAD, H); g.globalCompositeOperation = 'source-over'; };
      rays(false); tint(c.tx);
      const part = new Path2D(); part.rect(-PAD, 0, PAD + E, H);
      g.save(); g.clip(part); rays(true); tint(across(0, W, 'm0', 'm1', 'm2')); g.restore();
      rect(0, base, W, line, c.tx, 0.2); rect(0, base, E, strip, across(0, W, 'm0', 'm1', 'm2'));
      feet(base + strip);
      const tip = g.createLinearGradient(0, base, 0, 0); tip.addColorStop(0, c.hot); tip.addColorStop(0.6, c.hot); tip.addColorStop(1, 'transparent');
      rect(X - line / 2, 0, line, base + line, tip);
      return;
    }
    if (theme === 'thermal') {
      const thick = onPixels(5 * Math.max(0.6, k)), top = px(H * 0.36), under = top + thick + onPixels(3 * k);
      const heat = across(0, W, 'm0', 'm1', 'm2', 'm3', 'm4', 'm5');
      const mark = (i: number) => ({ y: under, h: [5, 9, 14][rank(i)] * Math.min(1, k), w: rank(i) < 2 ? thin : onPixels(1.6) });
      rect(0, top, W, thick, c.tx, 0.16); rect(0, top, E, thick, heat);
      marks(false, c.tx, (i) => ({ ...mark(i), a: rank(i) ? 0.4 : 0.24 })); marks(true, heat, mark);
      const s = 5 * Math.max(0.75, k);
      g.fillStyle = c.hot; g.beginPath(); g.moveTo(X, top - onPixels(1.5)); g.lineTo(X - s, top - s * 1.75); g.lineTo(X + s, top - s * 1.75); g.fill();
      return;
    }
    if (theme === 'pulse') {
      const y = px(H * 0.55) + (Math.round(line * dpr) % 2 ? 0.5 / dpr : 0), high = H * 0.44 * (1 + 0.1 * Math.sin(this._time * 5)), s = Math.max(0.7, Math.min(1, k));
      // near an end the beat is drawn together, so its peak stays at the value
      const at = (dx: number) => X + (dx < 0 ? Math.max(-X, dx * s) : Math.min(W - X, dx * s));
      const path = (...p: [number, number][]) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); };
      feet(y + onPixels(4));
      g.lineWidth = line; g.lineJoin = g.lineCap = 'round';
      if (at(18) < W && !scale) { g.globalAlpha = 0.24; g.strokeStyle = c.tx; path([at(18), y], [W, y]); g.globalAlpha = 1; }
      if (scale) g.lineWidth = strip;
      g.strokeStyle = scale ? across(0, W) : c.e; path([0, y], ...BEAT.map(([dx, dy]): [number, number] => [at(dx), y + dy * high]), ...(scale ? [[W, y] as [number, number]] : []));
      return;
    }
    if (theme === 'instrument') {
      const mark = (i: number) => { const h = H * [0.34, 0.52, 0.76][rank(i)]; return { y: H - h, h }; };
      marks(false, c.tx, (i) => ({ ...mark(i), a: rank(i) ? 0.42 : 0.26 })); marks(true, scale ? across(0, W) : c.e, mark);
      if (scale) rect(0, H - strip, W, strip, across(0, W));
      rect(X - line / 2, 0, line, H, c.hot);
      return;
    }
    const base = px(H * 0.78), short = 14 * k;
    // all of the lines of one kind are one path, so none is painted over another
    const lean = (lit: boolean, big: boolean) => {
      g.beginPath();
      for (let i = 0; i * step <= (nums ? W + 1 : W - thin); i++) {
        const x = i * step; if (lit !== lights(x) || big !== (rank(i, 8, 8) === 2)) continue;
        const h = big ? short * 1.65 : short; g.moveTo(x + thin / 2, base); g.lineTo(x + thin / 2 + h * 0.4, base - h);
      }
      g.stroke();
    };
    g.lineWidth = onPixels(1.2); g.strokeStyle = c.tx;
    g.globalAlpha = 0.24; lean(false, false); g.globalAlpha = 0.42; lean(false, true); g.globalAlpha = 1;
    rect(0, base, W, thin, c.tx, 0.28);
    const glow = across(Math.max(0, X - 110), X, 'e', 'hot');
    g.strokeStyle = glow; lean(true, false); lean(true, true);
    rect(0, base, E, strip, glow);
    g.lineWidth = line; g.strokeStyle = c.hot; g.beginPath(); g.moveTo(X, base + line); g.lineTo(X + (base - 1) * 0.4, 1); g.stroke();
  }

  static styles = css`
    :host { display: block; position: absolute; inset: 0; pointer-events: none; }
    /* the slider may start between two pixels of the screen, and then the browser would blur the fine lines unevenly */
    canvas { position: absolute; left: -${PAD}px; top: 0; image-rendering: pixelated; }
    i { display: none; }
    div { --tx: var(--cc-text, var(--primary-text-color)); --e: var(--ec); --hot: color-mix(in srgb, var(--e) 25%, #fff); --m0: var(--e); --m1: var(--e); --m2: var(--e); --m3: var(--e); --m4: var(--e); --m5: var(--e); }
    /* fine lines need a darker colour than a whole surface to be seen on white */
    .lt { --e: color-mix(in srgb, var(--ec) 80%, #000); --hot: color-mix(in srgb, var(--ec) 45%, #000); }
    .aurora { --m0: #7af0d0; --m1: #6fc8ff; --m2: #b68bff; } .aurora.lt { --m0: #14967d; --m1: #2878c8; --m2: #7850d2; }
    .aurora.own { --m0: color-mix(in srgb, var(--e) 78%, transparent); --m1: var(--e); --m2: var(--e); }
    .thermal { --m0: #8d4fe0; --m1: #c63fd2; --m2: #f0468f; --m3: #ff6238; --m4: #ffa62b; --m5: #ffe08a; --hot: #ffe9c4; }
    .thermal.lt { --m0: #4a22a0; --m1: #8a1fa8; --m2: #c0267a; --m3: #dd3a28; --m4: #e8650c; --m5: #e87c00; --hot: #5b1c10; }
    .thermal.own { --m0: color-mix(in srgb, var(--e) 50%, transparent); --m1: color-mix(in srgb, var(--e) 66%, transparent); --m2: color-mix(in srgb, var(--e) 82%, transparent); --m3: var(--e); --m4: var(--e); --m5: var(--e); --hot: color-mix(in srgb, var(--e) 40%, #fff); }
    .thermal.own.lt { --hot: color-mix(in srgb, var(--ec) 55%, #000); }
    .scale.scale.scale { --hot: var(--tx); }
    /* off or paused: grey, so it doesn't look active */
    .idle.idle.idle { --hot: color-mix(in srgb, var(--tx) 80%, transparent); --e: color-mix(in srgb, var(--tx) 58%, transparent); --m0: var(--e); --m1: var(--e); --m2: var(--e); --m3: var(--e); --m4: var(--e); --m5: var(--e); }
  `;
}
if (!customElements.get('curio-meter')) customElements.define('curio-meter', CurioMeter);
