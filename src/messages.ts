/* mode: messages. A message comes when something is true, says so when it is solved, and leaves again. When there is nothing to say the
   card takes no room. messages-data.ts finds what is true, and here is how a message lives: on, solved or put aside, and out.
   The element is kept by the card also while the card is hidden, so it still knows whether there is anything to see. */
import { ledBy, ledCss } from './leads';
import { LitElement, html, nothing, svg } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import type { ActionConfig, HomeAssistant } from './types';
import { actOf, inertBtn, pressedOf, showOf, type Btn } from './buttons';
import { resolveAction, tipOf } from './engine/action';
import { cssColor } from './engine/color';
import { clock, takeWake, toNum } from './engine/filter';
import { fitAction } from './engine/fit';
import { foretell } from './engine/target';
import { moveFocus } from './focus';
import { translator, type Translator } from './i18n';
import { interact, type Gesture } from './interact';
import { iconOf, inOrder, isPut, messagesOf, movingOf, MSG_LOOKS, sampleOf, SHOW, solvedOf, toldNow, unsure, type Memory, type MessagesConfig, type Told } from './messages-data';
import { messagesCss } from './messages-style';
import { ranOn } from './runs';
import { isLight, LIGHT_THEMES, schemeClasses } from './scheme';
import { BEAT } from './separator-style';
import { THEMES } from './themes/index';
import { ALSO, forViewer, hush, lasted, sees, unhush, type Viewer, type WelcomeConfig } from './welcome-data';

type Stage = 'on' | 'solved' | 'aside' | 'out';
interface Row { k: string; n: Told; title: string; sub: string; stage: Stage; /** it has been seen, so it is told when it is solved */ seen: boolean; /** the house is working on it */ busy: boolean; /** what was put aside, while it can be undone */ undo?: string; timer?: ReturnType<typeof setTimeout> }

/** how long the words stand when it is solved, and when it can be undone */
const REST = 2700; const UNDO = 4200;
/** how long it takes to leave, see the transitions in the styles */
const LEAVE = 620;
const OK = html`<svg class="ok" viewBox="0 0 24 24"><path pathLength="1" d="M5.5 12.6l4.3 4.3L18.7 7.6"/></svg>`;

export class CurioMessages extends LitElement {
  static properties = { note: { attribute: false } };
  static styles = [messagesCss, ledCss];
  /** said while the dashboard is being edited and there is nothing to show */
  note = '';
  /** called when time has passed, so something may have come or gone */
  changed?: () => void;
  private _hass?: HomeAssistant;
  private _c?: MessagesConfig;
  private _raw?: MessagesConfig;
  private _who?: Viewer;
  private _pv = false;
  private _rows: Row[] = [];
  private _mem: Memory = { first: new Map(), on: new Map(), silent: new Map() };
  private _stale = true;
  private _wide = false;
  private _open = '';
  /** everything that is true, what is put aside too */
  private _told: Told[] = [];
  private _sig = '';
  private _t: Translator = translator('en');
  private _timer?: ReturnType<typeof setTimeout>;
  /** the place is opening or closing */
  private _moves = false;
  private _moveT?: ReturnType<typeof setTimeout>;
  private _shut?: boolean;

  /** what is there when the page opens, or comes back, just stands there. Only what comes later glides in */
  connectedCallback() {
    super.connectedCallback(); if (this._new || this._rows.some((r) => r.seen)) this.toggleAttribute('still', true);
    this._new = false; requestAnimationFrame(() => requestAnimationFrame(() => this.removeAttribute('still')));
  }
  private _new = true;

  /* ---------------- what is on the card ---------------- */
  /** the house and the settings as they are now. It is a call and not properties, because it also works while the element is not on the page */
  give(raw: MessagesConfig, hass: HomeAssistant, who: Viewer, preview: boolean) {
    const moved = raw !== this._raw || who.id !== this._who?.id || who.name !== this._who?.name || preview !== this._pv;
    if (!moved && hass === this._hass && !this._stale) return;
    const first = !this._raw; this._raw = raw; this._who = who; this._pv = preview; this._hass = hass; this._stale = false;
    this._c = forViewer(raw as unknown as WelcomeConfig, who) as unknown as MessagesConfig;
    this._t = translator(hass.locale?.language ?? hass.language ?? 'en');
    ranOn.add(this._again); if (preview) SHOW.on.add(this._again); else SHOW.on.delete(this._again);
    this._work(moved && !first);
    if (first && this.gone) this._new = false;
  }
  /** the card has left the page */
  rest() { clearTimeout(this._timer); this._rows.forEach((r) => clearTimeout(r.timer)); this._rows = this._rows.filter((r) => r.stage === 'on'); ranOn.delete(this._again); SHOW.on.delete(this._again); clearTimeout(this._armT); this._armed = ''; this._stale = true; }
  private _again = () => { this._stale = true; this.changed?.(); };
  /** nothing to say, and nothing on its way out */
  get gone() { return !this._rows.length && !this._calm; }
  private get _calm() { return this._c?.when_ok === 'say' && messagesOf(this._c).some((m) => sees(m, this._who!)); }
  /** anybody who has something to hear from this card */
  get empty() { return !messagesOf(this._c ?? {}).length; }

  private _played = SHOW.play;
  private _playing = 0;
  private _work(moved: boolean) {
    const hass = this._hass!; const t = this._t; const now = clock.now(); const list = messagesOf(this._c!);
    this._mem.on = new Map(); for (const r of this._rows) if (r.stage === 'on' && !r.n.sample) this._mem.on.set(r.n.at, new Set([...(this._mem.on.get(r.n.at) ?? []), ...r.n.ids]));
    if (moved) { this._mem.first.clear(); this._mem.silent.clear(); }
    takeWake(); const { told, due } = toldNow(hass, list, this._who!, t, this._mem); const wake = Math.min(due, takeWake()); this._told = told;
    const live = this._pv ? this._shown(told, list) : told.filter((n) => !isPut(n)); const old = new Map(this._rows.map((r) => [r.k, r])); const has = new Set(live.map((n) => n.k));
    // while Home Assistant starts, half the house doesn't answer yet. Nothing new is said but what is urgent, and nothing is called solved
    const state = (hass as any).config?.state; const starts = !!state && state !== 'RUNNING' && !this._pv;
    const rows: Row[] = [];
    for (const n of live) {
      let r = old.get(n.k);
      if (starts && n.tone !== 'urgent') { if (r?.stage === 'on') rows.push(r); continue; }
      r ??= { k: n.k, n, title: '', sub: '', stage: 'on', seen: false, busy: false };
      if (r.stage !== 'on') { clearTimeout(r.timer); r.undo = undefined; r.stage = 'on'; }
      Object.assign(r, { n, title: n.title, sub: n.sub, busy: false }); rows.push(r);
    }
    // what is no longer true stays where it stood until it has said so
    this._rows.forEach((r, i) => {
      if (has.has(r.k)) return;
      if (r.stage === 'on') {
        if (moved && !this._playing) return clearTimeout(r.timer);
        const moving = movingOf(hass, r.n, t); const put = told.some((n) => n.k === r.k);
        if (starts || (moving && !put)) { if (moving) Object.assign(r, { busy: true, title: moving, sub: '' }); }
        else if (put || !r.seen || r.n.m.solved === false || (!r.n.sample && unsure(hass, r.n))) this._leave(r);
        else this._solve(r);
      }
      rows.splice(Math.min(i, rows.length), 0, r);
    });
    this._rows = rows; if (this._live.length < 2) this._wide = false;
    this._next(wake); this._draw();
  }
  private get _live() { return this._rows.filter((r) => r.stage === 'on'); }
  /** in the editor: the message that is open there, and an example when there is nothing to see */
  private _shown(told: Told[], list: { for?: string[]; not_for?: string[] }[]): Told[] {
    const { at, play } = SHOW; const ex = (i: number) => sampleOf(this._hass!, messagesOf(this._c!)[i], i, this._who!, this._t); const mine = (i: number) => sees(list[i], this._who!);
    if (play !== this._played) { this._played = play; this._playing = 1; setTimeout(() => { this._playing = 0; this._again(); }, REST + LEAVE + 700); }
    if (at !== undefined && list[at] && mine(at)) {
      if (this._playing) return [];
      const real = told.filter((n) => n.at === at); return [...(real.length ? real : [ex(at)]), ...told.filter((n) => n.at !== at)];
    }
    return told.length || this._calm ? told : inOrder(list.map((_, i) => i).filter(mine).map(ex));
  }
  private _solve(r: Row, pressed = false) {
    clearTimeout(r.timer); const ms = clock.now() - r.n.since;
    Object.assign(r, { stage: 'solved', busy: false, title: solvedOf(this._hass!, r.n, this._t, pressed), sub: pressed ? '' : ms < 6e4 ? this._t('ms_solved') : this._t('ms_solved_in').replace('{time}', lasted(ms, this._t)) });
    r.timer = setTimeout(() => { this._leave(r); this._draw(); }, pressed ? UNDO : REST);
  }
  private _leave(r: Row) { clearTimeout(r.timer); r.stage = 'out'; r.timer = setTimeout(() => { this._rows = this._rows.filter((x) => x !== r); this._draw(); if (!this._rows.length) this.changed?.(); }, LEAVE); }
  /** the next minute of a message that says how long it has been, or the moment something is due */
  private _next(due: number) {
    clearTimeout(this._timer); const now = clock.now(); let at = due;
    for (const r of this._live) if (!r.busy) at = Math.min(at, now + 6e4 - ((now - r.n.since) % 6e4));
    if (at < Infinity) this._timer = setTimeout(this._again, Math.max(200, Math.min(at - now + 60, 864e5)));
  }
  /** Home Assistant sends every change in the house, and the card is drawn when one of them says something here */
  private _draw() {
    const sig = JSON.stringify([this._rows.map((r) => [r.k, r.stage, r.busy, r.title, r.sub, r.undo, r.n.icon, r.n.tone, r.n.done, r.n.btns, r.n.many]), this._hass?.themes?.darkMode, this._wide, this._open, this._armed]);
    if (sig === this._sig && this._drawn === this._c) return;
    this._sig = sig; this._drawn = this._c; this.requestUpdate();
  }
  private _drawn?: MessagesConfig;
  /** a card that one of the buttons shows or hides has come out or gone away */
  relight() { if (JSON.stringify(this._raw ?? '').includes('"curio"')) this._again(); }

  /* ---------------- presses ---------------- */
  private _more(entityId?: string) { if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true })); }
  /** about: what the message is about. An action that says nothing about where it goes is sent there, also when several are gathered */
  private _act(a: ActionConfig, about: string[], own?: string) {
    const id = own || about[0] || undefined;
    if (a.action === 'more-info') return this._more((a as any).entity ?? id);
    const x: any = id ? resolveAction(this._hass, id, a) : { ...a };
    if (x.action === 'call-service') { x.action = 'perform-action'; x.perform_action = x.service; delete x.service; }
    if (!own && about.length > 1 && x.target?.entity_id === id && !(a as any).target) x.target = { entity_id: about };
    foretell(this._hass, x, id, this._again);
    for (const y of fitAction(this._hass, x, id) as any[]) this.dispatchEvent(new CustomEvent('hass-action', { detail: { config: { entity: y.action === 'toggle' ? y.entity ?? id : id, tap_action: y }, action: 'tap' }, bubbles: true, composed: true }));
  }
  /** the button that waits for its second press */
  private _armed = '';
  private _armT?: ReturnType<typeof setTimeout>;
  private _arm(key: string) { clearTimeout(this._armT); this._armed = key; if (key) this._armT = setTimeout(() => this._arm(''), 3000); this._draw(); }
  private _press(r: Row, x: Btn, g: Gesture) {
    const a = actOf(x, g); if (!a) return;
    if (g === 'tap' && x.b.confirm && this._armed !== x.key) return this._arm(x.key);
    if (this._armed) this._arm('');
    // an example is about nothing that is wrong, so its button does nothing
    if (!r.n.sample) this._act(a, r.n.ids, x.e || undefined);
  }
  /** put aside, or taken care of: done says so in green. Both can be undone for a moment */
  private _put(r: Row, done: boolean) {
    if (this._pv) return;
    hush(r.n.key); r.undo = r.n.key;
    if (done) this._solve(r, true);
    else { clearTimeout(r.timer); Object.assign(r, { stage: 'aside', title: this._t('ms_aside'), sub: this._t('ms_aside_d') }); r.timer = setTimeout(() => { this._leave(r); this._draw(); }, UNDO); }
    this._draw(); this.updateComplete.then(() => moveFocus(this.renderRoot.querySelector<HTMLElement>('.undo')));
  }
  private _undo(r: Row) { unhush([r.undo!, ...this._told.filter((n) => n.k === r.k).map((n) => n.key)].join(ALSO)); this._again(); }

  /* ---------------- drawing ---------------- */
  private _trace(theme: string) {
    return html`<i class="tr" aria-hidden="true">${theme === 'pulse' ? html`<i class="ln"></i><svg viewBox="0 0 72 30">${svg`<path d=${BEAT}/>`}</svg><i class="ln"></i>` : html`<i class="t1"></i><i class="t2"></i>`}</i>`;
  }
  private _btn(r: Row, x: Btn) {
    const t = this._t; const hass = this._hass!; const armed = this._armed === x.key; const so = x.e ? hass.states[x.e] : undefined; const name = armed ? t('tb_again') : x.name; const show = armed ? 'both' : showOf(x.b, 'both');
    const says = name || tipOf(hass, t, actOf(x, 'tap')); const inert = inertBtn(x); const col = x.b.color ? (x.b.color === 'accent' ? 'var(--a)' : cssColor(x.b.color)) : '';
    return html`<button class="bt ${x.on ? 'on' : ''} ${armed ? 'armed' : ''} ${inert ? 'inert' : ''} ${name ? '' : 'bare'} ${show === 'both' ? '' : `b-${show}`}" style=${col ? `--bt:${col}` : nothing} ?disabled=${x.dead} title=${says} aria-label=${says || x.icon || t('we_b_buttons')} aria-pressed=${pressedOf(hass, x) ?? nothing} data-leads=${ledBy(x.b)}
      ${interact({ on: (g) => this._press(r, x, g), double: !!actOf(x, 'double_tap'), inert })}>${x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : so ? html`<ha-state-icon .hass=${hass} .stateObj=${so}></ha-state-icon>` : name ? nothing : html`<ha-icon icon="mdi:gesture-tap-button"></ha-icon>`}${name ? html`<span>${name}${x.b.state && x.state && !armed ? html`<small>${x.state}</small>` : nothing}</span>` : nothing}</button>`;
  }
  /** the words open what the message is about. Several in one are shown one by one, and each opens its own */
  private _words(r: Row, done: boolean) {
    const { n } = r; const a = n.m.tap_action; const own = a?.action; const folds = !!n.many && !own && !done; const wide = folds && this._open === r.k;
    const go = done || own === 'none' || (!folds && !own && !n.ids[0]) ? undefined : () => { if (folds) { this._open = wide ? '' : r.k; return this._draw(); } if (!n.sample) this._act(a ?? ({ action: 'more-info' } as ActionConfig), n.ids); };
    return html`<span class="w ${go ? 'go' : ''}" role=${go ? 'button' : nothing} tabindex=${go ? '0' : nothing} aria-expanded=${folds ? String(wide) : nothing} @click=${go} @keydown=${go && ((e: KeyboardEvent) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(); } })}><b>${r.title}</b>${r.sub && !wide ? html`<small>${r.sub}</small>` : nothing}${
      wide ? html`<span class="each">${n.many!.map((x) => html`<button @click=${(e: Event) => { e.stopPropagation(); this._more(x.id); }}>${x.name}</button>`)}</span>` : nothing}</span>`;
  }
  protected render() {
    const c = this._c; const hass = this._hass; if (!c || !hass) return nothing;
    const t = this._t; const theme = THEMES.includes(c.theme as any) ? c.theme! : 'glass'; const look = MSG_LOOKS.includes(c.look!) ? c.look! : 'card';
    const said = (r: Row) => (r.stage === 'solved' || r.stage === 'aside') && r.seen; const live = this._live; const solved = this._rows.some(said); const [first] = live;
    const calm = this._calm && !live.length && !solved;
    // the top one is open. What was just solved is read first, but nothing waits for that when it is urgent
    const open = (r: Row) => said(r) || (r.stage === 'on' && (this._wide || (r === first && (!solved || r.n.tone === 'urgent'))));
    const held = solved && !!first && !open(first); const left = held ? live : live.slice(1); const top = live.find(open) ?? this._rows.find(said);
    const awake = typeof document === 'undefined' || document.visibilityState !== 'hidden';
    const row = (r: Row) => {
      const o = open(r); if (o && awake) r.seen = true; const { n } = r; const done = r.stage !== 'on'; const more = r === top && left.length > 0; const free = !done && !r.busy;
      const cross = free && n.tone !== 'urgent' && !n.done && n.m.dismiss !== false;
      return html`<div class="m t-${r.undo && r.stage !== 'solved' ? 'put' : done && r.seen ? 'done' : n.tone} ${o ? 'o' : ''} ${done ? r.stage : ''} ${r.busy ? 'busy' : ''}" role=${n.tone === 'urgent' ? 'alert' : 'status'} ?inert=${!o}><div class="cl"><div class="mi">
        <span class="lamp"><ha-icon .icon=${n.icon}></ha-icon>${OK}</span>${this._words(r, done)}${this._trace(theme)}
        ${free && (n.btns.length || n.done) ? html`<span class="bs2">${n.btns.map((x) => this._btn(r, x))}${n.done ? html`<button class="bt" @click=${() => this._put(r, true)}><ha-icon icon="mdi:check"></ha-icon><span>${n.done}</span></button>` : nothing}</span>` : nothing}
        ${r.undo && (r.stage === 'aside' || r.stage === 'solved') ? html`<span class="bs2"><button class="bt b-text undo" @click=${() => this._undo(r)}><span>${t('ed_rcp_undo')}</span></button></span>` : nothing}
        <span class="ed">${more ? html`<button class="mo ${this._wide ? 'up' : ''}" aria-expanded=${String(this._wide)} aria-label=${this._wide ? t('ms_fewer_d') : t(left.length === 1 ? 'ms_more_d1' : 'ms_more_d').replace('{n}', String(left.length))} @click=${() => { this._wide = !this._wide; this._draw(); }}>${this._wide ? nothing : left.slice(0, 4).map((x) => html`<i class="pi t-${x.n.tone}"><ha-icon .icon=${x.n.icon}></ha-icon></i>`)}<span>${this._wide ? t('ms_fewer') : `+${left.length}`}</span><svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button>` : nothing}${
          cross ? html`<button class="x" title=${t('ms_put')} aria-label=${t('ms_put')} @click=${() => this._put(r, false)}><svg viewBox="0 0 24 24"><path d="M7.5 7.5l9 9m0-9l-9 9"/></svg></button>` : nothing}</span>
      </div></div></div>`;
    };
    const watched = [...new Set(messagesOf(c).filter((m) => sees(m, this._who!)).map(iconOf))].slice(0, 8);
    const quiet = this._calm ? html`<div class="m q t-done ${calm ? 'o' : ''}" ?inert=${!calm}><div class="cl"><div class="mi"><span class="lamp">${OK}</span><span class="w"><b>${c.ok_text || t('ms_all_ok')}</b></span>${this._trace(theme)}<span class="eye" title=${t('ms_watches')}>${watched.map((x) => html`<ha-icon .icon=${x}></ha-icon>`)}</span></div></div></div>` : nothing;
    const lt = LIGHT_THEMES.includes(theme) && isLight(c.scheme, hass); const op = Math.max(0, Math.min(100, toNum(c.card_opacity as any) ?? 100)); const rad = toNum(c.card_radius as any); const card = look === 'card';
    const cls = [`th-${theme}`, schemeClasses(theme, c.scheme, hass), ...(card ? [op < 100 ? 'bg-op' : '', c.hide_border ? 'no-border' : '', c.hide_shadow ? 'no-shadow' : '', rad !== null && rad >= 0 ? 'rad' : ''] : ['bg-none'])].filter(Boolean).join(' ');
    const shut = !calm && !this._rows.some((r) => r.stage !== 'out');
    if (shut !== this._shut) { if (this._shut !== undefined && !this.hasAttribute('still')) { this._moves = true; clearTimeout(this._moveT); this._moveT = setTimeout(() => { this._moves = false; this.requestUpdate(); }, LEAVE); } this._shut = shut; }
    return html`<div class="fold ${shut ? 'shut' : ''} ${this._moves ? 'mv' : ''}"><div class="cl"><div class="nb ${theme} ${lt ? 'lt' : ''} ${c.scheme === 'dark' || c.scheme === 'light' ? 'sch' : ''} lk-${look}" style=${c.color ? `--c1:${cssColor(c.color)}` : nothing}><ha-card class=${cls} style="${op < 100 ? `--cc-op:${op / 100};` : ''}${rad !== null && rad >= 0 ? `--cc-rad:${rad}px` : ''}">${repeat(this._rows, (r) => r.k, row)}${quiet}</ha-card></div></div></div>${
      this.note && shut && !this._rows.length ? html`<div class="note">${this.note}</div>` : nothing}`;
  }
}
if (!customElements.get('curio-messages')) customElements.define('curio-messages', CurioMessages);
