/* A row pressed open stays where it was pressed. The one that was open closes at the same time, and without this everything
   under it would move up, so the pressed row and what it opens could end above the edge of the dialog. */
const OPENS = '[aria-expanded], .bhead, .frow, .gear';
const ROWS = ':scope > .wrow, :scope > .bcard';

function scrollerOf(by: Element): Element {
  for (let e: Element | null = by; e; e = e.assignedSlot ?? e.parentElement ?? (e.getRootNode() as ShadowRoot).host ?? null)
    if (e.scrollHeight > e.clientHeight && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e;
  return document.scrollingElement ?? document.documentElement;
}

/** call it before the press is handled (in the capture phase). ready: when the page is drawn again */
export function stay(e: Event, root: ParentNode, ready: () => Promise<unknown>) {
  const el = e.composedPath().find((x): x is Element => x instanceof Element && x.matches(`${OPENS}, .adds button`) && x.getRootNode() === root); if (!el) return;
  const top = el.getBoundingClientRect().top; const list = el.matches(OPENS) ? undefined : el.closest('.adds')!.parentElement!; const n = list?.querySelectorAll(ROWS).length ?? 0;
  // a new row stands where the button that made it was
  const kept = () => { if (!list) return el; const l = list.querySelectorAll(ROWS); const x = l[l.length - 1]; return l.length > n && x.matches('.op, .open') ? x : undefined; };
  const put = () => { const x = kept(); if (!x?.isConnected) return; const d = x.getBoundingClientRect().top - top; if (Math.abs(d) >= 1) scrollerOf(x).scrollTop += d; };
  // the browser may move the page itself when something above changes, so it is looked at once more before the next picture
  setTimeout(() => ready().then(() => { put(); requestAnimationFrame(put); }));
}
