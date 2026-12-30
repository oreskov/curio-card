/* mode: welcome. A clock, a greeting, a sentence about the house, what needs you now, and a sky that follows the day.
   It is built of blocks, and every block knows who may see it, so one card looks different for each person in the house.
   welcome-data.ts works out what to say, welcome-scene.ts draws the sky, and this file puts it together. */
import { ledBy, ledCss } from './leads';
import { keyed } from 'lit/directives/keyed.js';
import { lineOf, MOMENT_COLOR, momentsOf, type Moment } from './moments';
import { minuteOf } from './engine/house';
import { LitElement, html, nothing, svg } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { ActionConfig, HomeAssistant, ThemeId } from './types';
import { resolveAction, tipOf } from './engine/action';
import { fitAction } from './engine/fit';
import { foretell } from './engine/target';
import { actOf, inertBtn, laneOf, LANES, pressedOf, showOf } from './buttons';
import { buttonLanes } from './welcome-data';
import { interact, type Gesture } from './interact';
import { translator, type Translator } from './i18n';
import { clock, takeWake, toNum } from './engine/filter';
import { cssColor } from './engine/color';
import { isLight, LIGHT_THEMES } from './scheme';
import { THEMES } from './themes/index';
import { loadScaleFont } from './fonts/scale-font';
import { pictureFailed, pictureOf } from './pictures';
import { ranOn } from './runs';
import { chev, chevCss, MenuKeeper } from './menu';
import { glide } from './render/glide';
import { measuring, rect, rects } from './size';
import { keepPixels } from './pixels';
import { lessMotion } from './separator';
import { ALERT_LOOKS, ALERT_PLACES, type AlertPlace, AS, clockSpot, forViewer, buildModel, momentBits, type Bit, type Block, type Btn, type Note, type TopicPlace, hush, blocksOf, sees, timeText, viewerOf, weatherId, type Forecast, type Hit, type Model, type Part, type WelcomeConfig } from './welcome-data';
import { defs, nightness, mistOf, orbit, scene, SKIES, SKINS, skyAt, STARRY, STARS, topAt, veil } from './welcome-scene';
import { Fall, type Fallen } from './welcome-fall';
import { welcomeCss } from './welcome-style';
import { moveFocus } from './focus';

const TEXT = new Set(['greeting', 'sentence', 'alert', 'weather', 'people', 'buttons']);
const CLS: Record<string, string> = { clock: 'clk', greeting: 'hi', sentence: 'sen', alert: 'al', weather: 'wx', people: 'ppl', buttons: 'bts', sun: 'sun' };
/** the skies that stay, by the palette they use */
const FIXED: Record<string, 'dawn' | 'day' | 'dusk' | 'night' | undefined> = { dawn: 'dawn', noon: 'day', dusk: 'dusk', night: 'night' };
/** how much bigger: the clock, and the other texts */
const SIZE: Record<string, [number, number]> = { s: [0.78, 0.88], l: [1.25, 1.2], xl: [1.5, 1.45] };
/** a sentence with a place of its own */
const NSIZE: Record<string, number> = { s: 0.86, l: 1.25, xl: 1.55 };
/** so many alerts at once, when all of them are shown */
const MANY = 6;
const eye = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver((es) => es.forEach((e) => (e.target as CurioWelcome).seen(e.isIntersecting)));

/** lanes without room for all on one line become an even grid, as many beside each other as the widest allows */
function evenGrid(b: HTMLElement) {
  b.classList.remove('even'); b.style.removeProperty('--n'); const l = [...b.querySelectorAll<HTMLElement>('.bt')]; l.forEach((e) => e.style.removeProperty('grid-column'));
  const cs = getComputedStyle(b); const W = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); const gap = 8; const n = l.length; if (!n || W <= 0) return;
  b.classList.add('meas'); const w = l.map((e) => rect(e).width); b.classList.remove('meas');
  const lanes = [...b.querySelectorAll('.bg')].filter((g) => g.children.length).length;
  if (w.reduce((x, y) => x + y, 0) + gap * (n - 1) + 8 * (lanes - 1) <= W) return;
  // a little of the air inside a button can go before a column does
  const most = Math.max(1, Math.min(n, Math.floor((W + gap) / (Math.max(...w) - 12 + gap)))); let c = most;
  // full rows look best, as long as that takes no more than one row extra
  for (let k = most; k > 1; k--) if (n % k === 0 && n / k <= Math.ceil(n / most) + 1) { c = k; break; }
  b.style.setProperty('--n', String(c)); b.classList.add('even'); const left = n % c; if (left === 1 && c > 1) l[n - 1].style.gridColumn = '1 / -1';
}

export class CurioWelcome extends LitElement {
  static properties = { hass: { attribute: false }, config: { attribute: false }, preview: { type: Boolean } };
  static styles = [welcomeCss, chevCss, ledCss];
  hass?: HomeAssistant;
  config?: WelcomeConfig;
  /** in the editor: shows the card as the person chosen under See as, and nothing is put aside */
  preview = false;
  private _m?: Model;
  private _sig = '';
  private _hit = 0;
  private _born = Math.round(clock.now() / 1000) % 600;

  private get _lang() { return this.hass?.locale?.language ?? this.hass?.language ?? 'en'; }
  private get _who() { return (this.preview && AS.who) || viewerOf(this.hass); }
  private _as = () => { if (this.preview) this.requestUpdate(); };

  private _pxOff?: () => void;
  connectedCallback() {
    super.connectedCallback();
    this._pxOff = keepPixels(this);
    eye?.observe(this);
    AS.on.add(this._as); ranOn.add(this._ran);
    this._ro = new ResizeObserver(() => this._place());
    this._ro.observe(this);
    // the text gets its real width when the font has arrived
    document.fonts?.addEventListener?.('loadingdone', this._fonts);
    this.requestUpdate(); this._second();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    eye?.unobserve(this);
    AS.on.delete(this._as); ranOn.delete(this._ran);
    this._ro?.disconnect(); this._seen = undefined;
    document.fonts?.removeEventListener?.('loadingdone', this._fonts);
    clearTimeout(this._timer); clearTimeout(this._secT); clearTimeout(this._armT); this._armed = ''; this._menu.drop(); clearTimeout(this._rest); cancelAnimationFrame(this._raf); this._T = undefined; clearTimeout(this._evT); this._ev = undefined; this._due = undefined;
    this._forecastOff(); this._pxOff?.(); this._rain.stop();
  }
  /** nothing moves in a card that is scrolled away */
  seen(on: boolean) { this.toggleAttribute('away', !on); this._rain.awake(on); }

  /* ---------------- when to draw ---------------- */
  private _timer?: ReturnType<typeof setTimeout>;
  /** the next minute, or the moment a rule with "for" comes true */
  private _next() {
    const w = takeWake(); const now = clock.now();
    clearTimeout(this._timer);
    if (this.isConnected) this._timer = setTimeout(() => this.requestUpdate(), Math.max(200, Math.min(60000 - (now % 60000) + 40, w - now + 250, this._due ? Math.max(200, this._due.at - now + 60) : 1e9)));
  }
  /** Home Assistant sends every change in the house. The facts are worked out again, and the card is drawn only when one of them moved */
  protected shouldUpdate(ch: Map<string, unknown>) {
    const { hass, config } = this;
    if (!hass || !config) return false;
    // on the journey only the time the card shows moves
    if (this._T && this._m && !ch.size) return true;
    // the same settings again are no change, and the journey goes on
    const moved = ch.has('config') && JSON.stringify(ch.get('config')) !== JSON.stringify(config);
    if (moved) this._T = undefined;
    const old = ch.get('hass') as HomeAssistant | undefined;
    if (this._m && ch.size === 1 && old && old.states === hass.states && old.locale === hass.locale && old.themes === hass.themes && (old as any).user === (hass as any).user) return false;
    takeWake(); this._pass();
    const u = this._who; const t = translator(this._lang);
    this._m = buildModel(hass, config, u, this._fc, t, this._lang);
    this._next();
    this._forecast();
    const sig = JSON.stringify([this._ev, this._m, u, this._lang, hass.themes?.darkMode, this.preview]);
    const same = sig === this._sig;
    this._sig = sig;
    return !same || moved || this._again;
  }
  private _again = false;
  /** a card that one of the buttons shows or hides has come out or gone away */
  relight() { if (this.config && JSON.stringify(this.config).includes('"curio"')) this.requestUpdate('_lit', this._lit++); }
  private _lit = 0;
  /** the history has told whether a machine really ran */
  private _ran = () => this.requestUpdate();
  /** the real sun reaches a moment: it is said for a little while, and then everything is as before */
  private _ev?: { k: Moment['k']; out: boolean };
  private _evT?: ReturnType<typeof setTimeout>;
  private _due?: Moment;
  private _shown = AS.show?.n ?? 0;
  private _pass() {
    const sb = blocksOf(this.config!).find((b) => b.type === 'sun' && b.pass);
    if (!sb) { this._due = undefined; if (this._ev) { clearTimeout(this._evT); this._ev = undefined; } return; }
    const now = clock.now(); const d = this._due;
    // in the editor a moment can be seen without waiting for it
    if (this.preview && AS.show && AS.show.n !== this._shown) { this._shown = AS.show.n; this._tell(AS.show.k, 0.15); }
    // the times for tomorrow can arrive a breath before the moment itself
    if (d && d.at > now && d.at - now < 5000) return;
    if (d && now >= d.at && now - d.at < 9e4) this._tell(d.k, Math.max(0.1, Math.min(60, toNum(sb.pass_time as any) ?? 1)));
    this._due = momentsOf(this.hass!, now)[0];
  }
  private _tell(k: Moment['k'], minutes: number) {
    clearTimeout(this._evT); this._ev = { k, out: false };
    this._evT = setTimeout(() => { this._ev = { k, out: true }; this._redraw(); this._evT = setTimeout(() => { this._ev = undefined; this._redraw(); }, 1100); }, minutes * 6e4);
  }

  /* ---------------- tomorrow's weather ---------------- */
  private _fc?: Forecast[];
  private _fcKey = '';
  private _fcOff?: Promise<(() => void) | undefined>;
  private _forecastOff() { this._fcOff?.then((f) => f?.()).catch(() => { /* the connection is gone, and the subscription with it */ }); this._fcOff = undefined; this._fcKey = ''; }
  private _forecast() {
    const { hass, config } = this; const u = this._who;
    const wb = blocksOf(config!).find((b) => b.type === 'weather' && sees(b, u));
    const id = wb?.entity || weatherId(hass!, config!); const f = Number(id ? hass!.states[id]?.attributes.supported_features ?? 0 : 0);
    const kind = f & 1 ? 'daily' : f & 4 ? 'twice_daily' : f & 2 ? 'hourly' : '';
    const key = kind && this.isConnected && wb ? `${id}|${kind}` : '';
    if (key === this._fcKey) return;
    this._forecastOff(); this._fc = undefined; this._fcKey = key;
    const conn = (hass as any).connection;
    if (!key || !conn?.subscribeMessage) return;
    this._fcOff = conn.subscribeMessage((e: any) => {
      if (this._fcKey !== key) return;
      let l: any[] = Array.isArray(e?.forecast) ? e.forecast : [];
      if (kind === 'twice_daily') l = l.filter((x) => x.is_daytime !== false);
      // by the hour: the early afternoon speaks for the day
      if (kind === 'hourly') l = l.filter((x) => { const m = minuteOf(new Date(x.datetime), this.hass!); return m >= 720 && m < 900; });
      this._fc = l; this.requestUpdate();
    }, { type: 'weather/subscribe_forecast', entity_id: id, forecast_type: kind }).catch(() => undefined);
  }

  /* ---------------- taps ---------------- */
  private _more(entityId?: string) { if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true })); }
  private _act(a: ActionConfig | undefined, own?: string) {
    if (!a?.action || a.action === 'more-info') return this._more((a as any)?.entity ?? own);
    const x: any = own ? resolveAction(this.hass, own, a) : { ...a };
    if (x.action === 'call-service') { x.action = 'perform-action'; x.perform_action = x.service; delete x.service; }
    foretell(this.hass, x, own, () => this._redraw());
    for (const y of fitAction(this.hass, x, own) as any[]) this.dispatchEvent(new CustomEvent('hass-action', { detail: { config: { entity: y.action === 'toggle' ? y.entity ?? own : own, tap_action: y }, action: 'tap' }, bubbles: true, composed: true }));
  }
  /** what a tap does. Without anything to do there is no hand and no button */
  private _tap = (a: ActionConfig | undefined, own?: string) => {
    if (a?.action === 'none' || (!own && !a?.action)) return { c: '', role: nothing, tab: nothing, on: undefined, key: undefined };
    const on = (e: Event) => { e.stopPropagation(); this._act(a, own); };
    return { c: 'go', role: 'button', tab: '0', on, key: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on(e); } } };
  };

  /** the button that waits for its second press */
  private _armed = '';
  private _armT?: ReturnType<typeof setTimeout>;
  private _arm(key: string) { clearTimeout(this._armT); this._armed = key; if (key) this._armT = setTimeout(() => this._arm(''), 3000); this._redraw(); }
  /** about: what the message is about, for a button that has no entity of its own */
  private _look = { theme: 'glass' as ThemeId, cls: '', vars: {} as Record<string, string> };
  private _menu: MenuKeeper = new MenuKeeper({
    host: this, items: () => (this._T ? [] : this._m?.parts.flatMap((p) => p.btns ?? []) ?? []), press: (x, g) => this._press(x, g), armed: () => this._armed, still: () => false, hass: () => this.hass!, calm: () => this._calm(),
    look: () => this._look, edge: () => this.renderRoot.querySelector<HTMLElement>('.vk'), again: () => this._redraw(),
  });
  private _press(x: Btn, g: Gesture, about?: string) {
    if (x.menu && g === 'tap') return this._menu.toggle(x.key);
    const b = x.b; const a = actOf(x, g);
    if (!a) return;
    if (g === 'tap' && b.confirm && this._armed !== x.key) return this._arm(x.key);
    if (this._armed) this._arm('');
    this._act(a, x.e || about || undefined);
  }
  private _btn(p: Part, x: Btn, t: Translator) {
    const { b } = x; const armed = this._armed === x.key; const so = x.e ? this.hass!.states[x.e] : undefined; const col = b.color ? (b.color === 'accent' ? 'var(--a)' : cssColor(b.color)) : '';
    const show = armed ? 'both' : showOf(b, p.one?.look === 'icon' ? 'icon' : 'both'); const name = armed ? t('tb_again') : x.name;
    const inert = inertBtn(x);
    return html`<button class="bt ${x.on ? 'on' : ''} ${armed ? 'armed' : ''} ${inert ? 'inert' : ''} ${this._menu.key === x.key ? 'open' : ''} ${show === 'icon' ? 'b-icon' : show === 'text' && name ? 'b-text' : ''}" style=${col ? `--bt:${col}` : nothing} ?disabled=${x.dead} title=${name || tipOf(this.hass, t, actOf(x, 'tap'))} aria-label=${name || tipOf(this.hass, t, actOf(x, 'tap')) || x.icon || t('we_b_buttons')} aria-pressed=${pressedOf(this.hass!, x) ?? nothing} aria-haspopup=${x.menu ? 'menu' : nothing} aria-expanded=${x.menu ? String(this._menu.key === x.key) : nothing} data-b=${x.key} data-leads=${ledBy(x.b)} @keydown=${(e: KeyboardEvent) => x.menu && this._menu.keys(e, x.key)}
      ${interact({ on: (g) => this._press(x, g), double: !!actOf(x, 'double_tap'), inert })}>${show === 'text' && name ? nothing : x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : so ? html`<ha-state-icon .hass=${this.hass} .stateObj=${so}></ha-state-icon>` : html`<ha-icon icon="mdi:gesture-tap-button"></ha-icon>`}${show === 'icon' || !name ? nothing : html`<span>${name}${(b.state ?? p.one?.state) && x.state && !armed ? html`<small>${x.state}</small>` : nothing}</span>`}${x.menu ? chev(this._look.theme) : nothing}</button>`;
  }

  /* ---------------- drawing ---------------- */
  private _alert(p: Part, t: Translator, own?: Hit) {
    const l = p.hits!; const n = own ? 1 : l.length; const h: Hit = own ?? l[this._hit % n];
    const so = this.hass!.states[h.id]; const a = this._tap(h.tap, so ? h.id : undefined);
    return html`<span class="ai">${h.icon ? html`<ha-icon .icon=${h.icon}></ha-icon>` : so ? html`<ha-state-icon .hass=${this.hass} .stateObj=${so}></ha-state-icon>` : html`<ha-icon icon="mdi:alert"></ha-icon>`}</span>
      <p class=${a.c} role=${a.role} tabindex=${a.tab} @click=${a.on} @keydown=${a.key}>${h.title}${h.sub ? html`<small>${h.sub}</small>` : nothing}</p>
      ${n > 1 ? html`<button class="n" title=${t('wc_more')} aria-label=${t('wc_more')} @click=${() => { this._hit = (this._hit + 1) % n; this._redraw(); }}>${(this._hit % n) + 1}/${n}</button>` : nothing}
      ${p.one?.dismiss === false ? nothing : html`<button class="x" title=${t('wc_later')} aria-label=${t('wc_later')} @click=${() => { if (this.preview) return; hush(h.key); this._hit = 0; this.requestUpdate(); }}><ha-icon icon="mdi:close"></ha-icon></button>`}`;
  }
  /** messages with a place, a look, a weight or buttons of their own, by the place they really get on this card */
  private _az: Partial<Record<AlertPlace, { p: Part; hits: Hit[] }[]>> = {};
  /** the gathered message that is unfolded, by its first key */
  private _wide = '';
  private _hits: Partial<Record<AlertPlace, number>> = {};
  private _stop = (e: Event) => e.stopPropagation();
  private _als(at: AlertPlace, t: Translator, cls = '', order?: number) {
    const l = this._az[at]; if (!l?.length) return nothing;
    return html`<div class="als a-${at} ${cls}" style=${order === undefined ? nothing : `order:${order}`} @click=${this._stop}>${l.map(({ p, hits }) => {
      const n = hits.length; const all = !!p.one?.show_all; const now = (this._hits[at] ?? 0) % n; const k = p.one?.size && SIZE[p.one.size]?.[1];
      const see = all ? hits.slice(0, MANY) : [hits[now]];
      return html`${see.map((h) => {
        const look = [h.look, p.one?.style].find((x) => ALERT_LOOKS.includes(x!)) ?? 'card'; const so = this.hass!.states[h.id];
        // several in one message: a press shows them one by one, and each opens its own
        const folds = !!h.many && !h.tap; const id = `${at}|${h.many?.[0]?.id}`; const wide = folds && this._wide === id; const flip = (e: Event) => { e.stopPropagation(); this._wide = wide ? '' : id; this._redraw(); };
        const a = folds ? { c: 'go', role: 'button', tab: '0', on: flip, key: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(e); } } } : this._tap(h.tap, so ? h.id : undefined);
        return html`<div class="al v2 k-${look} ${h.level ? `l-${h.level}` : ''} ${h.color ? 'own' : ''}" style="${k ? `--k:${k};` : ''}${h.color ? `--w:${cssColor(h.color)}` : ''}">
          <span class="ai">${h.icon ? html`<ha-icon .icon=${h.icon}></ha-icon>` : so ? html`<ha-state-icon .hass=${this.hass} .stateObj=${so}></ha-state-icon>` : html`<ha-icon icon="mdi:alert"></ha-icon>`}</span>
          <p class=${a.c} role=${a.role} tabindex=${a.tab} aria-expanded=${folds ? String(wide) : nothing} @click=${a.on} @keydown=${a.key}>${h.title}${h.sub && !(wide && look !== 'pill') ? html` <small>${h.sub}</small>` : nothing}</p>
          ${h.btns?.length ? html`<span class="ab">${h.btns.map((x) => { const armed = this._armed === x.key; const name = armed ? t('tb_again') : x.name; const show = armed ? 'both' : showOf(x.b, 'both'); const bo = x.e ? this.hass!.states[x.e] : undefined; const inert = inertBtn(x); const says = name || tipOf(this.hass, t, actOf(x, 'tap'));
            return html`<button class="abt ${armed ? 'armed' : ''} ${x.on ? 'on' : ''} ${inert ? 'inert' : ''}" style=${x.b.color ? `--bt:${x.b.color === 'accent' ? 'var(--a)' : cssColor(x.b.color)}` : nothing} ?disabled=${x.dead} title=${says} aria-label=${says || x.icon || t('we_b_buttons')} data-leads=${ledBy(x.b)} aria-pressed=${pressedOf(this.hass!, x) ?? nothing} ${interact({ on: (g) => this._press(x, g, h.id), double: !!x.b.double_tap_action, inert })}>${show === 'text' && name ? nothing : x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : bo ? html`<ha-state-icon .hass=${this.hass} .stateObj=${bo}></ha-state-icon>` : name ? nothing : html`<ha-icon icon="mdi:gesture-tap-button"></ha-icon>`}${show === 'icon' || !name ? nothing : html`<span>${name}${x.b.state && x.state && !armed ? html`<small>${x.state}</small>` : nothing}</span>`}</button>`; })}</span>` : nothing}
          ${!all && n > 1 ? html`<button class="n" title=${t('wc_more')} aria-label=${t('wc_more')} @click=${() => { this._hits[at] = (now + 1) % n; this._redraw(); }}>${now + 1}/${n}</button>` : nothing}
          ${p.one?.dismiss === false || h.level === 'urgent' ? nothing : html`<button class="x" title=${t('wc_later')} aria-label=${t('wc_later')} @click=${() => { if (this.preview) return; hush(h.key); this._hits[at] = 0; this.requestUpdate(); }}><ha-icon icon="mdi:close"></ha-icon></button>`}${wide ? html`<div class="each">${h.many!.map((x) => { const e = this._tap(undefined, x.id); return html`<button @click=${e.on}>${x.name}</button>`; })}</div>` : nothing}</div>`; })}${all && n > MANY ? html`<div class="dt">+${n - MANY}</div>` : nothing}`;
    })}</div>`;
  }
  /** for a person's picture that fails or comes back: drawn at once, also when nothing in the house has changed */
  private _pics = { up: () => this.isConnected, get isConnected() { return this.up(); }, requestUpdate: () => this._redraw() };
  private _redraw() { this._again = true; this.requestUpdate(); this.updateComplete.then(() => (this._again = false)); }

  private _inst = false;
  /* the journey through the next day and night. t is the time the card shows, stop the moment it rests at */
  private _T?: { h: number; from: number; stops: Moment[]; t: number; stop: number; last: number; a: number; b: number; s: number; d: number; auto: boolean; end: boolean };
  private _raf = 0;
  private _go(stops: Moment[]) {
    const now = clock.now(); this._T = { h: this.renderRoot.querySelector<HTMLElement>('.vk')!.offsetHeight, from: now, stops, t: now, stop: -1, last: 0, a: now, b: now, s: 0, d: 0, auto: this._sun?.play !== false && !this._calm(), end: false };
    this._to(0, this._T.auto);
    this._redraw();
    this.updateComplete.then(() => moveFocus(this.renderRoot.querySelector<HTMLElement>('.story .x, .jr .x')));
  }
  private _sun?: Block;
  /** without motion the card changes from moment to moment at a press */
  private _calm = () => lessMotion() || this.config?.sky_motion === 'none';
  /** fly to a moment. auto goes on to the next one after a rest */
  private _to(i: number, auto = false) {
    const T = this._T!; const b = T.stops[i].at; const gap = Math.abs(b - T.t) / 36e5;
    Object.assign(T, { a: T.t, b, s: performance.now(), d: this._calm() ? 1 : 1100 + Math.min(1700, gap * 260), stop: -1, last: i, auto, end: false }); this._run();
  }
  private _home() {
    if (!this._T) return;
    const held = !!(this.renderRoot as ShadowRoot).activeElement; this._T = undefined; this._held = false; cancelAnimationFrame(this._raf); clearTimeout(this._rest); this._redraw();
    if (held) this.updateComplete.then(() => moveFocus(this.renderRoot.querySelector<HTMLElement>('.sun, .bar.rich')));
  }
  private _rest?: ReturnType<typeof setTimeout>;
  /** after the rest: the next moment, or home to now. Left alone, the card finds home by itself */
  private _on() {
    const T = this._T; if (!T) return;
    if (T.auto && T.last < T.stops.length - 1) return this._to(T.last + 1, true);
    if (this._calm()) return this._home();
    Object.assign(T, { a: T.t, b: T.from + 864e5, s: performance.now(), d: 1800, stop: -1, end: true }); this._run();
  }
  private _run() {
    cancelAnimationFrame(this._raf); clearTimeout(this._rest);
    const step = (ts: number) => {
      const T = this._T; if (!T || !this.isConnected) return;
      const k = Math.min(1, (ts - T.s) / T.d); const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      if (k < 1) { T.t = T.a + (T.b - T.a) * Math.max(0, e); this._redraw(); }
      else if (T.end) return this._home();
      else { T.t = T.b; T.stop = T.last; this._redraw(); this._rest = setTimeout(() => this._on(), T.auto ? { slow: 6200, fast: 2500 }[this._sun?.pace as string] ?? 4000 : 60000); return; }
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }
  /** the stops stand evenly, so two moments close to each other can both be hit with a finger */
  private _pos() { const T = this._T!; const n = T.stops.length; const p = [T.from, ...T.stops.map((x) => x.at), T.from + 864e5]; const q = [0, ...T.stops.map((_, i) => (i + 0.5) / n), 1]; let i = 1; while (i < p.length - 1 && T.t > p[i]) i++; return q[i - 1] + (q[i] - q[i - 1]) * Math.min(1, (T.t - p[i - 1]) / (p[i] - p[i - 1] || 1)); }
  private _held = false;
  private _drag = (e: PointerEvent) => {
    const T = this._T; if (!T) return; const el = e.currentTarget as HTMLElement;
    if (e.type === 'pointerdown') { this._held = true; el.setPointerCapture(e.pointerId); cancelAnimationFrame(this._raf); clearTimeout(this._rest); T.auto = false; T.end = false; }
    if (!this._held) return;
    const ln = el.querySelector('.ln')!.getBoundingClientRect(); const x = Math.max(0, Math.min(0.9999, (e.clientX - ln.left) / ln.width)); const n = T.stops.length; const near = Math.min(n - 1, Math.floor(x * n));
    if (e.type === 'pointerup' || e.type === 'pointercancel') { this._held = false; return this._to(near); }
    const p = [T.from, ...T.stops.map((m) => m.at), T.from + 864e5], q = [0, ...T.stops.map((_, i) => (i + 0.5) / n), 1]; let i = 1; while (i < q.length - 1 && x > q[i]) i++;
    if (e.type === 'pointermove') { T.t = p[i - 1] + (p[i] - p[i - 1]) * ((x - q[i - 1]) / (q[i] - q[i - 1])); T.stop = -1; T.last = near; this._redraw(); }
  };
  /** the sentences that have a place of their own, by the place they really get on this card */
  private _nz: Partial<Record<TopicPlace, Note[]>> = {};
  /** the moment that stands where the greeting is */
  private _say?: { k: Moment['k']; out: boolean };
  private _zone(at: TopicPlace, order?: number) {
    const l = this._nz[at]; if (!l?.length) return nothing; const small = this._mini;
    return html`<div class="nz z-${at}" style=${order === undefined ? nothing : `order:${order}`}>${l.map((n) => {
      const { x } = n; const a = this._tap(undefined, x.entity); let look = x.look ?? 'pill'; if (small && look === 'tile') look = 'pill';
      // the compact row has no ground: what stands there is told in short, side by side
      const bare = small && look === 'text' && n.at === 'ground' && !!n.v;
      const col = x.color ? (x.color === 'accent' ? 'var(--a)' : cssColor(x.color)) : ''; const k = at === 'clock' && x.size === 'm' ? 1 : NSIZE[x.size as string]; const icon = n.icon && look !== 'number' ? html`<ha-icon .icon=${n.icon}></ha-icon>` : nothing;
      return html`<div class="nt n-${look} ${bare ? 'bare' : ''} ${a.c} ${col ? 'nc' : ''} ${n.v ? '' : 'sole'}" style="${col ? `--nc:${col};` : ''}${k ? `--k:${k}` : ''}" role=${a.role} tabindex=${a.tab} @click=${a.on} @keydown=${a.key}>${icon}${look === 'text' && !bare ? html`<span>${n.bits.map((b) => (b.b ? html`<b>${b.v}</b>` : b.v))}</span>` : html`${n.v ? html`<b>${n.v}</b>` : nothing}${n.l ? html`<small>${n.l}</small>` : nothing}`}</div>`;
    })}</div>`;
  }
  private _mini = false;
  private _now(k: Moment['k'], t: Translator) { return lineOf(String(this.config!.pass_texts?.[k] || t(`mo_${k}_n`)), clock.now()); }
  /** the buttons in their lanes, when one stands somewhere else than the rest */
  private _lanes(p: Part) {
    const base = buttonLanes(p.one, this.config!); if (!base || this._mini) return undefined;
    const at = (x: { b: { place?: unknown } }) => laneOf(x.b, base);
    return p.btns!.some((x) => at(x) !== base) ? LANES.map((l) => p.btns!.filter((x) => at(x) === l)) : undefined;
  }
  private _part(p: Part, t: Translator, pic: unknown) {
    switch (p.type) {
      case 'clock': return html`<div class="tm ${p.one?.scale === false ? 'ns' : ''}"><b>${p.time}</b>${p.sec ? html`<small class="sec"></small>` : nothing}${p.ap ? html`<small>${p.ap}</small>` : nothing}${this._inst && p.one?.scale !== false ? html`<i class="scl" aria-hidden="true"><i class="nd" style="transform:translateX(${(new Date(clock.now()).getMinutes() / 0.6).toFixed(2)}%)"></i></i>` : nothing}</div>${p.date ? html`<div class="dt">${p.date}</div>` : nothing}${this._zone('clock')}${this._als('clock', t, 'z-clock')}`;
      case 'greeting': return this._say ? html`<span class="mq ev ${this._say.out ? 'out' : ''}" style="--c:${MOMENT_COLOR[this._say.k]}">${this._now(this._say.k, t)}</span>` : html`<span class="mq">${p.text}</span>`;
      case 'sentence': return p.lines!.map((l, i) => html`${!i ? '' : p.one?.lines ? html`<br>` : ' '}${l.map((b) => { if (!b.b && !b.e) return b.v; const a = this._tap(undefined, b.e); return b.b ? html`<b class=${a.c} role=${a.role} tabindex=${a.tab} @click=${a.on} @keydown=${a.key}>${b.v}</b>` : html`<span class=${a.c} @click=${a.on}>${b.v}</span>`; })}`);
      case 'alert': return this._alert(p, t);
      case 'weather': return html`<ha-icon .icon=${p.icon}></ha-icon>${p.temp ? html`<b>${p.temp}</b>` : nothing}${p.note ? html`<span>${p.note}</span>` : nothing}${p.more!.map((x) => html`<span class="wm"><ha-icon .icon=${x.icon}></ha-icon>${x.v}</span>`)}${p.days?.length ? html`<div class="dys">${p.days.map((x) => html`<div><small>${x.d}</small><ha-icon .icon=${x.icon}></ha-icon><b>${x.hi}</b>${x.lo ? html`<small>${x.lo}</small>` : nothing}</div>`)}</div>` : nothing}`;
      case 'people': return p.note ? html`<span>${p.note}</span>` : p.people!.map((x) => { const pic = pictureOf(x.pic, x.id, this._pics); const a = p.tap ? this._tap({ action: 'none' }) : this._tap(undefined, x.id); return html`<span class="p ${x.home ? '' : 'out'} ${a.c}" role=${a.role} tabindex=${a.tab} title="${x.name}: ${x.where}" @click=${a.on} @keydown=${a.key}><i>${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : pic ? html`<img src=${pic} alt="" @error=${() => pictureFailed(pic, x.id, this._pics)}>` : [...x.name][0]?.toUpperCase()}</i>${p.one?.look === 'faces' ? nothing : html`<span><b>${x.name}</b>${p.one?.where === false ? nothing : html`<small>${x.where}</small>`}</span>`}</span>`; });
      case 'buttons': { const l = this._lanes(p); return l ? l.map((g, i) => html`<div class="bg g-${LANES[i]}">${g.map((x) => this._btn(p, x, t))}</div>`) : p.btns!.map((x) => this._btn(p, x, t)); }
      case 'sun': return html`${this._zone('sun')}${this._als('sun', t, 'z-sun')}${pic}`;
    }
  }

  protected render() {
    let m = this._m!; const hass = this.hass; const c = this.config && forViewer(this.config, this._who);
    if (!m || !c || !hass) return nothing;
    const t = translator(this._lang);
    const theme: ThemeId = THEMES.includes(c.theme as ThemeId) ? c.theme! : 'glass';
    if ((this._inst = theme === 'instrument')) loadScaleFont();
    this._az = {}; const mini = c.size === 'compact';
    // a message that says where it stands, how it looks or how much it matters. The rest are drawn as they always were
    if (!this._T) { const on = (k: string) => m.parts.some((p) => p.type === k); m = { ...m, parts: m.parts.flatMap((p) => {
      if (p.type !== 'alert' || !(p.one?.spot || p.one?.style || p.hits!.some((h) => h.level || h.place || h.look || h.btns || h.many))) return [p];
      const by: Partial<Record<AlertPlace, Hit[]>> = {};
      for (const h of p.hits!) { let at = [h.place, p.one?.spot].find((x) => ALERT_PLACES.includes(x!)) ?? 'text'; if (at !== 'top' && (mini || (at === 'clock' && !on('clock')) || (at === 'sun' && !on('sun')))) at = 'text'; (by[at] ??= []).push(h); }
      for (const at of ALERT_PLACES) if (by[at]) (this._az[at] ??= []).push({ p, hits: by[at]! });
      return by.text ? [{ ...p, hits: by.text, own: true }] : [];
    }) }; }
    const skin = SKINS[theme]; const lt = LIGHT_THEMES.includes(theme) && isLight(c.scheme, hass);
    this._look = { theme, cls: `${lt ? 'lt ' : ''}${c.scheme === 'dark' || c.scheme === 'light' ? 'sch ' : ''}${c.color ? 'own' : ''}`, vars: c.color ? Object.fromEntries(['--c1', '--c2', '--c3'].map((k) => [k, c.color === 'accent' ? 'var(--curio-accent,#ee9b5d)' : cssColor(c.color!)])) : {} };
    const small = c.size === 'compact';
    // the same words as the card's own background: none, or the theme's with a strength
    const none = c.card_background === 'none' || c.card_background === 'transparent'; const op = none ? 100 : Math.max(0, Math.min(100, toNum(c.card_opacity as any) ?? 100));
    const open = c.sky !== 'none' && !none; const always = this._T ? undefined : FIXED[c.sky as string];
    const own = c.color ? (c.color === 'accent' ? 'var(--curio-accent,#ee9b5d)' : cssColor(c.color)) : '';
    this.toggleAttribute('stacked', !!c.stacked && !small);
    const T = this._T; const stops = T?.stops ?? [];
    // far north a day can be without sunrise and sunset, and then it stays as it is
    const turns = stops.some((x) => x.k === 'rising' || x.k === 'setting');
    const hour = (T ? minuteOf(new Date(T.t), hass) : m.min) / 60; if (T) { const up = turns ? hour >= m.rise && hour < m.set || stops[T.stop]?.k === 'setting' : m.up; m = { ...m, up, min: hour * 60, lamps: up ? 0 : Math.max(4, m.lamps) }; }
    const night = always ? (always === 'night' ? 1 : 0) : m.sun ? nightness(hour, m.rise, m.set) : m.up ? 0 : 1;
    const pal = lt && skin.light ? skin.light : skin.dark; const g = lt && skin.ground.light ? skin.ground.light : skin.ground.dark;
    const sky = always ? pal[always] : c.sky === 'calm' && !T ? (m.up ? pal.day : pal.night) : skyAt(pal, hour, m.rise, m.set);
    const at = { t: hour, rise: m.rise, set: m.set, up: m.up }; const o = orbit(at);
    const left = m.left >= 60 ? `${Math.floor(m.left / 60)} ${t('sp_h')} ${m.left % 60 ? `${m.left % 60} min` : ''}`.trim() : `${Math.max(1, m.left)} min`;
    const hm = (x: number) => (m.sun ? timeText(x * 60, m.h12) : '');
    const sb = m.parts.find((p) => p.type === 'sun')?.one; const quiet = sb?.times === false; const ev = !T && sb?.pass ? this._ev : undefined; const evIn = ev && (small || (sb!.pass === 'greeting' && m.parts.some((p) => p.type === 'greeting')));
    this._sun = sb; const mo = !T && sb?.journey ? momentsOf(hass, clock.now()) : [];
    const marks = (sb?.dots === false ? [] : mo).filter((x) => x.k !== 'rising' && x.k !== 'setting').map((x) => { const h = minuteOf(new Date(x.at), hass) / 60; const inDay = h > m.rise && h < m.set; const u = orbit({ ...at, t: h }).u; return { u, c: MOMENT_COLOR[x.k], done: u < o.u, next: x === mo[0], on: inDay === m.up }; }).filter((x) => x.on);
    // buttons on the ground lie along the bottom, whatever the order of the rest. The compact row has no ground
    const low = (p: Part) => p.type === 'buttons' && !small && p.one?.place !== 'text' && p.one?.place !== 'side';
    const up = m.parts.map((p, i) => [p, i] as const).filter(([p]) => !low(p)); const last = up.length ? up[up.length - 1][1] : -1; const first = up[0]?.[1];
    this._say = evIn ? ev : undefined; this._mini = small;
    // a place that is not on this card, for this person or on this screen, sends its sentences back under the greeting
    this._nz = {}; const there = { text: !0, ground: !small, clock: !small && m.parts.some((p) => p.type === 'clock'), sun: !small && m.parts.some((p) => p.type === 'sun') };
    // the compact row has room for the weather once: the weather itself says it, and its sentence stays away
    const wb = small ? m.parts.find((p) => p.type === 'weather') : undefined; const twice = (x: { type: string; entity?: string }) => !!wb && x.type === 'weather' && (!x.entity || x.entity === wb.e);
    for (const n of m.parts.flatMap((p) => p.notes ?? []).filter((n) => !twice(n.x))) (this._nz[there[n.at] ? n.at : 'text'] ??= []).push(n);
    const nog = !!this._nz.ground || !!this._az.ground;
    const grounded = nog || m.parts.some(low); const sunny = !small && theme !== 'instrument' && m.parts.some((p) => p.type === 'sun');
    // Instrument has its weather in the window, also without a sky, and only where the window is
    const air = SKIES[m.weather]; const inSun = !small && m.parts.some((p) => p.type === 'sun'); const seen = m.weather !== 'clear' && (theme === 'instrument' ? inSun : open);
    const [rain, snow, splash, lit, belly] = (lt && skin.air.light) || skin.air.dark;
    this._down = seen ? { cover: air.cover, lit, belly, kind: air.fall, lean: m.lean, rain, snow, splash, slow: c.sky_motion === 'slow' ? 2.5 : 1, still: this._calm() } : undefined;
    // clouds, fog and rain stand in front of the sun and the house, and behind every word. With a sun in the card they lie right over its drawing
    const front = seen ? html`<div class="front cv${air.cover} ${m.lean > 0 ? 'east' : ''} ${air.fast ? 'fast' : ''}" aria-hidden="true"><i class="dim"></i><i class="cd"></i>${air.bolt ? html`<i class="glow"></i>` : nothing}<i class="cd b"></i>${air.mist ? html`<i class="fg" style="--mi:${air.mist}"></i><i class="fg b" style="--mi:${air.mist}"></i>` : nothing}${air.fall || air.bolt ? html`<canvas class="fall"></canvas>` : nothing}${theme === 'instrument' ? html`<i class="ndl" style="rotate:${(o.u * 180 - 90).toFixed(1)}deg"></i>` : nothing}</div>` : nothing;
    const drawn = scene(own ? { ...skin, arc: undefined } : skin, { ...at, marks, fx: T && T.stop >= 0 && sb?.events !== false && !this._calm() ? stops[T.stop].k : '', house: c.house !== false, trees: sb?.trees ?? c.house !== false, lamps: m.lamps, weather: seen ? m.weather : 'clear', night, said: !evIn, ping: ev && !ev.out ? MOMENT_COLOR[ev.k] : undefined, from: quiet ? '' : hm(m.up ? m.rise : m.set), to: quiet ? '' : hm(m.up ? m.set : m.rise), next: ev && !evIn ? this._now(ev.k, t) : m.sun && !quiet && !T ? t(m.up ? 'wc_down' : 'wc_up').replace('{t}', left) : '' });
    const pic = html`${drawn}${inSun ? front : nothing}`; const alone = inSun ? nothing : front;
    const starry = open && c.stars !== false && theme !== 'instrument' ? night * (lt ? 0.5 : 1) * STARRY[air.cover] : 0;
    const vars: Record<string, string> = {
      '--s0': sky[0], '--s1': sky[1], '--s2': sky[2], '--hill': g[0], '--grd': g[1], '--wall': g[2], '--roof': g[3],
      '--au': String(open ? (0.16 + 0.84 * night) * (lt ? 0.55 : 1) : 0), '--dl': `-${this._born}s`,
      '--sx': `${10 + 80 * o.u}%`, '--sy': `${100 - 80 * Math.sin(Math.PI * o.u)}%`,
    };
    if (theme === 'aurora' && open) vars['--rays'] = veil();
    if (op < 100) vars['--op'] = String(op / 100);
    if (own) vars['--a'] = own;
    if (c.sky_motion === 'slow') vars['--mv'] = '2.5';
    const rad = toNum(c.card_radius as any); if (rad !== null && rad >= 0) vars['--rad'] = `${rad}px`;
    const look = (b?: Block) => {
      const k = b?.size && SIZE[b.size]?.[b.type === 'clock' ? 0 : 1]; const col = b?.color ? (b.color === 'accent' ? 'var(--a)' : cssColor(b.color)) : '';
      return { c: `${k ? 'sz' : ''} ${col ? 'col' : ''} ${b?.seconds && h12 ? 'ext two' : b?.seconds || (k && h12) ? 'ext' : ''} ${b?.weight ? `w-${b.weight}` : ''}`, s: `${k ? `;--k:${k}` : ''}${col ? `;--bc:${col}` : ''}` };
    };
    const h12 = m.h12;
    const box = (p: Part, i: number): unknown => {
      const lk = look(p.one);
      if (p.own) return this._als('text', t, '', i);
      if (p.type === 'alert' && p.one?.show_all) return html`${p.hits!.slice(0, MANY).map((h) => html`<div class="al ${h.color ? 'wc' : ''} ${lk.c}" style="order:${i}${lk.s}${h.color ? `;--w:${cssColor(h.color)}` : ''}">${this._alert(p, t, h)}</div>`)}${p.hits!.length > MANY ? html`<div class="dt" style="order:${i}">+${p.hits!.length - MANY}</div>` : nothing}`;
      const a = p.type === 'alert' ? this._tap({ action: 'none' }) : this._tap(p.tap, p.type === 'weather' ? p.e : undefined);
      if (p.type === 'sun' && mo.length) { const on = (e: Event) => { e.stopPropagation(); this._go(mo); }; Object.assign(a, { c: 'go', role: 'button', tab: '0', on, key: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on(e); } } }); }
      const col = p.type === 'alert' ? p.hits![this._hit % p.hits!.length].color : undefined;
      return html`<div class="${CLS[p.type]}${col ? ' wc' : ''} ${p.type === 'buttons' ? `lk-${p.one?.look === 'tile' ? 'tile' : p.btns!.every((x) => showOf(x.b, p.one?.look === 'icon' ? 'icon' : 'both') === 'icon') ? 'icon' : 'pill'} ${p.one?.fill ? 'fill' : ''} ${this._lanes(p) ? 'lanes' : ''} ${low(p) && !nog ? 'gr' : ''} ${p.one?.align === 'left' || p.one?.align === 'center' || p.one?.align === 'right' ? `al-${p.one.align}` : ''}` : ''} ${lk.c} ${a.c} ${p.type === 'sun' ? (i === last ? 'last' : i === first ? 'first' : '') : ''}" style="order:${low(p) ? 99 : i}${lk.s}${col ? `;--w:${cssColor(col)}` : ''}" role=${a.role} tabindex=${a.tab} @click=${a.on} @keydown=${a.key}>${this._part(p, t, pic)}</div>`;
    };
    const tell = m.parts.find((p) => p.type === 'sentence' && p.notes?.length);
    const mid = m.parts.map((p, i) => [p, i] as const).filter(([p]) => TEXT.has(p.type) && !low(p));
    // many things in a compact card: on a phone the clock, the greeting, the faces and the weather are the top, and the rest gets the whole width below
    const top = small ? mid.filter(([p]) => p.type === 'greeting' || p.type === 'people' || p.type === 'weather') : []; const greets = top.some(([p]) => p.type === 'greeting'); const faces = top.reduce((a, [p]) => a + (p.people?.length ?? 0), 0);
    const much = top.length > 0 && (!!this._nz.text || (greets && faces > 1) || mid.length > 3);
    const rest = m.parts.map((p, i) => [p, i] as const).filter(([p]) => (!TEXT.has(p.type) || low(p)) && !(small && p.type === 'sun'));
    // centred text stands in the middle of the card, not in the middle of what the clock and the sun leave
    // all the text is one block, and it stands where the first of it is in the order
    const row = up.map(([p]) => (TEXT.has(p.type) ? 'text' : p.type)).filter((x, i, l) => l.indexOf(x) === i).join();
    const centred = c.text_align !== 'center' || small || c.stacked ? '' : row === 'clock,text,sun' || row === 'clock,text' || row === 'text,sun' ? 'mid3' : row === 'sun,text,clock' || row === 'text,clock' || row === 'sun,text' ? 'mid3 rev' : '';
    const cb = m.parts.find((p) => p.type === 'clock')?.one; const big = !!cb && (cb.size === 'l' || cb.size === 'xl' || !!cb.seconds || h12);
    const cls = ['vk', theme, centred && big ? `${centred} bigc` : centred, lt ? 'lt' : '', small ? 'small' : '', much ? `much ${up[0]?.[0].type === 'clock' ? '' : 'tf'}` : '', open ? '' : 'nosky', none ? 'none' : op < 100 ? `op ${op < 85 ? 'thin' : ''}` : '', grounded ? 'grb' : '', seen ? 'falls' : '', nog && sunny && first !== undefined && m.parts[first].type !== 'sun' ? 'gl' : '', grounded && sunny ? (m.parts[first]?.type === 'sun' && last !== first ? 'sunny flip' : last >= 0 && m.parts[last].type === 'sun' ? 'sunny' : 'sunny mid') : '', c.hide_border ? 'no-border' : '', c.hide_shadow ? 'no-shadow' : '', own ? 'acc' : '', c.sky_motion === 'none' ? 'still' : '', c.density === 'compact' || c.density === 'airy' ? `d-${c.density}` : '', c.text_align === 'center' || c.text_align === 'right' ? `ta-${c.text_align}` : '', c.scheme === 'dark' || c.scheme === 'light' ? 'own' : '', hass.themes?.darkMode === false ? 'halt' : '', lessMotion() ? 'wrap' : ''].filter(Boolean).join(' ');
    const back = (fx: unknown = nothing) => html`<div class="sky">${open ? html`<div class="air"></div>
        ${starry > 0.03 ? html`<svg class="stars" width="100%" height="100%" style="opacity:${starry.toFixed(2)}"></svg>` : nothing}` : nothing}
        <div class="skin">${theme === 'aurora' && open ? html`<div><i></i></div><div><i></i></div>` : nothing}</div>${fx}</div>`;
    if (T && stops.length) {
      const st = T.stop >= 0 ? stops[T.stop] : undefined; const c0 = MOMENT_COLOR[stops[Math.max(0, st ? T.stop : T.last)].k];
      const words = (x: Moment) => {
        // word for word. A full stop keeps to the word before it
        let n = 0; const word: Bit[][] = [[]]; momentBits(c, x, T.from, t).forEach((b) => b.v.split(/(\s+)/).filter(Boolean).forEach((w) => (/^\s+$/.test(w) ? word.push([]) : word[word.length - 1].push({ v: w, b: b.b }))));
        return word.filter((w) => w.length).map((w) => html`<span style="--i:${n++}">${w.map((b) => (b.b ? html`<em>${b.v}</em>` : b.v))}</span> `);
      };
      // every moment's words lie unseen behind the ones that are told, so the card has room for the longest from the start and keeps one height all the way
      const tale = html`<div class="says">${stops.map((x) => html`<p class="gh" aria-hidden="true">${words(x)}</p>`)}${keyed(T.stop, html`<p>${st ? words(st) : html`&nbsp;`}</p>`)}</div>`;
      if (small) return html`<div class="${cls} jr" style=${styleMap({ ...vars, '--trh': `${T.h}px`, '--c': c0 })} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Escape') this._home(); if (e.key === 'ArrowRight') this._to(Math.min(stops.length - 1, T.last + 1)); if (e.key === 'ArrowLeft') this._to(Math.max(0, T.last - 1)); }}>
        ${back(st && sb?.events !== false ? keyed(st.k, FX(st.k)) : nothing)}
        <div class="bd"><div class="clk"><div class="tm ns"><b>${timeText(minuteOf(new Date(T.t), hass), m.h12)}</b></div></div>
          <div class="txt story mini" aria-live="polite"><div class="whn">${st ? t(`mo_${st.k}`) : html`&nbsp;`}</div>${tale}</div>
          <button class="x" title=${t('mo_home')} aria-label=${t('mo_home')} @click=${() => this._home()}><ha-icon icon="mdi:close"></ha-icon></button></div>${alone}
        <div class="scrub sb" style="--ln:${stops.map((x) => MOMENT_COLOR[x.k]).join(',')};--at:${(this._pos() * 100).toFixed(2)}%" @pointerdown=${this._drag} @pointermove=${this._drag} @pointerup=${this._drag} @pointercancel=${this._drag}><div class="ln">${stops.map((x, i) => html`<s class=${T.stop === i ? 'on' : ''} style="left:${((i + 0.5) / stops.length) * 100}%;--c:${MOMENT_COLOR[x.k]}"></s>`)}<u></u></div></div></div>`;
      return html`<div class="${cls.replace(/grb|sunny|flip|mid|small/g, '')} trv grb ${theme === 'instrument' ? '' : 'sunny'}" style=${styleMap({ ...vars, '--trh': `${T.h}px`, '--c': c0 })} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Escape') this._home(); if (e.key === 'ArrowRight') this._to(Math.min(stops.length - 1, T.last + 1)); if (e.key === 'ArrowLeft') this._to(Math.max(0, T.last - 1)); }}>
        ${back(st && sb?.events !== false ? keyed(st.k, FX(st.k)) : nothing)}
        <svg width="0" height="0" style="position:absolute" aria-hidden="true">${defs(sky)}</svg>
        <div class="bd"><div class="txt story" style="order:0" aria-live="polite"><button class="x" title=${t('mo_home')} aria-label=${t('mo_home')} @click=${() => this._home()}><ha-icon icon="mdi:close"></ha-icon></button>
          <div class="whn"><b>${timeText(minuteOf(new Date(T.t), hass), m.h12)}</b>${st ? t(`mo_${st.k}`) : ''}</div>
          ${tale}</div>
          <div class="sun last" style="order:1">${pic}</div>
          <div class="gr scrub" style="order:9;--n:${stops.length};--ln:${stops.map((x) => MOMENT_COLOR[x.k]).join(',')};--at:${(this._pos() * 100).toFixed(2)}%" @pointerdown=${this._drag} @pointermove=${this._drag} @pointerup=${this._drag} @pointercancel=${this._drag}><div class="ln"><u></u></div>
            ${stops.map((x, i) => html`<button class="stop ${T.stop === i ? 'on' : ''}" aria-label="${t(`mo_${x.k}`)} ${timeText(minuteOf(new Date(x.at), hass), m.h12)}" @click=${(e: MouseEvent) => { if (!e.detail) this._to(i); }}><time>${timeText(minuteOf(new Date(x.at), hass), m.h12)}</time><span>${t(`mo_${x.k}`)}</span></button>`)}</div></div>${alone}</div>`;
    }
    // the whole sky starts the journey, and everything that has a press of its own keeps it
    const sail = mo.length ? (e: Event) => { if (!(e.target as Element).closest('.go, button, .al, .bts')) this._go(mo); } : undefined;
    return html`<div class=${cls} style=${styleMap(vars)} @click=${sail}>
      ${back(ev ? html`<div class="soft ${ev.out ? 'out' : ''}" style="--c:${MOMENT_COLOR[ev.k]}"></div>${evIn && !ev.out && !small ? keyed(ev.k, FX(ev.k)) : nothing}` : nothing)}
      <svg width="0" height="0" style="position:absolute" aria-hidden="true">${defs(sky)}</svg>
      ${this._als('top', t)}
      <div class="bd">${m.parts.length || this._az.top || nog ? nothing : html`<div class="sen">${t(m.blank ? 'wc_nothing' : 'wc_quiet')}</div>`}${rest.filter(([p]) => !(nog && low(p))).map(([p, i]) => box(p, i))}${mid.length ? html`<div class="txt ${mid.length > 1 && mid.some(([p]) => p.type === 'buttons' && p.one?.place === 'side') ? 'has-b' : ''}" style="--to:${mid[0][1]};--rows:${mid.length}">${much ? html`<div class="hd">${top.filter(([p]) => p.type === 'greeting').map(([p, i]) => box(p, i))}<div class="l2">${top.filter(([p]) => p.type !== 'greeting').map(([p, i]) => box(p, i))}</div></div>` : nothing}${mid.filter((x) => !much || !top.includes(x)).map(([p, i]) => html`${p.type === 'sentence' && !p.lines!.length ? nothing : box(p, i)}${p.type === 'sentence' && p === tell ? this._zone('text', i) : nothing}`)}</div>` : nothing}${nog ? html`<div class="gr gn" style="order:99">${this._zone('ground')}${this._als('ground', t)}${rest.filter(([p]) => low(p)).map(([p, i]) => box(p, i))}</div>` : nothing}</div>${alone}
      ${small && m.parts.some((p) => p.type === 'sun') ? html`<div class="bar ${mo.length ? 'rich' : ''}" role=${mo.length ? 'button' : nothing} tabindex=${mo.length ? '0' : nothing} aria-label=${mo.length ? t('mo_go') : nothing} @keydown=${mo.length ? (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._go(mo); } } : undefined}>${marks.map((x) => html`<s class="${x.done ? 'done' : ''} ${x.next ? 'nx' : ''}" style="left:${(2 + x.u * 96).toFixed(1)}%;--c:${x.c}"></s>`)}${ev && !ev.out ? html`<em style="left:${(2 + o.u * 96).toFixed(1)}%;--c:${MOMENT_COLOR[ev.k]}"></em>` : nothing}<i style="width:${(o.u * 100).toFixed(1)}%"></i><u class=${m.up ? '' : 'mo'} style="left:${(2 + o.u * 96).toFixed(1)}%"></u></div>` : nothing}
    </div>`;
  }

  /* ---------------- what can only be placed when the card has a size ---------------- */
  private _ro?: ResizeObserver;
  private _fonts = () => this._place();
  private _seen?: Element;
  protected updated() {
    this._menu.sync();
    // the text can move inside the card without the card changing size
    const x = this.renderRoot.querySelector('.txt') ?? undefined;
    if (x !== this._seen) { if (this._seen) this._ro?.unobserve(this._seen); if (x) this._ro?.observe(x); this._seen = x; }
    this._place();
    this._second();
  }
  /** the seconds count by themselves, so nothing else is drawn or worked out for them */
  private _secT?: ReturnType<typeof setTimeout>;
  private _second() {
    clearTimeout(this._secT);
    const e = this.renderRoot?.querySelector('.sec'); if (!e || !this.isConnected) return;
    const now = clock.now(); e.textContent = String(new Date(now).getSeconds()).padStart(2, '0');
    this._secT = setTimeout(() => this._second(), 1005 - (now % 1000));
  }
  /** the horizon runs through the whole card. Words it would run through move up above it, and the card grows when there is no room */
  private _lift(vk: HTMLElement, w: number) {
    const view = vk.querySelector<SVGElement>('.sun .view'); const cols = Array.from(vk.querySelectorAll<HTMLElement>('.bd>.txt,.bd>.clk')); cols.forEach((e) => e.style.removeProperty('margin-bottom'));
    if (this._T) {
      // on the journey the words stand beside the sun, and end above the line. Both hang from the bottom of the same row, so this does not change with the height
      const e = vk.querySelector<HTMLElement>('.vk.trv .story'); const beside = !!view && this.clientWidth >= 620 && !this._inst && !this.hasAttribute('stacked');
      const v = beside && rect(view!); const d = v && e ? Math.max(0, Math.ceil(rect(e).bottom - v.top - (v.height * 118) / 148 + 6)) : 0;
      if (e && e.style.paddingBottom !== (d ? `${d}px` : '')) e.style.paddingBottom = d ? `${d}px` : '';
      return;
    }
    if (!view || w < 620 || this._inst || vk.classList.contains('small') || this.hasAttribute('stacked')) return;
    // what stands on the ground keeps clear of the horizon too
    const gr = vk.querySelector<HTMLElement>('.gr');
    if (gr) {
      const things = Array.from(gr.querySelectorAll('.nt,.bt,.al'));
      for (let i = 0; i < 3; i++) {
        const v = rect(view); const d = v.top + (v.height * 124) / 148 + 5 - Math.min(...things.map((x) => rect(x).top));
        if (!things.length || d < 1) break; vk.style.setProperty('--gb', `${(parseFloat(vk.style.getPropertyValue('--gb')) || 0) + Math.ceil(d)}px`);
      }
    }
    const r = document.createRange();
    for (const e of cols) {
      let m = 0;
      for (let i = 0; i < 6; i++) {
        // the ground is drawn between 118 and 124 of the picture's 148
        const v = rect(view); const top = v.top + (v.height * 118) / 148, low = v.top + (v.height * 124) / 148; const box = rect(e);
        if (box.bottom < top || box.top > low) break;
        const l: { top: number; bottom: number }[] = []; const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) { r.selectNodeContents(n); l.push(...rects(r).map((q) => ({ top: q.top + q.height * 0.16, bottom: q.bottom - q.height * 0.16 }))); }
        e.querySelectorAll('.nt:not(.n-text,.n-number),.bt,.al,.p i,ha-icon').forEach((x) => l.push(rect(x)));
        // the air above and below the letters may touch it, but no icon, face or frame
        if (!i && !l.some((q) => q.top < low && q.bottom > top)) break;
        const d = Math.max(...l.map((q) => q.bottom)) + 5 - top; if (d < 1 || m > 600) break;
        m += Math.ceil(d * (i ? 1 : 2)); e.style.marginBottom = `${m}px`;
      }
    }
  }
  /** the clock's place beside the text: at the edge, midway between the edge and the text, or right beside the text. It is measured
      each time, so the middle is the middle at every width and the clock never reaches the text or the sun, whatever stands there */
  private _slide(vk: HTMLElement) {
    const ck = vk.querySelector<HTMLElement>('.bd>.clk'); if (!ck) return;
    const sn = vk.querySelector<HTMLElement>('.bd>.sun');
    for (const e of [ck, sn]) { e?.style.removeProperty('translate'); e?.style.removeProperty('margin-left'); }
    const c = this.config; const spot = clockSpot(this._m?.parts.find((p) => p.type === 'clock')?.one?.inset);
    if (!spot || !c || this.clientWidth < 620 || this._T || this.hasAttribute('stacked')) return;
    const r = document.createRange();
    type Box = { left: number; right: number; top: number; bottom: number };
    /** what is really seen in a part: its words, icons, faces and frames, cut off where the part ends */
    const bits = (e: HTMLElement): Box[] => {
      const b = rect(e); const l: DOMRect[] = []; const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) { r.selectNodeContents(n); l.push(...rects(r)); }
      e.querySelectorAll('.nt,.bt,.al,.p,.scl,.dys,ha-icon').forEach((x) => l.push(rect(x)));
      return l.filter((q) => q.width).map((q) => ({ left: Math.max(b.left, q.left), right: Math.min(b.right, q.right), top: q.top, bottom: q.bottom }));
    };
    const round = (l: Box[]): Box | undefined => (l.length ? { left: Math.min(...l.map((q) => q.left)), right: Math.max(...l.map((q) => q.right)), top: Math.min(...l.map((q) => q.top)), bottom: Math.max(...l.map((q) => q.bottom)) } : undefined);
    const face = round(bits(ck)); if (!face) return;
    // where the dial of the sun stands under or above the clock they are one column, and they move as one
    const dial = sn && vk.classList.contains('instrument') && !vk.classList.contains('small') ? round([...bits(sn), ...Array.from(sn.querySelectorAll('svg'), (x) => rect(x)).filter((q) => q.width)]) : undefined;
    const pair = !!dial && dial.left < face.right && dial.right > face.left && (dial.top > face.bottom - 24 || dial.bottom < face.top + 24);
    const me = pair ? round([face, dial!])! : face;
    const bd = vk.querySelector<HTMLElement>('.bd')!; const B = rect(bd); const cs = getComputedStyle(bd); const lo = B.left + parseFloat(cs.paddingLeft), hi = B.right - parseFloat(cs.paddingRight);
    const beside = (q: Box) => q.top < me.bottom + 6 && q.bottom > me.top - 6;
    // a compact card with many things lets the text flow around the clock, so there each piece counts by itself
    const te = vk.querySelector<HTMLElement>('.bd>.txt'); const box = (te ? rect(te) : undefined); const flows = !!te && !box!.width;
    const words = !te ? [] : flows ? Array.from(te.children, (x) => bits(x as HTMLElement)).flat() : bits(te); const tx = round(flows ? words.filter(beside) : words); const text = tx && beside(tx) ? tx : undefined;
    const right = text ? text.left + text.right > me.left + me.right : me.left - lo < hi - me.right;
    const move = (x: number) => { for (const e of pair ? [ck, sn!] : [ck]) e.style.setProperty('translate', `${x}px`); };
    // text that begins right beside the clock moves along with it
    if (text && !flows && right && c.text_align !== 'center' && c.text_align !== 'right') {
      const W = box!.width; const room = Math.min(W - 304, Math.max(box!.right - text.right - 2, Math.min(W * 0.35, W - (this._mini ? 480 : 360))));
      if (room > 0) {
        const m = Math.floor(room); ck.style.marginLeft = `${m}px`; if (pair) sn!.style.setProperty('margin-left', `${m}px`, 'important');
        // in the middle the clock goes back until the air is the same on both sides
        const far = rect(te!).left; const back = spot === 'middle' ? Math.min(0, Math.max(-m, (far - me.right - (me.left - B.left)) / 2 - m)) : 0;
        if (back) move(Math.round(back));
      }
      return;
    }
    // the sun's path is a bow: beside the clock it only counts as wide as it is at the clock's lowest line
    const bow = (x: Element): Box => {
      const q = rect(x); const a = x.querySelector('path.arc:not(.done)'); const arc = a && rect(a); if (!arc?.height) return q;
      const y = Math.max(0, Math.min(1, (arc.bottom - me.bottom - 6) / arc.height)); const half = (arc.width / 2) * Math.sqrt(1 - y * y), mid = (arc.left + arc.right) / 2;
      return { left: mid - half, right: mid + half, top: arc.top, bottom: q.bottom };
    };
    const pic = pair ? [] : [...Array.from(vk.querySelectorAll('.sun svg'), bow), ...Array.from(vk.querySelectorAll('.sun .orb'), (x) => rect(x))].filter((q) => q.right > q.left);
    if (!pair && sn) pic.push(...bits(sn));
    const walls: Box[] = [...(text ? [text] : []), ...pic.filter(beside)];
    // the nearest thing on the side it moves towards, or the card's own edge when nothing stands there
    const near = right ? Math.min(...walls.filter((q) => q.right > me.right).map((q) => q.left)) : Math.max(...walls.filter((q) => q.left < me.left).map((q) => q.right));
    const open = !Number.isFinite(near); const end = open ? (right ? B.right : B.left) : near;
    const room = right ? Math.min(hi, end - 28) - me.right : me.left - Math.max(lo, end + 28);
    const half = (right ? end - me.right - (me.left - B.left) : me.left - end - (B.right - me.right)) / 2;
    const go = Math.floor(spot === 'middle' || open ? Math.min(half, room) : room);
    if (go > 0) move(right ? go : -go);
  }
  private _rain = new Fall();
  private _down?: Pick<Fallen, 'kind' | 'lean' | 'rain' | 'snow' | 'splash' | 'slow' | 'still'> & { cover: 0 | 1 | 2 | 3; lit: string; belly: string };
  /** the weather covers the whole card, or Instrument's window, and what falls lands on the horizon and the roofs, wherever they stand right now */
  private _pour(vk: HTMLElement, b: DOMRect) {
    const box = vk.querySelector<HTMLElement>('.front'); const d = this._down; if (!box || !d) return this._rain.set(null);
    const { cover, lit, belly, ...fall } = d; const look = `${cover}|${lit}|${belly}`;
    if (box.dataset.k !== look) { box.dataset.k = look; for (const [k, v] of Object.entries({ '--c1': mistOf(cover, lit, belly, 5), '--c2': mistOf(cover, lit, belly, 23), '--fg': mistOf(0, lit, lit, 9), '--be': belly })) box.style.setProperty(k, v); }
    const cv = box.querySelector('canvas'); const glow = box.querySelector<HTMLElement>('.glow') ?? undefined;
    // the box is placed inside its parent's frame, and everything in it is counted from the card's
    const up = box.parentElement!, o = rect(up); const cx = b.x + vk.clientLeft, cy = b.y + vk.clientTop; const W = vk.clientWidth, H = vk.clientHeight;
    const put = (x: number, y: number, w: number, h: number, floor?: number) => { for (const [k, v] of Object.entries({ left: x + cx - o.x - up.clientLeft, top: y + cy - o.y - up.clientTop, width: w, height: h, '--fl': floor ?? h })) box.style.setProperty(k, `${v.toFixed(1)}px`); return { ...fall, glow, w, h, floor }; };
    const view = vk.querySelector<SVGElement>('.sun .view'); const v = view && rect(view); const house = this.config!.house !== false, trees = this._sun?.trees ?? house;
    if (!v?.height) return this._rain.set(cv, { ...put(0, 0, W, H), ground: 0, roof: () => undefined, words: [], size: 1 });
    const left = v.x - cx, top = v.y - cy;
    if (this._inst) {
      // the window's own drawing: its middle is 200, its lower edge 146, and the house stands 2 to the left and 30 further down
      const k = v.width / 316; const at = 74;
      return this._rain.set(cv, { ...put(left + (at - 42) * k, top + 20 * k, 252 * k, 126 * k, 122 * k), ground: 3 * k, words: [], size: 0.62, roof: (x) => { const y = topAt(x / k + at + 2, house, trees); return y === undefined ? undefined : (y + 10) * k; } });
    }
    const k = v.height / 148; const floor = top + 121 * k;
    // on a wide card the ground goes on below the picture, down to the card's edge
    const deep = W >= 620 && !this.hasAttribute('stacked') && !!view!.closest('.last');
    const words = Array.from(view!.querySelectorAll('text')).filter((x) => x.textContent).map((x) => { const q = rect(x); return { left: q.left - cx, right: q.right - cx, top: q.top - cy }; });
    this._rain.set(cv, { ...put(0, 0, W, H, floor), ground: Math.max(0, Math.min(H, top + (deep ? 168 : 148) * k) - floor - 4), words, size: 1, roof: (x) => { const y = topAt((x - left) / k, house, trees); return y === undefined ? undefined : top + y * k; } });
  }
  /** the light comes from where the sun is drawn, and no star lies on a word */
  private _place() { measuring(this, () => this._stand()); }
  private _stand() {
    const vk = this.renderRoot?.querySelector<HTMLElement>('.vk'); const w = vk?.clientWidth;
    if (!vk || !w) return;
    glide(this.renderRoot as ShadowRoot, !lessMotion());
    vk.querySelectorAll<HTMLElement>('.bts.lanes').forEach(evenGrid);
    const gr = vk.querySelector<HTMLElement>('.gr'); if (gr) vk.style.setProperty('--gb', `${gr.offsetHeight}px`);
    this._slide(vk); this._lift(vk, w);
    const b = rect(vk); const orb = vk.querySelector('.orb');
    if (orb && b.width) {
      const a = rect(orb);
      vk.style.setProperty('--sx', `${(a.x + a.width / 2 - b.x).toFixed(0)}px`); vk.style.setProperty('--sy', `${(a.y + a.height / 2 - b.y).toFixed(0)}px`);
    }
    this._pour(vk, b);
    const sv = vk.querySelector('.stars');
    if (!sv) return;
    const no: DOMRect[] = []; const r = document.createRange();
    const walk = document.createTreeWalker(vk.querySelector('.bd')!, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) { r.selectNodeContents(n); no.push(...rects(r)); }
    vk.querySelectorAll('.al, .bt, .p i, .wx ha-icon, .hi, .orb').forEach((e) => no.push(rect(e)));
    const H = vk.clientHeight; const count = Math.min(STARS.length, Math.max(18, Math.round((w * H) / 3400)));
    const free = STARS.slice(0, count).filter((s) => { const x = b.x + (s.x / 100) * w, y = b.y + (s.y / 100) * H; return !no.some((q) => q.width && x > q.left - 7 && x < q.right + 7 && y > q.top - 4 && y < q.bottom + 4); });
    const mark = `${w}|${H}|${free.map((s) => STARS.indexOf(s)).join()}`;
    if (sv.getAttribute('data-k') === mark) return;
    sv.setAttribute('data-k', mark);
    sv.replaceChildren(...free.map((s, i) => {
      const e = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      for (const [k, v] of Object.entries({ cx: `${s.x.toFixed(1)}%`, cy: `${s.y.toFixed(1)}%`, r: s.r.toFixed(1), opacity: s.o.toFixed(2), class: i % 7 ? '' : 'tw' })) e.setAttribute(k, v);
      return e;
    }));
  }
}
/** a small thing that happens at each moment */
const FX = (k: string) => k === 'midnight' ? html`<div class="fx"><i class="met" style="left:12%;top:9%;--d:.7s"></i><i class="met" style="left:46%;top:3%;--d:1.7s"></i><i class="met" style="left:28%;top:20%;--d:2.7s"></i></div>`
  : k === 'rising' ? html`<div class="fx"><div class="wash"></div>${[[44, 0, 17], [40, 0.35, 14], [49, 0.5, 13], [36, 0.8, 12], [53, 1, 12], [47, 1.35, 10]].map(([y, d, w]) => html`<div class="fly" style="--y:${y}%;--d:${d}s;--w:${w}px"><svg viewBox="0 0 24 10"><path style="animation-delay:${-d}s" d="M1 3Q7 0 12 8Q17 0 23 3"/></svg></div>`)}</div>`
  : k === 'dawn' ? html`<div class="fx"><i class="mist" style="--y:92px;--d:0s"></i><i class="mist" style="--y:118px;--d:-3s"></i></div>`
  : k === 'setting' ? html`<div class="fx"><div class="wash"></div></div>` : nothing;

if (!customElements.get('curio-welcome')) customElements.define('curio-welcome', CurioWelcome);
