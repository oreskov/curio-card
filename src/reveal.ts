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
  /** the name of another card. This one is only there while that one is out */
  within?: string;
}
/** which card it is among those of a page */
export type Place = Pick<Reveal, 'name' | 'within'>;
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

/** the name this card can only be there together with. Its own name says nothing */
const outerOf = (r: Place): string => { const o = sameName(r.within); return o === sameName(r.name) ? '' : o; };
/** cards with the same name go together. The same name inside another card is another one, so every room can have its own "Player" */
export const idOf = (r: Place | undefined): string => { const o = r ? outerOf(r) : ''; return o ? `${o}\n${sameName(r!.name)}` : sameName(r?.name); };

const trim = (p: unknown) => String(p ?? '').split(/[?#]/)[0].replace(/\/+$/, '');
const path = () => trim(globalThis.location?.pathname);
/** the button is about a card on the page that is shown */
export const isHere = (a: { page?: string }) => !a.page || trim(a.page) === path();
const key = (n: string, p = path()) => `${p}|${n}`;
const KEPT = 'curio-show:';
const recall = (n: string): boolean | undefined => { try { const v = localStorage.getItem(KEPT + key(n)); return v === null ? undefined : v === '1'; } catch { return undefined; } };
const keep = (n: string, on: boolean) => { try { localStorage.setItem(KEPT + key(n), on ? '1' : '0'); } catch { /* private mode */ } };

/* ---------------- the cards of the page ---------------- */
const all = new Set<WeakRef<Shy>>(); const refs = new WeakMap<Shy, WeakRef<Shy>>(); const home = new WeakMap<Shy, string>();
/** an older Home Assistant takes a hidden card out of its frame. It still belongs to the page it was made on */
const onPage = (c: Shy) => c.isConnected || (c.hidden && !c.parentElement && home.get(c) === path());
interface Group { id: string; name: string; /** the name it is inside, or empty */ within: string; cards: Shy[]; start: boolean; turns: boolean; remember: boolean }
function groups(): Map<string, Group> {
  const m = new Map<string, Group>();
  for (const w of all) {
    const c = w.deref(); if (!c) { all.delete(w); continue; }
    const r = onPage(c) ? c.reveal() : undefined; if (!r) continue;
    const id = idOf(r); const g = m.get(id) ?? { id, name: sameName(r.name), within: outerOf(r), cards: [], start: false, turns: false, remember: false };
    g.cards.push(c); g.start ||= r.start !== 'hidden'; g.turns ||= !!r.turns; g.remember ||= !!r.remember; m.set(id, g);
  }
  return m;
}
const may = (g: Group) => g.cards.some((c) => c.mayShow());
/** the cards with this name, wherever they are */
const named = (m: Map<string, Group>, n: string): Group[] => [...m.values()].filter((g) => g.name === n);

/* ---------------- what is out ---------------- */
const now = new Map<string, boolean>();
/** what this browser says about it. undefined: nobody has pressed */
const pressed = (g: Group): boolean | undefined => now.get(key(g.id));
const recalled = (g: Group): boolean | undefined => (g.remember ? recall(g.id) : undefined);
/** among the cards that take turns: the one that is out. With one of them out from the start there always is one, also when the
    one that was pressed is deleted, renamed or not for this person. Cards inside another card take turns among themselves */
function front(m: Map<string, Group>, within: string): { id?: string; always: boolean } {
  const l = [...m.values()].filter((g) => g.turns && g.within === within && may(g)); const first = l.find((g) => g.start);
  const said = l.find(pressed) ?? l.find((g) => pressed(g) === undefined && recalled(g));
  return { id: (said ?? first)?.id, always: !!first };
}
/** its own choice, whether or not the card it is inside is out */
const chosen = (m: Map<string, Group>, g: Group): boolean => (g.turns ? front(m, g.within).id === g.id : pressed(g) ?? recalled(g) ?? g.start);
/** the card it is inside is out. Two that are inside each other hold each other back only once */
const reached = (m: Map<string, Group>, g: Group, seen: string[] = []): boolean =>
  !g.within || seen.includes(g.id) || named(m, g.within).some((o) => may(o) && chosen(m, o) && reached(m, o, [...seen, g.id]));
const out = (m: Map<string, Group>, g: Group): boolean => chosen(m, g) && reached(m, g);
/** is this card out? */
export const isOut = (r: Reveal): boolean => { const m = groups(); const g = m.get(idOf(r)); return !!g && out(m, g); };
/** it is inside a card that is not out */
export const isShutIn = (r: Reveal): boolean => { const m = groups(); const g = m.get(idOf(r)); return !!g && !reached(m, g); };

/** the cards of this page in the order they were brought out, the last one at the end. The remembered ones are in the browser */
const ORDER = 'curio-order:'; let order: { at: string; l: string[] } | undefined;
const kept = (): string[] => { try { const l = JSON.parse(localStorage.getItem(ORDER + path()) ?? '[]'); return Array.isArray(l) ? l.map(String) : []; } catch { return []; } };
const orderNow = (): string[] => { if (order?.at !== path()) order = { at: path(), l: kept() }; return order.l; };
function cameOut(n: string, remember: boolean) {
  const last = (l: string[]) => [...l.filter((x) => x !== n), n];
  order = { at: path(), l: last(orderNow()) };
  if (remember) try { localStorage.setItem(ORDER + path(), JSON.stringify(last(kept()))); } catch { /* private mode */ }
}
/** the one of these cards that was brought out last, or nothing when no press has brought any of them out */
export function lastShown(names: string[]): string | undefined { const l = orderNow(); const m = names.map(sameName).filter((n) => l.includes(n)); return m.sort((a, b) => l.indexOf(b) - l.indexOf(a))[0]; }

/** the cards that had nothing to show last time. While the page is being built their buttons wait, instead of showing for a moment */
const SHUT = 'curio-shut:'; const shut = new Map<string, boolean>();
const wasShut = (n: string): boolean => { const k = key(n); let v = shut.get(k); if (v === undefined) { try { v = localStorage.getItem(SHUT + k) === '1'; } catch { v = false; } shut.set(k, v); } return v; };
const noteShut = (n: string, on: boolean) => { if (wasShut(n) === on) return; shut.set(key(n), on); try { if (on) localStorage.setItem(SHUT + key(n), '1'); else localStorage.removeItem(SHUT + key(n)); } catch { /* private mode */ } };

/** what a button can say about its card. gone: there is none with that name. closed: it is there, but not for this person or this screen, or it is empty and hides itself */
export type Lit = 'on' | 'off' | 'gone' | 'closed';
export function litOf(a: ActionConfig | undefined | null): Lit | undefined {
  const c = revealAct(a); if (!c) return undefined;
  if (c.page && trim(c.page) !== path()) return 'off';
  const n = sameName(c.card); const m = groups(); const l = named(m, n);
  // the page is still being built: the card may be on its way
  if (!l.length) return settled() ? 'gone' : wasShut(n) ? 'closed' : 'off';
  const ready = l.every((g) => g.cards.every((x) => x.ready?.() ?? true));
  if (!settled() && wasShut(n) && !l.some((g) => g.cards.some((x) => x.ready?.() ?? true))) return 'closed';
  const open = l.filter(may); if (ready) noteShut(n, !open.length);
  if (!open.length) return 'closed';
  return c.do !== 'hide' && open.some((g) => out(m, g)) ? 'on' : 'off';
}

/** a button can tell if its card is out: not one that only puts it away, nor one for a card on another page */
export const tellsCard = (a: ActionConfig | undefined | null): boolean => { const c = revealAct(a); return !!c && c.do !== 'hide' && !c.page; };

/* ---------------- telling the cards and the buttons ---------------- */
const ears = new Set<() => void>();
/** calls back when a press changed something, or when the cards of the page did. Returns what stops it */
export const onReveal = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
function tell() { answer(); for (const w of [...all]) { const c = w.deref(); if (c && onPage(c)) c.follow(); } ears.forEach((f) => f()); }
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
  const n = sameName(a.card); const to = trim(a.page); asked = undefined;
  if (to && to !== path()) {
    now.set(key(n, to), true); asked = { at: to, n };
    history.pushState(null, '', a.page!); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
    return;
  }
  const m = groups(); const l = named(m, n).filter(may); if (!l.length) return;
  // the ones that can be seen where we are. With none, a press that shows it brings the first one out together with what it is inside
  const near = l.filter((g) => reached(m, g)); const was = near.some((g) => out(m, g)); const on = a.do ? a.do === 'show' : !was;
  for (const g of near.length ? near : on ? l.slice(0, 1) : l) {
    // where one is always out, a second press on the one that is out leaves it there
    if (g.turns && !on && !a.do && front(m, g.within).always) continue;
    if (on) bring(m, g); else put(g, false);
  }
  tell();
}
const put = (g: Group, v: boolean) => { now.set(key(g.id), v); if (g.remember) keep(g.id, v); };
/** out, and what it is inside too */
function bring(m: Map<string, Group>, g: Group, seen: string[] = []) {
  if (g.turns) for (const x of m.values()) if (x.turns && x.within === g.within && x !== g) put(x, false);
  if (!reached(m, g)) { const o = named(m, g.within).find((x) => may(x) && !seen.includes(x.id)); if (o) bring(m, o, [...seen, g.id]); }
  put(g, true); cameOut(g.name, g.remember);
}
/** the card a press on another page asked for. When it is inside another card, that one comes out with it as soon as both are there */
let asked: { at: string; n: string } | undefined;
function answer() {
  if (asked?.at !== path()) return;
  const m = groups(); const g = named(m, asked.n).find((x) => x.within && may(x)); if (!g || !named(m, g.within).some(may)) return;
  asked = undefined; bring(m, g);
}

/** leaving a page forgets what was brought out there. What is to be remembered is in the browser */
let last = path();
function moved() {
  const p = path(); if (p === last) return;
  for (const k of [...now.keys()]) if (k.startsWith(`${last}|`)) now.delete(k);
  if (asked?.at !== p) asked = undefined;
  order = undefined; last = p; arriving(); later();
}
// a second copy of the card's file on the same page must not answer the same press once more
if (typeof window !== 'undefined' && !(window as any).__curioReveal) {
  (window as any).__curioReveal = true;
  window.addEventListener('ll-custom', (e) => { const c = revealAct({ action: 'fire-dom-event', ...(e as CustomEvent).detail }); if (c) press(c); });
  for (const t of ['location-changed', 'popstate']) window.addEventListener(t, () => setTimeout(moved));
}

/* ---------------- for the editor: the named cards in a dashboard's settings ---------------- */
export interface Named { name: string; /** the name it is inside */ within?: string; /** how many cards share it */ n: number; turns: boolean; start: boolean; remember: boolean; /** presses on the page that bring it out */ by: number }
export function namedIn(node: unknown): Named[] {
  const m = new Map<string, Named>(); const by = new Map<string, number>();
  const walk = (x: any) => {
    if (!x || typeof x !== 'object') return;
    if (!Array.isArray(x)) {
      const r = x.type === 'custom:curio-card' ? revealOf(x) : undefined; const a = revealAct(x);
      if (r) { const k = idOf(r); const o = m.get(k); m.set(k, { name: o?.name ?? String(r.name).trim(), ...(outerOf(r) ? { within: o?.within ?? String(r.within).trim() } : {}), n: (o?.n ?? 0) + 1, turns: !!o?.turns || !!r.turns, start: !!o?.start || r.start !== 'hidden', remember: !!o?.remember || !!r.remember, by: 0 }); }
      if (a && a.do !== 'hide' && !a.page) by.set(sameName(a.card), (by.get(sameName(a.card)) ?? 0) + 1);
    }
    for (const v of Object.values(x)) walk(v);
  };
  walk(node);
  for (const o of m.values()) o.by = by.get(sameName(o.name)) ?? 0;
  return [...m.values()];
}
/** a card that takes a name already in use follows the cards that have it. Where they differ, it is what they do together on the page (as in groups) */
export const joinNamed = (x: Named): Reveal => ({ name: x.name, within: x.within, start: x.start ? undefined : 'hidden', turns: x.turns || undefined, remember: x.remember || undefined });
/** a name with the one it is inside in front */
export const fullName = (x: Place): string => (outerOf(x) ? `${String(x.within).trim()} › ${String(x.name).trim()}` : String(x.name ?? '').trim());
/** the names a card with this name can be inside: not its own, and none that is itself inside it */
export function outersFor(l: Named[], name: unknown): string[] {
  const own = sameName(name);
  const inIt = (n: string, seen: string[]): boolean => n === own || l.some((x) => sameName(x.name) === n && !!x.within && !seen.includes(n) && inIt(sameName(x.within), [...seen, n]));
  return [...new Map(l.map((x) => [sameName(x.name), x.name])).entries()].filter(([k]) => !inIt(k, [])).map(([, n]) => n);
}
