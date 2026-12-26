/* Several quick presses are one change: the new value shows at once and is sent when the presses stop. It stands until
   Home Assistant has it, or a few seconds, so a slow or refused change never leaves a wrong number behind */
const pend = new Map<string, { v: any; timer: number; sent: number }>();
export function draft<T>(key: string, real: T, same: (a: T, b: T) => boolean): T {
  const p = pend.get(key);
  if (!p) return real;
  if (p.sent && (same(p.v, real) || Date.now() - p.sent > 5000)) { pend.delete(key); return real; }
  return p.v;
}
export function later<T>(ctx: { refresh: () => void }, key: string, v: T, send: (v: T) => void, ms = 700) {
  const old = pend.get(key);
  if (old) clearTimeout(old.timer);
  const p = { v, sent: 0, timer: window.setTimeout(() => { p.sent = Date.now(); send(v); window.setTimeout(ctx.refresh, 5100); }, ms) };
  pend.set(key, p);
  ctx.refresh();
}
