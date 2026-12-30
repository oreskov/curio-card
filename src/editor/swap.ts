/* Another entity on a row in the card's list. Everything chosen for the old one goes on to the new: what is set on the row, and what names it
   elsewhere on the card, such as a button by the title. The rules that find entities by themselves are about the house and stay. */
import type { CardConfig, EntityRow, HomeAssistant } from '../types';
import { roleOf } from '../render/device';

export const isId = (s: string) => /^[a-z_]+\.[a-z0-9_]+$/.test(s);

/** the ids that change: the entity, and what it has beside it on its device. A speaker's bass becomes the other speaker's bass. gone: the new device has none */
function pairs(hass: HomeAssistant | undefined, from: string, to: string): { ids: Map<string, string>; gone: Set<string> } {
  const ids = new Map([[from, to]]); const gone = new Set<string>(); const reg = hass?.entities;
  const [a, b] = [reg?.[from]?.device_id, reg?.[to]?.device_id];
  if (!hass || !reg || !a || a === b) return { ids, gone };
  const roles = new Map(Object.values(reg).filter((e) => !!b && e.device_id === b && e.entity_id !== to).map((e) => [roleOf(hass, e.entity_id), e.entity_id]));
  for (const e of Object.values(reg)) if (e.device_id === a && e.entity_id !== from) { const x = roles.get(roleOf(hass, e.entity_id)); if (x) ids.set(e.entity_id, x); else gone.add(e.entity_id); }
  return { ids, gone };
}

const ID = /(?<![\w.])[a-z_]+\.[a-z0-9_]+(?!\w)/g;
/** the same settings with the new ids, in keys (dev:number.bass), lists and templates too */
function renamed<T>(x: T, ids: Map<string, string>): T {
  const word = (s: string) => s.replace(ID, (m) => ids.get(m) ?? m);
  if (typeof x === 'string') return word(x) as T;
  if (Array.isArray(x)) return x.map((y) => renamed(y, ids)) as T;
  return x && typeof x === 'object' ? (Object.fromEntries(Object.entries(x).map(([k, v]) => [word(k), renamed(v, ids)])) as T) : x;
}

/** the card with another entity on row i */
export function swapEntity(c: CardConfig, i: number, to: string, hass?: HomeAssistant): CardConfig {
  const rows = (c.entities ?? []) as (string | EntityRow)[]; const idOf = (r: string | EntityRow) => (typeof r === 'string' ? r : r.entity); const from = idOf(rows[i]);
  const { ids, gone } = pairs(hass, from, to);
  const row = (r: string | EntityRow): string | EntityRow => {
    const n = renamed(r, ids); if (typeof n === 'string') return n;
    // the old device's own numbers and switches are not the new one's
    for (const k of ['device_numbers', 'device_switches'] as const) if (Array.isArray(n[k])) { const l = n[k]!.filter((x) => !gone.has(x)); if (l.length) n[k] = l; else delete n[k]; }
    return n;
  };
  const others = rows.map((r, k) => (k === i ? row(r) : r));
  // the old one is on the card once more: what is said about it elsewhere is still about that
  if (rows.some((r, k) => k !== i && idOf(r) === from)) return { ...c, entities: others as CardConfig['entities'] };
  const { filter, entities: _e, reveal, ...rest } = c;
  return { ...c, ...renamed(rest, ids), ...(filter ? { filter } : {}), ...(reveal ? { reveal } : {}), entities: others.map((r, k) => (k === i || typeof r === 'string' ? r : renamed(r, ids))) as CardConfig['entities'] };
}
