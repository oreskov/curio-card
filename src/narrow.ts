/* Buttons with places of their own on a card that is too narrow for them, even with icons alone. Left and right keep their corners, and
   the middle has the line under them. When what plays, opens or steers stands in the middle, it has the line on top and the corners the
   one under it. What a line can't hold goes in a menu behind "···", which presses the real buttons, so nothing is told or done twice.
   Everything is measured at its own size each time, so a width always gives the same card. */
import { css, html, type LitElement } from 'lit';
import { cardOut, type Btn } from './buttons';
import { gesturesOf } from './interact';
import type { HomeAssistant } from './types';
import { rect, wide } from './size';
import { MenuKeeper, type MenuHost } from './menu';

/** what plays, opens or steers. It is never put away */
const MAIN = ':is(.mctl, .ctl, .mini, .vol)';
/** what a button unfolds in the line. It has a line of its own under the buttons */
const PANEL = '.selopts';
const CLS = ['nf', 'two', 'airy', 'snug'];
/** the chips draw their icons themselves, and a row in the menu needs one with a name */
const SVG: Record<string, string> = { media_source: 'mdi:apps', media_volume: 'mdi:volume-high', brightness: 'mdi:brightness-6', kelvin: 'mdi:thermometer', color: 'mdi:palette', cover_position: 'mdi:arrow-up-down', cover_tilt: 'mdi:blinds', fan_speed: 'mdi:fan', vacuum_fan: 'mdi:fan', vacuum_rooms: 'mdi:floor-plan', climate_modes: 'mdi:tune-variant', number_slider: 'mdi:tune' };

const dotsIcon = html`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg>`;
/** the button for the rest. It is always there, out of sight, since how much fits is only known after the card is drawn */
export const moreButton = (cls: 'ob' | 'tb' | 'bt', key: string, label: string, press: (key: string) => void, keys: (e: KeyboardEvent, key: string) => void) => html`<button class="${cls} more" hidden data-b=${key} title=${label} aria-label=${label} aria-haspopup="menu"
  @pointerdown=${(e: Event) => e.stopPropagation()} @keydown=${(e: KeyboardEvent) => { e.stopPropagation(); keys(e, key); }} @click=${(e: Event) => { e.stopPropagation(); press(key); }}>${dotsIcon}</button>`;

const iconOf = (e: Element): string => {
  const i = e.querySelector(':scope > ha-icon') as (Element & { icon?: string }) | null;
  if (i) return `i:${i.icon ?? i.getAttribute('icon')}`;
  const so = (e.querySelector(':scope > ha-state-icon') as any)?.stateObj;
  if (so) return `s:${so.attributes?.icon ?? `${so.entity_id?.split('.')[0]}.${so.attributes?.device_class ?? ''}`}`;
  return `c:${e.querySelector(':scope > svg')?.innerHTML ?? ''}`;
};
/** a text at its own length, also when it is cut short */
const long = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); return wide(r); };
/** waits for its second press */
const asks = (e: Element) => e.matches('.armed, .ask');
const onOff = (hass: HomeAssistant, on: boolean) => hass.formatEntityState?.({ entity_id: 'switch.x', state: on ? 'on' : 'off', attributes: {} } as any) ?? (on ? 'on' : 'off');
/** a chip that shows a number of its own (volume, brightness ...) or can be nothing but text keeps its text */
const canIcon = (e: Element) => e.classList.contains('ob') && !e.matches('.lk-i, .lk-t, .dn') && !!e.querySelector(':scope > span');
const isValue = (e: Element) => e.matches('.gc, .dn');

export class NarrowLanes {
  /** what has no room now, by the key of the "···" that holds it */
  private _gone = new Map<string, HTMLElement[]>();
  /** how the title's line stood before one of its buttons began to wait for its second press */
  private _calm?: { tight: boolean; two?: boolean; out: Set<string | undefined> };
  menu: MenuKeeper;
  constructor(private host: LitElement, private leaves: (el: Element) => Element[], look: MenuHost['look'], private hass: () => HomeAssistant, private radius: () => number | undefined) {
    this.menu = new MenuKeeper({
      host, hass, look, items: () => this._items(), still: () => false, calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
      armed: () => { for (const [k, l] of this._gone) { const i = l.findIndex(asks); if (i >= 0) return `${k}|m${i}`; } return ''; },
      edge: () => this._dots(this.menu.key)?.closest<HTMLElement>('.tile, .head') ?? null,
      press: (x, g) => { const e = this._gone.get(this.menu.key)?.[Number(x.key.split('|m')[1])]; const o = e && gesturesOf(e); if (o) o.on(g); else if (g === 'tap') e?.click(); },
    });
  }
  private _dots = (key: string) => this.host.renderRoot.querySelector<HTMLElement>(`.more[data-b="${CSS.escape(key)}"]`);
  /** where something a button opens is to stand: by the button, or by the "···" when the button is behind it */
  anchor(e: HTMLElement): HTMLElement { for (const [k, l] of this._gone) if (l.includes(e)) return this._dots(k) ?? e; return e; }
  /** the rows are the buttons that are out of sight, so they always tell what is true now */
  private _items(): Btn[] {
    return [...this._gone].map(([key, l]) => {
      const menu = l.map((e, i) => this._row(e, `${key}|m${i}`));
      return { key, name: '', icon: '', e: '', on: false, dead: false, state: '', b: { menu_layout: 'list', menu_lines: false, menu_radius: this.radius() }, menu };
    });
  }
  private _row(e: HTMLElement, key: string): Btn {
    const hass = this.hass(); const o = gesturesOf(e); const k = e.dataset.k ?? ''; const ic = iconOf(e);
    const so = (e.querySelector(':scope > ha-state-icon') as any)?.stateObj; const dev = hass.states[e.dataset.so ?? (k.startsWith('dev:') ? k.slice(4) : '')]; const d = dev?.entity_id.split('.')[0];
    const text = (e.querySelector(':scope > span')?.textContent ?? '').trim(); const name = e.title || text;
    // on and off is told where the button tells it itself. A number or a choice tells what it is now
    const tells = e.hasAttribute('aria-pressed') || d === 'switch'; const on = e.matches('.open, .on, .out, .sel') || e.getAttribute('aria-pressed') === 'true' || (d === 'switch' && dev!.state === 'on');
    const now = e.querySelector('.dv')?.textContent ?? (d === 'select' || d === 'input_select' ? hass.formatEntityState?.(dev!) ?? dev!.state : tells ? onOff(hass, on) : isValue(e) && text !== name ? text : '');
    const rv = e.dataset.card; const card = rv === 'on' || rv === 'off' ? cardOut(hass, rv === 'on') : undefined;
    const act = tells ? { action: 'toggle' } : { action: 'perform-action', perform_action: 'script.x' };
    return { key, name, icon: ic.startsWith('i:') ? ic.slice(2) : ic.startsWith('c:') ? SVG[k] ?? 'mdi:circle-small' : '', e: ic.startsWith('s:') ? so.entity_id : '', on: on && !asks(e), dead: (e as HTMLButtonElement).disabled, state: rv ? '' : now ?? '', lv: null, ...(card ? { card } : {}),
      // what each gesture does is the button's own matter. This only tells the menu which there are, and if it may close
      b: { state: rv ? !!card : !!now, confirm: e.dataset.ask !== undefined, tap_action: o?.inert ? { action: 'none' } : act, hold_action: o && !o.inert ? { action: 'more-info' } : { action: 'none' }, ...(o?.double ? { double_tap_action: act } : {}) } as any };
  }
  /** everything back as it was drawn */
  reset(card: Element) {
    card.querySelectorAll('.bline').forEach((bar) => bar.classList.remove(...CLS));
    card.querySelectorAll<HTMLElement>('.bline :is(.nfx, .nfi, .nfm, .nfp, .more)').forEach((e) => {
      e.classList.remove('nfx', 'nfi', 'nfm', 'nfl', 'nfr', 'nfp', 'hint'); if (e.matches('.more')) e.hidden = true;
      // an order that is no longer ours is a new one from the card
      if (e.dataset.o !== undefined) { const [was, ours] = e.dataset.o.split('|'); if (e.style.order === ours) e.style.order = was; delete e.dataset.o; }
    });
    const head = card.querySelector<HTMLElement>(':scope > .head.hb');
    if (head) { head.classList.remove('tight', 'fits', 'two', 'slim'); head.querySelectorAll<HTMLElement>('.tb').forEach((e) => { e.classList.remove('nfx', 'mute'); if (e.matches('.more')) e.hidden = true; }); }
    this._gone.clear();
  }
  /** a title line that takes more than one line today: the buttons lose their names, and then the last of them go in the menu */
  title(card: Element, glide: boolean) {
    const head = card.querySelector<HTMLElement>(':scope > .head.hb'); const dots = head?.querySelector<HTMLElement>('.tb.more'); if (!head || !dots || head.clientWidth <= 0) return;
    const l = [...head.querySelectorAll<HTMLElement>('.tb:not(.more)')]; const tt = head.querySelector<HTMLElement>('.title'); const text = tt?.querySelector<HTMLElement>('.mq'); if (!l.length) return;
    const put = (out: HTMLElement[]) => { if (!out.length) return; dots.hidden = false; out.forEach((e) => e.classList.add('nfx')); this._gone.set(dots.dataset.b!, out); };
    const mark = getComputedStyle(head, '::before'); const lead = mark.content === 'none' || mark.position === 'absolute' ? 0 : (parseFloat(mark.width) || 0) + 10;
    const kids = () => [...head.querySelectorAll<HTMLElement>('.tb, .pill')].filter((e) => !e.hidden && !e.matches('.nfx'));
    const need = () => { const two = head.matches('.two'); return lead + (text?.textContent && !two ? wide(tt!) + 10 : 0) + kids().reduce((a, e) => a + wide(e) + 6, 0) + (two ? 4 : 24); };
    const armed = l.find((e) => e.matches('.armed'));
    if (armed && this._calm) {
      // nothing moves about while a button waits for its second press
      if (!this._calm.tight) return;
      head.classList.add('tight'); head.classList.toggle('two', !!this._calm.two); put(l.filter((e) => this._calm!.out.has(e.dataset.tb))); if (need() > head.clientWidth) armed.classList.add('mute');
    } else {
      const mid = (e: Element) => { const r = rect(e); return r.top + r.height / 2; }; const own = kids(); const lh = tt ? parseFloat(getComputedStyle(tt).lineHeight) || 24 : 24;
      const level = own.every((e) => Math.abs(mid(e) - mid(own[0])) < lh * 0.75); const one = level && (!text?.textContent || (rect(tt!).height < lh * 1.5 && Math.abs(mid(tt!) - mid(own[0])) < lh * 0.75));
      const alone = lead + own.reduce((a, e) => a + wide(e) + 6, 0) <= head.clientWidth;
      this._calm = { tight: false, out: new Set() }; const side = own[0]?.closest('.hside'); if (one && (!side || side.scrollWidth <= side.clientWidth + 1)) return;
      const was = head.classList.contains('tscr'); head.classList.remove('tscr'); head.classList.add('tight');
      // the buttons have the room they need, and it is the title that is long: it glides or wraps as any other title
      if (alone && text && long(text) > head.clientWidth * 0.45) { head.classList.remove('tight'); head.classList.toggle('tscr', was); return; }
      this._calm.tight = true; const out: HTMLElement[] = [];
      const fill = () => { while (need() > head.clientWidth && out.length < l.length - (head.matches('.two') ? 0 : 1)) { out.unshift(l[l.length - 1 - out.length]); put(out); } };
      fill();
      // so narrow that even one button and the menu leave the title no room: it keeps a line of its own, and the buttons have the next
      if (need() > head.clientWidth && text?.textContent) { out.splice(0).forEach((e) => e.classList.remove('nfx')); dots.hidden = true; this._gone.delete(dots.dataset.b!); head.classList.add('two'); this._calm.two = true; fill(); }
      this._calm.out = new Set(out.map((e) => e.dataset.tb));
    }
    // the summary and the menu alone are too wide: a summary that follows the title is as small as it gets
    if (need() > head.clientWidth) head.classList.add('slim');
    head.classList.add('fits'); if (glide && tt && text && long(text) > wide(tt) + 0.5) head.classList.add('tscr');
  }
  /** the button lines of the tiles. fit: buttons_fit; keep: the names are always to be there */
  fit(card: Element, fit: string, keep: boolean) {
    // an item with several lines gets one menu, on the last of those that need it
    const pool = new Map<Element, HTMLElement[]>(); const last = new Map<Element, HTMLElement>();
    const main = (e: HTMLElement) => e.matches(MAIN);
    for (const bar of Array.from(card.querySelectorAll<HTMLElement>('.cbar.segs.bline:is(.stack, .tight)'))) {
      const segs = Array.from(bar.children) as HTMLElement[]; const more = segs[2]?.querySelector<HTMLElement>(':scope > .more');
      const lanes = segs.map((s) => (this.leaves(s) as HTMLElement[]).filter((e) => !e.matches(`.more, ${PANEL}`)).map((e, i) => ({ e, i, o: Number(e.style.order || e.parentElement?.style.order) || 0 })).sort((x, y) => x.o - y.o || x.i - y.i).map((x) => x.e));
      const panels = [...bar.querySelectorAll<HTMLElement>(PANEL)]; const all = lanes.flat(); const cs = getComputedStyle(bar); const avail = bar.clientWidth - 1.5; if (!more || !all.length || avail <= 0) continue;
      const scale = Number(cs.getPropertyValue('--cc-s')) || 1; const gap = parseFloat(cs.columnGap) || 6; /* the buttons' own size, chosen on the card */ const zoom = Number((getComputedStyle(all.find((e) => e.matches('.ob, .gc')) ?? all[0]) as any).zoom) || 1; const min = 34 * scale * zoom;
      const seat = (e: HTMLElement, o: number) => { e.dataset.o = `${e.style.order}|${o}`; e.style.order = String(o); };
      const was0 = ['stack', 'tight'].filter((c) => bar.classList.contains(c)); bar.classList.remove('stack', 'tight'); bar.classList.add('nf'); all.forEach((e) => e.classList.remove('icn'));
      // every button at its own size, with its name and without, before anything is moved
      const full = new Map(all.map((e) => [e, e.matches('.vol') ? 160 : wide(e)])); all.forEach((e) => { if (canIcon(e)) e.classList.add('icn'); });
      const small = new Map(all.map((e) => [e, main(e) ? full.get(e)! : Math.max(min, wide(e))])); all.forEach((e) => e.classList.remove('icn'));
      const n = new Map<string, number>(); all.filter(canIcon).forEach((e) => n.set(iconOf(e), (n.get(iconOf(e)) ?? 0) + 1));
      const bits = new Map(all.map((e): [HTMLElement, Bit] => [e, { full: full.get(e)!, small: small.get(e)!, main: main(e), value: isValue(e),
        // two that look alike keep their names, and so does one whose name is always to be there
        named: !canIcon(e) || keep || fit === 'wrap' || n.get(iconOf(e))! > 1 }])); const at = new Map([...bits].map(([e, b]) => [b, e]));
      const line = (l: HTMLElement[], dots: boolean) => {
        const r = pack(l.map((e) => bits.get(e)!), { avail, gap, dots: dots ? min : 0, icons: fit === 'icons' }); const el = (x: Bit[]) => x.map((b) => at.get(b)!);
        const stay = el(r.stay); const icn = el(r.icons); l.forEach((e) => e.classList.toggle('icn', icn.includes(e))); return { stay, gone: el(r.gone), icn, snug: r.snug };
      };
      // it is only the choices that take the room: then the buttons stay where they are
      if (panels.length && !line(all, false).gone.length) { bar.classList.remove('nf'); bar.classList.add(...was0); continue; }
      const mid = lanes[1]; const out = [...lanes[0], ...lanes[2]]; const midTop = mid.some(main) || !out.length;
      const up = line(midTop ? mid : out, false); const top = up.stay;
      // what comes down stands on the side it came from
      const rest = midTop ? [...lanes[0], ...up.gone, ...lanes[2]] : [...up.gone.filter((e) => lanes[0].includes(e)), ...mid, ...up.gone.filter((e) => lanes[2].includes(e))];
      const down = fit === 'wrap' ? { stay: rest, gone: [], icn: [], snug: false } : line(rest, true); const low = down.stay;
      top.forEach((e, i) => { seat(e, i + 1); e.classList.add('nfm'); }); low.forEach((e, i) => { seat(e, 300 + i); e.classList.add('nfi'); });
      panels.forEach((e) => { seat(e, 950); e.classList.add('nfp'); });
      const c = midTop ? low : top; const R = c.filter((e) => lanes[2].includes(e)); const L = c.filter((e) => lanes[0].includes(e));
      if (R.length) R[0].classList.add('nfr'); else if (L.length && !midTop) L[L.length - 1].classList.add('nfl');
      if (midTop && L.length && low.some((e) => mid.includes(e))) L[L.length - 1].classList.add('nfl');
      // a line of icons alone in the middle gets a little more air when there is room for it
      const n2 = low.length + (down.gone.length ? 1 : 0); const max = Math.max(40 * scale * zoom, ...low.map((e) => small.get(e)!));
      bar.classList.toggle('snug', up.snug || down.snug); bar.classList.toggle('two', top.length > 0 && n2 > 0);
      bar.classList.toggle('airy', !midTop && n2 > 1 && low.every((e) => down.icn.includes(e)) && n2 * (max + 6 * zoom) + (n2 - 1) * gap <= avail);
      if (!down.gone.length) continue;
      const tile = bar.parentElement!; const was = last.get(tile); const l = [...(pool.get(tile) ?? []), ...down.gone]; pool.set(tile, l); last.set(tile, more);
      if (was) { was.hidden = true; this._gone.delete(was.dataset.b!); }
      down.gone.forEach((e) => e.classList.add('nfx')); more.hidden = false; more.classList.add('nfi'); seat(more, 900); this._gone.set(more.dataset.b!, l);
      // something in there is open or waits for its second press
      more.classList.toggle('hint', l.some((e) => e.matches('.open') || asks(e)));
    }
  }
}

/** one button on a line: its width with its name and without */
export interface Bit { full: number; small: number; /** its name stays */ named?: boolean; /** never put away */ main?: boolean; /** a number that is read at a glance goes last */ value?: boolean }
/** what fits on one line: with the names, else with icons, else as many as there is room for. dots: the width of the "···" that the rest
    needs on this line, or 0 when the rest goes on to the next */
export function pack(l: Bit[], m: { avail: number; gap: number; dots: number; icons?: boolean }): { stay: Bit[]; gone: Bit[]; icons: Bit[]; snug: boolean } {
  const need = (v: Bit[], w: (e: Bit) => number, dots = 0) => v.reduce((a, e) => a + w(e), 0) + m.gap * Math.max(0, v.length - 1 + (dots ? 1 : 0)) + dots; const most = m.avail + 0.5;
  if (!m.icons && need(l, (e) => e.full) <= most) return { stay: l, gone: [], icons: [], snug: false };
  const w = (e: Bit) => (e.named ? e.full : e.small); const icons = l.filter((e) => !e.named); const all = need(l, w);
  if (all <= most) return { stay: l, gone: [], icons, snug: false };
  // a menu for one button takes the room of that button: a little less air is better
  if (all - (l.length - 1) * Math.max(0, m.gap - 3) <= most) return { stay: l, gone: [], icons, snug: true };
  let v = [...l];
  while (need(v, w, v.length < l.length ? m.dots : 0) > most) { const back = [...v].reverse().filter((e) => !e.main); const go = back.find((e) => !e.value) ?? back[0]; if (!go) break; v = v.filter((e) => e !== go); }
  return { stay: v, gone: l.filter((e) => !v.includes(e)), icons, snug: false };
}

export const narrowCss = css`
  .ob.more { padding: 0; width: calc(34px * var(--cc-s)); } .ob.more[hidden], .nfx.nfx { display: none !important; } .ob.more svg { width: 20px; height: 20px; fill: var(--cc-text); }
  .ob.more.hint::after { content: ''; position: absolute; top: 5px; right: calc(50% - 13px); width: 6px; height: 6px; border-radius: 50%; background: var(--cc-acc); }
  .more.on.on { border-color: var(--cc-acc); }
  .tb.more[hidden] { display: none; } .head .hside:not(:has(> :not(.more[hidden]))) { display: none; } .tb.more { padding: 0; } .tb.more svg { width: 17px; height: 17px; fill: currentColor; } .head.tight { flex-wrap: nowrap; } .head.tight .hside { flex: none; } .head.tight .pill { flex: none; } .head.tight::before { flex: none; } .head.tight .title { flex: none; max-width: 45%; white-space: nowrap; } .head.tight.fits .title { flex: 0 1 auto; min-width: 0; max-width: none; } .head.tight:not(.tscr) .title .mq { display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; vertical-align: bottom; padding-block: 0.2em; margin-block: -0.2em; } .head.tight.two { flex-wrap: wrap; row-gap: 8px; } .head.tight.two .sp { display: none; } .head.tight.fits.two .title { flex: 1 1 55%; } .head.tight.two .hside { flex: 0 0 auto; } .head.tight .tb:is(:not(.armed, .s-text), .mute) { padding: 0; } .head.tight .tb:is(:not(.armed, .s-text), .mute) > span { display: none; }
  /* a size that glides would be measured halfway */
  .bline .mb { transition-property: color, background-color, transform; }
  .cbar.segs.nf { row-gap: calc(5px * var(--cc-s)); justify-content: center; } .cbar.segs.nf > .seg.seg.seg { display: contents; }
  .cbar.segs.nf.snug { column-gap: 3px; }
  .nf.two::before { content: ''; order: 200; flex: 0 0 100%; height: 0; }
  .cbar.segs.nf .nfr { margin-left: auto; } .cbar.segs.nf .nfl { margin-right: auto; }
  .nf .nfp { flex: 0 0 100%; margin-top: 4px; } .nf .nfm.vol { flex: 1 1 160px; } .nf.airy .nfi { margin-inline: 3px; } .nf.airy .nfi.icn, .nf.airy .more { width: calc(40px * var(--cc-s)); }
  /* small to look at, large enough to hit */
  .nf .nfi, .nf .nfm:is(.ob, .gc), .nf .mb { position: relative; } .nf .nfi::before, .nf .nfm:is(.ob, .gc)::before, .nf .mb::before { content: ''; position: absolute; inset: -6px -3px; }
`;
