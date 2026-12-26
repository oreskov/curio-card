/* Persons in the ordinary card's editor: the calm line at the top, a look of one's own, and "Hvem ser den?" where it belongs. */
import { css, html, nothing } from 'lit';
import type { ButtonLook, CardConfig, Who } from '../types';
import { CARD_MINE, hasLooks, limited, limits } from '../personal-card';
import { AS, personal, putPersonal, sees } from '../viewer';
import { asNow, face, faces, many, seeAs, usersOf, versions, who, whoText, type User, type ViewHost } from './viewers';
import { fill } from '../i18n';

export type PeopleHost = ViewHost & { c: CardConfig; put(p: Partial<CardConfig>): void };

export const cardUsers = (h: PeopleHost): User[] => usersOf(h, [...limits(h.c), Object.keys(hasLooks(h.c) ? h.c.looks! : {})]);
const mine = (h: PeopleHost, us: User[]) => versions(h, us, asNow(h), 'we_give', () => { const { theme, scheme, color_mode, color } = h.c; return { theme: theme ?? 'glass', scheme, color_mode, color }; });

/** the settings as the person in "Se som" has them, and where a change goes. name: set when the change is only theirs */
export function forPerson(h: PeopleHost): { c: CardConfig; name?: string; put(p: Partial<CardConfig>): void } {
  if (!hasLooks(h.c)) return { c: h.c, put: h.put };
  const me = asNow(h); const us = cardUsers(h); const { key, own } = mine(h, us);
  if (!own) return { c: h.c, put: h.put };
  return { c: personal(h.c, me, CARD_MINE), name: us.find((u) => u.id === me.id)?.name ?? me.name,
    put: (p) => h.put(putPersonal(h.c, key!, Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === '' ? undefined : v])), CARD_MINE)) };
}

/** with one person in the house there is nothing to choose, so nothing shows */
export const alone = (us: User[], c: CardConfig) => us.length < 2 && !hasLooks(c) && !limits(c).length;

export function peopleTop(h: PeopleHost, us: User[], open: boolean, set: (open: boolean) => void) {
  const { t, c } = h;
  if (alone(us, c)) return nothing;
  const looks = hasLooks(c) ? Object.keys(c.looks!).length : 0; const lim = limits(c).length;
  if (!open) return html`<button class="calm" aria-expanded="false" @click=${() => set(true)}><span class="wavs">${many(us) ? faces(us, 5) : us.slice(0, 5).map((u) => face(u))}</span>
    <span class="cl"><b>${t(looks || lim ? 'pc_some' : 'pc_same')}</b><small>${[looks ? fill(t(looks === 1 ? 'pc_looks1' : 'pc_looks'), looks) : '', lim ? fill(t(lim === 1 ? 'pc_lim1' : 'pc_lim'), lim) : ''].filter(Boolean).join(', ') || t('pc_none')}</small></span><em>${t('pc_open')}</em></button>`;
  const { key, own, row, save } = mine(h, us); const me = asNow(h);
  return html`<div class="pcbox"><button class="link pcx" @click=${() => { AS.set(null); set(false); }}>${t('pc_close')}</button>${seeAs(h, us)}
    <div class="field"><label>${t('pc_what')}</label>${row}
      ${own ? html`<p class="hint">${t('pc_own').replace('{n}', us.find((u) => u.id === me.id)?.name ?? me.name)} <button class="link" @click=${() => save(key!)}>${t('we_own_del')}</button></p>` : nothing}</div>
    <p class="hint">${t('pc_where')}</p></div>`;
}

/** "Hvem ser den?" for one entity, heading or group */
export function whoField(h: PeopleHost, us: User[], w: Who, set: (w: Who) => void, label: string) {
  if (us.length < 2 && !limited(w)) return nothing;
  return html`<div class="field mt pcwho"><label>${label}</label>${who(h, w, us, (n) => set({ for: n.for, not_for: n.not_for }), false)}</div>`;
}
/** "Hvem ser kortet?": the whole card, the same in the ordinary card and in Velkomst. set says nothing about the rest of the card */
export function cardWho(h: ViewHost, us: User[], c: Who & { visibility?: unknown }, set: (w: Who) => void) {
  return html`${who(h, c, us, (n) => set({ for: n.for, not_for: n.not_for }), false)}<p class="hint">${h.t('pc_card_d')}${Array.isArray(c.visibility) && c.visibility.length ? ` ${h.t('pc_card_vis')}` : ''}</p>`;
}
/** a small mark on something that not everybody sees */
export const whoMark = (h: Pick<ViewHost, 't'>, us: User[], w: Who) => {
  if (!limited(w)) return nothing;
  const l = us.filter((u) => sees(w, u)); const text = whoText(h.t, w, us, true);
  return html`<span class="pcm" role="img" title=${text} aria-label=${text}>${l.length ? faces(l) : html`<i>${h.t('we_nobody')}</i>`}</span>`;
};

/** the looks of the buttons with a new "who" for one of them. from: how it looks now, so a type's name and icon go along when an
    entity gets its own. free: everyone here, though the type is only for some */
export function withWho(looks: Record<string, ButtonLook> | undefined, k: string, from: ButtonLook, w: Who, free = false): Record<string, ButtonLook> | undefined {
  const { for: _f, not_for: _n, ...rest } = from; const next = { ...looks };
  const v: ButtonLook = w.for ? { ...rest, for: w.for } : w.not_for?.length ? { ...rest, not_for: w.not_for } : free ? { ...rest, not_for: [] } : rest;
  if (Object.keys(v).length) next[k] = v; else delete next[k];
  return Object.keys(next).length ? next : undefined;
}

export const peopleCss = css`
  .cardwho { margin-top: 20px; }
  .calm { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 54px; margin-top: 14px; padding: 8px 14px; border: 1px solid var(--b1); border-radius: 14px; background: var(--s1); text-align: left; }
  .calm:hover { border-color: color-mix(in srgb, var(--acc) 45%, transparent); } .calm:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
  .calm .cl { flex: 1; min-width: 0; } .calm b { display: block; font-size: 14px; font-weight: 500; } .calm small { display: block; margin-top: 1px; font-size: 12px; color: var(--t2); } .calm em { font-style: normal; font-size: 13px; color: var(--acc); white-space: nowrap; }
  .pcbox { position: relative; margin-top: 14px; padding: 14px; border: 1px solid var(--b1); border-radius: 14px; background: var(--s1); } .pcbox .field { margin-bottom: 14px; } .pcbox > .hint { margin: 0; } .pcbox .field .hint { margin: 9px 0 0; }
  .pcx { position: absolute; top: 12px; right: 14px; } .pcbox .field:first-of-type label { padding-right: 60px; }
  .pcm { display: inline-flex; flex: none; padding-left: 5px; } .pcm .wav { width: 19px; height: 19px; font-size: 9.5px; margin-left: -5px; } .pcm > i:not(.wav) { font-style: normal; font-size: 11.5px; color: var(--t2); }
  .cwho .cur-o { justify-content: flex-start; } .cwho .cur-o button { min-height: 32px; } .pcwho + .field { margin-top: 14px; } .cwho > .pcwho { margin-top: 12px; }
  .pcwho .field { margin: 0; } .pcwho + .blnote { margin-top: 12px; } .sect .pcm { align-self: center; }
`;
