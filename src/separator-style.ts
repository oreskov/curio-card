/* How the five themes draw the separator's line, and how it moves. Only transform and opacity move, so the browser's
   graphics do the work and nothing is measured or drawn again while it runs. */
import { css } from 'lit';
import { onPixels } from './pixels';

const W = 640;
const H = 80;
/** a strip of light that fits its own ends. It is only a shape; the colours come from the theme or the person's own colour */
function strip(kind: 'rays' | 'fire', down = false): string {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  if (!g) return 'none';
  const im = g.createImageData(W, H);
  // whole waves only, so the strip can follow itself without a seam
  const n = (x: number, l: [number, number, number][]) => l.reduce((a, [f, p, w]) => a + w * Math.sin((x / W) * Math.PI * 2 * f + p), 0);
  for (let x = 0; x < W; x++) {
    let ht: number; let am = 1;
    if (kind === 'rays') {
      am = Math.max(0, 0.42 + n(x, [[2, 1, 0.3], [5, 4, 0.24], [9, 2, 0.14]])) * (0.62 + 0.38 * n(x, [[31, 0, 0.5], [53, 2, 0.32], [97, 5, 0.18]]));
      ht = 0.5 + n(x, [[3, 2, 0.18], [7, 1, 0.14], [23, 3, 0.08], [61, 1, 0.06]]);
    } else {
      const u = Math.min(1, Math.abs(n(x, [[11, 1, 0.55], [17, 4, 0.45]])));
      ht = 0.14 + 0.82 * Math.pow(1 - u, 2.2) * (0.55 + 0.45 * n(x, [[3, 1, 0.6], [7, 2, 0.4]]));
    }
    for (let y = 0; y < H; y++) {
      const v = (H - 1 - y) / H; const z = v / ht;
      const a = kind === 'rays' ? am * Math.exp(-z * z * 1.5) * (1 - v) * 1.5 : Math.pow(1 - Math.min(1, z), 1.1) * 0.95;
      im.data[((down ? H - 1 - y : y) * W + x) * 4 + 3] = Math.max(0, Math.min(1, a)) * 255;
    }
  }
  g.putImageData(im, 0, 0);
  return `url(${cv.toDataURL()})`;
}
let rays = ''; let fire = ''; let drops = '';
/** the curtain of light hanging down, for a menu */
export const DROPS = () => (drops ||= strip('rays', true));
export const RAYS = () => (rays ||= strip('rays'));
export const FIRE = () => (fire ||= strip('fire'));

/** the shape of one beat, 72 x 30 */
export const BEAT = 'M-2 15H16C20 15 20 11 23 11S26 15 29 15L33 4 39 26 43 15C46 15 47 10 50 10S54 15 57 15H74';
/** the line on both sides of a meter's beat. The beat itself is drawn on its own there, so it can move */
export function beatSides(h: number): string {
  const l = `linear-gradient(transparent calc(50% - ${h / 2}px), #000 0 calc(50% + ${h / 2}px), transparent 0)`;
  return `${l} 0 50% / calc(var(--p) * (100% - 72px) + 1px) 30px no-repeat, ${l} 100% 50% / calc((1 - var(--p)) * (100% - 72px) + 0.3px) 30px no-repeat`;
}
/* Firefox draws nothing at all of a line whose mask holds a picture that is not ready, also when the picture is outside of it. So the
   pictures of the beat are kept for as long as the page is open, and a line without a beat has none (see plain) */
const kept = new Map<string, HTMLImageElement>();
const keep = (src: string) => { if (typeof Image === 'undefined' || kept.has(src)) return; const i = new Image(); i.src = src; kept.set(src, i); };
/** the line without a beat: the same strip as on both sides of one */
export const plain = (h: number, k: number) => `linear-gradient(transparent calc(50% - ${h / 2}px), #000 0 calc(50% + ${h / 2}px), transparent 0) 0 50% / 100% ${30 * k}px no-repeat`;
/** the heartbeat as a mask: the beat in the middle, or where a meter's number is, and a plain line on both sides */
export function beat(h: number, k: number, meter: boolean): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 72 30'><path d='${BEAT}' fill='none' stroke='#000' stroke-width='${(h / k).toFixed(2)}' stroke-linejoin='round'/></svg>`;
  const w = 72 * k;
  // the plain parts are drawn in a box as tall as the beat, so both land on the same pixels
  const l = `linear-gradient(transparent calc(50% - ${h / 2}px), #000 0 calc(50% + ${h / 2}px), transparent 0)`;
  const at = meter ? `var(--p) * (100% - ${w}px)` : `50% - ${w / 2}px`;
  const src = `data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}`; keep(src);
  return `url("${src}") ${meter ? 'calc(var(--p) * 100%)' : '50%'} 50% / ${w}px ${30 * k}px no-repeat, ${l} 0 50% / calc(${at} + 1px) ${30 * k}px no-repeat, ${l} 100% 50% / calc(100% - (${at}) - ${w - 1}px) ${30 * k}px no-repeat`;
}

/** the five themes' colours, shared with the menus of the buttons */
export const palette = css`
  .glass { --t: #f4f1ec; --m: #a39d95; --c1: var(--curio-accent, #ee9b5d); --c2: var(--curio-accent2, #5b9cf0); }
  .aurora { --t: #eef5f6; --m: #93a6ab; --c1: #7af0d0; --c2: #6fc8ff; --c3: #b68bff; }
  .pulse { --t: var(--primary-text-color, #f2f2f2); --m: var(--secondary-text-color, #9a9a9f); --c1: var(--curio-accent, #e8874a); --c2: var(--c1); }
  .instrument { --t: #e9e6df; --m: #9a978f; --c1: var(--curio-accent, var(--curio-led, #f0b04f)); --c2: var(--c1); }
  .thermal { --t: #fbeee4; --m: #c4a99a; --c1: var(--curio-accent, #ffb02e); --c2: #e2432a; --f: 'Share Tech Mono', 'JetBrains Mono', ui-monospace, monospace; --ramp: #2a1058, #7a1a9a 20%, #c0267a 40%, #e2432a 60%, #ff9a1f 80%, #fff3b0; }
  .own.thermal { --ramp: color-mix(in srgb, var(--c1) 22%, transparent), var(--c1) 60%, var(--c2) 85%, color-mix(in srgb, var(--c2) 45%, #fff); }
  /* the separator lies straight on the dashboard, so on a light one its text must be dark */
  .lt { --t: var(--primary-text-color, #212121); --m: var(--secondary-text-color, #727272); }
  /* inside a card's light version the text is the card's own; a line that chose light or dark itself keeps its own colours */
  .in.lt { --t: var(--cc-text); --m: var(--cc-muted); }
  .lt.sch { --t: #212121; --m: #727272; }
  .sch.pulse:not(.lt) { --t: #f2f2f2; --m: #9a9a9f; }
`;

export const lineCss = css`
  :host { display: block; container-type: inline-size; }
  * { box-sizing: border-box; }
  .s { --f: var(--curio-font, Inter, 'SF Pro Display', 'Segoe UI Variable', 'Segoe UI', Roboto, system-ui, sans-serif); --c3: var(--c2); --a: var(--c1); --r: 99px; --box: 24px; --p: 0.5;
    --up: 30%; --dn: 75%; position: relative; overflow-x: clip; font-family: var(--f); color: var(--t); padding: var(--pt, 6px) 0 var(--pb, 6px); border-radius: 10px; }
  .act { cursor: pointer; -webkit-tap-highlight-color: transparent; outline: none; }
  .act:focus-visible, .vals button:focus-visible { outline: 2px solid var(--a); outline-offset: 2px; }
  @media (hover: hover) { .act:hover .ti { filter: brightness(1.2); } }
  ${palette}
  /* in a card of another theme the text follows that card, so it can be read on its background */
  .mix.mix { --t: var(--cc-text); --m: var(--cc-muted); }
  .lt.aurora:not(.own) { --c1: #0d8f73; --c2: #1f78bd; --c3: #7448d0; }

  .row { display: flex; align-items: center; gap: 12px; min-height: 24px; }
  .tt { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 0 1 auto; padding-inline: 4px 0; } .right .tt { padding-inline: 0 4px; } .in .tt { padding-inline: 2px 0; }
  .tt :is(ha-icon, ha-state-icon) { --mdc-icon-size: 20px; width: 20px; height: 20px; flex: none; color: var(--a); display: grid; place-items: center; } .fs .tt :is(ha-icon, ha-state-icon) { --mdc-icon-size: calc(var(--fs) * 1.05); width: calc(var(--fs) * 1.05); height: calc(var(--fs) * 1.05); }
  .tx { min-width: 0; }
  .ti { min-width: 0; font-size: 20px; font-weight: 500; letter-spacing: -0.01em; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* long text that glides: only the side with hidden text fades (as on the card) */
  .mq { display: inline; }
  .scroll { text-overflow: clip; text-align: left !important; --cc-fr: 14px;
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 var(--cc-fl, 0px), #000 calc(100% - var(--cc-fr)), transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0, #000 var(--cc-fl, 0px), #000 calc(100% - var(--cc-fr)), transparent 100%); }
  .scroll > .mq { display: inline-block; will-change: transform; }
  /* a gliding Nordlys title carries its colours on the moving text */
  .aurora .ti.scroll { background: none; color: inherit; } .aurora .ti.scroll > .mq { background: linear-gradient(90deg, var(--c1), var(--c2), var(--c3)); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .in.own .ti.scroll > .mq { background: none; color: var(--c1); }
  .st { font-size: 12.5px; line-height: 1.35; color: var(--m); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .right:not(.meter) .st { text-align: right; } .center:not(.meter) .st { text-align: center; }
  .aurora .ti { font-size: 21px; font-weight: 300; letter-spacing: 0.06em; background: linear-gradient(90deg, var(--c1), var(--c2), var(--c3)); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .instrument .ti, .thermal .ti { font-size: 14px; text-transform: uppercase; letter-spacing: 0.32em; } .thermal .ti { letter-spacing: 0.3em; font-weight: 400; }
  .in.own .ti { color: var(--c1); background: none; }

  .L { position: relative; height: var(--box); flex: 1 1 24px; min-width: 24px; } .meter .L { height: 20px; margin-top: 3px; }
  /* taller than the line, so a fade at the ends also covers the light above it */
  .w { position: absolute; inset: -30px 0; width: var(--len, 100%); pointer-events: none; }
  :is(.line, .meter).center .w { margin-inline: auto; } :is(.line, .meter).right .w, .L.l .w { margin-left: auto; }
  .w * { position: absolute; }
  .w.fade { -webkit-mask: linear-gradient(90deg, transparent, #000 16% 84%, transparent); mask: linear-gradient(90deg, transparent, #000 16% 84%, transparent); }
  .heading .w.fade { -webkit-mask: linear-gradient(90deg, #000 45%, transparent); mask: linear-gradient(90deg, #000 45%, transparent); }
  .heading .L.l .w.fade { -webkit-mask: linear-gradient(270deg, #000 45%, transparent); mask: linear-gradient(270deg, #000 45%, transparent); }
  .ln { left: 0; right: 0; top: calc(50% - var(--h) / 2); height: var(--h); border-radius: var(--r); }
  .ink { inset: 30px 0; transition: clip-path 0.7s cubic-bezier(0.3, 0.9, 0.4, 1); }
  /* a title to the right or in the middle: the line starts at the title. The heat is hottest there */
  .L.l .ink { transform: scaleX(-1); } .thermal .L.l .ink { transform: none; } .center.heading.thermal .L:not(.l) .ink { transform: scaleX(-1); }
  .meter .ink { clip-path: inset(-30px calc(100% - var(--p) * 100%) -30px -30px); }
  .tr { display: none; background: color-mix(in srgb, var(--t) 13%, transparent); } .meter .tr { display: block; }
  .quiet .base { opacity: 0.6; }
  .glow { left: 0; right: 0; top: 50%; height: 14px; opacity: calc(var(--g) * 0.5); }
  .marks::before, .marks::after { content: ''; position: absolute; width: calc(var(--h) + 5px); height: calc(var(--h) + 5px); top: calc(50% - (var(--h) + 5px) / 2); border-radius: 50%; background: var(--c1); z-index: 1; } .marks::before { left: 0; } .marks::after { right: 0; background: var(--c3); }
  :is(.thermal, .instrument) :is(.marks::before, .marks::after) { width: 1.5px; height: calc(var(--h) + 12px); top: calc(50% - (var(--h) + 12px) / 2); border-radius: 0; background: var(--t); }
  .thermal .marks::before, .instrument .marks::before, .thermal .marks::after, .instrument .marks::after { width: 1.5px; height: calc(var(--h) + 12px); top: calc(50% - (var(--h) + 12px) / 2); border-radius: 0; background: var(--t); }

  /* what moves */
  .fx { inset: 0; opacity: var(--st, 1); overflow-x: clip; overflow-y: visible; transition: opacity 0.9s; } .clip { overflow: hidden; }
  .run, .halo, .prism { inset: 0; transform: translateX(-100%); will-change: transform; }
  .drift { left: 0; top: 0; bottom: 0; width: calc(100% + 640px); -webkit-mask: var(--tex) 0 100% / 640px 100% repeat-x; mask: var(--tex) 0 100% / 640px 100% repeat-x; }
  @keyframes drift { to { transform: translateX(-640px); } }
  .m-event .fx { opacity: 0; } .m-event.aurora .fx { opacity: 0.45; } :host([awake]) .m-event .fx { opacity: var(--st, 1); transition-duration: 0.25s; }
  .rest .fx { opacity: 0; } .rest.aurora .fx { opacity: 0.45; } .rev .fx { scale: -1 1; }
  :host([away]) .fx *, .rest .fx *, :host(:not([awake])) .m-event .fx * { animation-play-state: paused !important; }
  .burst { inset: 30px 0; }
  .burst i { left: calc(var(--x) - 45%); width: 90%; top: -22px; bottom: -22px; background: radial-gradient(50% 50%, #fff, var(--c1) 12%, color-mix(in srgb, var(--c2) 45%, transparent) 42%, transparent); }
  .burst u { left: 0; right: 0; top: calc(50% - var(--h) / 2 - 1px); height: calc(var(--h) + 2px); transform-origin: var(--x) 50%; border-radius: 9px; background: linear-gradient(90deg, transparent, #fff 12%, var(--c1) 40%, var(--c2) 60%, #fff 88%, transparent); }

  /* at a fraction of a pixel a repeated gradient shows its first row again below the last */
  .glow, .halo, .prism { background-repeat: no-repeat !important; }
  /* glass: a gleam runs through the edge and breaks into colours */
  .glass .base { background: linear-gradient(color-mix(in srgb, #fff 45%, transparent), transparent 55%), linear-gradient(90deg, var(--c1), color-mix(in srgb, var(--t) 24%, transparent) 40% 60%, var(--c2)); }
  .glass .glow { background: radial-gradient(28% 100% at 24% 0, var(--c1), transparent), radial-gradient(28% 100% at 76% 0, var(--c2), transparent); }
  .glass .fx { inset: -30px 0; -webkit-mask: linear-gradient(90deg, transparent, #000 9% 91%, transparent); mask: linear-gradient(90deg, transparent, #000 9% 91%, transparent); }
  .glass .halo { inset: 30px 0; opacity: 0.7; background: radial-gradient(16% 50% at 50% 50%, #ffffff70, transparent); animation: sweep 7s cubic-bezier(0.45, 0, 0.4, 1) infinite; }
  .glass .run { background: linear-gradient(90deg, transparent 30%, #ffffff66 44%, #fff 50%, #ffffff66 56%, transparent 70%); animation: sweep 7s cubic-bezier(0.45, 0, 0.4, 1) infinite; }
  .glass .prism { top: 50%; bottom: auto; height: 17px; opacity: 0.65; background: radial-gradient(3.6% 100% at 42.5% 0, #ff5a4e, transparent), radial-gradient(3.6% 100% at 45.5% 0, #ffb53d, transparent), radial-gradient(3.6% 100% at 48.5% 0, #7dff8a, transparent), radial-gradient(3.6% 100% at 51.5% 0, #46d4ff, transparent), radial-gradient(3.6% 100% at 54.5% 0, #6b7bff, transparent), radial-gradient(3.6% 100% at 57% 0, #c76bff, transparent); animation: sweep 7s cubic-bezier(0.45, 0, 0.4, 1) 0.12s infinite; }
  @keyframes sweep { 0% { transform: translateX(-75%); } 70%, to { transform: translateX(75%); } }

  /* aurora: a curtain of light stands on the line and sways */
  .aurora .base { background: linear-gradient(90deg, var(--c1), var(--c2) 50%, var(--c3)); }
  .aurora .glow { background: linear-gradient(90deg, var(--c1), var(--c2), var(--c3)); -webkit-mask: radial-gradient(58% 100% at 50% 0, #000 40%, transparent); mask: radial-gradient(58% 100% at 50% 0, #000 40%, transparent); opacity: calc(var(--g) * 0.25); }
  .aurora .veil { left: 0; right: 0; bottom: 50%; height: 36px; transform-origin: 50% 100%; will-change: transform; -webkit-mask: linear-gradient(90deg, transparent min(12px, 8%), #000 max(6%, min(36px, 28%)) calc(100% - max(6%, min(36px, 28%))), transparent calc(100% - min(12px, 8%))); mask: linear-gradient(90deg, transparent min(12px, 8%), #000 max(6%, min(36px, 28%)) calc(100% - max(6%, min(36px, 28%))), transparent calc(100% - min(12px, 8%))); }
  .aurora .drift { background: linear-gradient(0deg, #ffffff59, transparent 34%), linear-gradient(90deg, var(--c1), var(--c2) 33%, var(--c3) 66%, var(--c1)) 0 0 / 640px 100%; } .lt.aurora .drift { background: linear-gradient(90deg, var(--c1), var(--c2) 33%, var(--c3) 66%, var(--c1)) 0 0 / 640px 100%; }
  .aurora .v1 { animation: sway 7s ease-in-out infinite alternate; } .aurora .v2 { animation: sway 11s ease-in-out -4s infinite alternate-reverse; } .aurora .v1 .drift { animation: drift 46s linear infinite; } .aurora .v2 .drift { animation: drift 31s linear infinite reverse; }
  @keyframes sway { 0% { transform: scaleY(0.55); } 45% { transform: scaleY(1); } 70% { transform: scaleY(0.72); } to { transform: scaleY(1.08); } }
  .m-none.aurora .fx { opacity: calc(var(--g) * 0.7); } .m-none.aurora :is(.veil, .drift) { animation: none; } .meter.aurora .veil { height: 24px; } .in.aurora .veil { height: 22px; }

  /* pulse: a heartbeat runs along the line */
  .trace { inset: 0; -webkit-mask: var(--beat); mask: var(--beat); }
  .pulse .base { --lo: color-mix(in srgb, var(--c1) 26%, color-mix(in srgb, var(--t) 17%, transparent)); --lo2: color-mix(in srgb, var(--c2) 26%, color-mix(in srgb, var(--t) 17%, transparent)); inset: 0; background: linear-gradient(90deg, var(--lo), var(--lo) calc(50% - 60px), var(--c1) calc(50% - 18px), var(--c2) calc(50% + 18px), var(--lo2) calc(50% + 60px)); }
  .pulse .glow { top: 0; height: 100%; left: calc(50% - 60px); right: auto; width: 120px; background: radial-gradient(50% 50%, var(--c1), transparent); opacity: calc(var(--g) * 0.4); }
  .pulse .run { background: linear-gradient(90deg, transparent 22%, var(--c1) 44%, #fff 50%, transparent 50.5%); animation: beat 4.2s linear infinite; } .lt.pulse .run { background: linear-gradient(90deg, transparent 22%, var(--c1) 50%, transparent 50.5%); }
  .pulse .flash { left: calc(50% - 75px); width: 150px; top: 0; bottom: 0; background: radial-gradient(50% 50%, var(--c1), transparent); opacity: 0; will-change: opacity; animation: flash 4.2s linear infinite; }
  @keyframes beat { 0% { transform: translateX(-52%); } 78%, to { transform: translateX(78%); } }
  @keyframes flash { 0%, 27% { opacity: 0; } 33% { opacity: 0.6; } 60%, to { opacity: 0; } }
  /* running the other way the beat keeps its shape, so only the light turns */
  .rev.pulse .fx { scale: none; } .rev.pulse :is(.run, .flash) { animation-direction: reverse; } .rev.pulse .run { background: linear-gradient(90deg, transparent 49.5%, #fff 50%, var(--c1) 56%, transparent 78%); }
  /* no room for a beat beside a long title: a plain line */
  .L { container: line / inline-size; }
  @container line (max-width: 60px) { .heading .trace { -webkit-mask: linear-gradient(transparent calc(50% - var(--h) / 2), #000 0 calc(50% + var(--h) / 2), transparent 0); mask: linear-gradient(transparent calc(50% - var(--h) / 2), #000 0 calc(50% + var(--h) / 2), transparent 0); } .pulse.heading :is(.glow, .flash) { display: none; } }
  /* in a meter the beat sits where the number is */
  .pulse.lvl { --at: calc(var(--p) * (100% - 72px) + 36px); }
  .pulse.lvl .base { background: linear-gradient(90deg, var(--c1), var(--c2)); } .pulse.lvl .glow { left: calc(var(--at) - 60px); } .pulse.lvl .flash { left: calc(var(--at) - 75px); }

  /* instrument: an engraved scale. The needle shows only when it has something to show */
  .instrument .base { background: #060607; box-shadow: 0 0 0 1px color-mix(in srgb, var(--t) 15%, transparent), 0 1px 0 1px color-mix(in srgb, var(--t) 18%, transparent); } .instrument.quiet .base { opacity: 1; }
  .instrument .ticks { --tick: color-mix(in srgb, var(--t) 36%, transparent); --big: color-mix(in srgb, var(--c1) calc(20% + var(--g) * 80%), var(--tick)); left: 0; right: 0; top: calc(50% + var(--h) / 2 + 3px); height: 9px; background: repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), var(--big) 0 calc(var(--pxo) + var(--px2)), transparent 0 calc(var(--px10) * 6)) 0 0 / var(--pxall) 9px no-repeat, repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), var(--tick) 0 calc(var(--pxo) + var(--px1)), transparent 0 var(--px10)) 0 0 / var(--pxall) 5px no-repeat; }
  /* with two colours of your own the big marks go from the one to the other, and the needle has the colour of the place it points at */
  .duo.instrument .ticks { --big: transparent; } .duo.instrument .ticks::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, color-mix(in srgb, var(--c1) calc(20% + var(--g) * 80%), var(--tick)), color-mix(in srgb, var(--c2) calc(20% + var(--g) * 80%), var(--tick))); -webkit-mask: repeating-linear-gradient(90deg, transparent 0 var(--pxo), #000 0 calc(var(--pxo) + var(--px2)), transparent 0 calc(var(--px10) * 6)) 0 0 / var(--pxall) 100% no-repeat; mask: repeating-linear-gradient(90deg, transparent 0 var(--pxo), #000 0 calc(var(--pxo) + var(--px2)), transparent 0 calc(var(--px10) * 6)) 0 0 / var(--pxall) 100% no-repeat; }
  .duo.lvl.instrument .fx { --c1: var(--at); }
  .instrument .tm { left: 0; right: 0; top: calc(50% + var(--h) / 2 + 3px); height: 9px; overflow: hidden; -webkit-mask: repeating-linear-gradient(90deg, transparent 0 var(--pxo), #000 0 calc(var(--pxo) + var(--px2)), transparent 0 var(--px10)) 0 0 / var(--pxall) 100% no-repeat; mask: repeating-linear-gradient(90deg, transparent 0 var(--pxo), #000 0 calc(var(--pxo) + var(--px2)), transparent 0 var(--px10)) 0 0 / var(--pxall) 100% no-repeat; }
  .instrument :is(.lit, .ndl) { inset: 0; will-change: transform; }
  .instrument .lit::before { content: ''; position: absolute; left: -46px; width: 92px; top: 0; bottom: 0; background: radial-gradient(50% 200%, var(--c1), transparent); }
  .instrument .ndl::before { content: ''; position: absolute; left: -1px; width: 2.5px; border-radius: 2px; top: 1px; bottom: 1px; background: var(--c1); box-shadow: 0 0 calc(var(--g) * 12px) var(--c1); }
  .instrument .ndl::after { content: ''; position: absolute; left: -26px; width: 52px; top: 0; bottom: 0; background: radial-gradient(50% 50%, var(--c1), transparent); opacity: calc(var(--g) * 0.35); }
  .instrument:not(.lvl) :is(.ndl, .lit) { animation: needle 16s cubic-bezier(0.5, 0, 0.3, 1) infinite; }
  .instrument.m-none:not(.lvl) .fx { display: none; }
  @keyframes needle { 0%, 4% { transform: translateX(12%); } 22%, 27% { transform: translateX(63%); } 40%, 44% { transform: translateX(38%); } 64%, 69% { transform: translateX(90%); } 84%, 88% { transform: translateX(47%); } to { transform: translateX(12%); } }
  .instrument.lvl .ink { clip-path: none; } .instrument.lvl :is(.ndl, .lit) { transform: translateX(calc(var(--p) * 100%)); transition: transform 0.9s cubic-bezier(0.3, 1.5, 0.5, 1); } .instrument.lvl .fx { opacity: 1; overflow: visible; scale: none; }
  .instrument.lvl:not(.m-none) .ndl::before { animation: tremble 1.7s ease-in-out infinite alternate; }
  @keyframes tremble { 0% { transform: translateX(-1px); } 30% { transform: translateX(2px); } 60% { transform: none; } to { transform: translateX(-2px); } }

  /* thermal: the heat wanders, small flames lick up and embers rise */
  .thermal .base, .thermal .glow { background: linear-gradient(90deg, var(--ramp)); } .thermal .glow { -webkit-mask: radial-gradient(58% 100% at 50% 0, #000, transparent); mask: radial-gradient(58% 100% at 50% 0, #000, transparent); opacity: calc(var(--g) * 0.45); }
  .thermal .run { background: radial-gradient(14% 400% at 50% 50%, #fff6cf, color-mix(in srgb, var(--c1) 70%, transparent) 45%, transparent); animation: wander 11s ease-in-out infinite alternate; } .thermal .r2 { background: radial-gradient(9% 400% at 50% 50%, #ffe39a, color-mix(in srgb, var(--c2) 60%, transparent) 50%, transparent); animation: wander 17s ease-in-out -6s infinite alternate-reverse; }
  @keyframes wander { 0% { transform: translateX(-46%); } 30% { transform: translateX(-6%); } 55% { transform: translateX(-24%); } to { transform: translateX(46%); } }
  .thermal .fl { left: 0; right: 0; bottom: calc(50% - 1px); height: 24px; transform-origin: 50% 100%; will-change: transform; -webkit-mask: linear-gradient(90deg, transparent, #000 25%); mask: linear-gradient(90deg, transparent, #000 25%); }
  .thermal .drift { background: linear-gradient(0deg, #ffe896, var(--c1) 13%, #ff6a1f 32%, var(--c2) 64%); } .own.thermal .drift { background: linear-gradient(0deg, color-mix(in srgb, var(--c1) 45%, #fff), var(--c1) 26%, var(--c2)); }
  .thermal .f1 { animation: lick 1.9s ease-in-out infinite alternate; } .thermal .f2 { animation: lick 2.7s ease-in-out -1s infinite alternate-reverse; } .thermal .f1 .drift { animation: drift 24s linear infinite; } .thermal .f2 .drift { animation: drift 17s linear infinite reverse; }
  @keyframes lick { 0% { transform: scaleY(0.55); } 30% { transform: scaleY(0.95); } 60% { transform: scaleY(0.7); } to { transform: scaleY(1.1); } }
  .thermal .em { width: 3.5px; height: 3.5px; border-radius: 50%; background: color-mix(in srgb, var(--c1) 70%, #ffe39a); bottom: 50%; opacity: 0; will-change: transform, opacity; animation: ember 4s ease-out infinite; }
  @keyframes ember { 0% { transform: translate(0, 0); opacity: 0; } 12% { opacity: 1; } 55% { transform: translate(-4px, -14px) scale(0.8); } to { transform: translate(8px, -28px) scale(0.3); opacity: 0; } }

  /* the day: night, dawn, day, dusk and night, with the sun or the moon where the clock is */
  .day .base, .day .glow { background: linear-gradient(90deg, #27336b, #3b3f86 calc(var(--up) - 9%), #e8748a var(--up), #ffbe6b calc(var(--up) + 5%), #ffe9b0 calc((var(--up) + var(--dn)) / 2), #ffc56e calc(var(--dn) - 5%), #f0657c var(--dn), #4a3f8c calc(var(--dn) + 9%), #27336b); }
  .day .glow { -webkit-mask: linear-gradient(#000, transparent); mask: linear-gradient(#000, transparent); opacity: calc(var(--g) * 0.35); } .day.pulse .glow { display: none; }
  .day .ink { clip-path: none !important; } .day :is(.tr, .ndl, .tm) { display: none; } .day.m-always .fx, .day.m-number .fx { opacity: calc(var(--st) * 0.6); }
  .bead { inset: 0; transform: translateX(calc(var(--p) * 100%)); transition: transform 0.5s ease-out; }
  .bead::before { content: ''; position: absolute; left: -8px; width: 16px; height: 16px; top: calc(50% - 8px); border-radius: 50%; background: radial-gradient(circle at 40% 35%, #fff, #ffe08a 60%, #ffb547); box-shadow: 0 0 calc(4px + var(--g) * 16px) calc(var(--g) * 4px) #ffc35c99; }
  .bead::after { content: ''; position: absolute; left: -60px; width: 120px; top: -14px; bottom: -14px; background: radial-gradient(50% 50%, #ffd27a, transparent); opacity: calc(var(--g) * 0.6); }
  .night .bead::before { background: radial-gradient(circle at 70% 32%, transparent 44%, #eef1ff 50%); box-shadow: none; } .night .bead::after { background: radial-gradient(50% 50%, #9fb0ff, transparent); } .lt.night .bead::before { background: radial-gradient(circle at 70% 32%, transparent 44%, #5a669c 50%); }

  /* title and values over a meter */
  .meter .row { flex-wrap: wrap; gap: 6px 12px; } .meter .tt { max-width: 100%; } .meter .sp { flex: 1 1 0; } .meter.right .row { flex-direction: row-reverse; } .meter.right .vals { margin-left: 0; margin-right: auto; }
  .meter.center .row { justify-content: center; } .meter.center .sp { display: none; } .meter.center .vals { margin: 0; }
  /* a meter that follows a number. --e: the place of the value. --z: nothing is lit at zero. The soft light fades out before the value */
  .un { inset: 30px 0; } .lvl { --mv: 0.8s cubic-bezier(0.3, 0.9, 0.4, 1); --z: min(1, var(--p) * 60); --e: calc(var(--p) * 100%); --hot: #fff; }
  .lvl.lvl .ink { clip-path: none; }
  .soft { inset: -30px 0; --cut: linear-gradient(90deg, #000 max(30%, calc(100% - var(--fade, 90px))), transparent) 0 0 / var(--e) 100% no-repeat; -webkit-mask: var(--cut); mask: var(--cut); clip-path: inset(0 calc(100% - var(--e) - 2px) 0 0); transition: -webkit-mask-size var(--mv), mask-size var(--mv), clip-path var(--mv); }
  .lvl:not(.pulse) .soft, .tip { opacity: var(--z); }
  .lvl.aurora .base { clip-path: inset(0 calc(100% - var(--e)) 0 0 round var(--r)); transition: clip-path var(--mv); }
  .tip { inset: 30px 0; transform: translateX(var(--e)); transition: transform var(--mv), opacity 0.4s; }
  :host([away]) .lvl .w * { animation-play-state: paused !important; } :host(:not([awake])) .m-event :is(.rays, .tip, .hbeat) * { animation: none; }

  /* glass and thermal: fine lines along a hairline. They are lit up to the value, and a gleam runs towards it */
  .scale { left: 0; right: 0; }
  .lvl:is(.glass, .thermal) .tr { border-radius: 0; background: color-mix(in srgb, var(--t) 17%, transparent); } .scale.on { opacity: var(--z); transition: clip-path var(--mv); }
  .lvl:is(.glass, .thermal) .tr::before { content: ''; position: absolute; left: 0; right: 0; }
  .lvl.quiet:is(.glass, .thermal) .ink { opacity: 0.7; }
  .gleam { top: 0; bottom: 0; left: -80px; width: calc(var(--e) + 80px); opacity: var(--st); background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--shine) 16%, transparent) 14px, color-mix(in srgb, var(--shine) 60%, transparent) 28px, var(--shine) 40px, color-mix(in srgb, var(--shine) 60%, transparent) 52px, color-mix(in srgb, var(--shine) 16%, transparent) 66px, transparent 80px) 0 0 / 80px 100% no-repeat; }
  .lvl:not(.m-none, .rest) .gleam { animation: gleam 5s linear infinite; } .lvl.rev :is(.gleam, .tip u) { animation-direction: reverse; }
  :host(:not([awake])) .m-event .gleam { animation: none; }
  @keyframes gleam { to { transform: translateX(100%); } }

  /* glass: lines cut in the glass catch the light. The long, bright one is the value. It leans, so there is room for it at the end */
  .lvl.glass { --e: calc(var(--p) * (100% - 9px)); --e2: calc(var(--e) + max(0px, (var(--p) - 0.97) * 300px)); --y: calc(50% + 8px); --cb: var(--c1); --wh: #fff; --ww: 60%; --shine: #fff; } .lvl.own.glass { --cb: var(--c2); }
  .lvl.glass.lt { --wh: #000; --ww: 25%; --shine: color-mix(in srgb, var(--cb) 62%, #000); }
  .lvl.glass .tr { top: calc(var(--y) - var(--k) * 0.5px); height: calc(var(--k) * 1px); } .lvl.glass .tr::before { bottom: calc(var(--k) * 0.5px - 1px); height: 18px; background: color-mix(in srgb, var(--t) 21%, transparent); -webkit-mask: var(--sc0) 0 100% / calc(var(--px5) * 8) 18px repeat-x; mask: var(--sc0) 0 100% / calc(var(--px5) * 8) 18px repeat-x; clip-path: polygon(calc(var(--e2) + 7.5px) 0, 200% 0, 200% 100%, var(--e2) 100%); transition: clip-path var(--mv); }
  .lvl.glass .base { top: calc(var(--y) - var(--k) * 0.65px); height: calc(var(--k) * 1.3px); border-radius: 0; opacity: var(--z); background: linear-gradient(90deg, color-mix(in srgb, var(--c1) 55%, transparent), color-mix(in srgb, var(--cb) calc(100% - var(--ww)), var(--wh))) 0 0 / var(--e2) 100% no-repeat; transition: clip-path var(--mv), background-size var(--mv); }
  .glass .scale.on { top: calc(var(--y) - 17px); height: 18px; -webkit-mask: var(--sc) 0 100% / calc(var(--px5) * 8) 18px repeat-x; mask: var(--sc) 0 100% / calc(var(--px5) * 8) 18px repeat-x; clip-path: polygon(0 0, calc(var(--e) + 7px) 0, calc(var(--e) - 0.5px) 100%, 0 100%); }
  .glass .fill { left: 0; top: 0; bottom: 0; width: calc(var(--e) + 10px); transition: width var(--mv); background: linear-gradient(90deg, color-mix(in srgb, color-mix(in srgb, color-mix(in srgb, var(--cb) 26%, var(--c1)) calc(100% - var(--ww) * 0.26), var(--wh)) 26%, transparent) 0, color-mix(in srgb, color-mix(in srgb, color-mix(in srgb, var(--cb) 42%, var(--c1)) calc(100% - var(--ww) * 0.42), var(--wh)) 42%, transparent) calc((100% - 10px) * 0.5), color-mix(in srgb, color-mix(in srgb, color-mix(in srgb, var(--cb) 65%, var(--c1)) calc(100% - var(--ww) * 0.65), var(--wh)) 65%, transparent) calc((100% - 10px) * 0.75), color-mix(in srgb, color-mix(in srgb, color-mix(in srgb, var(--cb) 100%, var(--c1)) calc(100% - var(--ww) * 1), var(--wh)) 100%, transparent) calc(100% - 10px)); }
  .glass .tip i { left: -48px; width: 96px; top: calc(50% - 20px); height: 40px; background: radial-gradient(50% 50%, var(--cb), color-mix(in srgb, var(--cb) 50%, transparent) 30%, color-mix(in srgb, var(--cb) 16%, transparent) 60%, transparent); opacity: calc(var(--g) * 0.6); }
  .glass .tip u { left: calc(var(--k) * -0.8px); width: calc(var(--k) * 1.6px); top: calc(50% - 11px); height: 19.5px; background: var(--shine); transform-origin: 0 100%; transform: skewX(-24deg); }
  .lvl.glass:not(.m-none, .rest) .tip u { animation: shimmer 5s linear infinite; }
  @keyframes shimmer { 0%, 78% { transform: skewX(-24deg); } 90% { transform: skewX(-24deg) scaleY(1.09); } to { transform: skewX(-24deg); } }
  .lvl.glass .marks::before, .lvl.glass .marks::after { top: calc(var(--y) - (var(--h) + 5px) / 2); }

  /* thermal: a thermometer lying down. The scale has the colours of heat, and an arrow points at the value */
  .lvl.thermal { --shine: #ffffff73; --y: calc(50% - 2px); } .lvl.thermal:not(.own) { --ramp: #5a2a9a, #9a28a8, #cc2f7c, #e8482c, #ff9a1f, #ffe08a; } .lvl.thermal.own { --ramp: var(--c1), var(--c2); }
  .lvl.thermal.lt { --shine: #00000073; } .lvl.thermal.lt:not(.own) { --ramp: #3a1a78, #7a1a9a, #c0267a, #dd3a28, #ee6a10, #f08400; }
  .lvl.thermal .tr { top: calc(var(--y) - var(--k) * 0.6px); height: calc(var(--k) * 1.2px); } .lvl.thermal .tr::before { top: calc(var(--k) * 0.6px + 3.5px); height: 10px; background: color-mix(in srgb, var(--t) 30%, transparent); -webkit-mask: var(--sc0); mask: var(--sc0); }
  .lvl.thermal .base { top: calc(var(--y) - var(--k) * 1px); height: calc(var(--k) * 2px); border-radius: 0; opacity: var(--z); background: linear-gradient(90deg, var(--ramp)); clip-path: inset(0 calc(100% - var(--e)) 0 0); transition: clip-path var(--mv); }
  .thermal .scale.on { top: calc(var(--y) + 3.5px); height: 10px; -webkit-mask: var(--sc); mask: var(--sc); clip-path: inset(0 calc(100% - var(--e) - 0.5px) 0 0); }
  .thermal .fill { inset: 0; background: linear-gradient(90deg, var(--ramp)); }
  /* the arrow and its light show the colour of the place they stand at */
  .arrow { inset: 30px 0; opacity: var(--z); } .arrow::before, .arrow::after { content: ''; position: absolute; left: -44px; right: -44px; background: linear-gradient(90deg, var(--ramp)) 44px 0 / calc(100% - 88px) 100%; transition: -webkit-mask-position var(--mv), mask-position var(--mv); }
  .arrow::before { top: calc(50% - 20px); height: 40px; opacity: calc(var(--g) * 0.6); -webkit-mask: radial-gradient(50% 50%, #000, #00000080 30%, #00000029 60%, transparent) calc(var(--p) * 100%) 0 / 88px 100% no-repeat; mask: radial-gradient(50% 50%, #000, #00000080 30%, #00000029 60%, transparent) calc(var(--p) * 100%) 0 / 88px 100% no-repeat; }
  .arrow::after { left: 0; right: 0; top: calc(50% - 5px - 7.5px); height: 7.5px; --tri: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 15'%3E%3Cpath d='M0 0H16L8 15'/%3E%3C/svg%3E"); --ax: clamp(0%, calc(var(--p) * 100% + var(--p) * 8px - 4px), 100%); background: linear-gradient(color-mix(in srgb, #fff 35%, transparent) 0 0), linear-gradient(90deg, var(--ramp)); -webkit-mask: var(--tri) var(--ax) 0 / 8px 100% no-repeat; mask: var(--tri) var(--ax) 0 / 8px 100% no-repeat; } .lt .arrow::after { background: linear-gradient(90deg, var(--ramp)); }
  .lvl.thermal .marks::before, .lvl.thermal .marks::after { top: calc(var(--y) - (var(--h) + 12px) / 2); }

  /* aurora: a curtain of rays over the whole line. Up to the value it stands, after it it rests */
  .lvl.aurora { --fade: 40px; --ec: color-mix(in srgb, var(--c3) max(0%, calc(var(--p) * 200% - 100%)), color-mix(in srgb, var(--c2) min(100%, calc(var(--p) * 200%)), var(--c1))); }
  .lvl.aurora .tr::before { content: ''; position: absolute; left: 0; right: 0; bottom: 100%; height: 7px; background: linear-gradient(0deg, color-mix(in srgb, var(--t) 30%, transparent), color-mix(in srgb, var(--t) 12%, transparent)); -webkit-mask: var(--r1) 0 100% / 384px 100% repeat-x; mask: var(--r1) 0 100% / 384px 100% repeat-x; }
  .rays { left: 0; right: 0; bottom: calc(50% + var(--h) / 2 - 1px); height: 20px; clip-path: inset(0 calc(100% - var(--e)) 0 0); transition: clip-path var(--mv); }
  .rays > * { inset: 0; transform-origin: 50% 100%; background: linear-gradient(0deg, color-mix(in srgb, var(--hot) 60%, transparent), transparent 40%), linear-gradient(90deg, var(--c1), var(--c2) 50%, var(--c3)); -webkit-mask: var(--rx) 0 100% / 384px 100% repeat-x; mask: var(--rx) 0 100% / 384px 100% repeat-x; }
  .r1 { --rx: var(--r1); } .r2 { --rx: var(--r2); opacity: 0.55; }
  .aurora .tip u { left: -13px; width: 24px; height: 22px; bottom: calc(50% + var(--h) / 2 - 1px); transform-origin: 50% 100%; background: linear-gradient(0deg, var(--hot), var(--ec) 45%, transparent) 50% 0 / 2.5px 100% no-repeat, radial-gradient(50% 90% at 50% 100%, color-mix(in srgb, var(--ec) 50%, transparent), color-mix(in srgb, var(--ec) 14%, transparent) 50%, transparent); }
  .lvl.aurora.lt { --hot: color-mix(in srgb, var(--ec) 85%, #000); }
  .lvl.aurora:not(.m-none, .rest) .r1 { animation: ray1 6.5s ease-in-out infinite alternate; } .lvl.aurora:not(.m-none, .rest) .r2 { animation: ray2 4.7s ease-in-out infinite alternate; } .lvl.aurora:not(.m-none, .rest) .tip u { animation: ray3 5.3s ease-in-out infinite alternate; }
  @keyframes ray1 { 0% { opacity: 0.95; transform: scaleY(0.9); } to { opacity: 0.35; transform: none; } }
  @keyframes ray2 { 0% { opacity: 0.25; transform: none; } to { opacity: 0.95; transform: scaleY(0.86); } }
  @keyframes ray3 { 0% { transform: scaleY(0.88); } to { transform: none; } }

  /* the beat is the mark itself: it glides to a new value and fades out after itself */
  .lvl.pulse { --e: calc(var(--at) + 2px); --fade: 2px; --ec: color-mix(in srgb, var(--c2) calc(var(--p) * 100%), var(--c1)); }
  .lvl.pulse .trace { transition: -webkit-mask-size var(--mv), mask-size var(--mv); } .lvl.pulse :is(.glow, .flash) { transition: left var(--mv); }
  /* the beat itself. It lifts a little when the light reaches it */
  .hbeat { left: calc(var(--p) * (100% - 72px)); top: calc(50% - 15px); overflow: visible; transition: left var(--mv); }
  .hbeat * { position: static; } .hbeat path { fill: none; stroke: url(#hb); stroke-width: var(--h); stroke-linejoin: round; vector-effect: non-scaling-stroke; } .hbeat .rest { stroke: color-mix(in srgb, var(--t) 13%, transparent); }
  .hbeat stop { stop-color: var(--ec); } .hbeat g { transform-origin: 36px 15px; }
  .lvl.pulse:not(.m-none, .rest) .hbeat g { animation: thump 4.2s linear calc(var(--p) * 2.52s - 1.3s) infinite; } .lvl.pulse .flash { animation-delay: calc(var(--p) * 2.52s - 1.3s); }
  @keyframes thump { 0%, 27% { transform: scaleY(0.84); } 32% { transform: scaleY(1.34); } 38% { transform: scaleY(0.8); } 43% { transform: scaleY(1.12); } 50%, to { transform: scaleY(0.84); } }
  /* the scale is lit up to the needle */
  .lvl.instrument .lit::before { left: -140px; width: 142px; background: linear-gradient(90deg, transparent, var(--c1)); }

  .vals { margin-left: auto; display: flex; flex-wrap: wrap; gap: 4px 14px; max-width: 100%; min-width: 0; padding-inline: 4px; font-size: 13px; color: var(--m); font-variant-numeric: tabular-nums; }
  .vals > * { display: inline-flex; align-items: center; gap: 5px; min-width: 0; max-width: 100%; font: inherit; color: inherit; background: none; border: 0; padding: 0; border-radius: 4px; }
  .vals button { cursor: pointer; position: relative; -webkit-tap-highlight-color: transparent; } .vals button::after { content: ''; position: absolute; inset: -9px -4px; }
  @media (hover: hover) { .vals button:hover b { text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; } }
  .vals ha-icon, .vals ha-state-icon { --mdc-icon-size: 14px; width: 14px; height: 14px; flex: none; line-height: 0; display: grid; place-items: center; opacity: 0.8; }
  .vals b { min-width: 0; font-weight: 500; color: var(--t); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .instrument .vals { font-family: 'Curio Scale', 'Barlow Semi Condensed', 'DIN Condensed', 'Roboto Condensed', 'Arial Narrow', Inter, sans-serif; font-size: 17px; line-height: 1.2; padding-inline: 0 2px; }
  .instrument .vals b { font-weight: 400; color: color-mix(in srgb, var(--a) 58%, #fff); } .instrument.lt .vals b { color: var(--t); }
  .thermal .vals b { font-weight: 400; color: color-mix(in srgb, var(--a) 40%, var(--t)); }

  @container (max-width: 480px) {
    .row { gap: 10px; } .ti, .aurora .ti { font-size: 18px; } .instrument .ti, .thermal .ti { font-size: 13px; letter-spacing: 0.2em; } .vals { gap: 4px 11px; font-size: 12.5px; }
    .instrument.meter .row { gap: 6px 8px; } .instrument.meter .tt { gap: 7px; } .instrument.meter .ti { letter-spacing: 0.14em; }
    .instrument .vals { gap: 3px 10px; font-size: 15.5px; } .instrument .vals > * { gap: 3px; } .instrument .vals :is(ha-icon, ha-state-icon) { --mdc-icon-size: 12px; width: 12px; height: 12px; }
  }
  .fs .ti.ti { font-size: var(--fs); } .fs:is(.instrument, .thermal) .ti.ti { font-size: calc(var(--fs) * 0.7); }
  /* inside a card: under the card's own title in size, and following the card's size setting. --cc-ls: the size chosen for group headings */
  .in.in { --box: calc(20px * var(--cc-s, 1)); padding: 0; } .in .row { gap: 10px; min-height: calc(20px * var(--cc-s, 1)); }
  .in .ti { font-size: calc(14.5px * var(--cc-s, 1) * var(--cc-ls, 1)); } .in.aurora .ti { font-size: calc(15px * var(--cc-s, 1) * var(--cc-ls, 1)); font-weight: 400; letter-spacing: 0.04em; }
  .in.instrument .ti, .in.thermal .ti { font-size: calc(11.5px * var(--cc-s, 1) * var(--cc-ls, 1)); letter-spacing: 0.2em; }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
`;

/** the fine lines of a meter, 5 px apart: slanted and cut in glass, or a thermometer's scale. rest: for the part after the value, where the short ones are paler */
export function scaleTex(theme: 'glass' | 'thermal', k: number, rest = false): string {
  const step = onPixels(5);
  if (theme === 'thermal') {
    // upright lines: long for every ten, half for every five
    const row = (w: number, n: number, h: number, a = 1) => `repeating-linear-gradient(90deg, transparent 0 var(--pxo), rgb(0 0 0 / ${a}) 0 calc(var(--pxo) + ${onPixels(w * k)}px), transparent 0 ${step * n}px) 0 0 / var(--pxall) ${h}px no-repeat`;
    return `${row(1.6, 10, 10)}, ${row(1, 5, 7, rest ? 0.62 : 1)}, ${row(1, 1, 4, rest ? 0.62 : 1)}`;
  }
  const W = step * 8; let o = '';
  for (let i = -1; i < 8; i++) {
    const big = i === 0; const x = i * step + 3; const h = (big ? 12 : 7) * (0.7 + k * 0.3);
    o += `<path d='M${x} 17L${(x + h * 0.45).toFixed(2)} ${(17 - h).toFixed(2)}' stroke-width='${k.toFixed(2)}'${rest && !big ? " opacity='.62'" : ''}/>`;
  }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='18' viewBox='0 0 ${W} 18'><g stroke='#000'>${o}</g></svg>`).replace(/'/g, '%27')}")`;
}

/** a curtain of rays 4 px apart, 384 px wide before it repeats */
export function rayTex(seed: number): string {
  let o = '';
  for (let i = 0; i < 96; i++) {
    const n = Math.sin((i + 1) * 127.1 * seed) * 43758.5; const r = n - Math.floor(n); const w = (f: number) => 0.5 + 0.5 * Math.sin((i * 2 * Math.PI * f) / 96 + seed);
    const h = 6 + w(3) * w(5) * 13 + r * 6;
    o += `<rect x='${i * 4 + 1}' y='${(25 - h).toFixed(1)}' width='${(1.4 + r * 1.2).toFixed(1)}' height='${h.toFixed(1)}' opacity='${(0.55 + r * 0.45).toFixed(2)}' fill='url(#g)'/>`;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='384' height='25' viewBox='0 0 384 25' preserveAspectRatio='none'><defs><linearGradient id='g' x1='0' x2='0' y1='1' y2='0'><stop/><stop offset='.4' stop-opacity='.85'/><stop offset='1' stop-opacity='0'/></linearGradient><filter id='b' x='0' y='0' width='1' height='1'><feGaussianBlur stdDeviation='.55 0'/></filter></defs><g filter='url(#b)'>${o}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
}
