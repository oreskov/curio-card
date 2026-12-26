/* Pickers for pages and for the things of the house (rooms, devices, floors, labels), in the same style as those for icons and entities. */
import { html, nothing } from 'lit';
import type { HassEntity, HomeAssistant } from '../types';
import { I } from '../render/icons';
import { fold, rank, type Hay } from './search';
import { Pop, domainName } from './pickers';
import { labelsOf, loadLabels } from './labels';
import { loadViews, pageName, pagesOf, popupsOf, viewsOf, type Page, type Spot, type View } from './pages';

const CHEV = html`<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>`;

/* ---------------- pages ---------------- */

type Row = { p: Page; v?: View; s?: Spot; path: string };
/** a page with many pop-ups must not push the dashboards out of sight */
const POPS = 6;
const POP_ICON = 'mdi:card-text-outline';
export class CurioPagePick extends Pop {
  static properties = { ...Pop.properties, _all: { state: true }, _wide: { state: true } };
  /** Home Assistant's inner pages are shown too */
  private _all = false;
  /** the dashboards that are folded out */
  private _wide = new Set<string>();
  connectedCallback() { super.connectedCallback(); loadViews(this.hass, () => this.requestUpdate()); }
  protected _toggle() {
    super._toggle(); if (!this._open) return;
    this._all = false; loadViews(this.hass, () => this.requestUpdate(), true);
    // the page that is chosen, and the dashboard the card itself is on, are open from the start
    const here = window.location.pathname.split('/')[1]; const cur = pageName(this.hass, this.value).page?.url;
    this._wide = new Set([cur ?? here]);
  }
  private _fold(url: string) { const n = new Set(this._wide); if (!n.delete(url)) n.add(url); this._wide = n; }
  private _rows(q: string): Row[] {
    const every = pagesOf(this.hass); const pages = every.filter((p) => this._all || !p.inner);
    const kids = (p: Page): Row[] => { const l = viewsOf(p.url); return l.length > 1 ? l.map((v) => ({ p, v, path: v.path })) : []; };
    const pops = popupsOf(this.hass).map((s): Row => ({ p: s.page, s, path: s.path }));
    // a # is for pop-ups alone: all of them, or those with these letters in their name, the closest page first
    if (q.startsWith('#')) { const w = fold(q.slice(1).trim()); const at = (r: Row) => (fold(r.s!.pop.hash) === `#${w}` ? 0 : [r.s!.pop.hash.slice(1), r.s!.pop.name].some((x) => fold(x).startsWith(w)) ? 1 : 2); return pops.filter((r) => fold(`${r.s!.pop.hash} ${r.s!.pop.name}`).includes(w)).sort((a, b) => at(a) - at(b)); }
    // what is searched for can also be an inner page
    if (q) return rank([...(this._all || q.startsWith('/') ? every : pages).flatMap((p): Row[] => [{ p, path: p.path }, ...kids(p)]), ...(q.startsWith('/') && !q.includes('#') ? [] : pops)], (r): Hay => ({ n: fold(r.s?.pop.name ?? r.v?.name ?? r.p.name), id: fold(r.path), x: fold(r.s ? `${r.p.name} ${r.s.view.name} popup pop-up` : r.p.name) }), q);
    const by = (p: Page) => (p.inner ? 2 : p.dash ? 0 : 1);
    return [...pops.filter((r) => !r.s!.far).slice(0, POPS), ...pages.sort((a, b) => by(a) - by(b)).flatMap((p) => [{ p, path: p.path }, ...(this._wide.has(p.url) ? kids(p) : [])])];
  }
  render() {
    const t = this.t; const v = this.value || ''; const q = this._q.trim(); const now = pageName(this.hass, v);
    const rows = this._open ? this._rows(q) : []; const own = q && !rows.some((r) => r.path === q) ? q : '';
    // a path that is typed comes first, so Enter takes it. A # alone is not one yet, and a pop-up with just that name goes before it
    const lead = own && (/^\/|^https?:/.test(own) || (/^#\S+$/.test(own) && rows[0]?.s?.pop.hash !== own)) ? 1 : 0; const n = rows.length + lead;
    const take = (i: number) => (lead && !i ? this._pick(own) : this._pick(rows[i - lead].path));
    const keys = (e: KeyboardEvent) => {
      const r = rows[this._hi - lead];
      if (!q && r && !r.v && !r.s && viewsOf(r.p.url).length > 1 && (e.key === 'ArrowRight' ? !this._wide.has(r.p.url) : e.key === 'ArrowLeft' && this._wide.has(r.p.url))) { e.preventDefault(); this._fold(r.p.url); return; }
      if (e.key === 'Enter' && !n && own && own !== '#') { e.preventDefault(); this._pick(own); return; }
      this._keys(e, n, take);
    };
    const kind = (r: Row) => (r.s ? 3 : r.p.inner ? 2 : r.p.dash ? 0 : 1); let was = -1;
    const inner = pagesOf(this.hass).filter((p) => p.inner).length; const pops = this._open ? popupsOf(this.hass).length : 0;
    const where = (s: Spot) => (s.far ? `${s.page.name}${viewsOf(s.page.url).length > 1 ? ` › ${s.view.name}` : ''}` : t('pp_here'));
    return html`<button class="f ${this._open ? 'open' : ''}" @click=${() => this._toggle()}>
        ${v ? html`<ha-icon .icon=${(now.pop ? now.pop.icon ?? POP_ICON : now.view?.icon) ?? now.page?.icon ?? 'mdi:arrow-right-circle-outline'}></ha-icon><span class="v"><b>${now.name || v}</b>${now.name ? html`<small>${v}</small>` : nothing}</span>` : html`<span class="v ph">${this.placeholder || t('pp_pick')}</span>`}${CHEV}</button>
      ${this._open ? html`<div class="pop" popover="manual" @keydown=${keys}>
        <div class="sr">${I.search}<input class="q" .value=${this._q} placeholder=${t('pp_search')} @input=${(e: Event) => (this._q = (e.target as HTMLInputElement).value)} /></div>
        <div class="list">
          ${lead ? html`<button class="row ${this._hi === 0 ? 'hi' : ''}" @mouseenter=${() => (this._hi = 0)} @click=${() => this._pick(own)}><ha-icon icon="mdi:keyboard-outline"></ha-icon><span class="v"><b>${own}</b><small>${t('pp_own')}</small></span></button>` : nothing}
          ${rows.map((r, k) => {
            const i = k + lead; const l = !r.v && !r.s ? viewsOf(r.p.url) : []; const many = !q && l.length > 1; const head = !q && kind(r) !== was ? (was = kind(r), t(['pp_dash', 'pp_other', 'pp_inner', 'pp_pops_here'][was])) : '';
            return html`${head ? html`<div class="sec">${head}</div>` : nothing}<div class="rw ${r.v && !q ? 'kid' : ''}"><button class="row ${r.path === v ? 'on' : ''} ${i === this._hi ? 'hi' : ''}" title=${r.path} @mouseenter=${() => (this._hi = i)} @click=${() => this._pick(r.path)}>
              <ha-icon .icon=${r.s ? r.s.pop.icon ?? POP_ICON : r.v ? r.v.icon ?? 'mdi:file-outline' : r.p.icon}></ha-icon><span class="v"><b>${r.s?.pop.name ?? r.v?.name ?? r.p.name}</b><small>${r.s ? (q ? `${where(r.s)} · ${r.s.pop.hash}` : r.s.pop.hash) : `${r.v && q ? `${r.p.name} · ` : ''}${r.path}`}</small></span>${r.s && q && !q.startsWith('#') ? html`<span class="tag">${t('pp_pop')}</span>` : nothing}${r.v?.sub ? html`<span class="tag">${t('pp_sub')}</span>` : nothing}</button>
              ${many ? html`<button class="more ${this._wide.has(r.p.url) ? 'on' : ''}" tabindex="-1" aria-expanded=${this._wide.has(r.p.url)} title=${t('pp_views').replace('{n}', String(l.length))} aria-label=${t('pp_views').replace('{n}', String(l.length))} @click=${() => this._fold(r.p.url)}>${l.length}${CHEV}</button>` : nothing}</div>`;
          })}
          ${!n ? html`<div class="none">${t(q.startsWith('#') ? 'pp_nopop' : 'pp_none')}</div>` : nothing}</div>
        ${(own && !lead && own !== '#') || ((inner || pops) && !q) || v ? html`<div class="foot" style="flex-wrap:wrap"><span class="nm" style="font-family:inherit"></span>
          ${own && !lead && own !== '#' ? html`<button class="lk" @click=${() => this._pick(own)}>${t('ip_use')} ${own}</button>` : nothing}
          ${pops && !q ? html`<button class="lk" @click=${() => { this._q = '#'; this.renderRoot.querySelector<HTMLInputElement>('.q')?.focus(); }}>${t('pp_pops').replace('{n}', String(pops))}</button>` : nothing}
          ${inner && !q ? html`<button class="lk" @click=${() => (this._all = !this._all)}>${t(this._all ? 'pp_less' : 'pp_all')}</button>` : nothing}
          ${v && !q ? html`<button class="lk" @click=${() => { this._q = v; this.renderRoot.querySelector<HTMLInputElement>('.q')?.focus(); }}>${t('pp_edit')}</button>` : nothing}
          ${v ? html`<button class="lk" @click=${() => this._pick('')}>${t('ip_clear')}</button>` : nothing}</div>` : nothing}
      </div>` : nothing}`;
  }
}

/* ---------------- rooms, devices, floors and labels ---------------- */

export type Thing = 'entity' | 'device' | 'area' | 'floor' | 'label';
export const THING_ICON: Record<Thing, string> = { entity: 'mdi:shape-outline', device: 'mdi:devices', area: 'mdi:sofa', floor: 'mdi:home-floor-1', label: 'mdi:label-outline' };
export interface Item { id: string; kind: Thing; name: string; icon?: string; so?: HassEntity; sub?: string; tag?: string }
/** the name and picture of one thing */
export function thing(h: HomeAssistant | undefined, kind: Thing, id: string): Item {
  const H = h as any; const area = (a?: string | null) => (a ? H?.areas?.[a]?.name ?? '' : '');
  if (kind === 'entity') { const so = h?.states[id]; const r = H?.entities?.[id]; return { id, kind, so, name: String(so?.attributes.friendly_name ?? id), sub: id, tag: area(r?.area_id ?? H?.devices?.[r?.device_id]?.area_id), icon: THING_ICON.entity }; }
  if (kind === 'device') { const d = H?.devices?.[id]; return { id, kind, name: String(d?.name_by_user || d?.name || id), sub: [d?.manufacturer, d?.model].filter(Boolean).join(' '), tag: area(d?.area_id), icon: THING_ICON.device }; }
  if (kind === 'area') { const a = H?.areas?.[id]; return { id, kind, name: a?.name ?? id, tag: a?.floor_id ? H?.floors?.[a.floor_id]?.name : '', icon: a?.icon || THING_ICON.area }; }
  if (kind === 'floor') { const f = H?.floors?.[id]; return { id, kind, name: f?.name ?? id, icon: f?.icon || THING_ICON.floor }; }
  const l = labelsOf(h)[id]; return { id, kind, name: l?.name ?? id, sub: l?.description ?? '', icon: l?.icon || THING_ICON.label };
}
export class CurioThingPick extends Pop {
  static properties = { ...Pop.properties, kinds: { attribute: false }, exclude: { attribute: false }, domains: { attribute: false }, clearable: { type: Boolean }, adding: { type: Boolean }, _kind: { state: true } };
  kinds: Thing[] = ['area'];
  /** kind:id of what is chosen already */
  exclude?: string[];
  /** entities of these kinds come first */
  domains?: string[];
  clearable = false;
  /** a field that adds one more is empty again after each pick */
  adding = false;
  private _kind: Thing | '' = '';
  protected _toggle() { super._toggle(); if (this._open) { this._kind = ''; loadLabels(this.hass, () => this.requestUpdate()); } }
  private _items(): Item[] {
    const h = this.hass as any; const src: Record<Thing, object> = { entity: h?.states ?? {}, device: h?.devices ?? {}, area: h?.areas ?? {}, floor: h?.floors ?? {}, label: labelsOf(h) };
    const fit = (x: Item) => (x.kind === 'entity' && this.domains?.length && !this.domains.includes(x.id.split('.')[0]) ? 1 : 0);
    return this.kinds.flatMap((k) => Object.keys(src[k]).map((id) => thing(h, k, id))).filter((x) => !this.exclude?.includes(`${x.kind}:${x.id}`))
      .sort((a, b) => this.kinds.indexOf(a.kind) - this.kinds.indexOf(b.kind) || fit(a) - fit(b) || a.name.localeCompare(b.name));
  }
  private _take(x: Item) { this._send(x.kind, x.id); }
  private _send(kind: Thing, id: string) {
    this._close(true); const set = this.kinds.length > 1 ? '' : id; if (!this.adding) { if (set && set === this.value) return; this.value = set; }
    this.dispatchEvent(new CustomEvent('value-changed', { detail: { value: id, kind }, bubbles: true, composed: true }));
  }
  render() {
    const t = this.t; const h = this.hass; const q = this._q.trim(); const one = this.kinds.length === 1 ? this.kinds[0] : undefined; const cur = one && this.value ? thing(h, one, this.value) : undefined;
    const every = this._open ? this._items() : []; const found = q ? rank(every, (x): Hay => ({ n: fold(x.name), id: fold(x.id), x: fold(`${x.tag ?? ''} ${x.sub ?? ''} ${x.kind === 'entity' ? domainName(h, t, x.id.split('.')[0]) : ''}`) }), q) : every;
    const list = this._kind ? found.filter((x) => x.kind === this._kind) : found; const shown = list.slice(0, 80 + this._more);
    // an id nobody knows (yet) can still be written
    const own = q && one && !every.some((x) => x.id === q) ? q : ''; const pic = (x: Item) => (x.so ? html`<ha-state-icon .hass=${h} .stateObj=${x.so}></ha-state-icon>` : html`<ha-icon .icon=${x.icon}></ha-icon>`); let was = '';
    return html`<button class="f ${this._open ? 'open' : ''}" @click=${() => this._toggle()}>
        ${cur ? html`${pic(cur)}<span class="v"><b>${cur.name}</b>${cur.name === cur.id ? nothing : html`<small>${cur.id}</small>`}</span>` : html`<span class="v ph">${this.placeholder || t(one ? 'th_pick_' + one : 'act_target_ph')}</span>`}${CHEV}</button>
      ${this._open ? html`<div class="pop" popover="manual" @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter' && !shown.length && own) { e.preventDefault(); this._send(one!, own); return; } this._keys(e, shown.length, (i) => this._take(shown[i])); }}>
        <div class="sr">${I.search}<input class="q" .value=${this._q} placeholder=${t('th_search')} @input=${(e: Event) => { this._q = (e.target as HTMLInputElement).value; this._more = 0; }} /></div>
        ${one ? nothing : html`<div class="pk">${(['', ...this.kinds] as const).map((k) => { const n = k ? found.filter((x) => x.kind === k).length : 0; return k && !n && this._kind !== k ? nothing : html`<button class=${this._kind === k ? 'on' : ''} @click=${() => { this._kind = k; this._more = 0; this._hi = 0; }}>${k ? t('th_' + k) : t('ip_all')}${k ? html`<small>${n}</small>` : nothing}</button>`; })}</div>`}
        <div class="list">
          ${shown.map((x, i) => { const head = !one && !this._kind && !q && x.kind !== was ? (was = x.kind, t('th_' + was)) : ''; return html`${head ? html`<div class="sec">${head}</div>` : nothing}<button class="row ${one && x.id === this.value ? 'on' : ''} ${i === this._hi ? 'hi' : ''}" title=${x.id} @mouseenter=${() => (this._hi = i)} @click=${() => this._take(x)}>
            ${pic(x)}<span class="v"><b>${x.name}</b>${x.sub ? html`<small>${x.sub}</small>` : nothing}</span>${x.tag ? html`<span class="tag">${x.tag}</span>` : nothing}</button>`; })}
          ${!shown.length ? html`<div class="none">${t('th_none')}</div>` : nothing}</div>
        ${own || list.length > shown.length || (this.clearable && this.value) ? html`<div class="foot"><span class="nm" style="font-family:inherit"></span>
          ${own ? html`<button class="lk" @click=${() => this._send(one!, own)}>${t('ip_use')} ${own}</button>` : nothing}
          ${list.length > shown.length ? html`<button class="lk" @click=${() => (this._more += 200)}>${t('ip_more')}</button>` : nothing}
          ${this.clearable && this.value ? html`<button class="lk" @click=${() => this._send(one!, '')}>${t('ip_clear')}</button>` : nothing}</div>` : nothing}
      </div>` : nothing}`;
  }
}
if (!customElements.get('curio-page-pick')) customElements.define('curio-page-pick', CurioPagePick);
if (!customElements.get('curio-thing-pick')) customElements.define('curio-thing-pick', CurioThingPick);
