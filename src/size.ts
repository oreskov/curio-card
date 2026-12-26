/* What a card measures to fit itself: sizes as they are laid out. getBoundingClientRect gives them as they are seen, so a card that
   comes out, or stands in a dialog that opens, is a little too small while it moves. It then chose other widths and lines than when it
   stood still, and changed its form afterwards. clientWidth and offsetWidth know no such thing, but round to whole pixels. */
let seen = 1;
/** how large the element is seen now, against how it is laid out. 1 when nothing around it grows or shrinks */
const zoomOf = (el: HTMLElement): number => {
  const cs = getComputedStyle(el); const px = (v: string) => parseFloat(v) || 0;
  const frame = cs.boxSizing === 'border-box' ? 0 : px(cs.paddingLeft) + px(cs.paddingRight) + px(cs.borderLeftWidth) + px(cs.borderRightWidth);
  const z = el.getBoundingClientRect().width / (parseFloat(cs.width) + frame);
  return Number.isFinite(z) && z > 0 && Math.abs(z - 1) > 0.0005 ? z : 1;
};
/** everything rect() is asked about while f runs belongs to this card */
export function measuring<T>(card: HTMLElement, f: () => T): T {
  const was = seen; seen = zoomOf(card);
  try { return f(); } finally { seen = was; }
}
/** getBoundingClientRect, without what makes the card look larger or smaller */
export function rect(x: Element | Range): DOMRect {
  return laid(x.getBoundingClientRect());
}
/** the same for each line of a text */
export const rects = (x: Range): DOMRect[] => Array.from(x.getClientRects(), laid);
const laid = (r: DOMRect): DOMRect => (seen === 1 ? r : new DOMRect(r.x / seen, r.y / seen, r.width / seen, r.height / seen));
export const wide = (x: Element | Range): number => rect(x).width;
