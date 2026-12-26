/* What fits on a line of buttons, and what goes when it doesn't. */
import { pack, type Bit } from '../src/narrow';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  const b = (id: string, full: number, more: object = {}): Bit & { id: string } => ({ id, full, small: 34, ...more });
  const say = (l: Bit[], avail: number, dots = 34, icons = false) => { const r = pack(l, { avail, gap: 6, dots, icons }); const n = (x: Bit[]) => x.map((y: any) => y.id).join(''); return [n(r.stay), n(r.gone), n(r.icons), r.snug]; };
  const l = [b('a', 100), b('b', 100), b('c', 100), b('d', 100)];
  eq(say(l, 418), ['abcd', '', '', false], 'the names fit');
  eq(say(l, 417), ['abcd', '', 'abcd', false], 'icons as soon as they do not');
  eq(say(l, 418, 34, true), ['abcd', '', 'abcd', false], 'icons were asked for');
  eq(say(l, 154), ['abcd', '', 'abcd', false], 'the icons just fit');
  eq(say(l, 146), ['abcd', '', 'abcd', true], 'a little closer rather than a menu for one');
  eq(say(l, 130), ['ab', 'cd', 'abcd', false], 'the last ones go, and the menu has its place');
  eq(say(l, 130, 0), ['abc', 'd', 'abcd', false], 'no menu on this line: what is over goes on to the next');
  eq(say([b('m', 130, { main: true, small: 130 }), b('v', 80, { value: true, small: 80 }), b('x', 90), b('y', 90)], 260), ['mv', 'xy', 'mvxy', false], 'own buttons go before a value');
  eq(say([b('x', 90), b('m', 200, { main: true, small: 200 })], 100), ['m', 'x', 'xm', false], 'what plays or steers never goes, not even when it is too wide itself');
  eq(say([b('p', 90, { named: true }), b('q', 90, { named: true }), b('r', 90)], 230), ['pqr', '', 'r', false], 'two that look alike keep their names');
  eq(say([], 100), ['', '', '', false], 'nothing');
  return { passed, failed, messages };
}
