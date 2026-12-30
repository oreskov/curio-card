import { ledBy } from '../leads';
import { litOf, tellsCard } from '../reveal';
import { cssColor } from '../engine/color';
import { resolveAction, tipOf } from '../engine/action';
import { turnedOn } from '../engine/target';
/* Your own buttons: a row of icon buttons on an item. A button can run an action,
   or open the choices of another entity right in the card. */
import { html, nothing } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { CustomButton, Item } from '../types';
import { interact } from '../interact';
import { met } from '../engine/filter';
import type { RenderCtx } from './item';
import { lookCls, lookOf, offNow, orderOf, selOptions, devNumberOverlay, numInfo, numText } from './item';
import { deviceButtons, numberButtons, switchButtons } from './device';

/** a colour name from Home Assistant, the card's accent, or any css colour */
export const buttonColor = cssColor;

/** the buttons an item gets: its own list, or the card's */
export function buttonsFor(ctx: RenderCtx, it: Item): CustomButton[] {
  if (it.row.hide_buttons) return [];
  const list = Array.isArray(it.row.buttons) ? it.row.buttons : ctx.cfg.buttons ?? [];
  return list.filter((b) => !!b && met(b.show_if, it.id, it.so, ctx.hass));
}

/** a light stand-in for another entity, so its choices can open inside this item */
function choiceItem(ctx: RenderCtx, it: Item, b: CustomButton, i: number): Item | null {
  const so = b.entity ? ctx.hass.states[b.entity] : undefined;
  if (!b.entity || !so) return null;
  const domain = b.entity.split('.')[0];
  if (domain !== 'select' && domain !== 'input_select') return null;
  return { key: `${it.key}|b${i}`, id: b.entity, row: { entity: b.entity }, so, domain, kind: 'select', name: so.attributes.friendly_name ?? b.entity, value: so.state, unit: '', sub: '',
    active: true, unavailable: so.state === 'unavailable', color: buttonColor(b.color) || 'var(--cc-acc)', heat: 0.5, attention: false,
    options: Array.isArray(so.attributes.options) ? so.attributes.options.map(String) : undefined } as Item;
}

/** the key a button has in buttons_order, and the group it falls back to */
export const buttonKey = (b: CustomButton, src: CustomButton[]): [string, string | undefined] => (b._dev ? [`dev:${b._dev}`, 'devices'] : [`btn:${src.indexOf(b)}`, undefined]);

/** the row of own buttons. also: a button of the card's own that stands in the same row, before or after them */
export function ownButtons(ctx: RenderCtx, it: Item, place: 'tile' | 'row' | 'cell', only?: (key: string, group?: string) => boolean, also?: { el: unknown; first: boolean }) {
  if (ctx.layout === 'chips' || it.unavailable) return nothing;
  const own = buttonsFor(ctx, it);
  const src = Array.isArray(it.row.buttons) ? it.row.buttons : ctx.cfg.buttons ?? [];
  const all = it.row.hide_buttons ? own : [...own, ...deviceButtons(ctx.hass, it, !!ctx.cfg.device_controls), ...switchButtons(ctx.hass, it, !!ctx.cfg.device_controls), ...numberButtons(ctx.hass, it)];
  // hidden with button_look, always or right now, or not in the part of the line being drawn
  const list = all.filter((b) => litOf(b.tap_action) !== 'closed' && !offNow(ctx, it, lookOf(ctx, it, buttonKey(b, src)[0])) && (!only || only(...buttonKey(b, src))));
  if (!list.length && !also) return nothing;
  const names = ctx.cfg.button_names ?? 'auto';
  const tip = (b: CustomButton) => tipOf(ctx.hass, ctx.t, b.tap_action && resolveAction(ctx.hass, it.id, b.tap_action), b.entity);
  const showName = names === 'always' || (names === 'auto' && place === 'tile');
  const choices: Item[] = [];
  const row = html`<div class="obtns p-${place}" @click=${(e: Event) => e.stopPropagation()} @pointerdown=${(e: Event) => e.stopPropagation()}>
    ${also?.first ? also.el : nothing}${list.map((b) => {
      // the place in the whole row, not in this part of it, so a split row doesn't light two buttons at once
      const i = all.indexOf(b);
      const other = choiceItem(ctx, it, b, i);
      if (other) choices.push(other);
      const so = other?.so ?? (b._dev ? ctx.hass.states[b._dev] : undefined);
      const look = lookOf(ctx, it, buttonKey(b, src)[0]);
      const label = look?.name || b.name || (so?.attributes.friendly_name as string) || '';
      // its own look wins over the card's button_names: text only always shows the name
      const named = look?.show === 'text' || look?.show === 'both' ? !!label : look?.show === 'icon' ? false : showName && !!label;
      const dead = ((!!b.entity || !!b._dev) && (!so || so.state === 'unavailable')) || (!other && !b._dev && litOf(b.tap_action) === 'gone');
      // a button without a colour of its own takes the one chosen for all the buttons
      const shared = ctx.cfg.buttons_color; const col = buttonColor(b.color) || (shared && shared !== 'auto' && shared !== 'neutral' ? buttonColor(shared) : '');
      const act = other ? undefined : litOf(b.tap_action); const says = act && tellsCard(b.tap_action);
      // what the tap turns on and off tells the button whether it is lit
      const by = other || act ? undefined : turnedOn(ctx.hass, b.tap_action, it.id);
      const open = other ? ctx.selOpen(other) : act ? act === 'on' : !!by?.on;
      const lit = !by && !act && ctx.flash(`${it.key}|b${i}`);
      const ord = b._dev ? orderOf(ctx, it, `dev:${b._dev}`, 'devices') : orderOf(ctx, it, `btn:${src.indexOf(b)}`);
      const st: Record<string, string> = {};
      if (col) st['--bc'] = col;
      if (ord) st.order = ord;
      if (b._num) {
        // a number of the device: its name and value; a tap lays its slider over the item
        const n = numInfo(so);
        const k = `${it.key}:dn:${b._dev}`;
        const on = ctx.ctlOpen(k);
        // numbers seldom have icons of their own, so the name stays unless the button is set to icon only
        const nNamed = look?.show === 'icon' ? false : !!label;
        return html`<button class="ob dn ${nNamed ? 'named' : ''} ${lookCls(look?.show)} ${col ? 'col' : ''} ${on ? 'open' : ''}" ?disabled=${dead || !n}
          title=${label} aria-label=${label} aria-expanded=${on ? 'true' : 'false'} data-k=${buttonKey(b, src)[0]} style=${col || ord ? styleMap(st) : nothing}
          @click=${(e: Event) => { e.stopPropagation(); ctx.setCtl(on ? null : k); }}>
          ${look?.show === 'text' && label ? nothing : look?.icon ? html`<ha-icon .icon=${look.icon}></ha-icon>` : html`<ha-state-icon .hass=${ctx.hass} .stateObj=${so}></ha-state-icon>`}
          ${nNamed || (look?.show === 'icon' && label) ? html`<span>${label}</span>` : nothing}<b class="dv">${n ? numText(ctx, n) : '–'}</b>
        </button>`;
      }
      return html`<button class="ob ${named ? 'named' : ''} ${lookCls(look?.show)} ${col ? 'col' : ''} ${open ? 'open' : ''} ${lit ? 'lit' : ''}" ?disabled=${dead}
        title=${label || tip(b)} aria-label=${label || tip(b) || b.icon || 'button'} aria-pressed=${says ? String(act === 'on') : by ? String(by.on) : nothing} data-card=${says ? act : nothing} data-leads=${other ? nothing : ledBy(b)} data-k=${buttonKey(b, src)[0]} data-so=${other ? b.entity : nothing} data-hold=${b.hold_action && b.hold_action.action !== 'none' ? '' : nothing} style=${col || ord ? styleMap(st) : nothing}
        ${interact({ on: (g) => (other && g === 'tap' ? ctx.toggleSel(other) : ctx.button(it, b, g, i)), double: !!b.double_tap_action && b.double_tap_action.action !== 'none', inert: !other && [b.tap_action, b.hold_action, b.double_tap_action].every((a, n) => (a ? a.action === 'none' : n !== 1)) })}>
        ${look?.show === 'text' && label ? nothing : look?.icon || b.icon ? html`<ha-icon .icon=${look?.icon || b.icon}></ha-icon>` : so ? html`<ha-state-icon .hass=${ctx.hass} .stateObj=${so}></ha-state-icon>` : html`<ha-icon icon="mdi:gesture-tap-button"></ha-icon>`}
        ${named || (look?.show === 'icon' && label) ? html`<span>${label}</span>` : nothing}
      </button>`;
    })}${also && !also.first ? also.el : nothing}
  </div>`;
  const nums = list.filter((b) => b._num).map((b) => b._dev!);
  const numNames = Object.fromEntries(all.filter((b) => b._num).map((b) => [b._dev!, lookOf(ctx, it, `dev:${b._dev}`)?.name || b.name || b._dev!]));
  return html`${row}${choices.map((c) => selOptions(ctx, c, place === 'row' ? 'inrow' : ''))}${nums.length ? devNumberOverlay(ctx, it, nums, numNames) : nothing}`;
}
