import { wide } from '../size';
/** the room inside, with its fractions: clientWidth rounds */
const innerWidth = (e: HTMLElement) => { const c = getComputedStyle(e); return wide(e) - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - parseFloat(c.borderLeftWidth) - parseFloat(c.borderRightWidth); };
/** Text that doesn't fit glides slowly back and forth: every .mq inside root whose box is narrower than its text.
 *  Shared by the card and the separator, so names, values and titles behave the same everywhere. */
export function glide(card: ParentNode, on: boolean) {
    for (const el of Array.from(card.querySelectorAll<HTMLElement>('.mq'))) {
      const box = el.parentElement!;
      const w = box.clientWidth;
      const st = el as HTMLElement & { _mq?: { d: number; a: Animation[] } };
      const was = box.classList.contains('scroll');
      // the span is as wide as its text, scrolling or not; the transform does not change the width
      const tw = on && w > 0 ? wide(el) : 0;
      const over = tw > w - 1 ? tw - innerWidth(box) : 0;
      const d = Math.ceil(over);
      // a hair too long is not worth a glide, but dots would take whole letters for it
      const hair = over > 0 && over <= 0.5 ? 'clip' : '';
      if (box.style.textOverflow !== hair) box.style.textOverflow = hair;
      if (over > 0.5) {
        box.classList.add('scroll');
        if (st._mq?.d === d && st._mq.a.every((a) => a.playState !== 'finished' && (a.effect as KeyframeEffect)?.target?.isConnected)) continue;
        st._mq?.a.forEach((a) => a.cancel());
        const fade = 14;
        const dist = d + fade;
        const travel = Math.max(1.4, dist / 30) * 1000;
        const rest = 1800;
        const total = 2 * travel + 2 * rest;
        const o1 = rest / total, o2 = (rest + travel) / total, o3 = (2 * rest + travel) / total;
        const ease = 'cubic-bezier(.45,0,.55,1)';
        const a1 = el.animate([
          { transform: 'translateX(0)', offset: 0 }, { transform: 'translateX(0)', offset: o1, easing: ease },
          { transform: `translateX(${-dist}px)`, offset: o2 }, { transform: `translateX(${-dist}px)`, offset: o3, easing: ease },
          { transform: 'translateX(0)', offset: 1 },
        ], { duration: total, iterations: Infinity });
        const a2 = box.animate([
          { '--cc-fl': '0px', '--cc-fr': `${fade}px`, offset: 0 }, { '--cc-fl': '0px', '--cc-fr': `${fade}px`, offset: o1 },
          { '--cc-fl': `${fade}px`, '--cc-fr': '0px', offset: o2 }, { '--cc-fl': `${fade}px`, '--cc-fr': '0px', offset: o3 },
          { '--cc-fl': '0px', '--cc-fr': `${fade}px`, offset: 1 },
        ] as Keyframe[], { duration: total, iterations: Infinity });
        st._mq = { d, a: [a1, a2] };
      } else if (st._mq || was) {
        box.classList.remove('scroll');
        st._mq?.a.forEach((a) => a.cancel());
        st._mq = undefined;
      }
    }
}
