/* Fine lines that repeat (the marks of a scale) must land on whole pixels of the screen. With a line of 1px for every 5px on a screen
   shown at 110 or 125 %, some lines get one pixel and others two, and the row looks like two shades of grey. So the lengths
   those rows are made of are rounded to the screen here and given to the styles as --px1, --px5 and so on.
   In the styles: use them for both the line and the distance, and draw the row with repeating-linear-gradient. A small
   picture repeated with background-size is stretched by the browser and gets uneven again. Give the row the size --pxall (longer than any
   card) and no-repeat: with 100% it is stretched to the element's rounded width, and a long row gets uneven towards its end.
   Every row starts --pxo in, a hair: an edge exactly on the point where the browser reads the colour falls to either side by chance.
   A row whose colour is mixed (color-mix, or a variable that may hold one) says var(--pxin) after the angle: without it Firefox draws nothing at all. */
const LENGTHS: Record<string, number> = { '--px1': 1, '--px1h': 1.5, '--px2': 2, '--px3': 3, '--px4': 4, '--px5': 5, '--px6': 6, '--px7': 7, '--px10': 10, '--pxall': 4000 };
const ratio = () => (typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1);
/** a length in px, rounded to whole pixels of the screen and never less than one */
export const onPixels = (px: number, dpr = ratio()): number => Math.max(1, Math.round(px * dpr)) / dpr;

/** the colour space such a row is told to use, or nothing where the browser can't be told */
const IN = typeof CSS !== 'undefined' && CSS.supports?.('background-image', 'linear-gradient(90deg in srgb, #000, #fff)') ? 'in srgb' : ' ';
const live = new Map<HTMLElement, (() => void) | undefined>();
const dress = (el: HTMLElement) => { for (const [k, v] of Object.entries(LENGTHS)) el.style.setProperty(k, `${onPixels(v)}px`); el.style.setProperty('--pxin', IN); el.style.setProperty('--pxo', `${0.07 / ratio()}px`); };
let last = ratio(); let stop: (() => void) | undefined;
const changed = () => { if (ratio() === last) return; last = ratio(); live.forEach((again, el) => { dress(el); again?.(); }); stop?.(); stop = undefined; watch(); };
/** the browser is zoomed (that also sends a resize), or the window is moved to another screen */
function watch() {
  if (stop || typeof matchMedia === 'undefined' || typeof window === 'undefined') return;
  const q = matchMedia(`(resolution: ${last}dppx)`);
  q.addEventListener?.('change', changed); window.addEventListener('resize', changed);
  stop = () => { q.removeEventListener?.('change', changed); window.removeEventListener('resize', changed); };
}
/** gives the element the lengths and keeps them right. again: called when they have changed. Returns what stops it */
export function keepPixels(el: HTMLElement, again?: () => void): () => void {
  changed(); live.set(el, again); dress(el); watch();
  return () => { live.delete(el); if (!live.size) { stop?.(); stop = undefined; } };
}
