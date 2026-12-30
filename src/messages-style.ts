/* How a message looks: one colour, --tn, carries its tone, and each theme draws its own light between the words and the buttons. */
import { css, unsafeCSS } from 'lit';
import { btnCss } from './separator-buttons';
import { FIRE, palette, RAYS } from './separator-style';
import { lightStyles } from './themes/light';
import { themeStyles } from './themes/index';

/* registered as a colour, so going from one tone to another, or to solved, is one soft change of everything it colours */
try { (CSS as any).registerProperty({ name: '--tn', syntax: '<color>', inherits: true, initialValue: '#ffb84b' }); } catch { /* there already, or an old browser that changes at once */ }

export const messagesCss = [themeStyles, lightStyles, palette, btnCss, css`
  :host { display: block; --rays: ${unsafeCSS(RAYS())}; --fire: ${unsafeCSS(FIRE())}; }
  /* the place itself opens and closes, so what stands under it glides along */
  .fold, .m { display: grid; grid-template-rows: 1fr; transition: grid-template-rows .6s cubic-bezier(.3, .75, .2, 1); }
  .fold.shut, .m:not(.o) { grid-template-rows: 0fr; } .fold > .cl, .m > .cl { min-height: 0; } .m > .cl { overflow: hidden; } .lk-bare .m > .cl { overflow: clip; overflow-clip-margin: 14px; }
  /* only cut off while it moves, with room for the card's shadow. At rest the box is no larger than the card, so it neither covers the card above nor makes a phone scroll sideways */
  .fold.shut > .cl { opacity: 0; } .fold > .cl { transition: opacity .45s; } .fold:is(.shut, .mv) > .cl { overflow: visible clip; pointer-events: none; }
  .fold.mv > .cl { animation: room .6s cubic-bezier(.3, .75, .2, 1) both reverse; } .fold.mv.shut > .cl { animation-name: tuck; animation-direction: normal; } @keyframes room { from { margin-block: -24px; padding-block: 24px; } } @keyframes tuck { from { margin-block: -24px; padding-block: 24px; } }
  .m { opacity: 1; transition: grid-template-rows .6s cubic-bezier(.3, .75, .2, 1), opacity .45s; } .m:not(.o) { opacity: 0; } @starting-style { .m.o { grid-template-rows: 0fr; opacity: 0; } }
  :host([still]) :is(*, ::before, ::after) { transition: none !important; }
  .nb { container: nb / inline-size; --a: var(--c1); --f: var(--curio-font, Inter, 'SF Pro Display', 'Segoe UI Variable', 'Segoe UI', Roboto, system-ui, sans-serif); } .nb.thermal { --f: 'Share Tech Mono', 'JetBrains Mono', ui-monospace, monospace; }
  ha-card { display: block; position: relative; overflow: hidden; isolation: isolate; box-sizing: border-box; background: var(--cc-card-bg); border: 1px solid var(--cc-card-border); border-radius: min(var(--cc-r-card), 22px); box-shadow: var(--cc-card-shadow); padding: 0; color: var(--cc-text); font-family: var(--cc-font); backdrop-filter: blur(var(--cc-blur)); -webkit-backdrop-filter: blur(var(--cc-blur)); -webkit-font-smoothing: antialiased; }
  ha-card.bg-none { background: none; border-color: transparent; box-shadow: none; backdrop-filter: none; -webkit-backdrop-filter: none; overflow: visible; }
  /* the card's own settings win over the theme, as on the other cards */
  ha-card.bg-op { background: none; } ha-card.bg-op::before { content: ''; position: absolute; inset: 0; z-index: -2; pointer-events: none; border-radius: inherit; background: var(--cc-card-bg); opacity: var(--cc-op); animation: none; filter: none; }
  ha-card.no-border { border-color: transparent; } ha-card.no-shadow { box-shadow: none; } ha-card.rad.rad { border-radius: var(--cc-rad); }

  /* the four tones and solved. One colour carries all of it, so going from one to another is one soft change */
  .m, .pi { --tn: var(--cc-warn); } .m { transition: grid-template-rows .6s cubic-bezier(.3, .75, .2, 1), opacity .45s, --tn .8s; }
  .t-info { --tn: var(--nf, var(--cc-acc2)); } .t-good { --tn: var(--gd); } .t-warn { --tn: var(--cc-warn); } .t-urgent { --tn: var(--cc-bad); } .t-done { --tn: var(--gd); } .t-put { --tn: var(--cc-muted); } .t-put .tr { opacity: .35; }
  ha-card { --gd: var(--cc-ok); } ha-card.th-thermal { --gd: #6fe0c4; --cc-acc2: #b98bff; } ha-card.th-thermal .t-warn { --tn: #ff9a1f; } ha-card.th-aurora { --nf: #7db8ff; } ha-card.th-aurora.lt { --nf: #1f78bd; }

  .mi { position: relative; display: flex; align-items: center; gap: 14px; min-height: 68px; padding: 12px 14px 12px 16px; box-sizing: border-box; }
  .m + .m .mi::after { content: ''; position: absolute; inset: 0 16px auto; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--cc-text) 12%, transparent), transparent); }
  .m:not(.m.o ~ .m) .mi::after { display: none; }
  /* the light the message throws on the card */
  .mi::before { content: ''; position: absolute; inset: 0; z-index: -1; background: radial-gradient(min(46%, 420px) 190% at 0 50%, color-mix(in srgb, var(--tn) 24%, transparent), transparent); }
  .lk-small .mi::before, .lk-bare .mi::before { display: none; }

  .lamp { position: relative; flex: none; width: 42px; height: 42px; display: grid; place-items: center; color: var(--tn); --mdc-icon-size: 22px; border-radius: 13px; }
  .lamp > * { grid-area: 1 / 1; transition: opacity .35s, scale .5s cubic-bezier(.3, 1.5, .5, 1); line-height: 0; }
  .ok { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; } .ok path { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset .55s .28s cubic-bezier(.5, 0, .2, 1); } .lamp ha-icon + .ok { opacity: 0; }
  .t-done .ok.ok { opacity: 1; } .t-done.o .ok path, .t-done.out .ok path { stroke-dashoffset: 0; } .t-done .lamp ha-icon { opacity: 0; scale: .6; }

  .w { flex: 0 1 auto; min-width: 0; max-width: 60%; display: grid; gap: 3px; font-family: var(--f); } .w b { font: 500 16px/1.3 var(--f); letter-spacing: -.005em; text-wrap: pretty; overflow-wrap: break-word; } .w small { font: 400 13.5px/1.35 var(--f); color: var(--cc-muted); font-variant-numeric: tabular-nums; }
  :is(.solved, .aside) .w > * { animation: say .5s cubic-bezier(.2, .7, .2, 1) both; } .solved .w small { animation-delay: .1s; } @keyframes say { from { opacity: 0; translate: 0 7px; } }
  .ed { display: flex; align-items: center; gap: 4px; flex: none; } .ed:not(:has(*)) { display: none; } .bs2 { flex: none; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; max-width: 60%; }
  .go { cursor: pointer; border-radius: 8px; -webkit-tap-highlight-color: transparent; } .go:focus-visible { outline: 2px solid var(--a); outline-offset: 4px; } @media (hover: hover) { .go:hover b { text-decoration: underline 1px color-mix(in srgb, var(--tn) 60%, transparent); text-underline-offset: 4px; } }
  .each { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 4px; } .each button { all: unset; box-sizing: border-box; cursor: pointer; padding: 6px 11px; border-radius: var(--moR, 99px); font: 400 13.5px/1.3 var(--f); background: color-mix(in srgb, var(--tn) 16%, transparent); } .each button:focus-visible { outline: 2px solid var(--a); outline-offset: 1px; } .bt.bt { height: 34px; }
  .x, .mo { all: unset; box-sizing: border-box; cursor: pointer; display: grid; place-items: center; color: var(--cc-muted); -webkit-tap-highlight-color: transparent; position: relative; } .x { width: 36px; height: 36px; border-radius: 50%; } .x::after, .mo::after { content: ''; position: absolute; inset: -5px -2px; }
  .x svg, .mo svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; } .mo svg { width: 18px; transition: rotate .35s; } .mo.up svg { rotate: 180deg; }
  .mo { display: flex; align-items: center; gap: 5px; height: 34px; padding: 0 6px 0 10px; border-radius: var(--moR, 99px); font: 500 13.5px/1 var(--f); color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 7%, transparent); }
  .pi { color: var(--tn); --mdc-icon-size: 16px; display: grid; line-height: 0; animation: pop .5s cubic-bezier(.3, 1.6, .5, 1) both; } @keyframes pop { from { scale: 0; } } .pi + span { margin-left: 2px; }
  @media (hover: hover) { .x:hover, .mo:hover { color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 12%, transparent); } } :is(.x, .mo):focus-visible { outline: 2px solid var(--a); outline-offset: 1px; }
  .eye { display: flex; gap: 11px; flex: none; color: var(--cc-muted); --mdc-icon-size: 17px; opacity: .75; line-height: 0; padding-right: 6px; } .q .w b { font-weight: 400; color: var(--cc-muted); }

  /* what each theme draws between the words and the buttons */
  .tr { flex: 1 1 0; min-width: 0; align-self: stretch; position: relative; display: block; pointer-events: none; overflow: hidden; margin-block: -12px; -webkit-mask: linear-gradient(90deg, transparent, #000 14%, #000 55%, transparent); mask: linear-gradient(90deg, transparent, #000 14%, #000 55%, transparent); } .tr i { position: absolute; display: block; }
  .q .tr { opacity: .4; } .q .tr i { animation-play-state: paused !important; }

  /* glass: fine lines cut in the pane, and a light that passes through them */
  .glass .lamp { background: linear-gradient(160deg, color-mix(in srgb, var(--tn) 34%, transparent), color-mix(in srgb, var(--tn) 12%, transparent)); box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 34%, transparent), inset 0 0 0 1px color-mix(in srgb, var(--tn) 26%, transparent), 0 6px 18px -8px var(--tn); }
  .glass .t1 { inset: calc(50% - 8px) 0; background: linear-gradient(90deg, color-mix(in srgb, var(--tn) 52%, var(--cc-text)) 1px, transparent 0) 0 0 / 9px 100%; opacity: .38; }
  .glass .t2 { inset: calc(50% - 15px) 0; background: linear-gradient(90deg, color-mix(in srgb, var(--tn) 55%, #fff) 1px, transparent 0) 0 0 / 9px 100%; -webkit-mask: linear-gradient(90deg, transparent, #000, transparent) 0 0 / 130px 100% no-repeat; mask: linear-gradient(90deg, transparent, #000, transparent) 0 0 / 130px 100% no-repeat; animation: pass 7s cubic-bezier(.4, 0, .6, 1) infinite; }
  @keyframes pass { 0%, 12% { -webkit-mask-position: -140px 0; mask-position: -140px 0; } 88%, to { -webkit-mask-position: calc(100% + 140px) 0; mask-position: calc(100% + 140px) 0; } }
  .glass .solved .t2 { animation-duration: 1.5s; } .glass.lt .t2 { background: linear-gradient(90deg, var(--tn) 1px, transparent 0) 0 0 / 9px 100%; }

  /* aurora: the curtain rises behind the message */
  .aurora .lamp { border-radius: 50%; border: 1px solid transparent; box-sizing: border-box; background: linear-gradient(var(--in), var(--in)) padding-box, conic-gradient(from 210deg, var(--tn), color-mix(in srgb, var(--tn) 40%, #a98bff), color-mix(in srgb, var(--tn) 20%, transparent), var(--tn)) border-box; box-shadow: 0 0 22px -4px color-mix(in srgb, var(--tn) 70%, transparent); --in: color-mix(in srgb, var(--tn) 16%, #0d191c); } .aurora.lt .lamp { --in: color-mix(in srgb, var(--tn) 14%, #fff); }
  .aurora .tr { overflow: visible; margin-left: -60px; min-width: 60px; z-index: -1; } .aurora .tr i { inset: 0; background: linear-gradient(90deg, var(--tn), color-mix(in srgb, var(--tn) 45%, #a98bff) 60%, #8f7bff); -webkit-mask: var(--rays) 0 100% / 640px 100%; mask: var(--rays) 0 100% / 640px 100%; animation: drift 38s linear infinite; opacity: .62; } .aurora .tr .t2 { -webkit-mask-size: 420px 72%; mask-size: 420px 72%; -webkit-mask-repeat: repeat-x; mask-repeat: repeat-x; animation-name: drift2; animation-duration: 29s; opacity: .5; }
  @keyframes drift { to { -webkit-mask-position: 640px 100%; mask-position: 640px 100%; } } @keyframes drift2 { from { -webkit-mask-position: 420px 100%; mask-position: 420px 100%; } to { -webkit-mask-position: 0 100%; mask-position: 0 100%; } } .aurora .solved .tr { animation: lift 2.4s ease-out both; } @keyframes lift { 30% { filter: brightness(1.7); scale: 1 1.12; } } .aurora .tr { transform-origin: bottom; } .aurora.lt .tr i { opacity: .8; }

  /* pulse: a beat while it matters, and a flat line when it is over */
  .pulse .lamp { border-radius: 50%; background: color-mix(in srgb, var(--tn) 15%, transparent); } .pulse .mi::before { display: none; }
  .pulse .tr { align-items: center; } @container nb (min-width: 561px) { .pulse .tr { display: flex; } } .pulse .ln.ln { position: static; flex: 1; height: 1.5px; background: var(--tn); opacity: .45; } .pulse .ln:first-child { flex: .35; } .pulse .tr svg { width: 72px; height: 30px; flex: none; fill: none; stroke: var(--tn); stroke-width: 1.5; stroke-linejoin: round; opacity: .8; transition: transform .7s cubic-bezier(.3, .8, .3, 1); }
  .pulse .ln:last-child { position: relative; overflow: hidden; } .pulse .ln:last-child::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--tn) 40%, #fff), transparent) 0 0 / 90px 100% no-repeat; animation: run 3.2s linear infinite; } @keyframes run { from { background-position: -90px 0; } 70%, to { background-position: calc(100% + 180px) 0; } }
  .pulse .tr svg { background: linear-gradient(var(--tn), var(--tn)) 0 50% / 100% 1.5px no-repeat; background-size: 0 1.5px; } .pulse .tr path { vector-effect: non-scaling-stroke; transform-origin: 0 15px; transition: transform .6s cubic-bezier(.3, .8, .3, 1), opacity .3s .4s; animation: thump 3.2s ease-in-out infinite; } @keyframes thump { 0%, 22%, to { transform: none; } 6% { transform: scaleY(1.3); } 12% { transform: scaleY(.85); } }
  .pulse .t-urgent :is(.tr path, .ln:last-child::after) { animation-duration: 1.4s; } .pulse .t-done .tr svg { background-size: 100% 1.5px; opacity: .45; transition: background-size 0s .45s; } .pulse .t-done .tr path { animation: none; transform: scaleY(.001); opacity: 0; } .pulse .t-done .ln::after { display: none; }

  /* instrument: a lamp in the panel and a row of segments */
  .instrument .lamp { border-radius: 50%; color: color-mix(in srgb, var(--tn) 22%, #120c02); background: radial-gradient(circle at 38% 30%, #fff 0 4%, color-mix(in srgb, var(--tn) 45%, #fff) 16%, var(--tn) 48%, color-mix(in srgb, var(--tn) 62%, #000)); box-shadow: 0 0 0 3px #17181a, 0 0 0 4px #4a4b51, 0 0 24px 0 color-mix(in srgb, var(--tn) 55%, transparent), inset 0 -3px 6px #0000004d; margin-inline: 3px; } .instrument.lt .lamp { box-shadow: 0 0 0 3px #d2cfc7, 0 0 0 4px #a5a299, 0 1px 8px 2px color-mix(in srgb, var(--tn) 40%, transparent), inset 0 -3px 6px #00000033; }
  .instrument .tr { align-self: center; height: 14px; margin: 0; border-radius: 3px; background: #0c0c0d; box-shadow: inset 0 1px 3px #000, 0 1px 0 #ffffff14; -webkit-mask: none; mask: none; max-width: 420px; margin-left: auto; } .instrument.lt .tr { background: #35342f; }
  .instrument .tr i { inset: 4px 5px; background: repeating-linear-gradient(90deg, var(--tn) 0 4px, transparent 0 7px); opacity: .17; } .instrument .tr .t2 { opacity: 1; filter: drop-shadow(0 0 4px color-mix(in srgb, var(--tn) 80%, transparent)); clip-path: inset(-6px calc(100% - var(--lv, 58%)) -6px 0); transition: clip-path .9s cubic-bezier(.3, .8, .3, 1); } .instrument .t-info, .instrument .t-good { --lv: 30%; } .instrument .t-urgent { --lv: 100%; } .instrument .solved { --lv: 100%; } .instrument .out, .instrument .q { --lv: 0%; }
  .instrument .t-urgent :is(.lamp, .t2) { animation: lampb 1.5s ease-in-out infinite; } @keyframes lampb { 50% { filter: brightness(.55); } } .instrument .q .tr { opacity: .6; } .instrument .q .lamp { filter: saturate(.75) brightness(.85); } .nb.instrument { --moR: 6px; } .instrument .mi::before { opacity: .55; }
  .instrument .w b { letter-spacing: .01em; }

  /* thermal: seen through the camera, with heat that cools */
  .thermal .lamp { border-radius: 0; --k: color-mix(in srgb, var(--tn) 80%, #fff); color: color-mix(in srgb, var(--tn) 45%, #fff); background: linear-gradient(var(--k), var(--k)) 0 0 / 10px 1.5px, linear-gradient(var(--k), var(--k)) 0 0 / 1.5px 10px, linear-gradient(var(--k), var(--k)) 100% 0 / 10px 1.5px, linear-gradient(var(--k), var(--k)) 100% 0 / 1.5px 10px, linear-gradient(var(--k), var(--k)) 0 100% / 10px 1.5px, linear-gradient(var(--k), var(--k)) 0 100% / 1.5px 10px, linear-gradient(var(--k), var(--k)) 100% 100% / 10px 1.5px, linear-gradient(var(--k), var(--k)) 100% 100% / 1.5px 10px, radial-gradient(circle, color-mix(in srgb, var(--tn) 60%, transparent), transparent 68%); background-repeat: no-repeat; } .thermal .m.o .lamp { animation: lock .7s cubic-bezier(.2, .8, .2, 1); } .thermal .m.solved .lamp { animation-name: lock2; } @keyframes lock { from { scale: 1.7; opacity: 0; } } @keyframes lock2 { 40% { scale: 1.18; } }
  .thermal .tr { margin-left: -30px; min-width: 30px; } .thermal .tr i { inset: 0; background: linear-gradient(0deg, color-mix(in srgb, var(--tn) 60%, #fff3b0) 0 4%, var(--tn) 20%, color-mix(in oklab, var(--tn) 45%, #e2282a) 40%, color-mix(in oklab, var(--tn) 15%, #a01e8a) 65%, #3a1470); -webkit-mask: var(--fire) 0 100% / 640px 88%; mask: var(--fire) 0 100% / 640px 88%; -webkit-mask-repeat: repeat-x; mask-repeat: repeat-x; animation: drift 44s linear infinite; opacity: .95; transition: opacity 1s; } .thermal .tr .t2 { -webkit-mask-size: 420px 55%; mask-size: 420px 55%; animation-name: drift2; animation-duration: 25s; opacity: .55; } .thermal .t-done .tr i { opacity: .4; background: linear-gradient(0deg, var(--tn), color-mix(in srgb, var(--tn) 50%, #1c4a8a) 45%, #2a1058); }
  .thermal .w b { font-weight: 400; letter-spacing: 0; } .nb.thermal { --moR: 4px; } .thermal .x { border-radius: 4px; }

  /* solved: one light passes over it all */
  .solved .mi { overflow: hidden; } .solved .cl::after { content: ''; position: absolute; } .solved .mi::before { animation: glow 1.8s ease-out both; } @keyframes glow { 0% { opacity: .3; } 35% { opacity: 1; background-size: 200% 100%; } }
  .busy .lamp { animation: wait 1.4s ease-in-out infinite; } @keyframes wait { 50% { opacity: .45; } }
  .t-urgent .mi::before { animation: urg 2.4s ease-in-out infinite; } @keyframes urg { 50% { opacity: .45; } }

  /* without a card: a fine line under the words is all there is */
  .lk-bare .mi { padding-inline: 4px 2px; } .lk-bare .m .cl { position: relative; } .lk-bare .m .cl::before { content: ''; position: absolute; inset: auto 0 0; height: 1px; background: linear-gradient(90deg, var(--tn), color-mix(in srgb, var(--tn) 35%, transparent) 40%, transparent 92%); opacity: .75; }

  /* small: only as wide as its words */
  .lk-small ha-card { display: flex; flex-wrap: wrap; gap: 0 8px; } .lk-small .m { max-width: 100%; } .lk-small .m:not(.o) { width: 0; margin-right: -8px; } .lk-small .mi { min-height: 40px; gap: 9px; padding: 3px 5px 3px 8px; margin: 3px 0; border-radius: var(--pr, 99px); border: 1px solid color-mix(in srgb, var(--tn) 38%, transparent); background: color-mix(in srgb, var(--tn) 13%, var(--pb, transparent)); } .lk-small .mi::after, .lk-small .tr, .lk-small .eye { display: none; } .lk-small .w { max-width: none; display: block; padding-right: 6px; } .lk-small .w b { font-size: 14px; } .lk-small .w small { font-size: 13px; margin-left: 8px; }
  .lk-small .lamp { width: 24px; height: 24px; --mdc-icon-size: 17px; margin: 0; } .lk-small .ok { width: 18px; } .lk-small:not(.instrument) .lamp { background: none; box-shadow: none; border: 0; } .lk-small.instrument .lamp { box-shadow: 0 0 0 2px #17181a, 0 0 10px color-mix(in srgb, var(--tn) 55%, transparent); --mdc-icon-size: 14px; } .lk-small .bt.bt { height: 30px; } .lk-small .x { width: 30px; height: 30px; } .lk-small .mo { height: 30px; background: none; } .lk-small.instrument { --pr: 7px; --pb: #26272b; } .lk-small.instrument.lt { --pb: #eeede9; } .lk-small.thermal { --pr: 4px; --pb: #120d10; } .lk-small.pulse { --pb: transparent; } .lk-small.pulse .mi { border-color: transparent; }

  /* two buttons take the room from the words sooner than one */
  @container nb (max-width: 700px) { .nb:not(.lk-small) .mi:has(.bt + .bt) { flex-wrap: wrap; } .nb:not(.lk-small) .bs2:has(.bt + .bt) { order: 9; max-width: none; justify-content: flex-start; flex: 1 0 100%; padding: 0 0 2px 56px; box-sizing: border-box; } .nb:not(.lk-small) .mi:has(.bt + .bt) .w { flex: 1 1 0; max-width: none; } .mi:has(.bt + .bt) .tr { display: none; } }
  @container nb (max-width: 420px) { .lk-small .mi:has(.bt + .bt) { flex-wrap: wrap; border-radius: min(var(--pr, 99px), 20px); padding-block: 5px; } .lk-small .bs2:has(.bt + .bt) { order: 9; max-width: none; justify-content: flex-start; flex: 1 0 100%; padding-left: 32px; box-sizing: border-box; } .lk-small .mi:has(.bt + .bt) .w { flex: 1 1 0; max-width: none; } }
  /* narrow: the words get the width, the button its own line, and the theme's drawing moves in behind */
  @container nb (max-width: 560px) {
    .mi { gap: 8px 12px; padding: 12px 8px 12px 14px; } .lk-bare .mi { padding-inline: 2px 0; } .w { flex: 1 1 0; max-width: none; } .w b { font-size: 15.5px; } .mo .pi { display: none; } .mo { padding-left: 11px; }
    .bs2 { max-width: none; } .nb:not(.lk-small) .mi:has(.bt) { flex-wrap: wrap; } .nb:not(.lk-small) .bs2 { order: 9; justify-content: flex-start; flex: 1 0 100%; padding: 0 0 2px 54px; box-sizing: border-box; }
    .tr { display: none; } :is(.aurora, .thermal) .tr { display: block; position: absolute; inset: 40% 0 0 0; margin: 0; z-index: -1; opacity: .5; } .eye { gap: 8px; --mdc-icon-size: 15px; padding-right: 4px; } .lk-small .w small, .lk-small .mo.up span { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { *, ::before, ::after { animation: none !important; transition-duration: .01s !important; } }

  .note { padding: 22px 16px; border-radius: 14px; border: 1px dashed color-mix(in srgb, var(--primary-text-color) 25%, transparent); text-align: center; font: 400 13px/1.45 var(--ha-font-family-body, Roboto, sans-serif); color: var(--secondary-text-color); }
`];
