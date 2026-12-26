/* A picture that can't be fetched makes room for the icon, and comes back by itself. */
import { pictureFailed, pictureOf } from '../src/pictures';

export async function run() {
  const messages: string[] = [];
  let passed = 0;
  const is = (name: string, ok: boolean) => { if (ok) passed++; else messages.push(name); };
  const g = globalThis as any;
  const was = { Image: g.Image, setTimeout: g.setTimeout, clearTimeout: g.clearTimeout };
  // timers that are run by hand, and pictures the server has or hasn't
  let timers: { f: () => void; ms: number }[] = [];
  g.setTimeout = (f: () => void, ms: number) => { const t = { f, ms }; timers.push(t); return t; };
  g.clearTimeout = (t: any) => { timers = timers.filter((x) => x !== t); };
  const up = new Set<string>(); const asked: string[] = [];
  g.Image = class { onload?: () => void; onerror?: () => void; set src(u: string) { asked.push(u); queueMicrotask(() => (up.has(u) ? this.onload : this.onerror)?.()); } };
  const tick = async () => { const l = timers; timers = []; for (const t of l) t.f(); for (let i = 0; i < 4; i++) await null; };
  const host = (url: () => string, owner: string) => { const h = { isConnected: true, shown: undefined as string | undefined, drawn: 0, requestUpdate() { h.drawn++; h.shown = pictureOf(url(), owner, h); } }; h.requestUpdate(); return h; };
  try {
    const a = host(() => '/a', 'p.a'); const b = host(() => '/a', 'p.a'); const other = host(() => '/o', 'p.o');
    is('shown until it fails', a.shown === '/a' && !asked.length);
    pictureFailed('/a', 'p.a', a); b.requestUpdate();
    is('gone for both, not for others', !a.shown && !b.shown && other.shown === '/o');
    is('first try after 10 s', timers.length === 1 && timers[0].ms === 10000);
    await tick(); is('still down: waits longer', !a.shown && timers.length === 1 && timers[0].ms === 20000);
    for (let i = 0; i < 9; i++) await tick();
    is('never more than five minutes', timers[0].ms === 300000);
    up.add('/a'); await tick(); is('comes back for both', a.shown === '/a' && b.shown === '/a' && !timers.length);

    let url = '/c1'; const c = host(() => url, 'camera.c'); pictureFailed('/c1', 'camera.c', c);
    url = '/c2'; c.requestUpdate(); is('a new address is fetched before it is shown', !c.shown && asked.includes('/c2'));
    await tick(); is('and it failed too', !c.shown);
    up.add('/c3'); url = '/c3'; c.requestUpdate(); await null; await null; await null; is('a new one that works is shown at once', c.shown === '/c3' && !timers.length);

    const d = host(() => '/d', 'p.d'); pictureFailed('/d', 'p.d', d); d.isConnected = false; const n = asked.length;
    await tick(); is('a card that is gone asks for nothing', asked.length === n && !timers.length);
    d.isConnected = true; d.requestUpdate(); is('and tries again when it is back', d.shown === '/d');
    is('no address, no picture', pictureOf(undefined, 'x', d) === undefined);
  } finally { Object.assign(g, was); }
  return { passed, failed: messages.length, messages };
}
