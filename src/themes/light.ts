import { css } from 'lit';

/* The light versions of the themes (class lt, see scheme.ts). Dark stays exactly as the themes draw it.
   Glass becomes frosted white glass, Aurora a pale sky with the same colours, Instrument a light aluminium case with
   its numbers printed in dark ink over the scale. Pulse already follows Home Assistant; it only needs fixed colours
   when the card itself chooses dark or light. Thermal has no light version. */
export const lightStyles = css`
  /* ---------- Glass ---------- */
  ha-card.th-glass.lt {
    --cc-card-bg: radial-gradient(120% 80% at 0% 0%, rgba(238, 155, 93, 0.13), transparent 55%), radial-gradient(90% 70% at 100% 0%, rgba(91, 156, 240, 0.11), transparent 60%), linear-gradient(180deg, #ffffff, #f6f4f1);
    --cc-card-border: rgba(40, 30, 20, 0.09);
    --cc-card-shadow: 0 30px 60px -38px rgba(40, 30, 20, 0.45), inset 0 1px 0 #fff;
    --cc-card-solid: #fbfaf8;
    --cc-tile-bg: rgba(40, 30, 20, 0.035); --cc-tile-border: rgba(40, 30, 20, 0.08); --cc-tile-hover: rgba(40, 30, 20, 0.06);
    --cc-text: #1f1c19; --cc-muted: #655e56; --cc-faint: #8f877e; --cc-track: rgba(40, 30, 20, 0.1);
    --cc-acc: var(--curio-accent, #d9732f); --cc-acc2: var(--curio-accent2, #3f82dc); --cc-ok: #23a466; --cc-warn: #c98a12; --cc-bad: #e0463a;
  }
  /* always dark on a light dashboard: the glass keeps its own dark pane instead of taking Home Assistant's white card */
  ha-card.th-glass.sch-dark.ha-lt {
    --cc-card-bg: radial-gradient(120% 80% at 0% 0%, rgba(238, 155, 93, 0.10), transparent 55%), radial-gradient(90% 70% at 100% 0%, rgba(91, 156, 240, 0.08), transparent 60%), linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.02)), #141518;
  }

  /* ---------- Aurora ---------- */
  ha-card.th-aurora.lt {
    --cc-card-bg: radial-gradient(120% 90% at 0% 0%, rgba(38, 190, 170, 0.2), transparent 55%), radial-gradient(90% 80% at 100% 0%, rgba(124, 77, 255, 0.15), transparent 60%), linear-gradient(180deg, #f5fbfb, #f4f2fb);
    --cc-card-border: rgba(20, 110, 100, 0.15);
    --cc-card-shadow: 0 30px 70px -40px rgba(30, 40, 80, 0.45), inset 0 1px 0 #fff;
    --cc-card-solid: #f6f8fb;
    --cc-tile-bg: rgba(255, 255, 255, 0.6); --cc-tile-border: rgba(20, 60, 70, 0.1); --cc-tile-hover: rgba(255, 255, 255, 0.85);
    --cc-text: #12272b; --cc-muted: #4d666d; --cc-faint: #8aa0a6; --cc-track: rgba(18, 39, 43, 0.1);
    --cc-acc: var(--curio-accent, #e8732f); --cc-acc2: var(--curio-accent2, #0f9a89); --cc-ok: #0f9a89; --cc-warn: #c98a12; --cc-bad: #e0465f;
  }
  ha-card.th-aurora.lt .bgfx::before { opacity: 0.75; }
  ha-card.th-aurora.lt .tile.on .mode.on, ha-card.th-aurora.lt .mb.acc, ha-card.th-aurora.lt .algo:not(:disabled) { color: #fff; }
  /* the title's moving colours, darker so they read on the pale sky */
  ha-card.th-aurora.lt:not([class*='tst-']), ha-card.lt.tst-aurora.tst-aurora { --au1: #0b8068; --au2: #1f72b5; --au3: #7448d0; }
  ha-card.lt.th-aurora.tcol:not([class*='tst-']), ha-card.lt.tst-aurora.tst-aurora.tcol {
    --au1: color-mix(in srgb, var(--cc-title-c) 65%, #000000); --au2: color-mix(in srgb, var(--cc-title-c) 85%, #000000); --au3: color-mix(in srgb, var(--cc-title-c) 60%, #5a2fc0); }
  ha-card.lt.th-aurora:not([class*='tst-']) .head .title, ha-card.lt.tst-aurora.tst-aurora .head .title { font-weight: 400; }

  /* ---------- Instrument ---------- */
  ha-card.th-instrument.lt {
    --cc-card-bg: linear-gradient(180deg, #eeede9, #dddbd5); --cc-card-border: #c6c4bd;
    --cc-card-shadow: 0 26px 50px -30px rgba(40, 38, 30, 0.5), inset 0 1px 0 #fff;
    --cc-card-solid: #e9e8e4;
    --cc-tile-bg: linear-gradient(180deg, #f6f5f2, #e6e4df); --cc-tile-border: #cbc9c2; --cc-tile-hover: linear-gradient(180deg, #fafaf8, #ebe9e4);
    --cc-text: #24231e; --cc-muted: #5f5d56; --cc-faint: #87857d; --cc-track: #c9c7c0;
    /* a small coloured word printed on the case takes a darker amber */
    --cc-print: color-mix(in srgb, var(--cc-led) 45%, #2e1c00);
  }
  ha-card.th-instrument.lt :is(.tile, .cell) { box-shadow: inset 0 1px 0 #fff, 0 6px 14px -9px rgba(40, 38, 30, 0.45); }
  ha-card.th-instrument.lt :is(.tile, .cell):is(.on, .alert) { border-color: color-mix(in srgb, var(--ec) 60%, #7a776f); box-shadow: inset 0 1px 0 #fff, 0 0 0 1px color-mix(in srgb, var(--ec) 25%, transparent); }
  ha-card.th-instrument.lt.no-iborder :is(.tile, .cell) { box-shadow: 0 6px 14px -9px rgba(40, 38, 30, 0.45); }
  ha-card.th-instrument.lt :is(.it, .alpanel) { --in-lit: #24231e; }
  /* numbers and words are printed in ink, and only the needle keeps the colour. Fremhævet prints them in a deep shade of it */
  ha-card.th-instrument.lt :is(.big, .hword, .alc) { text-shadow: none; } ha-card.th-instrument.lt .scl .nd::before { background: color-mix(in srgb, var(--ec) 88%, #3a2a00); box-shadow: none; }
  ha-card.th-instrument.lt :is(.on, .alert, .k-number, .k-battery, .k-climate) .big.hero, ha-card.th-instrument.lt :is(.on, .alert) .hword, ha-card.th-instrument.lt .alc { color: color-mix(in srgb, var(--ec) 52%, #1c1608); }
  ha-card.th-instrument.lt .rv:not(.txt) { color: var(--cc-text); }
  ha-card.th-instrument.lt :is(.lvl > div, .alp i) { --ec2: color-mix(in srgb, var(--ec) 82%, #1c1608); filter: none; }
  ha-card.th-instrument.lt .lvl > div::before { background-image: linear-gradient(90deg, var(--ec2) 1.5px, transparent 0); } ha-card.th-instrument.lt .lvl > div::after { background: var(--ec2); }
  ha-card.th-instrument.lt .ico { background: color-mix(in srgb, var(--cc-acc2) 55%, #8a887f); }
  ha-card.th-instrument.lt .on .ico, ha-card.th-instrument.lt .alert .ico { background: var(--ec); box-shadow: 0 0 8px color-mix(in srgb, var(--ec) 70%, transparent); }
  /* the keys: light keys with dark print, the lit edge stays */
  ha-card.th-instrument.lt :is(.mb, .mode) { background: linear-gradient(180deg, #fbfbf9, #e8e6e1); border-color: #c3c1ba; color: #2e2d28; box-shadow: 0 1px 3px rgba(40, 38, 30, 0.3), inset 0 1px 0 #fff; }
  ha-card.th-instrument.lt .mode.on { box-shadow: inset 0 -2px 0 var(--cc-led), 0 1px 3px rgba(40, 38, 30, 0.3); color: #24231e; }
  ha-card.th-instrument.lt .mb.acc { background: linear-gradient(180deg, color-mix(in srgb, var(--cc-led) 85%, #fff), var(--cc-led)); color: #2a1a00; border-color: transparent; }
  ha-card.th-instrument.lt :is(.alk button:not(.fn), .all button, .alm button, .ald) { background: linear-gradient(180deg, #fbfbf9, #e8e6e1); border-color: #c3c1ba; color: #2e2d28; box-shadow: 0 1px 3px rgba(40, 38, 30, 0.3), inset 0 1px 0 #fff; }
  ha-card.th-instrument.lt .sw { background: #c9c7c0; box-shadow: inset 0 1px 3px rgba(40, 38, 30, 0.45); }
  ha-card.th-instrument.lt .sw::after { background: linear-gradient(180deg, #ffffff, #e2e0da); }
  ha-card.th-instrument.lt .sw.on { background: #2a2b2f; }
  ha-card.th-instrument.lt.ix-engrave :is(.ico-real .ico, .it.own-ico .ico) { color: #8d8b84; }
  ha-card.th-instrument.lt.ix-engrave :is(.ico-real .ico, .it.own-ico .ico) :is(ha-state-icon, img) { filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.9)) drop-shadow(0 -1px 0 rgba(40, 38, 30, 0.35)); }
  ha-card.th-instrument.lt.ix-engrave :is(.ico-real :is(.on, .alert) .ico, .it.own-ico:is(.on, .alert) .ico) { color: color-mix(in srgb, var(--ec) 80%, #000); }
  ha-card.th-instrument.lt.ix-key :is(.ico-real .ico, .it.own-ico .ico) { background: linear-gradient(180deg, #fbfbf9, #e8e6e1); color: #5f5d56; border-color: #c3c1ba; box-shadow: 0 1px 3px rgba(40, 38, 30, 0.3), inset 0 1px 0 #fff; }
  ha-card.th-instrument.lt.ix-key :is(.ico-real :is(.on, .alert) .ico, .it.own-ico:is(.on, .alert) .ico) { background: linear-gradient(180deg, #fbfbf9, #e8e6e1); color: #24231e; }

  /* ---------- Pulse: fixed colours only when the card's choice differs from Home Assistant's; otherwise it keeps following it ---------- */
  ha-card.th-pulse.lt { --cc-card-solid: var(--ha-card-background, var(--card-background-color, #ffffff)); }
  ha-card.th-pulse.sch-dark.ha-lt { --cc-card-bg: #1c1c1e; --cc-text: #f2f2f2; --cc-muted: #9a9a9f; --cc-card-solid: #1c1c1e; }
  ha-card.th-pulse.sch-light:not(.ha-lt) { --cc-card-bg: #ffffff; --cc-text: #212121; --cc-muted: #6b6b70; --cc-card-solid: #ffffff; --cc-card-border: rgba(0, 0, 0, 0.07); }

  /* ---------- shared by every light version ---------- */
  /* a lamp with cold or neutral white light: its icon and its switch keep the tone but get dark enough to be seen on a light card.
     Instrument's switch has a dark track of its own, and an icon with its own colour keeps it */
  ha-card.lt .it.pale { --pale: color-mix(in srgb, var(--ec) 42%, #46536a); } ha-card.lt .it.pale:not(.icc) .ico { --ec: var(--pale); }
  ha-card.lt:not(.th-instrument) .it.pale .sw.on { background: var(--pale); }
  ha-card.lt { color-scheme: light; }
  /* the big play button is dark on a light card, so its symbol is light */
  ha-card.lt.lt .mctl.lg .mb.pp { color: #fff; }
  /* small coloured words keep their colour but get dark enough to read on white */
  ha-card.lt .pill.acc { color: color-mix(in srgb, var(--cc-acc) 72%, var(--cc-text)); }
  ha-card.lt .pill.pcol { color: color-mix(in srgb, var(--cc-pill-c) 58%, var(--cc-text)); }
  ha-card.lt .it.lc :is(.sub, .cl, .m-artist) { color: color-mix(in srgb, var(--lc) 48%, var(--cc-text)) !important; }
  ha-card.lt .pill.bad { color: color-mix(in srgb, var(--cc-bad) 80%, var(--cc-text)); }
  ha-card.th-instrument.lt .pill.acc { color: var(--cc-print); }
  ha-card.lt .ovl-s .slider .knob { background: var(--cc-text) !important; }
  ha-card.lt .ovl { --ovl: var(--cc-card-solid); --ovl0: #ffffff; }
  /* a dark card with see-through background on a light dashboard (Thermal is always dark): what shows through is
     blurred and dimmed, so the card stays dark and readable, and lower opacity still shows more of the page behind */
  ha-card.bg-op.ha-lt:not(.lt) { backdrop-filter: blur(max(var(--cc-blur, 0px), 14px)) brightness(0.22) saturate(0.8); -webkit-backdrop-filter: blur(max(var(--cc-blur, 0px), 14px)) brightness(0.22) saturate(0.8); }
  ha-card.ha-lt:not(.lt) .ovl { --ovl: #141518; }
  ha-card.th-pulse.sch-dark.ha-lt .ovl { --ovl: #1c1c1e; }
  ha-card.ha-lt:not(.lt) .ind-bubble { border-color: #141518; }
  ha-card.lt .selmenu { background: var(--cc-card-solid); box-shadow: 0 18px 40px -14px rgba(0, 0, 0, 0.35), 0 2px 8px rgba(0, 0, 0, 0.12); }
  ha-card.lt :is(.gc, .ob):is(.icn, .lk-i).peek > span { box-shadow: 0 8px 24px -10px rgba(0, 0, 0, 0.35); border: 1px solid color-mix(in srgb, var(--cc-text) 10%, transparent); }
  ha-card.lt :is(.ob.open, .ob.lit) { color: #111; }
  /* on a player's cover the chips' text leans more on the text colour, so it can be read there too */
  ha-card.lt .tile.media .bgart::after { filter: grayscale(1) invert(1) brightness(0.62) contrast(1.5); mix-blend-mode: screen; }
  ha-card.lt .tile.media.has-art.on .gc:not(.open) { color: color-mix(in srgb, var(--btc, var(--ec)) 38%, var(--cc-text)); }
  ha-card.lt .ind-bubble.txt { color: color-mix(in srgb, var(--ic, var(--cc-muted)) 70%, #000); }
  ha-card.lt .ind-bubble { border-color: var(--cc-card-solid); }
`;
