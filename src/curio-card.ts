/*!
 * Curio Card v2 for Home Assistant
 * https://github.com/oreskov/curio-card  -  MIT licence
 */
import { timerEmpty } from './render/more';
import { moreButton, NarrowLanes, narrowCss } from './narrow';
import { glide } from './render/glide';
import { LitElement, html, nothing, css, type PropertyValues } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { CardConfig, HomeAssistant, Item, SectionItem, ActionConfig, ThemeId, CustomButton, TitleButton } from './types';
import { translator, fill, type Translator } from './i18n';
import { createItemSource, type Group, type ItemList } from './engine/items';
import { toNum, takeWake, clock } from './engine/filter';
import { fetchHistory } from './engine/history';
import { loadScaleFont } from './fonts/scale-font';
import { barStyle } from './render/meter';
import { pressed, type Span } from './render/numbers';
import { cssColor } from './engine/color';
import { renderItem, setTextAlign, type AlarmView, type LightMode, type RenderCtx } from './render/item';
import { baseStyles } from './themes/base';
import { themeStyles, THEMES } from './themes/index';
import { lightStyles } from './themes/light';
import { I } from './render/icons';
import { interact, type Gesture } from './interact';
import './editor/editor';
import { isSeparator, lineFor, type CurioLine, type SeparatorConfig } from './separator';
import { heldIn, isFrame, type CurioFrame } from './frame';
import './welcome';
import './messages';
import type { CurioMessages } from './messages';
import { isMessages } from './messages-data';
import type { CurioWelcome } from './welcome';
import { resolveAction, tipOf } from './engine/action';
import { canOff, fitAction, offCalls } from './engine/fit';
import { summaryOf } from './engine/summary';
import { foretell, turnedOn } from './engine/target';
import { onScreen, screenNow } from './screen';
import { keepPixels } from './pixels';
import { fitCorner, unfitCorner } from './corner';
import { measuring, rect, wide } from './size';
import { fitOver } from './over';
import { blocksOf, forScreen, isWelcome, type WelcomeConfig } from './welcome-data';
import { AS, sees, viewerOf, type Viewer, type Who } from './viewer';
import { byPerson, cardFor } from './personal-card';
import { isLight, schemeClasses, LIGHT_THEMES } from './scheme';
import { ledBy, ledCss } from './leads';
import { editing, markCss, markOf } from './marks';
import { arriving, isOut, isShutIn, join, leave, litOf, onReveal, revealOf, stir, tellsCard, type Reveal, type Shy } from './reveal';
import { PV, inPreview, previewBar, pvScreen, within } from './arrange';
import { filled } from './render/cover';
import { moveFocus } from './focus';
import { byFinger, pin, windowSize } from './stick';

/** where a button on the title's line stands: by the title, or on one of the sides of the summary */
type TitlePlace = 'left' | 'before' | 'after';
const titlePlace = (cfg: CardConfig, b: TitleButton): TitlePlace => (b.place === 'left' || b.place === 'before' || b.place === 'after' ? b.place : cfg.title_buttons_pos === 'before' ? 'before' : 'after');
export const CARD_VERSION = '2.1.0';
const HISTORY_REFRESH_MS = 10 * 60_000;
const HISTORY_MAX = 30;

function loadFonts() {
  if (document.getElementById('curio-fonts')) return;
  const link = document.createElement('link');
  link.id = 'curio-fonts';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400;500;600;700&family=Share+Tech+Mono&display=swap';
  document.head.appendChild(link);
}

const TOGGLE_KINDS = new Set(['light', 'toggle', 'fan', 'humidifier']);
/** what turn off all may turn off */
const OFF_DOMAINS = new Set(['light', 'switch', 'fan', 'input_boolean', 'humidifier', 'siren', 'media_player']);

// the edge fades of scrolling text are animated custom properties, so they must be registered
for (const name of ['--cc-fl', '--cc-fr']) {
  try { (CSS as any).registerProperty?.({ name, syntax: '<length>', inherits: false, initialValue: '0px' }); } catch { /* already registered */ }
}
// the light that travels round an item's edge turns this angle
try { (CSS as any).registerProperty?.({ name: '--cc-ang', syntax: '<angle>', inherits: false, initialValue: '0deg' }); } catch { /* already registered */ }

/** the entities under a heading or line, down to the next one */
function below(rows: (Item | SectionItem)[], r: SectionItem): Item[] {
  const out: Item[] = [];
  for (let i = rows.indexOf(r) + 1; i < rows.length && !(rows[i] as SectionItem).section; i++) out.push(rows[i] as Item);
  return out;
}
/** what can be on, open or playing. A temperature or a person has a value all day, and that is no reason to move */
const LIVELY = new Set(['light', 'switch', 'input_boolean', 'fan', 'media_player', 'cover', 'valve', 'binary_sensor', 'climate', 'humidifier', 'water_heater', 'vacuum', 'lawn_mower', 'siren', 'timer', 'lock']);
const isOn = (i: Item) => LIVELY.has(i.domain) && i.active && i.so?.state !== 'paused';

export class CurioCard extends LitElement implements Shy {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
    _history: { state: true },
    _closed: { state: true },
    _sel: { state: true },
    _flash: { state: true },
    _ctl: { state: true },
    _autoW: { state: true },
    preview: { type: Boolean },
    _pvTick: { state: true },
    _pvAvail: { state: true },
  };
  /** set by Home Assistant when the card is the editor's preview */
  preview = false;
  private _pvTick = 0;
  private _pvOn = false;
  /** the room in the editor's preview pane, from the card's left edge to the pane's right edge */
  private _pvAvail = 0;
  /* Home Assistant keeps a card in the preview about as wide as a dashboard column, while the pane is often much wider.
     The preview frame may reach past the card to the pane's edge, so full width and tablet show what they say. */
  private _roW = -1;

  private _pvMeasure() {
    if (!this._pvOn || within(this, 'curio-frame')) return;
    const me = this.getBoundingClientRect();
    // measured with the frame at the card's own width, so a pane that grows with its content can't make it grow again
    const pvw = this.renderRoot.querySelector<HTMLElement>('.pvw');
    const was = pvw?.style.width ?? '';
    if (pvw) pvw.style.width = `${me.width}px`;
    let el: Element | null = this;
    let avail = me.width;
    for (let i = 0; i < 14 && el; i++) {
      const up: Element | null = el.parentElement ?? ((el.getRootNode() as ShadowRoot).host ?? null);
      if (!up) break;
      const r = up.getBoundingClientRect();
      if (r.width > me.width + 40) {
        const cs = getComputedStyle(up);
        avail = r.right - parseFloat(cs.paddingRight || '0') - me.left;
        break;
      }
      el = up;
    }
    if (pvw) pvw.style.width = was;
    // never past the window, and never more than the pane had before the frame grew
    avail = Math.max(me.width, Math.floor(Math.min(avail, window.innerWidth - me.left - 16)));
    // a width the host already has needs no measured frame: the css max-width does it, and nothing can swing
    const target = PV.w === 'm' ? 360 : PV.w === 't' ? 768 : Infinity;
    if (target <= me.width + 1) avail = 0;
    if (Math.abs(avail - this._pvAvail) <= 4) return;
    // a pane whose width follows the card can swing between two widths; once it goes back and forth, hold still
    const now = performance.now();
    if (now < this._pvHold) return;
    const h = this._pvHist.filter((x) => now - x.t < 1500);
    if (h.length >= 2 && Math.abs(h[h.length - 2].v - avail) <= 4) { this._pvHold = now + 4000; this._pvHist = []; return; }
    this._pvHist = [...h, { v: avail, t: now }].slice(-4);
    this._pvAvail = avail;
  }
  private _pvHist: { v: number; t: number }[] = [];
  private _pvHold = 0;

  hass?: HomeAssistant;
  private _config?: CardConfig;
  private _source?: ReturnType<typeof createItemSource>;
  private _history: Record<string, number[]> = {};
  private _historyKey = '';
  private _historyAt = 0;
  private _closed = new Set<string>();
  private _sel: string | null = null;
  private _flash = new Set<string>();
  private _ctl: string | null = null;
  /** automatic item width (px at size M) that fits the widest row of chips and buttons */
  private _autoW = 0;
  private _ctlTimer?: number;
  private _modes = new Map<string, LightMode>();
  private _drag = new Map<string, { v: number; until: number }>();
  private _list?: ItemList;

  static getConfigElement() {
    return document.createElement('curio-card-editor');
  }

  /** a new card starts blank, so the editor opens on the recipes */
  static getStubConfig(): Partial<CardConfig> {
    return {};
  }

  setConfig(config: CardConfig) {
    if (!config || typeof config !== 'object') throw new Error('Invalid configuration');
    this._config = config;
    this._source = createItemSource(config);
    // with something for some persons, the settings are worked out again for the one who looks
    this._shared = !isSeparator(config) && !isWelcome(config) && !isFrame(config) && !isMessages(config) && byPerson(config) ? config : undefined;
    this._me = undefined;
    this._historyKey = '';
    const had = this._rv; this._rv = revealOf(config); this.connectedWhileHidden = !!this._rv || !!config.hide_when_empty || isWelcome(config) || isFrame(config) || isMessages(config);
    if (!isFrame(config)) this._held = undefined;
    if (!isMessages(config)) { this._msgs?.rest(); this._msgs = undefined; }
    if (this._rv) { join(this); if (this.hass) this._show(true); else if (!isOut(this._rv)) this._visible(false); } else if (had) { leave(this); this._visible(true); }
  }

  getCardSize(): number | Promise<number> {
    if (isSeparator(this._config) || isMessages(this._config)) return 1;
    if (isWelcome(this._config)) return forScreen(this._config as WelcomeConfig, screenNow()).size === 'compact' ? 2 : 5;
    if (this._held) return this._held.size();
    const n = this._list?.count ?? 4;
    const l = this._config?.layout ?? 'tiles';
    return l === 'chips' ? 2 : l === 'list' ? 1 + n : 1 + Math.ceil(n / 2) * 3;
  }

  getGridOptions() {
    // a separator is as tall as its line and reaches across the whole section
    if (isSeparator(this._config)) return { columns: 'full', min_columns: 3, rows: 'auto' };
    // the sky is made for the width
    if (isWelcome(this._config)) return { columns: 'full', min_columns: 6, rows: 'auto' };
    if (isFrame(this._config) || isMessages(this._config)) return { columns: 12, min_columns: 3, rows: 'auto' };
    const l = this._config?.layout ?? 'tiles';
    return { columns: l === 'list' || l === 'chips' ? 6 : 12, min_columns: 3, rows: 'auto' };
  }

  private _ro?: ResizeObserver;

  private _pxOff?: () => void;
  connectedCallback() {
    super.connectedCallback();
    this._pxOff = keepPixels(this);
    loadFonts();
    AS.on.add(this._as);
    this._rvOff?.(); this._rvOff = onReveal(this._relight); arriving();
    if (this._rv) join(this);
    if (this._msgs || this.preview) this.requestUpdate();
    window.addEventListener('resize', this._onWinResize);
    document.fonts?.addEventListener?.('loadingdone', this._onFonts);
    // Only a new width calls for a new fit. Fitting changes the card's height, and refitting on that made the buttons
    // jump back and forth without end (seen on a phone in the editor's preview)
    this._ro ??= new ResizeObserver((entries) => {
      const w = Math.round(entries[entries.length - 1]?.contentRect.width ?? 0);
      if (w === this._roW) return;
      this._roW = w;
      this._pvMeasure();
      this._refit();
    });
    this._ro.observe(this);
    this._screenOff?.(); this._screenOff = onScreen(this._onScreen); PV.on.add(this._onScreen);
    if (!this._peekOn) {
      this._peekOn = true;
      // a long press on a button that shows only its icon shows its name for a moment
      let timer: number | undefined;
      const cancel = () => { clearTimeout(timer); timer = undefined; };
      this.renderRoot.addEventListener('pointerdown', (e) => {
        cancel();
        const el = (e.composedPath() as Element[]).find((x) => (x.classList?.contains('icn') || x.classList?.contains('lk-i')) && !x.hasAttribute('data-hold'));
        if (!el) return;
        timer = window.setTimeout(() => {
          timer = undefined;
          // the click that ends the press only showed the name
          const ac = new AbortController();
          el.addEventListener('click', (c) => { c.stopImmediatePropagation(); c.preventDefault(); }, { capture: true, once: true, signal: ac.signal });
          setTimeout(() => ac.abort(), 1600);
          el.classList.add('peek');
          setTimeout(() => el.classList.remove('peek'), 1600);
        }, 450);
      }, true);
      for (const t of ['pointercancel', 'scroll']) this.renderRoot.addEventListener(t, cancel, true);
      this.renderRoot.addEventListener('click', (e) => { this._selFrom = (e.composedPath() as HTMLElement[]).find((x) => x.classList?.contains('selb') || x.dataset?.e) ?? this._selFrom; }, true);
      this.renderRoot.addEventListener('pointerup', () => { if (timer) cancel(); }, true);
    }
  }
  /** everything that depends on the room there is, or on the letters, once more. A card that comes out for the first time is drawn
      before its place on the dashboard opens, so the first measuring found nothing */
  private _refit() {
    if (!this.hasUpdated || !this._roW) return;
    measuring(this, () => {
      this._unfit(); this._fitWide(); if (!this._rest) this._fitWidth();
      this._fitWide(); this._fitButtons(); this._fitSegs(); this._narrow(); fitOver(this.renderRoot); this._fitTall(); this._fitMarquee(); this._fitWide();
    });
  }
  /** a font that arrives gives every word another width */
  private _onFonts = () => { if (!this.hidden) this._refit(); };
  private _peekOn = false;
  private _draws: number[] = [];
  private _rest = false;
  private _onWinResize = () => this._pvMeasure();
  /** only a welcome can look different on another kind of screen */
  private _onScreen = () => { if (isWelcome(this._config)) this.requestUpdate(); };
  private _screenOff?: () => void;

  disconnectedCallback() {
    super.disconnectedCallback();
    this._ro?.disconnect();
    window.removeEventListener('resize', this._onWinResize);
    document.fonts?.removeEventListener?.('loadingdone', this._onFonts);
    this._screenOff?.(); this._pxOff?.(); PV.on.delete(this._onScreen); AS.on.delete(this._as); this._rvOff?.();
    editing(this as any, this.hass, false); this._menuOff(); this._nar.menu.drop(); this._msgs?.rest();
    this._alv = null; clearInterval(this._alTick); this._alTick = undefined;
    clearTimeout(this._wakeT); this._wakeT = undefined; this._wakeAt = Infinity;
  }

  /* A rule with "for" (in more than 10 min) comes true when time passes, without any new state: draw again then. */
  private _wakeT?: ReturnType<typeof setTimeout>;
  private _wakeAt = Infinity;
  protected willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    takeWake();
    this._forMe();
    // Synlighed may have opened or closed the card: the buttons, and the cards it takes turns with, are to know
    if (this._rv) setTimeout(() => { const m = this.mayShow(); if (m !== this._could) { this._could = m; stir(); } });
  }
  /** the card's settings as everybody shares them, only kept when somebody has something of their own or is left out of something */
  private _shared?: CardConfig;
  private _me?: Viewer;
  private _forMe() {
    if (!this._shared || !this.hass) return;
    this._pvOn = inPreview(this);
    const me = (this._pvOn && AS.who) || viewerOf(this.hass);
    if (this._me && this._me.id === me.id && this._me.name === me.name) return;
    this._me = me;
    this._config = cardFor(this._shared, me);
    this._source = createItemSource(this._config, me);
    this._historyKey = '';
  }
  private _wake() {
    const w = takeWake();
    if (!this.isConnected) return;
    if (w === this._wakeAt && this._wakeT) return;
    clearTimeout(this._wakeT); this._wakeT = undefined; this._wakeAt = w;
    if (w === Infinity) return;
    // a little after, so the time has surely passed; long waits check again (timers can't wait more than ~24 days)
    this._wakeT = setTimeout(() => { this._wakeT = undefined; this._wakeAt = Infinity; this.requestUpdate(); }, Math.min(Math.max(w - clock.now() + 250, 250), 864e5));
  }

  /* ---------------- actions ---------------- */

  private _call = (domain: string, service: string, data: Record<string, unknown>) => {
    // a player that cannot both play and pause is stopped or started instead
    if (service === 'media_play_pause' && typeof data.entity_id === 'string') return this._fit(data.entity_id, 'media_player.media_play_pause');
    this._do(domain, service, data);
  };

  private _do(domain: string, service: string, data: Record<string, unknown>) {
    this.hass?.callService(domain, service, data).catch((e: unknown) => console.error('curio-card:', e));
  }

  /** an action on one entity, done with what it can. What it cannot do at all opens its details */
  private _fit(id: string, service: string) {
    const act = { action: 'perform-action', perform_action: service, target: { entity_id: id } } as ActionConfig; this._soon(act);
    fitAction(this.hass, act).forEach((a: any) => {
      if (a.action === 'more-info') return this._moreInfo(id);
      const [d, s] = a.perform_action.split('.'); this._do(d, s, { ...a.data, ...a.target });
    });
  }

  private _moreInfo(entityId: string) {
    this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true }));
  }

  /** "current" in a button's action means the item's own entity, and a service with an empty target is sent to the item */
  private _resolve(it: Item, action: ActionConfig, autoTarget = true): ActionConfig { return resolveAction(this.hass, it.id, action, autoTarget); }

  private _button = (it: Item, b: CustomButton, g: Gesture, i: number) => {
    const act = g === 'tap' ? b.tap_action : g === 'hold' ? b.hold_action : b.double_tap_action;
    // a long press on a button showing only its icon shows its name instead (see connectedCallback)
    if (act?.action === 'none') return;
    if (!act) { if (g === 'hold' && !this.renderRoot.querySelector('.ob.peek')) this._moreInfo(b.entity ?? it.id); return; }
    // a button that shows how something is says so itself. Any other, such as a script, lights up for a moment to say it was pressed
    const key = `${it.key}|b${i}`;
    this._flash = new Set(this._flash).add(key);
    setTimeout(() => { const s = new Set(this._flash); s.delete(key); this._flash = s; }, 1200);
    this._runAction(it, this._resolve(it, act), g);
  };

  private _runAction(it: Item, action: ActionConfig, g: Gesture) { this._soon(action, it.id); fitAction(this.hass, action, it.id).forEach((a) => this._sendAction(it, a, g)); }

  private _soon(action: ActionConfig, own?: string) { foretell(this.hass, action, own, () => this.requestUpdate()); }

  private _sendAction(it: Item, action: ActionConfig, g: Gesture) {
    if (action.action === 'none') return;
    if (action.action === 'more-info' && !action.entity) return this._moreInfo(it.id);
    const key = g === 'tap' ? 'tap_action' : g === 'hold' ? 'hold_action' : 'double_tap_action';
    this.dispatchEvent(new CustomEvent('hass-action', { detail: { config: { entity: action.action === 'toggle' && typeof action.entity === 'string' ? action.entity : it.id, [key]: action }, action: g }, bubbles: true, composed: true }));
  }

  private _defaultTap(it: Item) {
    if (it.unavailable) return this._moreInfo(it.id);
    if (TOGGLE_KINDS.has(it.kind)) return this._fit(it.id, 'homeassistant.toggle');
    // someone who doesn't get the play button doesn't get it by tapping the player either
    if (it.kind === 'media' && it.row._no?.some((x) => x === 'media_play' || x === 'media_buttons')) return this._moreInfo(it.id);
    if (it.kind === 'media') return this._fit(it.id, it.so?.state === 'off' ? 'homeassistant.toggle' : 'media_player.media_play_pause');
    const cl = it.row.controls ?? this._config?.controls;
    // a timer is started and paused like a player, unless its buttons are taken away
    if (it.kind === 'timer') {
      if ((it.row.show_controls ?? this._config?.show_controls) === false || (Array.isArray(cl) && cl.includes('timer_time') && !cl.includes('timer_buttons')) || it.row._no?.some((x) => x === 'timer_play' || x === 'timer_buttons')) return this._moreInfo(it.id);
      const lay = this._config?.layout ?? 'tiles';
      if (timerEmpty(it.so)) return lay === 'tiles' || lay === 'list' ? this._toggleSel({ key: `${it.key}:ch:dur` } as Item) : this._moreInfo(it.id);
      return this._call('timer', it.so?.state === 'active' ? 'pause' : 'start', { entity_id: it.id });
    }
    if (it.kind === 'select' && it.options?.length && (it.row.show_controls ?? this._config?.show_controls) !== false && (!Array.isArray(cl) || cl.includes('select')) && !it.row._no?.includes('select')) return this._toggleSel(it);
    if (it.kind === 'scene') {
      if (it.domain === 'button' || it.domain === 'input_button') return this._call(it.domain, 'press', { entity_id: it.id });
      return this._call(it.domain, 'turn_on', { entity_id: it.id });
    }
    // in the grid and chips there is no room for buttons, so a tap opens the alarm's panel; nothing happens before a second choice
    const lay = this._config?.layout ?? 'tiles';
    if (it.kind === 'alarm' && (lay === 'grid' || lay === 'chips') && (it.row.show_controls ?? this._config?.show_controls) !== false) return this._al.open(it, 'pick');
    this._moreInfo(it.id);
  }

  /* ---------------- alarm ---------------- */
  private _alv: (AlarmView & { k: string; id: string; from: string; open?: unknown }) | null = null;
  private _alAsk: { k: string; until: number } | null = null;
  private _alFail = new Map<string, number>();
  private _alDef = new Map<string, boolean>();
  private _alIdle?: number;
  private _alWait?: number;
  private _alTick?: number;
  private _alEl?: HTMLElement;
  /** where the panel stands from its item, and what that was chosen by */
  private _alAt?: { size: string; h: number; y: number; dx: number; dy: number };
  /** thirty seconds without a touch close the panel and forget the code */
  private _alTouch() { clearTimeout(this._alIdle); if (this._alv) this._alIdle = window.setTimeout(() => { this._alv = null; this.requestUpdate(); }, 30000); }
  private _al: RenderCtx['al'] = {
    view: (it) => (this._alv?.k === it.key ? this._alv : null),
    open: (it, act) => { this._alv = { k: it.key, id: it.id, act, code: '', from: it.so?.state ?? '' }; this._alTouch(); this.requestUpdate(); },
    close: (it) => { if (this._alv?.k !== it.key) return; this._alv = null; clearTimeout(this._alWait); clearTimeout(this._alIdle); this.requestUpdate(); },
    key: (it, key) => { const v = this._alv; if (!v || v.k !== it.key || v.busy) return; v.code = key === '<' ? v.code.slice(0, -1) : (v.code + key).slice(0, 32); v.err = undefined; this._alTouch(); this.requestUpdate(); },
    text: (it, x) => { const v = this._alv; if (!v || v.k !== it.key) return; v.code = x; v.err = undefined; this._alTouch(); this.requestUpdate(); },
    send: (it, act, code) => {
      const svc = act === 'disarm' ? 'alarm_disarm' : act === 'bypass' ? 'alarm_arm_custom_bypass' : `alarm_arm_${act}`;
      const v = this._alv;
      const fail = (err: string) => { if (v && this._alv === v) { v.busy = false; v.code = ''; v.err = err; this.requestUpdate(); } };
      if (act !== 'disarm') this._alFail.set(it.id, Date.now() + 60000);
      if (v) { v.busy = true; v.from = it.so?.state ?? ''; v.open = it.so?.attributes.open_sensors; v.act = v.act === 'pick' ? 'pick' : act; this.requestUpdate();
        // some alarms (Alarmo, MQTT) say nothing about a wrong code: when the state has not moved, the card says just that
        clearTimeout(this._alWait); this._alWait = window.setTimeout(() => fail('al_noanswer'), 5000); }
      this.hass?.callService('alarm_control_panel', svc, code ? { entity_id: it.id, code } : { entity_id: it.id }, undefined, !v)
        .catch((e: any) => { clearTimeout(this._alWait);
          // sent on a default code that is gone or wrong: ask for the code after all
          if (!code && it.so?.attributes.code_format && this._alDef.get(it.id)) { this._alDef.set(it.id, false); return this._al.open(it, act); } fail(e?.translation_key === 'invalid_code' || /code/i.test(String(e?.message)) ? 'al_wrong' : 'al_error'); });
    },
    armed: (k) => this._alAsk?.k === k && this._alAsk.until > Date.now(),
    arm: (k) => { this._alAsk = k ? { k, until: Date.now() + 3000 } : null; this.requestUpdate(); if (k) setTimeout(() => this.requestUpdate(), 3050); },
    failed: (it) => (this._alFail.get(it.id) ?? 0) > Date.now(),
    hasDefault: (it) => {
      if (!this._alDef.has(it.id)) { this._alDef.set(it.id, false);
        // only whether a default code is set matters here; the code itself is not kept
        this.hass?.callWS<any>({ type: 'config/entity_registry/get', entity_id: it.id }).then((r) => { if (r?.options?.alarm_control_panel?.default_code) { this._alDef.set(it.id, true); this.requestUpdate(); } }).catch(() => undefined); }
      return this._alDef.get(it.id)!;
    },
  };
  /** the panel: a sheet from the bottom on a phone, beside its item elsewhere, always in the browser's top layer */
  private _syncAlarm() {
    const v = this._alv;
    // done when the state moved, or when the alarm answers that something is open; the item then says what
    const so = v ? this.hass?.states[v.id] : undefined;
    if (v && v.busy && (!so || so.state !== v.from || (so.attributes.open_sensors && so.attributes.open_sensors !== v.open))) { this._alv = null; clearTimeout(this._alWait); clearTimeout(this._alIdle); this.requestUpdate(); return; }
    // an alarm that is gone takes its panel with it
    if (v && (!so || so.state === 'unavailable')) { this._alv = null; clearTimeout(this._alWait); clearTimeout(this._alIdle); this.requestUpdate(); return; }
    const run = (this._list?.rows ?? []).some((r) => ((r as Item).kind === 'alarm' && /^(arming|pending|triggered)$/.test((r as Item).so?.state ?? '')) || ((r as Item).kind === 'timer' && (r as Item).so?.state === 'active'));
    if (run && !this._alTick) this._alTick = window.setInterval(() => this.requestUpdate(), 1000);
    if (!run && this._alTick) { clearInterval(this._alTick); this._alTick = undefined; }
    for (const r of this._list?.rows ?? []) if ((r as Item).kind === 'alarm' && (r as Item).so?.attributes.code_format) this._al.hasDefault(r as Item);
    const m = this.renderRoot.querySelector<HTMLElement>('.alpanel');
    if (!m) { this._alEl = undefined; return; }
    if (m !== this._alEl) { this._alEl = m; this._alAt = undefined; try { if (!m.matches(':popover-open')) m.showPopover(); } catch { m.classList.add('nopop'); } }
    // the panel keeps the focus, so a keyboard can type the code and Escape shuts it
    const f = (this.renderRoot as ShadowRoot).activeElement;
    if (!f || !m.contains(f)) (m.querySelector<HTMLElement>('.aldots input') ?? m).focus({ preventScroll: true });
    const sheet = window.innerWidth < 600;
    m.classList.toggle('sheet', sheet);
    if (sheet) { this._alAt = undefined; for (const k of ['left', 'top', 'position']) m.style.removeProperty(k); return; }
    const a = this.renderRoot.querySelector<HTMLElement>(`.it[data-e="${CSS.escape(v?.id ?? '')}"]`);
    if (!a) return;
    const r0 = a.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight, size = windowSize();
    // chosen once: it is drawn again every second while the alarm counts down, and must not move because the page has scrolled since
    if (!this._alAt || this._alAt.size !== size || (this._alAt.h !== h && this._alAt.y === scrollY)) {
      const hr = this.getBoundingClientRect();
      // clear of the whole card when the item is by its edge
      const r = { right: hr.right - r0.right < 40 ? hr.right : r0.right, left: r0.left - hr.left < 40 ? hr.left : r0.left, top: r0.top, bottom: r0.bottom };
      const right = r.right + 10 + w < innerWidth - 8, left = r.left - 10 - w > 8;
      const x = right ? r.right + 10 : left ? r.left - 10 - w : Math.max(8, Math.min(innerWidth - w - 8, r.right - w));
      const y = Math.max(8, Math.min(innerHeight - h - 8, right || left ? r.top : r.bottom + 8));
      this._alAt = { size, h, y: scrollY, dx: x - r0.left, dy: y - r0.top };
    }
    pin(m, a, r0.left + this._alAt.dx, r0.top + this._alAt.dy);
  }

  /** one unfolded slider per card; it closes by itself after a while without touch */
  private _setCtl = (k: string | null) => {
    this._ctl = k;
    this._armCtl();
  };

  private _armCtl() {
    clearTimeout(this._ctlTimer);
    const sec = this._config?.slider_autoclose ?? 8;
    if (this._ctl && sec > 0) this._ctlTimer = window.setTimeout(() => { if (![...this._drag.values()].some((d) => d.until === 0)) this._ctl = null; else this._armCtl(); }, sec * 1000);
  }

  private _selOpen = (it: Item) => this._sel === it.key;
  private _toggleSel = (it: Item) => {
    // a tap on the button of an open menu first closes the menu (a tap outside it); the click that follows must not open it again
    if (!this._sel && this._menuShut?.k === it.key && performance.now() - this._menuShut.t < 400) { this._menuShut = undefined; return; }
    if (this._sel && this._sel !== it.key) this._menuFocus = false;
    this._sel = this._sel === it.key ? null : it.key;
  };
  private _menuShut?: { k: string; t: number };
  /** the menu took focus from its button, so focus goes back there when it closes */
  private _menuFocus = false;
  private _menuClosed = (it: Item) => {
    if (this._sel !== it.key) return;
    this._menuShut = { k: it.key, t: performance.now() };
    this._sel = null;
  };

  /** an open select menu: show it in the top layer and place it by its button, below when there is room, else above */
  private _menuEl?: HTMLElement;
  /** the side and its room, chosen when it opens. Scrolling doesn't choose again */
  private _menuAt?: { down: boolean; room: number; vw: number; vh: number };
  private _menuScroll = () => { if (this._menuEl?.style.position !== 'absolute') this._placeMenu(); };
  private _menuSize = () => {
    const vv = window.visualViewport, at = this._menuAt; const vw = vv?.width ?? innerWidth, vh = vv?.height ?? innerHeight;
    // a phone's address bar comes and goes while the page scrolls. The keyboard takes far more
    if (at && byFinger() && at.vw === vw && Math.abs(at.vh - vh) < 130) return;
    this._menuAt = undefined; this._placeMenu();
  };
  private _placeMenu = () => {
    const m = this._menuEl;
    if (!m?.isConnected) return this._menuOff();
    const k = m.dataset.sk ?? '';
    const root = this.renderRoot as ShadowRoot;
    const esc = (x: string) => CSS.escape(x);
    const a = root.querySelector<HTMLElement>(`:is(.selb, .srcb, .grpb)[data-sk="${esc(k)}"]`) ?? (this._selFrom?.isConnected ? this._selFrom : null);
    if (!a) return;
    const by = this._nar.anchor(a), r = by.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv?.width ?? window.innerWidth, vh = vv?.height ?? window.innerHeight;
    const ox = vv?.offsetLeft ?? 0, oy = vv?.offsetTop ?? 0;
    // as wide as the longest choice needs, at least as wide as the button, and never past the screen
    const list = m.querySelector('.sm-l, .grp-panel'), st = list?.scrollTop ?? 0;
    m.style.maxHeight = 'none'; m.style.width = 'max-content'; m.style.left = '0px';
    const w = Math.round(Math.min(Math.max(m.offsetWidth + 10, r.width, 220), 360, vw - 16));
    const left = Math.round(Math.min(Math.max(8 + ox, r.right - w), ox + vw - w - 8));
    m.style.width = `${w}px`; m.style.top = '0px';
    const want = Math.min(m.scrollHeight, 420);
    const below = oy + vh - r.bottom - 14, above = r.top - oy - 14;
    const { down, room } = (this._menuAt ??= below >= want || below >= above ? { down: true, room: below, vw, vh } : { down: false, room: above, vw, vh });
    const h = Math.max(120, Math.min(want, room));
    m.style.maxHeight = `${h}px`;
    if (list) list.scrollTop = st;
    pin(m, by, left, down ? r.bottom + 6 : r.top - 6 - Math.min(h, m.offsetHeight));
    m.classList.toggle('up', !down);
  };
  private _menuOn(m: HTMLElement) {
    this._menuEl = m; this._menuAt = undefined;
    if (!this._menuWatch) { this._menuWatch = true; window.addEventListener('scroll', this._menuScroll, true); window.addEventListener('resize', this._menuSize); window.visualViewport?.addEventListener('resize', this._menuSize); }
  }
  private _menuOff() {
    this._menuEl = undefined; this._menuAt = undefined;
    if (this._menuWatch) { this._menuWatch = false; window.removeEventListener('scroll', this._menuScroll, true); window.removeEventListener('resize', this._menuSize); window.visualViewport?.removeEventListener('resize', this._menuSize); }
  }
  private _menuWatch = false;
  /** the element a select was opened from (a grid cell or chip has no button of its own) */
  private _selFrom?: HTMLElement;
  private _syncMenu() {
    const m = (this.renderRoot as ShadowRoot).querySelector<HTMLElement>('.selmenu');
    if (!m) {
      if (this._menuEl) { const k = this._menuEl.dataset.sk; this._menuOff(); if (this._menuFocus) moveFocus((this.renderRoot as ShadowRoot).querySelector<HTMLElement>(`:is(.selb, .grpb)[data-sk="${CSS.escape(k ?? "")}"]`)); this._menuFocus = false; }
      return;
    }
    const fresh = m !== this._menuEl;
    if (fresh) {
      const kb = (this.renderRoot as ShadowRoot).activeElement?.matches('.selb, .grpb') ?? false;
      try { if (!m.matches(':popover-open')) m.showPopover(); } catch { m.classList.add('nopop'); }
      this._menuOn(m);
      this._placeMenu();
      // focus the chosen choice (or the search field, with a mouse) so arrows and Escape work at once; on touch the keyboard stays down
      const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
      const target = (fine && m.querySelector<HTMLElement>('input')) || m.querySelector<HTMLElement>('.sm-l button.on') || m.querySelector<HTMLElement>('.sm-l button, .gm:not([disabled])');
      if (fine || kb) { moveFocus(target); this._menuFocus = true; }
      m.querySelector('.sm-l button.on')?.scrollIntoView({ block: 'nearest' });
    } else this._placeMenu();
  }

  private _gesture = (it: Item, g: Gesture) => {
    const cfg = this._config!;
    const own = g === 'tap' ? it.row.tap_action : g === 'hold' ? it.row.hold_action : it.row.double_tap_action;
    const card = g === 'tap' ? cfg.tap_action : g === 'hold' ? cfg.hold_action : cfg.double_tap_action;
    const act = own ?? card;
    if (act) return this._runAction(it, this._resolve(it, act, false), g);
    if (g === 'tap') this._defaultTap(it);
    else if (g === 'hold') this._moreInfo(it.id);
  };

  /* ---------------- sliders ---------------- */

  private _dragValue = (key: string) => {
    const d = this._drag.get(key);
    if (!d) return undefined;
    if (d.until && d.until < Date.now()) { this._drag.delete(key); return undefined; }
    return d.v;
  };

  private _nudges = new Map<string, number>();
  private _nudge = (key: string, v: number, commit: (v: number) => void) => {
    clearTimeout(this._nudges.get(key));
    this._drag.set(key, { v, until: Date.now() + 2900 });
    this._nudges.set(key, window.setTimeout(() => { this._nudges.delete(key); commit(v); }, 400));
    if (this._ctl) this._armCtl();
    this.requestUpdate();
    window.setTimeout(() => this.requestUpdate(), 3000);
  };

  private _slider = (key: string, el: HTMLElement, ev: PointerEvent, commit: (v: number) => void, scrolls = false, span?: Span) => {
    const r = el.getBoundingClientRect();
    // a press on one of the numbers under the line sets exactly that one, until the finger is moved
    let number = span && pressed(span, ev, r);
    const at = (x: number) => { if (number && Math.abs(x - ev.clientX) > 4) number = undefined; return number ? number.at : Math.max(0, Math.min(1, (x - r.left) / r.width)); };
    el.setPointerCapture?.(ev.pointerId);
    clearTimeout(this._nudges.get(key));
    if (this._ctl) this._armCtl();
    this._drag.set(key, { v: at(ev.clientX), until: 0 });
    this.requestUpdate();
    const move = (e: PointerEvent) => { this._drag.set(key, { v: at(e.clientX), until: 0 }); this.requestUpdate(); };
    const up = (e: PointerEvent) => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      // a finger that turned out to scroll the page sets nothing
      if (scrolls && e.type === 'pointercancel') { this._drag.delete(key); this.requestUpdate(); return; }
      const v = at(e.clientX);
      this._drag.set(key, { v, until: Date.now() + 2500 });
      commit(v);
      if (this._ctl) this._armCtl();
      window.setTimeout(() => this.requestUpdate(), 2600);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };

  private _lightMode = (it: Item): LightMode => {
    return this._modes.get(it.id) ?? 'bri';
  };

  private _setLightMode = (it: Item, m: LightMode) => {
    this._modes.set(it.id, m);
    this.requestUpdate();
  };

  /* ---------------- history ---------------- */

  private _maybeHistory(list: ItemList) {
    const cfg = this._config!;
    const layout = cfg.layout ?? 'tiles';
    if (!this.hass || (layout !== 'tiles' && layout !== 'grid')) return;
    const ids = list.rows.filter((r): r is Item => !(r as SectionItem).section && ((r as Item).kind === 'number') && (((r as Item).row.show_graph ?? cfg.show_graph) !== false || (cfg.theme === 'instrument' && ((r as Item).row.value_scale ?? cfg.value_scale) !== false))).map((r) => r.id).slice(0, HISTORY_MAX);
    const key = ids.join(',') + '|' + (cfg.graph_hours ?? 24);
    if (!ids.length || (key === this._historyKey && Date.now() - this._historyAt < HISTORY_REFRESH_MS)) return;
    this._historyKey = key;
    this._historyAt = Date.now();
    fetchHistory(this.hass, ids, cfg.graph_hours ?? 24)
      .then((h) => (this._history = h))
      .catch((e) => console.warn('curio-card: history', e));
  }


  /* ---------------- the title's line: buttons and a tappable summary ---------------- */

  /** what "turn off all" reaches: what the card shows and is on, never automations or covers */
  private _onNow(items: Item[]) { return items.filter((i) => i.active && !i.unavailable && OFF_DOMAINS.has(i.domain) && canOff(this.hass, i.id)).map((i) => i.id); }

  private _armed = new Map<string, number>();
  /** a second press within three seconds runs it; the first only asks */
  private _confirm(key: string, run: () => void) {
    if ((this._armed.get(key) ?? 0) > Date.now()) { this._armed.delete(key); run(); this.requestUpdate(); return; }
    this._armed.set(key, Date.now() + 3000);
    this.requestUpdate();
    setTimeout(() => { if ((this._armed.get(key) ?? 0) <= Date.now()) { this._armed.delete(key); this.requestUpdate(); } }, 3050);
  }
  private _isArmed(key: string) { return (this._armed.get(key) ?? 0) > Date.now(); }

  private _allOff(items: Item[]) { const ids = this._onNow(items); if (this.hass) offCalls(this.hass, ids).forEach((c) => this._call(c.domain, c.service, c.data)); }

  private _titleAction(b: TitleButton, g: Gesture) {
    const act = g === 'tap' ? b.tap_action : g === 'hold' ? b.hold_action : b.double_tap_action;
    if (act?.action === 'none') return;
    if (!act) { if (g === 'hold' && b.entity) this._moreInfo(b.entity); return; }
    const a: any = { ...act };
    if (a.action === 'call-service') { a.action = 'perform-action'; a.perform_action = a.service; delete a.service; }
    const ent = a.entity ?? b.entity ?? a.target?.entity_id;
    if (a.action === 'more-info' && typeof ent === 'string') return this._moreInfo(ent);
    const key = g === 'tap' ? 'tap_action' : g === 'hold' ? 'hold_action' : 'double_tap_action';
    this._soon(a, typeof ent === 'string' ? ent : undefined);
    fitAction(this.hass, a, typeof ent === 'string' ? ent : undefined).forEach((x) => this.dispatchEvent(new CustomEvent('hass-action', { detail: { config: { entity: typeof ent === 'string' ? ent : undefined, [key]: x }, action: g }, bubbles: true, composed: true })));
  }

  /** the buttons on the title's line that stand in one of its places */
  private _titleButtons(cfg: CardConfig, items: Item[], t: Translator, place: TitlePlace) {
    const list = (cfg.title_buttons ?? []).filter(Boolean);
    if (!list.some((b) => titlePlace(cfg, b) === place)) return nothing;
    const anyOn = this._onNow(items).length > 0;
    const shown = list.map((b, i) => [b, i] as const).filter(([b]) => litOf(b.tap_action) !== 'closed' && titlePlace(cfg, b) === place && ((b.when ?? (b.type === 'all_off' ? 'on' : 'always')) === 'on' ? anyOn : true));
    if (!shown.length) return nothing;
    return html`<div class="tbtns">${shown.map(([b, i]) => {
      const key = `tb${i}`;
      const off = b.type === 'all_off';
      const confirm = b.confirm ?? off;
      const armed = this._isArmed(key);
      const name = armed ? t('tb_again') : b.name ?? (off ? t('tb_all_off') : '');
      const icon = b.icon || (off ? 'mdi:power' : b.entity ? '' : 'mdi:gesture-tap-button');
      const so = !b.icon && b.entity ? this.hass?.states[b.entity] : undefined;
      const show = armed ? 'both' : b.show ?? 'auto';
      const col = cssColor(b.color);
      const tip = name ? '' : tipOf(this.hass, t, b.tap_action ?? (b.entity ? { action: 'more-info' } : undefined), b.entity);
      const lit = litOf(b.tap_action); const tells = !!lit && tellsCard(b.tap_action);
      const by = off || lit || !b.tap_action ? undefined : turnedOn(this.hass, b.entity ? { action: 'toggle', entity: b.entity } : b.tap_action);
      const on = lit ? lit === 'on' : !!by?.on;
      const does = (a?: ActionConfig) => !!a?.action && a.action !== 'none';
      const inert = !off && !does(b.tap_action) && !does(b.double_tap_action) && (b.hold_action ? !does(b.hold_action) : !b.entity);
      const run = (g: Gesture) => {
        if (g === 'tap' && off) return confirm ? this._confirm(key, () => this._allOff(items)) : this._allOff(items);
        if (g === 'tap' && confirm && does(b.tap_action)) return this._confirm(key, () => this._titleAction(b, g));
        this._titleAction(b, g);
      };
      return html`<button class="tb s-${show} ${on ? 'out ' : ''}${armed ? 'armed' : ''} ${col ? 'col' : ''}" style=${col ? styleMap({ '--bc': col }) : nothing} title=${name || tip} aria-label=${name || tip || icon} aria-pressed=${tells || by ? String(on) : nothing} ?disabled=${lit === 'gone'} data-card=${tells ? lit : nothing} data-tb=${key} data-leads=${ledBy(b)} data-ask=${confirm && (off || does(b.tap_action)) ? '' : nothing}
        ${interact({ on: run, double: does(b.double_tap_action), inert })}>
        ${show === 'text' && name ? nothing : so ? html`<ha-state-icon .hass=${this.hass} .stateObj=${so}></ha-state-icon>` : html`<ha-icon .icon=${icon}></ha-icon>`}
        ${show !== 'icon' && name ? html`<span>${name}</span>` : nothing}</button>`;
    })}</div>`;
  }

  private _summary(items: Item[], t: Translator) {
    const { bits, dot, tone: own } = summaryOf(items, this._config!, t); const tone = own !== 'bad' && this._config!.summary_color ? 'pcol' : own; const say = bits.map((b) => (b.b ? html`<b>${b.v}</b>` : b.v));
    const inner = html`${dot ? html`<span class="dot"></span>` : nothing}<span class="pt">${say}</span>`;
    if (this._config!.summary_tap !== 'all_off' || !this._onNow(items).length) return html`<span class="pill ${tone}">${inner}</span>`;
    // the question before everything is turned off comes before all other words
    const armed = this._isArmed('pill');
    return html`<button class="pill tap ${armed ? 'bad armed' : tone || 'acc'}" title=${t('tb_all_off')} @click=${() => this._confirm('pill', () => this._allOff(items))}>${armed ? html`<span class="dot"></span><span class="pt">${t('tb_again_off')}</span>` : inner}</button>`;
  }

  private get _theme(): ThemeId { return THEMES.includes(this._config?.theme as any) ? this._config!.theme! : 'glass'; }
  /** the card shows its theme's light version */
  private get _light(): boolean { return LIGHT_THEMES.includes(this._theme) && isLight(this._config?.scheme, this.hass); }
  /** the theme that draws the lines and headings inside the card: its own, or the one chosen in line_theme */
  private get _lineTheme(): ThemeId { return THEMES.includes(this._config?.line_theme as any) ? this._config!.line_theme as ThemeId : this._theme; }

  /** the motion of those lines. 'active' runs while something below the line is on, so the line itself runs always or rests */
  private _lineMotion(items: Item[]) {
    const c = this._config!;
    const m = c.line_motion;
    const motion = m === 'event' || m === 'always' ? m : m === 'active' ? 'always' : undefined;
    return { cfg: { motion, motion_speed: c.line_motion_speed, motion_strength: c.line_motion_strength } as Partial<SeparatorConfig>, idle: m === 'active' && !items.some(isOn) };
  }

  /** what each line listens to, from the last time the card was drawn */
  private _below = new Map<string, string[]>();
  /** lights up the line above whatever just changed. A lamp that leaves a filtered list by being turned off counts too, but a number that moves, or a device that drops out, does not */
  private _lineEvents(old?: HomeAssistant) {
    const now = new Map<string, string[]>();
    const list = this._list;
    if (this._config?.line_motion === 'event' && list) {
      if (list.groups) for (const g of list.groups) now.set('g:' + g.key, g.items.map((i) => i.id));
      else for (const r of list.rows) if ((r as SectionItem).section) now.set((r as SectionItem).key, below(list.rows, r as SectionItem).map((i) => i.id));
    }
    const was = this._below;
    this._below = now;
    if (!old || old === this.hass || !now.size) return;
    const moved = (id: string) => {
      const a = old.states[id]?.state; const b = this.hass!.states[id]?.state;
      return a !== undefined && b !== undefined && a !== b && ![a, b].some((s) => s === 'unavailable' || s === 'unknown' || s === '') && toNum(b) === null && !/^\d{4}-\d\d-\d\d/.test(b);
    };
    this.renderRoot.querySelectorAll<CurioLine>('curio-line[data-k]').forEach((l) => {
      const k = l.dataset.k!;
      if (was.has(k) && [...new Set([...(was.get(k) ?? []), ...(now.get(k) ?? [])])].some(moved)) l.react();
    });
  }

  /** a heading or line between the entities, drawn like the separator between cards (section_style) */
  private _section(r: SectionItem, look: 'quiet' | 'clear', items: Item[]) {
    const m = this._lineMotion(items);
    return html`<curio-line inner data-k=${r.key} .idle=${m.idle} class="sectl ${r.divider ? 'dv' : ''}" .on=${this._theme} .light=${this._light} .hass=${this.hass}
      .config=${{ type: '', theme: this._lineTheme, look, style: r.divider ? 'line' : 'heading', title: r.divider ? undefined : r.label, ...m.cfg } as SeparatorConfig}></curio-line>`;
  }

  /** the inside of a group's heading. With the separator's look (group_style quiet or clear) the count sits in the line, right after the title */
  private _groupHead(g: Group) {
    const cfg = this._config!;
    const { label } = g; const n = g.items.length;
    const own = !!(g.color || cfg.group_color);
    const cnt = cfg.group_count === false ? nothing : html`<span class="cnt">${n}</span>`;
    const look = cfg.group_style;
    const gi = g.icon ? html`<ha-icon class="gic" .icon=${g.icon}></ha-icon>` : nothing;
    if (look !== 'quiet' && look !== 'clear') return html`${gi}<span class="eyebrow"><span class="mq">${label}</span></span>${cnt}<span class="line"></span>`;
    const m = this._lineMotion(g.items);
    return html`<curio-line inner data-k=${'g:' + g.key} .idle=${m.idle} .on=${this._theme} .light=${this._light} .hass=${this.hass}
      .config=${{ type: '', theme: this._lineTheme, look, style: 'heading', title: label, icon: g.icon, long_text: cfg.long_text, align: cfg.group_align, color: own ? 'var(--cc-gc)' : undefined, ...m.cfg } as SeparatorConfig}>${cnt}</curio-line>`;
  }

  private _items(ctx: RenderCtx, rows: (Item | SectionItem)[], offset = 0) {
    const ss = this._config?.section_style;
    const sec = ss === 'quiet' || ss === 'clear' ? ss : undefined;
    const cols = this._config?.columns;
    const w = this._config?.item_width;
    const st = cols ? { '--cc-cols': String(cols) } : w && w > 0 ? { '--cc-minw': `${w}px` } : this._autoW ? { '--cc-minw': `${this._autoW}px` } : null;
    return html`<div class="items ${cols ? 'cols' : ''}" style=${st ? styleMap(st) : nothing}>
      ${rows.map((r, i) => ((r as SectionItem).section
        ? sec ? this._section(r as SectionItem, sec, below(rows, r as SectionItem)) : html`<div class="sect ${(r as SectionItem).divider ? 'divider' : ''}">${(r as SectionItem).divider ? nothing : (r as SectionItem).label}</div>`
        : renderItem(ctx, r as Item, offset + i)))}
    </div>`;
  }

  private _toggleGroup(key: string) {
    const s = new Set(this._closed);
    s.has(key) ? s.delete(key) : s.add(key);
    this._closed = s;
  }

  /** the person in "Se som" has changed */
  private _as = () => { if (this._pvOn && (this._shared || isSeparator(this._config) || isWelcome(this._config) || isFrame(this._config) || isMessages(this._config))) this.requestUpdate(); };
  /* ---------------- brought out and put away by a press, see reveal.ts ---------------- */
  private _rv?: Reveal;
  private _rvOff?: () => void;
  /** Home Assistant leaves a card with this in its frame while it is hidden, so it hears a press, and a rule that waits for the clock */
  connectedWhileHidden = false;
  reveal() { return this._pvOn ? undefined : this._rv; }
  follow() { this._show(); }
  ready() { return !!this.hass; }
  /** the frame with other cards. It is kept while the card is put away, so it can still say whether there is anything in it to see */
  private _held?: CurioFrame;
  private _frame(): CurioFrame {
    const f = (this._held ??= Object.assign(document.createElement('curio-frame') as CurioFrame, { changed: () => this.requestUpdate() }));
    this._pvOn = inPreview(this); const { who, edit } = this._here(this._config!);
    f.give(heldIn(this._config!).filter((x) => sees(x, who)), this.hass!, edit);
    return f;
  }
  /** the messages. Kept in the same way: it is the one that knows when there is something to say again */
  private _msgs?: CurioMessages;
  private _messages(): CurioMessages {
    const m = (this._msgs ??= Object.assign(document.createElement('curio-messages') as CurioMessages, { changed: () => this.requestUpdate() }));
    this._pvOn = inPreview(this); m.give(this._config as any, this.hass!, this._here(this._config!).who, this._pvOn);
    return m;
  }
  /** nothing in it to see: it is set to hide while it is empty, no part of the welcome is for this person, no card in the frame shows itself, or there is no message. Asked again each time the
      card is drawn, also while it is put away, so its button comes back by itself */
  private _bareIs?: { hass: unknown; source: unknown; on: boolean; list?: ItemList };
  private _bare(again = false): boolean {
    this._forMe(); const c = this._config; const hass = this.hass; if (!c || !hass || isSeparator(c)) return false;
    if (isWelcome(c)) { const me = viewerOf(hass); return !blocksOf(forScreen(c as unknown as WelcomeConfig, screenNow())).some((b) => sees(b, me)); }
    if (isFrame(c)) return this._frame().bare;
    if (isMessages(c)) return this._messages().gone;
    if (!c.hide_when_empty || !(c.entities?.length || c.filter?.include?.length)) return false;
    if (!again && this._bareIs?.hass === hass && this._bareIs.source === this._source) return this._bareIs.on;
    const lang = hass.locale?.language ?? hass.language ?? 'en'; const list = this._source!(hass, translator(lang), lang);
    this._bareIs = { hass, source: this._source, on: !list.rows.some((r) => !(r as SectionItem).section), list };
    return this._bareIs.on;
  }
  /** a button that shows whether its card is out is drawn again */
  private _relight = () => {
    const c: any = this._config; if (!c || this.hidden || isFrame(c)) return;
    if (!isSeparator(c) && !isWelcome(c) && !isMessages(c)) { if (JSON.stringify([c.entities, c.buttons, c.title_buttons, c.customize]).includes('"curio"')) this.requestUpdate(); return; }
    this.renderRoot.querySelectorAll<CurioLine | CurioWelcome | CurioMessages>('curio-line, curio-welcome, curio-messages').forEach((e) => e.relight());
  };
  private _show(still = false) {
    if (!this._rv || this._asking || !this.hass) return;
    const { on, edit } = this._here(this._config!); const out = edit || (on && isOut(this._rv) && !this._bare());
    if (out === !this.hidden) return;
    const calm = still || !this.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (out) {
      this._visible(true); this.requestUpdate();
      if (!calm) this.animate([{ opacity: 0, transform: 'translateY(-8px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
      return;
    }
    // one that gives its place to another, itself or with the card it is inside, goes at once, so the two are never there together
    if (calm || this._rv.turns || isShutIn(this._rv)) { this._visible(false); return; }
    this._going = this.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px) scale(.985)' }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
    const a = this._going;
    a.finished.then(() => { if (this._going === a) { this._going = undefined; this._show(true); } a.cancel(); }).catch(() => undefined);
  }
  /** on its way out: it is drawn until it is gone */
  private _going?: Animation;
  private _asking = false;
  private _could?: boolean;
  private _may?: { hass: unknown; on: boolean };
  /** would the card be there if no press had put it away? The card's own persons say so, and Home Assistant's Synlighed, which is asked
      by lifting our own hiding for a moment. Nothing is drawn in between, and the dashboard around the card is not told */
  mayShow(): boolean {
    if (!this.hass || !this._config) return true;
    const { on, edit } = this._here(this._config); if (edit) return true; if (!on || this._bare()) return false;
    const host = this.parentElement as (HTMLElement & { config?: { visibility?: unknown; disabled?: boolean } }) | null;
    const frame = host?.localName === 'hui-card' ? host : undefined; const c = frame?.config;
    if (!frame || !(c?.disabled || (Array.isArray(c?.visibility) && c!.visibility.length))) return true;
    if (!this.hidden) return !frame.hidden;
    if (this._may?.hass === this.hass) return this._may.on;
    const quiet = (e: Event) => { if (e.target === frame || e.composedPath()[0] === frame) e.stopImmediatePropagation(); };
    const ask = (hidden: boolean) => { this.hidden = hidden; this.dispatchEvent(new CustomEvent('card-visibility-changed', { detail: { value: !hidden } })); };
    window.addEventListener('card-visibility-changed', quiet, true); this._asking = true;
    let may = true; try { ask(false); may = !frame.hidden; ask(true); } finally { this._asking = false; window.removeEventListener('card-visibility-changed', quiet, true); }
    this._may = { hass: this.hass, on: may };
    return may;
  }

  /** is the whole card for this person? In the editor's preview that is the one in "Se som". edit: the card stays where it is, dimmed and
      with a word about why (_dim), so it can still be found and changed */
  private _here(c: Who) {
    const who = (this._pvOn && AS.who) || viewerOf(this.hass);
    return { who, on: sees(c, who), edit: this._pvOn || !!this.preview };
  }
  private _dim(card: unknown, why: string) { return html`<div class="notfor">${card}<span>${why}</span></div>`; }
  /** hidden, and Home Assistant is told, so its place on the dashboard closes too. The one way a whole card hides, whatever the reason */
  private _visible(on: boolean) {
    this.style.display = on ? '' : 'none';
    if (this.hidden === !on) return;
    this.hidden = !on;
    this.dispatchEvent(new CustomEvent('card-visibility-changed', { detail: { value: on }, bubbles: true, composed: true }));
  }

  protected render() {
    if (!this._config || !this.hass || !this._source) return nothing;
    this.toggleAttribute('tagged', this._tagged());
    // asked every time, so a rule that waits for the clock is heard while the card is put away too
    const bare = this._bare(true);
    if (!this._rv) return this._draw();
    this._pvOn = inPreview(this); const { on, edit } = this._here(this._config);
    // the cards in a frame that is out go on listening, so one of them can come back by itself
    if (!edit && !this._going && !(on && isOut(this._rv) && (!bare || isFrame(this._config)))) { this._visible(false); return nothing; }
    if (!edit || this._pvOn) return this._draw();
    // while the dashboard is being edited every card is there, and a mark tells which name it has and what shows it
    const c = this._config; const cls = isSeparator(c) || isFrame(c) || isMessages(c) ? 'ln' : c.card_background === 'none' || c.card_background === 'transparent' ? 'nb' : '';
    return html`${this._draw()}${markOf(this.hass, c, cls)}`;
  }

  /** the mark is on the card: it gets a little more room at the bottom, so the mark covers nothing */
  private _tagged() { return !!this._rv && !!this.preview && !inPreview(this); }

  private _draw() {
    if (!this._config || !this.hass || !this._source) return nothing;
    const cfg = this._config;
    const lang = this.hass.locale?.language ?? this.hass.language ?? 'en';
    const t = translator(lang);
    if (isSeparator(cfg as any)) {
      this._pvOn = inPreview(this);
      const sc = cfg as unknown as SeparatorConfig;
      const { who, on, edit } = this._here(sc);
      // a line that is not for this person takes no room, except while the dashboard is being edited
      this._visible(on || edit);
      const line = html`<curio-line .hass=${this.hass} .config=${lineFor(sc, who)} .preview=${this._pvOn}></curio-line>`;
      return this._framed(on ? line : this._dim(line, t('sp_notfor').replace('{n}', who.name)), t);
    }
    if (isFrame(cfg)) {
      const f = this._frame();
      const { who, on, edit } = this._here(cfg);
      this._visible(edit || (on && !f.bare));
      if (!edit && !on) return nothing;
      f.note = edit ? (heldIn(cfg).length ? t('fr_none').replace('{n}', who.name) : t('fr_empty')) : '';
      return this._framed(on ? f : this._dim(f, t('pc_notfor').replace('{n}', who.name)), t);
    }
    if (isMessages(cfg)) {
      const m = this._messages();
      const { who, on, edit } = this._here(cfg);
      this._visible(edit || (on && !m.gone));
      if (!edit && (!on || m.gone)) return nothing;
      m.note = edit ? t(m.empty ? 'ms_empty' : 'ms_none') : '';
      return this._framed(on ? m : this._dim(m, t('pc_notfor').replace('{n}', who.name)), t);
    }
    if (isWelcome(cfg as any)) {
      this._pvOn = inPreview(this);
      const wc = forScreen(cfg as unknown as WelcomeConfig, this._pvOn ? pvScreen() : screenNow());
      const { who, on, edit } = this._here(cfg);
      // nothing in it is for this person: no card, except while the dashboard is being edited
      const show = edit || (on && !this._bare());
      this._visible(show);
      if (!show) return nothing;
      const wel = html`<curio-welcome .hass=${this.hass} .config=${wc} .preview=${this._pvOn}></curio-welcome>`;
      return this._framed(on ? wel : this._dim(wel, t('pc_notfor').replace('{n}', who.name)), t);
    }
    this._pvOn = inPreview(this);
    const { who, on, edit } = this._here(cfg);
    // an empty card can still be found while the dashboard is being edited
    const show = edit || (on && !this._bare());
    this._visible(show);
    if (!show) return nothing;
    setTextAlign(cfg.text_align, cfg.buttons_align);
    const list = this._bareIs?.list && this._bareIs.hass === this.hass && this._bareIs.source === this._source ? this._bareIs.list : this._source(this.hass, t, lang);
    if (this._bareIs) this._bareIs.list = undefined;
    this._list = list;
    this._maybeHistory(list);
    const theme = THEMES.includes(cfg.theme as any) ? cfg.theme : 'glass';
    if (theme === 'instrument' || barStyle(cfg) === 'instrument') loadScaleFont();
    const layout = cfg.layout ?? 'tiles';
    const items = list.rows.filter((r): r is Item => !(r as SectionItem).section);
    // the editor's preview shows that it hides
    if (this._pvOn && this._bare()) { this.style.display = 'none'; return nothing; }

    const ctx: RenderCtx = {
      hass: this.hass, cfg, t, lang, layout, history: this._history,
      gesture: this._gesture, call: this._call, al: this._al,
      lightMode: this._lightMode, setLightMode: this._setLightMode,
      dragValue: this._dragValue, slider: this._slider, nudge: this._nudge,
      selOpen: this._selOpen, toggleSel: this._toggleSel, menuClosed: this._menuClosed,
      button: this._button, flash: (k: string) => this._flash.has(k),
      more: (k: string) => this._more('ob', k, t),
      ctlOpen: (k: string) => this._ctl === k, setCtl: this._setCtl, refresh: () => this.requestUpdate(), host: this,
      iconTap: (it: Item, g: Gesture) => {
        const a = g === 'tap' ? it.row.icon_tap_action ?? cfg.icon_tap_action : g === 'hold' ? it.row.icon_hold_action ?? cfg.icon_hold_action : it.row.icon_double_tap_action ?? cfg.icon_double_tap_action;
        if (!a) this._gesture(it, g); else if (a.action !== 'none') this._runAction(it, this._resolve(it, a, false), g);
      },
    };
    const closed = (k: string) => (cfg.group_collapsible === false ? false : cfg.group_closed ? !this._closed.has(k) : this._closed.has(k));

    const blank = !cfg.entities?.length && !cfg.filter?.include?.length;
    const body = !items.length && blank
      ? html`<div class="setup">${I.sparkle}<div><b>Curio Card</b><span>${t('setup')}</span></div></div>`
      : !items.length && cfg.empty_text
      // your own text when empty is dressed like the title: its style, colour, decoration and animation, a size smaller
      ? html`<div class="head emp"><div class="title">${cfg.empty_text}</div></div>`
      : !items.length
      ? html`<div class="empty">${t('empty')}</div>`
      : list.groups
        ? list.groups.map((g, gi) => html`<div class="grp ${closed(g.key) ? 'closed' : ''} ${g.color ? 'gcol' : ''}" style=${g.color ? styleMap({ '--cc-gc': g.color }) : nothing}>
            ${cfg.group_collapsible === false
              ? html`<div class="grp-h fixed">${this._groupHead(g)}</div>`
              : html`<div class="grp-h" role="button" tabindex="0" aria-expanded=${!closed(g.key)} @click=${(e: MouseEvent) => { this._toggleGroup(g.key); if (cfg.line_motion && cfg.line_motion !== 'none') (e.currentTarget as HTMLElement).querySelector<CurioLine>('curio-line')?.react(e.clientX); }}
              @keydown=${(e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), this._toggleGroup(g.key))}>
              ${this._groupHead(g)}${I.chev}
            </div>`}
            <div class="grp-b"><div>${this._items(ctx, g.items, gi * 1000)}</div></div>
          </div>`)
        : this._items(ctx, list.rows);

    const noBg = cfg.card_background === 'none' || cfg.card_background === 'transparent';
    const op = Math.max(0, Math.min(100, cfg.card_opacity ?? 100));
    const dens = cfg.density ?? 'normal';
    const scale = (dens === 'compact' ? 0.88 : dens === 'airy' ? 1.1 : 1) * (cfg.size === 's' ? 0.88 : cfg.size === 'l' ? 1.15 : 1);
    const cls = [
      `th-${theme}`, `l-${layout}`, `d-${dens}`, schemeClasses(this._theme, cfg.scheme, this.hass),
      noBg ? 'bg-none' : op < 100 ? 'bg-op' : '',
      cfg.hide_border ? 'no-border' : '', cfg.hide_shadow ? 'no-shadow' : '',
      cfg.card_radius != null && cfg.card_radius >= 0 ? 'rad' : '',
      cfg.item_radius != null && cfg.item_radius >= 0 ? 'irad' : '',
      cfg.title_size && cfg.title_size !== 'm' ? `ts-${cfg.title_size}` : '',
      cfg.title_style && (THEMES as string[]).includes(cfg.title_style) && cfg.title_style !== theme ? `tst-${cfg.title_style}` : '',
      cfg.title_color ? 'tcol' : '',
      cfg.title_accent === false ? 'no-tacc' : '',
      // v1 had the line and fill under title_style; v2 uses title_style for the theme's title, so both names are read
      (() => { const d = cfg.title_decoration ?? ((cfg.title_style as string) === 'line' || (cfg.title_style as string) === 'fill' ? cfg.title_style : undefined); return d === 'line' || d === 'fill' ? `tdc-${d}` : ''; })(),
      // with title_animate_when: attention the title moves only while something needs attention: what the pill counts
      // (low battery, open, leak, alarm, error) or an item that a colour rule animates
      ...(cfg.title_animation && cfg.title_animation !== 'none' && (cfg.title_animate_when !== 'attention' || items.some((i) => i.attention || i.anim || i.indAnim))
        ? [`tan-${cfg.title_animation}`, cfg.title_speed === 'slow' || cfg.title_speed === 'fast' ? `tsp-${cfg.title_speed}` : ''] : []),
      // Instrument's real icons: engraved, display or key. The older 'icon' is engraved, and entities with their own icon follow the card (engraved when the card shows lamps)
      (() => { const v = cfg.icon_style === 'icon' ? 'engrave' : cfg.icon_style; const real = v === 'engrave' || v === 'display' || v === 'key'; return `${real ? 'ico-real' : ''} ix-${real ? v : 'engrave'}`; })(),
      cfg.group_size && cfg.group_size !== 'm' ? `gs-${cfg.group_size}` : '',
      cfg.group_style === 'plain' || cfg.group_style === 'fill' ? `gst-${cfg.group_style}` : cfg.group_style === 'quiet' || cfg.group_style === 'clear' ? 'gst-sep' : '',
      cfg.group_align === 'center' || cfg.group_align === 'right' ? `ga-${cfg.group_align}` : '',
      cfg.group_color ? 'gcol' : '',
      cfg.stripe_shape === 'curved' || cfg.stripe_shape === 'straight' ? `sts-${cfg.stripe_shape}` : '',
      cfg.icon_size && cfg.icon_size !== 'auto' && cfg.icon_size !== 'm' ? `isz-${cfg.icon_size}` : '',
      cfg.button_size && cfg.button_size !== 'auto' && cfg.button_size !== 'm' ? `bsz-${cfg.button_size}` : '',
      cfg.summary_size && (cfg.summary_size as string) !== 'auto' ? `psz-${cfg.summary_size}` : '',
      cfg.title_align === 'center' ? 'ta-center' : cfg.title_align === 'right' ? 'ta-right' : '',
      cfg.align && cfg.align !== 'stretch' ? `al-${cfg.align}` : '',
      filled(cfg) ? '' : 'no-fill',
      (cfg.item_border ?? cfg.item_style !== 'plain') === false ? 'no-iborder' : '',
      cfg.item_glow === false ? 'no-glow' : '',
      cfg.show_name === false ? 'no-name' : '',
      (cfg.wide_items ?? layout === 'tiles') ? 'wide-items' : '',
      // icon_position, read for the layout in use; a place the layout lacks falls back to the nearest one
      (() => { const ip = cfg.icon_position; if (!ip || ip === 'left') return '';
        if (layout === 'list' || layout === 'chips') return ip === 'right' || ip === 'top_right' ? 'icp-right' : '';
        if (layout === 'tiles') return ip === 'right' || ip === 'top_right' ? 'icp-right' : ip.startsWith('top') ? 'icp-top' : '';
        return ip === 'top_center' ? 'icp-tc' : ip === 'top_right' || ip === 'right' ? 'icp-tr' : ''; })(),
    ].filter(Boolean).join(' ');
    const vars: Record<string, string> = {};
    if (op < 100 && !noBg) vars['--cc-op'] = String(op / 100);
    if (cfg.card_radius != null && cfg.card_radius >= 0) vars['--cc-rad'] = `${cfg.card_radius}px`;
    if (cfg.item_radius != null && cfg.item_radius >= 0) vars['--cc-irad'] = `${cfg.item_radius}px`;
    if (cfg.size && cfg.size !== 'm') { vars['--cc-s'] = String(scale); vars['--cc-cz'] = cfg.size === 's' ? '0.88' : '1.15'; }
    if (typeof cfg.stripe_gap === 'number') vars['--cc-sg'] = `${Math.max(0, cfg.stripe_gap)}px`;
    if (cfg.title_color) vars['--cc-title-c'] = cssColor(cfg.title_color);
    if (cfg.summary_color) vars['--cc-pill-c'] = cssColor(cfg.summary_color);
    if (cfg.group_color) vars['--cc-gc'] = cssColor(cfg.group_color);
    const card = html`<ha-card class="${cls}" style=${styleMap(vars)}>
      <div class="bgfx"></div>
      ${cfg.title || (cfg.title_buttons?.length && items.length)
        ? html`<div class="head ${cfg.title_buttons?.length ? 'hb' : ''}"><div class="title"><span class="tw"><span class="mq">${cfg.title ?? ''}</span></span></div>${items.length ? this._titleButtons(cfg, items, t, 'left') : nothing}<span class="sp"></span>${items.length ? html`<div class="hside">${this._titleButtons(cfg, items, t, 'before')}${cfg.show_summary !== false && cfg.title ? this._summary(items, t) : nothing}${this._titleButtons(cfg, items, t, 'after')}${cfg.title_buttons?.length ? this._more('tb', 'title~', t) : nothing}</div>` : nothing}</div>
          ${theme === 'thermal' && items.length ? html`<div class="heatscale">${items.slice(0, 40).map((i) => html`<i style="left:${(i.heat * 100).toFixed(1)}%"></i>`)}</div>` : nothing}`
        : nothing}
      ${body}
      ${list.limited ? html`<div class="note">${fill(t('limited'), 100)}</div>` : nothing}
    </ha-card>`;
    return this._framed(on ? card : this._dim(card, t('pc_notfor').replace('{n}', who.name)), t);
  }

  /** in the editor's preview: the width buttons above, and the card in a frame of that width */
  private _framed(card: unknown, t: Translator) {
    // a card inside a frame is shown as wide as the frame shows it
    if (!this._pvOn || within(this, 'curio-frame')) return card;
    return html`${previewBar(t, () => { this._pvTick++; })}
      <div class="pvw pv-${PV.w} ${this._pvAvail ? 'wx' : ''}" style=${this._pvAvail ? styleMap({ width: `${Math.round(Math.min(this._pvAvail, PV.w === 'm' ? 360 : PV.w === 't' ? 768 : this._pvAvail))}px` }) : nothing} @transitionend=${() => measuring(this, () => { this._unfit(); this._fitButtons(); this._fitSegs(); this._narrow(); this._fitMarquee(); })}>${card}</div>`;
  }

  protected updated(changed: PropertyValues) {
    super.updated(changed);
    editing(this as any, this.hass, !!this.preview && !this._pvOn && this.isConnected);
    this._wake();
    this._lineEvents(changed.get('hass') as HomeAssistant | undefined);
    // a guard: measuring sets state, and state that keeps flipping would draw the card without end. Sixty draws inside
    // a second means something flips: the measuring that sets state rests until the card is quiet again
    const now = performance.now();
    this._draws = this._draws.filter((x) => now - x < 1000);
    this._draws.push(now);
    const calm = this._draws.length < 60;
    if (!calm && !this._rest) { this._rest = true; setTimeout(() => { this._rest = false; this._draws = []; }, 1500); }
    if (!this._rest) this._pvMeasure();
    measuring(this, () => {
      this._unfit();
      // before the width too: an item over two columns where there is room for one makes a second, very thin column, and the width measured
      // there was wrong, so the card went back and forth between one column and two
      this._fitWide();
      if (!this._rest) this._fitWidth();
      this._fitWide();
      this._fitButtons();
      this._fitSegs();
      this._narrow();
      fitOver(this.renderRoot);
      this._fitTall();
      this._fitMarquee();
    });
    this._syncMenu();
    this._syncAlarm();
  }

  /** the inner boxes of a button line, looking through wrappers that only group (display: contents) and the parts of a split line */
  private static _leaves(el: Element, out: Element[] = []) {
    for (const c of Array.from(el.children)) {
      if (c.classList.contains('seg') || getComputedStyle(c).display === 'contents') CurioCard._leaves(c, out);
      else if (!c.classList.contains('ovl') && (c as HTMLElement).offsetParent !== null) out.push(c);
    }
    return out;
  }

  /** too long names glide, unless the card or the device asks for them to stand still */
  private get _glides() { return this._config?.long_text !== 'truncate' && !matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /**
   * Long names and lines glide back and forth when they don't fit. It runs as a Web Animation on transform,
   * so the compositor moves it without stutter, eases at each end and rests before it turns. The edge fades
   * follow the text: only the side with hidden text fades.
   */
  private _fitMarquee() {
    const card = this.shadowRoot?.querySelector('ha-card');
    if (!card) return;
    // a toggle that has moved down to the buttons is no longer in the name's way, so this comes after _fitTall
    fitCorner(card);
    glide(card, this._glides);
  }


  /** the title and what stands beside it are on one line */
  private static _oneLine(title: Element, side: Element) {
    const t = rect(title), sd = rect(side);
    const lh = parseFloat(getComputedStyle(title).lineHeight) || t.height;
    return t.height < lh * 1.5 && Math.abs(sd.top + sd.height / 2 - (t.top + t.height / 2)) < lh;
  }
  /* A summary that follows the title's size gives a little of it to stay on the title's line. Where that is not enough, it keeps its size. */
  private _fitSummary() {
    if ((this._config?.summary_size ?? 'auto') !== 'auto') return;
    const head = this.shadowRoot?.querySelector<HTMLElement>('ha-card > .head:not(.emp)');
    const title = head?.querySelector(':scope > .title'); const side = head?.querySelector(':scope > .hside');
    if (!head || !title || !side?.querySelector(':scope > .pill')) return;
    if (CurioCard._oneLine(title, side)) return;
    for (const f of [0.92, 0.84, 0.76]) {
      head.style.setProperty('--pzf', String(f));
      if (CurioCard._oneLine(title, side)) return;
    }
    head.style.removeProperty('--pzf');
  }

  /* A long title that would push the summary and buttons onto a line of their own keeps them beside it and glides instead,
     like long names, when the card lets long text glide. A title that fits, or that would keep almost no room, wraps as before. */
  private _fitTitle() {
    const glide = this._glides;
    // a long group heading glides on its line too, instead of taking two
    for (const gh of Array.from(this.shadowRoot?.querySelectorAll<HTMLElement>('.grp-h') ?? [])) {
      gh.classList.remove('gscr');
      const eb = gh.querySelector<HTMLElement>(':scope > .eyebrow');
      if (!glide || !eb) continue;
      const lh = parseFloat(getComputedStyle(eb).lineHeight) || 14;
      if (rect(eb).height > lh * 1.5) gh.classList.add('gscr');
    }
    const head = this.shadowRoot?.querySelector<HTMLElement>('ha-card > .head:not(.emp)');
    head?.classList.remove('tscr');
    const title = head?.querySelector<HTMLElement>(':scope > .title');
    const side = head?.querySelector<HTMLElement>(':scope > .hside');
    if (!head || !title || !side || !side.querySelector(':scope > :not(.more)')) return;
    if (!glide) return;
    // fits on one line beside the rest: nothing changes
    if (CurioCard._oneLine(title, side)) return;
    const mq = title.querySelector<HTMLElement>('.mq');
    const rg = document.createRange(); rg.selectNodeContents(mq ?? title);
    const full = wide(rg);
    head.classList.add('tscr');
    const room = wide(title);
    const scale = Number(getComputedStyle(head).getPropertyValue('--cc-s')) || 1;
    // a few letters gliding read worse than a wrapped title
    if (room < Math.min(full, Math.max(110 * scale, head.clientWidth * 0.4))) head.classList.remove('tscr');
  }

  /** placed buttons without room, and the menu for the rest */
  private _nar: NarrowLanes = new NarrowLanes(this, (e) => CurioCard._leaves(e), () => ({ theme: this._theme, cls: this._light ? 'lt sch' : '', vars: {} }), () => this.hass!, () => this._config?.card_radius);
  private _more = (cls: 'ob' | 'tb', key: string, t: Translator) => moreButton(cls, key, t('btn_more'), (k) => this._nar.menu.toggle(k), (e, k) => this._nar.menu.keys(e, k));
  private _narrow() {
    const card = this.shadowRoot?.querySelector('ha-card'); if (!card) return;
    this._nar.fit(card, this._config?.buttons_fit ?? 'smart', this._config?.button_names === 'always'); this._nar.menu.sync();
    card.querySelectorAll<HTMLElement>('.more').forEach((e) => { const on = e.dataset.b === this._nar.menu.key; e.classList.toggle('on', on); e.setAttribute('aria-expanded', String(on)); });
  }

  /** the classes _fitButtons sets, taken off so everything is measured at its natural size */
  private _unfit() {
    const card = this.shadowRoot?.querySelector('ha-card');
    if (card) { this._nar.reset(card); unfitCorner(card); }
    card?.querySelectorAll('.icn, .tight, .rwrap, .rsub, .tscr, .gscr').forEach((e) => e.classList.remove('icn', 'tight', 'rwrap', 'rsub', 'tscr', 'gscr'));
    // what the last draw gave the level bars counts too: measured with it on, the row would build on its own result
    card?.querySelectorAll<HTMLElement>('.big[data-fit]').forEach((e) => { e.style.removeProperty('font-size'); e.removeAttribute('data-fit'); });
    card?.querySelector<HTMLElement>(':scope > .head')?.style.removeProperty('--pzf');
    for (const v of ['--lvw', '--lvv']) (card as HTMLElement | null)?.style.removeProperty(v);
  }

  /* Buttons that don't fit on their line (buttons_fit). Smart: when only icons make the line fit, it shows only icons.
     When not even that is enough, the names stay and the line wraps, since it takes two lines anyway. Icons keeps to icons,
     wrap always keeps the names. A list row without room moves its buttons to the line under the name. */
  private _fitButtons() {
    const card = this.shadowRoot?.querySelector('ha-card');
    if (!card) return;
    this._unfit();
    this._fitSummary();
    this._fitTitle();
    this._nar.title(card, this._glides);
    this._fitNumbers(card);
    const mode = this._config?.buttons_fit ?? 'smart';
    const width = (e: Element) => (e.classList.contains('vol') ? 160 : wide(e));
    const need = (l: Element[], box: Element) => l.reduce((a, e) => a + width(e), 0) + (parseFloat(getComputedStyle(box).columnGap) || 0) * Math.max(0, l.length - 1);
    const inner = (el: Element) => { const cs = getComputedStyle(el); return el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); };
    // the lines a bar is meant to have: its pieces on one, and a box that takes the whole width (own buttons under the chips) on its own
    const lines = (bar: HTMLElement): [Element[], Element][] => {
      if (bar.classList.contains('obtns')) return [[Array.from(bar.children), bar]];
      if (bar.classList.contains('segs')) return [[CurioCard._leaves(bar), bar]];
      const main: Element[] = [];
      const out: [Element[], Element][] = [[main, bar]];
      for (const l of CurioCard._leaves(bar)) {
        // a box of own buttons beside the rest is measured button by button, since it may already wrap inside
        if (getComputedStyle(l).flexBasis !== '100%') main.push(...(l.classList.contains('obtns') ? Array.from(l.children) : [l]));
        else if (l.classList.contains('obtns')) out.push([Array.from(l.children), l]);
      }
      return out;
    };
    // each line on its own: the chips keep their names when only the own buttons under them lack room
    const named = (l: Element[]) => l.filter((e) => e.matches(':is(.gc, .ob):not(.lk-i, .lk-t)') && e.querySelector(':scope > span'));
    // smart only hides names when the icons tell the buttons apart; with names always on, the names stay
    const smart = mode === 'smart' && this._config?.button_names !== 'always';
    const apart = (n: Element[]) => {
      const keys = n.map((e) => { const i = e.querySelector(':scope > ha-icon') as (Element & { icon?: string }) | null; return i ? `i:${i.icon ?? i.getAttribute('icon')}` : e.querySelector(':scope > ha-state-icon') ? `s:${((so) => so?.attributes?.icon ?? so?.entity_id?.split('.')[0])((e.querySelector(':scope > ha-state-icon') as any).stateObj)}` : `c:${e.querySelector(':scope > svg')?.innerHTML ?? ''}`; });
      return new Set(keys).size === keys.length;
    };
    for (const bar of Array.from(card.querySelectorAll<HTMLElement>(':is(.tile, .tile > .vb) > .cbar:not(.pre), :is(.tile, .tile > .vb) > .obtns, .cell > .obtns'))) {
      const avail = inner(bar.parentElement!);
      if (avail <= 0) continue;
      if (mode !== 'wrap') for (const [l, box] of lines(bar)) {
        const n = named(l);
        if (!n.length || need(l, box) <= avail + 0.5 || (mode === 'smart' && (!smart || !apart(n)))) continue;
        n.forEach((e) => e.classList.add('icn'));
        if (mode === 'smart' && need(l, box) > avail + 0.5) n.forEach((e) => e.classList.remove('icn'));
      }
      // a part of a split line that is wider than the card wraps inside itself
      if (bar.classList.contains('segs')) bar.classList.toggle('tight', Array.from(bar.children).some((s) => { const l = CurioCard._leaves(s); return l.length > 0 && need(l, s) > avail + 0.5; }));
    }
    // a chip without room: its value gives way first, the name keeps its whole width as long as the value keeps a few letters
    for (const chip of Array.from(card.querySelectorAll<HTMLElement>('.chip:has(> .cv)'))) {
      const nm = chip.querySelector<HTMLElement>(':scope > .nm');
      if (!nm) continue;
      nm.style.removeProperty('min-width');
      // the text's own width: scrollWidth rounds, so a name cut by a fraction of a pixel would count as whole
      const rg = document.createRange(); rg.selectNodeContents(nm);
      const tw = wide(rg);
      if (tw <= wide(nm)) continue;
      const want = Math.ceil(tw) + 1;
      const cv = chip.querySelector<HTMLElement>(':scope > .cv')!;
      const cs = getComputedStyle(chip);
      const gap = parseFloat(cs.columnGap) || 0;
      const room = inner(chip) - Array.from(chip.children).filter((c) => c !== nm && c !== cv).reduce((a, c) => a + wide(c) + gap, 0) - gap - 3 * (parseFloat(getComputedStyle(cv).fontSize) || 12);
      nm.style.minWidth = `${Math.max(0, Math.min(want, room))}px`;
    }
    const glide = this._glides;
    this._fitBars(card as HTMLElement, inner);
    // rows that show the same thing stand the same way: when one of them moves its buttons down, they all do
    const alike = new Map<string, HTMLElement[]>();
    for (const right of Array.from(card.querySelectorAll<HTMLElement>('.row > .right'))) {
      const row = right.parentElement!;
      if (row.clientWidth > 0) {
        const same = [...Array.from(row.classList).filter((c) => c.startsWith('k-')), ...CurioCard._leaves(right).map((e) => e.classList[0] ?? e.localName)].join(' ');
        alike.set(same, [...(alike.get(same) ?? []), row]);
      }
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const ico = row.querySelector(':scope > .ico');
      const scale = Number(getComputedStyle(card).getPropertyValue('--cc-s')) || 1;
      // the name keeps room for itself, or for a few words when it is long (it glides then)
      const nm = ((e) => (e ? wide(e) : 0))(row.querySelector(':scope > .txt .nm .mq'));
      // the name keeps its whole width up to half the row first; a longer name glides in what is left
      const txt = inner(row) - (ico ? wide(ico) + gap : 0);
      // a name keeps room for a few words and glides in it; buttons only move down when it would have almost none
      const keep = Math.min(Math.ceil(nm), 96 * scale);
      const avail = txt - keep - gap;
      // only a word value and no line under the name: it stays on the right and the name glides, like the other rows.
      // Only when the name would have almost no room does the value take the free line under it (no extra height)
      if (right.children.length === 1 && right.firstElementChild!.matches('.rv.txt') && !row.querySelector(':scope > .txt > .sub')) {
        // with gliding off (the setting, or a device that asks for less motion) a name would be cut, so the value
        // moves under it as soon as the whole name doesn't fit beside it
        if (wide(right) > (glide ? avail : txt - Math.ceil(nm) - gap) + 0.5) row.classList.add('rsub');
        continue;
      }
      if (wide(right) <= avail + 0.5) continue;
      const n = mode === 'wrap' ? [] : named(CurioCard._leaves(right).flatMap((e) => (e.classList.contains('obtns') ? Array.from(e.children) : [e])));
      if (n.length && (mode === 'icons' || (smart && apart(n)))) {
        n.forEach((e) => e.classList.add('icn'));
        if (wide(right) <= avail + 0.5) continue;
        if (mode === 'smart') n.forEach((e) => e.classList.remove('icn'));
      }
      row.classList.add('rwrap');
    }
    for (const rows of alike.values()) if (rows.some((r) => r.classList.contains('rwrap'))) rows.forEach((r) => {
      if (r.classList.contains('rwrap')) return;
      r.classList.add('rwrap');
      if (mode === 'smart') r.querySelectorAll('.right .icn').forEach((e) => e.classList.remove('icn'));
    });
  }

  /** A big number that is wider than its tile gets smaller, since a digit that is cut away makes it another number */
  private _fitNumbers(card: Element) {
    const todo: [HTMLElement, number][] = [];
    for (const big of Array.from(card.querySelectorAll<HTMLElement>('.big:not(.txtv, .off)'))) {
      const v = big.querySelector<HTMLElement>(':scope > .v');
      const have = big.clientWidth;
      if (!v || have <= 0) continue;
      const unit = big.querySelector(':scope > :is(.u, .deg)') as HTMLElement | null;
      const gap = unit ? parseFloat(getComputedStyle(big).columnGap) || 0 : 0;
      const size = parseFloat(getComputedStyle(big).fontSize) || 34;
      // a short unit stays whole; a long one keeps a few letters
      const need = wide(v) + (unit ? gap + Math.min(unit.scrollWidth, size * 0.42 * 4) : 0);
      if (need > have + 0.5) todo.push([big, Math.max(12, (size * have) / need - 0.2)]);
    }
    for (const [big, size] of todo) { big.style.fontSize = `${size.toFixed(1)}px`; big.setAttribute('data-fit', ''); }
  }

  /** The level bars of a list are read against each other, so bars and values stand in line and are the same on every row, in
   * every group. Long names glide and never change the length. Only a card without room for a few words and a bar does, down to 44 px */
  private _fitBars(card: HTMLElement, inner: (el: Element) => number) {
    const rows = Array.from(card.querySelectorAll<HTMLElement>('.row:has(> .right > .lvl)')).filter((r) => r.clientWidth > 0);
    if (!rows.length) return;
    // the values are as wide as the widest, or the bars before them would not stand in line
    const value = Math.ceil(Math.max(...rows.map((r) => Math.max(0, ...Array.from(r.querySelectorAll(':scope > .right > .lvl + .rv'), wide)))));
    if (value) card.style.setProperty('--lvv', `${value}px`);
    const words = 96 * (Number(getComputedStyle(card).getPropertyValue('--cc-s')) || 1);
    let len = 84;
    for (const row of rows) {
      const right = row.querySelector<HTMLElement>(':scope > .right')!;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const ico = row.querySelector(':scope > .ico');
      const rest = wide(right) - wide(right.querySelector(':scope > .lvl')!);
      len = Math.min(len, inner(row) - (ico ? wide(ico) + gap : 0) - words - gap - rest);
    }
    card.style.setProperty('--lvw', `${Math.max(44, Math.floor(len))}px`);
  }

  /** A light, switch or fan tile whose row a taller neighbour stretches has room to spare. Its toggle then moves down to the
   * button row and a lifted word lines up with the neighbour's number. Every tile is measured compact first, in one go, so
   * the choice never depends on itself: the tall look is only taken where it fits in the height the row already has */
  private _fitTall() {
    const card = this.shadowRoot?.querySelector('ha-card');
    if (!card) return;
    const tiles = Array.from(card.querySelectorAll<HTMLElement>('.tile:has(> .swbar):not(.ba-inline)'));
    const was = Array.from(card.querySelectorAll<HTMLElement>('.tile.tall'));
    if (!tiles.length && !was.length) return;
    for (const t of was) { t.classList.remove('tall', 'thm'); t.style.removeProperty('--thmin'); }
    const heads = new Map<HTMLElement, number>();
    for (const t of Array.from(card.querySelectorAll<HTMLElement>('.tile'))) { const th = t.querySelector<HTMLElement>(':scope > .th'); if (th) heads.set(t, rect(th).height); }
    const picks: [HTMLElement, number][] = [];
    for (const t of tiles) {
      // only where the button row is empty: a tile with buttons keeps its toggle by its name
      if (Array.from(t.querySelectorAll<HTMLElement>(':scope > .cbar')).some((cb) => CurioCard._leaves(cb).length)) continue;
      const sw = t.querySelector<HTMLElement>(':scope > .th > .sw');
      if (!sw) continue;
      const r = rect(t);
      if (r.height < 1) continue;
      const cs = getComputedStyle(t);
      let used = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
      for (const c of Array.from(t.children) as HTMLElement[]) {
        if (c.classList.contains('swbar') || c.classList.contains('ind') || getComputedStyle(c).position === 'absolute') continue;
        const ccs = getComputedStyle(c);
        if (ccs.display === 'none') continue;
        used += rect(c).height + parseFloat(ccs.marginTop) + parseFloat(ccs.marginBottom);
      }
      const s = parseFloat(getComputedStyle(card).getPropertyValue('--cc-s')) || 1;
      const bar = rect(sw).height + 10 * s;
      // a lifted word lines up with the number of a neighbour in the same row
      const th = heads.get(t) ?? 0;
      let thmin = 0;
      if (t.querySelector(':scope > .hword')) for (const [o, h] of heads) if (o !== t && Math.abs(rect(o).top - r.top) < 2 && o.querySelector(':scope > .big, :scope > .hword')) thmin = Math.max(thmin, h);
      const grow = Math.max(0, thmin - th);
      if (r.height - used >= bar + grow + 4) picks.push([t, thmin > th ? thmin : 0]);
    }
    for (const [t, m] of picks) { t.classList.add('tall'); if (m) { t.classList.add('thm'); t.style.setProperty('--thmin', `${m}px`); } }
  }

  /* A button line split by spaces in buttons_order: when its parts don't fit on one line, stack it,
     so the middle part gets its own line instead of sitting off centre beside another part */
  private _fitSegs() {
    const card = this.shadowRoot?.querySelector('ha-card');
    if (!card) return;
    for (const bar of Array.from(card.querySelectorAll<HTMLElement>('.cbar.segs'))) {
      const gap = parseFloat(getComputedStyle(bar).columnGap) || 0;
      let need = 0; let parts = 0;
      for (const seg of Array.from(bar.children)) {
        const l = CurioCard._leaves(seg);
        if (!l.length) continue;
        const g = parseFloat(getComputedStyle(seg).columnGap) || 0;
        need += l.reduce((a, e) => a + (e.classList.contains('vol') ? 160 : wide(e)), 0) + g * (l.length - 1);
        parts++;
      }
      need += gap * Math.max(0, parts - 1);
      bar.classList.toggle('stack', need > bar.clientWidth + 0.5);
    }
  }

  /* "Bred" spans two columns. Where only one column fits, the item already has the whole width, and a span of two
     would make a column that isn't there, so the grid gets c1. Counted from the width, never from the grid itself,
     which a wide item would change. */
  private _fitWide() {
    // a video's still goes to the left of the rest where its tile has room for both
    for (const el of Array.from(this.shadowRoot?.querySelectorAll<HTMLElement>('.tile.vid') ?? [])) {
      const w = el.clientWidth / (Number(getComputedStyle(el).getPropertyValue('--cc-s')) || 1);
      el.classList.toggle('vwide', w >= 540);
      el.classList.toggle('vthin', w < 340);
    }
    for (const el of Array.from(this.shadowRoot?.querySelectorAll<HTMLElement>('.items') ?? [])) {
      if (!el.querySelector(':scope > .it.wide, :scope > .tile.media')) { el.classList.remove('c1'); continue; }
      const cs = getComputedStyle(el);
      let n: number;
      if (el.classList.contains('cols')) n = Number(cs.getPropertyValue('--cc-cols')) || 1;
      else {
        const w = el.clientWidth, gap = parseFloat(cs.columnGap) || 0;
        const min = Math.min((parseFloat(cs.getPropertyValue('--cc-minw')) || 230) * (Number(cs.getPropertyValue('--cc-s')) || 1), w);
        n = cs.display === 'grid' ? Math.max(1, Math.floor((w + gap) / (min + gap))) : 2;
      }
      el.classList.toggle('c1', n < 2);
    }
  }

  /* Wide items: make each item wide enough for its row of chips and buttons, so they don't wrap
     when the card has the room. A narrow column still wraps, since the width never exceeds the card. */
  private _fitWidth() {
    const cfg = this._config;
    const card = this.shadowRoot?.querySelector('ha-card');
    if (!cfg || !card) return;
    const on = card.classList.contains('wide-items') && (cfg.layout ?? 'tiles') === 'tiles' && !cfg.columns && !(cfg.item_width && cfg.item_width > 0);
    let want = 0;
    if (on) {
      const scale = Number(getComputedStyle(card).getPropertyValue('--cc-s')) || 1;
      let need = 0;
      for (const bar of Array.from(card.querySelectorAll(':is(.tile, .tile > .vb) > .cbar'))) {
        // a stepper that takes a whole line fills whatever width it gets, so it says nothing about how much is needed
        const parts = CurioCard._leaves(bar).filter((e) => getComputedStyle(e).flexBasis !== '100%');
        if (parts.length < 2) continue;
        const gap = parseFloat(getComputedStyle(bar).columnGap) || 0;
        const tile = getComputedStyle(bar.parentElement!);
        const sum = parts.reduce((a, e) => a + wide(e), 0) + gap * (parts.length - 1) + parseFloat(tile.paddingLeft) + parseFloat(tile.paddingRight) + 2;
        need = Math.max(need, sum);
      }
      if (need > 330 * scale) want = Math.ceil(need / scale / 10) * 10;
      // a hair more or less, as the browser rounds, must not move the items ten pixels
      const w = need / scale; if (this._autoW && w <= this._autoW + 0.5 && w > this._autoW - 10.5) want = this._autoW;
    }
    if (want !== this._autoW) this._autoW = want;
  }

  static styles = [baseStyles, themeStyles, lightStyles, narrowCss, ledCss, markCss, css`
    /* inside the card, in the bottom left corner: Home Assistant's round button with three dots is in the top right, its pencil in the middle */
    :host([tagged]) { position: relative; --curio-tag: 24px; }
    :host([tagged]) ha-card { padding-bottom: max(var(--cc-pad), 28px); }
    :host([tagged]) ha-card.bg-none { padding-bottom: 24px; }
    :host([tagged]) curio-line { display: block; padding-bottom: 21px; }
    :host([tagged]) curio-frame { padding-bottom: 24px; }
    .notfor { position: relative; } .notfor > :not(span) { display: block; opacity: 0.35; }
    .notfor > span { position: absolute; inset: 50% auto auto 50%; transform: translate(-50%, -50%); padding: 3px 11px; border-radius: 99px; font: 500 12px/1.4 var(--ha-font-family-body, Roboto, sans-serif); white-space: nowrap;
      color: var(--primary-text-color); background: var(--card-background-color, #fff); box-shadow: 0 0 0 1px color-mix(in srgb, var(--primary-text-color) 18%, transparent); }
  `];
}

if (!customElements.get('curio-card')) customElements.define('curio-card', CurioCard);

(window as any).customCards = (window as any).customCards || [];
if (!(window as any).customCards.some((c: any) => c.type === 'curio-card')) {
  (window as any).customCards.push({
    type: 'curio-card',
    name: 'Curio Card',
    description: 'Dynamic lists with rules, five themes and a friendly editor.',
    preview: true,
    documentationURL: 'https://github.com/oreskov/curio-card',
  });
}
// spaces, since Chrome's console ignores letter-spacing; inline-block, or Firefox cuts the top and bottom off
console.info(`%cC U R I O   C A R D%c${CARD_VERSION}`,
  'display:inline-block;background:#1a120b;color:#f0b04f;border:1px solid #7a5426;border-right:0;font-weight:700;border-radius:4px 0 0 4px;padding:3px 10px;text-shadow:0 0 8px #f0a040',
  'display:inline-block;background:#f0b04f;color:#1a0f07;border:1px solid #f0b04f;font-weight:700;border-radius:0 4px 4px 0;padding:3px 8px');
