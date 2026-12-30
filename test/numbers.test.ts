/* The numbers on an open slider: which there is room for, and what a press on one sets. */
import { marks, pressed, ruler, speedSpan, PERCENT, type Span } from '../src/render/numbers';

export function run() {
  let passed = 0; const messages: string[] = [];
  const eq = (name: string, got: unknown, want: unknown) => { if (JSON.stringify(got) === JSON.stringify(want)) passed++; else messages.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const say = (s: Span, w: number) => marks(s, w).map((m) => m.text).join(' ');
  const lamp = { min: 2202, max: 6535 };
  eq('percent, wide', say(PERCENT, 600), '0 25 50 75 100');
  eq('percent, narrow', say(PERCENT, 120), '0 50 100');
  eq('percent, very narrow', say(PERCENT, 60), '0 100');
  eq('kelvin, wide', say(lamp, 600), '2500 3000 3500 4000 4500 5000 5500 6000 6500');
  eq('kelvin, a tile', say(lamp, 240), '3000 4000 5000 6000');
  eq('kelvin, narrow', say(lamp, 130), '4000 6000');
  eq('a warm lamp', say({ min: 2200, max: 4000 }, 300), '2500 3000 3500 4000');
  eq('below zero', say({ min: -10, max: 10, step: 1 }, 300), '-10 -5 0 5 10');
  eq('decimals in the language', say({ min: 0, max: 1, step: 0.05, lang: 'da' }, 260), '0 0,2 0,4 0,6 0,8 1');
  eq('only what can be set', say({ min: 0, max: 60, step: 15 }, 600), '0 15 30 45 60');
  for (const step of [3, 7, 0.3, 25]) { const l = marks({ min: 0, max: 100.8, step }, 900); eq(`step ${step}`, l.length > 1 && l.every((m) => Math.abs(m.n / step - Math.round(m.n / step)) < 1e-6), true); }
  // Home Assistant finds the speed again from the percent, rounding up
  for (let n = 2; n <= 10; n++) eq(`${n} speeds`, marks(speedSpan(100 / n), 900).map((m) => Math.ceil((m.n * n) / 100)), Array.from({ length: n + 1 }, (_, i) => i));
  eq('three speeds', say(speedSpan(100 / 3), 300), '0 33 66 100');
  eq('six speeds, narrow', say(speedSpan(100 / 6), 130), '0 50 100');
  eq('many speeds', speedSpan(1), PERCENT);
  eq('a fan that names no step', speedSpan(undefined), PERCENT);
  // kelvin lands exactly where it says, whatever the lamp's own limits
  for (const s of [lamp, { min: 2000, max: 6500 }, { min: 1801, max: 6536 }]) for (const w of [90, 240, 600, 1950]) for (const m of marks(s, w)) eq(`${m.text} at ${w}`, Math.round(s.min + m.at * (s.max - s.min)), m.n);
  const box = { left: 100, width: 600, bottom: 200 } as DOMRect; const at = (x: number, y: number) => pressed(PERCENT, { clientX: x, clientY: y } as PointerEvent, box)?.n;
  eq('on a number', at(255, 195), 25); eq('a little below it', at(255, 207), 25); eq('beside it', at(300, 195), undefined); eq('on the line', at(250, 170), undefined);
  const r = ruler(PERCENT, 600, 5); eq('tall lines', [...r.big], [0, 30, 60, 90, 120]); eq('a line is one or the other', [...r.mid].some((i) => r.big.has(i)), false);
  eq('nowhere to stand', marks(PERCENT, 0), []);
  return { passed, failed: messages.length, messages };
}
