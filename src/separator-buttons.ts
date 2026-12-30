/* The separator's buttons: how each theme draws them, and how they and the line make room for each other.
   The line stays in one piece and is cut in the shape of the buttons, so its light passes behind them and comes out on the other side. */
import { css } from 'lit';
import { beat, plain } from './separator-style';
import { chevCss } from './menu';
import { rect } from './size';
import { onPixels } from './pixels';
import type { SeparatorConfig } from './separator';

const GAP = 8;
const LANE_GAP = 16;
/** the least there is to see of the line on each side of the buttons */
const SIDE = 24;
/** the heartbeat at a point of the line, in px. k: its size */
const beatAt = (h: number, x: number, k: number) => beat(h, k, true).replace(/calc\(var\(--p\) \* 100%\)/g, `${x - 36 * k}px`).replace(new RegExp(`var\\(--p\\) \\* \\(100% - ${72 * k}px\\)`, 'g'), `${x - 36 * k}px`);

/** names when there is room, then icons, then a row of their own, then a "···" with a menu for the last of them. While a button waits for its second
    press nothing moves about. All of it is measured at once, and only when something in the line or its width has changed */
export function fitButtons(s: HTMLElement, c: SeparatorConfig, armed: boolean) {
  const rows = [...s.querySelectorAll<HTMLElement>('.bs')];
  s.classList.remove('ico', 'stack', 'over', 'wrap', 'tight');
  const dots = s.querySelector<HTMLElement>('.bt.more'); const was = armed ? (s.dataset.gone ?? '').split(' ') : [];
  s.querySelectorAll<HTMLElement>('.bt').forEach((e) => e.classList.toggle('nfx', was.includes(e.dataset.b!))); if (dots) dots.hidden = !s.querySelector('.nfx');
  if (armed && s.dataset.fit) s.classList.add(...s.dataset.fit.split(' '));
  s.querySelectorAll<HTMLElement>('.w').forEach((w) => { w.style.clipPath = ''; for (const k of ['--fl', '--fr']) w.style.removeProperty(k); });
  if (!rows.length || !s.clientWidth) return;
  const has = (k: string) => s.classList.contains(k);
  const kidsOf = (bs: HTMLElement) => [...bs.querySelectorAll<HTMLElement>('.bt:not(.nfx, [hidden])')];
  // between two lanes there is more air than between two buttons
  const need = () => Math.max(...rows.map((bs) => { const kids = kidsOf(bs); return kids.reduce((a, k) => a + k.offsetWidth, 0) + GAP * (kids.length - 1) + (bs.classList.contains('lanes') ? 2 * LANE_GAP : 0); }));
  const W = s.clientWidth; const meter = has('meter'); const len = Math.max(20, Math.min(100, Number(c.length) || 100)) / 100;
  // the title's own width, also when it is cut short right now
  const tt = s.querySelector<HTMLElement>('.tt'); let tw = 0;
  if (tt) { const ic = tt.querySelector<HTMLElement>('ha-icon, ha-state-icon'); tw = Math.max(0, ...[...tt.querySelectorAll('.mq')].map((x) => rect(x).width)) + (ic ? ic.offsetWidth + 10 : 0) + 18; }
  const vw = meter ? [...(s.querySelector('.vals')?.children ?? [])].reduce((a, k) => a + (k as HTMLElement).offsetWidth + 14, 0) : 0;
  const side = tw + vw > 0; const mid = !meter && has('heading') && has('center');
  const own = meter ? W : (has('two') ? W / 2 : W) * len - 2 * SIDE;
  const beside = meter ? W - tw - vw - 24 : (mid ? (W - tw - 24) / 2 : W - tw - 12) * len - 2 * SIDE;
  if (!armed) {
    const add = (...k: string[]) => s.classList.add(...k);
    // the title on a row of its own, because it is wanted that way or because there is no room beside it
    const over = side && !!c.two_lines; if (over) add('stack', 'over');
    if (need() > (side && !over ? beside : own)) {
      add('ico');
      if (side && !over && need() > beside) { add('stack'); s.classList.remove('ico'); if (need() > own) add('ico'); }
      if (need() > own && dots) {
        // the last one on the longest row goes first. One with a menu of its own stays out, since a menu holds no other
        dots.hidden = false; const len = (bs: HTMLElement) => kidsOf(bs).reduce((a, k) => a + k.offsetWidth, 0);
        while (need() > own) { const go = [...rows].sort((a, b) => len(b) - len(a)).map((bs) => kidsOf(bs).filter((e) => !e.matches('.more'))).filter((l) => l.length > 1).map((l) => l.reverse().find((e) => !e.matches('[aria-haspopup]'))).find(Boolean); if (!go) break; go.classList.add('nfx'); }
        if (need() > own) add('wrap');
      } else if (need() > own) add('wrap');
    }
    s.dataset.gone = [...s.querySelectorAll<HTMLElement>('.nfx')].map((e) => e.dataset.b).join(' ');
    s.dataset.fit = ['ico', 'stack', 'over', 'wrap'].filter(has).join(' ');
  } else if (!has('wrap') && need() > (side && !has('stack') ? beside : own)) s.classList.add('tight');
  if (!meter) for (const bs of rows) cut(s, bs.parentElement!.querySelector<HTMLElement>('.w')!, kidsOf(bs));
}
/** cuts the line where its buttons are, and lets its ends and its light know */
function cut(s: HTMLElement, w: HTMLElement, kids: HTMLElement[]) {
  const has = (k: string) => s.classList.contains(k);
  const o = rect(w); const z = o.width / (w.offsetWidth || 1) || 1; const width = o.width / z;
  const rs = kids.map((k) => { const q = rect(k); const h = q.height / z; return { x: (q.left - o.left) / z, y: (q.top - o.top) / z, w: q.width / z, h, r: Math.min(h / 2, parseFloat(getComputedStyle(k).borderTopLeftRadius) || 0) }; });
  const n = (v: number) => v.toFixed(2);
  w.style.clipPath = `path(evenodd, "M-90 -20H${n(width + 90)}V${n(o.height / z + 20)}H-90Z ${rs.map(({ x, y, w: a, h, r }) => `M${n(x + r)} ${n(y)}h${n(a - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - a)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}Z`).join('')}")`;
  // the ends have faded in before the first button, and fade out after the last
  const from = Math.max(0, Math.min(...rs.map((q) => q.x))); const to = Math.max(0, width - Math.max(...rs.map((q) => q.x + q.w)));
  const far = has('heading') ? 0.55 : 0.16;
  w.style.setProperty('--fl', `${n(Math.min(width * far, from))}px`); w.style.setProperty('--fr', `${n(Math.min(width * far, to))}px`);
  // the lit marks of the instrument stand on the marks of the line, so the light starts at one of them
  const every = [...w.parentElement!.querySelectorAll<HTMLElement>('.bs .bt:not(.more)')];
  w.querySelectorAll<HTMLElement>('.spill').forEach((e, i) => { const q = rs[kids.indexOf(every[i])]; e.style.display = q ? '' : 'none'; if (!q) return; let l = Math.min(70, Math.max(0, q.x)); if (has('instrument')) l += (q.x - l) % onPixels(10); const r = Math.min(70, Math.max(0, width - q.x - q.w)); e.style.left = `${n(q.x - l)}px`; e.style.width = `${n(q.w + l + r)}px`; });
}

/** the heartbeat stands in the middle of the whole separator, title and all. Where a button or the title is in the way it is left
    out, never moved to one side. With the title in the middle there is one on each side of it, or none */
export function placeBeat(s: HTMLElement, small: boolean) {
  if (!s.classList.contains('pulse') || s.classList.contains('meter')) return;
  const ws = [...s.querySelectorAll<HTMLElement>('.w')]; const k = small ? 0.75 : 1;
  const all = [...ws, ...s.querySelectorAll('.tt')].map((e) => rect(e));
  const mid = (Math.min(...all.map((r) => r.left)) + Math.max(...all.map((r) => r.right))) / 2;
  const at = ws.map((w) => {
    const o = rect(w); const z = o.width / (w.offsetWidth || 1) || 1; const width = o.width / z;
    const x = ws.length > 1 ? width / 2 : (mid - o.left) / z; const half = 45 * k;
    const free = x >= half && x <= width - half && ![...w.parentElement!.querySelectorAll('.bt:not(.nfx, [hidden])')].some((b) => { const r = rect(b); return (r.left - o.left) / z < x + half && (r.right - o.left) / z > x - half; });
    return { w, width, x, free };
  });
  const show = at.every((q) => q.free);
  for (const { w, width, x: from } of at) {
    // a mirrored line is counted from the other end
    const x = !show ? -9999 : w.parentElement!.classList.contains('l') ? width - from : from;
    if (!width || (show && Math.abs(x - width / 2) < 0.5)) { for (const v of ['--bx', '--beat', '--fd']) w.style.removeProperty(v); continue; }
    w.style.setProperty('--bx', `${x.toFixed(2)}px`);
    const h = parseFloat(s.style.getPropertyValue('--h')) || 2;
    w.style.setProperty('--beat', show ? beatAt(h, x, k) : plain(h, k));
    // the flash comes when the light passes the beat
    w.style.setProperty('--fd', `${((((x / width + 0.02) / 1.3) * 0.78 - 0.312) * 4.2).toFixed(2)}s`);
  }
}

export const btnCss = css`
  ${chevCss}
  .hb .L:has(> .bs) { container: none; min-width: 0; height: auto; min-height: var(--box); display: flex; align-items: center; }
  .hb.heading .L:has(> .bs) { min-width: 80px; } .pulse { --bx: 50%; }
  .bs { position: relative; z-index: 1; display: flex; gap: 8px; width: var(--len, 100%); }
  .p-center { justify-content: center; } .p-left { justify-content: flex-start; padding-inline: clamp(24px, 9%, 90px); } .p-right { justify-content: flex-end; padding-inline: clamp(24px, 9%, 90px); } .p-spread { justify-content: space-evenly; }
  .hb.heading .bs { padding-inline: 24px; }
  .hb:is(.line, .meter).center .bs { margin-inline: auto; } :is(.hb.line.right, .hb .L.l) .bs { margin-left: auto; }
  .hb.meter .bs { width: auto; padding: 0; justify-content: flex-start; } .hb.meter .row { min-height: 32px; }
  .hb .w.fade { -webkit-mask: linear-gradient(90deg, transparent, #000 var(--fl, 16%) calc(100% - var(--fr, 16%)), transparent); mask: linear-gradient(90deg, transparent, #000 var(--fl, 16%) calc(100% - var(--fr, 16%)), transparent); }
  .hb.heading .w.fade { -webkit-mask: linear-gradient(90deg, #000 calc(100% - var(--fr, 55%)), transparent); mask: linear-gradient(90deg, #000 calc(100% - var(--fr, 55%)), transparent); }
  .hb.heading .L.l .w.fade { -webkit-mask: linear-gradient(270deg, #000 calc(100% - var(--fl, 55%)), transparent); mask: linear-gradient(270deg, #000 calc(100% - var(--fl, 55%)), transparent); }

  /* buttons with places of their own: three lanes. The middle one takes only its own room and the sides share the rest alike, so it stands
     in the middle of the line for as long as there is room, and is moved no further than it has to be */
  .bs.lanes { gap: 16px; padding-inline: clamp(24px, 9%, 90px); } .bg { display: flex; gap: 8px; flex: 1 1 0; min-width: max-content; } .g-center { flex-grow: 0; flex-basis: auto; justify-content: center; } .g-right { justify-content: flex-end; }
  .hb.meter .bs.lanes { flex: 1 1 auto; } .hb.meter .row:has(> .lanes) .sp { display: none; }
  .wrap .bs.lanes { gap: 8px; justify-content: center; } .wrap .bg { display: contents; }
  /* no room beside the title: the title on top, the line with its buttons below */
  .stack.heading .row { flex-direction: column; align-items: stretch; gap: 8px; } .stack.heading .L { flex: none; } .stack.heading .tt { max-width: 100%; }
  .stack.heading.right .tt { align-self: flex-end; order: -1; } .stack.heading.center .tt { align-self: center; } .stack.heading.center .L.l { display: none; }
  .stack.meter.center .bs { justify-content: center; } .stack.meter.right .bs { justify-content: flex-end; }
  .stack.two.heading .row { flex-flow: row wrap; gap: 8px 0; } .stack.two.heading .tt { flex: 1 0 100%; order: -1; justify-content: center; } .stack.two.heading .L.L { display: flex; flex: 1 1 40%; min-width: 0; }
  .stack.meter .bs, .hb.over.meter .bs.lanes { order: 5; flex: 1 0 100%; margin-bottom: 4px; }

  .bt { --q: var(--bt, var(--a)); position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 7px; flex: none; height: 32px; padding: 0 13px 0 10px; border-radius: 99px; border: 1px solid color-mix(in srgb, var(--t) 16%, transparent);
    background: color-mix(in srgb, var(--t) 7%, transparent); color: var(--t); font: 500 13.5px/1 var(--f); white-space: nowrap; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; transition: background-color .25s, border-color .25s, box-shadow .25s, transform .12s; }
  /* small to look at, large enough to hit */
  .bt::after { content: ''; position: absolute; inset: -7px -4px; }
  .bt :is(ha-icon, ha-state-icon) { --mdc-icon-size: 18px; width: 18px; height: 18px; flex: none; display: grid; place-items: center; line-height: 0; color: var(--bt, var(--m)); transition: color .25s; }
  :is(.glass, .aurora, .pulse) .bt span { translate: 0 1px; }
  .kb { position: absolute; inset: 0; width: 100%; opacity: 0; pointer-events: none; border: 0; padding: 0; } .s:has(> .kb:focus-visible) { outline: 2px solid var(--a); outline-offset: 2px; }
  .bt:active { transform: scale(.96); } .bt:focus-visible { outline: 2px solid var(--a); outline-offset: 2px; }
  @media (hover: hover) { .bt:not(.inert, :disabled):hover { border-color: color-mix(in srgb, var(--q) 60%, transparent); } }
  .bt.on { background: color-mix(in srgb, var(--q) 22%, transparent); border-color: color-mix(in srgb, var(--q) 60%, transparent); } .bt.on :is(ha-icon, ha-state-icon) { color: var(--q); }
  .bt.armed.armed { border-color: #ff8a5c; background: color-mix(in srgb, #ff7a45 26%, transparent); } .bt.armed :is(ha-icon, ha-state-icon) { color: #ff8a5c; }
  .bt span { min-width: 0; } .bt small { margin-left: 7px; font-size: 0.88em; font-weight: 400; opacity: 0.72; }
  .bt.b-text:not(.bare) { padding: 0 14px; } .bt.b-text:not(.bare) :is(ha-icon, ha-state-icon) { display: none; }
  .bt.bare.bare, :is(.b-icon, .ico .bt).bt.bt:not(.armed) { padding: 0; width: 34px; height: 34px; } :is(.b-icon, .ico .bt).bt:not(.armed) span { display: none; } :is(.b-icon, .ico .bt).bt.bt:not(.armed) :is(ha-icon, ha-state-icon) { display: grid; }
  :is(.b-icon, .ico .bt).bt.armed { height: 34px; padding: 0 11px; } :is(.b-icon, .ico .bt).bt.armed :is(ha-icon, ha-state-icon) { display: none; }
  /* no room for "press again" either: the icon alone turns to the warning colour */
  .tight .bt.bt.armed { padding: 0; width: 34px; } .tight .bt.bt.armed span { display: none; } .tight .bt.bt.armed :is(ha-icon, ha-state-icon) { display: grid; }
  .nfx.nfx, .bt[hidden] { display: none; } .bt.bt.more { padding: 0; width: 34px; } .bt.more svg { width: 20px; height: 20px; fill: currentColor; }
  .bt:disabled { opacity: 0.45; cursor: default; } .bt.inert { cursor: default; } .bt.inert:active { transform: none; }
  /* more buttons than one row can hold: the line runs between the rows */
  .wrap .bs { flex-wrap: wrap; } .wrap .bt::after { inset: -4px; }

  .bt.open.open { border-color: var(--q); }
  :is(.b-icon, .ico .bt).bt:has(.chev):not(.armed) .chev { position: absolute; bottom: 3px; left: calc(50% - 3px); width: 6px; height: 6px; margin: 0; } :is(.b-icon, .ico .bt).bt:has(.chev) :is(ha-icon, ha-state-icon) { translate: 0 -2px; }

  /* glass: a clear drop on the edge, lit from above */
  .glass .bt { box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 26%, transparent), inset 0 -6px 10px -8px color-mix(in srgb, var(--c2) 70%, transparent); } .glass.lt .bt { background: #ffffffc4; box-shadow: inset 0 1px 0 #fff, 0 2px 6px -3px #28201466; }
  .glass .bt.on { box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 40%, transparent), 0 0 calc(var(--g) * 20px) color-mix(in srgb, var(--q) 40%, transparent); } .glass.lt .bt.on { background: color-mix(in srgb, var(--q) 26%, #fff); }
  /* aurora: night sky with an edge of the light */
  .aurora .bt { font-weight: 400; letter-spacing: .02em; border-color: transparent; background: linear-gradient(#0d191ce6, #0d191ce6) padding-box, linear-gradient(100deg, var(--c1), var(--c2), var(--c3)) border-box; } .aurora.lt .bt { background: linear-gradient(#fafdfd, #fafdfd) padding-box, linear-gradient(100deg, var(--c1), var(--c2), var(--c3)) border-box; }
  .aurora .bt.on { --z: color-mix(in srgb, var(--q) 34%, #0d191c); background: linear-gradient(0deg, var(--z), color-mix(in srgb, var(--z) 45%, #0d191c)) padding-box, linear-gradient(100deg, var(--q), var(--q)) border-box; box-shadow: 0 0 calc(var(--g) * 22px) color-mix(in srgb, var(--q) 45%, transparent); } .aurora.lt .bt.on { --z: color-mix(in srgb, var(--q) 24%, #fff); background: linear-gradient(var(--z), var(--z)) padding-box, linear-gradient(var(--q), var(--q)) border-box; }
  /* pulse: flat and simple */
  .pulse .bt { border-color: transparent; background: color-mix(in srgb, var(--t) 11%, transparent); } .pulse .bt.on { background: var(--q); color: #17130f; } .pulse .bt.on :is(ha-icon, ha-state-icon) { color: #17130f; }
  /* instrument: keys in the panel, with a lamp for the ones that can be on */
  .instrument .bt { border-radius: 6px; font-family: 'Curio Scale', 'Barlow Semi Condensed', 'Roboto Condensed', 'Arial Narrow', Inter, sans-serif; font-size: 16px; font-weight: 400; letter-spacing: .03em; border-color: #0d0d0e; background: linear-gradient(180deg, #3a3b40, #26272b); box-shadow: inset 0 1px 0 #ffffff1f, 0 0 0 1px #ffffff14, 0 2px 4px #00000080; }
  .instrument.lt .bt { background: linear-gradient(180deg, #fff, #e4e2dc); border-color: #b9b7af; box-shadow: inset 0 1px 0 #fff, 0 1px 2px #00000026; }
  .instrument .bt.on { background: linear-gradient(180deg, #232428, #2e2f34); box-shadow: inset 0 2px 5px #000000a0, 0 0 0 1px #ffffff14; } .instrument.lt .bt.on { background: linear-gradient(180deg, #d8d5cd, #ebe9e4); box-shadow: inset 0 2px 4px #0000002e; }
  .instrument .bt[aria-pressed]::before { content: ''; position: absolute; left: 7px; right: 7px; top: 3px; height: 2px; border-radius: 2px; background: color-mix(in srgb, var(--t) 18%, transparent); } .instrument .bt.on::before { background: var(--q); box-shadow: 0 0 calc(2px + var(--g) * 8px) var(--q); }
  .instrument.lt .bt.on :is(ha-icon, ha-state-icon) { color: color-mix(in srgb, var(--q) 62%, #000); }
  /* thermal: a dark plate, heated from below */
  .thermal .bt { border-radius: 4px; font-weight: 400; font-size: 13px; letter-spacing: .02em; border-color: #ff9a1f40; background: linear-gradient(0deg, #4a1433, #1f0f22 65%); color: #fbeee4; } .thermal .bt :is(ha-icon, ha-state-icon) { color: var(--bt, #d8a88c); }
  .thermal .bt::before { content: ''; position: absolute; left: 6px; right: 6px; bottom: -1px; height: 2px; background: linear-gradient(90deg, transparent, var(--c2), var(--c1), var(--c2), transparent); opacity: .75; }
  .thermal .bt.on { background: linear-gradient(0deg, color-mix(in srgb, var(--q) 62%, #7a1f16), #47142a 85%); border-color: color-mix(in srgb, var(--q) 70%, transparent); box-shadow: 0 0 calc(var(--g) * 18px) color-mix(in srgb, var(--q) 40%, transparent); } .thermal .bt.on :is(ha-icon, ha-state-icon) { color: color-mix(in srgb, var(--q) 55%, #fff); }

  /* a button that is on colours the line beside it */
  .spill { top: 30px; bottom: 30px; opacity: 0; transition: opacity .5s; } .spill.on { opacity: 1; }
  .spill i { left: 0; right: 0; top: calc(50% - var(--h) / 2); height: var(--h); background: linear-gradient(90deg, transparent, var(--bt, var(--a)) 50px calc(100% - 50px), transparent); }
  .spill u { left: 20px; right: 20px; top: calc(50% - 20px); height: 40px; background: radial-gradient(50% 50%, var(--bt, var(--a)), transparent); opacity: calc(var(--g) * .5); }
  .instrument .spill u { display: none; } .instrument .spill i { top: calc(50% + var(--h) / 2 + 3px); height: 9px; -webkit-mask: repeating-linear-gradient(90deg, transparent 0 var(--pxo), #000 0 calc(var(--pxo) + var(--px2)), transparent 0 var(--px10)) 0 0 / var(--pxall) 100% no-repeat; mask: repeating-linear-gradient(90deg, transparent 0 var(--pxo), #000 0 calc(var(--pxo) + var(--px2)), transparent 0 var(--px10)) 0 0 / var(--pxall) 100% no-repeat; }
  .wrap .spill u { display: none; }
  /* the needle keeps its height, also where the buttons make the line taller */
  .instrument .L:has(> .bs) .ndl::before { top: calc(50% - 11px); bottom: calc(50% - 11px); }
  .pulse .spill i { -webkit-mask: none; }

  .pulse:not(.meter) .base { background: linear-gradient(90deg, var(--lo), var(--lo) calc(var(--bx) - 60px), var(--c1) calc(var(--bx) - 18px), var(--c2) calc(var(--bx) + 18px), var(--lo2) calc(var(--bx) + 60px)); }
  .pulse:not(.meter) .glow { left: calc(var(--bx) - 60px); } .pulse:not(.meter) .flash { left: calc(var(--bx) - 75px); animation-delay: var(--fd, 0s); }
`;
