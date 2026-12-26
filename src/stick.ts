/* What opens by a button lies in the browser's top layer, outside the page. Moved there by script it is always a little
   behind when the page scrolls, for the browser scrolls first and the script comes after. So the browser is made to do it:
   what lies on the page itself scrolls with the page, and elsewhere it is tied to its button (CSS anchor). */

export const byFinger = () => matchMedia('(pointer: coarse)').matches;
/** the window as it counts for which side something opens on. With a finger only the width does, or a phone's address bar would move it */
export const windowSize = () => `${innerWidth},${byFinger() ? '' : innerHeight}`;

/** `by` goes with the page when it scrolls: nothing around it stands still on the screen or scrolls by itself */
export function onPage(by: Element): boolean {
  for (let e: Element | null = by; e; e = e.assignedSlot ?? e.parentElement ?? (e.getRootNode() as ShadowRoot).host ?? null) {
    const c = getComputedStyle(e);
    if (/fixed|sticky/.test(c.position)) return false;
    if (/auto|scroll/.test(c.overflowY) && e.scrollHeight > e.clientHeight && e !== document.body && e !== document.documentElement) return false;
  }
  return true;
}

const NAME = '--curio-by';
let tied: HTMLElement | undefined;
/** puts `pop` at this place on the screen and keeps it by `by` from there on. The two must be in the same shadow root.
    false: the browser can't, so it has to be placed again when something scrolls */
export function pin(pop: HTMLElement, by: HTMLElement, left: number, top: number): boolean {
  if (typeof pop.showPopover === 'function' && onPage(by)) {
    pop.style.position = 'absolute'; pop.style.left = `${left + scrollX}px`; pop.style.top = `${top + scrollY}px`; return true;
  }
  pop.style.position = 'fixed'; pop.style.left = `${Math.round(left)}px`; pop.style.top = `${Math.round(top)}px`;
  if (!CSS.supports('top', `anchor(${NAME} top, 0px)`)) return false;
  // the name is found by the last one that has it, so only one may
  if (tied !== by) { tied?.style.removeProperty('anchor-name'); tied = by; }
  by.style.setProperty('anchor-name', NAME); pop.style.setProperty('position-anchor', NAME);
  const r = by.getBoundingClientRect(); const at = (side: string, px: number, from: number) => `calc(anchor(${NAME} ${side}, ${from}px) + ${(px - from).toFixed(2)}px)`;
  pop.style.left = at('left', left, r.left); pop.style.top = at('top', top, r.top); return true;
}
