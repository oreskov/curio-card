import { html, nothing } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { Item } from '../types';

export interface Scale {
  /** where the needle stands, 0 to 1. undefined: nothing to measure against, so the scale is drawn without a needle */
  at?: number;
  /** a mark on the scale: a thermostat's target */
  mark?: number;
  /** the second mark, for a thermostat that both heats and cools */
  mark2?: number;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const fin = (v: unknown): number | null => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN; return Number.isFinite(n) ? n : null; };

/** The Instrument theme's scale under a number: what the number is measured against.
    A percent runs from 0 to 100, a thermostat has its target in the middle, a number that can be set runs between its own
    limits, and every other number between the lowest and highest in its history. null: no scale at all. */
export function scaleOf(it: Pick<Item, 'kind' | 'num' | 'level' | 'so' | 'id'>, history?: number[]): Scale | null {
  const a = it.so?.attributes ?? {};
  if (it.kind === 'battery') return null; // has its level bar
  if (it.kind === 'climate') {
    const cur = fin(a.current_temperature), target = fin(a.temperature);
    const lo = fin(a.target_temp_low), hi = fin(a.target_temp_high);
    if (cur !== null && target === null && lo !== null && hi !== null) {
      const r = Math.max((fin(a.max_temp) ?? 30) > 60 ? 10 : 5, (hi - lo) * 0.9), mid = (lo + hi) / 2;
      return { at: clamp(0.5 + (cur - mid) / (2 * r)), mark: clamp(0.5 + (lo - mid) / (2 * r)), mark2: clamp(0.5 + (hi - mid) / (2 * r)) };
    }
    if (cur === null || target === null) return null;
    const reach = (fin(a.max_temp) ?? 30) > 60 ? 10 : 5; // Fahrenheit
    return { at: clamp(0.5 + (cur - target) / (2 * reach)), mark: 0.5 };
  }
  if (it.level !== undefined) return { at: clamp(it.level) };
  if (it.kind !== 'number' || it.num === undefined || it.num === null) return null;
  const domain = it.id.split('.')[0];
  if (domain === 'number' || domain === 'input_number') {
    const lo = fin(a.min), hi = fin(a.max);
    if (lo !== null && hi !== null && hi > lo) return { at: clamp((it.num - lo) / (hi - lo)) };
  }
  if (!history || history.length < 2) return {};
  const lo = Math.min(it.num, ...history), hi = Math.max(it.num, ...history);
  return { at: hi - lo < 1e-6 ? 0.5 : (it.num - lo) / (hi - lo) };
}

export const drawScale = (s: Scale) => html`<i class="scl" aria-hidden="true">${s.mark !== undefined ? html`<i class="mk" style=${styleMap({ left: `${s.mark * 100}%` })}></i>` : nothing}${s.mark2 !== undefined ? html`<i class="mk" style=${styleMap({ left: `${s.mark2 * 100}%` })}></i>` : nothing}${s.at !== undefined ? html`<i class="nd" style=${styleMap({ transform: `translateX(${(s.at * 100).toFixed(1)}%)` })}></i>` : nothing}</i>`;
