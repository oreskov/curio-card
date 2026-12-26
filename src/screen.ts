/* Which screen the dashboard is on: a phone, a tablet or a computer. It is the screen that counts and not the card's
   own width, so a card in a narrow column on a computer is still on a computer.
   A phone is told by its short side, so it stays a phone when it is turned. A tablet is touched, or is of a tablet's width. */
export type Screen = 'phone' | 'tablet' | 'desktop';
export const SCREENS: Screen[] = ['phone', 'tablet', 'desktop'];

const Q = { phone: '(max-width: 600px), (max-height: 500px) and (pointer: coarse)', tablet: '(max-width: 1023px), (pointer: coarse)' };
const mq = typeof matchMedia === 'undefined' ? undefined : { phone: matchMedia(Q.phone), tablet: matchMedia(Q.tablet) };
export const screenNow = (): Screen => (mq?.phone.matches ? 'phone' : mq?.tablet.matches ? 'tablet' : 'desktop');

const on = new Set<() => void>();
const tell = () => on.forEach((f) => f());
mq?.phone.addEventListener?.('change', tell); mq?.tablet.addEventListener?.('change', tell);
/** calls back when the screen turns into another kind, as when a window is made narrow. Returns what stops it */
export function onScreen(f: () => void): () => void { on.add(f); return () => { on.delete(f); }; }
