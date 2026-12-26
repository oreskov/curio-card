/* Who is looking, who sees what, and what a person has of their own. Shared by the welcome, the separator and the buttons,
   and made so any kind of card can use it: the card says which settings can be somebody's own. */
import type { HomeAssistant, Who } from './types';
export type { Who } from './types';
import type { MomentKind } from './moments';

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : v === undefined || v === null || v === '' ? [] : [v as T]);
export interface Viewer { id: string; name: string }
export const isIn = (l: unknown, u: Viewer) => arr<string>(l).some((x) => { const s = String(x); return (!!u.id && s === u.id) || (!!u.name && s.toLowerCase() === u.name.toLowerCase()); });
export const sees = (w: Who, u: Viewer) => (w.for !== undefined && w.for !== null ? isIn(w.for, u) : !isIn(w.not_for, u));
export const viewerOf = (hass?: HomeAssistant): Viewer => { const u = (hass as any)?.user; return { id: String(u?.id ?? ''), name: String(u?.name ?? '') }; };

/** "See as" in the editor. The preview is another element, made by Home Assistant, so they share this */
export const AS: { who: Viewer | null; on: Set<() => void>; set(v: Viewer | null): void; show?: { k: MomentKind; n: number } } = { who: null, on: new Set(), set(v) { AS.who = v; AS.on.forEach((f) => f()); } };

/* ---------------- what a person has of their own ---------------- */
/** the name in looks that means this person. Users are named by id, or by name */
export const lookKey = (c: { looks?: Record<string, unknown> }, u: Viewer): string | undefined => (c.looks && typeof c.looks === 'object' ? Object.keys(c.looks).find((k) => isIn([k], u)) : undefined);
/** which settings can be somebody's own. whole: the ones that belong to the theme. With a look of one's own a missing
    one is the theme's, not the shared one. Every other missing setting is the shared one, and null is "nothing here" */
export interface Mine { keys: Set<string>; whole: string[] }
const cache = new WeakMap<object, Map<string, object>>();
/** the settings as this person gets them. The same settings give the very same object back, so a card can see that nothing has changed */
export function personal<C extends { looks?: Record<string, any> }>(c: C, u: Viewer, m: Mine): C {
  const k = lookKey(c, u); const l = k === undefined ? undefined : c.looks![k];
  if (!l || typeof l !== 'object') return c;
  let all = cache.get(c); if (!all) cache.set(c, (all = new Map()));
  let r = all.get(k!) as any;
  if (!r) {
    r = { ...c }; delete r.looks;
    for (const x of m.whole) delete r[x];
    for (const [x, v] of Object.entries(l)) { if (!m.keys.has(x)) continue; if (v === null || v === undefined) { if (x !== 'theme') delete r[x]; } else r[x] = v; }
    all.set(k!, r);
  }
  return r as C;
}
/** a change made for one person, as a change to the card's settings. What is the same as the shared one is not written, so it
    follows along when the shared one changes. A setting that cannot be somebody's own is changed for everybody */
export function putPersonal<C extends { looks?: Record<string, any> }>(c: C, key: string, p: object, m: Mine): Partial<C> {
  const n: any = { ...(c.looks?.[key] ?? {}) }; const shared: any = {};
  for (const [k, v] of Object.entries(p)) {
    if (!m.keys.has(k)) { shared[k] = v; continue; }
    if (k === 'theme' || m.whole.includes(k)) { if (v === undefined) delete n[k]; else n[k] = v; continue; }
    const base = (c as any)[k];
    if (JSON.stringify(v ?? null) === JSON.stringify(base ?? null)) delete n[k]; else n[k] = v ?? null;
  }
  return { ...shared, looks: { ...c.looks, [key]: n } };
}
