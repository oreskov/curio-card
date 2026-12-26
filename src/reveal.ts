/* Show and hide: a card with a name can be brought out and put away by a press anywhere on the page.
   A press is Home Assistant's own fire-dom-event with curio: { card }, so a button on any card can do it, also one that isn't ours.
   What is out belongs to the browser that was pressed in, never to the house. */
import type { ActionConfig } from './types';

/** the card's side: its name, and how it behaves. Without a name it is always there */
export interface Reveal {
  name?: string;
  /** when the page opens. Shown when left out */
  start?: 'shown' | 'hidden';
  /** the cards of a page with this take turns: when one comes out, the others go away */
  turns?: boolean;
  /** the last choice is kept in this browser */
  remember?: boolean;
}
/** the button's side. do: left out, a press switches. page: the card is on another page, which is opened first */
export interface RevealAct { card: string; do?: 'show' | 'hide'; page?: string }

/** what this file needs to know about a card on the page */
export interface Shy {
  isConnected: boolean; hidden: boolean; parentElement: Element | null;
  /** its name and behaviour, or nothing while it is only the editor's preview */
  reveal(): Reveal | undefined;
  /** is there anything to see for this person now, apart from the press? A card that hides while it is empty has nothing */
  mayShow(): boolean;
  /** it knows by now. Left out, it always does */
  ready?(): boolean;
  /** what is out has changed */
  follow(): void;
}

export const sameName = (s: unknown) => String(s ?? '').trim().toLowerCase();
export const revealOf = (c: unknown): Reveal | undefined => { const r = (c as any)?.reveal; return r && typeof r === 'object' && sameName(r.name) ? r : undefined; };
export const revealAct = (a: ActionConfig | undefined | null): RevealAct | undefined => { const c = (a as any)?.curio; return a?.action === 'fire-dom-event' && c && typeof c === 'object' && sameName(c.card) ? c : undefined; };

const trim = (p: unknown) => String(p ?? '').split(/[?#]/)[0].replace(/\/+$/, '');
const path = () => trim(globalThis.location?.pathname);
const key = (n: string, p = path()) => `${p}|${n}`;
const KEPT = 'curio-show:';
const recall = (n: string): boolean | undefined => { try { const v = localStorage.getItem(KEPT + key(n)); return v === null ? undefined : v === '1'; } catch { return undefined; } };
const keep = (n: string, on: boolean) => { try { localStorage.setItem(KEPT + key(n), on ? '1' : '0'); } catch { /* private mode */ } };

/* ---------------- the cards of the page ---------------- */
const all = new Set<WeakRef<Shy>>(); const refs = new WeakMap<Shy, WeakRef<Shy>>(); const home = new WeakMap<Shy, string>();
/** an older Home Assistant takes a hidden card out of its frame. It still belongs to the page it was made on */
const onPage = (c: Shy) => c.isConnected || (c.hidden && !c.parentElement && home.get(c) === path());
interface Group { name: string; cards: Shy[]; start: boolean; turns: boolean; remember: boolean }
function groups(): Map<string, Group> {
  const m = new Map<string, Group>();
  for (const w of all) {
    const c = w.deref(); if (!c) { all.delete(w); continue; }
    const r = onPage(c) ? c.reveal() : undefined; if (!r) continue;
    const n = sameName(r.name); const g = m.get(n) ?? { name: n, cards: [], start: false, turns: false, remember: false };
    g.cards.push(c); g.start ||= r.start !== 'hidden'; g.turns ||= !!r.turns; g.remember ||= !!r.remember; m.set(n, g);
  }
  return m;
}
const may = (g: Group) => g.cards.some((c) => c.mayShow());

/* ---------------- what is out ---------------- */
const now = new Map<string, boolean>();
/** among the cards that take turns: the one that is out. With one of them out from the start there always is one, also when the
    one that was pressed is deleted, renamed or not for this person */
function front(m: Map<string, Group>): { name?: string; always: boolean } {
  const l = [...m.values()].filter((g) => g.turns && may(g)); const first = l.find((g) => g.start);
  const said = l.find((g) => now.get(key(g.name))) ?? l.find((g) => now.get(key(g.name)) === undefined && g.remember && recall(g.name));
  return { name: (said ?? first)?.name, always: !!first };
}
function out(m: Map<string, Group>, n: string): boolean {
  const g = m.get(n); if (!g) return false;
  if (g.turns) return front(m).name === n;
  return now.get(key(n)) ?? (g.remember ? recall(n) : undefined) ?? g.start;
}
export const isOut = (name: unknown) => out(groups(), sameName(name));

/** the cards that had nothing to show last time. While the page is being built their buttons wait, instead of showing for a moment */
const SHUT = 'curio-shut:'; const shut = new Map<string, boolean>();
const wasShut = (n: string): boolean => { const k = key(n); let v = shut.get(k); if (v === undefined) { try { v = localStorage.getItem(SHUT + k) === '1'; } catch { v = false; } shut.set(k, v); } return v; };
const noteShut = (n: string, on: boolean) => { if (wasShut(n) === on) return; shut.set(key(n), on); try { if (on) localStorage.setItem(SHUT + key(n), '1'); else localStorage.removeItem(SHUT + key(n)); } catch { /* private mode */ } };

/** what a button can say about its card. gone: there is none with that name. closed: it is there, but not for this person or this screen, or it is empty and hides itself */
export type Lit = 'on' | 'off' | 'gone' | 'closed';
export function litOf(a: ActionConfig | undefined | null): Lit | undefined {
  const c = revealAct(a); if (!c) return undefined;
  if (c.page && trim(c.page) !== path()) return 'off';
  const m = groups(); const g = m.get(sameName(c.card));
  // the page is still being built: the card may be on its way
  if (!g) return settled() ? 'gone' : wasShut(sameName(c.card)) ? 'closed' : 'off';
  if (!settled() && wasShut(g.name) && !g.cards.some((x) => x.ready?.() ?? true)) return 'closed';
  const open = may(g); if (g.cards.every((x) => x.ready?.() ?? true)) noteShut(g.name, !open);
  if (!open) return 'closed';
  return c.do !== 'hide' && out(m, g.name) ? 'on' : 'off';
}

/** a button can tell if its card is out: not one that only puts it away, nor one for a card on another page */
export const tellsCard = (a: ActionConfig | undefined | null): boolean => { const c = revealAct(a); return !!c && c.do !== 'hide' && !c.page; };

/* ---------------- telling the cards and the buttons ---------------- */
const ears = new Set<() => void>();
/** calls back when a press changed something, or when the cards of the page did. Returns what stops it */
export const onReveal = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
function tell() { for (const w of [...all]) { const c = w.deref(); if (c && onPage(c)) c.follow(); } ears.forEach((f) => f()); }
let soon: ReturnType<typeof setTimeout> | undefined; let late: ReturnType<typeof setTimeout> | undefined;
const WAIT = 1500; let since = -Infinity;
const settled = () => performance.now() - since >= WAIT;
/** a card can be seen, or no longer can */
export const stir = () => later();
function later() { clearTimeout(soon); soon = setTimeout(tell); }
/** a page is being built: give its cards a moment before a button says that one is missing */
export function arriving() { if (settled()) since = performance.now(); clearTimeout(late); late = setTimeout(tell, WAIT + 20); }

export function join(c: Shy) {
  let w = refs.get(c); if (!w) refs.set(c, (w = new WeakRef(c)));
  home.set(c, path()); all.add(w); later();
}
export function leave(c: Shy) { const w = refs.get(c); if (w && all.delete(w)) later(); }

/* ---------------- a press ---------------- */
export function press(a: RevealAct) {
  const n = sameName(a.card); const to = trim(a.page);
  if (to && to !== path()) {
    now.set(key(n, to), true);
    history.pushState(null, '', a.page!); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
    return;
  }
  const m = groups(); const g = m.get(n); if (!g || !may(g)) return;
  const was = out(m, n); const on = a.do ? a.do === 'show' : !was;
  // where one is always out, a second press on the one that is out leaves it there
  if (g.turns && !on && !a.do && was && front(m).always) return;
  const put = (x: Group, v: boolean) => { now.set(key(x.name), v); if (x.remember) keep(x.name, v); };
  if (g.turns && on) for (const x of m.values()) if (x.turns && x !== g) put(x, false);
  put(g, on); tell();
}

/** leaving a page forgets what was brought out there. What is to be remembered is in the browser */
let last = path();
function moved() {
  const p = path(); if (p === last) return;
  for (const k of [...now.keys()]) if (k.startsWith(`${last}|`)) now.delete(k);
  last = p; arriving(); later();
}
// a second copy of the card's file on the same page must not answer the same press once more
if (typeof window !== 'undefined' && !(window as any).__curioReveal) {
  (window as any).__curioReveal = true;
  window.addEventListener('ll-custom', (e) => { const c = revealAct({ action: 'fire-dom-event', ...(e as CustomEvent).detail }); if (c) press(c); });
  for (const t of ['location-changed', 'popstate']) window.addEventListener(t, () => setTimeout(moved));
}

/* ---------------- for the editor: the named cards in a dashboard's settings ---------------- */
export interface Named { name: string; /** how many cards share it */ n: number; turns: boolean; start: boolean; /** presses on the page that bring it out */ by: number }
export function namedIn(node: unknown): Named[] {
  const m = new Map<string, Named>(); const by = new Map<string, number>();
  const walk = (x: any) => {
    if (!x || typeof x !== 'object') return;
    if (!Array.isArray(x)) {
      const r = x.type === 'custom:curio-card' ? revealOf(x) : undefined; const a = revealAct(x);
      if (r) { const k = sameName(r.name); const o = m.get(k); m.set(k, { name: o?.name ?? String(r.name).trim(), n: (o?.n ?? 0) + 1, turns: !!o?.turns || !!r.turns, start: !!o?.start || r.start !== 'hidden', by: 0 }); }
      if (a && a.do !== 'hide' && !a.page) by.set(sameName(a.card), (by.get(sameName(a.card)) ?? 0) + 1);
    }
    for (const v of Object.values(x)) walk(v);
  };
  walk(node);
  for (const [k, o] of m) o.by = by.get(k) ?? 0;
  return [...m.values()];
}
