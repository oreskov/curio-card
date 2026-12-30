/* The top line of an open slider: icon, name, what it is at, the choice between the sliders and the ×. An item can be narrower than all
   of it, and then the × was cut off, and a word too. The choices and the × always stay whole. A word is there whole or not at all:
   the icon goes first, since the lit choice shows the same one, then the name, and what it is at stays the longest. */
import { measuring, rect, wide } from './size';

/** how the line may stand. slim: less air at the sides. two: the choices have a line of their own. col: a list row with the slider under
    the line. one: a single button that goes on to the next slider, where there is neither width nor height for all of them */
const SHAPES = ['slim', 'two', 'col', 'one'];
/** a slider shorter than this can't be set to anything exact */
const SLIDER = 84;

/** a name longer than this may glide in what is left, as long names do everywhere */
const NAME = 96;

/** it is a little too small while it opens, so it is measured by itself */
export function fitOver(root: ParentNode) { root.querySelectorAll<HTMLElement>('.ovl').forEach((o) => measuring(o, () => fit(o))); }
function fit(o: HTMLElement) {
  const h = o.querySelector<HTMLElement>(':scope > .ovl-h'); const body = o.querySelector<HTMLElement>(':scope > .ovl-s'); if (!h || !body || o.clientWidth <= 0) return;
  const part = (q: string) => h.querySelector<HTMLElement>(`:scope > ${q}`);
  const icon = part(':is(.ci, ha-state-icon)'), name = part('.ovl-n'), value = part('b'), most = part('.ovl-m'), sw = part('.ovl-sw'), x = part('.gx'); if (!x) return;
  const words = [icon, name, value].filter((e): e is HTMLElement => !!e);
  o.classList.remove(...SHAPES); words.forEach((e) => e.classList.remove('off')); sw?.querySelector('.nx')?.classList.remove('nx');
  const row = !!o.closest('.row'); const gap = parseFloat(getComputedStyle(h).columnGap) || 0;
  // the words at their own length, also where the line cuts them now. Some are left out on purpose in a list row
  const shown = words.filter((e) => getComputedStyle(e).display !== 'none' && (e === icon || e.textContent?.trim()));
  const text = (e: HTMLElement) => { const r = document.createRange(); r.selectNodeContents(e); return wide(r); };
  // a number has room for its longest from the start, so nothing moves while it is dragged
  const numeric = /\d/.test(value?.textContent ?? ''); const longest = most ? wide(most) : 0;
  const size = new Map(shown.map((e) => [e, e === icon ? wide(e) : e === value && numeric ? Math.max(text(e), longest) : text(e)]));
  // in a list row a name takes a third at most
  if (row && name && size.has(name) && size.get(name)! > o.clientWidth * 0.3) size.set(name, o.clientWidth * 0.3 >= NAME ? o.clientWidth * 0.3 : Infinity);
  // measured while it opens it can be a hair off, which must not become a whole pixel
  if (value) value.style.minWidth = row && numeric ? `${Math.ceil(longest - 0.1)}px` : '';
  const sum = (l: HTMLElement[]) => l.reduce((a, e) => a + size.get(e)! + gap, 0);
  const has = (...l: (HTMLElement | null)[]) => shown.filter((e) => l.includes(e)); const last = has(value).length ? has(value) : has(name);
  const sets = (sw ? [shown, has(name, value), last] : [shown, has(icon, value), last]).filter((l) => l.length);
  const say = (l: HTMLElement[]) => words.forEach((e) => e.classList.toggle('off', !l.includes(e)));
  const xw = wide(x); const all = sw ? wide(sw) + gap : 0;
  const inner = () => { const cs = getComputedStyle(o); return o.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 0.5; };
  /** the words that have room beside what always stays */
  const put = (room: number): boolean => { const l = sets.find((q) => sum(q) <= room || (!!name && q.includes(name) && size.get(name)! > NAME && Number.isFinite(size.get(name)) && sum(q) - size.get(name)! + NAME <= room)); say(l ?? []); return !!l || !sets.length; };
  /** is the item tall enough for the way it stands now? */
  const tall = () => { const cs = getComputedStyle(o); return rect(h).height + rect(body).height + (parseFloat(cs.rowGap) || 0) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) <= o.clientHeight + 0.5; };
  const next = () => { o.classList.add('one'); const b = [...sw!.querySelectorAll('button')]; b[(b.findIndex((e) => e.classList.contains('on')) + 1) % b.length]?.classList.add('nx'); };
  if (row) {
    const side = parseFloat(getComputedStyle(o).columnGap) || 0; const room = inner() - SLIDER - side - xw;
    if (put(room - all)) return;
    // the slider goes under the line where the row is tall enough, as rows with their buttons under the name are
    o.classList.add('col'); if (tall()) { if (all + xw <= inner()) { put(inner() - all - xw); return; } if (sw) next(); put(inner() - xw - (sw ? wide(sw) + gap : 0)); return; }
    o.classList.remove('col'); if (sw && all > room) next(); return;
  }
  // the slider must not move when a colour gets a longer name, so the longest decides whether there are two lines
  const need = Math.max(longest, last.length ? size.get(last[0])! : 0) + (last.length ? gap : 0);
  if (need + all + xw <= inner()) { put(inner() - all - xw); return; }
  o.classList.add('slim'); if (need + all + xw <= inner()) { put(inner() - all - xw); return; }
  if (!sw) { put(inner() - xw); return; }
  o.classList.add('two'); if (tall()) { put(inner() - xw); return; }
  o.classList.remove('two'); if (all + xw <= inner()) { put(inner() - all - xw); return; }
  next(); put(inner() - xw - wide(sw) - gap);
}
