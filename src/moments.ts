/* The six moments of the sun's day, told as small stories. */
import type { HomeAssistant } from './types';

export const MOMENTS = ['dawn', 'rising', 'noon', 'setting', 'dusk', 'midnight'] as const;
export type MomentKind = (typeof MOMENTS)[number];
export interface Moment { k: MomentKind; at: number }
export const MOMENT_COLOR: Record<MomentKind, string> = { dawn: '#b99cff', rising: '#ff9d6b', noon: '#ffd76a', setting: '#ff7a59', dusk: '#8f7bea', midnight: '#6f8fd8' };

/** what comes, in order of time. Far north a moment can be weeks away, and then it is not part of this day */
export function momentsOf(hass: HomeAssistant, now: number): Moment[] {
  const a = hass.states['sun.sun']?.attributes; if (!a) return [];
  return MOMENTS.map((k) => ({ k, at: Date.parse(String(a[`next_${k}`] ?? '')) })).filter((m) => m.at > now && m.at - now < 26 * 36e5).sort((x, y) => x.at - y.at);
}
/** the same words the whole day, others the next. | stands between them */
export const lineOf = (lines: string, at: number) => { const l = lines.split('|').map((x) => x.trim()).filter(Boolean); return l[Math.floor(at / 864e5) % l.length] ?? ''; };
