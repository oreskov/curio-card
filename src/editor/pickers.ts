/* The editor's own pickers for icons and entities. Home Assistant's pickers look like Home Assistant, not like the card,
   so these are drawn in the editor's style, with a search that is at least as wide: every Material Design icon by name
   and alias (and a few Danish words), every entity by name, id, area, device and type. */
import { LitElement, html, css, unsafeCSS, nothing, type PropertyValues } from 'lit';
import type { HomeAssistant, HassEntity } from '../types';
import { MDI_LIST } from './mdi-list';
import { translator } from '../i18n';
import { I } from '../render/icons';
import { fold, rank, recentList, type Hay } from './search';
import { placeFloat, holds, hideFloat, floatWatch, anchorHidden, keepInView, FLOAT_CSS } from './float';

type Icon = { n: string; a: string };
let icons: Icon[] | null = null;
const iconList = () => (icons ??= MDI_LIST.split('\n').map((l) => { const [n, a = ''] = l.split('|'); return { n, a: a.replace(/,/g, ' ') }; }));

/* Icon sets installed in Home Assistant (HACS packs such as hue or phu) register themselves on window.customIcons.
   The ones that publish a list (getIconList) join the search, one entry per pack; the rest can still be typed as prefix:name. */
type Pack = { p: string; list: { n: string; a: string }[] };
let packs: Pack[] = [];
const packsAsked = new Set<string>();
const loadPacks = (done: () => void) => {
  const reg = (window as any).customIcons as Record<string, { getIconList?: () => Promise<{ name: string; keywords?: string[] }[]> }> | undefined;
  if (!reg) return;
  for (const [p, set] of Object.entries(reg)) {
    if (packsAsked.has(p) || typeof set?.getIconList !== 'function') continue;
    packsAsked.add(p);
    Promise.resolve(set.getIconList()).then((l) => {
      if (!Array.isArray(l) || !l.length) return;
      packs = [...packs.filter((x) => x.p !== p), { p, list: l.map((i) => ({ n: fold(String(i.name)), a: fold((i.keywords ?? []).join(' ')), id: `${p}:${i.name}` }) as any) }].sort((a, b) => a.p.localeCompare(b.p));
      done();
    }).catch(() => { /* a pack without a list is typed by hand */ });
  }
};

const POPULAR = ['lightbulb', 'lightbulb-group', 'lamp', 'ceiling-light', 'led-strip-variant', 'power', 'power-plug', 'toggle-switch', 'fan', 'air-conditioner', 'radiator', 'thermostat',
  'thermometer', 'water-percent', 'robot-vacuum', 'robot-mower', 'mop', 'broom', 'home', 'sofa', 'bed', 'stove', 'shower', 'desk', 'door', 'door-open', 'window-open', 'blinds', 'roller-shade',
  'garage', 'lock', 'lock-open', 'shield-home', 'cctv', 'motion-sensor', 'smoke-detector', 'bell', 'television', 'speaker', 'music', 'play', 'pause', 'skip-next', 'volume-high', 'heart', 'star',
  'flash', 'battery', 'weather-sunny', 'weather-night', 'clock-outline', 'calendar', 'car', 'washing-machine', 'dishwasher', 'fridge', 'coffee', 'floor-plan', 'map', 'gesture-tap-button'];
const RECENT_KEY = 'curio-card-icons-recent';
const recent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); } catch { return []; } };
const remember = (v: string) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([v, ...recent().filter((x) => x !== v)].slice(0, 16))); } catch { /* private mode */ } };

/** a popover that opens under its field and closes on Escape, a click outside, or a pick */
export class Pop extends LitElement {
  static properties = { hass: { attribute: false }, value: {}, label: {}, placeholder: {}, _open: { state: true }, _q: { state: true }, _hi: { state: true }, _more: { state: true } };
  hass?: HomeAssistant;
  value = '';
  label = '';
  placeholder = '';
  protected _open = false;
  protected _q = '';
  protected _hi = 0;
  protected _more = 0;
  protected get t() { return translator(this.hass?.locale?.language ?? this.hass?.language); }
  private _outside = (e: Event) => { if (this._open && !e.composedPath().includes(this)) this._close(); };
  private _unwatch?: () => void;
  /** which side the menu opened on, kept while the results change so it does not jump */
  private _side?: 'up' | 'down';
  connectedCallback() { super.connectedCallback(); document.addEventListener('pointerdown', this._outside, true); }
  disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener('pointerdown', this._outside, true); this._unwatch?.(); this._unwatch = undefined; }
  protected _toggle() {
    if (this._open) { this._close(); return; }
    this._open = true; this._q = ''; this._hi = 0; this._more = 0; this._side = undefined;
    this.updateComplete.then(() => {
      this._place();
      this.renderRoot.querySelector<HTMLInputElement>('.q')?.focus({ preventScroll: true });
      this._unwatch?.();
      // follow the field when the dialog scrolls or the phone keyboard opens; close once the field is out of sight
      this._unwatch = floatWatch((scrolled) => { const f = this._field(); if (scrolled && f && anchorHidden(f)) this._close(); else if (!scrolled || !holds(this.renderRoot.querySelector<HTMLElement>('.pop'))) this._place(true); });
    });
  }
  private _field() { return this.renderRoot.querySelector<HTMLElement>('.f'); }
  protected get _listEl() { return this.renderRoot.querySelector<HTMLElement>('.pop .list, .pop .grid'); }
  /** in the top layer, so the dialog's edge never cuts it: below the field when it fits, else where there is most room */
  private _place(again = false) {
    const pop = this.renderRoot.querySelector<HTMLElement>('.pop'), f = this._field();
    if (!pop || !f) return;
    const grid = !!pop.querySelector('.grid');
    placeFloat(pop, f, { minW: 300, maxW: 420, alignRight: this.hasAttribute('align-right'), list: this._listEl, listMax: grid ? 300 : 320, side: again ? undefined : this._side });
    this._side = pop.classList.contains('up') ? 'up' : 'down';
    // a shorter list (the phone keyboard opened) still shows the row picked out with the arrows
    if (again) keepInView(this._listEl, pop.querySelector<HTMLElement>('.hi'));
  }
  protected _close(refocus = false) {
    if (!this._open) return;
    this._open = false;
    this._unwatch?.(); this._unwatch = undefined;
    hideFloat(this.renderRoot.querySelector<HTMLElement>('.pop'));
    if (refocus) this._field()?.focus({ preventScroll: true });
  }
  protected _pick(v: string) {
    const kb = this.renderRoot.querySelector('.pop')?.contains(this.shadowRoot?.activeElement ?? null);
    this._close(!!kb);
    if (v === this.value) return;
    this.value = v;
    this.dispatchEvent(new CustomEvent('value-changed', { detail: { value: v }, bubbles: true, composed: true }));
  }
  /** keys inside the open menu: arrows walk the results (by rows in a grid of icons), Enter picks, Escape closes only the menu,
      Tab closes it and moves on from the field */
  protected _keys(e: KeyboardEvent, n: number, pick: (i: number) => void) {
    const grid = this.renderRoot.querySelector<HTMLElement>('.pop .grid');
    const cols = grid ? Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length) : 1;
    const inText = (e.composedPath()[0] as HTMLElement)?.tagName === 'INPUT';
    const go = (i: number) => { e.preventDefault(); this._hi = Math.max(0, Math.min(n - 1, i)); this._scroll(); };
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this._close(true); }
    else if (e.key === 'Tab') { this._close(); this._field()?.focus({ preventScroll: true }); }
    else if (e.key === 'ArrowDown') go(this._hi + cols);
    else if (e.key === 'ArrowUp') go(this._hi - cols);
    else if (grid && e.key === 'ArrowRight' && !(inText && this._q)) go(this._hi + 1);
    else if (grid && e.key === 'ArrowLeft' && !(inText && this._q)) go(this._hi - 1);
    else if (e.key === 'PageDown') go(this._hi + cols * 6);
    else if (e.key === 'PageUp') go(this._hi - cols * 6);
    else if (e.key === 'Enter') { e.preventDefault(); if (n) pick(Math.min(this._hi, n - 1)); }
  }
  private _scroll() { this.updateComplete.then(() => keepInView(this._listEl, this.renderRoot.querySelector<HTMLElement>('.pop .hi'))); }
  protected willUpdate(ch: PropertyValues) { if (ch.has('_q')) this._hi = 0; }
  protected updated(ch: PropertyValues) { if (this._open && !(ch.size === 1 && ch.has('_hi'))) this._place(); }

  static styles = css`
    :host { display: block; position: relative; --t1: var(--primary-text-color, #f2f2f2); --t2: var(--secondary-text-color, #9a9aa3); --acc: var(--curio-editor-accent, #ee9b5d);
      --pc: var(--primary-color, #03a9f4); font-size: 13px; color: var(--t1); }
    * { box-sizing: border-box; }
    button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
    .f { width: 100%; min-height: 38px; display: flex; align-items: center; gap: 9px; padding: 0 10px 0 11px; border-radius: 10px; text-align: left;
      border: 1px solid rgba(var(--ew, 255, 255, 255), 0.14); background: rgba(var(--efill, 0, 0, 0, 0.18)); --mdc-icon-size: 20px; transition: border-color 0.15s; }
    .f:hover { border-color: rgba(var(--ew, 255, 255, 255), 0.24); } :host([open]) .f, .f.open { border-color: var(--pc); }
    .f .v { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
    .f .v b, .f .v small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .f .v b { font-weight: 500; } .f .v small { font-size: 11px; color: var(--t2); }
    .f .ph { color: var(--t2); }
    .f svg { width: 16px; height: 16px; flex: none; opacity: 0.6; transition: transform 0.2s; } .f.open svg.chev { transform: rotate(180deg); }
    .pop { ${unsafeCSS(FLOAT_CSS)} padding: 8px; border-radius: 14px; font-size: 13px; color: var(--t1);
      background: var(--card-background-color, #1f2023); border: 1px solid color-mix(in srgb, var(--t1) 14%, transparent);
      box-shadow: 0 22px 48px -14px rgba(0, 0, 0, 0.65); animation: in 0.16s cubic-bezier(0.2, 0.9, 0.3, 1); }
    .pop.up { animation-name: inup; }
    @keyframes in { from { opacity: 0; transform: translateY(-4px) scale(0.98); } }
    @keyframes inup { from { opacity: 0; transform: translateY(4px) scale(0.98); } }
    @media (prefers-reduced-motion: reduce) { .pop { animation: none; } }
    .sr { display: flex; align-items: center; gap: 8px; height: 38px; padding: 0 10px; border-radius: 10px; background: rgba(var(--ew, 255, 255, 255), 0.05); margin-bottom: 8px; }
    .sr svg { width: 16px; height: 16px; opacity: 0.5; flex: none; }
    .q { flex: 1; min-width: 0; height: 100%; border: 0; outline: none; background: none; color: inherit; font: inherit; }
    .list { max-height: 320px; overflow-y: auto; display: flex; flex-direction: column; gap: 1px; scrollbar-width: thin; }
    .row { display: flex; align-items: center; gap: 10px; padding: 7px 9px; border-radius: 9px; text-align: left; --mdc-icon-size: 20px; }
    .row:hover, .row.hi { background: rgba(var(--ew, 255, 255, 255), 0.07); }
    .row.on { color: var(--acc); background: color-mix(in srgb, var(--acc) 12%, transparent); }
    .row .v { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
    .row .v b, .row .v small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .row .v b { font-weight: 500; }
    .row .v small { font-size: 11px; color: var(--t2); }
    .row .tag { font-size: 10.5px; color: var(--t2); padding: 2px 7px; border-radius: 99px; background: rgba(var(--ew, 255, 255, 255), 0.06); flex: none; max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rw { display: flex; align-items: stretch; gap: 2px; flex: none; } .rw .row { flex: 1; min-width: 0; } .rw.kid { margin-left: 21px; padding-left: 7px; border-left: 1px solid rgba(var(--ew, 255, 255, 255), 0.12); }
    .more { display: flex; align-items: center; gap: 3px; padding: 0 9px; border-radius: 9px; font-size: 11.5px; color: var(--t2); } .more:hover { background: rgba(var(--ew, 255, 255, 255), 0.07); color: var(--t1); }
    .more svg { width: 14px; height: 14px; transition: transform 0.2s; } .more.on svg { transform: rotate(180deg); }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(42px, 1fr)); gap: 4px; max-height: 300px; overflow-y: auto; scrollbar-width: thin; }
    .ic { height: 42px; border-radius: 10px; display: grid; place-items: center; --mdc-icon-size: 22px; transition: background 0.12s; }
    .ic:hover, .ic.hi { background: rgba(var(--ew, 255, 255, 255), 0.09); }
    .ic.on { color: var(--acc); background: color-mix(in srgb, var(--acc) 16%, transparent); }
    .pk { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: 0 0 8px; }
    .pk button { flex: none; display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 10px; border-radius: 99px; font-size: 12px; color: var(--t2);
      border: 1px solid rgba(var(--ew, 255, 255, 255), 0.1); background: rgba(var(--ew, 255, 255, 255), 0.03); }
    .pk button:hover { color: var(--t1); border-color: rgba(var(--ew, 255, 255, 255), 0.2); }
    .pk button.on { color: var(--acc); border-color: color-mix(in srgb, var(--acc) 45%, transparent); background: color-mix(in srgb, var(--acc) 12%, transparent); }
    .pk small { font-size: 10.5px; opacity: 0.7; }
    .sec { font-size: 10.5px; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; color: var(--t2); margin: 6px 4px 6px; grid-column: 1 / -1; }
    .foot { display: flex; align-items: center; gap: 10px; margin-top: 8px; padding: 6px 4px 0; border-top: 1px solid rgba(var(--ew, 255, 255, 255), 0.07); font-size: 11.5px; color: var(--t2); min-height: 30px; }
    .foot .nm { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--t1); font-family: ui-monospace, monospace; font-size: 11.5px; }
    .lk { color: var(--acc); font-size: 12px; white-space: nowrap; }
    .none { padding: 18px 8px; text-align: center; color: var(--t2); font-size: 12.5px; }
  `;
}

/* ---------------- icons ---------------- */

export class CurioIconPick extends Pop {
  static properties = { ...Pop.properties, fallback: {}, _peek: { state: true }, _pack: { state: true }, _np: { state: true } };
  /** what the item shows without an icon of its own, shown faded in the field */
  fallback = '';
  private _peek = '';
  /** the pack the search is narrowed to, '' for all */
  private _pack = '';
  private _np = 0;
  protected _toggle() { super._toggle(); if (this._open) loadPacks(() => (this._np = packs.length)); }

  private _search(q: string): string[] {
    // "prefix:" narrows the search to that pack
    const m = /^([a-z0-9_-]+):(.*)$/i.exec(q);
    const only = m ? m[1].toLowerCase() : this._pack;
    if (m) q = m[2];
    if (!q.trim()) return only && only !== 'mdi' ? (packs.find((x) => x.p === only)?.list ?? []).map((i: any) => i.id) : [];
    const sets: { n: string; a: string; id?: string }[][] = [];
    if (!only || only === 'mdi') sets.push(iconList());
    for (const pk of packs) if (!only || only === pk.p) sets.push(pk.list);
    return rank(sets.flat(), (ic): Hay => ({ n: ic.n, x: ic.a }), q).map((ic) => ic.id ?? ic.n);
  }

  private _set(v: string) { if (v) remember(v); this._pick(v); }

  render() {
    const t = this.t;
    const v = this.value || '';
    const q = this._q.trim();
    const own = /^[a-z0-9_-]+:[a-z0-9_-]+$/i.test(q) && !q.startsWith('mdi:') ? q : '';
    const browse = !!q || (!!this._pack && this._pack !== 'mdi');
    const found = browse ? this._search(q.replace(/^mdi:/, '')) : [];
    const shown = browse ? found.slice(0, 160 + this._more) : [];
    const rec = recent().filter((x) => x !== v);
    const empty = !browse ? [...new Set([...(v ? [v.replace(/^mdi:/, '')] : []), ...rec.map((x) => x.replace(/^mdi:/, '')), ...POPULAR])] : [];
    const flat = browse ? shown : empty;
    const cell = (n: string, i: number) => { const id = n.includes(':') ? n : `mdi:${n}`; return html`<button class="ic ${id === v ? 'on' : ''} ${i === this._hi ? 'hi' : ''}" title=${id}
      @mouseenter=${() => (this._peek = id)} @click=${() => this._set(id)}><ha-icon .icon=${id}></ha-icon></button>`; };
    return html`<button class="f ${this._open ? 'open' : ''}" @click=${() => this._toggle()}>
        ${v ? html`<ha-icon .icon=${v}></ha-icon><span class="v"><b>${v.replace(/^mdi:/, '')}</b></span>` : this.fallback ? html`<ha-icon .icon=${this.fallback} style="opacity:.45"></ha-icon><span class="v ph">${this.placeholder || t('ip_default')}</span>` : html`<span class="v ph">${this.placeholder || t('ip_pick')}</span>`}
        <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>
      ${this._open ? html`<div class="pop" popover="manual" @keydown=${(e: KeyboardEvent) => this._keys(e, flat.length, (i) => this._set(flat[i].includes(':') ? flat[i] : `mdi:${flat[i]}`))}>
        <div class="sr">${I.search}<input class="q" .value=${this._q} placeholder=${t('ip_search')} @input=${(e: Event) => { this._q = (e.target as HTMLInputElement).value; this._more = 0; }} /></div>
        ${packs.length ? html`<div class="pk">${['', 'mdi', ...packs.map((x) => x.p)].map((p) => html`<button class=${this._pack === p ? 'on' : ''} @click=${() => { this._pack = p; this._more = 0; this._hi = 0; }}>${p ? (p === 'mdi' ? 'MDI' : p) : t('ip_all')}${p && p !== 'mdi' ? html`<small>${packs.find((x) => x.p === p)!.list.length}</small>` : nothing}</button>`)}</div>` : nothing}
        <div class="grid">
          ${!browse && rec.length ? html`<div class="sec">${t('ip_recent')}</div>` : nothing}
          ${!browse ? html`${empty.slice(0, (v ? 1 : 0) + rec.length).map(cell)}<div class="sec">${t('ip_popular')}</div>${empty.slice((v ? 1 : 0) + rec.length).map((n, i) => cell(n, i + (v ? 1 : 0) + rec.length))}` : shown.map(cell)}
          ${browse && !shown.length && !own ? html`<div class="none" style="grid-column:1/-1">${t('ip_none')}</div>` : nothing}
        </div>
        <div class="foot"><span class="nm">${this._peek || (browse ? `${found.length} ${t(found.length === 1 ? 'ip_hit' : 'ip_hits')}` : '')}</span>
          ${own ? html`<button class="lk" @click=${() => this._set(own)}>${t('ip_use')} ${own}</button>` : nothing}
          ${browse && found.length > shown.length ? html`<button class="lk" @click=${() => (this._more += 240)}>${t('ip_more')}</button>` : nothing}
          ${v ? html`<button class="lk" @click=${() => this._pick('')}>${t('ip_clear')}</button>` : nothing}</div>
      </div>` : nothing}`;
  }
}

/* ---------------- shared by the list pickers: domain chips and recent picks ---------------- */

/** a small icon for each kind of thing, for actions that have none of their own */
const DOMAIN_ICON: Record<string, string> = {
  light: 'mdi:lightbulb', switch: 'mdi:toggle-switch', fan: 'mdi:fan', media_player: 'mdi:speaker', script: 'mdi:script-text', scene: 'mdi:palette', automation: 'mdi:robot',
  climate: 'mdi:thermostat', cover: 'mdi:window-shutter', vacuum: 'mdi:robot-vacuum', notify: 'mdi:message-badge', homeassistant: 'mdi:home-assistant', lock: 'mdi:lock',
  button: 'mdi:gesture-tap-button', input_button: 'mdi:gesture-tap-button', tts: 'mdi:account-voice', timer: 'mdi:timer-outline', number: 'mdi:ray-vertex', input_number: 'mdi:ray-vertex',
  select: 'mdi:format-list-bulleted', input_select: 'mdi:format-list-bulleted', input_boolean: 'mdi:toggle-switch-outline', input_text: 'mdi:form-textbox', input_datetime: 'mdi:calendar-clock',
  camera: 'mdi:cctv', persistent_notification: 'mdi:bell', counter: 'mdi:counter', alarm_control_panel: 'mdi:shield-home', humidifier: 'mdi:air-humidifier', water_heater: 'mdi:water-boiler',
  siren: 'mdi:bullhorn', remote: 'mdi:remote', calendar: 'mdi:calendar', todo: 'mdi:clipboard-list', weather: 'mdi:weather-partly-cloudy', conversation: 'mdi:microphone-message',
  group: 'mdi:google-circles-communities', zone: 'mdi:map-marker-radius', sensor: 'mdi:eye', binary_sensor: 'mdi:checkbox-blank-circle-outline', person: 'mdi:account', device_tracker: 'mdi:crosshairs-gps',
  update: 'mdi:package-up', valve: 'mdi:valve', lawn_mower: 'mdi:robot-mower', image: 'mdi:image', sun: 'mdi:white-balance-sunny', recorder: 'mdi:database', logbook: 'mdi:format-list-bulleted-type',
  system_log: 'mdi:math-log', backup: 'mdi:backup-restore', shopping_list: 'mdi:cart', frontend: 'mdi:palette-swatch', spook: 'mdi:ghost', event: 'mdi:star-four-points',
};
export const domIcon = (d: string) => DOMAIN_ICON[d] ?? 'mdi:cog';

/** Home Assistant's own words for its actions and kinds, in the user's language, loaded once */
let hassWords: Promise<void> | null = null;
let wordsReady = false;
export const hassWordsReady = () => wordsReady;
let svcIcons: Record<string, any> | null = null;
export function loadHassWords(h: HomeAssistant | undefined, done: () => void) {
  const hh = h as any;
  if (!hh) return;
  hassWords ??= Promise.all([
    hh.loadBackendTranslation?.('services'), hh.loadBackendTranslation?.('title'), hh.loadBackendTranslation?.('entity_component'), hh.loadBackendTranslation?.('selector'),
    hh.callWS?.({ type: 'frontend/get_icons', category: 'services' }).then((r: any) => (svcIcons = r?.resources ?? null)).catch(() => undefined),
  ]).then(() => { wordsReady = true; }).catch(() => { wordsReady = true; });
  hassWords.then(done);
}
const loc = (h: HomeAssistant | undefined, key: string) => { const f = (h as any)?.localize; const v = typeof f === 'function' ? f(key) : ''; return v && v !== key ? String(v) : ''; };
/** an action's name and description as Home Assistant shows them */
export function svcText(h: HomeAssistant | undefined, d: string, s: string) {
  const def = (h as any)?.services?.[d]?.[s] ?? {};
  const so = d === 'script' ? h?.states[`script.${s}`] : undefined;
  return {
    name: loc(h, `component.${d}.services.${s}.name`) || String(def.name || so?.attributes.friendly_name || s.replace(/_/g, ' ')),
    desc: loc(h, `component.${d}.services.${s}.description`) || String(def.description || ''),
  };
}
/** a field of an action as Home Assistant names it */
export function fieldText(h: HomeAssistant | undefined, d: string, s: string, k: string, f: any) {
  return { name: loc(h, `component.${d}.services.${s}.fields.${k}.name`) || f?.name || k, desc: loc(h, `component.${d}.services.${s}.fields.${k}.description`) || f?.description || '' };
}
/** a choice in a field's menu as Home Assistant names it */
export const optText = (h: HomeAssistant | undefined, d: string, key: string, o: string) => (key ? loc(h, `component.${d}.selector.${key}.options.${o}`) : '');
export const domainName = (h: HomeAssistant | undefined, t: (k: string, d?: string) => string, d: string) => t('domain_' + d, '') || loc(h, `component.${d}.title`) || d.replace(/_/g, ' ');
const svcIcon = (d: string, s: string) => { const r = svcIcons?.[d]?.[s] ?? svcIcons?.[d]?.services?.[s]; const ic = typeof r === 'string' ? r : r?.service; return typeof ic === 'string' ? ic : domIcon(d); };

/** the chips over a list: All, then the kinds the list holds most of */
function chips(doms: string[], cur: string, set: (d: string) => void, name: (d: string) => string, allLabel: string, first: string[] = []) {
  const n = new Map<string, number>();
  for (const d of doms) n.set(d, (n.get(d) ?? 0) + 1);
  if (n.size < 2) return nothing;
  const top = [...n.keys()].sort((a, b) => (first.includes(b) ? 1 : 0) - (first.includes(a) ? 1 : 0) || n.get(b)! - n.get(a)!).slice(0, 7);
  if (cur && !top.includes(cur)) top.push(cur);
  return html`<div class="pk">${['', ...top].map((d) => html`<button class=${cur === d ? 'on' : ''} @click=${() => set(d)}>${d ? name(d) : allLabel}${d ? html`<small>${n.get(d) ?? 0}</small>` : nothing}</button>`)}</div>`;
}

/* ---------------- entities ---------------- */

const recentEnt = recentList('curio-card-entities-recent');

export class CurioEntityPick extends Pop {
  static properties = { ...Pop.properties, domains: { attribute: false }, exclude: { attribute: false }, clearable: { type: Boolean }, _dom: { state: true } };
  /** only these domains, when set */
  domains?: string[];
  /** ids to leave out, such as the ones already in the card */
  exclude?: string[];
  clearable = false;
  private _dom = '';
  protected _toggle() { super._toggle(); if (this._open) { this._dom = ''; loadHassWords(this.hass, () => this.requestUpdate()); } }

  private _hay(so: HassEntity) {
    const h = this.hass!;
    const reg = h.entities?.[so.entity_id] as { area_id?: string; device_id?: string } | undefined;
    const dev = reg?.device_id ? h.devices?.[reg.device_id] : undefined;
    const area = reg?.area_id ?? (dev as any)?.area_id;
    const an = area ? h.areas?.[area]?.name ?? '' : '';
    const name = String(so.attributes.friendly_name ?? so.entity_id);
    const dn = dev ? String(dev.name_by_user || dev.name || '') : '';
    return { name, area: an, dev: dn };
  }

  private _search(q: string) {
    const h = this.hass;
    if (!h) return [];
    const all: { id: string; name: string; area: string; dom: string; hay: Hay }[] = [];
    for (const so of Object.values(h.states)) {
      const id = so.entity_id;
      const dom = id.split('.')[0];
      if (this.domains?.length && !this.domains.includes(dom)) continue;
      if (this.exclude?.includes(id)) continue;
      const m = this._hay(so);
      all.push({ id, name: m.name, area: m.area, dom, hay: { n: fold(m.name), id: fold(id), x: fold(`${m.area} ${m.dev} ${domainName(h, this.t, dom)} ${dom}`) } });
    }
    if (!q) {
      // nothing typed: what you picked lately first, then by name
      const rec = recentEnt.get();
      return all.sort((a, b) => ((rec.indexOf(a.id) + 1 || 99) - (rec.indexOf(b.id) + 1 || 99)) || a.name.localeCompare(b.name));
    }
    return rank(all, (x) => x.hay, q, (a, b) => a.name.localeCompare(b.name));
  }

  protected _pick(v: string) { if (v) recentEnt.add(v); super._pick(v); }

  render() {
    const t = this.t;
    const h = this.hass;
    const so = this.value ? h?.states[this.value] : undefined;
    const found = this._open ? this._search(this._q.trim()) : [];
    const all = this._dom ? found.filter((x) => x.dom === this._dom) : found;
    const shown = all.slice(0, 80 + this._more);
    const typed = this._q.trim();
    const own = typed && /^[a-z_]+\.[a-z0-9_]+$/.test(typed) && !h?.states[typed] ? typed : '';
    const rec = !typed && !this._dom ? recentEnt.get().filter((id) => shown.slice(0, 12).some((x) => x.id === id)).length : 0;
    return html`<button class="f ${this._open ? 'open' : ''}" @click=${() => this._toggle()}>
        ${so ? html`<ha-state-icon .hass=${h} .stateObj=${so}></ha-state-icon><span class="v"><b>${so.attributes.friendly_name ?? so.entity_id}</b><small>${so.entity_id}</small></span>`
          : this.value ? html`<span class="v"><b>${this.value}</b><small>${t('ep_missing')}</small></span>` : html`<span class="v ph">${this.placeholder || this.label || t('ep_pick')}</span>`}
        <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>
      ${this._open ? html`<div class="pop" popover="manual" @keydown=${(e: KeyboardEvent) => this._keys(e, shown.length, (i) => this._pick(shown[i].id))}>
        <div class="sr">${I.search}<input class="q" .value=${this._q} placeholder=${t('ep_search')} @input=${(e: Event) => { this._q = (e.target as HTMLInputElement).value; this._more = 0; }} /></div>
        ${this.domains?.length === 1 ? nothing : chips(found.map((x) => x.dom), this._dom, (d) => { this._dom = d; this._more = 0; this._hi = 0; }, (d) => domainName(h, t, d), t('ip_all'))}
        <div class="list">
          ${rec ? html`<div class="sec">${t('ip_recent')}</div>` : nothing}
          ${shown.map((x, i) => html`${rec && i === rec ? html`<div class="sec">${t('ep_all')}</div>` : nothing}<button class="row ${x.id === this.value ? 'on' : ''} ${i === this._hi ? 'hi' : ''}" @mouseenter=${() => (this._hi = i)} @click=${() => this._pick(x.id)}>
            <ha-state-icon .hass=${h} .stateObj=${h!.states[x.id]}></ha-state-icon><span class="v"><b>${x.name}</b><small>${x.id}</small></span>${x.area ? html`<span class="tag">${x.area}</span>` : nothing}</button>`)}
          ${!shown.length && !own ? html`<div class="none">${t('ep_none')}</div>` : nothing}
        </div>
        <div class="foot"><span class="nm" style="font-family:inherit">${all.length} ${t(all.length === 1 ? 'ep_hit' : 'ep_hits')}</span>
          ${own ? html`<button class="lk" @click=${() => this._pick(own)}>${t('ip_use')} ${own}</button>` : nothing}
          ${all.length > shown.length ? html`<button class="lk" @click=${() => (this._more += 200)}>${t('ip_more')}</button>` : nothing}
          ${this.clearable && this.value ? html`<button class="lk" @click=${() => this._pick('')}>${t('ip_clear')}</button>` : nothing}</div>
      </div>` : nothing}`;
  }
}

/* ---------------- actions (services) ---------------- */

const recentSvc = recentList('curio-card-actions-recent');
/** with nothing typed, the actions most cards use come first */
const COMMON = ['script', 'light', 'switch', 'media_player', 'scene', 'homeassistant', 'cover', 'climate', 'fan', 'vacuum', 'notify', 'input_boolean', 'automation', 'lock', 'button'];

export class CurioServicePick extends Pop {
  static properties = { ...Pop.properties, _dom: { state: true } };
  private _dom = '';
  protected _toggle() { super._toggle(); if (this._open) { this._dom = ''; loadHassWords(this.hass, () => this.requestUpdate()); } }
  connectedCallback() { super.connectedCallback(); loadHassWords(this.hass, () => this.requestUpdate()); }
  protected _pick(v: string) { if (v) recentSvc.add(v); super._pick(v); }

  private _all() {
    const out: { id: string; d: string; s: string; name: string; desc: string; dom: string; hay: Hay }[] = [];
    const sv = (this.hass as any)?.services ?? {};
    for (const d of Object.keys(sv)) for (const k of Object.keys(sv[d])) {
      const { name, desc } = svcText(this.hass, d, k);
      const dom = domainName(this.hass, this.t, d);
      const def = sv[d][k] ?? {};
      out.push({ id: `${d}.${k}`, d, s: k, name, desc, dom, hay: { n: fold(name), id: fold(`${d}.${k}`), x: fold(`${dom} ${d} ${desc} ${def.name ?? ''}`) } });
    }
    return out;
  }
  render() {
    const t = this.t;
    const q = this._q.trim();
    const every = this._open || this.value ? this._all() : [];
    const rec = recentSvc.get();
    const ci = (d: string) => { const i = COMMON.indexOf(d); return i < 0 ? 99 : i; };
    const found = !this._open ? [] : q ? rank(every, (x) => x.hay, q, (a, b) => ci(a.d) - ci(b.d) || a.id.localeCompare(b.id))
      : every.sort((a, b) => ((rec.indexOf(a.id) + 1 || 99) - (rec.indexOf(b.id) + 1 || 99)) || ci(a.d) - ci(b.d) || a.name.localeCompare(b.name));
    const list = this._dom ? found.filter((x) => x.d === this._dom) : found;
    const shown = list.slice(0, 80 + this._more);
    const nRec = !q && !this._dom ? shown.filter((x) => rec.includes(x.id)).length : 0;
    const cur = this.value ? every.find((x) => x.id === this.value) : undefined;
    const ic = (x: { d: string; s: string; id: string }) => { const so = x.d === 'script' ? this.hass?.states[x.id] : undefined; return so?.attributes.icon ? String(so.attributes.icon) : svcIcon(x.d, x.s); };
    return html`<button class="f ${this._open ? 'open' : ''}" @click=${() => this._toggle()}>
        ${this.value ? html`<ha-icon .icon=${cur ? ic(cur) : 'mdi:cog'}></ha-icon><span class="v"><b>${cur?.name ?? this.value}</b><small>${this.value}</small></span>` : html`<span class="v ph">${this.placeholder || t('sp_pick')}</span>`}
        <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>
      ${this._open ? html`<div class="pop" popover="manual" @keydown=${(e: KeyboardEvent) => this._keys(e, shown.length, (i) => this._pick(shown[i].id))}>
        <div class="sr">${I.search}<input class="q" .value=${this._q} placeholder=${t('sp_search')} @input=${(e: Event) => { this._q = (e.target as HTMLInputElement).value; this._more = 0; }} /></div>
        ${chips(found.map((x) => x.d), this._dom, (d) => { this._dom = d; this._more = 0; this._hi = 0; }, (d) => domainName(this.hass, t, d), t('ip_all'), ['script'])}
        <div class="list">
          ${nRec ? html`<div class="sec">${t('ip_recent')}</div>` : nothing}
          ${shown.map((x, i) => html`${nRec && i === nRec ? html`<div class="sec">${t('sp_all')}</div>` : nothing}<button class="row ${x.id === this.value ? 'on' : ''} ${i === this._hi ? 'hi' : ''}" title=${x.desc} @mouseenter=${() => (this._hi = i)} @click=${() => this._pick(x.id)}>
            <ha-icon .icon=${ic(x)}></ha-icon><span class="v"><b>${x.name}</b><small>${x.id}</small></span><span class="tag">${x.dom}</span></button>`)}
          ${!shown.length ? html`<div class="none">${t('sp_none')}</div>` : nothing}</div>
        <div class="foot"><span class="nm" style="font-family:inherit">${list.length} ${t(list.length === 1 ? 'sp_hit' : 'sp_hits')}</span>
          ${list.length > shown.length ? html`<button class="lk" @click=${() => (this._more += 200)}>${t('ip_more')}</button>` : nothing}</div>
      </div>` : nothing}`;
  }
}

if (!customElements.get('curio-icon-pick')) customElements.define('curio-icon-pick', CurioIconPick);
if (!customElements.get('curio-entity-pick')) customElements.define('curio-entity-pick', CurioEntityPick);
if (!customElements.get('curio-service-pick')) customElements.define('curio-service-pick', CurioServicePick);
