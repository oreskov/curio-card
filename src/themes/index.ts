import { css } from 'lit';
import type { ThemeId } from '../types';

export const THEMES: ThemeId[] = ['glass', 'aurora', 'pulse', 'instrument', 'thermal'];

/* Each theme sets the variables the base styles read, and adds its own touches under its class. */
export const themeStyles = css`
  /* ---------- Glass ---------- */
  ha-card.th-glass {
    --cc-card-bg: radial-gradient(120% 80% at 0% 0%, rgba(238, 155, 93, 0.10), transparent 55%), radial-gradient(90% 70% at 100% 0%, rgba(91, 156, 240, 0.08), transparent 60%), linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.02)), var(--ha-card-background, var(--card-background-color, #141518));
    --cc-card-border: rgba(255, 255, 255, 0.09);
    --cc-card-shadow: 0 40px 80px -40px rgba(0, 0, 0, 0.9), inset 0 1px 0 rgba(255, 255, 255, 0.07);
    --cc-tile-bg: rgba(255, 255, 255, 0.035); --cc-tile-border: rgba(255, 255, 255, 0.07); --cc-tile-hover: rgba(255, 255, 255, 0.06);
    --cc-text: #f4f1ec; --cc-muted: #a39d95; --cc-faint: #6f6a64; --cc-track: rgba(255, 255, 255, 0.08);
    --cc-acc: var(--curio-accent, #ee9b5d); --cc-acc2: var(--curio-accent2, #5b9cf0); --cc-ok: #5fd39a; --cc-warn: #f2b84b; --cc-bad: #ff6b5e;
    --cc-r-card: var(--curio-radius, 24px); --cc-r-tile: 16px; --cc-r-ico: 11px; --cc-num-w: 400; --cc-blur: 20px;
    --cc-font: var(--curio-font, Inter, 'SF Pro Display', 'Segoe UI Variable', 'Segoe UI', Roboto, system-ui, sans-serif); --cc-num-font: var(--cc-font);
  }

  /* ---------- Aurora ---------- */
  ha-card.th-aurora {
    --cc-card-bg: radial-gradient(120% 90% at 0% 0%, rgba(38, 190, 170, 0.2), transparent 55%), radial-gradient(90% 80% at 100% 0%, rgba(124, 77, 255, 0.2), transparent 60%), linear-gradient(180deg, #0e161a, #0b0c14);
    --cc-card-border: rgba(140, 255, 230, 0.1);
    --cc-card-shadow: 0 40px 90px -40px rgba(0, 0, 0, 0.95), inset 0 1px 0 rgba(255, 255, 255, 0.05);
    --cc-tile-bg: rgba(255, 255, 255, 0.045); --cc-tile-border: rgba(255, 255, 255, 0.075); --cc-tile-hover: rgba(255, 255, 255, 0.07);
    --cc-text: #eef5f6; --cc-muted: #93a6ab; --cc-faint: #5f7076; --cc-track: rgba(255, 255, 255, 0.09);
    --cc-acc: var(--curio-accent, #ff9a62); --cc-acc2: var(--curio-accent2, #4fd6c4); --cc-ok: #4fd6c4; --cc-warn: #ffc067; --cc-bad: #ff6f86;
    --cc-r-card: var(--curio-radius, 26px); --cc-r-tile: 18px; --cc-r-ico: 12px; --cc-num-w: 300; --cc-blur: 24px;
    --cc-font: var(--curio-font, Inter, 'SF Pro Display', 'Segoe UI Variable', 'Segoe UI', Roboto, system-ui, sans-serif); --cc-num-font: var(--cc-font);
  }
  ha-card.th-aurora .bgfx::before { content: ''; position: absolute; inset: -30%;
    background: radial-gradient(40% 30% at 30% 20%, rgba(79, 214, 196, 0.16), transparent 70%), radial-gradient(35% 30% at 75% 10%, rgba(140, 100, 255, 0.16), transparent 70%), radial-gradient(30% 25% at 60% 90%, rgba(255, 154, 98, 0.07), transparent 70%);
    animation: cc-drift 20s ease-in-out infinite alternate; }
  @keyframes cc-drift { to { transform: translate(6%, 4%) rotate(4deg); } }
  ha-card.th-aurora .tile.on .mode.on, ha-card.th-aurora .mb.acc { background: linear-gradient(90deg, var(--cc-acc2), color-mix(in srgb, var(--cc-acc2) 60%, #8c64ff)); color: #062320; }
  ha-card.th-aurora .tile, ha-card.th-aurora .cell, ha-card.th-aurora .chip { backdrop-filter: blur(10px); }

  /* ---------- Pulse ---------- */
  ha-card.th-pulse {
    --cc-card-bg: var(--ha-card-background, var(--card-background-color, #141416));
    --cc-card-border: rgba(255, 255, 255, 0.05); --cc-card-shadow: none;
    --cc-tile-bg: color-mix(in srgb, var(--cc-text) 4.5%, transparent); --cc-tile-border: transparent; --cc-tile-hover: color-mix(in srgb, var(--cc-text) 7%, transparent);
    --cc-text: var(--primary-text-color, #f2f2f2); --cc-muted: var(--secondary-text-color, #9a9a9f); --cc-faint: color-mix(in srgb, var(--cc-muted) 70%, transparent); --cc-track: color-mix(in srgb, var(--cc-text) 8%, transparent);
    --cc-acc: var(--curio-accent, #e8874a); --cc-acc2: var(--curio-accent2, #3d8bfd); --cc-ok: #3ccf8e; --cc-warn: #f0b13d; --cc-bad: #f2555a;
    --cc-r-card: var(--curio-radius, var(--ha-card-border-radius, 18px)); --cc-r-tile: 12px; --cc-r-ico: 9px; --cc-num-w: 200; --cc-blur: 0px;
    --cc-font: var(--curio-font, Inter, 'SF Pro Display', 'Segoe UI', Roboto, system-ui, sans-serif); --cc-num-font: var(--cc-font);
  }
  ha-card.th-pulse .tile.on, ha-card.th-pulse .tile.alert { background: var(--cc-tile-bg); box-shadow: inset 3px 0 0 var(--ec); border-color: transparent; }
  /* item_glow: false takes Pulse's bar off too. The stripe indicator keeps the right edge */
  ha-card.th-pulse.no-glow .tile.on, ha-card.th-pulse.no-glow .tile.alert { box-shadow: none; }
  ha-card.th-pulse .on .ico, ha-card.th-pulse .alert .ico { box-shadow: none; }
  /* the stripe goes on over a film's picture */
  ha-card.th-pulse .tile.vid.scr.on > .still::after { content: ''; position: absolute; inset: 0 auto 0 0; width: 3px; background: var(--ec); }
  /* Pulse's own bar is on the left of a tile, so the stripe indicator takes the right edge */
  ha-card.th-pulse .tile .ind-stripe { box-shadow: inset -3px 0 0 var(--ic, transparent); }
  ha-card.th-pulse.sts-straight .tile .ind-stripe { inset: 0 0 0 auto !important; }
  ha-card.th-pulse .eyebrow { letter-spacing: 0.08em; }
  ha-card.th-pulse .tile .slider.thin { margin: 6px 0; }
  ha-card.th-pulse .chip, ha-card.th-pulse .chip .ico { border-radius: 10px; }
  ha-card.th-pulse .spark { height: 52px; }
  ha-card.th-pulse .tile.media .bgart { opacity: 0.22; }

  /* ---------- Instrument ---------- */
  ha-card.th-instrument {
    --cc-card-bg: linear-gradient(180deg, #2a2b2f, #1d1e21); --cc-card-border: #3a3b40;
    --cc-card-shadow: 0 30px 60px -30px rgba(0, 0, 0, 0.9), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    --cc-tile-bg: linear-gradient(180deg, #26272b, #1f2023); --cc-tile-border: #34353a; --cc-tile-hover: linear-gradient(180deg, #2b2c30, #222327);
    --cc-text: #e9e6df; --cc-muted: #9a978f; --cc-faint: #6c6a64; --cc-track: #0c0c0d;
    --cc-led: var(--curio-led, #f0b04f); --cc-acc: var(--curio-accent, var(--cc-led)); --cc-acc2: var(--curio-accent2, #4fb6f0); --cc-ok: #6fdc8c; --cc-warn: #f0b04f; --cc-bad: #ff5a4a;
    --cc-r-card: var(--curio-radius, 18px); --cc-r-tile: 12px; --cc-r-ico: 50%; --cc-num-w: 400; --cc-blur: 0px;
    --cc-font: var(--curio-font, Inter, 'Segoe UI', Roboto, system-ui, sans-serif); --cc-num-font: 'Curio Scale', 'Barlow Semi Condensed', 'DIN Condensed', 'Roboto Condensed', 'Arial Narrow', Inter, sans-serif;
    /* the display: printed scale lines, and how much a lit number leans towards white */
    --in-tick: color-mix(in srgb, var(--cc-text) 30%, transparent); --in-tick5: color-mix(in srgb, var(--cc-text) 62%, transparent);
  }
  ha-card.th-instrument .head .title, ha-card.th-instrument .nm { text-transform: uppercase; letter-spacing: 0.16em; font-size: 11.5px; font-weight: 500; }
  ha-card.th-instrument .head .title { font-size: calc(14px * var(--cc-tsk, 1)); letter-spacing: 0.32em; }
  ha-card.th-instrument .head::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--cc-led); box-shadow: 0 0 10px var(--cc-led); align-self: flex-end; margin-bottom: calc((16.8px * var(--cc-tsk, 1) - 8px) / 2); }
  ha-card.th-instrument .tile, ha-card.th-instrument .cell { box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 6px 14px -8px rgba(0, 0, 0, 0.8); }
  ha-card.th-instrument .tile.on, ha-card.th-instrument .tile.alert { background: var(--cc-tile-bg); border-color: color-mix(in srgb, var(--ec) 55%, #000); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 0 0 1px color-mix(in srgb, var(--ec) 25%, transparent); }
  /* no item border: also drop the 1px ring and top highlight this theme draws with shadows */
  ha-card.th-instrument.no-iborder .tile, ha-card.th-instrument.no-iborder .cell { box-shadow: 0 6px 14px -8px rgba(0, 0, 0, 0.8); }
  ha-card.th-instrument.no-iborder.no-fill .tile, ha-card.th-instrument.no-iborder.no-fill .cell { box-shadow: none; }
  /* how a lit number looks: its own colour leaning towards white. Set where --ec is, or every number would be amber */
  ha-card.th-instrument :is(.it, .alpanel) { --in-lit: color-mix(in srgb, var(--ec) 58%, #fff); }
  /* the display (Skala): the number stands lit on the panel itself, thin and exact, with a printed scale under it
     and a needle that shows where the number lies (see render/scale.ts) */
  ha-card.th-instrument .big { --fs: calc(43px * var(--cc-s)); position: relative; padding: 2px 0 0; line-height: 1; font-size: var(--fs); letter-spacing: 0; color: var(--cc-muted); font-weight: 300; overflow: visible; }
  ha-card.th-instrument :is(.tile, .cell):has(> .big) { container-type: inline-size; }
  ha-card.th-instrument .big[style*='--vl'] { font-size: max(14px, min(var(--fs), calc(100cqi / var(--vl)), calc((100cqi - 3px - var(--un, 0) * 5.4px) / var(--vn, 0.1)))); }
  ha-card.th-instrument .big:is(.off, .txtv) { font-size: max(19px, min(var(--fs), calc(100cqi / var(--vl, 1)))); }
  ha-card.th-instrument .cell .big { --fs: calc(35px * var(--cc-s)); }
  ha-card.th-instrument .big.hero { --fs: calc(58px * var(--cc-s)); } ha-card.th-instrument .cell .big.hero { --fs: calc(48px * var(--cc-s)); }
  ha-card.th-instrument .big.sc { padding-bottom: calc(6px + 12px * var(--cc-s)); }
  ha-card.th-instrument .big.sc.hero { margin-bottom: calc(12px * var(--cc-s)); }
  ha-card.th-instrument .tile.k-climate .big { margin-bottom: calc(12px * var(--cc-s)); }
  ha-card.th-instrument .scl { position: absolute; left: 0; right: 0; bottom: 0; height: calc(12px * var(--cc-s)); pointer-events: none;
    background: repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), var(--in-tick5) 0 calc(var(--pxo) + var(--px1)), transparent 0 calc((100% - var(--px1) - 0.08px) / 8)) 0 0 / 100% 66% no-repeat, repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), var(--in-tick) 0 calc(var(--pxo) + var(--px1)), transparent 0 calc((100% - var(--px1) - 0.08px) / 40)) 0 0 / 100% 42% no-repeat; }
  /* a slider that is always there and shows the same value is scale enough. The room stays, or the item would jump when a light goes on to kelvin or colour */
  ha-card.th-instrument :is(.tile, .cell):has(.slider.same:not(.ovl *)) > .big > .scl { visibility: hidden; }
  ha-card.th-instrument .scl .nd { position: absolute; inset: 0; transition: transform 0.9s cubic-bezier(0.3, 1.3, 0.5, 1); }
  ha-card.th-instrument .scl .nd::before { content: ''; position: absolute; left: -1px; top: 0; bottom: 0; width: 2.5px; border-radius: 2px; background: var(--ec); box-shadow: 0 0 8px color-mix(in srgb, var(--ec) 80%, transparent); }
  ha-card.th-instrument .scl .mk { position: absolute; top: calc(66% + 1px); width: 0; height: 0; margin-left: -3px; border: 3.5px solid transparent; border-top: 0; border-bottom: 5px solid var(--in-tick5); }
  @media (prefers-reduced-motion: reduce) { ha-card.th-instrument .scl .nd { transition: none; } }
  ha-card.th-instrument .hword { --hwp: 0px; --cw: 0.64; font-size: max(11px, min(calc(28px * var(--cc-s)), calc(100cqi / (var(--wl, 8) * var(--cw))))); font-family: var(--cc-num-font); font-weight: 300; text-transform: uppercase; letter-spacing: 0.05em; color: var(--cc-muted); }
  ha-card.th-instrument .cell .hword { font-size: max(11px, min(calc(22px * var(--cc-s)), calc(100cqi / (var(--wl, 8) * var(--cw))))); }
  ha-card.th-instrument :is(.on, .alert) .hword { color: var(--in-lit); text-shadow: 0 0 20px color-mix(in srgb, var(--ec) 38%, transparent); }
  ha-card.th-instrument :is(.on, .alert, .k-number, .k-battery, .k-climate) .big { color: var(--in-lit); text-shadow: 0 0 20px color-mix(in srgb, var(--ec) 38%, transparent); }
  ha-card.th-instrument :is(.on, .alert, .k-number, .k-battery, .k-climate) .big.hero { color: color-mix(in srgb, var(--ec) 82%, #fff); }
  ha-card.th-instrument .k-number, ha-card.th-instrument .k-battery, ha-card.th-instrument .k-climate { --ec: var(--cc-led); }
  ha-card.th-instrument .big :is(.u, .deg) { color: inherit; opacity: 0.75; } ha-card.th-instrument .big .u { font-size: max(0.42em, 9.5px); font-weight: 400; margin-left: 1px; } ha-card.th-instrument .big .deg { font-size: 0.6em; margin-top: 0.1em; }
  ha-card.th-instrument .big:is(.off, .txtv) .v { font-size: 0.58em; line-height: 1.25; color: inherit; text-transform: uppercase; letter-spacing: 0.05em; min-width: 0; white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  ha-card.th-instrument .ico { width: 10px; height: 10px; background: color-mix(in srgb, var(--cc-acc2) 45%, #000); box-shadow: none; }
  ha-card.th-instrument .ico ha-state-icon, ha-card.th-instrument .ico img { display: none; }
  ha-card.th-instrument .on .ico, ha-card.th-instrument .alert .ico { background: var(--ec); box-shadow: 0 0 10px var(--ec); }
  ha-card.th-instrument .chip .ico { width: 10px; height: 10px; margin: 0 4px 0 8px; }
  /* a chip here is its text and a lamp, so the card's size has to reach those */
  ha-card.th-instrument[style*='--cc-cz'] .chip { padding: calc(6px * var(--cc-cz)) calc(15px * var(--cc-cz)) calc(6px * var(--cc-cz)) calc(6px * var(--cc-cz)); }
  ha-card.th-instrument[style*='--cc-cz'] .chip .nm { font-size: calc(11.5px * var(--cc-cz)); } ha-card.th-instrument[style*='--cc-cz'] .chip .cv { font-size: calc(12.5px * var(--cc-cz)); }
  /* real icons instead of the lamp, on the card (icon_style) or on an entity with its own icon (which follows the card's style,
     engraved when the card shows lamps). Three looks that belong to the panel: engraved in the metal, a display window, a metal key */
  ha-card.th-instrument :is(.ico-real .ico, .it.own-ico .ico) ha-state-icon { display: inline-flex; }
  ha-card.th-instrument :is(.ico-real .ico, .it.own-ico .ico) img { display: block; }
  /* engraved: no disc, the icon is cut into the panel like the name and lit from behind when on */
  ha-card.th-instrument.ix-engrave :is(.ico-real .ico, .it.own-ico .ico) { width: calc(26px * var(--cc-s)); height: calc(24px * var(--cc-s)); background: none; box-shadow: none; color: #5b5953; }
  ha-card.th-instrument.ix-engrave :is(.ico-real .ico, .it.own-ico .ico) :is(ha-state-icon, img) { filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.1)) drop-shadow(0 -1px 0 rgba(0, 0, 0, 0.85)); }
  ha-card.th-instrument.ix-engrave :is(.ico-real :is(.on, .alert) .ico, .it.own-ico:is(.on, .alert) .ico) { background: none; box-shadow: none; color: color-mix(in srgb, var(--ec) 85%, #fff); }
  ha-card.th-instrument.ix-engrave :is(.ico-real :is(.on, .alert) .ico, .it.own-ico:is(.on, .alert) .ico) :is(ha-state-icon, img) {
    filter: drop-shadow(0 0 1.5px color-mix(in srgb, var(--ec) 90%, transparent)) drop-shadow(0 0 5px color-mix(in srgb, var(--ec) 45%, transparent)); }
  ha-card.th-instrument.ix-engrave :is(.ico-real .chip .ico, .chip.own-ico .ico) { width: calc(24px * var(--cc-s)); height: calc(24px * var(--cc-s)); margin: 0 0 0 4px; }
  /* display: a small dark window like the number screens, the icon lit in it */
  ha-card.th-instrument.ix-display :is(.ico-real .ico, .it.own-ico .ico) { width: calc(34px * var(--cc-s)); height: calc(34px * var(--cc-s)); border-radius: calc(8px * var(--cc-s)); background: #070707;
    color: color-mix(in srgb, var(--cc-led) 30%, #2a2418); box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.9), 0 1px 0 rgba(255, 255, 255, 0.05); }
  ha-card.th-instrument.ix-display :is(.ico-real :is(.on, .alert) .ico, .it.own-ico:is(.on, .alert) .ico) { background: #070707; color: var(--ec); box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.9), 0 1px 0 rgba(255, 255, 255, 0.05); }
  ha-card.th-instrument.ix-display :is(.ico-real :is(.on, .alert) .ico, .it.own-ico:is(.on, .alert) .ico) :is(ha-state-icon, img) { filter: drop-shadow(0 0 5px color-mix(in srgb, var(--ec) 75%, transparent)); }
  ha-card.th-instrument.ix-display :is(.ico-real .chip .ico, .chip.own-ico .ico) { width: calc(30px * var(--cc-s)); height: calc(30px * var(--cc-s)); margin: 0; }
  /* key: a metal key like the panel's buttons, with a small LED in its corner that lights when on */
  ha-card.th-instrument.ix-key :is(.ico-real .ico, .it.own-ico .ico) { position: relative; width: calc(34px * var(--cc-s)); height: calc(34px * var(--cc-s)); box-sizing: border-box; border-radius: calc(9px * var(--cc-s));
    background: linear-gradient(180deg, #34353a, #26272b); border: 1px solid #44454b; color: #a9a69f; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.06); }
  ha-card.th-instrument.ix-key :is(.ico-real .ico, .it.own-ico .ico)::after { content: ''; position: absolute; top: calc(4px * var(--cc-s)); right: calc(4px * var(--cc-s)); width: 4px; height: 4px; border-radius: 50%; background: #111; box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.8); }
  ha-card.th-instrument.ix-key :is(.ico-real :is(.on, .alert) .ico, .it.own-ico:is(.on, .alert) .ico) { background: linear-gradient(180deg, #34353a, #26272b); color: #e9e6df; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.06); }
  ha-card.th-instrument.ix-key :is(.ico-real :is(.on, .alert) .ico, .it.own-ico:is(.on, .alert) .ico)::after { background: var(--ec); box-shadow: 0 0 6px var(--ec); }
  ha-card.th-instrument.ix-key :is(.ico-real .chip .ico, .chip.own-ico .ico) { width: calc(30px * var(--cc-s)); height: calc(30px * var(--cc-s)); margin: 0; }
  ha-card.th-instrument .spark { filter: drop-shadow(0 0 4px color-mix(in srgb, var(--ec) 70%, transparent)); }
  ha-card.th-instrument .spark .ln { stroke-dasharray: 1 3; stroke-width: 2.4; }
  ha-card.th-instrument .mb, ha-card.th-instrument .mode { background: linear-gradient(180deg, #34353a, #26272b); border: 1px solid #44454b; border-radius: 8px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5); }
  /* the main key of a pair (raise, play) has a lit symbol; its dark print could not be seen on the dark key */
  ha-card.th-instrument .mb.acc { color: var(--in-lit); }
  ha-card.th-instrument .mode.on { box-shadow: inset 0 -2px 0 var(--cc-led), 0 2px 4px rgba(0, 0, 0, 0.5); color: var(--cc-text); }
  ha-card.th-instrument .sw { border-radius: 4px; background: #0b0b0c; box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.9); }
  ha-card.th-instrument .sw::after { border-radius: 3px; background: linear-gradient(180deg, #55565c, #3a3b40); }
  ha-card.th-instrument .sw.on { background: #0b0b0c; }
  ha-card.th-instrument .sw.on::after { background: var(--ec); box-shadow: 0 0 10px var(--ec); }
  ha-card.th-instrument .rv:not(.txt) { font-family: var(--cc-num-font); font-weight: 400; font-size: calc(18px * var(--cc-s)); color: color-mix(in srgb, var(--cc-led) 58%, #fff); }
  ha-card.th-instrument .row.k-battery .rv:not(.txt), ha-card.th-instrument .it.on .rv.tapv { color: var(--in-lit); }
  ha-card.th-instrument .right.hl .rv:not(.txt) { font-size: calc(22px * var(--cc-s)); }
  /* the level bar is the scale itself, lit up to the level, with the needle at its end */
  ha-card.th-instrument .lvl { height: 11px; border-radius: 0; box-shadow: none; background: repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), var(--in-tick) 0 calc(var(--pxo) + var(--px1)), transparent 0 var(--px5)) 0 0 / var(--pxall) 7px no-repeat; }
  ha-card.th-instrument .lvl > div { position: relative; border-radius: 0; clip-path: none; background: none; filter: drop-shadow(0 0 4px color-mix(in srgb, var(--ec) 60%, transparent)); }
  ha-card.th-instrument .lvl > div::before { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), var(--ec) 0 calc(var(--pxo) + var(--px1h)), transparent 0 var(--px5)) 0 0 / var(--pxall) 7px no-repeat; clip-path: inset(0 calc(100% - var(--p, 0%)) 0 0); transition: clip-path 0.5s ease; }
  ha-card.th-instrument .lvl > div::after { content: ''; position: absolute; top: 0; bottom: 0; left: clamp(0px, calc(var(--p, 0%) - 1px), calc(100% - 2.5px)); width: 2.5px; border-radius: 2px; background: var(--ec); transition: left 0.5s ease; }

  /* ---------- Thermal ---------- */
  ha-card.th-thermal {
    --cc-card-bg: #0a0809; --cc-card-border: rgba(255, 140, 60, 0.12); --cc-card-shadow: 0 30px 70px -35px rgba(0, 0, 0, 0.95);
    --cc-tile-bg: #120d10; --cc-tile-border: rgba(255, 255, 255, 0.06); --cc-tile-hover: #1a1216;
    --cc-text: #fbeee4; --cc-muted: #c4a99a; --cc-faint: #8a6f63; --cc-track: rgba(255, 255, 255, 0.1);
    --cc-acc: var(--curio-accent, #ffb02e); --cc-acc2: var(--curio-accent2, #b24bf3); --cc-ok: #ffd36e; --cc-warn: #ff8a2a; --cc-bad: #ff3b3b;
    --cc-r-card: var(--curio-radius, 14px); --cc-r-tile: 6px; --cc-r-ico: 4px; --cc-num-w: 400; --cc-blur: 0px;
    --cc-font: 'Share Tech Mono', 'JetBrains Mono', ui-monospace, monospace; --cc-num-font: var(--cc-font);
  }
  ha-card.th-thermal .head .title { text-transform: uppercase; letter-spacing: 0.3em; font-size: calc(14px * var(--cc-tsk, 1)); }
  ha-card.th-thermal .head::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: #ff3b3b; box-shadow: 0 0 10px #ff3b3b; align-self: flex-end; margin-bottom: calc((16.8px * var(--cc-tsk, 1) - 8px) / 2); animation: cc-blink 2s steps(1) infinite; }
  ha-card.th-thermal .nm, ha-card.th-thermal .eyebrow { text-transform: uppercase; letter-spacing: 0.14em; font-size: 11px; }
  ha-card.th-thermal .tile, ha-card.th-thermal .cell, ha-card.th-thermal .chip {
    --hh: calc(268 + var(--heat) * 142);
    background:
      radial-gradient(90% 80% at 50% 65%, hsl(var(--hh) 95% calc(14% + var(--heat) * 46%) / 0.95), transparent 70%),
      radial-gradient(130% 120% at 20% 0%, hsl(calc(var(--hh) + 25) 85% calc(8% + var(--heat) * 22%)), transparent 75%),
      #0d0a0c;
    border-color: rgba(255, 255, 255, 0.05); box-shadow: none; }
  ha-card.th-thermal .tile::before, ha-card.th-thermal .cell::before { content: ''; position: absolute; inset: max(6px, calc(var(--cc-r-tile) * 0.3)); pointer-events: none; z-index: 0;
    background:
      linear-gradient(#fff, #fff) left top / 10px 1px no-repeat, linear-gradient(#fff, #fff) left top / 1px 10px no-repeat,
      linear-gradient(#fff, #fff) right top / 10px 1px no-repeat, linear-gradient(#fff, #fff) right top / 1px 10px no-repeat,
      linear-gradient(#fff, #fff) left bottom / 10px 1px no-repeat, linear-gradient(#fff, #fff) left bottom / 1px 10px no-repeat,
      linear-gradient(#fff, #fff) right bottom / 10px 1px no-repeat, linear-gradient(#fff, #fff) right bottom / 1px 10px no-repeat;
    opacity: 0; transition: opacity 0.3s; }
  ha-card.th-thermal .tile:where(:not(.inert)):hover::before, ha-card.th-thermal .cell:where(:not(.inert)):hover::before, ha-card.th-thermal .alert::before { opacity: 0.55; }
  ha-card.th-thermal .big { text-shadow: 0 2px 14px rgba(0, 0, 0, 0.6); letter-spacing: 0.02em; }
  ha-card.th-thermal .big .u, ha-card.th-thermal .big .deg, ha-card.th-thermal .sub { color: rgba(255, 240, 230, 0.7); }
  ha-card.th-thermal .ico { background: rgba(0, 0, 0, 0.35); color: rgba(255, 240, 230, 0.85); box-shadow: none !important; }
  ha-card.th-thermal .on .ico, ha-card.th-thermal .alert .ico { background: rgba(0, 0, 0, 0.45); color: #fff; }
  ha-card.th-thermal .spark .ln { stroke: rgba(255, 255, 255, 0.85); }
  ha-card.th-thermal .spark path:first-of-type { opacity: 0.4; }
  ha-card.th-thermal .mb, ha-card.th-thermal .mode { border: 1px solid rgba(255, 255, 255, 0.18); border-radius: 3px; background: rgba(0, 0, 0, 0.35); }
  /* the accent button (a climate's +) keeps the dark key of the theme, so its sign takes the accent instead of dark ink */
  ha-card.th-thermal .mb.acc { color: var(--cc-acc); border-color: color-mix(in srgb, var(--cc-acc) 55%, transparent); }
  ha-card.th-thermal .mode.on { background: var(--cc-acc); color: #1a0d00; border-color: var(--cc-acc); }
  ha-card.th-thermal .sw { border-radius: 3px; }
  ha-card.th-thermal .sw::after { border-radius: 2px; }
  ha-card.th-thermal .row { --hh: calc(268 + var(--heat) * 142); box-shadow: inset 3px 0 0 hsl(var(--hh) 95% calc(25% + var(--heat) * 40%)); border-radius: 3px; } ha-card.th-thermal .row .ovl { border-radius: 3px; }
  ha-card.th-thermal .row + .row { border-top-color: rgba(255, 255, 255, 0.05); }
  ha-card.th-thermal .pill { border-radius: 3px; text-transform: uppercase; letter-spacing: 0.1em; font-size: 10.5px; --pfs: 10.5px; }
  ha-card.th-thermal .heatscale { height: 6px; margin: -4px 2px 14px; border-radius: 2px; background: linear-gradient(90deg, #1b0a3a, #5a1490 20%, #b0207a 40%, #e2432a 60%, #ff9a1f 80%, #fff3b0); position: relative; }
  ha-card.th-thermal .heatscale i { position: absolute; top: -3px; width: 1px; height: 12px; background: #fff; opacity: 0.8; }


  /* ---- alarm ---- */
  /* ---- two targets, timers, updates and dates ---- */
  .rng .rgs { display: flex; gap: 2px; padding: 2px; border-radius: 11px; background: color-mix(in srgb, var(--cc-text) 5%, transparent); min-width: 0; }
  .rg { display: inline-flex; align-items: center; gap: 4px; height: calc(30px * var(--cc-s)); padding: 0 calc(8px * var(--cc-s)); border-radius: 9px; font-size: calc(14px * var(--cc-s)); font-variant-numeric: tabular-nums; color: var(--cc-muted); white-space: nowrap; transition: 0.2s; }
  .rg .ci { width: 13px; height: 13px; flex: none; color: var(--sc); opacity: 0.75; }
  .rg.low, .rng.s-low { --sc: var(--cc-warm, #ff8f4d); } .rg.high, .rng.s-high { --sc: var(--cc-cool, #54b4f0); }
  .rg.on { color: var(--cc-text); font-weight: 600; background: color-mix(in srgb, var(--sc) 20%, transparent); } .rg.on .ci { opacity: 1; }
  ha-card .it .rng .mb.acc { background: var(--sc); color: #111; border-color: transparent; box-shadow: 0 8px 20px -8px var(--sc); }
  .flame.cold { color: var(--cc-cool, #54b4f0); }
  .mb.tx { width: auto; padding: 0 calc(10px * var(--cc-s)); font-size: calc(12.5px * var(--cc-s)); white-space: nowrap; }
  .tmp { flex: none; margin: calc(8px * var(--cc-s)) 0 calc(10px * var(--cc-s)); } .cell > .tmp { margin-bottom: 0; } .tmp.pz { opacity: 0.45; }
  .row > .tmp { position: absolute; left: 0; right: 0; bottom: 0; margin: 0; }
  :is(.k-timer, .k-date) .big:is(.off, .txtv) { line-height: 1.3; }
  .tile.k-timer .big .v, .tile.k-date .big .v { white-space: nowrap; } .it.k-timer:not(.on) .big { color: var(--cc-muted); }
  .gc.ins { position: relative; }
  .gc.ins { color: var(--cc-text); font-weight: 600; background: color-mix(in srgb, var(--btc, var(--ec)) 24%, var(--cvb, transparent)); border-color: color-mix(in srgb, var(--btc, var(--ec)) 46%, transparent); }
  .gc.ins.icn:not(.lk-i) { width: auto; padding: 0 calc(11px * var(--cc-s)) 0 calc(9px * var(--cc-s)); } .gc.ins.icn:not(.lk-i) > span { display: block; }
  .cell.k-update .big.txtv .v { font-size: 0.5em; line-height: 1.2; white-space: normal; overflow-wrap: anywhere; }
  .it.it .gc.ask { color: var(--cc-warn); background: color-mix(in srgb, var(--cc-warn) 16%, transparent); border-color: color-mix(in srgb, var(--cc-warn) 50%, transparent); }
  .on .gc[aria-pressed='false'] { color: var(--cc-muted); background: none; border-color: color-mix(in srgb, var(--cc-text) 12%, transparent); }
  .dst input { flex: 1; min-width: 0; height: calc(36px * var(--cc-s)); padding: 0 4px; text-align: center; font: inherit; font-size: max(16px, calc(17px * var(--cc-s))); font-variant-numeric: tabular-nums; color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 6%, transparent); border: 0; border-radius: 9px; color-scheme: dark; } ha-card.lt .dst input { color-scheme: light; }
  .row .ovl:has(.dst) .ovl-h:has(.ovl-sw) > .ci { display: none; } .row .ovl:has(.rng, .dst) .ovl-s { min-width: 0; }
  .row .ovl:has(.rng, .dst) .ovl-h b { display: none; } .row .ovl:has(.rng, .dst) { gap: 8px; } .row .dst { gap: 5px; } .row .dst input { width: 0; padding: 0; } .row .dst input::-webkit-calendar-picker-indicator { display: none; }
  .dst input::-webkit-calendar-picker-indicator { margin-inline-start: 2px; opacity: 0.6; }
  .albar { position: relative; margin-top: auto; padding-top: calc(14px * var(--cc-s)); }
  .albar + .cbar.pre + .bline { margin-top: 0; padding-top: calc(12px * var(--cc-s)); }
  .alm { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 6px; }
  /* four or five modes on a narrow tile take two lines, so every name stays readable */
  .albar { container-type: inline-size; }
  @container (max-width: 385px) { .alm.n5 { grid-template-columns: repeat(6, minmax(0, 1fr)); } .alm.n5 button { grid-column: span 2; } .alm.n5 button:nth-child(n + 4) { grid-column: span 3; } }
  @container (max-width: 285px) { .alm.n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .tile.tx-center .th > .alc { position: absolute; top: calc(18px * var(--cc-s)); right: calc(14px * var(--cc-s)); }
  .alm button, .ald.wide { position: relative; box-sizing: border-box; height: calc(54px * var(--cc-s)); border-radius: min(13px, calc(var(--cc-r-tile) - 3px)); color: var(--cc-muted); background: color-mix(in srgb, var(--cc-text) 6%, transparent);
    border: 1px solid color-mix(in srgb, var(--cc-text) 8%, transparent); transition: background 0.2s, color 0.2s, border-color 0.2s, transform 0.12s; }
  .alm button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 0 2px; min-width: 0; }
  .alm span { max-width: 100%; font-size: calc(11.5px * var(--cc-s)); font-weight: 500; line-height: 1.15; color: var(--cc-text); white-space: nowrap; }
  .alm .ci { width: calc(19px * var(--cc-s)); height: calc(19px * var(--cc-s)); }
  ha-icon.ci { display: inline-flex; align-items: center; justify-content: center; --mdc-icon-size: 100%; }
  .alm button:hover, .ald:hover { background: color-mix(in srgb, var(--cc-text) 11%, transparent); } .alm button:active, .ald:active { transform: scale(0.97); }
  .ald { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 8px; color: var(--cc-text); font-weight: 600; white-space: nowrap; }
  .ald.wide.wide { display: flex; width: 100%; color: var(--cc-text); font-size: calc(14px * var(--cc-s)); } .ald .ci { width: 17px; height: 17px; flex: none; }
  .ald.inl { height: calc(36px * var(--cc-s)); padding: 0 calc(13px * var(--cc-s)) 0 calc(10px * var(--cc-s)); gap: 7px; border-radius: 11px; font-size: calc(13px * var(--cc-s)); background: color-mix(in srgb, var(--cc-text) 6%, transparent); border: 1px solid color-mix(in srgb, var(--cc-text) 9%, transparent); }
  .ald.inl .ci { width: 16px; height: 16px; }
  .it .ald.hot.hot, .it .ald.hot.hot:hover { color: #160b05; background: var(--ec); border-color: transparent; box-shadow: 0 10px 26px -10px var(--ec); }
  .it.it :is(.ald, .alm button).ask.ask { color: var(--cc-warn); background: color-mix(in srgb, var(--cc-warn) 16%, transparent); border-color: color-mix(in srgb, var(--cc-warn) 50%, transparent); box-shadow: none; }
  .alm .ask span { color: inherit; font-weight: 600; }
  .ask::after { content: ''; position: absolute; left: 10px; right: 10px; bottom: 4px; height: 2px; border-radius: 2px; background: currentColor; transform-origin: left; animation: cc-arm 3s linear forwards; }
  .alc { flex: none; font-family: var(--cc-num-font); font-variant-numeric: tabular-nums; font-size: calc(27px * var(--cc-s)); font-weight: var(--cc-num-w); letter-spacing: -0.02em; line-height: 1; color: color-mix(in srgb, var(--ec) 75%, var(--cc-text)); }
  .it .alc { margin-block: -4px; }
  .row .alc { font-size: calc(20px * var(--cc-s)); }
  .alp { height: 3px; border-radius: 3px; overflow: hidden; background: var(--cc-track); } .alp i { display: block; height: 100%; background: var(--ec); border-radius: inherit; transform-origin: left; transition: transform 1s linear; }
  .albar > .alp { position: absolute; left: 0; right: 0; top: calc(6px * var(--cc-s)); }
  .alp.ind i { width: 35%; animation: cc-alind 1.8s ease-in-out infinite alternate; transition: none; } @keyframes cc-alind { from { transform: translateX(0); } to { transform: translateX(186%); } }
  .k-alarm .big.cnt { color: color-mix(in srgb, var(--ec) 75%, var(--cc-text)); }
  .cell.k-alarm .hword { --cw: 0.62; margin: calc(12px * var(--cc-s)) 0 calc(8px * var(--cc-s)); } .cell.k-alarm:not(.on) .hword { color: var(--cc-muted); }
  /* on a tile that glows a plain colour would drown, so it is lifted towards white. The same in light, where the tiles stay dark */
  ha-card.th-thermal.th-thermal .it.lc :is(.sub, .cl, .m-artist) { color: color-mix(in srgb, var(--lc) 45%, #fff) !important; }
  .k-alarm.opn .sub { color: var(--cc-warn); }
  .k-alarm .sub { font-variant-numeric: tabular-nums; } .k-alarm.on .sub { color: var(--cc-muted); } .k-alarm.alert .sub { color: color-mix(in srgb, var(--ec) 70%, var(--cc-text)); }
  /* the alarm has gone off: the whole item is lit, and its light breathes slowly */
  ha-card .k-alarm.alert:is(.tile, .cell, .chip) { border-color: color-mix(in srgb, var(--ec) 60%, transparent); }
  .k-alarm.alert:is(.tile, .cell, .row, .chip)::after { content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit; pointer-events: none; background: color-mix(in srgb, var(--ec) 17%, transparent); animation: cc-albr 2.4s ease-in-out infinite; }
  .k-alarm { isolation: isolate; } @keyframes cc-albr { 50% { opacity: 0.35; } }
  @media (prefers-reduced-motion: reduce) { .k-alarm::after, .alp i { animation: none !important; } }

  .alpanel { position: fixed; inset: auto; margin: 0; box-sizing: border-box; width: 304px; max-height: calc(100dvh - 16px); overflow-y: auto; padding: 16px; display: none; flex-direction: column; gap: 12px; border-radius: min(22px, calc(var(--cc-r-tile) + 6px)); isolation: isolate;
    background: #15161a; color: var(--cc-text); font-family: var(--cc-font); border: 1px solid color-mix(in srgb, var(--cc-text) 13%, transparent); box-shadow: 0 24px 60px -14px rgba(0, 0, 0, 0.85), 0 2px 10px rgba(0, 0, 0, 0.45); }
  .alpanel:popover-open, .alpanel.nopop { display: flex; animation: cc-menu 0.18s ease; } .alpanel::backdrop { background: rgba(0, 0, 0, 0.35); }
  .alpanel:focus { outline: none; }
  .alpanel.sheet { inset: auto 0 0 0; width: 100%; max-width: none; border-width: 1px 0 0; border-radius: min(26px, calc(var(--cc-r-tile) + 10px)) min(26px, calc(var(--cc-r-tile) + 10px)) 0 0; padding: 20px 20px calc(20px + env(safe-area-inset-bottom)); gap: 14px; }
  .alpanel.sheet:popover-open { animation: cc-sheet 0.28s cubic-bezier(0.2, 0.9, 0.3, 1); } @keyframes cc-sheet { from { transform: translateY(100%); } }
  .alpanel .alg { position: absolute; inset: 0; z-index: -1; background: var(--cc-card-bg); opacity: 0.92; pointer-events: none; }
  .alpanel button { font-family: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .alh { display: flex; align-items: center; gap: 11px; } .alh > div { flex: 1; min-width: 0; } .alh b { display: block; font-size: 15.5px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .alh small { display: block; margin-top: 2px; font-size: 12px; color: var(--cc-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ali { flex: none; width: 36px; height: 36px; display: grid; place-items: center; border-radius: 11px; color: var(--ec); background: color-mix(in srgb, var(--ec) 16%, transparent); } .ali .ci { width: 20px; height: 20px; } .alh .alc { font-size: 24px; }
  .aldots { height: 44px; display: flex; align-items: center; justify-content: center; gap: min(11px, 2%); padding: 0 12px; overflow: hidden; border-radius: 12px; background: color-mix(in srgb, var(--cc-text) 5%, transparent); }
  .aldots i { flex: 0 1 11px; min-width: 4px; height: 11px; border-radius: 50%; background: var(--cc-text); animation: cc-in 0.15s ease; } .aldots em { font-style: normal; font-size: 13.5px; color: var(--cc-muted); }
  .aldots.bad { animation: cc-shake 0.35s ease; background: color-mix(in srgb, var(--cc-bad) 13%, transparent); } .aldots.bad em { color: var(--cc-bad); font-weight: 600; } @keyframes cc-shake { 25% { transform: translateX(-6px); } 50% { transform: translateX(5px); } 75% { transform: translateX(-3px); } }
  .aldots input { all: unset; width: 100%; height: 100%; text-align: center; font-size: 17px; } 
  .alk { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .alk button { height: 50px; border-radius: 13px; border: 1px solid color-mix(in srgb, var(--cc-text) 7%, transparent); font-size: 21px; font-weight: 500; font-variant-numeric: tabular-nums; color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 7%, transparent); transition: background 0.15s, transform 0.1s; touch-action: manipulation; }
  .sheet .alk button { height: 58px; font-size: 23px; } .alk button:active { transform: scale(0.95); background: color-mix(in srgb, var(--cc-text) 18%, transparent); } .alk .fn { display: grid; place-items: center; color: var(--cc-muted); background: none; border-color: transparent; } .alk .ci { width: 23px; height: 23px; } .alk button:disabled { opacity: 0.35; }
  .algo { height: 50px; display: flex; align-items: center; justify-content: center; gap: 8px; border: 0; border-radius: 13px; font-size: 15px; font-weight: 600; color: #160b05; background: var(--cc-acc); } .sheet .algo { height: 54px; } .algo .ci { width: 18px; height: 18px; }
  .ph-pending .algo, .ph-triggered .algo { background: var(--ec); } .algo:disabled { color: var(--cc-muted); background: color-mix(in srgb, var(--cc-text) 7%, transparent); }
  .all { display: flex; flex-direction: column; gap: 7px; } .all button { height: 54px; display: flex; align-items: center; gap: 13px; padding: 0 15px; border-radius: 13px; border: 1px solid color-mix(in srgb, var(--cc-text) 7%, transparent); font-size: 15px; font-weight: 500; color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 6%, transparent); } .all button:hover { background: color-mix(in srgb, var(--cc-text) 11%, transparent); }
  .all span { flex: 1; text-align: left; } .all .ci { width: 20px; height: 20px; color: var(--cc-acc); } .all .ci:last-child { width: 15px; height: 15px; color: var(--cc-faint); transform: rotate(-90deg); }
  /* the panel in each theme's own material */
  ha-card.th-aurora .algo:not(:disabled) { background: linear-gradient(90deg, var(--cc-acc2), color-mix(in srgb, var(--cc-acc2) 60%, #8c64ff)); color: #062320; } ha-card.th-aurora :is(.ph-pending, .ph-triggered) .algo:not(:disabled) { background: var(--ec); } ha-card.th-aurora .all .ci:first-child { color: var(--cc-acc2); }
  ha-card.th-instrument :is(.alk button:not(.fn), .all button, .alm button, .ald) { background: linear-gradient(180deg, #34353a, #26272b); border: 1px solid #44454b; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.06); }
  ha-card.th-instrument .aldots { border-radius: 0; background: repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), var(--in-tick5) 0 calc(var(--pxo) + var(--px1)), transparent 0 calc((100% - var(--px1) - 0.08px) / 8)) 0 100% / 100% 8px no-repeat, repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), var(--in-tick) 0 calc(var(--pxo) + var(--px1)), transparent 0 calc((100% - var(--px1) - 0.08px) / 40)) 0 100% / 100% 5px no-repeat; } ha-card.th-instrument .aldots i { background: var(--cc-led); box-shadow: 0 0 10px var(--cc-led); } ha-card.th-instrument .aldots :is(em, input) { font-family: var(--cc-num-font); font-size: 17px; letter-spacing: 0.06em; } ha-card.th-instrument .aldots em { text-transform: uppercase; } ha-card.th-instrument .aldots.bad em { color: var(--cc-bad); }
  ha-card.th-instrument .alc { font-weight: 300; font-size: calc(32px * var(--cc-s)); letter-spacing: 0; color: var(--in-lit); text-shadow: 0 0 18px color-mix(in srgb, var(--ec) 45%, transparent); } ha-card.th-instrument .row .alc { font-size: calc(25px * var(--cc-s)); } ha-card.th-instrument .alh .alc { font-size: 29px; }
  ha-card.th-instrument .alp { height: 7px; border-radius: 0; background: repeating-linear-gradient(90deg var(--pxin), transparent 0 var(--pxo), var(--in-tick) 0 calc(var(--pxo) + var(--px1)), transparent 0 var(--px5)) 0 0 / var(--pxall) 100% no-repeat; } ha-card.th-instrument .alp:not(.ind) i { border-radius: 0; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--ec) 40%, transparent)); border-right: 2.5px solid var(--ec); } ha-card.th-instrument .alp.ind i { border-radius: 0; opacity: 0.8; }
  ha-card.th-instrument .it .ald.hot { background: linear-gradient(180deg, color-mix(in srgb, var(--ec) 90%, #fff), var(--ec)); border-color: transparent; } ha-card.th-instrument .it :is(.ald, .alm button).ask { background: linear-gradient(180deg, #3d3524, #2a261c); }
  ha-card.th-thermal :is(.alk button, .all button, .alm button, .ald, .aldots, .algo, .ali) { border-radius: 3px; } ha-card.th-thermal :is(.alm button, .ald) { background: rgba(0, 0, 0, 0.4); border: 1px solid rgba(255, 255, 255, 0.18); } ha-card.th-thermal .alm button { color: rgba(255, 240, 230, 0.85); }
  ha-card.th-thermal .alc { color: #fff; } ha-card.th-thermal .k-alarm .sub { color: rgba(255, 240, 230, 0.8); } ha-card.th-thermal .it .ald.hot.hot { background: #fff1e0; color: #2a0500; } ha-card.th-thermal .k-alarm.alert::after { opacity: 0; animation: none; } ha-card.th-thermal .it :is(.ald, .alm button).ask { background: rgba(0, 0, 0, 0.7); }

  /* title_style: a theme's title on any theme. Doubled classes so it wins over the theme's own title */
  /* Nordlys: the title is lit by drifting northern lights, with a glowing veil underneath.
     With a title colour the lights are made from that colour, so it stays Nordlys. */
  ha-card.th-aurora:not([class*='tst-']), ha-card.tst-aurora.tst-aurora { --au1: #7af0d0; --au2: #6fc8ff; --au3: #b68bff; }
  ha-card.th-aurora.tcol:not([class*='tst-']), ha-card.tst-aurora.tst-aurora.tcol {
    --au1: color-mix(in srgb, var(--cc-title-c) 55%, #ffffff); --au2: var(--cc-title-c); --au3: color-mix(in srgb, var(--cc-title-c) 55%, #8c64ff); }
  /* Nordlys: light, airy type whose colour slowly drifts through the northern lights, with a small twinkling star in front */
  ha-card.th-aurora:not([class*='tst-']) .head .title, ha-card.tst-aurora.tst-aurora .head .title {
    font-family: Inter, 'SF Pro Display', 'Segoe UI Variable', 'Segoe UI', Roboto, system-ui, sans-serif; text-transform: none;
    font-size: calc(21px * var(--cc-s) * var(--cc-tsk, 1)); font-weight: 300; letter-spacing: 0.06em;
    background: linear-gradient(90deg, var(--au1), var(--au2), var(--au3), var(--au2), var(--au1)) 0 0 / 250% 100%;
    -webkit-background-clip: text; background-clip: text; color: transparent; animation: cc-aurora 6s ease-in-out infinite alternate; }
  /* a gliding Nordlys title: the colours go on the moving text, since a clipped and moved child can't take its parent's */
  ha-card.th-aurora:not([class*='tst-']) .head.tscr .title, ha-card.tst-aurora.tst-aurora .head.tscr .title { background: none; animation: none; color: inherit; }
  ha-card.th-aurora:not([class*='tst-']) .head.tscr .title .mq, ha-card.tst-aurora.tst-aurora .head.tscr .title .mq {
    background: linear-gradient(90deg, var(--au1), var(--au2), var(--au3), var(--au2), var(--au1)) 0 0 / 250% 100%;
    -webkit-background-clip: text; background-clip: text; color: transparent; animation: cc-aurora 6s ease-in-out infinite alternate; }
  ha-card.th-aurora:not([class*='tst-']) .head::before, ha-card.tst-aurora.tst-aurora .head::before {
    content: ''; width: 7px; height: 7px; align-self: flex-end; margin-bottom: calc((25.2px * var(--cc-s) * var(--cc-tsk, 1) - 7px) / 2); flex: none; transform: rotate(45deg); border-radius: 1.5px;
    background: linear-gradient(135deg, var(--au1), var(--au3)); box-shadow: 0 0 10px var(--au2); animation: cc-twinkle 3s ease-in-out infinite; }
  ha-card.no-tacc.no-tacc.no-tacc .head::before { content: none; display: none; }
  /* room the accent before the title takes, so a long title never pushes it onto a line of its own */
  ha-card.th-instrument .head, ha-card.th-thermal .head, ha-card.th-aurora .head, ha-card.th-pulse .head, ha-card[class*='tst-'] .head { --hlead: 18px; }
  ha-card.tst-glass.tst-glass .head, ha-card.no-tacc.no-tacc.no-tacc .head { --hlead: 0px; }
  @keyframes cc-twinkle { 0%, 100% { transform: rotate(45deg) scale(1); opacity: 1; } 50% { transform: rotate(45deg) scale(0.6); opacity: 0.55; } }
  @keyframes cc-aurora { from { background-position: 0% 0; } to { background-position: 100% 0; } }
  /* the summary follows the title's real size: the small uppercase titles of Instrument and Thermal get a smaller summary */
  ha-card.th-instrument .head, ha-card.th-thermal .head, ha-card.tst-instrument.tst-instrument .head, ha-card.tst-thermal.tst-thermal .head { --cc-tz: calc(0.8 * var(--cc-tsk, 1)); }
  ha-card.tst-glass.tst-glass .head, ha-card.tst-aurora.tst-aurora .head, ha-card.tst-pulse.tst-pulse .head { --cc-tz: var(--cc-tsk, 1); }
  /* title_decoration: a line under the title or a soft background behind it, drawn behind the text so a gradient title keeps its colours */
  ha-card[class*='tdc-'] .head .title { position: relative; }
  ha-card[class*='tdc-'] .head .title::after { content: ''; position: absolute; z-index: -1; pointer-events: none; }
  ha-card.tdc-line .head .title::after { left: 0; right: 0; bottom: -6px; height: 2px; border-radius: 2px;
    background: linear-gradient(90deg, var(--cc-title-c, var(--cc-acc)) 0, var(--cc-title-c, var(--cc-acc)) 30px, color-mix(in srgb, var(--cc-title-c, var(--cc-acc)) 55%, transparent) 30px, transparent 100%);
    box-shadow: -2px 0 10px -2px color-mix(in srgb, var(--cc-title-c, var(--cc-acc)) 60%, transparent); }
  ha-card.tdc-line.ta-center .head .title::after { background: linear-gradient(90deg, transparent, var(--cc-title-c, var(--cc-acc)) 50%, transparent); box-shadow: none; }
  ha-card.tdc-line.ta-right .head .title::after { background: linear-gradient(270deg, var(--cc-title-c, var(--cc-acc)) 0, var(--cc-title-c, var(--cc-acc)) 30px, color-mix(in srgb, var(--cc-title-c, var(--cc-acc)) 55%, transparent) 30px, transparent 100%); }
  ha-card.tdc-line .head { margin-bottom: calc(var(--cc-gap) + 10px); }
  ha-card.tdc-fill .head .title { padding: 3px 12px; margin: 0 2px; }
  ha-card.tdc-fill .head .title::after { inset: 0; border-radius: 10px; background: color-mix(in srgb, var(--cc-title-c, var(--cc-acc)) 14%, transparent); }
  /* title_animation: drawn with opacity and drop-shadow, so it also works on gradient titles. Aurora keeps its colour drift */
  ha-card { --tas: 1; } ha-card.tsp-slow { --tas: 1.8; } ha-card.tsp-fast { --tas: 0.55; }
  ha-card.tan-pulse .head .title { animation: cc-tpulse calc(2s * var(--tas)) ease-in-out infinite; }
  ha-card.tan-blink .head .title { animation: cc-tflash calc(1.6s * var(--tas)) ease-out infinite; }
  @keyframes cc-tflash { 0%, 45%, 100% { filter: none; text-shadow: none; } 8% { filter: brightness(1.5); text-shadow: 0 0 14px color-mix(in srgb, var(--cc-title-c, var(--cc-acc)) 80%, transparent); } }
  ha-card.tan-glow .head .title { animation: cc-tglow calc(2.4s * var(--tas)) ease-in-out infinite; }
  ha-card.th-aurora.tan-pulse:not([class*='tst-']) .head .title, ha-card.tst-aurora.tst-aurora.tan-pulse .head .title { animation: cc-aurora 6s ease-in-out infinite alternate, cc-tpulse calc(2s * var(--tas)) ease-in-out infinite; }
  ha-card.th-aurora.tan-blink:not([class*='tst-']) .head .title, ha-card.tst-aurora.tst-aurora.tan-blink .head .title { animation: cc-aurora 6s ease-in-out infinite alternate, cc-blink calc(1.2s * var(--tas)) steps(1, end) infinite; }
  ha-card.th-aurora.tan-glow:not([class*='tst-']) .head .title, ha-card.tst-aurora.tst-aurora.tan-glow .head .title { animation: cc-aurora 6s ease-in-out infinite alternate, cc-tglow calc(2.4s * var(--tas)) ease-in-out infinite; }
  @keyframes cc-tpulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
  @keyframes cc-tglow { 0%, 100% { filter: drop-shadow(0 0 0 transparent); } 50% { filter: drop-shadow(0 0 8px color-mix(in srgb, var(--cc-title-c, var(--cc-acc)) 80%, transparent)); } }
  @media (prefers-reduced-motion: reduce) { ha-card .head .title { animation: none !important; } }
  /* Pulse: a beating accent bar in front, light weight with a tight, modern cut */
  ha-card.th-pulse:not([class*='tst-']) .head .title, ha-card.tst-pulse.tst-pulse .head .title {
    font-family: Inter, 'SF Pro Display', 'Segoe UI Variable', 'Segoe UI', Roboto, system-ui, sans-serif; text-transform: none;
    font-size: calc(19px * var(--cc-s) * var(--cc-tsk, 1)); font-weight: 650; letter-spacing: -0.03em; }
  ha-card.th-pulse:not([class*='tst-']) .head::before, ha-card.tst-pulse.tst-pulse .head::before {
    content: ''; width: 4px; height: calc(18px * var(--cc-s) * var(--cc-tsk, 1)); border-radius: 3px; align-self: flex-end; margin: 0 -2px calc(2.4px * var(--cc-s) * var(--cc-tsk, 1)) 0;
    background: var(--cc-acc, #ff8a3d); box-shadow: 0 0 12px color-mix(in srgb, var(--cc-acc, #ff8a3d) 70%, transparent); animation: cc-beat 2.4s ease-in-out infinite; }
  @keyframes cc-beat { 0%, 70%, 100% { transform: scaleY(1); } 78% { transform: scaleY(1.35); } 86% { transform: scaleY(0.85); } }
  @media (prefers-reduced-motion: reduce) { ha-card .head::before { animation: none !important; } }
  ha-card.tst-glass.tst-glass .head .title {
    font-family: Inter, 'SF Pro Display', 'Segoe UI Variable', 'Segoe UI', Roboto, system-ui, sans-serif; text-transform: none;
    font-size: calc(20px * var(--cc-s) * var(--cc-tsk, 1)); font-weight: 500; letter-spacing: -0.01em; }
  ha-card.ts-l.tst-glass.tst-glass .head .title { font-weight: 600; }
  ha-card.tst-glass.tst-glass .head::before { content: none; }
  ha-card.tst-instrument.tst-instrument .head .title { font-family: Inter, 'Segoe UI', Roboto, system-ui, sans-serif; text-transform: uppercase; font-size: calc(14px * var(--cc-tsk, 1)); font-weight: 500; letter-spacing: 0.32em; }
  ha-card.tst-instrument.tst-instrument .head::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--cc-led, #f0b04f); box-shadow: 0 0 10px var(--cc-led, #f0b04f); align-self: flex-end; margin-bottom: calc((16.8px * var(--cc-tsk, 1) - 8px) / 2); animation: none; }
  ha-card.tst-thermal.tst-thermal .head .title { font-family: 'Share Tech Mono', 'JetBrains Mono', ui-monospace, monospace; text-transform: uppercase; font-size: calc(14px * var(--cc-tsk, 1)); font-weight: 400; letter-spacing: 0.3em; }
  ha-card.tst-thermal.tst-thermal .head::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: #ff3b3b; box-shadow: 0 0 10px #ff3b3b; align-self: flex-end; margin-bottom: calc((16.8px * var(--cc-tsk, 1) - 8px) / 2); animation: cc-blink 2s steps(1) infinite; }
`;
