/* One card, several kinds: a list of entities, a separator (mode: separator) or a welcome (mode: welcome).
   Switching keeps what the kinds share and puts the rest aside, so switching back finds everything as it was. */
import { isSeparator } from '../separator';
import { defaultBlocks, isWelcome } from '../welcome-data';

export type CardKind = 'card' | 'separator' | 'welcome';
/** the settings of the kinds that are not in use */
export type Stash = Partial<Record<CardKind, Record<string, unknown>>>;
export const cardKind = (c?: { mode?: string }): CardKind => (isSeparator(c) ? 'separator' : isWelcome(c) ? 'welcome' : 'card');

/** what follows along: the look they share, who the card is for, and what belongs to the dashboard */
const SHARED = new Set(['reveal', 'type', 'theme', 'title', 'for', 'not_for', 'view_layout', 'grid_options', 'layout_options', 'visibility', 'card_mod']);

export function switchKind(c: object, stash: Stash, to: CardKind): { next: Record<string, unknown>; stash: Stash } {
  const from = cardKind(c as { mode?: string });
  // a welcome greets instead of having a title, so a title waits with the kind it belongs to
  const follows = (k: string) => SHARED.has(k) && !(k === 'title' && (from === 'welcome' || to === 'welcome'));
  const all = Object.entries(c).filter(([k]) => k !== 'mode');
  const keep = Object.fromEntries(all.filter(([k]) => follows(k)));
  const start: Record<CardKind, () => Record<string, unknown>> = { card: () => ({}), separator: () => ({ style: keep.title ? 'heading' : 'line' }), welcome: () => ({ blocks: defaultBlocks() }) };
  return {
    next: { type: (c as { type?: string }).type, ...(to === 'card' ? {} : { mode: to }), ...(stash[to] ?? start[to]()), ...keep },
    stash: { ...stash, [from]: Object.fromEntries(all.filter(([k]) => !follows(k))) },
  };
}
