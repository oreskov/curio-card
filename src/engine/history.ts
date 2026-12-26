import type { HomeAssistant } from '../types';

interface Pt { s?: string; lu?: number; lc?: number }

/** Numeric history for a set of entities, resampled to `points` evenly spaced values. */
export async function fetchHistory(hass: HomeAssistant, ids: string[], hours: number, points = 40): Promise<Record<string, number[]>> {
  if (!ids.length) return {};
  const end = Date.now();
  const start = end - hours * 3600_000;
  const res = await hass.callWS<Record<string, Pt[]>>({
    type: 'history/history_during_period',
    start_time: new Date(start).toISOString(),
    end_time: new Date(end).toISOString(),
    entity_ids: ids,
    minimal_response: true,
    no_attributes: true,
    significant_changes_only: false,
  });
  const out: Record<string, number[]> = {};
  for (const id of ids) {
    const raw = (res?.[id] ?? [])
      .map((p) => ({ t: (p.lu ?? p.lc ?? 0) * 1000, v: Number(p.s) }))
      .filter((p) => Number.isFinite(p.v) && p.t)
      .sort((a, b) => a.t - b.t);
    if (raw.length < 2) continue;
    const from = Math.max(start, raw[0].t);
    const step = (end - from) / (points - 1);
    const vals: number[] = [];
    let j = 0;
    for (let i = 0; i < points; i++) {
      const tt = from + i * step;
      while (j < raw.length - 1 && raw[j + 1].t <= tt) j++;
      vals.push(raw[j].v);
    }
    out[id] = vals;
  }
  return out;
}

export function sparkPath(vals: number[], w = 100, h = 40, top = 6) {
  if (vals.length < 2) return { line: '', area: '' };
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 1e-6) { lo -= 1; hi += 1; }
  // light smoothing so the curve reads as a trend
  const sm = vals.map((_, i) => { const s = vals.slice(Math.max(0, i - 1), i + 2); return i === vals.length - 1 ? vals[i] : s.reduce((a, b) => a + b, 0) / s.length; });
  const pts = sm.map((v, i) => [(i / (sm.length - 1)) * w, top + (1 - (v - lo) / (hi - lo)) * (h - top - 2)]);
  let line = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    line += ` C${cx.toFixed(1)} ${y0.toFixed(1)} ${cx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return { line, area: `${line} L${w} ${h} L0 ${h} Z`, last: pts[pts.length - 1] };
}
