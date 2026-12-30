/* A frame that holds other cards: Home Assistant's own, installed ones, stacks and Curio's. The frame itself can't be seen.
   Every card stands in Home Assistant's own hui-card, which gives it Synlighed, new states and a message when a card is missing.
   What the frame knows about a card (its width, who sees it) stands beside the card's settings, never in them: many cards' editors
   refuse a setting they don't know. */
import { LitElement, css, html, nothing } from 'lit';
import type { HomeAssistant, Who } from './types';
import { sees, type Viewer } from './viewer';

export interface CardIn { type: string; [k: string]: unknown }
export interface Held extends Who { card: CardIn; /** half as wide as the frame */ half?: boolean }
export interface FrameConfig extends Who { type: string; mode: 'cards'; cards?: Held[] }

export const FRAME_KEYS = new Set(['reveal', 'type', 'mode', 'cards', 'for', 'not_for', 'view_layout', 'grid_options', 'layout_options', 'visibility', 'card_mod']);
export const isFrame = (c: unknown): c is FrameConfig => (c as { mode?: string } | undefined)?.mode === 'cards';
/** the cards in it. One written straight into the list, as in Home Assistant's stacks, counts too */
export const heldIn = (c: { cards?: unknown }): Held[] => (Array.isArray(c.cards) ? c.cards : []).flatMap((x): Held[] => (x?.card && typeof x.card === 'object' ? [x] : typeof x?.type === 'string' ? [{ card: x }] : []));

interface HuiCard extends HTMLElement { hass?: HomeAssistant; config?: CardIn; preview: boolean; load(): void; getCardSize?(): number | Promise<number> }

/** older pages may not have loaded it yet: a stack brings it along */
const hasHui = () => !!customElements.get('hui-card');
const bringHui = () => { (window as any).loadCardHelpers?.().then((h: any) => h.createCardElement({ type: 'vertical-stack', cards: [] })).catch(() => { /* the frame stays empty */ }); return customElements.whenDefined('hui-card'); };

export class CurioFrame extends LitElement {
  static properties = { note: { attribute: false } };
  /** said when there is nothing in it */
  note = '';
  /** called when a card in it comes or goes by itself */
  changed?: () => void;
  private _in: { card: CardIn; half: boolean; el: HuiCard }[] = [];
  private _giving = false;
  private _waits = false;

  /** the cards and the house as they are now. It is a call and not a property because the frame also works while it is not on the
      page: a card that is put away still has to know whether there is anything in it to see */
  give(held: Held[], hass: HomeAssistant, preview: boolean) {
    if (!hasHui()) { if (!this._waits) { this._waits = true; bringHui().then(() => { this._waits = false; this.changed?.(); }); } return; }
    this._giving = true;
    if (held.length !== this._in.length || held.some((h, i) => h.card !== this._in[i].card || !!h.half !== this._in[i].half)) {
      const old = [...this._in];
      const take = (fits: (o: { card: CardIn }) => boolean) => { const i = old.findIndex(fits); return i < 0 ? undefined : old.splice(i, 1)[0].el; };
      // a card that only moved keeps its element, and so does one whose settings changed, so nothing starts over
      const kept = held.map(({ card }) => { const s = JSON.stringify(card); return take((o) => JSON.stringify(o.card) === s); });
      this._in = held.map(({ card, half }, i) => {
        const el = kept[i] ?? take((o) => o === this._in[i] && o.card.type === card.type) ?? this._make(card, hass, preview);
        if (!kept[i] && el.config !== card) el.config = card;
        el.classList.toggle('half', !!half);
        return { card, half: !!half, el };
      });
      this.requestUpdate();
    }
    for (const { el } of this._in) { if (el.preview !== preview) el.preview = preview; if (el.hass !== hass) el.hass = hass; }
    this._giving = false;
  }
  private _make(card: CardIn, hass: HomeAssistant, preview: boolean): HuiCard {
    const el = document.createElement('hui-card') as HuiCard;
    el.hass = hass; el.preview = preview; el.config = card; el.load();
    // the card around the frame tells the dashboard, so nobody else needs to hear it
    el.addEventListener('card-visibility-changed', (e) => { e.stopPropagation(); if (!this._giving) this.changed?.(); });
    return el;
  }

  /** there is nothing in it to see right now */
  get bare() { return this._in.every((x) => x.el.hidden); }
  /** two halves stand beside each other */
  async size(): Promise<number> {
    const l = await Promise.all(this._in.filter((x) => !x.el.hidden).map(async (x) => ((await x.el.getCardSize?.()) ?? 1) * (x.half ? 0.5 : 1)));
    return Math.max(1, Math.ceil(l.reduce((a, b) => a + b, 0)));
  }

  protected render() { return html`${this._in.map((x) => x.el)}${!this._in.length && this.note ? html`<div class="note">${this.note}</div>` : nothing}`; }

  static styles = css`
    :host { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--vertical-stack-card-gap, var(--stack-card-gap, 8px)); }
    /* the card takes the place of its frame, as in Home Assistant's own stacks, so two halves become equally tall */
    hui-card { display: contents; } hui-card > * { grid-column: span 2; min-width: 0; } hui-card.half > * { grid-column: span 1; }
    .note { grid-column: span 2; padding: 22px 16px; border-radius: 14px; border: 1px dashed color-mix(in srgb, var(--primary-text-color) 25%, transparent); text-align: center;
      font: 400 13px/1.45 var(--ha-font-family-body, Roboto, sans-serif); color: var(--secondary-text-color); }
  `;
}
if (!customElements.get('curio-frame')) customElements.define('curio-frame', CurioFrame);
