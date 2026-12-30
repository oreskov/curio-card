/* What falls from the sky of mode: welcome, and the lightning. Every drop, flake and hailstone has its own place, depth, speed and
   length, so nothing repeats. They land where the picture says: on the horizon, on the roofs, and the nearest ones out on the ground.
   One canvas, drawn only while the card is seen. On a screen that can't keep up there are fewer of them. */

export type Falling = 'rain' | 'pour' | 'sleet' | 'snow' | 'hail';
export interface Fallen {
  kind?: Falling;
  /** how far rain leans for each pixel it falls. Below zero is towards the left */
  lean: number;
  /** the colour of rain and of snow against the sky, and of what the rain leaves on the ground */
  rain: string; snow: string; splash: string;
  /** 1 is normal, more is slower */
  slow: number;
  /** without motion: drawn once, as it stands, and no lightning */
  still: boolean;
  w: number; h: number;
  /** the horizon, and how far down the ground goes from it. Without a horizon it falls out of the picture */
  floor?: number; ground: number;
  /** the top of what stands on the horizon, at this x */
  roof: (x: number) => number | undefined;
  /** words on the ground, which nothing lands on */
  words: { left: number; right: number; top: number }[];
  /** smaller in a small window, as Instrument has */
  size: number;
  /** thunder: what lights up inside the clouds */
  glow?: HTMLElement;
}
type As = 'drop' | 'flake' | 'stone';
interface Bit { as: As; x: number; y: number; z: number; v: number; land: number; sway: number; art: number; rest: number; /** a stone that jumps: its speed up and to the side, and how many times */ up: number; side: number; hops: number }
interface Ring { x: number; y: number; r: number; t: number }
interface Bolt { arms: [number, number][][]; t: number }

/** from this depth and nearer it falls in front of the house and lands out on the ground */
const NEAR = 0.6;
/** from here it is so near the eye that it is out of focus */
const SOFT = 0.9;
/** pixels of card for each, and the most there can be */
const ROOM: Record<Falling, number> = { rain: 1500, pour: 820, sleet: 1500, snow: 1250, hail: 3400 }, MOST: Record<Falling, number> = { rain: 460, pour: 760, sleet: 460, snow: 460, hail: 200 };

const paint = (w: number, h: number, color: string, alpha: (x: number, y: number) => number) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!;
  g.fillStyle = color; g.fillRect(0, 0, w, h); const im = g.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) im.data[(y * w + x) * 4 + 3] = 255 * Math.max(0, Math.min(1, alpha((x + 0.5) / w, (y + 0.5) / h)));
  g.putImageData(im, 0, 0); return cv;
};
const bell = (d: number, wide: number) => Math.exp(-((d / wide) ** 2));
/** rain is a fine line that the eye draws after the drop: faint at both ends, a little stronger towards the lower one */
const streak = (c: string) => paint(12, 96, c, (x, y) => bell(x - 0.5, 0.2) * Math.min(1, y * 1.5) ** 1.3 * Math.min(1, (1 - y) * 6));
/** snow is small lumps of crystals, and no two are the same. The theme's colour lies round the white, so it is snow and not dust on a light sky */
const LUMPS = [[[0, 0, 0.5]], [[-0.13, -0.06, 0.36], [0.14, 0.08, 0.4], [0.02, 0.17, 0.26]], [[-0.17, 0.08, 0.3], [0.05, -0.12, 0.38], [0.18, 0.13, 0.27], [-0.04, 0.19, 0.24]], [[0.12, -0.14, 0.32], [-0.1, 0.05, 0.42], [0.17, 0.14, 0.22]]];
const flake = (c: string, l: number[][]) => {
  const at = (k: number) => (x: number, y: number) => l.reduce((a, [dx, dy, r]) => a + bell(Math.hypot(x - 0.5 - dx, y - 0.5 - dy), r * k), 0);
  const cv = paint(40, 40, c, (x, y) => at(0.78)(x, y) * 0.75 * Math.min(1, (0.5 - Math.hypot(x - 0.5, y - 0.5)) * 7)); cv.getContext('2d')!.drawImage(paint(40, 40, '#ffffff', at(0.5)), 0, 0); return cv;
};
const haze = (c: string) => paint(48, 48, c, (x, y) => 0.5 * Math.max(0, 1 - (Math.hypot(x - 0.5, y - 0.5) * 2) ** 2) ** 1.6);

export class Fall {
  private _cv?: HTMLCanvasElement;
  private _g?: CanvasRenderingContext2D | null;
  private _s?: Fallen;
  private _all: Bit[] = [];
  private _rings: Ring[] = [];
  private _art: { key: string; drop?: HTMLCanvasElement; flakes?: HTMLCanvasElement[]; haze?: HTMLCanvasElement } = { key: '' };
  private _raf = 0;
  private _last = 0;
  private _seen = true;
  private _time = Math.random() * 100;
  /** the part of it all this screen can keep up with, and the frames that tell */
  private _share = 1;
  private _beat = { n: 0, ms: 0, late: 0 };
  private _bolt?: Bolt;
  private _next = 2;

  /** the picture as it is now. Without one nothing falls */
  set(cv: HTMLCanvasElement | null, s?: Fallen) {
    if (!cv || !s || s.w < 2 || s.h < 2) { this.stop(); this._s = undefined; this._all = []; this._rings = []; return; }
    const old = this._s; const same = !!old && old.w === s.w && old.h === s.h && old.floor === s.floor && mixOf(old.kind) === mixOf(s.kind);
    if (cv !== this._cv) { this._cv = cv; this._g = cv.getContext('2d'); }
    this._s = s; if (!this._g) return;
    const px = this._dpr(); const W = Math.round(s.w * px), H = Math.round(s.h * px);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const key = `${s.rain}|${s.snow}`;
    if (key !== this._art.key) this._art = { key, drop: streak(s.rain), flakes: LUMPS.map((l) => flake(s.snow, l)), haze: haze(s.snow) };
    // another size or another kind starts over, spread over the whole height. More of the same comes in from above
    if (!same) { this._all = []; this._rings = []; this._bolt = undefined; }
    const n = this._count();
    while (this._all.length < n) this._all.push(this._new(!same));
    if (s.still) { this.stop(); this._draw(); } else this._go();
  }
  /** a card nobody sees does nothing */
  awake(on: boolean) { this._seen = on; if (on) this._go(); else this.stop(); }
  stop() { cancelAnimationFrame(this._raf); this._raf = 0; }

  private _dpr() { const s = this._s!; const want = this._share < 1 ? 1 : Math.min(2, window.devicePixelRatio || 1); return Math.min(want, Math.max(1, Math.sqrt(1.8e6 / (s.w * s.h)))); }
  private _count() { const s = this._s!; return s.kind ? Math.round(Math.min(MOST[s.kind], Math.max(14, (s.w * (s.floor ?? s.h)) / ROOM[s.kind] / s.size ** 2)) * this._share) : 0; }
  private _go() {
    if (this._raf || !this._seen || !this._s || this._s.still || !this._g) return;
    this._last = 0; this._beat = { n: 0, ms: 0, late: 0 };
    const step = (now: number) => {
      this._raf = requestAnimationFrame(step);
      const ms = now - this._last; if (this._last && ms < 12) return;
      const d = this._last ? Math.min(50, ms) / 1000 : 0; if (this._last) this._keep(ms); this._last = now;
      this._move(d / this._s!.slow); this._draw();
    };
    this._raf = requestAnimationFrame(step);
  }
  /** slow frames for two seconds, twice in a row: fewer of them, in a coarser drawing. Once can be a page that is still loading */
  private _keep(ms: number) {
    if (ms > 400) return;
    const b = this._beat; b.n++; b.ms += ms; if (b.ms < 2000) return;
    const late = b.ms / b.n > 27 ? b.late + 1 : 0; this._beat = { n: 0, ms: 0, late };
    if (late > 1 && this._share > 0.35) { this._share *= 0.7; this.set(this._cv!, this._s); }
  }

  private _new(spread: boolean): Bit {
    const s = this._s!; const kind = s.kind!; const low = s.floor ?? s.h; const r = Math.random();
    const as: As = kind === 'snow' ? 'flake' : kind === 'hail' ? (r < 0.6 ? 'stone' : 'drop') : kind === 'sleet' && r < 0.45 ? 'flake' : 'drop';
    // most of it is far away, and only a little is near
    const z = Math.random() ** 1.9; const slant = as === 'drop' ? s.lean * low : 0;
    const b: Bit = {
      as, z, x: Math.random() * (s.w + Math.abs(slant)) - Math.max(0, slant), y: 0, land: s.h + 80, sway: Math.random() * 6.28, art: Math.floor(Math.random() * LUMPS.length), rest: 0, up: 0, side: 0, hops: 0,
      v: (as === 'flake' ? (13 + 40 * z) * (kind === 'sleet' ? 2.4 : 1) : as === 'stone' ? 470 + 330 * z : (kind === 'pour' ? 540 : 430) + 640 * z) * (0.85 + Math.random() * 0.3) * (0.5 + 0.5 * s.size),
    };
    this._aim(b);
    b.y = spread ? Math.random() * b.land : -Math.random() * b.v * (as === 'flake' ? 1.5 : 0.4);
    return b;
  }
  /** where it lands. The roofs are for what isn't near */
  private _aim(b: Bit) {
    const s = this._s!; if (s.floor === undefined) return;
    const at = (y: number) => b.x + (b.as === 'drop' ? s.lean * y : 0);
    b.land = s.floor;
    if (b.z < NEAR) { if (b.as !== 'flake') b.land = s.roof(at(s.floor - 20)) ?? s.floor; return; }
    const far = s.floor + (0.2 + 0.8 * ((b.z - NEAR) / (1 - NEAR)) * (0.5 + Math.random() * 0.5)) * s.ground; const x = at(far);
    const word = s.words.find((q) => x > q.left - 14 && x < q.right + 14 && far > q.top - 8);
    b.land = word ? Math.max(s.floor, Math.min(far, word.top - 9)) : far;
  }
  /** the wind is never quite even */
  private _lean() { const t = this._time; return this._s!.lean + 0.018 * Math.sin(t * 0.31) + 0.012 * Math.sin(t * 0.83 + 1); }
  private _move(d: number) {
    const s = this._s!; const n = this._count(); this._time += d; const t = this._time;
    const lean = this._lean(); const gust = 0.75 + 0.45 * Math.sin(t * 0.24) + 0.3 * Math.sin(t * 0.61 + 2);
    for (let i = this._all.length - 1; i >= 0; i--) {
      const b = this._all[i];
      if (!(b.as === 'flake' ? this._drift(b, d, lean, gust) : b.as === 'stone' ? this._hop(b, d) : this._drip(b, d, lean))) continue;
      if (this._all.length > n) this._all.splice(i, 1); else this._all[i] = this._new(false);
    }
    for (const r of this._rings) r.t += d / 0.55;
    this._rings = this._rings.filter((r) => r.t < 1);
    if (s.glow) this._thunder(d);
  }
  /* each of these moves one of them, and says when it is gone */
  private _drip(b: Bit, d: number, lean: number) {
    const s = this._s!; b.y += b.v * d; if (b.y < b.land) return false;
    if (s.floor !== undefined && b.z > 0.22 && this._rings.length < s.w / (s.kind === 'pour' ? 15 : 30)) this._rings.push({ x: b.x + lean * b.land, y: b.land, r: b.land > s.floor + 1 ? 2.5 + 6 * b.z : 2.2, t: 0 });
    return true;
  }
  private _drift(b: Bit, d: number, lean: number, gust: number) {
    const s = this._s!;
    if (b.rest) { b.rest -= d; return b.rest <= 0; }
    // the near ones are taken more by the wind, and each one swings in its own time
    b.x += d * (lean * (34 + 70 * b.z) * gust + Math.cos(b.sway + this._time * (0.7 + b.z)) * (5 + 13 * b.z)) * s.size; b.y += d * b.v * (0.85 + 0.25 * Math.sin(b.sway * 2 + this._time * 1.1));
    if (b.x < -20) b.x += s.w + 40; else if (b.x > s.w + 20) b.x -= s.w + 40;
    const top = b.z < NEAR && s.floor !== undefined && b.y > s.floor * 0.5 ? s.roof(b.x) : undefined; const on = top !== undefined && Math.abs(b.y - top) < 3 ? top : b.y >= b.land ? b.land : undefined;
    if (on === undefined) return false;
    if (s.floor === undefined) return true;
    b.y = on; b.rest = b.z > SOFT ? 0.6 : 1.2 + b.art * 0.5; return false;
  }
  private _hop(b: Bit, d: number) {
    const s = this._s!;
    if (b.rest) { b.rest -= d; return b.rest <= 0; }
    if (!b.hops) { b.x += b.v * d * s.lean * 0.6; b.y += b.v * d; } else { b.up -= 620 * d; b.y -= b.up * d; b.x += b.side * d; }
    if (b.y < b.land) return false;
    if (s.floor === undefined) return true;
    b.y = b.land; b.hops++;
    if (b.hops > 3) { b.rest = 0.5 + b.art * 0.25; return false; }
    // it jumps up again, lower each time, and off a roof it goes on down to the ground
    b.up = ((46 + 60 * b.z + 12 * b.art) * s.size) / b.hops; b.side = ((b.art % 2 ? 1 : -1) * (10 + 8 * b.art)) + s.lean * 30;
    if (b.land < s.floor - 1 && b.hops > 1) b.land = s.floor;
    return false;
  }

  /** thunder is calm: a soft light that swells inside the clouds, and now and then a fine bolt far away */
  private _thunder(d: number) {
    const s = this._s!; if (this._bolt && (this._bolt.t += d / 1.1) >= 1) this._bolt = undefined;
    if ((this._next -= d) > 0) return;
    this._next = 5 + Math.random() * 9; const x = s.w * (0.08 + Math.random() * 0.84);
    s.glow!.style.left = `${x}px`;
    s.glow!.animate?.([{ opacity: 0 }, { opacity: 0.75, offset: 0.16 }, { opacity: 0.3, offset: 0.4 }, { opacity: 0.55, offset: 0.56 }, { opacity: 0 }], { duration: 1700, easing: 'ease-in-out' });
    if (Math.random() < 0.55) this._bolt = { arms: this._strike(x), t: 0 };
  }
  private _strike(x: number) {
    const s = this._s!; const low = s.floor ?? s.h; const from = low * 0.2; const to = x + (Math.random() - 0.5) * low * 0.4;
    /** a line that is broken in the middle, and each half again */
    const broken = (a: [number, number], b: [number, number], off: number): [number, number][] => (Math.hypot(b[0] - a[0], b[1] - a[1]) < 7 ? [a] : (() => { const m: [number, number] = [(a[0] + b[0]) / 2 + (Math.random() - 0.5) * off, (a[1] + b[1]) / 2 + (Math.random() - 0.5) * off * 0.4]; return [...broken(a, m, off * 0.56), ...broken(m, b, off * 0.56)]; })());
    const main = broken([x, from], [to, s.roof(to) ?? low], low * 0.24); const arms = [main];
    for (const at of [0.28, 0.5]) { const p = main[Math.floor(main.length * (at + Math.random() * 0.14))]; const way = Math.random() < 0.5 ? -1 : 1; if (p) arms.push(broken(p, [p[0] + way * low * (0.1 + Math.random() * 0.16), p[1] + low * (0.14 + Math.random() * 0.16)], low * 0.09)); }
    return arms;
  }

  private _draw() {
    const g = this._g!, s = this._s!, px = this._cv!.width / s.w; const low = s.floor ?? s.h; const { drop, flakes, haze } = this._art; const k = s.size, t = this._time;
    g.setTransform(px, 0, 0, px, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, s.w, s.h);
    if (this._bolt) this._flash(g, this._bolt);
    // everything that rains leans the same way, so the drawing leans and the drops fall straight. It comes in waves, as rain does
    const lean = this._lean(); g.setTransform(px, 0, px * lean, px, 0, 0); const hard = s.kind === 'pour' ? 1.2 : 1;
    for (const b of this._all) {
      if (b.as !== 'drop') continue;
      const x = b.x + lean * b.y; const wave = 0.74 + 0.26 * Math.sin(x * 0.0061 - t * 1.1) * Math.sin(x * 0.0023 + t * 0.43); const soft = b.z > SOFT;
      const l = (soft ? 90 : 13 + 58 * b.z) * hard * k, w = (soft ? 9 : 2.5 + 1.3 * b.z) * k ** 0.5;
      g.globalAlpha = (soft ? 0.13 : 0.3 + 0.3 * b.z) * wave;
      g.drawImage(drop!, b.x - w / 2, b.y - l, w, l);
    }
    g.setTransform(px, 0, 0, px, 0, 0);
    for (const b of this._all) {
      if (b.as === 'drop') continue;
      const gone = b.rest ? Math.min(1, b.rest) : 1;
      if (b.as === 'stone') {
        const r = (0.9 + 1.5 * b.z) * k ** 0.5; g.globalAlpha = (0.6 + 0.4 * b.z) * gone; const l = b.hops ? r * 4 : r * 5.5; g.drawImage(flakes![0], b.x - r * 2, b.y - l + r, r * 4, l); continue;
      }
      const soft = b.z > SOFT; const r = (soft ? 7 + 90 * (b.z - SOFT) : 1.8 + 3.4 * b.z * b.z + 2 * b.z) * k ** 0.6;
      // a flake turns as it falls, so it is now wide and now thin
      const turn = b.rest ? 1 : 0.9 + 0.1 * Math.sin(b.sway * 3 + t * (1.2 + b.art * 0.4));
      g.globalAlpha = (soft ? 0.42 : 0.42 + 0.42 * Math.min(1, b.z * 1.6)) * gone * (0.75 + 0.25 * Math.min(1, Math.max(0, b.y) / low));
      g.drawImage(soft ? haze! : flakes![b.art], b.x - r * turn, b.y - r, r * 2 * turn, r * 2);
    }
    this._ripple(g, s);
  }
  private _ripple(g: CanvasRenderingContext2D, s: Fallen) {
    g.lineWidth = 0.8; g.strokeStyle = g.fillStyle = s.splash;
    for (const r of this._rings) {
      const out = 1 - (1 - r.t) ** 2;
      if (r.y > s.floor! + 1) { g.globalAlpha = 0.7 * (1 - r.t) ** 1.4; g.beginPath(); g.ellipse(r.x, r.y, 0.5 + r.r * out, (0.5 + r.r * out) * 0.28, 0, 0, 6.283); g.stroke(); }
      // the few drops that jump up again
      if (r.t > 0.6) continue;
      const k = r.t / 0.6; g.globalAlpha = 0.55 * (1 - k); const up = (2.5 + r.r * 0.6) * 4 * k * (1 - k);
      for (const way of [-1, 0.7]) g.fillRect(r.x + way * (0.6 + r.r * 0.6 * k) - 0.6, r.y - up * (way < 0 ? 1 : 0.7) - 0.6, 1.2, 1.2);
    }
  }
  private _flash(g: CanvasRenderingContext2D, b: Bolt) {
    // it comes down in a tenth of a second and is left to fade
    const down = Math.min(1, b.t / 0.1); const light = b.t < 0.1 ? 1 : (1 - (b.t - 0.1) / 0.9) ** 1.6;
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#e9efff';
    b.arms.forEach((arm, i) => {
      const n = Math.ceil(arm.length * (i ? Math.max(0, down * 2 - 1) : down)); if (n < 2) return;
      g.beginPath(); arm.slice(0, n).forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y)));
      for (const [w, a] of i ? [[3, 0.07], [0.6, 0.5]] : [[9, 0.05], [4, 0.1], [1.1, 0.85]]) { g.lineWidth = w; g.globalAlpha = a * light; g.stroke(); }
    });
  }
}
/** rain that gets heavier goes on, and anything else is a new kind */
const mixOf = (k?: Falling) => (k === 'pour' ? 'rain' : k);
