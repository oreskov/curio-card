/* A player's cover as its background (media_cover): the picture blurred behind the whole item, so the colours are the cover's own.
   A tile and a grid cell are filled with it. A list row has no box, so there it begins at the cover and dies out to the right. */
import { html, nothing } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { CardConfig, CoverBg } from '../types';

export const COVERS: CoverBg[] = ['none', 'calm', 'strong'];
/** do the items have the theme's own background? item_style is an older way to say it */
export const filled = (c: CardConfig) => c.item_fill ?? (c.item_style ? c.item_style === 'theme' : true);
/** what it is when nothing is chosen: a filled tile has it, and a list or a grid stays as quiet as it was */
export const coverAuto = (c: CardConfig): CoverBg => ((c.layout ?? 'tiles') === 'tiles' && filled(c) ? 'calm' : 'none');
/** what goes for the card or, with the item's own settings in it, for one item. Chips are too small for it */
export const coverBg = (c: CardConfig): CoverBg => (c.layout === 'chips' ? 'none' : COVERS.includes(c.media_cover!) ? c.media_cover! : coverAuto(c));

/** the background and the classes that go with it. No picture: neither */
export function coverOf(c: CardConfig, pic: string | undefined, playing: boolean): { cls: string; bg: unknown } {
  const v = coverBg(c);
  if (!pic || v === 'none') return { cls: '', bg: nothing };
  return { cls: `cov cov-${v} ${playing ? '' : 'cov-rest'}`, bg: html`<div class="bgart" aria-hidden="true"><i style=${styleMap({ backgroundImage: `url(${JSON.stringify(pic)})` })}></i></div>` };
}
