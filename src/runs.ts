/* Did the machine really run? A plug that measures watts says 0 both after a wash and all the days in between, and a
   restart of Home Assistant makes the 0 look new. So the sensor's history is asked, and without an answer nothing is said. */
import type { HassEntity, HomeAssistant, Rule } from './types';
import { clock, createRequire, parseFor } from './engine/filter';

const MIN = 6e4;
/** shorter than this is a blip, and a break shorter than this belongs to the program */
const RUN = 5 * MIN;
/** end: when the last real run ended. null: it has not run. undefined: not known (yet) */
export interface Ran { end?: number | null }
interface Kept extends Ran { at: number; busy?: boolean; dirty?: boolean }
const kept = new Map<string, Kept>();
/** called back when an answer has arrived */
export const ranOn = new Set<() => void>();
export const forgetRuns = () => kept.clear();

/** the last real run in a list of moments and what the machine did from then on */
export function lastRun(points: { t: number; on: boolean }[], now: number): number | null {
  let from = 0, to = 0, end: number | null = null;
  points.forEach((p, i) => {
    if (!p.on) return; const stop = points[i + 1]?.t ?? now;
    if (!to || p.t - to > RUN) from = p.t;
    to = stop; if (to - from >= RUN) end = to;
  });
  return end;
}

/** when it last ran, for a machine that is still now. when: the rule that says it runs. most: how far back anybody cares */
export function ranOf(hass: HomeAssistant, id: string, when: Rule[], most: number): Ran {
  const key = `${id}|${JSON.stringify(when)}|${most}`; const so = hass.states[id]; const req = createRequire(when); const now = clock.now();
  if (!req || !so) return {};
  let k = kept.get(key); if (!k) kept.set(key, k = { at: 0 });
  if (req({ id, so, hass })) { k.dirty = true; return k; }
  // asked again after each time it has been running, and now and then while there is no answer
  const old = now - k.at; if (k.busy || (k.at && !(k.dirty && old > 5000) && !(k.end === undefined && old > 5 * MIN)) || typeof (hass as any).callWS !== 'function') return k;
  const mine = k; mine.busy = true; mine.at = now; const start = now - most - 60 * MIN; const still = Date.parse(so.last_changed ?? '') || now;
  Promise.resolve(hass.callWS<Record<string, { s?: string; lu?: number; lc?: number }[]>>({ type: 'history/history_during_period', start_time: new Date(start).toISOString(), end_time: new Date(now).toISOString(), entity_ids: [id], minimal_response: true, no_attributes: true, significant_changes_only: false }))
    .then((r) => {
      const l = r?.[id]; if (!Array.isArray(l) || !l.length) { mine.end = undefined; return; }
      const pts = l.filter((p) => p.s !== undefined && p.s !== '' && Number.isFinite(Number(p.s))).map((p) => ({ t: Math.max(start, (p.lc ?? p.lu ?? 0) * 1000), on: !!req({ id, so: { ...so, state: String(p.s), last_changed: so.last_changed } as HassEntity, hass }) })).sort((a, b) => a.t - b.t);
      // the newest state may not have reached the history yet
      if (pts.length && pts[pts.length - 1].on) pts.push({ t: Math.max(still, pts[pts.length - 1].t), on: false });
      mine.end = lastRun(pts, now); mine.dirty = false;
    }).catch(() => { mine.end = undefined; }).finally(() => { mine.busy = false; ranOn.forEach((f) => f()); });
  return mine;
}
/** how far back the situations look */
export const longest = (rules: (Rule[] | undefined)[]) => Math.max(0, ...rules.flatMap((r) => (Array.isArray(r) ? r : []).flatMap((x) => (x?.conditions ?? []).map((c) => parseFor(c.for) ?? 0))));
