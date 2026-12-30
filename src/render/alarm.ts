/* Alarm panels: the mode bar and disarm button on tiles, one button on list rows, and the panel with the keypad.
   The code only lives in memory while the panel is open. It is sent once with the call and then forgotten. */
import { html, nothing, svg } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { Item } from '../types';
import type { RenderCtx } from './item';
import { hasCtl, lookOf, offNow } from './item';
import { I } from './icons';

const s = (b: unknown) => svg`<svg class="ci" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
export const AI = {
  home: I.home,
  away: s(svg`<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10"/><path d="M9.5 12H20M16 7.5l4.5 4.5-4.5 4.5"/>`),
  night: s(svg`<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>`),
  vacation: s(svg`<rect x="4" y="8" width="16" height="12" rx="2.5"/><path d="M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.500V8M9 12v4M15 12v4"/>`),
  bypass: s(svg`<path d="M12 21s7-3.4 7-9.200V5.700L12 3 5 5.700v6.100C5 17.6 12 21 12 21z"/><path d="M9 9.500l6 5M15 9.500l-6 5"/>`),
  shield: s(svg`<path d="M12 21s7-3.4 7-9.200V5.700L12 3 5 5.700v6.100C5 17.6 12 21 12 21z"/>`),
  shieldOk: s(svg`<path d="M12 21s7-3.4 7-9.200V5.700L12 3 5 5.700v6.100C5 17.6 12 21 12 21z"/><path d="M9 11.800l2.2 2.2 4-4.2"/>`),
  del: s(svg`<path d="M9 6h10a1.5 1.5 0 0 1 1.5 1.500v9A1.5 1.5 0 0 1 19 18H9l-5.5-6z"/><path d="M12 9.800l4.4 4.400M16.4 9.800L12 14.2"/>`),
};
export type ModeId = 'home' | 'away' | 'night' | 'vacation' | 'bypass';
export const MODES: { id: ModeId; f: number; svc: string; state: string }[] = [
  { id: 'home', f: 1, svc: 'alarm_arm_home', state: 'armed_home' },
  { id: 'away', f: 2, svc: 'alarm_arm_away', state: 'armed_away' },
  { id: 'night', f: 4, svc: 'alarm_arm_night', state: 'armed_night' },
  { id: 'vacation', f: 32, svc: 'alarm_arm_vacation', state: 'armed_vacation' },
  { id: 'bypass', f: 16, svc: 'alarm_arm_custom_bypass', state: 'armed_custom_bypass' },
];
export type Phase = 'off' | 'armed' | 'arming' | 'pending' | 'triggered' | 'disarming';
export const phase = (it: Item): Phase => { const x = it.so?.state ?? ''; return x.startsWith('armed') ? 'armed' : x === 'arming' || x === 'pending' || x === 'triggered' || x === 'disarming' ? x : 'off'; };
const clock = (n: number) => (n >= 3600 ? `${Math.floor(n / 3600)}:${String(Math.floor((n % 3600) / 60)).padStart(2, '0')}` : `${Math.floor(n / 60)}`) + `:${String(Math.floor(n % 60)).padStart(2, '0')}`;

/** Seconds left, when the alarm tells its delay (Alarmo does). Home Assistant's own alarms do not, and the card never guesses:
    it then shows a moving line without a number */
export function timing(it: Item): { text: string; left: number; total: number } | null {
  const p = phase(it);
  const total = Number(it.so?.attributes.delay);
  if ((p !== 'arming' && p !== 'pending') || !(total > 0)) return null;
  const gone = Math.max(0, (Date.now() - Date.parse(it.so?.last_changed ?? '')) / 1000) || 0;
  const left = Math.min(total, Math.max(0, Math.ceil(total - gone)));
  return { text: clock(left), left, total };
}
const modeOf = (it: Item) => { const a = it.so?.attributes ?? {}; const x = [it.so?.state, a.arm_mode, a.next_state].find((v) => typeof v === 'string' && v.startsWith('armed')); return MODES.find((m) => m.state === x); };
const openNames = (ctx: RenderCtx, it: Item) => { const o = it.so?.attributes.open_sensors; return o && typeof o === 'object' ? (Array.isArray(o) ? o : Object.keys(o)).map((id: string) => String(ctx.hass.states[id]?.attributes.friendly_name ?? id)) : []; };
/* a mode's own name and icon from "Knapperne på kortet" (button_look alarm_home ...). Never icon only: the name is
   what tells Hjemme from Ude before something as serious as arming. Kode and confirm work exactly as before. */
const modeLook = (ctx: RenderCtx, it: Item, id: string) => lookOf(ctx, it, `alarm_${id}`);
export const modeName = (ctx: RenderCtx, it: Item, id: ModeId) => modeLook(ctx, it, id)?.name || ctx.t('al_' + id);
const modeIcon = (ctx: RenderCtx, it: Item, id: ModeId | 'disarm') => {
  const l = modeLook(ctx, it, id);
  if (l?.show === 'text') return nothing;
  return l?.icon ? html`<ha-icon class="ci" .icon=${l.icon}></ha-icon>` : id === 'disarm' ? I.unlock : AI[id];
};
export function modesFor(ctx: RenderCtx, it: Item) {
  const f = Number(it.so?.attributes.supported_features ?? 0);
  return MODES.filter((m) => f & m.f && hasCtl(ctx, it, `alarm_${m.id}` as any) && !offNow(ctx, it, modeLook(ctx, it, m.id)));
}
/** the line says more than the state itself: a phase that is running, or why arming failed */
export const alarmNews = (ctx: RenderCtx, it: Item) => !['off', 'armed'].includes(phase(it)) || (phase(it) === 'off' && ctx.al.failed(it) && openNames(ctx, it).length > 0);
/** what the line under the name says. said: the state itself already stands on the item, so the line leaves it out */
export function alarmSub(ctx: RenderCtx, it: Item, said = false): string {
  const t = ctx.t, p = phase(it), m = modeOf(it), o = openNames(ctx, it);
  const at = () => new Date(it.so?.last_changed ?? '').toLocaleTimeString(ctx.lang, { hour: '2-digit', minute: '2-digit' });
  if (p === 'arming') return [said ? '' : t('al_arming'), m ? modeName(ctx, it, m.id) : ''].filter(Boolean).join(' · ');
  if (p === 'pending') return t('al_pending');
  if (p === 'triggered') return [said ? at() : `${t('al_triggered')} ${at()}`, o.join(', ')].filter(Boolean).join(' · ');
  if (p === 'off' && ctx.al.failed(it) && o.length) return `${t('al_open')} ${o.join(', ')}`;
  return [said ? '' : it.value, it.sub !== it.name ? it.sub : ''].filter(Boolean).join(' · ');
}
const needCode = (ctx: RenderCtx, it: Item, disarm: boolean) => { const a = it.so?.attributes ?? {}; return !!a.code_format && !ctx.al.hasDefault(it) && (disarm || a.code_arm_required !== false); };
const stop = (e: Event) => e.stopPropagation();
const label = (ctx: RenderCtx, it: Item) => (phase(it) === 'arming' ? ctx.t('al_cancel') : modeLook(ctx, it, 'disarm')?.name || ctx.t('al_disarm'));

/** a press on an arm or disarm button: with a code the keypad opens, without one a second press within three seconds is needed */
function press(ctx: RenderCtx, it: Item, act: ModeId | 'disarm') {
  if (needCode(ctx, it, act === 'disarm')) return ctx.al.open(it, act);
  const k = `${it.key}:al:${act}`;
  if (ctx.al.armed(k)) { ctx.al.arm(null); ctx.al.send(it, act); } else ctx.al.arm(k);
}
export const count = (it: Item, c = 'alc') => { const tm = timing(it); return tm ? html`<span class=${c}>${tm.text}</span>` : nothing; };
export const bar = (it: Item) => {
  const p = phase(it), tm = timing(it);
  if (p !== 'arming' && p !== 'pending') return nothing;
  return html`<div class="alp ${tm ? '' : 'ind'}"><i style=${styleMap(tm ? { transform: `scaleX(${(tm.left / tm.total).toFixed(3)})` } : {})}></i></div>`;
};

function disarmBtn(ctx: RenderCtx, it: Item, cls: string) {
  const on = ctx.al.armed(`${it.key}:al:disarm`), p = phase(it);
  const hot = p === 'pending' || p === 'triggered';
  return html`<button class="ald ${cls} ${hot ? 'hot' : ''} ${on ? 'ask' : ''}" @pointerdown=${stop} @click=${(e: Event) => { stop(e); press(ctx, it, 'disarm'); }}>${modeIcon(ctx, it, 'disarm')}<span>${on ? ctx.t('al_again') : label(ctx, it)}</span></button>`;
}
/** tiles: every mode with its icon and name, or one wide disarm button. Both are equally tall, so the tile never jumps */
export function alarmBar(ctx: RenderCtx, it: Item) {
  if (phase(it) !== 'off') return html`<div class="albar">${bar(it)}${disarmBtn(ctx, it, 'wide')}</div>`;
  const ms = modesFor(ctx, it);
  if (!ms.length) return nothing;
  return html`<div class="albar"><div class="alm n${ms.length}" style="--n:${ms.length}">${ms.map((m) => {
    const on = ctx.al.armed(`${it.key}:al:${m.id}`);
    return html`<button class=${on ? 'ask' : ''} title="${ctx.t('al_arm')} ${modeName(ctx, it, m.id)}" aria-label="${ctx.t('al_arm')} ${modeName(ctx, it, m.id)}" @pointerdown=${stop} @click=${(e: Event) => { stop(e); press(ctx, it, m.id); }}>${modeIcon(ctx, it, m.id)}<span>${on ? ctx.t('al_again') : modeName(ctx, it, m.id)}</span></button>`;
  })}</div></div>`;
}
/** list rows: one button. Arm opens the panel with the modes */
export function alarmRow(ctx: RenderCtx, it: Item) {
  if (phase(it) !== 'off') return html`${count(it)}${disarmBtn(ctx, it, 'inl')}`;
  if (!modesFor(ctx, it).length) return nothing;
  return html`<button class="ald inl" @pointerdown=${stop} @click=${(e: Event) => { stop(e); ctx.al.open(it, 'pick'); }}>${AI.shield}<span>${ctx.t('al_arm')}</span></button>`;
}

/* ---------------- the panel: modes, then the code ---------------- */
export function alarmPanel(ctx: RenderCtx, it: Item) {
  const v = ctx.al.view(it);
  if (!v) return nothing;
  const t = ctx.t, p = phase(it);
  const act = v.act === 'pick' ? null : v.act;
  const num = it.so?.attributes.code_format === 'number';
  const verb = act === 'disarm' ? label(ctx, it) : t('al_arm');
  const title = !act ? it.name : act === 'disarm' ? (p === 'arming' ? t('al_cancel_t') : t('al_disarm_t')) : `${t('al_arm')} · ${modeName(ctx, it, act)}`;
  const tm = timing(it);
  const choose = (a: ModeId | 'disarm') => (needCode(ctx, it, a === 'disarm') ? ctx.al.open(it, a) : ctx.al.send(it, a));
  const go = () => { if (v.code && !v.busy) ctx.al.send(it, act!, v.code); };
  return html`<div class="alpanel ph-${p}" popover="auto" tabindex="-1" data-ak=${it.key} role="dialog" aria-label=${title} style=${styleMap({ '--ec': p === 'off' ? 'var(--cc-acc)' : it.color })} @pointerdown=${stop} @click=${stop}
    @toggle=${(e: ToggleEvent) => { if (e.newState === 'closed') ctx.al.close(it); }}
    @keydown=${(e: KeyboardEvent) => { if (!act) return; if (e.key === 'Enter') { e.preventDefault(); go(); } else if (num && /^\d$/.test(e.key)) ctx.al.key(it, e.key); else if (num && e.key === 'Backspace') ctx.al.key(it, '<'); }}>
    <div class="alg" aria-hidden="true"></div>
    <div class="alh"><span class="ali">${act && act !== 'disarm' ? modeIcon(ctx, it, act) : p === 'off' ? AI.shield : AI.shieldOk}</span>
      <div><b>${title}</b><small>${act ? it.name : alarmSub(ctx, it)}</small></div>
      ${tm ? html`<span class="alc">${tm.text}</span>` : nothing}
      <button class="gx" title=${t('close')} aria-label=${t('close')} @click=${() => ctx.al.close(it)}>${I.x}</button></div>
    ${bar(it)}
    ${!act
      ? p === 'off'
        ? html`<div class="all">${modesFor(ctx, it).map((m) => html`<button @click=${() => choose(m.id)}>${modeIcon(ctx, it, m.id)}<span>${modeName(ctx, it, m.id)}</span>${I.chev}</button>`)}</div>`
        : html`<button class="algo" @click=${() => choose('disarm')}>${modeIcon(ctx, it, 'disarm')}<span>${label(ctx, it)}</span></button>`
      : html`<div class="aldots ${v.err ? 'bad' : ''}" aria-live="polite">${num
          ? v.err && !v.code ? html`<em>${t(v.err)}</em>` : v.code ? Array.from(v.code, () => html`<i></i>`) : html`<em>${t('al_enter')}</em>`
          : html`<input type="password" autocomplete="one-time-code" .value=${v.code} placeholder=${v.err ? t(v.err) : t('al_enter')} @input=${(e: Event) => ctx.al.text(it, (e.target as HTMLInputElement).value)} />`}</div>
        ${num ? html`<div class="alk">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'].map((k) => (k === '' ? html`<span></span>` : html`<button class=${k === '<' ? 'fn' : ''} ?disabled=${v.busy || (k === '<' && !v.code)} title=${k === '<' ? t('al_del') : nothing} aria-label=${k === '<' ? t('al_del') : k} @click=${() => ctx.al.key(it, k)}>${k === '<' ? AI.del : k}</button>`))}</div>` : nothing}
        <button class="algo ${v.busy ? 'busy' : ''}" ?disabled=${!v.code || v.busy} @click=${go}>${act === 'disarm' ? I.unlock : AI.shieldOk}<span>${v.busy ? t('al_sending') : verb}</span></button>`}
  </div>`;
}
