/* Centred text in a tile whose switch, light or countdown stands in the corner. The corner takes no room in the line, so a long name ran
   in under it. A line that would is moved just so far to the left that it stands clear, and what still has no room glides, as long names
   do everywhere. Each line is moved by itself, and one that keeps clear stays in the middle. */
import { rect, wide } from './size';

/** the air between a line and the corner */
const AIR = 8;

export function fitCorner(card: Element) {
  const todo: [HTMLElement, number][] = [];
  for (const th of Array.from(card.querySelectorAll<HTMLElement>('.tile.tx-center > .th'))) {
    const txt = th.querySelector<HTMLElement>(':scope > .txt'); if (!txt) continue;
    const corners = (Array.from(th.children) as HTMLElement[]).filter((e) => !e.matches('.txt, .ico') && getComputedStyle(e).position === 'absolute').map(rect).filter((r) => r.width > 0);
    if (!corners.length) continue;
    // an indicator may have taken its room in one of the sides already
    const box = rect(th), cs = getComputedStyle(txt); const lo = box.left + (parseFloat(cs.paddingLeft) || 0), hi = box.right - (parseFloat(cs.paddingRight) || 0);
    for (const line of Array.from(txt.children) as HTMLElement[]) {
      const at = rect(line); if (at.width <= 0) continue;
      const all = document.createRange(); all.selectNodeContents(line); const len = wide(all);
      const edge = (lo + hi + Math.min(len, hi - lo)) / 2;
      const hit = corners.filter((c) => c.left < edge - 0.5 && Math.min(c.bottom, at.bottom) - Math.max(c.top, at.top) > 1); if (!hit.length) continue;
      const end = Math.min(...hit.map((c) => c.left)) - AIR;
      todo.push([line, len <= end - lo ? lo + hi + len - 2 * end : hi - end]);
    }
  }
  for (const [line, room] of todo) { line.style.marginRight = `${room.toFixed(1)}px`; line.setAttribute('data-crn', ''); }
}
/** as it was drawn */
export const unfitCorner = (card: Element) => card.querySelectorAll<HTMLElement>('[data-crn]').forEach((e) => { e.style.removeProperty('margin-right'); e.removeAttribute('data-crn'); });
