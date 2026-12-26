/* The places a press can go to: the dashboards of the house with their pages, and Home Assistant's own pages. */
import { namedIn, type Named } from '../reveal';
import type { HomeAssistant } from '../types';

/** something on a page that opens by its #name, such as a pop-up of Bubble Card */
export interface Popup { hash: string; name: string; icon?: string }
export interface View { path: string; name: string; icon?: string; sub?: boolean; pops?: Popup[]; /** the cards a press can show and hide */ cards?: Named[] }
export interface Page { url: string; path: string; name: string; icon: string; dash: boolean; /** one of Home Assistant's own, made for itself and not for people */ inner: boolean }

const word = (h: HomeAssistant | undefined, k: string) => { const v = (h as any)?.localize?.(k); return v && v !== k ? String(v) : ''; };
const ICONS: Record<string, string> = { config: 'mdi:cog', energy: 'mdi:lightning-bolt', map: 'mdi:map', logbook: 'mdi:format-list-bulleted-type', history: 'mdi:chart-box', calendar: 'mdi:calendar', todo: 'mdi:clipboard-list', profile: 'mdi:account', 'media-browser': 'mdi:play-box-multiple', 'developer-tools': 'mdi:hammer', hassio: 'mdi:puzzle' };

export function pagesOf(h: HomeAssistant | undefined): Page[] {
  const out: Page[] = [];
  for (const p of Object.values((h as any)?.panels ?? {}) as any[]) {
    const url = String(p?.url_path ?? ''); if (!url || !p.component_name) continue;
    const dash = p.component_name === 'lovelace'; const title = String(p.title ?? '');
    const said = title && word(h, `panel.${title}`);
    // a page with nothing but its address for a name is not made for people
    const name = (said || (title !== url || dash ? title : '')) || (url === 'lovelace' ? word(h, 'panel.states') : '');
    out.push({ url, path: `/${url}`, name: name || url, icon: p.icon || ICONS[url] || (dash ? 'mdi:view-dashboard' : 'mdi:application-outline'), dash, inner: !name || url.startsWith('_') });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

const plain = (v: unknown) => (typeof v === 'string' && v.trim() && !/\{\{|\{%|\[\[/.test(v) ? v.trim() : '');
/** everything with a #name of its own, however deep it lies: in stacks, sections, conditional cards or inside another pop-up */
export function popupsIn(h: HomeAssistant | undefined, node: any, found = new Map<string, Popup>()): Map<string, Popup> {
  if (!node || typeof node !== 'object') return found;
  if (!Array.isArray(node) && typeof node.type === 'string') {
    const bubble = node.type === 'custom:bubble-card' && node.card_type === 'pop-up'; let hash = plain(node.hash);
    // Bubble Card itself puts the # in front of a name without one. In other cards only a real #name counts
    if (bubble && hash && !/^[#/]/.test(hash)) hash = `#${hash}`;
    if (/^#./.test(hash) && !found.has(hash)) {
      const so = typeof node.entity === 'string' ? h?.states?.[node.entity] : undefined;
      found.set(hash, { hash, name: plain(node.name) || plain(node.title) || String(so?.attributes?.friendly_name ?? '') || hash, icon: plain(node.icon) || so?.attributes?.icon || undefined });
    }
  }
  for (const v of Object.values(node)) if (v && typeof v === 'object') popupsIn(h, v, found);
  return found;
}

type Kept = { at: number; views: View[]; busy?: boolean };
let house: unknown; let kept = new Map<string, Kept>();
/** the pages of a dashboard, as far as they are known */
export const viewsOf = (url: string): View[] => kept.get(url)?.views ?? [];
const pathNow = () => String((globalThis as any).location?.pathname ?? '');
/** the page that is on the screen now, and so the one the card is on */
export function viewHere(): View | undefined {
  const [, url, at] = pathNow().split('/'); const l = viewsOf(url ?? '');
  return at ? l.find((v) => v.path === `/${url}/${decodeURIComponent(at)}`) ?? l[Number(at)] : l[0];
}
/** ask for the pages of every dashboard. They are kept for a minute, so one that was just made is there the next time. With fresh, the dashboard on the screen is asked again at once */
export function loadViews(h: HomeAssistant | undefined, done: () => void, fresh = false) {
  const ws = (h as any)?.callWS; if (typeof ws !== 'function') return;
  if (house !== (h as any).connection) { house = (h as any).connection; kept = new Map(); }
  const ask = (url_path: string | null) => (h as any).callWS({ type: 'lovelace/config', url_path, force: false });
  for (const p of pagesOf(h)) {
    const k = kept.get(p.url); if (!p.dash || k?.busy || (k && Date.now() - k.at < (fresh && p.url === pathNow().split('/')[1] ? 2000 : 60000))) continue;
    const mine: Kept = { at: Date.now(), views: k?.views ?? [], busy: true }; kept.set(p.url, mine);
    // a dashboard Home Assistant makes by itself has no list of pages to give
    Promise.resolve(ask(p.url)).catch(() => (p.url === 'lovelace' ? ask(null) : null)).then((c: any) => {
      mine.views = (Array.isArray(c?.views) ? c.views : []).map((v: any, i: number): View => ({ path: `/${p.url}/${v?.path || i}`, name: String(v?.title || v?.path || i + 1), icon: v?.icon || undefined, sub: !!v?.subview, pops: [...popupsIn(h, v).values()], cards: namedIn(v) }));
    }).catch(() => undefined).finally(() => { mine.busy = false; done(); });
  }
}
/** a pop-up with the page it is on. A #name only opens on the page that is shown, so one on another page needs the page in front */
export interface Spot { pop: Popup; page: Page; view: View; path: string; /** 0 on this page, 1 on this dashboard, 2 elsewhere */ far: 0 | 1 | 2 }
export function popupsOf(h: HomeAssistant | undefined): Spot[] {
  const here = viewHere(); const url = pathNow().split('/')[1];
  return pagesOf(h).flatMap((page) => viewsOf(page.url).flatMap((view) => (view.pops ?? []).map((pop): Spot => ({ pop, page, view, path: view === here ? pop.hash : view.path + pop.hash, far: view === here ? 0 : page.url === url ? 1 : 2 })))).sort((a, b) => a.far - b.far);
}
/** what a path is called: the pop-up, or the dashboard and its page. Empty when it is not one of them */
export function pageName(h: HomeAssistant | undefined, path: string | undefined): { page?: Page; view?: View; pop?: Popup; name: string } {
  const hash = /#.+$/.exec(String(path ?? ''))?.[0];
  if (hash) {
    const [front, l] = [String(path).slice(0, -hash.length), popupsOf(h).filter((s) => s.pop.hash === hash)];
    const s = l.find((x) => (front ? x.view.path === front || (x.page.path === front && x.view === viewsOf(x.page.url)[0]) : !x.far));
    if (s) return { page: s.page, view: s.view, pop: s.pop, name: s.pop.name };
  }
  const clean = String(path ?? '').split(/[?#]/)[0].replace(/\/+$/, ''); const url = clean.split('/')[1]; const page = url ? pagesOf(h).find((p) => p.url === url) : undefined;
  if (!page) return { name: '' };
  const l = viewsOf(url); const view = clean === page.path ? undefined : l.find((v) => v.path === clean) ?? l[Number(clean.split('/')[2] || NaN)];
  if (clean !== page.path && !view) return { page, name: '' };
  return { page, view, name: view && l.length > 1 ? `${page.name} › ${view.name}` : page.name };
}

/** a card with a name, and the page it is on */
export interface NamedOn { card: Named; view: View; here: boolean }
/** the named cards of the house, those on this page first */
export function namedOf(h: HomeAssistant | undefined): NamedOn[] {
  const here = viewHere();
  const l = pagesOf(h).flatMap((page) => viewsOf(page.url).flatMap((view) => (view.cards ?? []).map((card): NamedOn => ({ card, view, here: view === here }))));
  return [...l.filter((x) => x.here), ...l.filter((x) => !x.here)];
}
