/* One card, several kinds: a list of entities, a separator (mode: separator), a welcome (mode: welcome), a frame with other cards (mode: cards) or messages (mode: messages).
   Switching keeps what the kinds share and puts the rest aside, so switching back finds everything as it was. */
import { isFrame } from '../frame';
import { isMessages } from '../messages-data';
import { isSeparator } from '../separator';
import { defaultBlocks, isWelcome } from '../welcome-data';

export type CardKind = 'card' | 'separator' | 'welcome' | 'cards' | 'messages';
/** the settings of the kinds that are not in use */
export type Stash = Partial<Record<CardKind, Record<string, unknown>>>;
export const cardKind = (c?: { mode?: string }): CardKind => (isSeparator(c) ? 'separator' : isWelcome(c) ? 'welcome' : isFrame(c) ? 'cards' : isMessages(c) ? 'messages' : 'card');

/** what follows along: the look they share, who the card is for, and what belongs to the dashboard */
const SHARED = new Set(['reveal', 'type', 'theme', 'title', 'for', 'not_for', 'view_layout', 'grid_options', 'layout_options', 'visibility', 'card_mod']);

export function switchKind(c: object, stash: Stash, to: CardKind): { next: Record<string, unknown>; stash: Stash } {
  const from = cardKind(c as { mode?: string });
  // a welcome greets instead of having a title, messages have none, and a frame has neither title nor theme, so they wait with the kind they belong to
  const not = [from, to].includes('cards') ? ['title', 'theme'] : [from, to].some((x) => x === 'welcome' || x === 'messages') ? ['title'] : [];
  const follows = (k: string) => SHARED.has(k) && !not.includes(k);
  const all = Object.entries(c).filter(([k]) => k !== 'mode');
  const keep = Object.fromEntries(all.filter(([k]) => follows(k)));
  const start: Record<CardKind, () => Record<string, unknown>> = { card: () => ({}), separator: () => ({ style: keep.title ? 'heading' : 'line' }), welcome: () => ({ blocks: defaultBlocks() }), cards: () => ({ cards: [] }), messages: () => ({ messages: [] }) };
  return {
    next: { type: (c as { type?: string }).type, ...(to === 'card' ? {} : { mode: to }), ...(stash[to] ?? start[to]()), ...keep },
    stash: { ...stash, [from]: Object.fromEntries(all.filter(([k]) => !follows(k))) },
  };
}
