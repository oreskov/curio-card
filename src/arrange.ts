/* The card in the editor's preview: a bar above it to see it as on a phone, a tablet or full width.
   Where the buttons sit is set in the editor (Knapperne på kortet), not on the card. */
import { html } from 'lit';
import { I } from './render/icons';
import type { Translator } from './i18n';
import type { Screen } from './screen';

export type PreviewWidth = 'full' | 't' | 'm';
/** shared by every preview card, so a new card in the preview keeps the choice */
export const PV: { w: PreviewWidth; on: Set<() => void>; set(w: PreviewWidth): void } = {
  w: ((() => { try { return localStorage.getItem('curio-card-pv-w'); } catch { return null; } })() as PreviewWidth) || 'full',
  /** those who want to know when the editor changes the width */
  on: new Set<() => void>(),
  set(w: PreviewWidth) { PV.w = w; try { localStorage.setItem('curio-card-pv-w', w); } catch { /* private mode */ } PV.on.forEach((f) => f()); },
};
/** the preview's width stands for the kind of screen it shows */
export const pvScreen = (): Screen => (PV.w === 'm' ? 'phone' : PV.w === 't' ? 'tablet' : 'desktop');
export const pvShow = (s: Screen) => PV.set(s === 'phone' ? 'm' : s === 'tablet' ? 't' : 'full');

/** Is the card the preview in the card editor's dialog? Home Assistant also sets preview on every card while the
   dashboard is being edited, so that can't tell; the dialog around the card can. */
export function inPreview(el: HTMLElement & { __curioPreview?: boolean }): boolean {
  if (el.__curioPreview) return true;
  let n: Node | null = el;
  for (let i = 0; i < 14 && n; i++) {
    const tag = (n as Element).tagName?.toLowerCase() ?? '';
    if (tag === 'hui-dialog-edit-card' || tag === 'hui-card-preview') return true;
    // a card in a frame is a preview when the frame is, however deep it stands
    if (tag === 'curio-frame') i = 0;
    n = (n as Element).parentNode ?? ((n as ShadowRoot).host as Node | undefined) ?? null;
    if (n instanceof ShadowRoot) n = n.host;
  }
  return false;
}

/** is it inside one of these, at any depth? */
export function within(el: Element, tag: string): boolean {
  for (let n: Element | null = el.parentElement ?? (el.getRootNode() as ShadowRoot).host ?? null; n; n = n.parentElement ?? (n.getRootNode() as ShadowRoot).host ?? null) if (n.localName === tag) return true;
  return false;
}

export function previewBar(t: Translator, refresh: () => void) {
  const w = (v: PreviewWidth, icon: unknown, label: string) => html`<button class=${PV.w === v ? 'on' : ''} title=${label} aria-label=${label} aria-pressed=${PV.w === v}
    @click=${() => { PV.set(v); refresh(); }}>${icon}</button>`;
  return html`<div class="pvbar" @pointerdown=${(e: Event) => e.stopPropagation()}>
    <div class="pvseg">${w('m', I.phone, `${t('pv_m')} · 360 px`)}${w('t', I.tablet, `${t('pv_t')} · 768 px`)}${w('full', I.monitor, t('pv_full'))}</div>
  </div>`;
}
