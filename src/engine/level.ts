/* How much something is on, for a line that shows it. */
import type { HassEntity } from '../types';
import { toNum } from './filter';

/** the number the line follows: a light's brightness, a cover's position and a player's volume count as percent */
export function levelOf(so?: HassEntity): { v: number; pct: boolean } | null {
  if (!so || so.state === 'unavailable' || so.state === 'unknown') return null;
  const a = so.attributes;
  const d = so.entity_id.split('.')[0];
  if (d === 'light') return { v: so.state === 'on' ? (a.brightness != null ? a.brightness / 2.55 : 100) : 0, pct: true };
  if (d === 'cover' || d === 'valve') return { v: a.current_position ?? (so.state === 'closed' ? 0 : 100), pct: true };
  if (d === 'fan') return { v: so.state === 'on' ? a.percentage ?? 100 : 0, pct: true };
  if (d === 'media_player') return { v: (a.volume_level ?? 0) * 100, pct: true };
  if (d === 'climate') { const n = toNum(a.current_temperature); return n === null ? null : { v: n, pct: false }; }
  const n = toNum(so.state);
  if (n !== null) return { v: n, pct: a.unit_of_measurement === '%' };
  return null;
}
