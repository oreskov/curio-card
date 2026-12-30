/* The page of a frame with other cards: the list, the picker, and the other card's own editor inside ours, with a way back. */
import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import type { HomeAssistant, Who } from '../types';
import type { Translator } from '../i18n';
import type { CardIn, Held } from '../frame';
import { I } from '../render/icons';
import { aboutCard, cardTypes, copiedInHa, freshCard, typeOf, type CardType } from './ha-cards';
import { fold, rank, type Hay } from './search';

/** at: the card whose editor is open. key: a new one makes its editor start over. gone: what Undo brings back */
export interface CardsState { at?: number; pick?: boolean; q?: string; code?: boolean; can?: boolean; bad?: boolean; busy?: string; key?: number; gone?: { was: Held[]; name: string } }
export interface CardsHost {
  hass?: HomeAssistant; lovelace?: unknown; t: Translator; list: Held[]; put(l: Held[]): void; s: CardsState; up(): void; root(): ParentNode;
  /** "Hvem ser kortet?", the mark on a row, and the name of the one in "Se som" when a card is not for them */
  who(w: Who, set: (w: Who) => void): unknown; mark(w: Who): unknown; unseen(w: Who): string | undefined;
  copy(id: string, held: Held, label: string): unknown; pasteUnder(i: number): unknown; clipBar(): unknown;
}

const EDITOR = 'hui-card-element-editor';
/** without what says nothing */
const tidy = ({ card, half, ...w }: Held): Held => ({ ...(half ? { half } : {}), ...(w.for ? { for: w.for } : {}), ...(w.not_for?.length ? { not_for: w.not_for } : {}), card });

export function cardsPage(h: CardsHost) {
  const { s, t, list, up, hass } = h;
  // the page changes in place, so what was scrolled to may be far from the new top
  const see = () => setTimeout(() => h.root().querySelector('.oc-bar, .oc-top')?.scrollIntoView({ block: 'nearest' }), 60);
  const put = (l: Held[]) => { s.gone = undefined; h.put(l); };
  const upd = (i: number, p: Partial<Held>) => put(list.map((x, j) => (j === i ? tidy({ ...x, ...p }) : x)));
  const open = (i: number) => { Object.assign(s, { at: i, pick: false, code: false, can: true, bad: false, busy: undefined, gone: undefined, key: (s.key ?? 0) + 1 }); up(); see(); };
  const home = () => { Object.assign(s, { at: undefined, pick: false, q: '', busy: undefined }); up(); see(); };
  const bar = (label: string, more: unknown = nothing) => html`<div class="oc-bar"><button class="oc-back" @click=${home}>${I.chev}<span>${t('fr_back')}</span></button><b>${label}</b>${more}</div>`;

  const cur = s.at === undefined ? undefined : list[s.at];
  if (cur) return opened(h, s.at!, cur, upd, bar);
  if (s.pick) return picker(h, bar, (card) => { put([...list, { card }]); open(list.length); });

  const move = (i: number, d: number) => { const l = [...list]; l.splice(i + d, 0, ...l.splice(i, 1)); put(l); };
  const row = (x: Held, i: number) => {
    const k = typeOf(hass, x.card.type); const what = aboutCard(t, hass, x.card); const up1 = t('sn_up'); const down = t('sn_down'); const del = t('ed_remove');
    return html`<div class="erow oc-row">
      <button class="oc-open" aria-label="${t('fr_edit').replace('{n}', k.name)}" @click=${() => open(i)}><span class="eico" style="color:${k.color}"><ha-icon .icon=${k.icon}></ha-icon></span><span class="einfo"><b>${k.name}</b>${what && what !== k.name ? html`<small>${what}</small>` : nothing}</span>${h.mark(x)}${I.chev}</button>
      <div class="oc-tools"><button class="oc-w ${x.half ? 'on' : ''}" title=${t('fr_w_d')} aria-label="${t('fr_w')}: ${t(x.half ? 'fr_half' : 'fr_full')}" @click=${() => upd(i, { half: !x.half })}><i></i>${t(x.half ? 'fr_half_s' : 'fr_full_s')}</button>
        <div class="tools"><button title=${up1} aria-label=${up1} ?disabled=${i === 0} @click=${() => move(i, -1)}>${I.up}</button><button title=${down} aria-label=${down} ?disabled=${i === list.length - 1} @click=${() => move(i, 1)}>${I.down}</button>
          ${h.pasteUnder(i)}${h.copy(`fr-${i}`, x, what && what !== k.name ? `${k.name} · ${what}` : k.name)}
          <button title=${del} aria-label=${del} @click=${() => { put(list.filter((_, j) => j !== i)); s.gone = { was: list, name: k.name }; up(); }}>${I.x}</button></div></div></div>`;
  };
  return html`<h3 class="oc-top">${t('fr_t')}</h3><p class="hint">${t(list.length ? 'fr_d' : 'fr_d0')}</p>
    <div class="elist">${list.map(row)}</div>
    ${s.gone ? html`<div class="undo">${I.undo}<span>${t('fr_gone').replace('{n}', s.gone.name)}</span><button @click=${() => put(s.gone!.was)}>${t('ed_rcp_undo')}</button><button class="x" aria-label=${t('ed_rcp_hide')} @click=${() => { s.gone = undefined; up(); }}>${I.x}</button></div>` : nothing}
    ${h.clipBar()}
    <button class="oc-add" @click=${() => { Object.assign(s, { pick: true, gone: undefined }); up(); see(); }}>${I.plus}${t('fr_add')}</button>`;
}

type Bar = (label: string, more?: unknown) => unknown;

function opened(h: CardsHost, i: number, cur: Held, upd: (i: number, p: Partial<Held>) => void, bar: Bar) {
  const { s, t, up } = h; const k = typeOf(h.hass, cur.card.type); const hui = !!customElements.get(EDITOR); const not = h.unseen(cur);
  const flip = () => (h.root().querySelector(EDITOR) as unknown as { toggleMode(): void } | null)?.toggleMode();
  // both events must stop here: Home Assistant's dialog around us listens for the same names and would take them for ours
  const heard = (e: CustomEvent) => { e.stopPropagation(); const can = e.detail.guiModeAvailable !== false; if (can !== s.can) { s.can = can; up(); } };
  const set = (e: CustomEvent) => { heard(e); const { config, error } = e.detail; if (!error && config?.type && JSON.stringify(config) !== JSON.stringify(cur.card)) upd(i, { card: config }); };
  const mode = (e: CustomEvent) => { heard(e); s.code = !e.detail.guiMode; up(); };
  return html`${bar(k.name, hui && s.can ? html`<button class="oc-code" @click=${flip}>${t(s.code ? 'fr_gui' : 'fr_code')}</button>` : nothing)}
    ${h.who(cur, (w) => upd(i, { for: w.for, not_for: w.not_for }))}${not ? html`<p class="hint">${t('fr_unseen').replace('{n}', not)}</p>` : nothing}
    <div class="field"><label>${t('fr_w')}</label><div class="segx">${[false, true].map((v) => html`<button class=${!!cur.half === v ? 'on' : ''} aria-pressed=${!!cur.half === v} @click=${() => upd(i, { half: v })}>${t(v ? 'fr_half' : 'fr_full')}</button>`)}</div></div>
    <div class="oc-own"><span>${t(k.part === 'own' ? 'fr_ed_own' : 'fr_ed_ha')}</span></div>
    ${keyed(s.key, hui ? html`<hui-card-element-editor .hass=${h.hass} .lovelace=${h.lovelace} .value=${cur.card} @config-changed=${set} @GUImode-changed=${mode}></hui-card-element-editor>` : plain(h, cur, (card) => upd(i, { card })))}`;
}

/** should Home Assistant's editor one day be gone or have another name, the card can still be changed as text */
function plain({ s, t, up }: CardsHost, cur: Held, set: (c: CardIn) => void) {
  const read = (e: Event) => { let c: any; try { c = JSON.parse((e.target as HTMLTextAreaElement).value); } catch { /* said below */ } s.bad = typeof c?.type !== 'string'; if (s.bad) up(); else set(c); };
  return html`<p class="hint">${t('fr_plain')}</p><textarea class="txt wide oc-json" spellcheck="false" aria-label=${t('fr_code')} .value=${JSON.stringify(cur.card, null, 2)} @change=${read}></textarea>${s.bad ? html`<p class="hint warn">${t('fr_bad')}</p>` : nothing}`;
}

function picker(h: CardsHost, bar: Bar, add: (c: CardIn) => void) {
  const { s, t, hass, up } = h; const q = (s.q ?? '').trim(); const all = cardTypes(hass);
  const hits = q ? rank(all, (k): Hay => ({ n: fold(k.name), id: fold(k.type), x: fold(k.about) }), q) : all;
  const pick = async (type: string) => {
    if (!hass || s.busy) return;
    s.busy = type; up(); const c = await freshCard(hass, type);
    // someone who went back in the meantime didn't want it after all
    if (s.busy === type && s.pick) { s.busy = undefined; add(c); }
  };
  const one = (k: CardType) => html`<button class="rcp ${s.busy === k.type ? 'on' : ''}" data-t=${k.type} style="--rc:${k.color}" ?disabled=${!!s.busy} @click=${() => pick(k.type)}><div class="ri"><ha-icon .icon=${k.icon}></ha-icon></div><b>${k.name}</b><span>${k.about}</span></button>`;
  const part = (title: string, p: CardType['part']) => { const l = hits.filter((k) => k.part === p); return l.length ? html`<div class="rcat">${title}</div><div class="recipes oc-types">${l.map(one)}</div>` : nothing; };
  const ha = q ? undefined : copiedInHa(); const hk = ha && typeOf(hass, ha.type);
  return html`${bar(t('fr_add'))}
    <label class="oc-q">${I.search}<input type="search" placeholder=${t('fr_find')} aria-label=${t('fr_find')} .value=${s.q ?? ''} @input=${(e: Event) => { s.q = (e.target as HTMLInputElement).value; up(); }} /></label>
    ${ha ? html`<div class="clipbar"><span class="ci">${I.clip}</span><div class="cinfo"><small>${t('fr_ha_clip')}</small><b>${[hk!.name, aboutCard(t, hass, ha)].filter((x, n, l) => x && l.indexOf(x) === n).join(' · ')}</b></div><button class="cpaste" @click=${() => add(ha)}>${t('clip_paste')}</button></div>` : nothing}
    ${hits.length ? html`${part(t('fr_own'), 'own')}${part('Home Assistant', 'ha')}${part(t('fr_energy'), 'energy')}` : html`<p class="hint">${t('fr_nofind').replace('{n}', q)}</p>`}`;
}

export const cardsCss = css`
  .oc-row { flex-wrap: wrap; gap: 4px 8px; padding: 6px 8px 6px 4px; } .oc-open { flex: 1 1 170px; min-width: 0; display: flex; align-items: center; gap: 10px; text-align: left; padding: 4px 6px; border-radius: 9px; min-height: 40px; } .oc-open:hover { background: var(--s2); }
  .oc-open > svg { width: 16px; height: 16px; flex: none; color: var(--t2); transform: rotate(-90deg); } .oc-open .einfo b { font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-left: 2px; }
  .oc-tools { display: flex; align-items: center; gap: 6px; margin-left: auto; } .oc-w { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 9px; border-radius: 8px; font-size: 12px; color: var(--t2); border: 1px solid var(--b1); min-width: 62px; } .oc-w:hover { color: var(--t1); background: var(--s2); }
  .oc-w i { width: 14px; height: 9px; border-radius: 2.5px; border: 1.5px solid currentColor; background: currentColor; background-clip: padding-box; } .oc-w.on i { background: linear-gradient(90deg, currentColor 50%, transparent 50%); } .oc-w.on { color: var(--acc); border-color: color-mix(in srgb, var(--acc) 40%, transparent); }
  .oc-add { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 48px; margin: 10px 0 16px; border-radius: 12px; font-size: 13.5px; font-weight: 500; color: var(--acc); border: 1px dashed color-mix(in srgb, var(--acc) 50%, transparent); } .oc-add svg { width: 19px; height: 19px; } .oc-add:hover { background: color-mix(in srgb, var(--acc) 8%, transparent); }
  .oc-bar { display: flex; align-items: center; gap: 10px; margin: 6px 0 14px; } .oc-bar, .oc-top { scroll-margin-top: 14px; } .oc-bar > b { flex: 1; min-width: 0; font-size: 15px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .oc-back, .oc-code { display: inline-flex; align-items: center; gap: 4px; min-height: 36px; padding: 0 12px 0 8px; border-radius: 10px; font-size: 12.5px; background: var(--s2); border: 1px solid var(--b1); } .oc-code { padding: 0 12px; } .oc-back:hover, .oc-code:hover { border-color: var(--acc); } .oc-back svg { width: 16px; height: 16px; transform: rotate(90deg); color: var(--acc); }
  .oc-own { display: flex; align-items: center; gap: 10px; margin: 20px 0 12px; font-size: 11.5px; color: var(--t2); } .oc-own::before, .oc-own::after { content: ''; flex: 1; height: 1px; background: var(--b1); } .oc-own::before { max-width: 14px; }
  .oc-q { display: flex; align-items: center; gap: 9px; margin-bottom: 16px; padding: 0 12px; border-radius: 12px; border: 1px solid var(--b1); background: var(--s1); } .oc-q:focus-within { border-color: var(--acc); } .oc-q svg { width: 16px; height: 16px; color: var(--t2); flex: none; } .oc-q input { flex: 1; min-width: 0; height: 42px; border: 0; outline: 0; background: none; color: inherit; font: inherit; font-size: 14px; }
  .oc-json { min-height: 220px; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12.5px; line-height: 1.5; resize: vertical; }
  .oc-types .rcp { display: flex; flex-direction: column; align-items: flex-start; }
  .oc-seen { margin: 14px 0 18px; }
  :is(.oc-open, .oc-w, .oc-add, .oc-back, .oc-code, .oc-row .tools button):focus-visible { outline: 2px solid var(--acc); outline-offset: 1px; }
`;
