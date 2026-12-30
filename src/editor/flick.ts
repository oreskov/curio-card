/* An on/off setting: the whole row can be pressed, and it can be reached and flipped with the keyboard. */
import { html, nothing } from 'lit';

/** Enter and space do what a press does. A button inside answers for itself */
export const keyPress = (run: () => void) => (e: KeyboardEvent) => { if (e.target !== e.currentTarget || (e.key !== ' ' && e.key !== 'Enter')) return; e.preventDefault(); if (!e.repeat) run(); };

export const flick = (label: unknown, desc: unknown, on: boolean, set: (v: boolean) => void) => html`<div class="tgl" role="switch" tabindex="0" aria-checked=${on ? 'true' : 'false'} @click=${() => set(!on)} @keydown=${keyPress(() => set(!on))}>
  <div>${label}${desc ? html`<small>${desc}</small>` : nothing}</div><span class="sw ${on ? 'on' : ''}"></span></div>`;
