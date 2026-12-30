/* Types that need more than a slider: a thermostat with two targets, timers, humidifiers, updates, and dates and times.
   Every piece has a name of its own (climate_target, timer_buttons ...), so order, look, colour and who sees it work as for the rest. */
import { html, nothing, svg, type TemplateResult } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { HassEntity, Item } from '../types';
import { fmtDay, fmtTime, partsOf, type DateParts } from '../engine/dates';
import { btn, chipCls, face, gated, hasCtl, no, ordSt, slider, want, type RenderCtx } from './item';
import { I } from './icons';
import { draft, later } from './pending';

const s = (b: unknown) => svg`<svg class="ci" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
export const MI = {
  snow: s(svg`<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>`),
  drop: s(svg`<path d="M12 3.500s6 6.700 6 11a6 6 0 0 1-12 0c0-4.300 6-11 6-11z"/>`),
  clock: s(svg`<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>`),
  day: s(svg`<rect x="4" y="5.500" width="16" height="14.500" rx="2.500"/><path d="M4 10.500h16M8.500 3.500v4M15.500 3.500v4"/>`),
  down: s(svg`<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>`),
  skip: s(svg`<path d="M5 6l7 6-7 6zM13 6l7 6-7 6z"/>`),
  undo: s(svg`<path d="M9 7L4.500 11.500 9 16M5 11.500h9a5 5 0 0 1 0 10h-2"/>`),
};
const stop = (e: Event) => e.stopPropagation();
const attrs = (it: Item) => it.so?.attributes ?? {};
const has = (v: unknown) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));

/* ---------------- a thermostat with a heating and a cooling target ---------------- */

interface Pair { low: number; high: number }
/** Home Assistant shows the single target when there is one, and the two only without it */
export const isRange = (so?: HassEntity) => { const a = so?.attributes ?? {}; return so?.entity_id.startsWith('climate.') === true && !has(a.temperature) && has(a.target_temp_low) && has(a.target_temp_high); };
const side = new Map<string, 'low' | 'high'>();
const samePair = (a: Pair, b: Pair) => a.low === b.low && a.high === b.high;
const pairOf = (it: Item): Pair => draft(`${it.key}:rng`, { low: Number(attrs(it).target_temp_low), high: Number(attrs(it).target_temp_high) }, samePair);
const deg = (ctx: RenderCtx, n: number) => `${n.toLocaleString(ctx.lang, { maximumFractionDigits: 1 })}°`;
export function limits(ctx: RenderCtx, it: Item) {
  const a = attrs(it);
  const f = /F/.test(String((ctx.hass as any).config?.unit_system?.temperature ?? ''));
  return { min: Number(a.min_temp ?? (f ? 45 : 7)), max: Number(a.max_temp ?? (f ? 95 : 35)), step: Number(a.target_temp_step) || (f ? 1 : 0.5) };
}
/** one target is moved. It pushes the other along, never past it: Home Assistant refuses a heating target above the cooling one */
function setSide(ctx: RenderCtx, it: Item, w: 'low' | 'high', to: number) {
  const { min, max, step } = limits(ctx, it);
  const v = Math.min(max, Math.max(min, Number((Math.round(to / step) * step).toFixed(2))));
  const p = pairOf(it);
  const n = w === 'low' ? { low: v, high: Math.max(v, p.high) } : { low: Math.min(v, p.low), high: v };
  side.set(it.key, w);
  later(ctx, `${it.key}:rng`, n, (x) => ctx.call('climate', 'set_temperature', { entity_id: it.id, target_temp_low: x.low, target_temp_high: x.high }));
}
const chosen = (it: Item) => side.get(it.key) ?? (attrs(it).hvac_action === 'cooling' ? 'high' : 'low');

/** − [heat 20° | cool 24°] +. A tap on one of the two chooses which one − and + move */
export function rangeStepper(ctx: RenderCtx, it: Item) {
  const p = pairOf(it), on = chosen(it), { step } = limits(ctx, it);
  const one = (w: 'low' | 'high', ic: TemplateResult, label: string) => html`<button class="rg ${w} ${on === w ? 'on' : ''}" aria-pressed=${on === w ? 'true' : 'false'} title=${label} aria-label="${label} ${deg(ctx, p[w])}" @click=${(e: Event) => { stop(e); side.set(it.key, w); keep(ctx); ctx.refresh(); }}>${ic}<span>${deg(ctx, p[w])}</span></button>`;
  return html`<div class="ctl inl stepper rng s-${on}" data-k="climate_target" style=${ordSt(ctx, it, 'climate_target')}>
    ${btn(I.minus, ctx.t(on === 'low' ? 'heat_lower' : 'cool_lower'), () => { keep(ctx); setSide(ctx, it, on, p[on] - step); })}
    <span class="rgs">${one('low', I.flame, ctx.t('heat_to'))}${one('high', MI.snow, ctx.t('cool_to'))}</span>
    ${btn(I.plus, ctx.t(on === 'low' ? 'heat_raise' : 'cool_raise'), () => { keep(ctx); setSide(ctx, it, on, p[on] + step); }, 'acc')}
  </div>`;
}
/** an open overlay closes by itself when nobody touches it, so a touch inside it starts the wait again */
let openKey: string | null = null;
const keep = (ctx: RenderCtx) => { if (openKey && ctx.ctlOpen(openKey)) ctx.setCtl(openKey); };

export const rangeText = (ctx: RenderCtx, it: Item) => { const p = pairOf(it); return `${deg(ctx, p.low)} – ${deg(ctx, p.high)}`; };

/* ---------------- timer ---------------- */

const secs = (v: unknown) => { const m = /^(?:(\d+) days?, )?(\d+):(\d+):(\d+)/.exec(String(v ?? '')); return m ? Number(m[1] ?? 0) * 86400 + Number(m[2]) * 3600 + Number(m[3]) * 60 + Number(m[4]) : 0; };
const hms = (n: number) => `${Math.floor(n / 3600)}:${String(Math.floor((n % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
export const clock = (n: number) => (n >= 3600 ? hms(n) : `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`);
const running = (it: Item) => it.so?.state === 'active';
export const timerLeft = (so?: HassEntity) => {
  const a = so?.attributes ?? {};
  if (so?.state === 'active') return Math.max(0, Math.ceil((Date.parse(a.finishes_at) - Date.now()) / 1000)) || 0;
  return so?.state === 'paused' ? secs(a.remaining) : secs(a.duration);
};
/** the item as it is this second: the time left as its value, and what the timer is doing on the line */
export function liveTimer(ctx: RenderCtx, it: Item): Item {
  if (it.unavailable) return it;
  const a = attrs(it), left = timerLeft(it.so), idle = it.so?.state === 'idle';
  const ago = Date.now() - Date.parse(it.so?.last_changed ?? '');
  const end = (d: string | number | undefined) => fmtTime(ctx.hass, new Date(d ?? 0), ctx.lang);
  const sub = running(it) ? `${ctx.t('tm_ends')} ${end(a.finishes_at)}` : !idle ? ctx.t('tm_paused')
    : a.last_transition === 'finished' && ago < 43200000 ? `${ctx.t('tm_done')} ${end(it.so?.last_changed)}` : ctx.t('tm_ready');
  return { ...it, value: left ? clock(left) : ctx.t('tm_none'), sub: it.subCustom ? it.sub : sub };
}
export function timerBar(it: Item) {
  if (it.unavailable || it.so?.state === 'idle' || !it.so) return nothing;
  const left = timerLeft(it.so), total = Math.max(left, secs(it.so.attributes.duration)) || 1;
  return html`<div class="alp tmp ${running(it) ? '' : 'pz'}"><i style=${styleMap({ transform: `scaleX(${(left / total).toFixed(4)})` })}></i></div>`;
}
/** the times to choose between: the timer's own and some common ones */
export function timerTimes(ctx: RenderCtx, it: Item): [string, string][] {
  const own = secs(attrs(it).duration);
  const l = [...new Set([own, 60, 300, 600, 900, 1800, 3600])].filter(Boolean).sort((a, b) => a - b);
  return l.map((n) => [hms(n), n % 60 ? clock(n) : n % 3600 ? `${n >= 3600 ? `${Math.floor(n / 3600)} ${ctx.t('tm_h')} ` : ''}${Math.floor((n % 3600) / 60)} min` : `${n / 3600} ${ctx.t('tm_h')}`]);
}
export const timerEmpty = (so?: HassEntity) => so?.state === 'idle' && !secs(so.attributes.duration);

export function timerButtons(ctx: RenderCtx, it: Item, choose: () => void, compact = false) {
  if (!hasCtl(ctx, it, 'timer_buttons') || !want('timer_buttons')) return nothing;
  const on = running(it), idle = it.so?.state === 'idle';
  const c = (svc: string, d: object = {}) => ctx.call('timer', svc, { entity_id: it.id, ...d });
  const b = html`<div class="mini">
    ${no(it, 'timer_play') ? nothing : on ? btn(I.pause, ctx.t('pause'), () => c('pause')) : btn(I.play, ctx.t(idle ? 'start' : 'tm_resume'), () => (timerEmpty(it.so) ? choose() : c('start')))}
    ${idle || no(it, 'timer_stop') ? nothing : btn(I.stop, ctx.t('tm_stop'), () => c('cancel'))}
    ${on && !compact && !no(it, 'timer_add') ? btn(html`<span>+1 min</span>`, ctx.t('tm_add'), () => c('change', { duration: '00:01:00' }), 'tx') : nothing}
  </div>`;
  return compact ? b : html`<div class="ctl inl btns" data-k="timer_buttons" style=${ordSt(ctx, it, 'timer_buttons')}>${b}</div>`;
}

/* ---------------- humidifier and dehumidifier ---------------- */

export function humidControls(ctx: RenderCtx, it: Item) {
  const a = attrs(it);
  if (!has(a.humidity) || !hasCtl(ctx, it, 'humidity_target')) return nothing;
  const min = Number(a.min_humidity ?? 0), max = Number(a.max_humidity ?? 100), step = Number(a.target_humidity_step) || 1;
  if (!(max > min)) return nothing;
  const key = `${it.key}:hum`, cur = Number(a.humidity);
  const to = (f: number) => Math.min(max, Math.round((min + f * (max - min)) / step) * step);
  const f = Math.max(0, Math.min(1, (cur - min) / (max - min))), d = ctx.dragValue(key);
  return gated(ctx, it, [{ id: 'hum', icon: MI.drop, label: ctx.t('target'), value: `${Math.round(d === undefined ? cur : to(d))} %`, body: () => slider(ctx, key, f, '', (v) => ctx.call('humidifier', 'set_humidity', { entity_id: it.id, humidity: Math.round(to(v)) }), ctx.t('target'), { span: { min, max, step } }) }]);
}

/* ---------------- updates ---------------- */

const noBackup = new Set<string>();
const armed = new Map<string, number>();
const started = new Map<string, number>();
/** only an administrator can install or skip, so nobody else gets the buttons */
const admin = (ctx: RenderCtx) => (ctx.hass as any).user?.is_admin !== false;
const feat = (it: Item) => Number(attrs(it).supported_features ?? 0);
export const busy = (it: Item) => !!attrs(it).in_progress || (it.so?.state === 'on' && Date.now() - (started.get(it.key) ?? 0) < 8000);
const perc = (it: Item): number | null => { const a = attrs(it); return has(a.update_percentage) ? Number(a.update_percentage) : typeof a.in_progress === 'number' ? a.in_progress : null; };
export function liveUpdate(ctx: RenderCtx, it: Item): Item {
  if (it.unavailable || !busy(it)) return it;
  const p = perc(it);
  return { ...it, value: `${ctx.t('up_busy')}${p !== null ? ` ${Math.round(p)} %` : ''}`, active: true };
}
export function updateBar(it: Item) {
  if (it.unavailable || !busy(it)) return nothing;
  const p = perc(it);
  return html`<div class="alp tmp ${p === null ? 'ind' : ''}"><i style=${styleMap(p === null ? {} : { transform: `scaleX(${(p / 100).toFixed(3)})` })}></i></div>`;
}
function piece(ctx: RenderCtx, it: Item, k: string, icon: unknown, text: string, press: () => void, cls = '', pressed?: boolean) {
  if (!want(k)) return nothing;
  return html`<button class="gc ${cls} ${chipCls(ctx, it, k)}" data-k=${k} style=${ordSt(ctx, it, k)} title=${text} aria-label=${text} aria-pressed=${pressed === undefined ? nothing : pressed ? 'true' : 'false'} @pointerdown=${stop} @click=${(e: Event) => { stop(e); press(); }}>${face(ctx, it, k, icon, text)}</button>`;
}
export function updateControls(ctx: RenderCtx, it: Item, compact = false) {
  const a = attrs(it), f = feat(it), t = ctx.t;
  if (!admin(ctx) || busy(it)) return nothing;
  const skipped = it.so?.state === 'off' && !!a.skipped_version && a.skipped_version === a.latest_version;
  if (it.so?.state !== 'on' && !skipped) return nothing;
  const bk = !!(f & 8) && !noBackup.has(it.key);
  const go = () => {
    if ((armed.get(it.key) ?? 0) > Date.now()) { armed.delete(it.key); started.set(it.key, Date.now()); ctx.call('update', 'install', { entity_id: it.id, ...(f & 8 ? { backup: bk } : {}) }); window.setTimeout(ctx.refresh, 8100); ctx.refresh(); return; }
    armed.set(it.key, Date.now() + 3000);
    ctx.refresh();
    window.setTimeout(ctx.refresh, 3050);
  };
  const ask = (armed.get(it.key) ?? 0) > Date.now();
  const ins = f & 1 && !skipped && hasCtl(ctx, it, 'update_install') ? piece(ctx, it, 'update_install', ask ? nothing : MI.down, t('up_install'), go, `ins ${ask ? 'ask' : ''}`) : nothing;
  // the question stands on the button whatever its own name is
  const main = ask && ins !== nothing && want('update_install') ? html`<button class="gc ins ask" data-k="update_install" title=${t('up_install')} data-ask style=${ordSt(ctx, it, 'update_install')} @pointerdown=${stop} @click=${(e: Event) => { stop(e); go(); }}><span>${t('al_again')}</span></button>` : ins;
  if (compact) return main === nothing ? nothing : main;
  const back = f & 1 && f & 8 && !skipped && hasCtl(ctx, it, 'update_backup') ? piece(ctx, it, 'update_backup', bk ? I.check : I.plus, t('up_backup'), () => { if (bk) noBackup.add(it.key); else noBackup.delete(it.key); ctx.refresh(); }, bk ? 'sel' : '', bk) : nothing;
  const skip = !a.auto_update && hasCtl(ctx, it, 'update_skip') ? piece(ctx, it, 'update_skip', skipped ? MI.undo : MI.skip, t(skipped ? 'up_unskip' : 'up_skip'), () => ctx.call('update', skipped ? 'clear_skipped' : 'skip', { entity_id: it.id })) : nothing;
  return main === nothing && back === nothing && skip === nothing ? nothing : html`<div class="ctl gate"><div class="chips">${main}${back}${skip}</div></div>`;
}

/* ---------------- dates and times ---------------- */

const p2 = (n: number) => String(n).padStart(2, '0');
const dayStr = (p: DateParts) => `${p.y}-${p2(p.m)}-${p2(p.d)}`;
const timeStr = (p: DateParts) => `${p2(p.h)}:${p2(p.mi)}`;
export function dateControls(ctx: RenderCtx, it: Item, rowMode = false) {
  const real = partsOf(ctx.hass, it.so);
  if (!real) return nothing;
  const key = `${it.key}:dt`;
  const eq = (a: DateParts, b: DateParts) => a.set === b.set && (!a.date || dayStr(a) === dayStr(b)) && (!a.time || timeStr(a) === timeStr(b));
  const p = draft(key, real, eq);
  const send = (v: DateParts) => {
    const e = { entity_id: it.id }, d = dayStr(v), h = `${timeStr(v)}:00`;
    if (it.domain === 'input_datetime') ctx.call('input_datetime', 'set_datetime', { ...e, ...(v.date ? { date: d } : {}), ...(v.time ? { time: h } : {}) });
    else if (it.domain === 'date') ctx.call('date', 'set_value', { ...e, date: d });
    else if (it.domain === 'time') ctx.call('time', 'set_value', { ...e, time: h });
    else ctx.call('datetime', 'set_value', { ...e, datetime: v.iso(v) });
  };
  const put = (v: Partial<DateParts>, ms = 900) => { keep(ctx); later(ctx, key, { ...p, ...v, set: true }, send, ms); };
  const moveDay = (n: number) => { const d = new Date(Date.UTC(p.y, p.m - 1, p.d + n)); put({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }); };
  // five minutes at a time, onto whole fives, and round midnight without touching the date
  const moveTime = (n: number) => { const x = p.h * 60 + p.mi; const v = (((n > 0 ? Math.floor(x / 5) + 1 : Math.ceil(x / 5) - 1) * 5) + 1440) % 1440; put({ h: Math.floor(v / 60), mi: v % 60 }); };
  const field = (type: 'date' | 'time') => html`<div class="rstep"><div class="ctl inl stepper dst">${btn(I.minus, ctx.t(type === 'date' ? 'dt_day_b' : 'dt_min_b'), () => (type === 'date' ? moveDay(-1) : moveTime(-1)))}
    <input type=${type} aria-label=${ctx.t(type === 'date' ? 'c_date_day' : 'c_date_time')} .value=${p.set ? (type === 'date' ? dayStr(p) : timeStr(p)) : ''} @click=${stop} @pointerdown=${stop} @focus=${() => keep(ctx)}
      @keydown=${(e: KeyboardEvent) => { e.stopPropagation(); keep(ctx); if (e.key === 'Enter') ctx.setCtl(null); }}
      @input=${(e: Event) => { const v = (e.target as HTMLInputElement).value; const n = v.split(/[-:]/).map(Number); if (!v || (type === 'date' && n[0] < 1000)) { keep(ctx); return; } put(type === 'date' ? { y: n[0], m: n[1], d: n[2] } : { h: n[0], mi: n[1] }, 1200); }} />
    ${btn(I.plus, ctx.t(type === 'date' ? 'dt_day_f' : 'dt_min_f'), () => (type === 'date' ? moveDay(1) : moveTime(1)), 'acc')}</div></div>`;
  const chips = [
    ...(p.date && hasCtl(ctx, it, 'date_day') ? [{ id: 'day', icon: MI.day, label: ctx.t('c_date_day'), value: p.set ? fmtDay(p, ctx.lang, rowMode) : ctx.t('dt_day'), body: () => field('date') }] : []),
    ...(p.time && hasCtl(ctx, it, 'date_time') ? [{ id: 'tim', icon: MI.clock, label: ctx.t('c_date_time'), value: p.set ? fmtTime(ctx.hass, new Date(2000, 0, 1, p.h, p.mi), ctx.lang, true) : ctx.t('dt_time'), body: () => field('time') }] : []),
  ];
  if (!chips.length) return nothing;
  const open = chips.find((c) => ctx.ctlOpen(`${it.key}:${c.id}`));
  if (open) openKey = `${it.key}:${open.id}`;
  return gated(ctx, it, chips);
}
/** the two targets on a list row: hidden until the value is tapped, then over the row */
export function rangeRow(ctx: RenderCtx, it: Item) {
  const k = `${it.key}:tgt`;
  if (ctx.ctlOpen(k)) openKey = k;
  return gated(ctx, it, [{ id: 'tgt', icon: I.thermo, label: ctx.t('target'), value: rangeText(ctx, it), body: () => html`<div class="rstep">${rangeStepper(ctx, it)}</div>` }]);
}
