/* The sky, the sun's way and the house of mode: welcome.
   A theme is what stands in SKINS: the sky's colours at five times of the day (top, middle, at the sun), the colours of the
   ground, and how the sun is painted, plus its few lines in welcome-style.ts. A theme can also draw its own scene, as Instrument does.
   Everything else (blocks, text, users, the sun's way) is shared, so a new theme needs nothing more. */
import { svg, nothing } from 'lit';
import type { ThemeId } from './types';
import type { SkyWeather } from './welcome-data';
import type { Falling } from './welcome-fall';

type Tri = [top: string, middle: string, sun: string];
type Sky = Record<'night' | 'dawn' | 'day' | 'dusk' | 'blue', Tri>;
type Ground = [hill: string, ground: string, wall: string, roof: string];
/** the weather: rain and snow against the sky, the splash on the ground, and the clouds where the light meets them and underneath */
type Air = [rain: string, snow: string, splash: string, lit: string, belly: string];
export interface Skin { dark: Sky; light?: Sky; ground: { dark: Ground; light?: Ground }; sun?: string; halo?: string; arc?: string; wall?: string; draw?: (s: Scene) => unknown; beat?: boolean; sight?: boolean; moonArc?: boolean; air: { dark: Air; light?: Air } }
export interface Scene { ping?: string; said?: boolean; fx?: string; marks?: { u: number; c: string; done: boolean; next: boolean }[];  t: number; rise: number; set: number; up: boolean; house: boolean; trees: boolean; lamps: number; weather: SkyWeather; from: string; to: string; next: string; night: number }

export const SKINS: Record<ThemeId, Skin> = {
  glass: {
    dark: { night: ['#0b1020', '#121b33', '#263157'], dawn: ['#1a2445', '#5b4468', '#c97a5b'], day: ['#15325a', '#27578a', '#5f93bd'], dusk: ['#191d40', '#6a3d63', '#d2703f'], blue: ['#0d132e', '#252b58', '#51406e'] },
    light: { night: ['#dfe3f1', '#d0d7ec', '#bcc6e6'], dawn: ['#eef0f8', '#f6e0d6', '#ffc9a2'], day: ['#eef6fd', '#d8eafa', '#fff1d8'], dusk: ['#f0ebf6', '#f6d9d4', '#ffbd90'], blue: ['#e6e6f4', '#dad5ec', '#e6c6d4'] },
    ground: { dark: ['#ffffff14', '#0a0e1c', '#141a2c', '#0d1120'], light: ['#8d9cb838', '#5f6d86', '#e9edf5', '#8794ad'] },
    air: { dark: ['#d4e4ff', '#ffffff', '#dfeaff', '#8d9fc0', '#1b2643'], light: ['#4a6a94', '#9db3d6', '#ffffff', '#ffffff', '#93a5c4'] },
    sun: 'url(#w-gs)', halo: 'url(#w-gh)',
  },
  aurora: {
    dark: { night: ['#070b16', '#0a1824', '#103440'], dawn: ['#0e1b34', '#3a3f78', '#c0788f'], day: ['#0b2f41', '#125660', '#3a938e'], dusk: ['#110e30', '#482a76', '#c4638a'], blue: ['#090c20', '#191e4a', '#2c4c6c'] },
    light: { night: ['#e3eef3', '#cfe6e8', '#c9cbf0'], dawn: ['#eef5f8', '#e9ddf4', '#ffd0d3'], day: ['#eefaf9', '#d3f1ee', '#fff3df'], dusk: ['#f1ecfa', '#e6d2f4', '#ffc4cf'], blue: ['#e6ebf6', '#d5d8f2', '#c8dcf0'] },
    ground: { dark: ['#1c5a6040', '#050a12', '#0d1b26', '#08121b'], light: ['#4aa39a38', '#4c7a80', '#ecf6f6', '#76a0a6'] },
    air: { dark: ['#c4f4ec', '#d9f5f0', '#c4f4ec', '#7fa9b0', '#0c2a36'], light: ['#3f7d88', '#93bfcb', '#ffffff', '#ffffff', '#8fb4bc'] },
    halo: 'url(#w-ah)', arc: 'url(#w-ag)', moonArc: true,
  },
  pulse: {
    dark: { night: ['#16171a', '#1b2130', '#212c45'], dawn: ['#19181a', '#33241f', '#4d3022'], day: ['#17191c', '#2a2620', '#46331f'], dusk: ['#1a1819', '#37231d', '#56301f'], blue: ['#16161a', '#231f2c', '#2f2a44'] },
    light: { night: ['#ffffff', '#eef2fb', '#d8e2f8'], dawn: ['#ffffff', '#fdf1ea', '#fbd9c4'], day: ['#ffffff', '#fdf4ea', '#fce3c6'], dusk: ['#ffffff', '#fdeee7', '#fbcdb4'], blue: ['#ffffff', '#f3f0fa', '#e2dcf5'] },
    ground: { dark: ['#ffffff0a', '#0e0e10', '#2b2b30', '#202024'], light: ['#0000000a', '#dfdfe3', '#ffffff', '#b9b9c0'] },
    air: { dark: ['#cfd9ee', '#e4eaf6', '#cfd9ee', '#858a98', '#1a1c22'], light: ['#5f7fb8', '#a9bbdd', '#5f7fb8', '#f4f6fa', '#aeb6c6'] },
    beat: true,
  },
  instrument: {
    dark: { night: ['#060a18', '#0c1530', '#1a2750'], dawn: ['#16203f', '#5a4260', '#c8764e'], day: ['#1c4a72', '#34729c', '#78a8c2'], dusk: ['#171a3c', '#643a58', '#d06c38'], blue: ['#0a0f26', '#1e244c', '#463a62'] },
    ground: { dark: ['#00000050', '#050609', '#14161c', '#0b0c10'] },
    air: { dark: ['#d6e4ff', '#dce8fb', '#d6e4ff', '#a9b9cf', '#223550'] },
    halo: 'url(#w-ih)', draw: dial,
  },
  thermal: {
    dark: { night: ['#0a0612', '#160a30', '#33126a'], dawn: ['#14082c', '#6e1a78', '#dc4a2c'], day: ['#22093c', '#8c1c74', '#f0701f'], dusk: ['#160830', '#80196c', '#e2432a'], blue: ['#0d0619', '#30105a', '#741a80'] },
    ground: { dark: ['#4a128055', '#0b0514', '#e2532a', '#7a1a6a'] },
    air: { dark: ['#d9b4ff', '#f3d3e6', '#ffc9a0', '#b0609e', '#230b38'] },
    sun: 'url(#w-ts)', halo: 'url(#w-th)', arc: 'url(#w-tg)', wall: 'url(#w-tw)', sight: true,
  },
};

const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => { const x = hx(a), y = hx(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(', ')})`; };
/** the sky's three colours at an hour. The times follow the day's own sunrise and sunset, so a short winter day still has
    all its colours, and midnight has no seam */
export function skyAt(sky: Sky, t: number, rise: number, set: number): Tri {
  const day = Math.max(0.2, set - rise), dark = Math.max(0.2, 24 - day);
  const d = Math.min(1, day / 4.2), n = Math.min(1, dark / 4.4);
  const one = (o: number): [number, keyof Sky][] => [[rise - 1.4 * n + o, 'night'], [rise + 0.1 * d + o, 'dawn'], [rise + 1.8 * d + o, 'day'], [set - 1.9 * d + o, 'day'], [set - 0.1 * d + o, 'dusk'], [set + 0.8 * n + o, 'blue'], [set + 2.4 * n + o, 'night']];
  const p = [...one(-24), ...one(0), ...one(24)].sort((a, b) => a[0] - b[0]);
  let i = 1; while (i < p.length - 1 && p[i][0] < t) i++;
  const k = Math.max(0, Math.min(1, (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1)));
  return [0, 1, 2].map((x) => mix(sky[p[i - 1][1]][x], sky[p[i][1]][x], k)) as Tri;
}
export const nightness = (t: number, rise: number, set: number) => { const d = t < rise ? Math.min(rise - t, t + 24 - set) : t > set ? Math.min(t - set, rise + 24 - t) : -1; return Math.max(0, Math.min(1, (d + 0.2) / 1.6)); };

/** how far the sun has come from sunrise to sunset, or the moon through the night, and where it stands in the drawing */
export function orbit(s: { t: number; rise: number; set: number; up: boolean }) {
  const len = Math.max(0.1, s.up ? s.set - s.rise : 24 - s.set + s.rise);
  const u = Math.max(0, Math.min(1, (s.up ? s.t - s.rise : (s.t - s.set + 24) % 24) / len));
  const r = s.up ? 96 : 80;
  return { u, r, x: 200 - 172 * Math.cos(Math.PI * u), y: 122 - r * Math.sin(Math.PI * u) };
}

const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** how much of the stars the clouds leave */
export const STARRY = [1, 0.6, 0.35, 0.12];
/** the stars, in percent of the card, the same ones every night */
export const STARS = (() => { const r = rnd(42); return Array.from({ length: 110 }, () => ({ x: r() * 100, y: r() * 88, r: 0.5 + r() * 1.1, o: 0.35 + r() * 0.6 })); })();

/** what each weather does to the sky. cover: how much of it the clouds take, 0 to 3 */
export const SKIES: Record<SkyWeather, { cover: 0 | 1 | 2 | 3; fall?: Falling; bolt?: boolean; mist?: number; fast?: boolean }> = {
  clear: { cover: 0 }, few: { cover: 1 }, cloud: { cover: 2 }, wind: { cover: 1, fast: true }, gale: { cover: 2, fast: true }, fog: { cover: 2, mist: 1 },
  rain: { cover: 3, fall: 'rain' }, pour: { cover: 3, fall: 'pour', mist: 0.4 }, sleet: { cover: 3, fall: 'sleet' }, snow: { cover: 3, fall: 'snow' }, hail: { cover: 3, fall: 'hail' },
  thunder: { cover: 3, bolt: true }, storm: { cover: 3, fall: 'pour', bolt: true, mist: 0.4 },
};
const TW = 900, TH = 160;
const _tiles = new Map<string, string>();
/** a layer of clouds (kind 1 to 3) or of fog (0): many soft puffs, dark underneath and lit from above. It meets itself at the sides, so it
    can go on and on. Drawn once for each look, and after that only moved */
export function mistOf(kind: 0 | 1 | 2 | 3, lit: string, belly: string, seed: number): string {
  const key = `${kind}|${lit}|${belly}|${seed}`; const had = _tiles.get(key); if (had) return had;
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const g = cv.getContext('2d'); if (!g) return 'none';
  const r = rnd(seed); r(); const tone = (c: string, a: number) => `rgba(${hx(c).join()},${a})`;
  const puff = (x: number, y: number, size: number, c: string, a: number, flat = 0.8) => {
    for (const at of [x - TW, x, x + TW]) {
      if (at + size < 0 || at - size > TW) continue;
      g.save(); g.translate(at, y); g.scale(1, flat); const l = g.createRadialGradient(0, 0, 0, 0, 0, size);
      l.addColorStop(0, tone(c, a)); l.addColorStop(0.45, tone(c, a * 0.62)); l.addColorStop(0.8, tone(c, a * 0.13)); l.addColorStop(1, tone(c, 0));
      g.fillStyle = l; g.beginPath(); g.arc(0, 0, size, 0, 6.283); g.fill(); g.restore();
    }
  };
  if (!kind) for (let i = 0; i < 46; i++) puff(r() * TW, TH * (0.36 + 0.28 * r()), 60 + 90 * r(), lit, 0.13 + 0.1 * r(), 0.34);
  else if (kind === 3) {
    // a full cover: one ceiling, with billows hanging down from it
    for (let i = 0; i < 70; i++) puff(r() * TW, 34 * r() - 12, 46 + 40 * r(), belly, 0.5);
    for (let i = 0; i < 90; i++) { const x = r() * TW, y = 18 + 74 * r() ** 1.5, size = 16 + 26 * r(); puff(x, y, size, belly, 0.42); puff(x - 3, y - size * 0.42, size * 0.72, lit, 0.05 + 0.16 * r()); }
  } else {
    const n = kind === 2 ? 9 : 4;
    for (let i = 0; i < n; i++) {
      // one cloud: flat below, and highest near its middle
      const x = ((i + 0.2 + 0.6 * r()) / n) * TW, y = 62 + 42 * r(), wide = (kind === 2 ? 70 : 52) + 34 * r(), tall = 26 + 16 * r(); const at = Array.from({ length: 26 }, () => { const u = r() * 2 - 1; return [u, r() * (1 - u * u), 12 + 15 * r() * (1 - Math.abs(u) * 0.6)]; }).sort((a, b) => b[1] - a[1]);
      for (const [u, h, size] of at) { puff(x + u * wide, y - h * tall, size, belly, 0.3); puff(x + u * wide - 2, y - h * tall - size * 0.3, size * 0.86, lit, 0.16 + 0.26 * h); }
    }
  }
  const url = `url(${cv.toDataURL()})`; _tiles.set(key, url); return url;
}

let _veil = '';
/** the curtain of light: thin rays that are brightest at their lower edge. Only a shape, the colours are the theme's */
export function veil(): string {
  if (_veil) return _veil;
  const W = 640, H = 80; const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); if (!g) return 'none';
  const im = g.createImageData(W, H);
  const n = (x: number, l: [number, number, number][]) => l.reduce((a, [f, p, w]) => a + w * Math.sin((x / W) * Math.PI * 2 * f + p), 0);
  for (let x = 0; x < W; x++) {
    const am = Math.max(0, 0.42 + n(x, [[2, 1, 0.3], [5, 4, 0.24], [9, 2, 0.14]])) * (0.7 + 0.3 * n(x, [[31, 0, 0.5], [53, 2, 0.32]]));
    const base = 0.16 + n(x, [[2, 0, 0.05], [3, 2, 0.05]]), ht = 0.62 + n(x, [[3, 2, 0.14], [7, 1, 0.1]]);
    for (let y = 0; y < H; y++) { const v = (H - 1 - y) / H - base; const a = v < 0 ? Math.exp(-((v / 0.035) ** 2)) : Math.exp(-((v / ht) ** 2) * 2.4) * (1 - v); im.data[(y * W + x) * 4 + 3] = Math.max(0, Math.min(1, am * a * 1.3)) * 255; }
  }
  g.putImageData(im, 0, 0);
  return (_veil = `url(${cv.toDataURL()})`);
}

/** colours that run, shared by every theme; an id only counts inside this card */
export const defs = (sky: Tri) => svg`<defs>
  <radialGradient id="w-gs" cx=".36" cy=".3"><stop offset="0" stop-color="#fffdf4"/><stop offset=".45" stop-color="#ffd793"/><stop offset="1" stop-color="#ff9a4d"/></radialGradient>
  <radialGradient id="w-gh"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".75"/><stop offset=".45" stop-color="#ffb36b" stop-opacity=".22"/><stop offset="1" stop-color="#ffb36b" stop-opacity="0"/></radialGradient>
  <radialGradient id="w-mh"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".5"/><stop offset="1" stop-color="#9fb4e8" stop-opacity="0"/></radialGradient>
  <radialGradient id="w-ah"><stop offset="0" stop-color="#ffd7c9" stop-opacity=".7"/><stop offset=".5" stop-color="#b68bff" stop-opacity=".22"/><stop offset="1" stop-color="#7af0d0" stop-opacity="0"/></radialGradient>
  <radialGradient id="w-ih"><stop offset="0" stop-color="#ffe0a0" stop-opacity=".7"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
  <radialGradient id="w-ts"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff3b0"/><stop offset="1" stop-color="#ffc23f"/></radialGradient>
  <radialGradient id="w-th"><stop offset="0" stop-color="#ffe98a" stop-opacity=".95"/><stop offset=".3" stop-color="#ff9a1f" stop-opacity=".75"/><stop offset=".62" stop-color="#e2432a" stop-opacity=".35"/><stop offset="1" stop-color="#c0267a" stop-opacity="0"/></radialGradient>
  <radialGradient id="w-sp"><stop offset="0" stop-color="#ffd58a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
  <linearGradient id="w-ag"><stop offset="0" stop-color="#46e6b4"/><stop offset=".5" stop-color="#5cc8ff"/><stop offset="1" stop-color="#b68bff"/></linearGradient>
  <linearGradient id="w-tg"><stop offset="0" stop-color="#7a1a9a"/><stop offset=".45" stop-color="#e2432a"/><stop offset="1" stop-color="#ffd36e"/></linearGradient>
  <linearGradient id="w-tw" x2="0" y2="1"><stop offset="0" stop-color="#ff9a1f"/><stop offset="1" stop-color="#c0267a"/></linearGradient>
  <linearGradient id="w-sky" x2="0" y2="1"><stop offset="0" stop-color=${sky[0]}/><stop offset=".55" stop-color=${sky[1]}/><stop offset="1" stop-color=${sky[2]}/></linearGradient>
  <clipPath id="w-dial"><path d="M74 146A126 126 0 0 1 326 146z"/></clipPath>
</defs>`;

const WIN: [number, number, number, number][] = [[246, 104, 8, 8], [260, 104, 8, 8], [288, 104, 8, 8], [302, 104, 8, 8], [330, 107, 7, 7]];
/** the order the windows light up in */
const LIT = [1, 2, 0, 4, 3];
const house = (n: number, wall?: string) => svg`<g>${n ? svg`<ellipse fill="url(#w-sp)" opacity=".55" cx="282" cy="124" rx=${30 + n * 7} ry="7"/>` : nothing}
  <path class="roof" d="M300 78h7v14h-7zM236 100l10-18h64l10 18z"/><path class="wall" fill=${wall ?? nothing} d="M240 99h76v23h-76z"/>
  <path class="roof" d="M317 105l13.5-13 13.5 13z"/><path class="wall" fill=${wall ?? nothing} d="M320 104h21v18h-21z"/><path class="roof" d="M273.5 106h9v16h-9z"/>
  ${WIN.map(([x, y, w, h], i) => svg`<rect class="win ${LIT.slice(0, n).includes(i) ? 'on' : ''}" x=${x} y=${y} width=${w} height=${h} rx=".8"/>`)}</g>`;
/** snow that lies on the roofs and the trees */
const LAID = svg`<path class="lay" d="M246 81.2h64l4.6 8.6q-6 1.8-13 .4t-15 .8-16-1-15 .8-14.6-.6zM299.5 76.6h8v2.6h-8zM330.5 91.2l8.6 8.3q-4.6 1-8.6-.4t-8.6 .4z"/>`;
const TREES = svg`<path class="grd" d="M212 122v-10c-9 0-12-6-10-12 1-9 7-13 11-13s10 4 11 13c2 6-1 12-10 12v10zM358 122v-6h-9l6-9h-4l6-9h-3l6-10 6 10h-3l6 9h-4l6 9h-9v6z"/>`;
/** the outline of what stands on the ground, from left to right, for what falls on it. Where nothing stands there is no top */
const ROOFS: [number, number][][] = [[[236, 100], [246, 82], [300, 82], [300, 78], [307, 78], [307, 82], [310, 82], [320, 100]], [[320, 102], [330.5, 92], [344, 105]]];
const CROWNS: [number, number][][] = [[[202, 104], [204, 93], [213, 87], [222, 93], [224, 104]], [[349, 116], [360, 88], [373, 116]]];
const STAND = -72;
export function topAt(x: number, house: boolean, trees: boolean): number | undefined {
  const at = x - STAND;
  for (const l of [...(house ? ROOFS : []), ...(trees ? CROWNS : [])]) for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]]; if (at >= a[0] && at <= b[0] && b[0] > a[0]) return a[1] + ((b[1] - a[1]) * (at - a[0])) / (b[0] - a[0]);
  }
  return undefined;
}
const waves = (n: number, d: (i: number) => string) => Array.from({ length: n }, (_, i) => d(i)).join('');
/** hills and ground reach far past the drawing, so they fill a card of any width */
const HILLS = `M-1600 124${waves(8, (i) => `c60 ${i % 2 ? -22 : -30} 120 ${i % 2 ? -18 : -12} 200 0`)}C40 104 84 100 130 112s90-14 140-14 90 8 130 16${waves(8, () => 'c60 -20 120 -14 200 6')}V126H-1600z`;
/** the horizon, and the ground under it */
const EDGE = 'M-1600 121H0C60 118 120 124 200 121s140 3 200 0H2000';
const GROUND = `${EDGE}v260H-1600z`;
const MOON = 'M3-11a11 11 0 1 0 8 14A9 9 0 0 1 3-11z';

export function scene(k: Skin, s: Scene) {
  if (k.draw) return k.draw(s);
  const o = orbit(s); const x = o.x.toFixed(1), y = o.y.toFixed(1);
  return svg`<svg class="view" viewBox="0 0 400 148" role="img" aria-label=${s.next || nothing}>
    <path class="arc" d="M28 122A172 ${o.r} 0 0 1 372 122"/>
    ${s.up || k.moonArc ? svg`<path class="arc done" style=${k.arc ? `stroke:${k.arc}` : nothing} d="M28 122A172 ${o.r} 0 0 1 ${x} ${y}"/>` : nothing}
    ${(s.marks ?? []).map((m) => { const mx = (200 - 172 * Math.cos(Math.PI * m.u)).toFixed(1), my = (122 - o.r * Math.sin(Math.PI * m.u)).toFixed(1); return svg`<g class="mk ${m.done ? 'done' : ''} ${m.next ? 'nx' : ''}" style="--c:${m.c}" transform="translate(${mx} ${my})">${m.next ? svg`<circle class="rg" r="8"/>` : nothing}<circle r="3.6"/></g>`; })}
    ${k.halo ? svg`<circle cx=${x} cy=${y} r=${s.up ? 58 : 46} fill=${s.up ? k.halo : 'url(#w-mh)'} opacity=${s.up ? 1 : 0.6}/>` : nothing}
    ${k.beat ? svg`<circle class="beat ${s.up ? '' : 'mo'}" cx=${x} cy=${y} r=${s.up ? 13 : 10}/>` : nothing}
    ${s.fx === 'noon' ? svg`<g transform="translate(${x} ${y})"><g class="ray" style="transform-origin:0 0">${Array.from({ length: 12 }, (_, i) => svg`<path style="animation-delay:${(i % 3) * -0.6}s" transform="rotate(${i * 30})" d="M0-20V-${i % 2 ? 27 : 32}"/>`)}</g></g>` : nothing}
    ${s.ping ? svg`<g transform="translate(${x} ${y})" style="--c:${s.ping}">${[0, 1.1, 2.2].map((d) => svg`<circle class="ping" style="--d:${d}s" r="16"/>`)}</g>` : nothing}
    ${s.up ? svg`<circle class="orb disc" style=${k.sun ? `fill:${k.sun}` : nothing} cx=${x} cy=${y} r="13"/>` : svg`<path class="orb moon" transform="translate(${x} ${y})" d=${MOON}/>`}
    <path class="hill" d=${HILLS}/><path class="grd soil" d=${GROUND}/><path class="rise" d=${GROUND}/>
    ${s.house || s.trees ? svg`<g transform="translate(${STAND} 0)">${s.fx === 'dusk' && s.house ? svg`<g class="smk">${[0, 1, 2, 3].map((i) => svg`<circle style="--d:${i}s" cx="303.5" cy="74" r="3.4"/>`)}</g>` : nothing}${s.house ? house(s.lamps, k.wall) : nothing}${s.trees ? TREES : nothing}${s.house && SKIES[s.weather].fall === 'snow' ? LAID : nothing}</g>` : nothing}${SKIES[s.weather].fall === 'snow' ? svg`<path class="lay ln" d=${EDGE}/>` : nothing}
    ${k.sight ? svg`<path class="sight" transform="translate(${x} ${y})" d="M-24-16v-8h8M24-16v-8h-8M-24 16v8h8M24 16v8h-8"/>` : nothing}
    <text x="22" y="141">${s.from}</text><text x="200" y="141" text-anchor="middle" class="${s.said && s.ping ? 'nw' : ''}" style=${s.ping ? `--c:${s.ping}` : nothing}>${s.next}</text><text x="378" y="141" text-anchor="end">${s.to}</text>
  </svg>`;
}

/** Instrument: the sky lives in a window with a scale around it and a needle that follows the sun */
function dial(s: Scene) {
  const a = Math.PI * orbit(s).u; const c = Math.cos(a), q = Math.sin(a);
  const px = (200 - 92 * c).toFixed(1), py = (146 - 88 * q).toFixed(1);
  const pt = (i: number, r: number) => `${(200 - r * Math.cos((Math.PI * i) / 24)).toFixed(1)} ${(150 - r * Math.sin((Math.PI * i) / 24)).toFixed(1)}`;
  return svg`<svg class="view" viewBox="42 0 316 172" role="img" aria-label=${s.next || nothing}>
    <g clip-path="url(#w-dial)"><rect x="70" y="10" width="260" height="140" fill="url(#w-sky)"/>
      ${s.night > 0.05 ? STARS.slice(0, 26).map((p) => svg`<circle cx=${(100 + p.x * 2).toFixed(1)} cy=${(26 + p.y).toFixed(1)} r=${p.r.toFixed(1)} fill="#fff" opacity=${(p.o * s.night * STARRY[SKIES[s.weather].cover]).toFixed(2)}/>`) : nothing}
      ${s.up ? svg`<circle cx=${px} cy=${py} r="46" fill="url(#w-ih)"/><circle class="orb disc" cx=${px} cy=${py} r="12"/>` : svg`<path class="orb moon" transform="translate(${px} ${py})" d=${MOON}/>`}
      <g transform="translate(-22 30)"><path class="hill" d=${HILLS}/>${s.house || s.trees ? svg`<g transform="translate(-52 0)">${s.house ? house(s.lamps) : nothing}${s.trees ? TREES : nothing}${s.house && SKIES[s.weather].fall === 'snow' ? LAID : nothing}</g>` : nothing}<path class="grd" d=${GROUND}/></g></g>
    <path class="rim" d="M74 146A126 126 0 0 1 326 146z"/><path class="rim2" d="M71 149A129 129 0 0 1 329 149z"/>
    ${Array.from({ length: 25 }, (_, i) => svg`<path class="tk ${i % 4 ? '' : 'h'}" d="M${pt(i, 134)}L${pt(i, i % 4 ? 140 : 145)}"/>`)}
    ${(s.marks ?? []).map((m) => { const w = Math.PI * m.u; return svg`<g class="mk ${m.done ? 'done' : ''} ${m.next ? 'nx' : ''}" style="--c:${m.c}" transform="translate(${(200 - 151 * Math.cos(w)).toFixed(1)} ${(150 - 151 * Math.sin(w)).toFixed(1)})">${m.next ? svg`<circle class="rg" r="7"/>` : nothing}<circle r="3"/></g>`; })}
    ${s.ping ? svg`<g transform="translate(${px} ${py})" style="--c:${s.ping}">${[0, 1.1, 2.2].map((d) => svg`<circle class="ping" style="--d:${d}s" r="14"/>`)}</g>` : nothing}
    <path class="needle" d="M${(200 - 116 * c).toFixed(1)} ${(150 - 116 * q).toFixed(1)}L${(200 - 132 * c).toFixed(1)} ${(150 - 132 * q).toFixed(1)}"/>
    <text x="52" y="167">${s.from}</text><text x="200" y="167" text-anchor="middle" class="${s.said && s.ping ? 'nw' : ''}" style=${s.ping ? `--c:${s.ping}` : nothing}>${s.next}</text><text x="348" y="167" text-anchor="end">${s.to}</text>
  </svg>`;
}
