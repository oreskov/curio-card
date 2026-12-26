/* Everything about persons in the editor: who can be chosen, "Se som", who sees something, and a version of one's own.
   It knows nothing about what kind of card it helps, so the pages say what can be somebody's own. */
import { html, nothing } from 'lit';
import type { HomeAssistant } from '../types';
import type { Translator } from '../i18n';
import { AS, lookKey, sees, viewerOf, type Viewer, type Who } from '../viewer';
import { joinNames, nameOf, personIds } from '../welcome-data';

export interface User extends Viewer { color: string; odd?: boolean }
/** what the page borrows from the card's editor */
export interface ViewHost {
  hass?: HomeAssistant; t: Translator;
  /** the users from Home Assistant: asked for once, and only an administrator gets them. q: what is typed in the search. tab: the person whose content is open */
  s: { users?: Viewer[]; asked?: boolean; q?: string; tab?: string };
  up(): void;
}
const COLORS = ['#ee9b5d', '#5b9cf0', '#5fd39a', '#b68bff', '#f2b84b', '#ff8fa3', '#4fd6c4', '#c9a27a'];
/** someone who gets a user later on. New users see what is for everyone */
export const NEW = 'curio-new-user';
export const clean = <T extends object>(o: T): T => { const n: any = { ...o }; for (const k of Object.keys(n)) if (n[k] === undefined) delete n[k]; return n; };
export const same = (a: string, u: Viewer) => a === u.id || (!!u.name && a.toLowerCase() === u.name.toLowerCase());
export const initial = (n: string) => ([...n.trim()][0] ?? '?').toUpperCase();

/** everyone who can be chosen: all of the house's users for an administrator, else the ones the persons in the house tell about */
export function usersOf(h: ViewHost, said: (Who | string[])[]): User[] {
  const { hass, s, t } = h; const me = viewerOf(hass);
  if (!s.asked && hass) {
    s.asked = true;
    if ((hass as any).user?.is_admin) (hass as any).callWS?.({ type: 'config/auth/list' }).then((l: any[]) => {
      s.users = l.filter((u) => u.is_active !== false && !u.system_generated).map((u) => ({ id: String(u.id), name: String(u.name ?? u.username ?? '') || '?' })); h.up();
    }).catch(() => { /* not allowed: the persons below are what there is */ });
  }
  const out: (Viewer & { odd?: boolean })[] = [];
  const add = (v: Viewer & { odd?: boolean }) => { if (v.id && !out.some((x) => x.id === v.id)) out.push(v); };
  add(me);
  if (s.users) [...s.users].sort((a, b) => a.name.localeCompare(b.name)).forEach(add);
  else for (const id of personIds(hass!)) add({ id: String(hass!.states[id].attributes.user_id ?? ''), name: nameOf(hass!, id) });
  // someone named in the settings but not known here stays visible, so nothing is hidden or lost
  const all = said.flatMap((w) => (Array.isArray(w) ? w : [...(w.for ?? []), ...(w.not_for ?? [])]));
  for (const x of all) if (!out.some((u) => same(String(x), u))) add({ id: String(x), name: /^[0-9a-f]{32}$/.test(String(x)) ? t('we_unknown') : String(x), odd: true });
  return out.map((u, i) => ({ ...u, color: COLORS[i % COLORS.length] }));
}
export const asNow = (h: ViewHost): Viewer => AS.who ?? viewerOf(h.hass);
export const gen = (t: Translator, n: string) => t(/s$/i.test(n) ? 'we_own_s' : 'we_own').replace('{n}', n);

/* ---------------- who ---------------- */
export const all = (w: Who) => !w.for && !w.not_for?.length;
/** full: every name, for a tooltip */
export function whoText(t: Translator, w: Who, us: User[], full = false): string {
  const n = (l: string[]) => { const names = l.map((x) => us.find((u) => same(String(x), u))?.name ?? String(x)); return !full && many(us) && l.length > 4 ? joinNames([...names.slice(0, 3), t('we_others').replace('{n}', String(l.length - 3))], t('wc_and')) : joinNames(names, t('wc_and')); };
  if (w.for) return w.for.length ? t('we_only').replace('{n}', n(w.for)) : t('we_nobody');
  return w.not_for?.length ? t('we_except').replace('{n}', n(w.not_for)) : t('we_all');
}
/** one person on or off. For new users "off" means that from now on only the people chosen here see it */
export function flip(w: Who, u: Viewer, us: User[]): Who {
  if (u.id === NEW) return w.for ? { for: undefined, not_for: us.filter((x) => !sees(w, x)).map((x) => x.id) } : { for: us.filter((x) => sees(w, x)).map((x) => x.id), not_for: undefined };
  const toggle = (l: string[]) => (l.some((x) => same(String(x), u)) ? l.filter((x) => !same(String(x), u)) : [...l, u.id]);
  return w.for ? { for: toggle(w.for), not_for: undefined } : { for: undefined, not_for: toggle(w.not_for ?? []) };
}
export const tidy = (w: Who): Who => ({ for: w.for, not_for: w.not_for?.length ? w.not_for : undefined });
/** the ones that both let through */
export function both(a: Who, b: Who, us: User[]): Who {
  if (a.for || b.for) return { for: us.filter((u) => sees(a, u) && sees(b, u)).map((u) => u.id), not_for: undefined };
  return tidy({ for: undefined, not_for: [...new Set([...(a.not_for ?? []), ...(b.not_for ?? [])])] });
}
export const face = (u: User, on = true) => html`<i class="wav ${on ? '' : 'no'}" style="--c:${u.color}">${initial(u.name)}</i>`;

/** the first faces, and how many more there are */
export const faces = (l: User[], max = 4) => html`${l.slice(0, l.length > max ? max - 1 : max).map((u) => face(u))}${l.length > max ? html`<i class="wav more">+${l.length - max + 1}</i>` : nothing}`;

/* ---------------- a house with many users ---------------- */
/** from here on only some are shown, and the rest lie behind "+ 12 flere" with a search. Smaller houses see everybody at once */
export const many = (us: User[]) => us.length > 8;
/** who is shown right away: the ones that matter here, then the first in the list for as long as there is room */
export function near(us: User[], matters: (u: User) => boolean, room = 5, most = Infinity): User[] {
  if (!many(us)) return us;
  const l = new Set(us.filter(matters).slice(0, most));
  for (const u of us) if (l.size < room && !u.odd) l.add(u);
  return us.filter((u) => l.has(u));
}
/** the rest. draw gives one person's button, and shut closes the list again */
export function rest(h: ViewHost, us: User[], shown: User[], draw: (u: User, shut: (e: Event) => void) => unknown) {
  const l = us.filter((u) => !shown.includes(u)); if (!l.length) return nothing;
  const { t, s } = h; const q = (s.q ?? '').trim().toLowerCase(); const hits = q ? l.filter((u) => u.name.toLowerCase().includes(q)) : l;
  const shut = (e: Event) => { const d = (e.currentTarget as HTMLElement).closest('details'); if (d) d.open = false; };
  return html`<details class="wrest" name="wrest" @toggle=${(e: Event) => { const d = e.currentTarget as HTMLDetailsElement; if (d.open) { s.q = ''; h.up(); d.querySelector('input')?.focus({ preventScroll: true }); } }}><summary>${t(shown.length ? 'we_plus' : 'we_pick').replace('{n}', String(l.length))}</summary>
    <input class="txt wide wsearch" type="search" .value=${s.q ?? ''} placeholder=${t('we_find')} aria-label=${t('we_find')} @input=${(e: Event) => { s.q = (e.target as HTMLInputElement).value; h.up(); }} />
    <div class="wwho wlist">${hits.length ? hits.map((u) => draw(u, shut)) : html`<p class="hint">${t('we_nofind')}</p>`}</div></details>`;
}

export function who(h: ViewHost, w: Who, us: User[], set: (w: Who) => void, label = true) {
  const { t } = h;
  // the ones chosen here, or left out here
  const list = near(us, (u) => sees(w, u) === !!w.for, 5, 8);
  const one = (u: User) => { const on = sees(w, u); return html`<button class=${on ? 'on' : ''} aria-pressed=${on} style="--c:${u.color}" @click=${() => set(tidy(flip(w, u, us)))}>${face(u, on)}${u.name}</button>`; };
  return html`<div class="field">${label ? html`<label>${t('we_who')}</label>` : nothing}
    <div class="wwho"><button class="al ${all(w) ? 'on' : ''}" aria-pressed=${all(w)} @click=${() => set(all(w) ? { for: [], not_for: undefined } : { for: undefined, not_for: undefined })}>${t('we_all')}</button>
      ${list.map(one)}
      <button class="al ${w.for ? '' : 'on'}" aria-pressed=${!w.for} title=${t('we_new_d')} @click=${() => set(tidy(flip(w, { id: NEW, name: '' }, us)))}>${t('we_new')}</button></div>${rest(h, us, list, one)}
    ${w.for && !w.for.length ? html`<p class="hint">${t('we_nobody_d')}</p>` : nothing}</div>`;
}

export const isMe = (h: ViewHost, u: Viewer) => u.id === viewerOf(h.hass).id;
export function see(h: ViewHost, u: Viewer) { AS.set(isMe(h, u) ? null : { id: u.id, name: u.name }); h.up(); }

/** whose eyes the preview is seen with */
export function seeAs(h: ViewHost, us: User[], own: (u: User) => boolean = () => false) {
  const { t, s, hass } = h; const me = asNow(h); const isNew = me.id === NEW; const known = us.filter((u) => !u.odd); const looks = (h as { c?: { looks?: Record<string, any> } }).c;
  const list = many(us) ? near(us, (u) => u.id === me.id || isMe(h, u) || own(u) || (!!looks?.looks && lookKey(looks, u) !== undefined)).filter((u) => !u.odd) : known;
  const one = (u: User, shut?: (e: Event) => void) => html`<button class=${u.id === me.id ? 'on' : ''} aria-pressed=${u.id === me.id} style="--c:${u.color}" @click=${(e: Event) => { shut?.(e); s.tab = undefined; see(h, u); }}>${face(u)}${u.name}</button>`;
  return html`<div class="field"><label>${t('we_as')}<small>${t('we_as_d')}</small></label><div class="wwho">
      ${list.map((u) => one(u))}
      <button class="al ${isNew ? 'on' : ''}" aria-pressed=${isNew} @click=${() => { s.tab = undefined; see(h, { id: NEW, name: t('we_newone') }); }}>${t('we_newone')}</button></div>${rest(h, known, list, one)}
      ${(hass as any)?.user?.is_admin ? nothing : html`<p class="hint">${t('we_noadmin')}</p>`}</div>`;
}
/** Fælles, the people with something of their own, and + for the rest. It follows the person in "Se som": one and the same choice.
    A version of one's own starts as start() */
export function versions<L extends object>(h: ViewHost & { c: { looks?: Record<string, any> }; put(p: any): void }, us: User[], me: Viewer, give: string, start: () => L) {
  const { t, c } = h; const key = lookKey(c, me); const own = key === undefined ? undefined : (c.looks![key] as L);
  const save = (k: string, v?: L) => { const n = { ...c.looks }; if (v) n[k] = v; else delete n[k]; h.put({ looks: Object.keys(n).length ? n : undefined }); };
  const free = us.filter((u) => lookKey(c, u) === undefined); const owners = us.filter((u) => lookKey(c, u) !== undefined);
  // the shared one is seen with the eyes of someone who has it
  const shared = () => { const u = free.find((x) => isMe(h, x)) ?? free.find((x) => !x.odd); see(h, u ?? { id: NEW, name: t('we_newone') }); };
  // with many users only the person in "Se som" is offered right away
  const few = many(us) ? free.filter((u) => u.id === me.id) : free;
  const one = (u: User, shut?: (e: Event) => void) => html`<button class="al add" title=${t(give).replace('{n}', u.name)} @click=${(e: Event) => { shut?.(e); AS.set(isMe(h, u) ? null : { id: u.id, name: u.name }); save(u.id, clean(start())); }}>+ ${u.name}</button>`;
  const row = us.length > 1 || owners.length ? html`<div class="wwho wthm"><button class="al ${own ? '' : 'on'}" aria-pressed=${!own} @click=${() => { if (own) shared(); }}>${t('we_shared')}</button>
        ${owners.map((u) => html`<button class=${u.id === me.id ? 'on' : ''} aria-pressed=${u.id === me.id} style="--c:${u.color}" @click=${() => see(h, u)}>${face(u)}${gen(t, u.name)}</button>`)}
        ${few.map((u) => one(u))}</div>${rest(h, free, few, one)}` : nothing;
  return { key, own, row, save };
}
