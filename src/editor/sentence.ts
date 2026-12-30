/* Rules written as sentences. This file only reads a condition and says how to show it: it never changes one.
   The editor changes a condition only in the piece someone edits, so a rule that is opened and closed again is
   saved exactly as it was, and a condition the sentences can't show (an unknown field or comparison, a value of an
   odd type, keys from somewhere else) is shown as plain text and kept as it is. */
import { labelsOf } from './labels';
import type { Condition, HomeAssistant } from '../types';
import { FIELD_BY_ID, OPERATOR_BY_ID, OPERATORS, splitList, resolveTarget, hasWild, condMatches, toNum, parseFor } from '../engine/filter';

/** the comparisons offered for a field: numbers only where the field can hold one */
export const opsFor = (field: string) => OPERATORS.filter((o) => !o.numeric || FIELD_BY_ID[field]?.numeric).map((o) => o.id);
export const isList = (op: string) => op === 'in' || op === 'not_in';
export const MATCH_IDS = ['any', 'all', 'none'] as const;

/** the value as text, whatever type it was written with in YAML */
export const rawValue = (c: Condition): string => {
  const v = c.value as unknown;
  if (v === undefined || v === null) return '';
  if (Array.isArray(v)) return v.join(', ');
  return String(v);
};
/** the values one by one: a list for "is one of", else the single value */
export const valueTokens = (c: Condition): string[] => (isList(c.operator) ? splitList(rawValue(c)) : rawValue(c).trim() ? [rawValue(c).trim()] : []);

/** the condition about another entity. ownId is the rules' own entity: a condition about it names none, so it keeps
    following the element. Choosing another ties the condition to that one, and choosing the own one again unties it */
export function aimAt(c: Condition, id: string, hass?: HomeAssistant, ownId?: string): Condition {
  const free = c.entity === undefined;
  if (ownId && (id.trim() === ownId || (free && !id.trim()))) {
    if (free) return c;
    const { entity: _e, match: _m, ...own } = c;
    return own;
  }
  // a rule that was just started asks a number how large it is
  const fresh = (free || (typeof c.entity === 'string' && !c.entity.trim())) && c.field === 'state' && c.operator === 'is' && !rawValue(c);
  return { ...c, entity: id, ...(fresh && toNum(hass?.states[id]?.state as any) !== null ? { operator: 'gt' } : {}) };
}

/** what is unusual about a condition, so the editor can show it as written instead of guessing */
export interface Odd { for?: boolean; field?: boolean; operator?: boolean; value?: boolean; match?: boolean; entity?: boolean; type?: boolean; extra?: string[] }
const KNOWN = new Set(['field', 'operator', 'value', 'attribute', 'entity', 'match', 'for']);
export function oddOf(c: Condition): Odd {
  const o: Odd = {};
  if (!FIELD_BY_ID[c.field]) o.field = true;
  if (!OPERATOR_BY_ID[c.operator]) o.operator = true;
  else if (FIELD_BY_ID[c.field] && !opsFor(c.field).includes(c.operator)) o.operator = true;
  if (!rawValue(c).trim()) o.value = true;
  const v = c.value as unknown;
  // a YAML list is fine for "is one of": the card reads it as the values one by one
  const listOk = Array.isArray(v) && isList(c.operator) && v.every((x) => typeof x === 'string' || typeof x === 'number');
  if (v !== undefined && v !== null && typeof v !== 'string' && typeof v !== 'number' && !listOk) o.type = true;
  if (c.match !== undefined && !(MATCH_IDS as readonly string[]).includes(c.match)) o.match = true;
  if (c.entity !== undefined && typeof c.entity !== 'string') o.entity = true;
  if (c.for !== undefined && c.for !== null && c.for !== '' && parseFor(c.for) === null) o.for = true;
  const extra = Object.keys(c).filter((k) => !KNOWN.has(k));
  if (extra.length) o.extra = extra;
  return o;
}
/** the card skips this condition (it has no field, comparison or value it knows) */
export const skipped = (c: Condition) => { const o = oddOf(c); return !!(o.field || (o.operator && !OPERATOR_BY_ID[c.operator]) || o.value || o.for); };

/** a duration in words: "10 min", "1 t 30 min", "1 døgn" */
export function forWords(ms: number, t: (k: string) => string) {
  let s = Math.round(ms / 1000);
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  const out: string[] = [];
  if (d) out.push(`${d} ${t(d === 1 ? 'du_d1' : 'du_d')}`);
  if (h) out.push(`${h} ${t('du_h')}`);
  if (m) out.push(`${m} ${t('du_m')}`);
  if (s) out.push(`${s} ${t('du_s')}`);
  return out.join(' ');
}
export const FOR_PRESETS = [60, 300, 600, 900, 1800, 3600, 7200, 21600, 43200, 86400].map((x) => x * 1000);

/** the other entities a condition looks at, and how many exist right now */
export const targetsOf = (c: Condition) => (typeof c.entity === 'string' ? splitList(c.entity) : []);
export const targetCount = (c: Condition, hass?: HomeAssistant) => (hass ? new Set(targetsOf(c).flatMap((t) => resolveTarget(t, hass))).size : 0);
export const isWild = (v: string) => hasWild(v);

/* ---- Home Assistant's own words for a value. Only for showing; the value itself is never changed ---- */

const fmt = (hass: HomeAssistant, so: any, v: string) => {
  // format a copy that has the value as its state, so only that value's word comes back
  try { return hass.formatEntityState ? hass.formatEntityState({ ...so, state: v }, v) || v : v; } catch { return v; }
};
/** a state word, in the language of an entity of the right kind: the condition's own entity, one of its targets,
    or any entity of the domain the rule names, or else any entity that has that state right now */
export function stateWord(hass: HomeAssistant | undefined, v: string, scope: { ids?: string[]; domain?: string; dc?: string }): string {
  if (!hass || !v || v.includes('*') || toNum(v) !== null) return v;
  // the states every entity can have, in Home Assistant's own words, also when nothing has that state right now
  if ((v === 'unavailable' || v === 'unknown') && !scope.ids?.length) { const w = loc(hass, `state.default.${v}`); if (w) return w; }
  const st = hass.states;
  const mine = (scope.ids ?? []).map((id) => st[id]).filter(Boolean);
  const strip = (so: any) => { const { device_class: _dc, ...attributes } = so.attributes ?? {}; return { ...so, attributes }; };
  // entities of different kinds (a pattern finding a door and a motion sensor) share the general word
  if (mine.length) return fmt(hass, new Set(mine.map((x) => x.attributes.device_class)).size > 1 ? strip(mine[0]) : mine[0], v);
  // no entity of its own: the word for the device class the rule names, else Home Assistant's general word
  // ("Til", not a door's "Åben" for every binary sensor)
  const all = Object.values(st);
  const inDom = (s: any) => !scope.domain || s.entity_id.startsWith(scope.domain + '.');
  let so: any = scope.dc ? all.find((s) => inDom(s) && s.attributes.device_class === scope.dc) : undefined;
  if (so) return fmt(hass, so, v);
  // a sensor's words belong to the one that says them, not to sensors as such
  so = !scope.domain || scope.domain === 'sensor' || scope.domain === 'select' ? all.find((s) => inDom(s) && (s.state === v || (Array.isArray(s.attributes.options) && s.attributes.options.includes(v)))) : undefined;
  so ??= scope.domain ? all.find(inDom) : undefined;
  return so ? fmt(hass, strip(so), v) : v;
}
/** where a condition's values belong: its own entity, the entities it looks at (a pattern counts by what it finds,
    or by the domain it starts with), or the domain the rest of the rule names */
export function scopeOf(c: Condition, rule: Condition[], hass: HomeAssistant | undefined, ownId?: string): { ids: string[]; domain?: string; dc?: string } {
  if (c.entity !== undefined) {
    const tg = targetsOf(c);
    const ids = hass ? tg.flatMap((x) => resolveTarget(x, hass)).slice(0, 3) : [];
    const dm = tg.map((x) => x.split('.')[0]).find((d) => d && !d.includes('*'));
    return { ids, domain: dm };
  }
  const one = (x: Condition) => x.entity === undefined && (x.operator === 'is' || (x.operator === 'in' && splitList(rawValue(x)).length === 1));
  const dom = rule.find((x) => x.field === 'domain' && one(x))?.value;
  const dc = rule.find((x) => x.field === 'device_class' && one(x))?.value;
  return { ids: ownId ? [ownId] : [], domain: dom !== undefined && !String(dom).includes('*') ? String(dom) : undefined, dc: dc !== undefined && !String(dc).includes('*') ? String(dc) : undefined };
}
/** the name of an area, floor, label or device for an id, or the value as it is */
export function regWord(hass: HomeAssistant | undefined, field: string, v: string): string {
  if (!hass || !v) return v;
  if (field === 'area') return hass.areas?.[v]?.name ?? v;
  if (field === 'floor') return hass.floors?.[v]?.name ?? v;
  if (field === 'label') return labelsOf(hass)[v]?.name ?? v;
  if (field === 'device') { const d = hass.devices?.[v]; return d ? d.name_by_user || d.name || v : v; }
  if (field === 'entity_id' && !v.includes('*')) return (hass.states[v]?.attributes?.friendly_name as string) || v;
  return v;
}

const loc = (hass: HomeAssistant, key: string) => { const f = (hass as any).localize; const v = typeof f === 'function' ? f(key) : ''; return v && v !== key ? String(v) : ''; };
const DC_DOMAINS = ['sensor', 'binary_sensor', 'cover', 'number', 'switch', 'button', 'event', 'update', 'valve', 'media_player', 'humidifier'];
/** a device class in Home Assistant's words ("battery" → "Batteri"), from the domain the rule names first */
export function dcWord(hass: HomeAssistant | undefined, v: string, domain?: string): string {
  if (!hass || !v || v.includes('*')) return v;
  for (const d of domain ? [domain, ...DC_DOMAINS.filter((x) => x !== domain)] : DC_DOMAINS) {
    const w = loc(hass, `component.${d}.entity_component.${v}.name`);
    if (w) return w;
  }
  return v;
}
/** an attribute value in Home Assistant's words, as an entity that has that attribute would show it */
export function attrWord(hass: HomeAssistant | undefined, attr: string | undefined, v: string, ids: string[] = []): string {
  const f = (hass as any)?.formatEntityAttributeValue;
  if (!hass || !attr || !v || v.includes('*') || toNum(v) !== null || typeof f !== 'function') return v;
  const st = hass.states;
  const so = ids.map((id) => st[id]).find((x) => x && attr in x.attributes) ?? Object.values(st).find((x) => x && attr in x.attributes && String(x.attributes[attr]) === v);
  if (!so) return v;
  try { const w = f(so, attr, v); return w && String(w) !== 'undefined' ? String(w) : v; } catch { return v; }
}

/** how many entities a condition with a pattern matches by itself right now */
export function wildCount(c: Condition, hass?: HomeAssistant): number {
  if (!hass) return 0;
  let n = 0;
  const own = { ...c, entity: undefined, match: undefined };
  for (const id in hass.states) if (condMatches(own, { id, so: hass.states[id], hass })) n++;
  return n;
}
