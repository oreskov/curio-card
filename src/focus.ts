/* When the card moves focus by itself, the browser has to guess if the ring for keyboards should show. Firefox shows it when what
   had focus is gone, also after a click. So the card tells: a ring after a key, none after a mouse or a finger. */
let keys = false;
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('keydown', (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey) keys = true; }, true);
  window.addEventListener('pointerdown', () => { keys = false; }, true);
}

/** move focus to el. The ring comes back as soon as a key is pressed */
export function moveFocus(el: HTMLElement | null | undefined) {
  if (!el) return;
  const ring = keys || el.tagName === 'INPUT'; // a text field always shows where the typing goes
  if (!ring) {
    el.style.outline = 'none';
    const back = () => { el.style.removeProperty('outline'); el.removeEventListener('blur', back); el.removeEventListener('keydown', back); };
    el.addEventListener('blur', back);
    el.addEventListener('keydown', back);
  }
  el.focus({ preventScroll: true, focusVisible: ring } as FocusOptions);
}
