/* As much of a browser's page as showing and hiding needs. Import it before the file that is tested, and call restore at the end. */
const g = globalThis as any; const KEYS = ['window', 'location', 'history', 'localStorage'];
const had = KEYS.map((k) => [k, Object.getOwnPropertyDescriptor(g, k)] as const);
export const store = new Map<string, string>(); export const win = new EventTarget();
export const place = { pathname: '/hus/stue' };
const def = (k: string, value: unknown) => Object.defineProperty(g, k, { value, configurable: true, writable: true });
def('window', win); def('location', place);
def('history', { pushState: (_a: unknown, _b: unknown, p: string) => { place.pathname = p; } });
def('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
export const restore = () => { for (const [k, d] of had) if (d) Object.defineProperty(g, k, d); else delete g[k]; };
