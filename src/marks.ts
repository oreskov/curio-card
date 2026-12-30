/* While the dashboard is being edited: the mark on a card with a name says what kind it is, whether it starts hidden and what shows it,
   and the cards that belong together light up with their buttons when one of them is pointed at. */
import { css, html, nothing, unsafeCSS } from 'lit';
import { cardKind } from './editor/kinds';
import { leadsTo, onPages, type LeadOn } from './editor/pages';
import { RECIPES } from './editor/recipes';
import { translator, type Translator } from './i18n';
import { leadsIn } from './leads';
import { fullName, idOf, isHere, revealOf, sameName } from './reveal';
import type { HomeAssistant } from './types';

/* ---------------- the mark ---------------- */
const iconOf = (c: object) => { const k = cardKind(c as { mode?: string }); return RECIPES.find((r) => r.id === k)?.icon ?? 'mdi:card-outline'; };
const KIND_WORD: Record<string, string> = { card: 'rv_a_card', separator: 'rv_a_sep', welcome: 'r_welcome', messages: 'r_messages' };
/** what shows it: the kind of thing before its name, which is left out where there is no room, and the name */
interface Said { kind: string; name: string }
function says({ lead: l, where }: LeadOn, t: Translator): Said {
  const name = l.what === 'none' ? t(KIND_WORD[l.kind ?? ''] ?? 'rv_a_other') : l.what === 'button' ? t('rv_a_btn').replace('{n}', l.by) : l.by;
  const kind = l.what === 'menu' ? 'rv_k_menu' : l.what !== 'card' ? '' : l.kind === 'separator' ? 'rv_k_sep' : 'rv_k_card';
  return { kind: kind && `${t(kind)} `, name: where ? t('rv_by_at').replace('{n}', name).replace('{page}', where) : name };
}
/** the widths a mark can need for the kinds to be told. One letter of it takes about 6 px */
const ROOM = [200, 240, 280, 320, 360, 400, 450, 500, 560, 620, 700]; const LETTER = 6;
const roomFor = (all: number, by: number) => { const px = Math.max(all * LETTER + 50, (by * LETTER) / 0.6); return ROOM.find((w) => w >= px) ?? ROOM[ROOM.length - 1]; };

/** cls: how the card stands on the dashboard, see the styles */
export function markOf(hass: HomeAssistant, config: object, cls: string) {
  const r = revealOf(config)!; const t = translator(hass.locale?.language ?? hass.language ?? 'en');
  const { leads, sure, start } = leadsTo(hass, r);
  // cards that share a name are out together, so one that starts hidden is still there when another of them is
  const hid = r.start === 'hidden' && !start; const shows = leads.filter((x) => !x.lead.hide);
  const by = [...new Map((shows.length ? shows : hid ? [] : leads).map((x) => says(x, t)).map((x) => [x.kind + x.name, x])).values()];
  const one = (x: Said) => html`${x.kind ? html`<i class="k">${x.kind}</i>` : nothing}${x.name}`; const and = ` ${t('wc_and')} `;
  // two of different kinds can have the same name, and without the kinds it is said once
  const list = by.length < 2 ? by.map(one) : by.length > 2 ? html`${one(by[0])}${t('rv_by_more').replace('{a}', '').replace('{n}', String(by.length - 1))}` : by[0].name === by[1].name ? html`${one(by[0])}<i class="k">${and}${by[1].kind}${by[1].name}</i>` : html`${one(by[0])}${and}${one(by[1])}`;
  const [front, back] = t(shows.length ? 'rv_by' : 'rv_by_hide').split('{n}'); const none = hid && !by.length && sure;
  const name = fullName(r); const long = `${front}${by.slice(0, 2).map((x) => x.kind + x.name).join(and)}${back}`.length;
  return html`<div class="rvbox ${cls}"><div class="rvtag r${roomFor(name.length + (hid ? t('rv_tag_hid').length + 3 : 0) + long, long)}"><ha-icon .icon=${iconOf(config)}></ha-icon><b>${name}</b>${
    hid ? html`<span class="hid"><i>&nbsp;· ${t('rv_tag_hid')}</i><ha-icon icon="mdi:eye-off-outline"></ha-icon></span>` : nothing}${
    by.length ? html`<span class="by">&nbsp;· <i>${front}</i><i class="s">${t('rv_by_s').split('{n}')[0]}</i>${list}${back}</span>` : none ? html`<span class="none"><ha-icon icon="mdi:alert-outline"></ha-icon>${t('rv_by_none')}</span>` : nothing}</div></div>`;
}

export const markCss = css`
  .rvbox { position: absolute; inset: auto 6px 6px 18px; z-index: 3; container-type: inline-size; pointer-events: none; }
  .rvbox:is(.ln, .nb) { inset: auto 0 1px; }
  .rvtag { display: flex; align-items: center; box-sizing: border-box; width: fit-content; max-width: 100%; height: 19px; padding: 0 9px; border-radius: 99px; overflow: hidden;
    font: 400 11px/19px var(--ha-font-family-body, Roboto, sans-serif); white-space: nowrap; color: #1a0f07; background: #ee9b5d; }
  .rvtag ha-icon { flex: none; display: flex; --mdc-icon-size: 13px; } .rvtag > ha-icon { margin: 0 5px 0 -3px; }
  .rvtag :is(b, .by) { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; } .rvtag b { flex-shrink: 4; font-weight: 600; } .rvtag .by { max-width: 60cqw; } .rvtag i { font-style: normal; }
  .rvtag .hid { flex: none; display: flex; } .rvtag .hid ha-icon { display: none; margin-left: 5px; } .rvtag .s { display: none; }
  .rvtag .none { flex: none; display: flex; align-items: center; gap: 4px; margin: 0 -9px 0 8px; padding: 0 9px 0 7px; color: #ffc89c; background: #3a2114; }
  /* on a narrow card "starts hidden" becomes an eye, and then who shows it is the one thing that is left */
  @container (max-width: 270px) { .rvtag .hid i { display: none; } .rvtag .hid ha-icon { display: flex; } }
  @container (max-width: 180px) { .rvtag .hid, .rvtag .by i { display: none; } .rvtag .by .s { display: inline; } }
  /* what kind of thing shows it is told where it has room */
  ${unsafeCSS(ROOM.map((w) => `@container (max-width: ${w - 1}px) { .rvtag.r${w} .k { display: none; } }`).join('\n  '))}
  :host([together]) { outline: 2px solid #ee9b5d; outline-offset: 1px; border-radius: 14px; box-shadow: 0 0 0 4px rgb(238 155 93 / 0.14), 0 0 22px 4px rgb(238 155 93 / 0.28); }
`;
/* ---------------- what belongs together ---------------- */
interface Marked extends HTMLElement { _config?: object; requestUpdate(): void }
const cards = new Set<Marked>();
const placeOf = (c: Marked) => idOf(revealOf(c._config)); const nameOf = (c: Marked) => sameName(revealOf(c._config)?.name);
const known = new WeakMap<object, string[]>();
/** the names the buttons on a card lead to. A Curio card in a frame answers for its own */
function namesOn(c: Marked): string[] {
  const cfg = c._config; if (!cfg) return [];
  let l = known.get(cfg); if (!l) known.set(cfg, (l = leadsIn([cfg]).filter((x) => isHere(x) && (cardKind(cfg as { mode?: string }) !== 'cards' || !x.kind)).map((x) => x.card)));
  return l;
}
function buttonsOn(c: Marked): Element[] {
  const l: Element[] = [];
  const look = (r: ParentNode) => r.querySelectorAll('*').forEach((e) => { if (e.hasAttribute('data-leads')) l.push(e); if (e.shadowRoot && e.localName.startsWith('curio-')) look(e.shadowRoot); });
  if (c.shadowRoot) look(c.shadowRoot);
  return l;
}
function light(at?: Marked) {
  const own = at && nameOf(at); const names = new Set(own ? [own] : at ? namesOn(at) : []);
  for (const c of cards) {
    let told = false;
    for (const b of buttonsOn(c)) { const on = b.getAttribute('data-leads')!.split('|').some((n) => names.has(n)); b.toggleAttribute('together', on); told ||= on && b.getClientRects().length > 0; }
    // where the button can't be seen right now, or it is a tap on the card itself, the whole card tells it
    c.toggleAttribute('together', (own ? placeOf(c) === placeOf(at!) : names.has(nameOf(c))) || (!told && c !== at && namesOn(c).some((n) => names.has(n))));
  }
}

/* Home Assistant makes a card that is being edited inert and lays a veil over the one that is pointed at, so the card hears nothing itself.
   Its place is compared with the pointer's, and what is pointed at must be the dashboard and not a dialog in front of it. */
const above = (e: Node): Node | null => (e as Element).assignedSlot ?? e.parentNode ?? (e as ShadowRoot).host ?? null;
function infront(c: Marked, path: EventTarget[]) {
  const mine = new Set<EventTarget>(); for (let e: Node | null = c; e; e = above(e)) mine.add(e);
  const both = path.find((e) => mine.has(e) && e instanceof Element) as Element | undefined;
  return !!both && /^(hui|curio)-/.test(both.localName) && both.localName !== 'hui-root';
}
let was: Marked | undefined; let wait: ReturnType<typeof setTimeout> | undefined;
function point(e: PointerEvent) {
  const size = (r: DOMRect) => r.width * r.height; const path = e.composedPath();
  const at = [...cards].map((c) => ({ c, r: c.getBoundingClientRect() })).filter(({ r }) => size(r) && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)
    .sort((a, b) => size(a.r) - size(b.r)).find(({ c }) => infront(c, path))?.c;
  if (at === was) return;
  // a moment's wait, so nothing flickers when the pointer is only passing
  was = at; clearTimeout(wait); wait = setTimeout(() => light(at), 90);
}
const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') point(e); };
const touch = (e: PointerEvent) => { if (e.pointerType !== 'mouse') point(e); };

let deaf: (() => void) | undefined;
/** a card is on a dashboard that is being edited, or no longer is. Nothing here is awake before that */
export function editing(c: Marked, hass: HomeAssistant | undefined, on: boolean) {
  if (on === cards.has(c)) return;
  if (on && hass) cards.add(c);
  else {
    cards.delete(c); c.removeAttribute('together'); buttonsOn(c).forEach((b) => b.removeAttribute('together'));
    if (was === c) { was = undefined; clearTimeout(wait); light(); }
  }
  if (cards.size && !deaf) {
    const opt = { capture: true, passive: true }; const stop = onPages(hass!, () => cards.forEach((x) => { if (nameOf(x)) x.requestUpdate(); }));
    window.addEventListener('pointermove', move, opt); window.addEventListener('pointerdown', touch, opt);
    deaf = () => { stop(); window.removeEventListener('pointermove', move, opt); window.removeEventListener('pointerdown', touch, opt); };
  } else if (!cards.size && deaf) { deaf(); deaf = undefined; }
}
