/* Filter engine: fields and operators live in registries, and the editor is built from them.
   Semantics follow v1: OR between rules, AND between the conditions in a rule. */
import type { ColorRule, Condition, FilterConfig, HassEntity, HomeAssistant, Rule } from '../types';

export interface Ctx { id: string; so: HassEntity; hass: HomeAssistant }

const wildCache = new Map<string, RegExp>();
export const wildRe = (pat: string) => {
  let r = wildCache.get(pat);
  if (!r) {
    r = new RegExp('^' + pat.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', 'i');
    wildCache.set(pat, r);
  }
  return r;
};
export const hasWild = (t: string) => t.includes('*');

export const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined || typeof v === 'boolean') return null;
  if (typeof v === 'string' && v.trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const eqVal = (a: unknown, exp: string) => {
  if (exp.includes('*')) return wildRe(exp).test(String(a));
  const na = toNum(a);
  const ne = toNum(exp);
  if (na !== null && ne !== null) return na === ne;
  return String(a).toLowerCase() === exp.toLowerCase();
};
export const splitList = (t: string) => t.split(',').map((x) => x.trim()).filter(Boolean);
const lower = (v: unknown) => String(v).toLowerCase();
const numCmp = (fn: (x: number, n: number) => boolean) => (vals: unknown[], exp: string) => {
  const n = toNum(exp);
  return n !== null && vals.some((a) => { const x = toNum(a); return x !== null && fn(x, n); });
};

export interface Operator { id: string; numeric?: boolean; test: (vals: unknown[], exp: string) => boolean }
export const OPERATORS: Operator[] = [
  { id: 'is', test: (v, e) => v.some((a) => eqVal(a, e)) },
  { id: 'is_not', test: (v, e) => !v.some((a) => eqVal(a, e)) },
  { id: 'in', test: (v, e) => splitList(e).some((x) => v.some((a) => eqVal(a, x))) },
  { id: 'not_in', test: (v, e) => !splitList(e).some((x) => v.some((a) => eqVal(a, x))) },
  { id: 'contains', test: (v, e) => v.some((a) => lower(a).includes(lower(e))) },
  { id: 'not_contains', test: (v, e) => !v.some((a) => lower(a).includes(lower(e))) },
  { id: 'starts_with', test: (v, e) => v.some((a) => lower(a).startsWith(lower(e))) },
  { id: 'lt', numeric: true, test: numCmp((x, n) => x < n) },
  { id: 'gt', numeric: true, test: numCmp((x, n) => x > n) },
  { id: 'lte', numeric: true, test: numCmp((x, n) => x <= n) },
  { id: 'gte', numeric: true, test: numCmp((x, n) => x >= n) },
];
export const OPERATOR_BY_ID: Record<string, Operator> = Object.fromEntries(OPERATORS.map((o) => [o.id, o]));

const flat = (v: unknown): unknown[] =>
  v === undefined || v === null ? [] : Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? JSON.stringify(x) : x)) : typeof v === 'object' ? [JSON.stringify(v)] : [v];

export const entReg = (hass: HomeAssistant, id: string) => hass.entities?.[id] ?? null;
export const devReg = (hass: HomeAssistant, id: string) => {
  const e = entReg(hass, id);
  return e?.device_id && hass.devices ? hass.devices[e.device_id] ?? null : null;
};
export const areaIdOf = (hass: HomeAssistant, id: string): string | null => entReg(hass, id)?.area_id || devReg(hass, id)?.area_id || null;
export const areaName = (hass: HomeAssistant, id: string) => {
  const a = areaIdOf(hass, id);
  return a ? hass.areas?.[a]?.name ?? a : undefined;
};

export interface Field { id: string; numeric?: boolean; get: (c: Ctx, cond: Condition) => unknown[] }
export const FIELDS: Field[] = [
  { id: 'domain', get: (c) => [c.id.split('.')[0]] },
  { id: 'entity_id', get: (c) => [c.id] },
  { id: 'name', get: (c) => [c.so.attributes.friendly_name || c.id] },
  { id: 'state', numeric: true, get: (c) => [c.so.state] },
  { id: 'attribute', numeric: true, get: (c, cond) => (cond.attribute ? flat(c.so.attributes[cond.attribute]) : []) },
  { id: 'device_class', get: (c) => flat(c.so.attributes.device_class) },
  {
    id: 'area',
    get: (c) => { const a = areaIdOf(c.hass, c.id); return a ? [a, c.hass.areas?.[a]?.name].filter(Boolean) : []; },
  },
  {
    id: 'floor',
    get: (c) => {
      const a = areaIdOf(c.hass, c.id);
      const f = a ? c.hass.areas?.[a]?.floor_id : null;
      return f ? [f, c.hass.floors?.[f]?.name].filter(Boolean) : [];
    },
  },
  {
    id: 'label',
    get: (c) => (entReg(c.hass, c.id)?.labels ?? []).flatMap((l) => [l, c.hass.labels?.[l]?.name].filter(Boolean)),
  },
  {
    id: 'device',
    get: (c) => { const d = devReg(c.hass, c.id); return d ? [d.id, d.name_by_user, d.name].filter(Boolean) : []; },
  },
];
export const FIELD_BY_ID: Record<string, Field> = Object.fromEntries(FIELDS.map((f) => [f.id, f]));

const condTargets = (c: Condition) => (typeof c.entity === 'string' && c.entity.trim() ? splitList(c.entity) : []);

const resolveMemo = new WeakMap<object, Map<string, string[]>>();
export function resolveTarget(t: string, hass: HomeAssistant): string[] {
  const st = hass?.states;
  if (!st) return [];
  if (!hasWild(t)) return st[t] ? [t] : [];
  let m = resolveMemo.get(st);
  if (!m) { m = new Map(); resolveMemo.set(st, m); }
  let r = m.get(t);
  if (!r) { const re = wildRe(t); r = Object.keys(st).filter((id) => re.test(id)); m.set(t, r); }
  return r;
}

/* ---- How long a condition has held ("for") ----
   Like Home Assistant's own "for": the time counts from when the entity last changed (last_changed), or for an
   attribute from when anything on the entity last changed (last_updated). Both are reset by a restart of Home
   Assistant, the same as in its automations. While the card is open it remembers when a condition became true,
   so "under 20 % for 10 min" keeps counting while the value moves from 19 to 18. Before that the timestamp is used,
   which can only make the time later, never too early. */
const UNIT: Record<string, number> = { s: 1, sek: 1, sec: 1, sekund: 1, sekunder: 1, second: 1, seconds: 1, m: 60, min: 60, minut: 60, minutter: 60, minute: 60, minutes: 60, mins: 60,
  t: 3600, h: 3600, time: 3600, timer: 3600, hour: 3600, hours: 3600, d: 86400, dag: 86400, dage: 86400, døgn: 86400, day: 86400, days: 86400 };
/** Duration in ms, or null when it can't be read. 0 or less counts as no duration. */
export function parseFor(v: unknown): number | null {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v * 1000 : null;
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    const ks = ['days', 'hours', 'minutes', 'seconds', 'milliseconds'];
    if (!Object.keys(o).length || Object.keys(o).some((k) => !ks.includes(k))) return null;
    let ms = 0;
    for (const [k, f] of [['days', 864e5], ['hours', 36e5], ['minutes', 6e4], ['seconds', 1e3], ['milliseconds', 1]] as [string, number][]) {
      if (o[k] === undefined) continue;
      const n = Number(o[k]);
      if (!Number.isFinite(n) || n < 0) return null;
      ms += n * f;
    }
    return ms > 0 ? ms : null;
  }
  const t = String(v).trim().toLowerCase().replace(',', '.');
  // h:mm or h:mm:ss, as in Home Assistant
  let m = t.match(/^(\d+):([0-5]?\d)(?::([0-5]?\d(?:\.\d+)?))?$/);
  if (m) { const ms = (+m[1] * 3600 + +m[2] * 60 + (m[3] ? +m[3] : 0)) * 1000; return ms > 0 ? ms : null; }
  if (/^\d+(\.\d+)?$/.test(t)) { const n = +t; return n > 0 ? n * 1000 : null; }
  // "10 min", "1t 30m", "1 time og 30 minutter", "2h", "45s"
  const re = /(\d+(?:\.\d+)?)\s*([a-zæøå]+)\.?/g;
  let ms = 0, used = '';
  while ((m = re.exec(t))) { const u = UNIT[m[2]]; if (!u) return null; ms += +m[1] * u * 1000; used += m[0]; }
  if (!used || t.replace(re, '').replace(/\b(og|and)\b/g, '').replace(/[\s,]/g, '') !== '') return null;
  return ms > 0 ? ms : null;
}

/** "00:10:00" as Home Assistant writes it */
export const formatFor = (ms: number) => {
  const s = Math.round(ms / 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
};

export const clock = { now: () => Date.now() };
let wakeAt = Infinity;
/** The earliest moment a "for" condition that waits right now becomes true. Reading it resets it. */
export const takeWake = () => { const w = wakeAt; wakeAt = Infinity; return w; };
const held = new WeakMap<Condition, Map<string, number>>();
const since = (cond: Condition, so: HassEntity) => {
  const t = Date.parse((cond.field === 'attribute' ? so.last_updated : so.last_changed) || so.last_updated || '');
  return Number.isFinite(t) ? t : clock.now();
};
/** true when the condition already matches this entity: has it matched for long enough? */
function heldFor(cond: Condition, dur: number, id: string, so: HassEntity, now: boolean) {
  let m = held.get(cond);
  if (!m) { m = new Map(); held.set(cond, m); }
  if (!now) { m.delete(id); return false; }
  const start = Math.min(m.get(id) ?? Infinity, since(cond, so));
  m.set(id, start);
  const due = start + dur;
  if (clock.now() >= due) return true;
  if (due < wakeAt) wakeAt = due;
  return false;
}

export const condComplete = (c?: Condition) =>
  !!(c && FIELD_BY_ID[c.field] && OPERATOR_BY_ID[c.operator] && c.value !== undefined && c.value !== null && String(c.value).trim() !== '' && (c.for === undefined || c.for === null || c.for === '' || parseFor(c.for) !== null));

export function condMatches(cond: Condition, ctx: Ctx): boolean {
  const f = FIELD_BY_ID[cond.field];
  const o = OPERATOR_BY_ID[cond.operator];
  const exp = cond.value === undefined || cond.value === null ? '' : String(cond.value).trim();
  if (!f || !o || exp === '') return false;
  const tg = condTargets(cond);
  const dur = parseFor(cond.for);
  const test = (c: Ctx) => { const r = o.test(f.get(c, cond), exp); return dur ? heldFor(cond, dur, c.id, c.so, r) : r; };
  // an entity that is gone (renamed or removed) matches nothing, instead of breaking the card
  if (!tg.length) return !!ctx.so && test(ctx);
  const ids = [...new Set(tg.flatMap((t) => resolveTarget(t, ctx.hass)))];
  const hit = (id: string) => !!ctx.hass.states[id] && test({ id, so: ctx.hass.states[id], hass: ctx.hass });
  const mode = cond.match === 'all' || cond.match === 'none' ? cond.match : 'any';
  if (mode === 'none') return !ids.some(hit);
  if (!ids.length) return false;
  return mode === 'all' ? ids.every(hit) : ids.some(hit);
}

export function cleanRules(list?: Rule[]): Condition[][] {
  if (!Array.isArray(list)) return [];
  return list
    .map((r) => (r && Array.isArray(r.conditions) ? r.conditions.filter(condComplete) : []))
    .filter((c) => c.length);
}

export const ruleRefs = (list: Rule[] | ColorRule[] | undefined, into = new Set<string>()) => {
  if (Array.isArray(list)) for (const r of list) for (const c of r?.conditions ?? []) for (const t of condTargets(c)) into.add(t);
  return into;
};

/** Keeps track of which entities match, and only re-tests the ones whose state object changed. */
export function createFilterEngine(filter?: FilterConfig) {
  const inc = cleanRules(filter?.include);
  if (!inc.length) return null;
  const exc = cleanRules(filter?.exclude);
  const refT = [...ruleRefs(filter?.include, ruleRefs(filter?.exclude))];
  const hit = (conds: Condition[], ctx: Ctx) => conds.every((c) => condMatches(c, ctx));
  const cache = new Map<string, { so: HassEntity; m: boolean; due: number }>();
  let due = Infinity;
  let regs: unknown[] | null = null;
  let refKey = '';
  let matched: string[] = [];
  return {
    update(hass: HomeAssistant): string[] {
      const r = [hass.entities, hass.devices, hass.areas, hass.floors, hass.labels];
      const rs = refT.flatMap((t) => resolveTarget(t, hass)).map((id) => hass.states[id]);
      const rk = rs.map((s) => s?.last_updated ?? '').join('|');
      let dirty = false;
      if (!regs || r.some((x, i) => x !== regs![i]) || rk !== refKey) { cache.clear(); regs = r; refKey = rk; dirty = true; }
      const now = clock.now();
      const outer = takeWake();
      due = Infinity;
      for (const id in hass.states) {
        const so = hass.states[id];
        const c = cache.get(id);
        if (c && c.so === so && now < c.due) { if (c.due < due) due = c.due; continue; }
        const ctx = { id, so, hass };
        const m = inc.some((x) => hit(x, ctx)) && !exc.some((x) => hit(x, ctx));
        const d = takeWake();
        if (d < due) due = d;
        if (m || c?.m) dirty = true;
        cache.set(id, { so, m, due: d });
      }
      wakeAt = Math.min(outer > now ? outer : Infinity, due);
      for (const [id, c] of cache) if (!(id in hass.states)) { if (c.m) dirty = true; cache.delete(id); }
      if (dirty) { matched = []; for (const [id, c] of cache) if (c.m) matched.push(id); }
      return matched;
    },
  };
}

export function createRequire(list?: Rule[]) {
  const rules = cleanRules(list);
  if (!rules.length) return null;
  return (ctx: Ctx) => rules.some((conds) => conds.every((c) => condMatches(c, ctx)));
}

const asked = new WeakMap<Rule[], ReturnType<typeof createRequire>>();
/** "show only if": is it met for this entity? A condition without an entity of its own is about this one. No rules, or none that is finished: yes */
export function met(rules: Rule[] | undefined, id: string, so: HassEntity | undefined, hass: HomeAssistant): boolean {
  if (!Array.isArray(rules) || !rules.length) return true;
  if (!asked.has(rules)) asked.set(rules, createRequire(rules));
  const req = asked.get(rules);
  return !req || (!!so && req({ id, so, hass }));
}

export function createColorRules(list?: ColorRule[]) {
  if (!Array.isArray(list) || !list.length) return null;
  const rules = list.filter((r) => r && (r.color || r.animation) && Array.isArray(r.conditions) && r.conditions.length && r.conditions.every(condComplete));
  if (!rules.length) return null;
  return (ctx: Ctx) => rules.find((r) => r.conditions.every((c) => condMatches(c, ctx))) ?? null;
}
