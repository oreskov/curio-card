/* What a dashboard's settings say about the buttons that show and hide cards. Nothing here looks at the page itself:
   a menu may be closed and a button hidden right now, but it is in the settings. pages.ts asks for them, and marks.ts tells what is found. */
import { css, nothing } from 'lit';
import { isHere, revealAct, revealOf, sameName } from './reveal';

/** a button that shows or hides a card */
export interface Lead {
  /** the card's name, as sameName makes it, and its page when it is on another one */
  card: string; page?: string;
  /** it can only put the card away */
  hide: boolean;
  /** what to look for on the page: the menu it is in, else the card it is on, else the button itself */
  by: string; what: 'menu' | 'card' | 'button' | 'none';
  /** the kind of Curio card it is on, or nothing when it is on another card */
  kind?: 'card' | 'separator' | 'welcome' | 'cards' | 'messages';
  /** the names of the cards it is inside, those its card is only there together with too. It is away together with them, so it can't bring them out */
  inside: string[];
}

/** a tap on a button with a menu opens the menu, whatever was chosen for the tap before */
const opensMenu = (b: any) => Array.isArray(b?.menu);
const TEMPLATE = /\{\{|\{%|\[\[/;
const said = (v: unknown) => (typeof v === 'string' && !TEMPLATE.test(v) ? v.trim() : '');
const CARDS = new Set(['cards', 'card', 'badges', 'elements']);
interface At { card?: any; kind?: Lead['kind']; menu?: string; inside: string[] }

export function leadsIn(cards: unknown): Lead[] {
  const out: Lead[] = [];
  const add = (a: unknown, b: any, at: At) => {
    const r = revealAct(a as any); if (!r) return;
    const c = at.card; const own = said(c?.title) || said(c?.heading) || (at.kind ? '' : said(c?.name)); const btn = b === c ? '' : said(b.name);
    // a welcome and messages have no title, and there is seldom more than one, so their kind says where to look
    const [by, what]: [string, Lead['what']] = at.menu ? [at.menu, 'menu'] : own ? [own, 'card'] : btn && at.kind !== 'welcome' && at.kind !== 'messages' ? [btn, 'button'] : ['', 'none'];
    out.push({ card: sameName(r.card), page: r.page || undefined, hide: r.do === 'hide', by, what, kind: at.kind, inside: at.inside });
  };
  const walk = (x: any, key: string, at: At) => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) return x.forEach((y) => walk(y, key, at));
    if (typeof x.type === 'string' && CARDS.has(key)) {
      const mine = x.type === 'custom:curio-card'; const r = mine ? revealOf(x) : undefined;
      at = { card: x, kind: mine ? (['separator', 'welcome', 'cards', 'messages'].includes(x.mode) ? x.mode : 'card') : undefined, inside: [...at.inside, ...[r?.within, r?.name].map(sameName).filter(Boolean)] };
    }
    if (opensMenu(x)) at = { ...at, menu: said(x.name) || undefined };
    for (const [k, v] of Object.entries(x)) { if (k !== 'tap_action' || !opensMenu(x)) add(v, x, at); walk(v, k, at); }
  };
  walk(cards, 'cards', { inside: [] });
  return out;
}

/** what a dashboard may hold that can't be read from its settings: a template can make a button for any card (all), and one that
    is kept for later use may or may not be on a page (names) */
export interface Vague { all: boolean; names: string[] }
export function vagueIn(config: any): Vague {
  let all = false; const names: string[] = [];
  const walk = (x: any, kept: boolean) => {
    if (typeof x === 'string') { if (TEMPLATE.test(x) && /curio|fire-dom-event/.test(x)) all = true; return; }
    if (!x || typeof x !== 'object') return;
    const r = revealAct(x); if (r && TEMPLATE.test(String(r.card))) all = true; else if (r && kept) names.push(sameName(r.card));
    if (/^custom:/.test(String(x.strategy?.type ?? ''))) all = true;
    for (const v of Object.values(x)) walk(v, kept);
  };
  const { views, ...rest } = config ?? {}; walk(views, false); walk(rest, true);
  return { all, names };
}

/* ---------------- on the buttons themselves ---------------- */
interface Btnish { tap_action?: unknown; hold_action?: unknown; double_tap_action?: unknown; menu?: unknown }
/** the cards a button shows and hides, those in its menu too, for the attribute data-leads */
export function ledBy(b: Btnish) {
  const l = [b, ...(opensMenu(b) ? (b.menu as Btnish[]) : [])].flatMap((x) => [opensMenu(x) ? undefined : x?.tap_action, x?.hold_action, x?.double_tap_action]).map((a) => revealAct(a as any));
  return [...new Set(l.flatMap((a) => (a && isHere(a) ? [sameName(a.card)] : [])))].join('|') || nothing;
}
/** for every element that draws buttons: one of them lights up with the cards it shows, see marks.ts */
export const ledCss = css`[data-leads][together] { outline: 2px solid #ee9b5d; outline-offset: 2px; box-shadow: 0 0 0 5px rgb(238 155 93 / 0.2), 0 0 22px 4px rgb(238 155 93 / 0.4); }`;
