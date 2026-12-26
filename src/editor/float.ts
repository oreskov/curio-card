/* Floating menus for the editor.
   Home Assistant shows the editor inside a dialog whose body scrolls, so a menu placed under its field is cut off by the
   dialog's edge. These menus go in the browser's top layer instead (popover), placed by script next to their field: below
   when the list fits there, otherwise on the side with the most room, with the list shortened to fit. On a phone the visible
   area shrinks when the keyboard opens, and the menu follows it. */
import { pin } from '../stick';

const vvp = () => {
  const v = window.visualViewport;
  return v ? { top: v.offsetTop, left: v.offsetLeft, h: v.height, w: v.width } : { top: 0, left: 0, h: window.innerHeight, w: window.innerWidth };
};

export interface FloatOpts {
  /** least and most width, in px; the menu is never narrower than its field */
  minW?: number;
  maxW?: number;
  /** take the width the content asks for (within minW..maxW) instead of the field's width */
  fitContent?: boolean;
  /** line the menu's right edge up with the field's right edge */
  alignRight?: boolean;
  /** the part that scrolls, shortened when room is short; the menu itself when left out */
  list?: HTMLElement | null;
  /** the list's tallest height when there is room */
  listMax?: number;
  /** the list's shortest height before the menu rather flips to the other side */
  listMin?: number;
  /** keep the side chosen before (while the content changes), instead of choosing again */
  side?: 'up' | 'down';
}

/** the room under and over the field when the menu was placed. While it holds, the menu keeps its size and only goes with its field */
const placed = new WeakMap<HTMLElement, { w: number; h: number; below: number; above: number; kept: boolean }>();
const roomOf = (pop: HTMLElement) => { const p = placed.get(pop), v = vvp(); return p && p.w === v.w && p.h === v.h ? p : undefined; };
/** the browser keeps the menu by its field when something scrolls, so there is nothing to do */
export const holds = (pop: HTMLElement | null | undefined): boolean => !!pop && !!roomOf(pop)?.kept;

/** show `pop` in the top layer and place it by `anchor` */
export function placeFloat(pop: HTMLElement, anchor: HTMLElement, o: FloatOpts = {}) {
  if (!pop.isConnected) return;
  try { if (!pop.matches(':popover-open')) pop.showPopover(); } catch { /* no popover support: stays where it is */ }
  const v = vvp(), gap = 6, edge = 8;
  // a field hidden under the phone keyboard or behind the dialog's edge counts as sitting at that edge, so the menu stays in sight
  const r = anchor.getBoundingClientRect(), c = clipBox(anchor);
  const dy = r.bottom > c.bottom ? c.bottom - r.bottom : r.top < c.top ? c.top - r.top : 0;
  const f = { top: r.top + dy, bottom: r.bottom + dy, left: r.left, right: r.right, width: r.width };
  const list = o.list ?? pop;
  const listMax = o.listMax ?? 320, listMin = o.listMin ?? 140;
  const maxW = Math.min(o.maxW ?? 420, v.w - edge * 2);
  const minW = Math.min(maxW, Math.max(f.width, o.minW ?? 0));
  pop.style.minWidth = `${minW}px`;
  pop.style.maxWidth = `${maxW}px`;
  pop.style.width = o.fitContent ? 'max-content' : `${minW}px`;
  // natural height with the list at its full height (keeping where the list was scrolled to)
  const st = list.scrollTop;
  list.style.maxHeight = `${listMax}px`;
  pop.style.maxHeight = '';
  // offset sizes, not the box on screen: the opening animation scales the menu a little
  const w = pop.offsetWidth;
  const natural = pop.offsetHeight;
  const chrome = natural - Math.min(list.scrollHeight, listMax);
  const { below, above } = roomOf(pop) ?? { below: v.top + v.h - f.bottom - gap - edge, above: f.top - v.top - gap - edge };
  const fits = (room: number) => room >= natural || room - chrome >= listMin;
  const up = o.side ? o.side === 'up' : !fits(below) && (fits(above) || above > below);
  const room = Math.max(0, up ? above : below);
  if (natural > room) {
    if (list === pop) pop.style.maxHeight = `${Math.max(80, room)}px`;
    else list.style.maxHeight = `${Math.max(80, room - (natural - Math.min(list.scrollHeight, listMax)))}px`;
  }
  list.scrollTop = st;
  const h = pop.offsetHeight;
  let left = o.alignRight ? f.right - w : f.left;
  left = Math.max(v.left + edge, Math.min(left, v.left + v.w - edge - w));
  const top = up ? f.top - gap - h : f.bottom + gap;
  const kept = pin(pop, anchor, left, top);
  // a field out of sight is on its way: the phone's keyboard came, and the browser has yet to scroll to it
  if (dy) placed.delete(pop); else placed.set(pop, { w: v.w, h: v.h, below, above, kept });
  pop.classList.toggle('up', up);
}

/** the part of the screen where `el` can be seen: inside every box that clips it (the dialog's body) and the visible area */
function clipBox(el: HTMLElement) {
  const v = vvp();
  let top = v.top, bottom = v.top + v.h;
  let n: Node | null = el.parentNode;
  while (n) {
    if (n instanceof HTMLElement && n !== document.body && n !== document.documentElement) {
      const cs = getComputedStyle(n);
      if (cs.overflowY !== 'visible') { const b = n.getBoundingClientRect(); top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom); }
    }
    n = n instanceof ShadowRoot ? n.host : n.parentNode;
  }
  return { top, bottom: Math.max(top, bottom) };
}

/** true when the field has been scrolled out of sight inside the box that clips it (the dialog's body) */
export function anchorHidden(anchor: HTMLElement): boolean {
  const f = anchor.getBoundingClientRect();
  if (!f.width && !f.height) return true;
  const c = clipBox(anchor);
  return f.bottom < c.top + 4 || f.top > c.bottom - 4;
}

export function hideFloat(pop: HTMLElement | null | undefined) {
  try { if (pop?.matches(':popover-open')) pop.hidePopover(); } catch { /* gone */ }
}

/** call `cb` while a menu is open whenever something scrolls (scrolled true) or the window or phone keyboard changes the
    visible area (scrolled false); returns the stop */
export function floatWatch(cb: (scrolled: boolean) => void): () => void {
  let raf = 0, scrolled = false;
  const go = (s: boolean) => { scrolled ||= s; if (!raf) raf = requestAnimationFrame(() => { raf = 0; const x = scrolled; scrolled = false; cb(x); }); };
  // a list scrolling inside the menu itself is not the page scrolling
  const sc = (e: Event) => { const t = e.composedPath()[0] as HTMLElement; if (!(t instanceof HTMLElement && t.closest('[popover]'))) go(true); };
  const rs = () => go(false);
  window.addEventListener('scroll', sc, true);
  window.addEventListener('resize', rs);
  window.visualViewport?.addEventListener('resize', rs);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('scroll', sc, true);
    window.removeEventListener('resize', rs);
    window.visualViewport?.removeEventListener('resize', rs);
  };
}

/** scroll `el` into view inside `box` only, never the dialog or page around it */
export function keepInView(box: HTMLElement | null | undefined, el: HTMLElement | null | undefined, head = 4) {
  if (!box || !el) return;
  const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(), pad = 4;
  if (r.top < b.top + head) box.scrollTop -= b.top + head - r.top;
  else if (r.bottom > b.bottom - pad) box.scrollTop += r.bottom - (b.bottom - pad);
}

/** the css every floating menu needs so the browser's own popover look does not show */
export const FLOAT_CSS = `position: fixed; inset: auto; margin: 0; overflow: visible; color: inherit;`;
