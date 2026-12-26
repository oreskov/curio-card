/* Several quick presses on − and + are one change: nothing gets lost, and a refused change doesn't leave a wrong number. */
import { draft, later } from '../src/render/pending';

export async function run() {
  const messages: string[] = [];
  let passed = 0;
  const is = (name: string, ok: boolean) => { if (ok) passed++; else messages.push(name); };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const had = 'window' in globalThis;
  (globalThis as any).window ??= globalThis;
  const near = (a: number, b: number) => a === b;
  const sent: number[] = [];
  let drawn = 0;
  const ctx = { refresh: () => { drawn++; } };
  const press = (real: number, d: number) => later(ctx, 'a', draft<number>('a', real, near) + d, (v) => sent.push(v), 30);

  is('the real value when nothing is pressed', draft<number>('a', 20, near) === 20);
  press(20, 0.5); press(20, 0.5); press(20, 0.5);
  is('counts every press at once', draft<number>('a', 20, near) === 21.5 && drawn === 3);
  is('waits before it sends', sent.length === 0);
  await wait(60);
  is('sends once, with the sum', sent.length === 1 && sent[0] === 21.5);
  is('stands while the device answers', draft<number>('a', 20, near) === 21.5);
  press(20, 0.5);
  is('goes on from what was sent', draft<number>('a', 20, near) === 22);
  await wait(60);
  is('follows the device once it has it', draft<number>('a', 22, near) === 22 && draft<number>('a', 19, near) === 19);

  press(19, 1);
  await wait(60);
  const now = Date.now;
  Date.now = () => now() + 6000;
  is('lets go of a refused change', draft<number>('a', 19, near) === 19);
  Date.now = now;
  is('keeps two devices apart', draft<number>('b', 5, near) === 5);
  if (!had) delete (globalThis as any).window;
  return { passed, failed: messages.length, messages };
}
