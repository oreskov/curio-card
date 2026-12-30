import { css } from 'lit';

/* Layout and parts shared by every theme. Themes only set variables and add their own touches. */
export const baseStyles = css`
  :host { display: block; }
  ha-card {
    display: block; position: relative; overflow: hidden; isolation: isolate;
    background: var(--cc-card-bg); border: 1px solid var(--cc-card-border); border-radius: var(--cc-r-card);
    box-shadow: var(--cc-card-shadow); color: var(--cc-text); padding: var(--cc-pad);
    font-family: var(--cc-font); -webkit-font-smoothing: antialiased;
    backdrop-filter: blur(var(--cc-blur)); -webkit-backdrop-filter: blur(var(--cc-blur));
    --cc-pad: 18px; --cc-gap: 12px; --cc-s: 1;
    container: cc / inline-size;
  }
  /* card options from the editor; they win over the theme */
  ha-card.bg-none { background: none; border-color: transparent; box-shadow: none; backdrop-filter: none; -webkit-backdrop-filter: none; padding: 0; }
  ha-card.bg-none .bgfx { display: none; }
  /* with no card around them nothing has a corner to be cut by: title accents, glows, the pill and the items' shadows may reach past the edge */
  ha-card.bg-none { overflow: visible; }
  ha-card.bg-op { background: none; }
  ha-card.bg-op::before { content: ''; position: absolute; inset: 0; z-index: -2; pointer-events: none; border-radius: inherit; background: var(--cc-card-bg); opacity: var(--cc-op); }
  ha-card.bg-op .bgfx { opacity: var(--cc-op); }
  ha-card.no-border { border-color: transparent; }
  ha-card.no-shadow { box-shadow: none; }
  /* doubled class: must win over each theme's own radii, which come later */
  ha-card.rad.rad { --cc-r-card: var(--cc-rad); --cc-r-tile: min(var(--cc-rad), 18px); }
  /* the elements' own corners win over the card's; what sits inside a tile keeps clear of them */
  ha-card.irad.irad.irad { --cc-r-tile: var(--cc-irad); }
  ha-card.irad.irad.irad .chip { border-radius: var(--cc-irad); }
  ha-card.irad .tile.media .art { border-radius: clamp(3px, calc(var(--cc-r-tile) - 4px), 14px); }
  ha-card.irad .tile.media.compact .art { border-radius: clamp(3px, calc(var(--cc-r-tile) - 4px), 11px); }
  /* title size is a factor, so themes with their own title size (instrument, thermal) follow S/M/L too */
  ha-card.ts-s { --cc-tsk: 0.8; }
  ha-card.ts-l { --cc-tsk: 1.3; }
  ha-card.ts-l .head .title { font-weight: 600; }
  ha-card.ta-center .head { justify-content: center; text-align: center; }
  ha-card.ta-center .head .sp { display: none; }
  /* fill and border of the items are independent */
  ha-card.no-fill .tile, ha-card.no-fill .cell, ha-card.no-fill .chip { background: transparent !important; box-shadow: none; backdrop-filter: none; }
  ha-card.no-fill:not(.no-iborder) .tile, ha-card.no-fill:not(.no-iborder) .cell, ha-card.no-fill:not(.no-iborder) .chip { border-color: color-mix(in srgb, var(--cc-text) 14%, transparent) !important; }
  ha-card.no-fill .tile::before, ha-card.no-fill .cell::before { display: none; }
  ha-card.no-iborder .tile, ha-card.no-iborder .cell, ha-card.no-iborder .chip { border-color: transparent !important; }
  ha-card.no-name .it:not(.show-nm) .nm, .it.hide-nm .nm { display: none; }
  .items > .it.wide { grid-column: span 2; }
  ha-card.ta-right .head { flex-direction: row-reverse; text-align: right; }
  /* items that do not fill the width */
  /* the items keep their own width and wrap, so centre really is the centre of what is there */
  ha-card.al-start:not(.l-list):not(.l-chips) .items:not(.cols), ha-card.al-center:not(.l-list):not(.l-chips) .items:not(.cols), ha-card.al-end:not(.l-list):not(.l-chips) .items:not(.cols) {
    display: flex; flex-wrap: wrap; }
  ha-card[class*='al-']:not(.l-list):not(.l-chips) .items:not(.cols) > .it { flex: none; width: min(calc(var(--cc-minw) * var(--cc-s)), 100%); }
  ha-card[class*='al-']:not(.l-list):not(.l-chips) .items:not(.cols) > .it.wide { width: min(calc(var(--cc-minw) * var(--cc-s) * 2 + var(--cc-gap)), 100%); }
  ha-card.al-center .items { justify-content: center; } ha-card.al-end .items { justify-content: flex-end; }
  ha-card.al-center.l-chips .items { justify-content: center; } ha-card.al-end.l-chips .items { justify-content: flex-end; }
  ha-card.al-center.l-list .items { align-items: center; } ha-card.al-end.l-list .items { align-items: flex-end; }
  ha-card.al-center.l-list .row, ha-card.al-end.l-list .row, ha-card.al-start.l-list .row { width: min(100%, 520px); }
  /* text alignment inside an item */
  .it.tx-center { text-align: center; } .it.tx-right { text-align: right; }
  .tile.tx-center .th { flex-direction: column; } .tile.tx-center .th .txt { flex: none; max-width: 100%; }
  .tile.tx-center .th > .sw, .tile.tx-center .th > .dot, .tile.tx-center .th > .flame, .tile.tx-center .th > .lk { position: absolute; top: calc(14px * var(--cc-s)); right: calc(14px * var(--cc-s)); }
  .tile.tx-right .th { flex-direction: row-reverse; }
  /* a tile stretched by a taller neighbour (see _fitTall): the toggle moves down to the button row, where the neighbour has its
     buttons, and the name and its line stay on top in line with the neighbours. Alone, the tile stays compact */
  .tile > .swbar { display: none; }
  .tile.tall > .th > .sw { display: none; }
  .tile.tall > .th { min-height: var(--thmin, auto); } .tile.tall.thm:not(.tx-center) > .th { align-items: flex-start; }
  .tile.tall > .swbar { display: flex; justify-content: flex-start; margin-top: auto; padding-top: calc(10px * var(--cc-s)); }
  .tile.tall.tx-center > .swbar { justify-content: center; } .tile.tall.tx-right > .swbar { justify-content: flex-end; }
  .tile.tall.ba-left > .swbar { justify-content: flex-start; } .tile.tall.ba-center > .swbar { justify-content: center; } .tile.tall.ba-right > .swbar { justify-content: flex-end; }
  .it.tx-center .big, .it.tx-center .obtns, .it.tx-center .selopts, .it.tx-center .ch { justify-content: center; }
  .it.tx-right .big, .it.tx-right .obtns, .it.tx-right .selopts { justify-content: flex-end; }
  .cell.tx-center { align-items: center; } .cell.tx-right { align-items: flex-end; }
  /* icon_position */
  ha-card.icp-right .row > .ico { order: 9; } ha-card.icp-right .row > .right { order: 8; }
  ha-card.icp-right .row > .ind-dot, ha-card.icp-right .row > .ind-bubble { left: auto; right: calc(4px * var(--cc-s)); }
  ha-card.icp-right .chip { padding: 6px 6px 6px 15px; } ha-card.icp-right .chip > .ico-wrap { order: 9; }
  ha-card.icp-right .tile .th > .txt { order: 1; } ha-card.icp-right .tile .th > .ico { order: 2; } ha-card.icp-right .tile .th > :not(.ico):not(.txt) { order: 3; }
  ha-card.icp-top .tile:not(.media) .th { display: grid; grid-template-columns: 1fr auto; align-items: start; row-gap: calc(10px * var(--cc-s)); }
  ha-card.icp-top .tile:not(.media) .th > .ico { grid-area: 1 / 1; justify-self: start; }
  ha-card.icp-top .tile:not(.media) .th > .txt { grid-area: 2 / 1 / 3 / 3; }
  ha-card.icp-top .tile:not(.media) .th > :not(.ico):not(.txt) { grid-area: 1 / 2; }
  ha-card.icp-top .tile.tx-center:not(.media) .th > .ico { justify-self: center; grid-column: 1 / 3; } ha-card.icp-top .tile.tx-right:not(.media) .th > .ico { justify-self: end; }
  ha-card.icp-tc .cell .ch { justify-content: center; position: relative; } ha-card.icp-tc .cell .ch .st { position: absolute; top: 0; right: 0; }
  ha-card.icp-tr .cell .ch { flex-direction: row-reverse; }
  .row.tx-center .txt { text-align: center; } .row.tx-right .txt { text-align: right; }
  .chip.tx-center { justify-content: center; }
  .items.c1 > .it.wide { grid-column: auto; }
  .ico.tap { cursor: pointer; } .ico.noact { cursor: default; }
  .grp-h.fixed { cursor: default; }

  /* select entities: a button with the current choice, and the choices right below it */
  .selb { display: inline-flex; align-items: center; justify-content: space-between; gap: 8px; max-width: 100%; min-width: 0;
    padding: calc(7px * var(--cc-s)) calc(12px * var(--cc-s)); border-radius: 11px; font-size: calc(13px * var(--cc-s)); font-weight: 500;
    background: color-mix(in srgb, var(--btc, var(--ec)) 13%, transparent); color: color-mix(in srgb, var(--btc, var(--ec)) 60%, var(--cc-text));
    border: 1px solid color-mix(in srgb, var(--btc, var(--ec)) 26%, transparent); transition: 0.2s; }
  .selb span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .selb .ci { width: 15px; height: 15px; transition: transform 0.25s; flex: none; }
  .selb.open .ci { transform: rotate(180deg); }
  .selb:hover { background: color-mix(in srgb, var(--btc, var(--ec)) 20%, transparent); }
  .selb.wide { display: flex; width: 100%; margin-top: calc(14px * var(--cc-s)); padding: calc(11px * var(--cc-s)) calc(14px * var(--cc-s)); font-size: calc(15px * var(--cc-s)); }
  .selopts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; max-height: 240px; overflow-y: auto; animation: cc-in 0.2s ease; }
  .selopts.inrow { flex-basis: 100%; margin: 4px 0 2px; }
  /* a select's choices as a menu by its button, in the top layer (popover). It keeps the card's own colours and font */
  .selmenu { position: fixed; inset: auto; margin: 0; z-index: 9; box-sizing: border-box; display: none; flex-direction: column; padding: 6px; overflow: hidden;
    border-radius: min(14px, calc(var(--cc-r-tile, 14px) + 2px)); background: #15161a; color: var(--cc-text); font: inherit; font-family: inherit;
    border: 1px solid color-mix(in srgb, var(--cc-text) 13%, transparent); box-shadow: 0 18px 44px -12px rgba(0, 0, 0, 0.8), 0 2px 10px rgba(0, 0, 0, 0.45); }
  .selmenu:popover-open, .selmenu.nopop { display: flex; animation: cc-menu 0.16s ease; }
  .selmenu.up { transform-origin: bottom right; }
  @keyframes cc-menu { from { opacity: 0; transform: translateY(-4px) scale(0.98); } }
  .selmenu::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--cc-card-bg); opacity: 0.9; pointer-events: none; }
  .selmenu .sm-l { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 2px; scrollbar-width: thin; }
  .selmenu .sm-l button { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; padding: 9px 10px; border: 0; border-radius: 9px;
    background: none; color: inherit; font: inherit; font-size: calc(13.5px * var(--cc-s, 1)); line-height: 1.3; text-align: left; cursor: pointer; overflow-wrap: anywhere; }
  .selmenu .sm-l button:hover, .selmenu .sm-l button:focus-visible { background: color-mix(in srgb, var(--cc-text) 9%, transparent); outline: none; }
  .selmenu .sm-l button:focus-visible { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ec, var(--cc-acc)) 70%, transparent); }
  .selmenu .sm-l button.on { color: var(--ec, var(--cc-acc)); background: color-mix(in srgb, var(--ec, var(--cc-acc)) 13%, transparent); font-weight: 600; }
  .selmenu .sm-l button svg { width: 16px; height: 16px; flex: none; }
  .selmenu .sm-q { flex: none; display: flex; align-items: center; gap: 8px; margin: 0 0 6px; padding: 0 10px; border-radius: 9px; background: color-mix(in srgb, var(--cc-text) 7%, transparent); }
  .selmenu .sm-q:focus-within { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ec, var(--cc-acc)) 60%, transparent); }
  .selmenu .sm-q svg { width: 15px; height: 15px; flex: none; color: var(--cc-muted); }
  .selmenu .sm-q input { flex: 1; min-width: 0; padding: 9px 0; border: 0; outline: none; background: none; color: inherit; font: inherit; font-size: max(16px, calc(13px * var(--cc-s, 1))); }
  @media (hover: hover) and (pointer: fine) { .selmenu .sm-q input { font-size: calc(13px * var(--cc-s, 1)); } }
  .selmenu .sm-q input::placeholder { color: var(--cc-faint); }
  .selmenu .sm-none { padding: 10px; font-size: 12.5px; color: var(--cc-muted); }
  @media (prefers-reduced-motion: reduce) { .selmenu:popover-open { animation: none; } }

  .selopts.span { grid-column: 1 / -1; flex: 1 0 100%; margin: 0; padding: 10px; border-radius: 14px; background: color-mix(in srgb, var(--cc-text) 4%, transparent); }
  .selopts button { padding: 7px 12px; border-radius: 99px; font-size: calc(12.5px * var(--cc-s)); color: var(--cc-muted);
    background: color-mix(in srgb, var(--cc-text) 6%, transparent); border: 1px solid color-mix(in srgb, var(--cc-text) 8%, transparent); transition: 0.2s; }
  .selopts button:hover { color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 10%, transparent); }
  .selopts button.on { color: var(--cc-on-acc, #111); background: var(--ec); border-color: transparent; font-weight: 600; }
  .row:has(.selopts.inrow) { flex-wrap: wrap; }
  /* image and camera pictures, and a vacuum's map folded out */
  .imgv { position: relative; margin-top: calc(10px * var(--cc-s)); border-radius: max(6px, calc(var(--cc-r-tile) - 6px)); overflow: hidden; background: color-mix(in srgb, #000 22%, transparent); }
  .imgv img { display: block; width: 100%; height: auto; max-height: 460px; object-fit: contain; }
  /* image_height: a box of a set height; the picture fits inside it, or fills it and crops the edges */
  .imgv:is(.ih-s, .ih-m, .ih-l) img { height: var(--cc-ih); max-height: none; }
  .imgv.ih-s { --cc-ih: calc(120px * var(--cc-s)); } .imgv.ih-m { --cc-ih: calc(200px * var(--cc-s)); } .imgv.ih-l { --cc-ih: calc(320px * var(--cc-s)); }
  .imgv.ifill img { object-fit: cover; }
  .imgv.map { animation: cc-in 0.25s ease; }
  .cell .imgv { margin: 6px 0 4px; }
  .row:has(.imgv.inrow) { flex-wrap: wrap; } .imgv.inrow { flex-basis: 100%; margin: 6px 0 2px; }
  .mb.on { color: var(--cc-acc); background: color-mix(in srgb, var(--cc-acc) 16%, transparent); }
  /* your own buttons */
  .obtns { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  /* a tile's chips and own buttons share one row, and only wrap when there is no room */
  .cbar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: auto; }
  .cbar:empty { display: none; }
  .cbar:not(:has(> .ctl)) > .obtns.p-tile { display: flex; flex: 1 1 100%; margin-top: calc(12px * var(--cc-s)); }
  .cbar > .ctl.gate, .cbar > .ctl.gate > .chips, .cbar > .obtns.p-tile { display: contents; }
  .cbar > .ctl:not(.gate) { flex: 1 1 100%; }
  /* a row of plain buttons (vacuum, cover) takes only its own width, so the choices can sit beside it */
  .cbar > .ctl.btns { flex: 0 1 auto; }
  /* the entity's own choices (suction, rooms, modes) keep to the right on the same line when there is room */
  .it:not(.ba-right):not(.ba-center) > .cbar:not(.ord) > .ctl.btns ~ .ctl.choices > .chips > .gc:first-child { margin-left: auto; }
  .cbar > .ctl.gate ~ .obtns.p-tile > .ob, .cbar > .ctl:not(.gate) ~ .obtns.p-tile > .ob { margin-top: 0; }
  .cbar:has(> .ctl:not(.gate)) > .obtns.p-tile { display: flex; flex: 1 1 100%; margin-top: calc(6px * var(--cc-s)); }
  .it.tx-center .cbar { justify-content: center; } .it.tx-right .cbar { justify-content: flex-end; }
  /* buttons_align: the buttons on their own, apart from the text */
  .it.ba-left :is(.cbar, .obtns, .ctl.inl, .gate .chips) { justify-content: flex-start; }
  .it.ba-center :is(.cbar, .obtns, .ctl.inl, .gate .chips) { justify-content: center; }
  .it.ba-right :is(.cbar, .obtns, .ctl.inl, .gate .chips) { justify-content: flex-end; }
  /* buttons_align: inline puts the buttons on the name's row, so the tile gets lower. Slider chips too, since their slider opens on top of the tile; not sliders that are always shown, which need the width */
  .tile:not(.media).ba-inline:not(:has(> .cbar > .ctl:not(.gate):not(.btns))) { flex-direction: row; flex-wrap: wrap; align-items: center; column-gap: calc(10px * var(--cc-bz, 1)); }
  .tile:not(.media).ba-inline:not(:has(> .cbar > .ctl:not(.gate):not(.btns))) > * { flex: 1 1 100%; order: 2; }
  .tile:not(.media).ba-inline:not(:has(> .cbar > .ctl:not(.gate):not(.btns))) > .th { flex: 1 1 120px; min-width: 0; order: 0; }
  .tile:not(.media).ba-inline:not(:has(> .cbar > .ctl:not(.gate):not(.btns))) > .cbar { flex: 0 0 auto; max-width: 100%; order: 1; margin-top: 0; margin-left: auto; justify-content: flex-end; }
  .tile:not(.media).ba-inline:not(:has(> .cbar > .ctl:not(.gate):not(.btns))) > .cbar > .ctl:not(.gate), .tile:not(.media).ba-inline:not(:has(> .cbar > .ctl:not(.gate):not(.btns))) > .cbar > .obtns.p-tile { flex: 0 1 auto; min-width: 0; margin-top: 0; justify-content: flex-end; }
  .obtns.p-tile { margin-top: calc(12px * var(--cc-s)); }
  .obtns.p-cell { margin-top: 10px; }
  .obtns.p-row { flex-wrap: nowrap; }
  .ob { --bc: var(--cc-muted); position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 7px; flex: none;
    min-width: calc(34px * var(--cc-s)); height: calc(34px * var(--cc-s)); padding: 0 calc(8px * var(--cc-s)); border-radius: calc(11px * var(--cc-s));
    color: var(--bc); background: color-mix(in srgb, var(--bc) 12%, var(--cvb, transparent)); border: 1px solid color-mix(in srgb, var(--bc) 18%, transparent);
    font-size: calc(12.5px * var(--cc-s)); font-weight: 500; --mdc-icon-size: calc(18px * var(--cc-s)); transition: background 0.2s, transform 0.12s, box-shadow 0.3s; }
  .ob:not(.col) { --bc: var(--cc-text); color: var(--cc-muted); background: color-mix(in srgb, var(--cc-text) 6%, var(--cvb, transparent)); border-color: color-mix(in srgb, var(--cc-text) 8%, transparent); }
  .ob.named { padding: 0 calc(12px * var(--cc-s)) 0 calc(9px * var(--cc-s)); }
  .ob span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px; color: var(--cc-text); }
  .ob:where(:not(.inert, .open, .lit)):hover:not([disabled]) { background: color-mix(in srgb, var(--bc) 20%, var(--cvb, transparent)); }
  .ob.inert { cursor: default; } .ob:where(:not(.inert)):active:not([disabled]) { transform: scale(0.94); }
  .ob.open, .ob.lit { background: var(--bc); color: var(--cc-card-solid, #111); box-shadow: 0 0 18px -2px color-mix(in srgb, var(--bc) 70%, transparent); }
  .ob.open span, .ob.lit span { color: inherit; }
  /* the pointer makes a lit button a little lighter, never dark: that would look like off */
  :is(.ob:is(.open, .lit), .tb.out):where(:not(.inert, .armed)):hover { background: color-mix(in srgb, #fff 14%, var(--bc, var(--cc-acc))); }
  .ob:not(.col).open, .ob:not(.col).lit { --bc: var(--cc-acc); }
  .ob[disabled] { opacity: 0.35; cursor: default; }
  /* a number of the device: its value always shows, also when the name gives way */
  .ob.dn { gap: 6px; padding: 0 calc(11px * var(--cc-s)) 0 calc(9px * var(--cc-s)); }
  .ob.dn .dv { font-weight: 600; font-variant-numeric: tabular-nums; color: var(--cc-text); white-space: nowrap; }
  .ob.dn.open .dv { color: inherit; }
  .ob.dn.lk-t { padding: 0 calc(12px * var(--cc-s)); }
  .ovl-h > ha-state-icon { --mdc-icon-size: 17px; color: var(--ec); flex: none; }
  .ovl-sw ha-state-icon { --mdc-icon-size: 16px; }
  .row .dnov .ovl-h > .ovl-n { display: block; white-space: nowrap; max-width: 30%; overflow: hidden; text-overflow: ellipsis; }
  .l-chips .obtns { display: none; }
  /* sliders behind a button: chips with the value, and a wide slider on top of the item when tapped */
  .gate .chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .gc { display: inline-flex; align-items: center; gap: 6px; height: calc(32px * var(--cc-s)); padding: 0 calc(11px * var(--cc-s)) 0 calc(9px * var(--cc-s)); border-radius: 99px;
    font-size: calc(12.5px * var(--cc-s)); font-weight: 500; color: var(--cc-muted); background: color-mix(in srgb, var(--cc-text) 6%, var(--cvb, transparent));
    border: 1px solid color-mix(in srgb, var(--cc-text) 8%, transparent); transition: background 0.2s, transform 0.12s; font-variant-numeric: tabular-nums; }
  .gc .ci { width: 15px; height: 15px; }
  .gc > ha-icon { --mdc-icon-size: 16px; display: inline-flex; }
  .on .gc { color: color-mix(in srgb, var(--btc, var(--ec)) 60%, var(--cc-text)); background: color-mix(in srgb, var(--btc, var(--ec)) 12%, var(--cvb, transparent)); border-color: color-mix(in srgb, var(--btc, var(--ec)) 22%, transparent); }
  .gc:hover { background: color-mix(in srgb, var(--cc-text) 10%, var(--cvb, transparent)); } .gc:active { transform: scale(0.96); }
  .gc.ghost { visibility: hidden; }
  .gc.open { color: var(--cc-text); background: color-mix(in srgb, var(--btc, var(--ec)) 18%, var(--cvb, transparent)); border-color: color-mix(in srgb, var(--btc, var(--ec)) 45%, transparent); }
  .selopts.multi button { display: inline-flex; align-items: center; gap: 5px; } .selopts.multi button .ci { width: 14px; height: 14px; }
  .selopts .go { margin-left: auto; color: var(--cc-on-acc, #111); background: var(--ec); border-color: transparent; font-weight: 600; }
  .selopts .go:disabled { opacity: 0.4; cursor: default; } .selopts .go .ci { width: 13px; height: 13px; }
  .gate .mini { margin-left: auto; }
  /* an order is set: one line where own buttons can sit between the built-in ones */
  .cbar.ord > .obtns.p-tile, .cbar.ord:has(> .ctl:not(.gate)) > .obtns.p-tile { display: contents; }
  .cbar.ord .gate .mini, .seg .gate .mini, .it:is(.ba-left, .ba-center, .ba-right) .gate .mini { margin-left: 0; }
  /* no room (buttons_fit): only the icons, as round buttons; the name is still there on a long press */
  :is(.gc, .ob).icn > span { display: none; }
  /* a button's own look: only the icon (the name shows on a long press), or only the text */
  :is(.gc, .ob).lk-i:not(.peek) > span { display: none; }
  .gc.lk-i { padding: 0; width: calc(32px * var(--cc-s)); justify-content: center; position: relative; }
  :is(.gc, .ob).lk-t > :is(ha-icon, ha-state-icon, svg, .ci) { display: none; }
  .gc.icn { padding: 0; width: calc(32px * var(--cc-s)); justify-content: center; }
  .ob.named.icn { padding: 0 calc(8px * var(--cc-s)); }
  .gc.icn { position: relative; }
  :is(.gc, .ob):is(.icn, .lk-i).peek > span { display: block; position: absolute; bottom: calc(100% + 6px); left: 50%; translate: -50% 0; z-index: 6; pointer-events: none; max-width: none;
    padding: 5px 10px; border-radius: 9px; font-size: 12px; color: var(--cc-text); background: var(--cc-card-solid, #1c1c1e); box-shadow: 0 8px 24px -8px rgba(0, 0, 0, 0.6);
    animation: cc-in 0.18s ease; }
  /* a list row without room for its buttons: they get the line under the name */
  .row.rwrap { flex-wrap: wrap; row-gap: 8px; }
  .row.rwrap > .right { flex: 1 1 100%; min-width: 0; justify-content: flex-end; flex-wrap: wrap; }
  .row > .right > .rv.txt { min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
  .row.rwrap .obtns.p-row { flex-wrap: wrap; justify-content: flex-end; }
  .ovl { position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column; justify-content: center; gap: calc(12px * var(--cc-s)); padding: calc(14px * var(--cc-s));
    border-radius: inherit; cursor: default; animation: cc-ovl 0.22s cubic-bezier(0.2, 0.9, 0.3, 1);
    /* solid: what lies behind can't be blurred everywhere (Aurora's tiles, Firefox), and a title must not be read through the slider.
       Home Assistant's card colour can be see-through, so there is a colour under it */
    background-color: var(--ovl0, #141518); background-image: linear-gradient(var(--ovl, var(--ha-card-background, var(--card-background-color, #141518))) 0 0); }
  /* the outermost pixels of a rounded corner are half see-through, and a row doesn't cut off what stands out over its edge: a stripe, a
     dot's glow or a cover would show round the open slider. So what lies under it goes out while the slider comes in, never after it.
     An indicator that pulses is already moving its opacity, and fades by a filter instead */
  .ind { transition: opacity 0.35s, filter 0.35s; }
  .it:has(.ovl) > :not(.ovl, .bgart, :has(.ovl)) { visibility: hidden; opacity: 0; transition: opacity 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), visibility 0s 0.22s; }
  .it:has(.ovl) > .ind.ia-pulse { filter: opacity(0); transition: filter 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), visibility 0s 0.22s; }
  .it:has(.ovl) > .bgart { visibility: hidden; transition: visibility 0s 0.22s; }
  ha-card.th-pulse .tile:has(.ovl), ha-card.th-thermal .row:has(.ovl) { box-shadow: none !important; transition: box-shadow 0.22s cubic-bezier(0.2, 0.9, 0.3, 1); }
  /* the heat can't fade by itself, but the edge can close over it */
  ha-card.th-thermal .tile:has(.ovl) { background: var(--ovl0, #141518); border-color: color-mix(in srgb, #fff 5%, var(--ovl0, #141518)); transition: border-color 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), background 0s 0.22s; transition-behavior: allow-discrete; }
  @keyframes cc-ovl { from { opacity: 0; transform: scale(0.98); } }
  .ovl-h { display: flex; align-items: center; gap: 8px; font-size: calc(13px * var(--cc-s)); color: var(--cc-muted); }
  .ovl-h > .ci { width: 17px; height: 17px; color: var(--ec); }
  .ovl-h > .ovl-n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ovl-h .off { display: none !important; } .ovl-h > .ci { flex: none; } .ovl-m { position: absolute; visibility: hidden; white-space: nowrap; font-weight: 600; font-style: normal; font-variant-numeric: tabular-nums; }
  .ovl-sw { flex: none; } .ovl-h > .gx { margin-left: auto; } .ovl-h > .ovl-sw { margin-left: auto; } .ovl-h > .ovl-sw + .gx { margin-left: 0; }
  .ovl.slim { padding-inline: 9px; }
  .ovl.two { gap: 6px; padding-block: 8px; } .ovl.two .ovl-h { flex-wrap: wrap; gap: 6px; } .ovl.two .ovl-h > .gx { margin-left: auto; } .ovl.two .ovl-sw { order: 9; flex: 1 1 100%; box-sizing: border-box; margin: 0; flex-wrap: wrap; border-radius: 15px; } .ovl.two .ovl-sw button { flex: 1 1 22px; width: auto; }
  .row .ovl.col { flex-direction: column; align-items: stretch; justify-content: center; gap: 4px; padding-block: 2px; } .row .ovl.col .ovl-s { flex: none; }
  .ovl.one .ovl-sw { padding: 0; } .ovl.one .ovl-sw button { width: 30px; height: 30px; } .ovl.one .ovl-sw button:not(.nx) { display: none; }
  .ovl-h b { color: var(--cc-text); font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ovl-sw { display: flex; gap: 2px; padding: 2px; border-radius: 99px; background: color-mix(in srgb, var(--cc-text) 7%, transparent); }
  .ovl-sw button { width: 28px; height: 26px; border-radius: 99px; display: grid; place-items: center; color: var(--cc-faint); }
  .ovl-sw button.on { color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 12%, transparent); }
  .ovl-sw .ci { width: 14px; height: 14px; }
  .gx { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; color: var(--cc-muted); background: color-mix(in srgb, var(--cc-text) 8%, transparent); flex: none; }
  .gx .ci { width: 14px; height: 14px; }
  /* the big slider */
  .ovl-s .slider { height: calc(46px * var(--cc-s)) !important; border-radius: calc(14px * var(--cc-s)) !important; margin: 0 !important; overflow: hidden !important; touch-action: none; }
  .ovl-s .slider .knob { top: 8px !important; bottom: 8px !important; width: 4px !important; height: auto !important; border-radius: 2px !important; background: rgba(255, 255, 255, 0.9) !important; box-shadow: none !important; transform: translateX(-12px) !important; border: 0 !important; }
  .row .ovl { flex-direction: row; align-items: center; padding: 6px 8px; } .row .ovl-h { flex: none; } .row .ovl-h > .ovl-n { display: none; } .row .ovl-s { flex: 1; }
  .row .ovl-s .slider { height: 34px !important; }
  .rv.tapv { display: inline-flex; align-items: baseline; gap: 1px; padding: 5px 9px; margin: -5px 0; border-radius: 10px; cursor: pointer; color: inherit; font: inherit;
    background: color-mix(in srgb, var(--cc-text) 6%, transparent); border: 1px solid color-mix(in srgb, var(--cc-text) 8%, transparent); transition: background 0.2s; }
  .rv.tapv.vb { padding: 5px 7px; } .rv.tapv.vb svg { width: 17px; height: 17px; display: block; }
  .ovl-s .rstep { display: flex; flex: 1; } .ovl-s .rstep .stepper { margin: 0; flex: 1; justify-content: space-between; } .ovl-s .rstep .tgt small { display: none; } .ovl-s .rstep .tgt { font-size: 1.15em; }
  .chip .cl { color: var(--cc-muted); opacity: 0.85; font-size: 0.92em; white-space: nowrap; min-width: 2.5em; overflow: hidden; text-overflow: ellipsis; flex: 0 1000 auto; } .chip:has(.cl) .nm { flex: 0 1 auto; } ha-card.th-thermal .chip .cl { color: rgba(255,255,255,0.72); opacity: 1; } .chip .cv + .cl::before { content: '· '; }
  .rv.tapv:hover { background: color-mix(in srgb, var(--ec) 14%, transparent); } .rv.tapv .ci { width: 16px; height: 16px; align-self: center; color: var(--cc-muted); }
  .row { position: relative; } .row .ovl { border-radius: 12px; }
  /* ---- status indicators ---- */
  .ind { position: absolute; z-index: 2; pointer-events: none; --ic0: color-mix(in srgb, var(--cc-text) 22%, transparent); }
  .ind-dot, .ind-bubble { width: 8px; height: 8px; border-radius: 50%; background: var(--ic, var(--ic0)); }
  .ind.lit.ind-dot, .ind.lit.ind-bubble { box-shadow: 0 0 0 3px color-mix(in srgb, var(--ic) 18%, transparent), 0 0 12px color-mix(in srgb, var(--ic) 70%, transparent); }
  .ind-bubble { width: 10px; height: 10px; border: 2px solid var(--ha-card-background, var(--card-background-color, #1d1e22)); box-sizing: content-box; }
  /* the bubble with a value: a small tinted glass pill in the indicator's colour, not a solid blob */
  .ind-bubble.txt { width: auto; height: auto; min-width: 10px; padding: 1px 7px; border-radius: 99px; font-size: 10.5px; font-weight: 600; line-height: 1.35;
    color: color-mix(in srgb, var(--ic, var(--cc-muted)) 85%, #fff); background: color-mix(in srgb, var(--ic, var(--cc-faint)) 16%, var(--cc-card-solid, #16171a));
    border: 1px solid color-mix(in srgb, var(--ic, var(--cc-faint)) 45%, transparent); backdrop-filter: blur(8px);
    font-variant-numeric: tabular-nums; white-space: nowrap; letter-spacing: 0.01em; }
  .ind.lit.ind-bubble.txt { box-shadow: 0 0 14px -4px color-mix(in srgb, var(--ic) 80%, transparent); }
  /* the corner mark is a soft light that grows from the corner and follows its rounding */
  .ind-badge { inset: 0 !important; width: auto; height: auto; border-radius: inherit;
    background: radial-gradient(circle at var(--bp, right 6px top 6px), color-mix(in srgb, var(--ic, var(--ic0)) 75%, transparent) 0, color-mix(in srgb, var(--ic, var(--ic0)) 38%, transparent) 12px, color-mix(in srgb, var(--ic, var(--ic0)) 12%, transparent) 30px, transparent 54px); }
  .ind.ip-top-right { top: 10px; right: 10px; } .ind.ip-top-left { top: 10px; left: 10px; }
  .ind.ip-bottom-right { bottom: 10px; right: 10px; } .ind.ip-bottom-left { bottom: 10px; left: 10px; }
  /* no icon: the name keeps clear of a dot or bubble in its top corner */
  .tile.irl > .th > .txt { padding-left: var(--indr); } .tile.irr > .th > .txt { padding-right: var(--indr); }
  /* centred names centre in the room beside the mark, so a long name is not cut on both sides */
  .tile.tx-center.irl > .th > .txt, .tile.tx-center.irr > .th > .txt { align-self: stretch; max-width: 100%; }
  .tile.irl > .th > .txt, .tile.irr > .th > .txt { box-sizing: border-box; min-width: 0; }
  .ind-badge.ip-top-left { --bp: left 6px top 6px; } .ind-badge.ip-bottom-right { --bp: right 6px bottom 6px; } .ind-badge.ip-bottom-left { --bp: left 6px bottom 6px; }
  /* the stripe covers the item and draws its edge as an inset shadow, so it follows the item's rounded corners */
  .ind-stripe { inset: 0 !important; width: auto; height: auto; background: none; border-radius: inherit; box-shadow: inset 3px 0 0 var(--ic, transparent); }
  /* stripe_shape: straight is a plain bar along the edge. Auto: straight in lists, along the corners elsewhere */
  ha-card:not(.sts-curved) .row .ind-stripe, ha-card.sts-straight .ind-stripe { inset: 0 auto 0 0 !important; width: 3px; background: var(--ic, transparent); border-radius: 0; box-shadow: none !important; }
  .ind-ring { display: none; }
  /* the ring's colour stands on the item (--rc), because a mark beside the icon can't hand it over. An outline, so the ring can move by itself */
  .it:has(> .ind-ring.lit) .ico, .it:has(> .ind-ring.lit) .m-top > .art, .it:has(.ind-ring.lit) .ico-wrap .ico { outline: 2px solid var(--rc, var(--ec)); box-shadow: 0 0 16px -2px var(--rc, var(--ec)) !important; }
  .it:has(.ind-ring.ia-pulse) :is(.ico, .m-top > .art) { animation: cc-ring calc(1.8s * var(--asp, 1)) ease-in-out infinite; }
  .it:has(.ind-ring.ia-glow) :is(.ico, .m-top > .art) { animation: cc-ring calc(2.8s * var(--asp, 1)) ease-in-out infinite; }
  .it:has(.ind-ring.ia-blink) :is(.ico, .m-top > .art) { animation: cc-ringf calc(1.6s * var(--asp, 1)) ease-out infinite; }
  @keyframes cc-ring { 50% { outline-color: transparent; } }
  @keyframes cc-ringf { 0%, 45%, 100% { outline-color: transparent; } 8% { outline-color: var(--rc, var(--ec)); } }
  .chip .ico-wrap { position: relative; }
  .chip :is(.ind-dot, .ind-bubble) { top: -1px !important; right: -1px !important; left: auto !important; bottom: auto !important; } .chip .ind:is(.ip-top-left, .ip-bottom-left) { left: -1px !important; right: auto !important; } .chip .ind:is(.ip-bottom-left, .ip-bottom-right) { bottom: -1px !important; top: auto !important; }
  .chip .ind-badge, .chip .ind-stripe { display: none; }
  /* in a list row a dot or bubble sits on the icon, like a notification, so it never covers the value on the right */
  .row > .ind-dot, .row > .ind-bubble { top: calc(6px * var(--cc-s)); left: calc(32px * var(--cc-s)); right: auto; bottom: auto; }
  .row > .ind:is(.ind-dot, .ind-bubble):is(.ip-top-left, .ip-bottom-left) { left: 0; } ha-card.icp-right .row > .ind:is(.ind-dot, .ind-bubble):is(.ip-top-left, .ip-bottom-left) { left: auto; right: calc(32px * var(--cc-s)); }
  .row > .ind:is(.ind-dot, .ind-bubble):is(.ip-bottom-left, .ip-bottom-right) { top: auto; bottom: calc(6px * var(--cc-s)); }
  .row:not(:has(> .ico)) > .ind-dot, .row:not(:has(> .ico)) > .ind-bubble { left: 2px; translate: none; }
  /* blink is a soft flash: it lights up quickly and settles slowly, then rests */
  .ia-blink { animation: cc-iflash calc(1.6s * var(--asp, 1)) ease-out infinite; }
  @keyframes cc-iflash { 0%, 45%, 100% { filter: none; box-shadow: 0 0 0 0 transparent; } 8% { filter: brightness(1.6); box-shadow: 0 0 12px 2px color-mix(in srgb, var(--ic) 75%, transparent); } }
  /* pulse and glow on a dot or bubble: it stays still and sharp; a soft ring sends out from it, or its light breathes */
  .ia-pulse { animation: cc-ipulse calc(1.8s * var(--asp, 1)) ease-in-out infinite; }
  .ia-glow { animation: cc-iglow calc(2s * var(--asp, 1)) ease-in-out infinite; }
  .ind-dot.ia-pulse, .ind-bubble.ia-pulse { animation: cc-iping calc(2s * var(--asp, 1)) cubic-bezier(0.2, 0.6, 0.3, 1) infinite; }
  .ind-dot.ia-glow, .ind-bubble.ia-glow { animation: cc-ibreathe calc(2.4s * var(--asp, 1)) ease-in-out infinite; }
  .ind-stripe.ia-pulse, .ind-badge.ia-pulse { animation: cc-sfade calc(1.8s * var(--asp, 1)) ease-in-out infinite; }
  @keyframes cc-sfade { 50% { opacity: 0.35; } }
  @keyframes cc-ipulse { 50% { transform: scale(1.5); opacity: 0.6; } }
  @keyframes cc-iglow { 50% { filter: drop-shadow(0 0 6px var(--ic)); } }
  @keyframes cc-iping { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ic) 55%, transparent); } 70%, 100% { box-shadow: 0 0 0 7px transparent; } }
  @keyframes cc-ibreathe { 0%, 100% { box-shadow: 0 0 4px -1px color-mix(in srgb, var(--ic) 50%, transparent); } 50% { box-shadow: 0 0 16px 1px color-mix(in srgb, var(--ic) 85%, transparent); } }
  /* a colour rule on the icon alone */
  .it.icc .ico { --ec: var(--icc); color: var(--icc); }
  /* separate sizes for icons and buttons */
  ha-card.isz-s .ico { zoom: 0.82; } ha-card.isz-l .ico { zoom: 1.2; } ha-card.isz-xl .ico { zoom: 1.4; }
  /* bigger buttons get more room between them */
  ha-card.isz-s { --cc-iz: 0.82; } ha-card.isz-l { --cc-iz: 1.2; } ha-card.isz-xl { --cc-iz: 1.4; }
  /* buttons right under the name (no big value between) get room above, more for bigger icons and buttons */
  .tile > .th + .cbar:not(:empty) { padding-top: calc(8px * var(--cc-s) * max(var(--cc-bz, 1), var(--cc-iz, 1))); }
  .tile.ba-inline:not(:has(> .cbar > .ctl:not(.gate):not(.btns))) > .th + .cbar { padding-top: 0; }
  ha-card.bsz-s { --cc-bz: 0.85; } ha-card.bsz-l { --cc-bz: 1.3; } ha-card.bsz-xl { --cc-bz: 1.6; }
  ha-card[class*='bsz-'] :is(.obtns, .cbar, .gate .chips, .selopts, .mctl:not(.lg)) { gap: calc(6px * var(--cc-bz)); }
  ha-card[class*='bsz-'] .mini { gap: calc(4px * var(--cc-bz)); } ha-card[class*='bsz-'] .ctl.inl { gap: calc(8px * var(--cc-bz)); }
  ha-card.bsz-s :is(.gc, .ob, .mb, .rv.tapv, .selb, .selopts button, .albar button, .ald.inl) { zoom: 0.85; } ha-card.bsz-l :is(.gc, .ob, .mb, .rv.tapv, .selb, .selopts button, .albar button, .ald.inl) { zoom: 1.15; } ha-card.bsz-xl :is(.gc, .ob, .mb, .rv.tapv, .selb, .selopts button, .albar button, .ald.inl) { zoom: 1.3; }
  ha-card.tcol .head .title { color: var(--cc-title-c); }
  @media (prefers-reduced-motion: reduce) { .ia-blink, .ia-pulse, .ia-glow, .ind-dot.ia-pulse, .ind-bubble.ia-pulse, .ind-dot.ia-glow, .ind-bubble.ia-glow, .it:has(.ind-ring:is(.ia-pulse, .ia-glow, .ia-blink)) :is(.ico, .m-top > .art) { animation: none; } }
  @keyframes cc-in { from { opacity: 0; transform: translateY(-4px); } }
  ha-card.d-compact { --cc-pad: 12px; --cc-gap: 8px; --cc-s: 0.88; }
  ha-card.d-airy { --cc-pad: 24px; --cc-gap: 16px; --cc-s: 1.1; }
  .bgfx { position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; border-radius: inherit; }
  .ci { width: 18px; height: 18px; flex: none; display: block; }
  /* HA lays an icon out as a letter on a line of text, which puts it 1 to 2 px below the middle; a line without height leaves only the icon */
  ha-icon, ha-state-icon { line-height: 0; }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
  button:focus-visible, .slider:focus-visible, .it:focus-visible { outline: 2px solid var(--cc-acc); outline-offset: 2px; }

  /* header */
  /* when the title and the summary don't fit on one line, the summary and buttons move under the title instead of squeezing it */
  .head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin: 0 2px calc(var(--cc-gap) + 4px); }
  .head.emp { zoom: 0.82; margin: 2px 2px 4px; opacity: 0.92; }
  /* under a title the empty text needs no second accent mark */
  ha-card .head ~ .head.emp.emp::before { content: none; display: none; }
  /* the title keeps its longest word whole; the summary and buttons give way first */
  .head .title { min-width: auto; max-width: calc(100% - var(--hlead, 0px) - 10px); overflow-wrap: break-word; font-size: calc(20px * var(--cc-s) * var(--cc-tsk, 1)); font-weight: 500; letter-spacing: -0.01em; line-height: 1.2; }
  /* the capitals stand in the middle of the title line, whatever the font; the padding gives back the height the trim takes */
  @supports (text-box: trim-both cap alphabetic) {
    .head .title { --cap-pad: calc((1.2em - 1cap) / 2); padding-block: var(--cap-pad); }
    .head .title, .head.tscr .title > .tw { text-box: trim-both cap alphabetic; }
  }
  .head .sp { flex: 1; }
  /* a long title beside the summary glides on one line (see _fitTitle) */
  .head.tscr { flex-wrap: nowrap; } .head.tscr .title { display: flex; white-space: nowrap; min-width: 0; flex: 0 1 auto; }
  .head.tscr .title > .tw { display: block; min-width: 0; overflow: hidden; padding-block: 0.4em; margin-block: -0.4em; }
  .head.tscr .hside { flex: none; }
  .grp-h.gscr .eyebrow { white-space: nowrap; overflow: hidden; min-width: 0; flex: 0 1 auto; }
  .eyebrow { font-size: 10.5px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--cc-faint); font-weight: 500; }
  .pill { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; padding: 5px 10px; border-radius: 99px; white-space: nowrap;
    background: color-mix(in srgb, var(--cc-text) 5%, transparent); border: 1px solid color-mix(in srgb, var(--cc-text) 8%, transparent); color: var(--cc-muted); }
  .pill b { color: var(--cc-text); font-weight: 600; }
  /* the summary sits on the title's line, quiet beside it. By default its letters are about 0.6 of the title's, never too small to read,
     and a little smaller where that keeps it on the title's line (--pzf, see _fitSummary) */
  /* The pill is scaled through its sizes, not zoom, and never clips its own text: the browser can measure text a little narrower
     than Windows draws it, so the text may reach into the padding instead of being cut there. Only a summary too long for the line
     gets an ellipsis. It keeps a few pixels from the card's edge. */
  .head .pill { --pz: max(0.86, calc(max(0.95, var(--cc-tz, var(--cc-tsk, 1)) * 1.05) * var(--pzf, 1))); align-self: center; display: inline-flex; align-items: center; gap: 0; flex: 0 1 auto; max-width: 100%; min-width: 0; }
  .head .pill.pill { padding: calc(3px * var(--pz)) calc(9px * var(--pz) + 1px) calc(3px * var(--pz)) calc(9px * var(--pz) + 1px); font-size: calc(var(--pfs, 11.5px) * var(--pz)); line-height: 1.2; overflow: visible; }
  .head .pill .pt { min-width: 0; white-space: nowrap; overflow: clip; overflow-clip-margin: 8px; text-overflow: ellipsis; }
  .head .pill .dot { flex: none; display: inline-block; width: calc(6px * var(--pz)); height: calc(6px * var(--pz)); margin: 0 calc(5px * var(--pz)) 0 0; }
  /* the summary and the title buttons stay together; they move under the title as one when the line is too short */
  .head .hside { display: flex; align-items: center; gap: 6px; flex: 0 1 auto; min-width: 0; max-width: 100%; align-self: center; margin-right: 4px; }
  .head .hside:empty { display: none; }
  ha-card.ta-right .head .hside { flex-direction: row-reverse; }
  .head .pill b { margin-right: 1px; }
  ha-card.psz-s .head .pill { --pz: 0.75; } ha-card.psz-m .head .pill { --pz: 0.9; } ha-card.psz-l .head .pill { --pz: 1.05; } ha-card.psz-xl .head .pill { --pz: 1.25; }
  /* a tappable summary (summary_tap) looks the same, only answers the finger */
  button.pill { font-family: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background 0.2s, border-color 0.2s, color 0.2s; }
  button.pill:hover { background: color-mix(in srgb, currentColor 16%, transparent); }
  /* the title's own buttons: small and quiet beside the summary, sized with it (no zoom, so no text can be cut) */
  .head.hb { container-type: inline-size; }
  .tbtns { --pz: max(0.86, calc(max(0.95, var(--cc-tz, var(--cc-tsk, 1)) * 1.05) * var(--pzf, 1))); display: flex; align-items: center; gap: calc(6px * var(--pz)); flex: none; align-self: center; }
  :where(.head.slim) .tbtns, .head:where(.slim) .pill { --pz: 0.78; }
  ha-card.psz-s .tbtns { --pz: 0.75; } ha-card.psz-m .tbtns { --pz: 0.9; } ha-card.psz-l .tbtns { --pz: 1.05; } ha-card.psz-xl .tbtns { --pz: 1.25; }
  .tb { display: inline-flex; align-items: center; justify-content: center; gap: calc(5px * var(--pz)); height: calc(27px * var(--pz)); min-width: calc(27px * var(--pz)); padding: 0 calc(11px * var(--pz) + 1px) 0 calc(9px * var(--pz)); border-radius: 99px; font: inherit; font-size: calc(12px * var(--pz)); white-space: nowrap; overflow: visible;
    color: var(--cc-muted); background: color-mix(in srgb, var(--cc-text) 5%, transparent); border: 1px solid color-mix(in srgb, var(--cc-text) 8%, transparent); cursor: pointer;
    -webkit-tap-highlight-color: transparent; transition: background 0.2s, border-color 0.2s, color 0.2s, transform 0.15s; --mdc-icon-size: calc(16px * var(--pz)); }
  .tb ha-icon, .tb ha-state-icon { --mdc-icon-size: calc(16px * var(--pz)); display: flex; }
  .tb:where(:not(.inert)):hover { color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 9%, transparent); }
  .tb.out:where(:not(.armed)), .tb.out:where(:not(.armed)):hover { color: var(--cc-card-solid, #111); border-color: transparent; } .tb.out { background: var(--bc, var(--cc-acc)); } .tb:disabled { opacity: 0.35; pointer-events: none; }
  .tb.inert { cursor: default; } .tb:where(:not(.inert)):active { transform: scale(0.95); }
  .tb.s-icon { padding: 0; } .tb.s-text { padding: 0 calc(11px * var(--pz) + 1px); }
  .tb.col:where(:not(.out)) { color: var(--bc); border-color: color-mix(in srgb, var(--bc) 35%, transparent); background: color-mix(in srgb, var(--bc) 10%, transparent); }
  .tb.armed { color: var(--cc-bad); border-color: color-mix(in srgb, var(--cc-bad) 45%, transparent); background: color-mix(in srgb, var(--cc-bad) 14%, transparent); }
  /* like the lock: a thin line runs out while the second press is still possible */
  .tb.armed, .pill.armed { position: relative; }
  .tb.armed::after, .pill.armed::after { content: ''; position: absolute; left: 10px; right: 10px; bottom: 3px; height: 1.5px; border-radius: 2px; background: currentColor; transform-origin: left; animation: cc-arm 3s linear forwards; }
  /* on a narrow card Auto keeps only the icon */
  @container (max-width: 420px) { .tb.s-auto:not(.armed) > span { display: none; } .tb.s-auto:not(.armed) { padding: 0; } }
  .pill .dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
  .pill.acc { color: var(--cc-acc); border-color: color-mix(in srgb, var(--cc-acc) 35%, transparent); background: color-mix(in srgb, var(--cc-acc) 10%, transparent); }
  .pill.bad { color: var(--cc-bad); border-color: color-mix(in srgb, var(--cc-bad) 35%, transparent); background: color-mix(in srgb, var(--cc-bad) 10%, transparent); }
  .pill.pcol { color: var(--cc-pill-c); border-color: color-mix(in srgb, var(--cc-pill-c) 35%, transparent); background: color-mix(in srgb, var(--cc-pill-c) 10%, transparent); }
  .pill.bad b, .pill.acc b, .pill.pcol b { color: inherit; }

  /* containers */
  .items { display: grid; gap: var(--cc-gap); grid-template-columns: repeat(auto-fit, minmax(min(calc(var(--cc-minw) * var(--cc-s)), 100%), 1fr)); }
  .items.cols { grid-template-columns: repeat(var(--cc-cols), minmax(0, 1fr)); }
  .l-tiles .items { --cc-minw: 230px; }
  .l-grid .items { --cc-minw: 150px; }
  ha-card.wide-items.l-tiles .items { --cc-minw: 330px; }
  ha-card.wide-items.l-grid .items { --cc-minw: 210px; }
  .l-list .items { display: flex; flex-direction: column; gap: 0; }
  .l-chips .items { display: flex; flex-wrap: wrap; gap: calc(var(--cc-gap) - 2px); }
  .sect { grid-column: 1 / -1; flex: 1 0 100%; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--cc-muted); padding: 8px 4px 0; font-weight: 500; }
  /* section_style: the separator's look */
  .sectl { grid-column: 1 / -1; flex: 1 0 100%; min-width: 0; margin: calc(10px * var(--cc-s, 1)) 0 calc(2px * var(--cc-s, 1)); } .sectl.dv { margin: 2px 0; } .sectl:first-child { margin-top: 0; }
  .sect.divider { height: 1px; padding: 0; margin: 4px 0; background: color-mix(in srgb, var(--cc-text) 8%, transparent); }
  /* a list is a column, where the line would shrink to nothing */
  .l-list .sect.divider { flex: none; align-self: stretch; }
  .grp + .grp { margin-top: 6px; }
  .grp-h { display: flex; align-items: center; gap: 10px; padding: 6px 4px 10px; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
  .grp-h .eyebrow { color: var(--cc-muted); }
  .grp-h .gic { --mdc-icon-size: 1.45em; font-size: 10.5px; color: var(--cc-muted); flex: none; display: inline-flex; margin-right: -2px; }
  .grp.gcol .grp-h .gic, ha-card.gcol .grp-h .gic { color: var(--cc-gc); }
  ha-card.gs-s .grp-h .gic { font-size: 9.5px; } ha-card.gs-l .grp-h .gic { font-size: 12.5px; } ha-card.gs-xl .grp-h .gic { font-size: 15px; }
  .grp-h .cnt { font-size: 11px; color: var(--cc-faint); padding: 2px 8px; border-radius: 99px; background: color-mix(in srgb, var(--cc-text) 5%, transparent); }
  .grp-h .line { flex: 1; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--cc-text) 9%, transparent), transparent); }
  .grp-h .ci { width: 16px; height: 16px; color: var(--cc-faint); transition: transform 0.25s; }
  .grp.closed .grp-h .ci { transform: rotate(-90deg); }
  /* group headings: group_size, group_color, group_style (plain, line, fill, and quiet or clear for the separator's look), group_align */
  ha-card.gs-s .grp-h .eyebrow { font-size: 9.5px; } ha-card.gs-l .grp-h .eyebrow { font-size: 12.5px; } ha-card.gs-xl .grp-h .eyebrow { font-size: 15px; letter-spacing: 0.12em; }
  ha-card.gs-l .grp-h .cnt { font-size: 12px; } ha-card.gs-xl .grp-h .cnt { font-size: 13px; } ha-card.gs-xl .grp-h .ci { width: 19px; height: 19px; }
  /* a custom group's own colour wins over the card's heading colour */
  .grp.gcol .grp-h .eyebrow { color: var(--cc-gc); }
  .grp.gcol .grp-h .cnt { color: var(--cc-gc); background: color-mix(in srgb, var(--cc-gc) 14%, transparent); }
  .grp.gcol .grp-h .ci { color: var(--cc-gc); }
  .grp.gcol .grp-h .line { background: linear-gradient(90deg, color-mix(in srgb, var(--cc-gc) 45%, transparent), transparent); }
  ha-card.ga-center .grp.gcol .grp-h::before, ha-card.ga-right .grp.gcol .grp-h::before { background: linear-gradient(270deg, color-mix(in srgb, var(--cc-gc) 45%, transparent), transparent); }
  ha-card.gcol .grp-h .eyebrow { color: var(--cc-gc); }
  ha-card.gcol .grp-h .cnt { color: var(--cc-gc); background: color-mix(in srgb, var(--cc-gc) 14%, transparent); }
  ha-card.gcol .grp-h .ci { color: var(--cc-gc); }
  ha-card.gcol .grp-h .line { background: linear-gradient(90deg, color-mix(in srgb, var(--cc-gc) 45%, transparent), transparent); }
  ha-card.ga-center .grp-h::before, ha-card.ga-right .grp-h::before { content: ''; flex: 1; height: 1px; background: linear-gradient(270deg, color-mix(in srgb, var(--cc-text) 9%, transparent), transparent); }
  ha-card.gcol.ga-center .grp-h::before, ha-card.gcol.ga-right .grp-h::before { background: linear-gradient(270deg, color-mix(in srgb, var(--cc-gc) 45%, transparent), transparent); }
  ha-card.ga-right .grp-h .line { display: none; }
  ha-card.ga-center .grp-h:not(.fixed) { padding-left: 30px; }
  ha-card.gst-plain .grp-h .line, ha-card.gst-plain .grp-h::before, ha-card.gst-fill .grp-h .line, ha-card.gst-fill .grp-h::before { background: none !important; }
  /* with background: a calm pill around the heading, the count inside, like the summary by the title */
  ha-card.gst-fill .grp-h { width: fit-content; max-width: 100%; box-sizing: border-box; gap: 8px; background: color-mix(in srgb, var(--cc-gc, var(--cc-text)) 7%, transparent);
    border: 1px solid color-mix(in srgb, var(--cc-gc, var(--cc-text)) 12%, transparent); border-radius: 99px; padding: 4px 6px 4px 13px; margin: 2px 0 10px; }
  ha-card.gst-fill.ga-center .grp-h { margin-inline: auto; } ha-card.gst-fill.ga-right .grp-h { margin-left: auto; }
  ha-card.gst-fill .grp-h::before { display: none; } ha-card.gst-fill .grp-h .line { display: none; }
  ha-card.gst-fill .grp-h .cnt { background: color-mix(in srgb, var(--cc-gc, var(--cc-text)) 13%, transparent); padding: 1px 8px; }
  ha-card.gst-fill .grp-h .ci { margin-right: 2px; }
  /* the separator's look: curio-line draws the title and line, the count sits in it, the arrow stays outside */
  ha-card.gst-sep .grp-h::before { display: none; } ha-card.gst-sep .grp-h > curio-line { flex: 1; min-width: 0; } ha-card.gst-sep .grp-h .cnt, ha-card.gst-sep .grp-h .ci { flex: none; }
  ha-card.gst-sep.gs-s { --cc-ls: 0.86; } ha-card.gst-sep.gs-l { --cc-ls: 1.2; } ha-card.gst-sep.gs-xl { --cc-ls: 1.45; }
  .grp-b { display: grid; grid-template-rows: 1fr; transition: grid-template-rows 0.35s ease; }
  .grp.closed .grp-b { grid-template-rows: 0fr; }
  .grp-b > div { overflow: hidden; min-height: 0; }
  .grp-b .items { padding-bottom: 12px; }
  .empty { color: var(--cc-muted); font-size: 14px; padding: 6px 4px; }
  .setup { display: flex; align-items: center; gap: 14px; padding: 6px 4px; }
  .setup > svg { width: 22px; height: 22px; flex: none; padding: 10px; border-radius: 12px; color: var(--cc-acc); background: color-mix(in srgb, var(--cc-acc) 14%, transparent); }
  .setup b { display: block; font-size: 15px; font-weight: 600; color: var(--cc-text); } .setup span { font-size: 13px; color: var(--cc-muted); }
  .note { color: var(--cc-faint); font-size: 12px; padding: 10px 4px 0; }

  /* item basics */
  .it { --ec: var(--cc-acc); position: relative; box-sizing: border-box; min-width: 0; color: var(--cc-text); user-select: none; -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent; transition: background 0.35s, border-color 0.35s, box-shadow 0.35s, transform 0.15s; cursor: pointer; }
  .it.inert { cursor: default; }
  /* an item that does nothing doesn't answer the pointer. :where() keeps the rules below as weak as they were, so .on still wins on hover */
  .it.inert .ico.tap:active { transform: scale(0.94); }
  .it.unavail { opacity: 0.5; }
  .nm { font-size: calc(13.5px * var(--cc-s)); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* the line in a colour of the user's own: at full strength, whatever the theme or a lit item gives it */
  .it.lc :is(.sub, .cl, .m-artist) { color: var(--lc) !important; opacity: 1 !important; }
  .sub { font-size: calc(11.5px * var(--cc-s)); color: var(--cc-faint); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .txt { min-width: 0; flex: 1; }
  .ico { position: relative; width: calc(34px * var(--cc-s)); height: calc(34px * var(--cc-s)); border-radius: var(--cc-r-ico); display: grid; place-items: center; flex: none;
    color: var(--cc-muted); background: color-mix(in srgb, var(--cc-text) 6%, transparent); transition: 0.35s; --mdc-icon-size: calc(19px * var(--cc-s)); overflow: hidden; }
  .ico img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .ico.pic ha-state-icon { opacity: 0; }
  .on .ico, .alert .ico { color: var(--ec); background: color-mix(in srgb, var(--ec) 18%, transparent); box-shadow: 0 0 22px -4px color-mix(in srgb, var(--ec) 65%, transparent); }
  .sw { width: 38px; height: 22px; border-radius: 11px; background: color-mix(in srgb, var(--cc-text) 14%, transparent); position: relative; flex: none; transition: 0.3s; }
  .sw::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform 0.3s cubic-bezier(0.3, 1.4, 0.5, 1); box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35); }
  .sw.on { background: var(--ec); }
  .sw.on::after { transform: translateX(16px); }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ec); box-shadow: 0 0 10px var(--ec); flex: none; }
  .flame { color: var(--cc-acc); display: flex; }
  .flame .ci { width: 15px; height: 15px; }
  .big { display: flex; align-items: baseline; gap: 3px; font-size: calc(34px * var(--cc-s)); font-weight: var(--cc-num-w); letter-spacing: -0.03em; line-height: 1;
    margin: calc(14px * var(--cc-s)) 0 calc(12px * var(--cc-s)); font-variant-numeric: tabular-nums; font-family: var(--cc-num-font); white-space: nowrap; overflow: hidden; }
  .big .u { font-size: 0.42em; color: var(--cc-muted); letter-spacing: 0; font-weight: 400; }
  .big .deg { font-size: 0.55em; align-self: flex-start; margin-top: 0.04em; color: var(--cc-muted); }
  /* a number is never cut: _fitNumbers makes it smaller, and a long unit gives way with dots */
  .big > .v { flex: none; } .big > .u { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .big.txtv { overflow: visible; } .big.txtv > .v { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-block: 0.2em; margin-block: -0.2em; }
  .big.off .v, .big.txtv .v { font-size: 0.64em; color: var(--cc-faint); letter-spacing: -0.01em; }
  .on .big.off .v { color: var(--cc-text); }
  /* the level: a capsule whose colour grows in from the left and glows at its end */
  .lvl { height: 6px; border-radius: 99px; background: var(--cc-track); box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25); position: relative; }
  .lvl > div { height: 100%; width: 100%; border-radius: inherit; background: linear-gradient(90deg, color-mix(in srgb, var(--ec) 35%, transparent) 0, var(--ec) var(--p, 100%));
    clip-path: inset(0 calc(100% - var(--p, 0%)) 0 0 round 99px); filter: drop-shadow(0 0 4px color-mix(in srgb, var(--ec) 55%, transparent)); transition: clip-path 0.5s ease; }

  /* tile */
  .tile { border-radius: var(--cc-r-tile); background: var(--cc-tile-bg); border: 1px solid var(--cc-tile-border); padding: calc(14px * var(--cc-s)); overflow: hidden; display: flex; flex-direction: column; }
  .tile:where(:not(.inert)):hover { background: var(--cc-tile-hover); }
  /* not when a part with a job of its own, or an icon that does nothing, is what is pressed. And never a media tile:
     the stacking context it would get for a moment makes the blurred cover art behind it flash */
  .tile:where(:not(.inert, .media)):active:not(:has(button:active, input:active, .slider:active, .prog:active, .ovl:active, .selopts:active, .ico.noact:active)) { transform: scale(0.985); }
  .tile.on, .tile.alert { border-color: color-mix(in srgb, var(--ec) 38%, var(--cc-tile-border));
    background: radial-gradient(130% 100% at 0% 0%, color-mix(in srgb, var(--ec) 22%, transparent), transparent 62%), var(--cc-tile-bg);
    box-shadow: 0 18px 40px -24px color-mix(in srgb, var(--ec) 70%, transparent); }
  /* item_glow: false takes away the coloured glow under the tile in the themes that draw it */
  ha-card.no-glow:is(.th-glass, .th-aurora) .tile:is(.on, .alert) { box-shadow: none; }
  .th { display: flex; align-items: center; gap: 10px; }
  .tile .lvl { margin-top: auto; align-self: stretch; }
  /* no big value between the name and the level bar: keep some air under the name */
  .tile > .th:has(+ .lvl) { margin-bottom: calc(10px * var(--cc-s)); }
  .tile.k-number, .tile.k-climate { padding-bottom: 0; }
  .tile.k-number .big, .tile.k-climate .big { margin-bottom: 4px; }
  .tile .spark, .cell .spark { display: block; width: calc(100% + 28px * var(--cc-s)); height: 44px; margin: 4px calc(-14px * var(--cc-s)) 0; margin-top: auto; }
  .spark .ln { fill: none; stroke: var(--ec); stroke-width: 1.6; vector-effect: non-scaling-stroke; }
  .tile.k-number:not(:has(.spark)), .tile.k-climate:not(:has(.spark)) { padding-bottom: calc(14px * var(--cc-s)); }
  .ctl { margin-top: auto; }
  .ctl.inl { display: flex; align-items: center; gap: 8px; }
  .ctl.inl .slider { flex: 1; }
  .slider { position: relative; height: calc(30px * var(--cc-s)); border-radius: 10px; background: var(--cc-track); overflow: hidden; touch-action: none; cursor: ew-resize; }
  .slider.ct { background: linear-gradient(90deg, #ff9f43, #ffd9a8 45%, #f3f6ff 70%, #b9d6ff); }
  .slider.hue { background: linear-gradient(90deg, #ff4d4d, #ffb84d, #f5ff4d, #4dff88, #4dd2ff, #6b4dff, #ff4dd8, #ff4d4d); }
  .slider .knob { position: absolute; }
  .slider.thin { height: 18px; margin: -6px 0; cursor: pointer; }
  /* drawn as a meter (render/meter.ts), which stands a little outside at 0 and 100 % */
  .slider.mtr, .ovl-s .slider.mtr { background: none; overflow: visible !important; border-radius: 6px !important; }
  /* numbers under an open slider (render/numbers.ts): the line gives them its lowest part, and the slider is higher where there is room.
     It is a whole number of fine lines wide, so the last one stands at the end. A press a little below still finds a number */
  .slider.nums { --nh: 14px; width: round(down, 100%, var(--px5)); margin-inline: auto !important; border-radius: 0 !important; }
  .ovl-s:has(> .nums) { flex: 0 1 calc(60px * var(--cc-s)); min-height: calc(46px * var(--cc-s)); } .ovl-s .slider.nums { height: 100% !important; overflow: visible !important; }
  .row .ovl:has(.nums) { padding-block: 2px; } .row .ovl-s:has(> .nums) { flex: 1; min-height: 0; align-self: stretch; display: flex; align-items: center; } .row .ovl-s .slider.nums { height: min(40px, 100%) !important; } .row .ovl.col .ovl-s:has(> .nums) { flex: 0 1 46px; min-height: 34px; } .row .ovl.col .ovl-s .slider.nums { height: 100% !important; }
  .slider.nums > curio-meter { bottom: var(--nh); } .slider.nums::after { content: ''; position: absolute; inset: 0 -6px -10px; }
  .slider.flat.nums { background: none; } .slider.flat.nums > .trk { border-radius: calc(12px * var(--cc-s)); inset: 0 0 calc(var(--nh) + 3px); background: var(--cc-track); }
  .slider.flat.nums .knob { top: 5px !important; bottom: 5px !important; }
  .slider.flat.nums.ct > .trk { background: linear-gradient(90deg, #ff9f43, #ffd9a8 45%, #f3f6ff 70%, #b9d6ff); }
  /* slider_style: bar. The plain filled bar, the same in every theme */
  .slider.flat > .trk { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; }
  .slider.flat .fill { position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: linear-gradient(90deg, color-mix(in srgb, var(--ec) 50%, transparent), var(--ec)); }
  .it:not(.on) .slider.flat:not(.pos) .fill { background: color-mix(in srgb, var(--cc-text) 32%, transparent); }
  .slider.flat .knob { top: 6px; bottom: 6px; width: 3px; border-radius: 3px; background: #fffffff0; transform: translateX(-8px); }
  /* kelvin and colour show the whole choice, with the same mark. Its edge keeps it visible on the pale colours */
  .slider.flat:is(.ct, .hue) .fill { display: none; } .slider.flat.flat:is(.ct, .hue) .knob { box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35), 0 1px 6px rgba(0, 0, 0, 0.35) !important; background: #fff !important; transform: translateX(-50%) !important; }
  /* always shown, a volume is thinner than the area a finger can take hold of */
  .slider.flat.thin { clip-path: inset(5px 0 round 99px); border-radius: 99px; } .slider.flat.thin .knob { display: none; }
  .ovl-s .slider.flat.thin { clip-path: none; } .ovl-s .slider.flat.thin .knob { display: block; }
  .modes { display: flex; gap: 6px; margin-top: 10px; }
  .mode { flex: 1; display: flex; align-items: center; justify-content: center; gap: 5px; font-size: 11.5px; color: var(--cc-faint); padding: 6px 0; border-radius: 9px; transition: 0.2s; }
  .mode .ci { width: 14px; height: 14px; }
  .mode:hover { color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 4%, transparent); }
  .mode.on { color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 8%, transparent); }
  .mini { display: flex; gap: 4px; flex: none; }
  .mb { width: calc(32px * var(--cc-s)); height: calc(32px * var(--cc-s)); border-radius: 10px; display: grid; place-items: center; color: var(--cc-muted); background: color-mix(in srgb, var(--cc-text) 5%, transparent); transition: 0.2s; }
  .mb:hover { color: var(--cc-text); background: color-mix(in srgb, var(--cc-text) 10%, transparent); }
  .mb:active { transform: scale(0.92); }
  .mb .ci { width: 16px; height: 16px; }
  .mb.flip .ci { transform: scaleX(-1); }
  /* a locked lock: the first press arms it, the button grows into a short prompt and a ring runs out the three seconds */
  .mb.unl { width: auto; min-width: calc(32px * var(--cc-s)); padding: 0 calc(8px * var(--cc-s)); display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    transition: background 0.25s, color 0.25s, box-shadow 0.25s; position: relative; }
  .mb.unl span { font-size: calc(12px * var(--cc-s)); font-weight: 600; white-space: nowrap; animation: cc-in 0.2s ease; }
  .mb.unl.armed { color: var(--cc-warn, #f0b04f); background: color-mix(in srgb, var(--cc-warn, #f0b04f) 16%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cc-warn, #f0b04f) 45%, transparent); }
  .mb.unl.armed::after { content: ''; position: absolute; left: 10px; right: 10px; bottom: 3px; height: 2px; border-radius: 2px; background: currentColor; transform-origin: left; animation: cc-arm 3s linear forwards; }
  @keyframes cc-arm { from { transform: scaleX(1); } to { transform: scaleX(0); } }
  .mb.acc { background: var(--cc-acc); color: #1a0f07; box-shadow: 0 8px 20px -8px var(--cc-acc); }
  .stepper { justify-content: space-between; }
  .stepper .tgt { text-align: center; font-size: 15px; font-variant-numeric: tabular-nums; }
  .stepper .tgt small { display: block; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--cc-faint); }

  /* media tile */
  .tile.media { padding: calc(16px * var(--cc-s)); gap: 14px; min-height: 100%; }
  @container cc (min-width: 600px) { .items:not(.cols):not(.c1) .tile.media { grid-column: span 2; } }
  /* the cover as a background (render/cover.ts). It lies on the item's own background and under all it holds, so a player is a layer of
     its own, always: a layer that comes and goes makes the cover flash */
  .it.k-media { isolation: isolate; }
  .bgart { position: absolute; inset: 0; z-index: -1; overflow: hidden; border-radius: inherit; pointer-events: none; opacity: var(--cva); transition: opacity 0.6s; }
  .bgart > i { position: absolute; inset: -40px; background-size: cover; background-position: center; filter: blur(42px) saturate(1.5); }
  .cov { --cva: 0.45; --cvl: 1.6; --cvt: 82%; --cvg: 38%; } .cov-rest { --cva: 0.2; } .cov-strong { --cva: 0.85; --cvl: 1.2; --cvt: 94%; --cvg: 14%; } .cov-strong.cov-rest { --cva: 0.5; }
  /* only where the cover is bright it is turned down (the picture over itself, inverted), so it keeps its colours and a dark cover stays as it is. Light mode the other way round, in light.ts */
  .bgart > i::after { content: ''; position: absolute; inset: 0; background: inherit; filter: grayscale(1) invert(0.73) brightness(var(--cvl)); mix-blend-mode: multiply; }
  /* a row has no box: the colour begins at the cover and dies out towards the other side */
  .row > .bgart { -webkit-mask-image: linear-gradient(90deg, #000 0, transparent 85%); mask-image: linear-gradient(90deg, #000 0, transparent 85%); }
  ha-card.icp-right .row > .bgart { -webkit-mask-image: linear-gradient(270deg, #000 0, transparent 85%); mask-image: linear-gradient(270deg, #000 0, transparent 85%); }
  /* the chips and own buttons get the card's own colour behind their tint, so they can be read on a cover of any brightness */
  .it.cov { --cvb: color-mix(in srgb, var(--cc-card-solid, #1c1c1e) 45%, transparent); }
  ha-card .it.cov :is(.m-artist, .eyebrow, .times, .prow, .sub) { color: color-mix(in srgb, var(--cc-text) var(--cvt), transparent); }
  ha-card:not(.th-instrument) .cov .big.txtv .v, .cov-strong :is(.grpb:not(.on, .open), .rv.tapv:not(.on) .ci), .cov-strong:not(.on) .gc:not(.open) { color: color-mix(in srgb, var(--cc-text) var(--cvt), transparent); }
  .tile.media.on { background: var(--cc-tile-bg); }
  .m-top { display: flex; gap: 14px; align-items: center; }
  .art { width: calc(84px * var(--cc-s)); height: calc(84px * var(--cc-s)); border-radius: 14px; flex: none; overflow: hidden; display: grid; place-items: center; background: color-mix(in srgb, var(--cc-text) 6%, transparent);
    box-shadow: 0 20px 40px -18px rgba(0, 0, 0, 0.9); color: var(--cc-muted); --mdc-icon-size: 30px; transition: transform 0.5s cubic-bezier(0.3, 1.3, 0.5, 1); }
  .media:not(.playing) .art { transform: scale(0.94); }
  .art img { width: 100%; height: 100%; object-fit: cover; }
  .m-txt { min-width: 0; flex: 1; }
  .tile.media .eyebrow { color: color-mix(in srgb, var(--cc-text) 55%, transparent); }
  /* the player follows the card's look: the icon size sizes the cover */
  ha-card.isz-s .tile.media .art { zoom: 0.82; } ha-card.isz-l .tile.media .art { zoom: 1.2; } ha-card.isz-xl .tile.media .art { zoom: 1.4; }
  /* media_compact: a small cover, a thin progress bar, and every button on one line when there is room */
  .tile.media.compact { gap: 10px; }
  .tile.media.compact .art { width: calc(56px * var(--cc-s)); height: calc(56px * var(--cc-s)); border-radius: 11px; }
  .tile.media.compact .m-top { gap: 12px; }
  .tile.media.compact .prog { height: 3px; }
  /* the compact player's time sits on the line's own row, one at each end */
  .prow { display: flex; align-items: center; gap: 8px; font-size: 10.5px; line-height: 1; color: var(--cc-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .prow .prog { flex: 1; min-width: 24px; }
  .tile.media.compact .mline { margin-top: 2px; }
  /* a line of the button area: three equal lanes, so the middle one is truly centred; it wraps between lanes, never inside one */
  .cbar.segs { flex-wrap: wrap; row-gap: 8px; }
  .cbar.segs > .seg { flex: 1 1 0; min-width: max-content; display: flex; align-items: center; gap: 6px; }
  /* the middle takes only its own room, so it stands in the middle until a side reaches it. A slider in it still fills what there is */
  .cbar.segs:not(.stack) > .seg.sc:not(:has(> .vol)) { flex: 0 0 auto; }
  .seg.sc { justify-content: center; } .seg.sr { justify-content: flex-end; }
  /* too narrow for one line: the middle parts get a line of their own on top, the outer parts share the next */
  .cbar.segs.stack > .seg.sc { order: -1; flex-basis: 100%; }
  .seg > .ctl.gate, .seg > .ctl.gate > .chips, .seg > .obtns { display: contents; }
  .seg > .obtns > .ob { margin-top: 0; }
  .seg > .vol { min-width: 160px; flex: 1; }
  .cbar.segs.stack > .seg:not(:has(> *:not(.more))) { display: none; }
  .cbar.bline:not(:has(> .seg > *:not(.more))) { display: none; }
  .cbar.bline + .cbar.bline { margin-top: calc(8px * var(--cc-s)); }
  /* the editor's preview: a bar to see the card as on a phone or tablet */
  .pvbar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 0 0 10px; font-size: 12px; font-weight: 500; color: var(--secondary-text-color, #9aa0a6); }
  .pvseg { display: inline-flex; gap: 2px; padding: 3px; border-radius: 99px; background: color-mix(in srgb, var(--primary-text-color, #fff) 7%, transparent); }
  .pvseg button { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 11px; border-radius: 99px; transition: background 0.2s, color 0.2s; }
  .pvseg button:hover { color: var(--primary-text-color, #fff); }
  .pvseg button.on { color: var(--text-primary-color, #fff); background: var(--primary-color, #03a9f4); }
  .pvseg.sm button { height: 24px; padding: 0 9px; font-size: 11.5px; }
  .pvbar .ci { width: 16px; height: 16px; }
  .pvw { max-width: 360px; transition: width 0.35s cubic-bezier(0.2, 0.9, 0.3, 1); }
  .pvw.pv-t { max-width: 768px; } .pvw.pv-full { max-width: none; }
  .pvw.wx { max-width: none; }
  /* a lane wider than the card wraps inside itself */
  .cbar.segs.tight > .seg { flex-basis: 100%; min-width: 0; flex-wrap: wrap; }
  /* lines of lanes: the wide sliders stay on their own line above them */
  .cbar.pre:not(:has(*)) { display: none; }
  .cbar.pre:has(*) + .cbar.segs { margin-top: calc(8px * var(--cc-s)); }
  .tile > .th + .cbar.pre:not(:has(*)) + .cbar.segs { padding-top: calc(8px * var(--cc-s) * max(var(--cc-bz, 1), var(--cc-iz, 1))); }
  .tile.media .cbar.mfull { margin-top: calc(10px * var(--cc-s)); }
  .tile.media.compact .mline .mctl .mb.pp { background: color-mix(in srgb, var(--cc-text) 14%, transparent); }
  /* video: the picture keeps its own shape. On the large player a wide still is a screen on top, or to the left where the tile is wide; a poster stands */
  .vb { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
  .still { --sth: 260px; position: relative; flex: none; margin: calc(-16px * var(--cc-s)) calc(-16px * var(--cc-s)) -12px; aspect-ratio: 16 / 9; max-height: var(--sth); overflow: hidden;
    -webkit-mask: linear-gradient(#000 72%, transparent); mask: linear-gradient(#000 72%, transparent); transition: opacity 0.5s; }
  .still img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tile.vid:not(.playing) .still { opacity: 0.72; }
  .tile.vid.vwide.scr { flex-direction: row; }
  .tile.vid.vwide.scr > .still { flex: 0 0 var(--stw, 52%); aspect-ratio: auto; max-height: none; min-height: calc(230px * var(--cc-s)); margin: calc(-16px * var(--cc-s)) 0 calc(-16px * var(--cc-s)) calc(-16px * var(--cc-s)); -webkit-mask: linear-gradient(90deg, #000 78%, transparent); mask: linear-gradient(90deg, #000 78%, transparent); }
  .tile.vid.vwide.scr > .still img { position: absolute; inset: 0; }
  .tile.vid.vwide.scr > .vb { flex: 1; justify-content: center; }
  ha-card.isz-s .still { --sth: 180px; --stw: 42%; } ha-card.isz-l .still { --sth: 330px; --stw: 56%; } ha-card.isz-xl .still { --sth: 420px; --stw: 60%; }
  .tile.media.vid.v-tall .art { width: calc(92px * var(--cc-s)); height: calc(138px * var(--cc-s)); }
  .tile.media.vid.v-tall:not(.compact) .m-top { align-items: flex-end; }
  .tile.media.vid.v-tall.compact .art { width: calc(48px * var(--cc-s)); height: calc(72px * var(--cc-s)); border-radius: 9px; }
  .tile.media.vid.v-wide.compact .art { width: calc(100px * var(--cc-s)); }
  .tile.vid:not(.compact) .m-title { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; line-height: 1.25; text-wrap: balance; }
  .cbar.vline { justify-content: space-between; } .cbar.vline:not(:has(*)) { display: none; } .cbar.vline > .vol:has(.slider) { flex: 1 1 130px; }
  .tile.vid.compact.vthin .srcb:not(.lk-t):has(> ha-icon) > span { display: none; }
  .mctl .mb.jmp .ci { width: 25px; height: 25px; } .mctl.lg .mb.jmp .ci { width: 29px; height: 29px; } .mctl .mb.far { opacity: 0.72; }
  .mctl.vid-c.lg { gap: 18px; } .vthin .mctl.vid-c.lg, .vwide.scr .mctl.vid-c.lg { gap: 8px; }
  .prog.sk { cursor: pointer; touch-action: pan-y; outline-offset: 6px; } .prog.sk::before { content: ''; position: absolute; inset: -14px 0; } .tile.media.compact .prog.sk::before { inset: -10px 0; }
  .prog.sk > div::after { content: ''; position: absolute; right: -6px; top: 50%; width: 12px; height: 12px; margin-top: -6px; border-radius: 50%; background: inherit; transform: scale(0); transition: transform 0.18s; }
  .prog.sk:is(:hover, .held, :focus-visible) > div::after { transform: scale(1); }
  .m-title { font-size: calc(18px * var(--cc-s)); font-weight: 500; letter-spacing: -0.01em; margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .m-artist { color: var(--cc-muted); font-size: 13px; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* long text that glides: only the side with hidden text fades */
  .mq { display: inline; }
  .scroll { text-overflow: clip; text-align: left; --cc-fr: 14px;
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 var(--cc-fl), #000 calc(100% - var(--cc-fr)), transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0, #000 var(--cc-fl), #000 calc(100% - var(--cc-fr)), transparent 100%); }
  .scroll > .mq { display: inline-block; will-change: transform; }
  .m-end { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; align-self: stretch; flex: none; }
  .m-end .eq { align-self: flex-end; }
  .grpb { position: relative; } .vgrp { display: flex; align-items: center; gap: 10px; flex: none; }
  /* rows stand in line: a player that can't be grouped keeps the place of the button empty */
  .row.k-media > .right > .vb:not(:first-child) { margin-inline: var(--gpb, 0) var(--gpe, 0); }
  ha-card:has(.vgrp:not(.last)) { --gpb: 43px; } ha-card:has(.vgrp.last) { --gpe: 43px; }
  .rv.tapv.grpb.on { background: color-mix(in srgb, var(--cc-acc) 18%, transparent); } .rv.tapv.grpb.on .ci { color: var(--cc-acc); } .ob.grpb .ci { width: calc(18px * var(--cc-s)); height: calc(18px * var(--cc-s)); }
  .m-end .grpb { margin-top: auto; background: color-mix(in srgb, var(--cc-text) 8%, transparent); }
  .m-end .grpb.on { color: var(--cc-acc); background: color-mix(in srgb, var(--cc-acc) 18%, transparent); }
  .grpb b { position: absolute; top: -4px; right: -4px; min-width: 16px; height: 16px; border-radius: 8px; font-size: 10px; display: grid; place-items: center; background: var(--cc-acc); color: #111; }
  .grp-panel { display: flex; flex-direction: column; gap: 4px; padding: 10px; border-radius: 14px; background: color-mix(in srgb, #000 22%, transparent); animation: cc-in 0.2s ease; max-height: 320px; overflow-y: auto; }
  .row:has(.grp-panel.inrow) { flex-wrap: wrap; } .grp-panel.inrow { flex: 1 0 100%; box-sizing: border-box; margin: 2px 0; background: color-mix(in srgb, var(--cc-text) 5%, transparent); }
  .selmenu > .grp-panel { flex: 1 1 auto; min-height: 0; max-height: none; padding: 0 0 2px; border-radius: 0; background: none; animation: none; overscroll-behavior: contain; scrollbar-width: thin; }
  .grp-panel small { font-size: 11px; color: var(--cc-muted); margin: 4px 4px 2px; }
  .grp-panel .gm { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; color: var(--cc-text); font: inherit; font-size: 13px; text-align: left; background: none; border: 0; cursor: pointer; }
  .grp-panel .gm:hover:not([disabled]) { background: color-mix(in srgb, var(--cc-text) 7%, transparent); }
  .grp-panel .gm[disabled] { cursor: default; }
  .grp-panel .gm span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .grp-panel .gm span em { font-style: normal; color: var(--cc-muted); }
  .grp-panel .gm ha-state-icon { --mdc-icon-size: 18px; color: var(--cc-muted); }
  .grp-panel .gm .tick { width: 20px; height: 20px; border-radius: 6px; display: grid; place-items: center; border: 1.5px solid color-mix(in srgb, var(--cc-text) 30%, transparent); }
  .grp-panel .gm.on .tick { background: var(--cc-acc); border-color: var(--cc-acc); color: #111; }
  .grp-panel .gm .tick svg { width: 14px; height: 14px; }
  .eq { display: inline-flex; gap: 2px; align-items: flex-end; height: 12px; align-self: flex-start; color: var(--cc-text); }
  .eq i { width: 3px; background: currentColor; border-radius: 2px; animation: cc-eq 1s ease-in-out infinite; }
  .eq i:nth-child(2) { animation-delay: -0.3s; } .eq i:nth-child(3) { animation-delay: -0.6s; }
  @keyframes cc-eq { 0%, 100% { height: 3px; } 50% { height: 12px; } }
  .prog { height: 4px; border-radius: 4px; background: color-mix(in srgb, var(--cc-text) 14%, transparent); position: relative; }
  .prog > div { position: absolute; inset: 0 auto 0 0; background: var(--cc-text); border-radius: inherit; }
  .times { display: flex; justify-content: space-between; font-size: 11px; color: var(--cc-muted); margin-top: -8px; font-variant-numeric: tabular-nums; }
  .mctl { display: flex; align-items: center; justify-content: center; gap: 6px; }
  .mctl.lg { gap: 22px; }
  .mctl .mb { background: none; color: var(--cc-text); }
  .mctl.lg .mb.pp { width: 54px; height: 54px; border-radius: 50%; background: var(--cc-text); color: #111; box-shadow: 0 12px 30px -10px color-mix(in srgb, var(--cc-text) 45%, transparent); }
  .mctl.lg .mb.pp .ci { width: 22px; height: 22px; }
  .row .mctl .mb.pp { background: color-mix(in srgb, var(--cc-text) 10%, transparent); }
  .vol { display: flex; align-items: center; gap: 10px; color: var(--cc-muted); }
  .vol .slider { flex: 1; }

  /* list */
  .row { display: flex; align-items: center; gap: 12px; padding: calc(10px * var(--cc-s)) 6px; border-radius: 12px; }
  .row:has(> .ind-stripe) { padding-left: calc(6px + var(--cc-sg, 8px)); }
  .row + .row { border-top: 1px solid color-mix(in srgb, var(--cc-text) 6%, transparent); }
  .row:where(:not(.inert)):hover { background: color-mix(in srgb, var(--cc-text) 3%, transparent); }
  .row .right { display: flex; align-items: center; gap: 10px; flex: none; }
  /* one length for every bar in the list (_fitBars) */
  .row .lvl { width: var(--lvw, 84px); flex: none; }
  /* a long word value with nothing under the name goes on the line under it, so the row keeps its height */
  .row.rsub { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 12px; row-gap: 1px; align-items: center; }
  .row.rsub > .ico { grid-row: 1 / 3; } .row.rsub > .txt { grid-column: 2; align-self: end; } .row.rsub > .right { grid-column: 2; align-self: start; justify-content: flex-start; min-width: 0; }
  .row.rsub > .right > .rv.txt { font-size: 12px; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  /* value_style hero: the main value a step up, sized to its tile's width; numbers coloured with their unit, words a size below numbers */
  .tile:has(> .hero, > .hword), .cell:has(> .hero, > .hword) { container-type: inline-size; }
  .big.hero { font-size: max(calc(34px * var(--cc-s)), min(calc(50px * var(--cc-s)), 20cqi)); margin: calc(12px * var(--cc-s)) 0 calc(10px * var(--cc-s)); }
  .cell .big.hero { font-size: max(calc(30px * var(--cc-s)), min(calc(42px * var(--cc-s)), 26cqi)); }
  .big.hero .u, .big.hero .deg { color: inherit; opacity: 0.5; }
  .on .big.hero, .alert .big.hero { color: color-mix(in srgb, var(--ec) 70%, var(--cc-text)); }
  .on .big.hero .v, .alert .big.hero .v { color: inherit; }
  .hword { --hwp: 0px; --cw: 0.56; font-size: max(11px, min(calc(24px * var(--cc-s)), calc((100cqi - var(--hwp)) / (var(--wl, 8) * var(--cw))))); font-weight: 500; letter-spacing: -0.01em; line-height: 1.15;
    margin: calc(10px * var(--cc-s)) 0 calc(8px * var(--cc-s)); color: var(--cc-text);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: break-word; }
  .cell .hword { font-size: max(11px, min(calc(20px * var(--cc-s)), calc((100cqi - var(--hwp)) / (var(--wl, 8) * var(--cw))))); margin: 6px 0 4px; }
  .it.on .hword, .it.alert .hword { color: color-mix(in srgb, var(--ec) 70%, var(--cc-text)); }
  .it.tx-center .hword { text-align: center; } .it.tx-right .hword { text-align: right; }
  .right.hl .rv { font-size: calc(18px * var(--cc-s)); font-weight: 600; }
  .right.hl .rv small { color: inherit; opacity: 0.55; }
  .right.hl .rv.txt { color: var(--cc-text); }
  .it.on .right.hl .rv, .it.alert .right.hl .rv { color: color-mix(in srgb, var(--ec) 80%, var(--cc-text)); }
  /* value_color: a chosen colour wins over the theme's */
  .vcx, .vcx .v, .vcx .rv, .it .right.vcx .rv, .it .hword.vcx { color: var(--vc) !important; }
  .rv { font-size: calc(15px * var(--cc-s)); font-weight: 500; font-variant-numeric: tabular-nums; white-space: nowrap; font-family: var(--cc-num-font); }
  .rv small { font-size: 0.75em; color: var(--cc-faint); font-weight: 400; }
  .rv.txt { font-size: 13px; color: var(--cc-muted); font-weight: 400; font-family: var(--cc-font); }
  .row.on .rv.txt, .row.alert .rv.txt { color: color-mix(in srgb, var(--ec) 70%, var(--cc-text)); }
  .row.k-battery .rv { color: color-mix(in srgb, var(--ec) 55%, var(--cc-text)); min-width: max(44px, 4.3ch, var(--lvv, 0px)); text-align: right; }

  /* grid */
  .cell { border-radius: var(--cc-r-tile); background: var(--cc-tile-bg); border: 1px solid var(--cc-tile-border); padding: calc(14px * var(--cc-s)); overflow: hidden; display: flex; flex-direction: column; }
  .cell:where(:not(.inert)):hover { background: var(--cc-tile-hover); }
  .cell .ch { display: flex; justify-content: space-between; align-items: flex-start; }
  .cell .st { width: 7px; height: 7px; border-radius: 50%; background: color-mix(in srgb, var(--cc-text) 15%, transparent); }
  .cell.on .st, .cell.alert .st { background: var(--ec); box-shadow: 0 0 10px var(--ec); }
  .cell .big { margin: calc(12px * var(--cc-s)) 0 6px; font-size: calc(30px * var(--cc-s)); }
  .cell .lvl { margin-top: 10px; align-self: stretch; }
  /* no big value: keep room between the icon and the name */
  .cell > .ch + .nm { margin-top: calc(10px * var(--cc-s) * var(--cc-iz, 1)); }
  .cell.k-number:has(.spark) { padding-bottom: 0; }
  .cell.on { border-color: color-mix(in srgb, var(--ec) 30%, var(--cc-tile-border)); }

  /* chips */
  .chip { display: inline-flex; align-items: center; gap: 9px; padding: 6px 15px 6px 6px; border-radius: 99px; background: var(--cc-tile-bg); border: 1px solid var(--cc-tile-border); max-width: 100%; }
  .chip:where(:not(.inert)):hover { background: var(--cc-tile-hover); }
  .chip .ico-wrap { position: relative; flex: none; }
  .chip .ico { width: calc(30px * var(--cc-s)); height: calc(30px * var(--cc-s)); border-radius: 50%; --mdc-icon-size: 16px; }
  .chip .ring { position: absolute; inset: -3px; width: calc(100% + 6px); height: calc(100% + 6px); z-index: 1; pointer-events: none; }
  .ring circle { fill: none; stroke-width: 2.4; }
  .ring .rt { stroke: transparent; }
  .ring .rv { stroke: var(--ec); stroke-linecap: round; }
  /* a level on something that is off or idle (a player's volume) is grey, so it doesn't look active */
  .chip:not(.on):not(.alert) .ring .rv { stroke: color-mix(in srgb, var(--cc-text) 32%, transparent); }
  .chip .nm { font-size: 13px; }
  .chip .cv { font-size: 12.5px; color: var(--cc-muted); white-space: nowrap; }
  /* a long value gives way before the name does */
  .chip > .nm { flex: 0 1 auto; min-width: 0; } .chip > .cv { flex: 0 1000 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .chip.on, .chip.alert { border-color: color-mix(in srgb, var(--ec) 35%, var(--cc-tile-border)); background: color-mix(in srgb, var(--ec) 9%, var(--cc-tile-bg)); }
  .chip.on .cv, .chip.alert .cv { color: color-mix(in srgb, var(--ec) 70%, var(--cc-text)); }

  /* attention and colour-rule animations */
  .alert .ico, .an-pulse.icc .ico, .row.an-pulse .ico { animation: cc-halo calc(2.2s * var(--asp, 1)) ease-in-out infinite; }
  /* pulse on the whole item: a light travels round its edge. List rows have no edge, so their icon pulses */
  .it.an-pulse:not(.icc):not(.row)::after { content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 1.5px; pointer-events: none; z-index: 2;
    background: conic-gradient(from var(--cc-ang, 0deg), transparent 0 62%, color-mix(in srgb, var(--ec) 40%, transparent) 78%, var(--ec) 88%, transparent 96%);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
    filter: drop-shadow(0 0 4px var(--ec)); animation: cc-orbit calc(3.2s * var(--asp, 1)) linear infinite; }
  .it.an-pulse:not(.icc):not(.row) .ico { box-shadow: 0 0 18px -6px var(--ec); }
  @keyframes cc-orbit { to { --cc-ang: 360deg; } }
  .an-blink .ico { animation: cc-flash calc(1.6s * var(--asp, 1)) ease-out infinite; }
  .an-glow { animation: cc-glow calc(2s * var(--asp, 1)) ease-in-out infinite; }
  .an-spin .ico ha-state-icon { animation: cc-spin calc(2.4s * var(--asp, 1)) linear infinite; }
  .k-vacuum.on .ico ha-state-icon { animation: cc-spin 3s linear infinite; }
  @keyframes cc-halo { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ec) 55%, transparent); } 60% { box-shadow: 0 0 0 9px transparent; } }
  @keyframes cc-blink { 50% { opacity: 0.25; } }
  @keyframes cc-flash { 0%, 45%, 100% { filter: none; transform: none; box-shadow: 0 0 0 0 transparent; } 8% { filter: brightness(1.55) saturate(1.2); transform: scale(1.05); box-shadow: 0 0 22px 2px color-mix(in srgb, var(--ec) 65%, transparent); } }
  @keyframes cc-glow { 0%, 100% { box-shadow: 0 0 0 0 transparent; } 50% { box-shadow: 0 0 26px -2px color-mix(in srgb, var(--ec) 70%, transparent); } }
  @keyframes cc-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
`;
