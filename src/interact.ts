import { noChange } from 'lit';
import { Directive, directive, type ElementPart, type PartInfo, PartType } from 'lit/directive.js';

export type Gesture = 'tap' | 'hold' | 'double_tap';
export interface InteractOptions {
  on: (g: Gesture) => void;
  /** listen for double taps (delays a single tap by 250 ms) */
  double?: boolean;
  /** nothing happens on any gesture: no hand cursor, no hover */
  inert?: boolean;
}

const HOLD_MS = 500;
const DOUBLE_MS = 250;

interface State {
  opts: InteractOptions;
  holdTimer?: number;
  held?: boolean;
  tapTimer?: number;
  start?: { x: number; y: number };
}

const states = new WeakMap<Element, State>();

function attach(el: Element, st: State) {
  const cancelHold = () => {
    if (st.holdTimer) clearTimeout(st.holdTimer);
    st.holdTimer = undefined;
  };
  el.addEventListener('pointerdown', (e) => {
    const ev = e as PointerEvent;
    if (ev.button !== 0) return;
    st.held = false;
    st.start = { x: ev.clientX, y: ev.clientY };
    cancelHold();
    st.holdTimer = window.setTimeout(() => {
      st.held = true;
      st.holdTimer = undefined;
      st.opts.on('hold');
    }, HOLD_MS);
  });
  el.addEventListener('pointermove', (e) => {
    const ev = e as PointerEvent;
    if (st.start && Math.hypot(ev.clientX - st.start.x, ev.clientY - st.start.y) > 10) cancelHold();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => el.addEventListener(t, cancelHold));
  el.addEventListener('contextmenu', (e) => {
    if (st.held || st.holdTimer) e.preventDefault();
  });
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    if (st.held) {
      st.held = false;
      return;
    }
    if (!st.opts.double) {
      st.opts.on('tap');
      return;
    }
    if (st.tapTimer) {
      clearTimeout(st.tapTimer);
      st.tapTimer = undefined;
      st.opts.on('double_tap');
      return;
    }
    st.tapTimer = window.setTimeout(() => {
      st.tapTimer = undefined;
      st.opts.on('tap');
    }, DOUBLE_MS);
  });
}

/** what an element does with its gestures, so something else can make them for it */
export const gesturesOf = (el: Element): InteractOptions | undefined => states.get(el)?.opts;

class InteractDirective extends Directive {
  constructor(info: PartInfo) {
    super(info);
    if (info.type !== PartType.ELEMENT) throw new Error('interact() must be used on an element');
  }
  render(_opts: InteractOptions) {
    return noChange;
  }
  update(part: ElementPart, [opts]: [InteractOptions]) {
    const el = part.element;
    let st = states.get(el);
    if (!st) {
      st = { opts };
      states.set(el, st);
      attach(el, st);
    } else st.opts = opts;
    el.classList.toggle('inert', !!opts.inert);
    return noChange;
  }
}

/** Tap, hold and double tap on one element, like HA's own cards. */
export const interact = directive(InteractDirective);
