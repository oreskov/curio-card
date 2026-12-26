/* A button that is cut stays where it is, dimmed, until it is pasted: then it is taken out of its old place in the same change.
   Here is where it stands in the card's settings, also after something else on the card is changed in the meantime. */
export type Path = (string | number)[];
/** at: the clipboard's stamp. json: the button as it was last seen. n: how many just like it the card has */
export interface Cut { at: number; path: Path; json: string; n: number; len: number; /** where it stands once something is put in above it, in the same change */ now?: Path }

const LISTS = ['buttons', 'title_buttons', 'menu'];
export const at = (o: any, p: Path): any => p.reduce((x, k) => x?.[k], o);
/** every button on the card, wherever it stands */
function* all(o: any, p: Path = []): Generator<[any, Path]> {
  if (!o || typeof o !== 'object') return;
  for (const k of Object.keys(o)) {
    const v = o[k]; const q = [...p, Array.isArray(o) ? Number(k) : k];
    if (Array.isArray(o) && LISTS.includes(p[p.length - 1] as string) && v && typeof v === 'object') yield [v, q];
    yield* all(v, q);
  }
}
const list = (cfg: any, p: Path): any[] => { const l = at(cfg, p.slice(0, -1)); return Array.isArray(l) ? l : []; };
const like = (cfg: any, json: string) => [...all(cfg)].filter(([b]) => JSON.stringify(b) === json).map(([, p]) => p);

export function cutFrom(cfg: any, b: unknown, stamp: number): Cut | undefined {
  const path = [...all(cfg)].find(([x]) => x === b)?.[1]; if (!path) return undefined;
  const json = JSON.stringify(b); return { at: stamp, path, json, n: like(cfg, json).length, len: list(cfg, path).length };
}

/** where the button is now. It may have been moved or changed since it was cut. Undefined: it is gone, or can't be told from others */
export function follow(cfg: any, c: Cut): Cut | undefined {
  const same = like(cfg, c.json); const l = list(cfg, c.path); const i = c.path[c.path.length - 1] as number; const home = c.path.slice(0, -1);
  const to = (path: Path, json = c.json, n = same.length): Cut => ({ ...c, path, json, n, len: list(cfg, path).length });
  if (l[i] && JSON.stringify(l[i]) === c.json) return to(c.path);
  // one fewer like it, in a list that is as long as before: it was changed
  if (same.length === c.n - 1 && l.length === c.len && l[i] && typeof l[i] === 'object') { const json = JSON.stringify(l[i]); return to(c.path, json, like(cfg, json).length); }
  if (same.length !== c.n) return undefined;
  const k = l.findIndex((b) => JSON.stringify(b) === c.json);
  return k >= 0 ? to([...home, k]) : same.length === 1 ? to(same[0]) : undefined;
}

/** the settings without it. was: before it was pasted. If it can't be found for certain it stays, so nothing is ever lost */
export function takeOut<T>(next: T, was: any, c: Cut): T {
  const q = c.now ?? c.path; const b = at(was, c.path); const x = at(next, q);
  const p = x && (x === b || JSON.stringify(x) === c.json) ? q : [...all(next)].find(([y]) => y === b)?.[1];
  if (!p) return next;
  const cut = (o: any, d: number): any => {
    const k = p[d];
    if (d === p.length - 1) return (o as any[]).filter((_, i) => i !== k);
    const v = cut(o[k], d + 1); const n: any = Array.isArray(o) ? [...o] : { ...o };
    // a message without buttons has no list, as when the last one is removed by hand
    if (!v.length && d === p.length - 2 && p.includes('alerts') && k !== 'menu') delete n[k]; else n[k] = v;
    return n;
  };
  return cut(next, 0);
}
/** is this list the one it stands in? */
export const standsIn = (cfg: any, c: Cut, l: unknown[]) => l.includes(at(cfg, c.path));
/** the same button, when something is put in under this row, in the list the row stands in */
export function under(cfg: any, c: Cut, row: unknown): Cut {
  const r = [...all(cfg)].find(([y]) => y === row)?.[1]; if (!r) return c;
  const d = r.length - 1; const k = c.path[d];
  return r.slice(0, d).every((x, i) => x === c.path[i]) && (k as number) > (r[d] as number) ? { ...c, now: [...c.path.slice(0, d), (k as number) + 1, ...c.path.slice(d + 1)] } : c;
}
/** a list with something put in under row i, and one with row k moved to just under row i */
export const putUnder = <T>(l: T[], i: number, x: T): T[] => [...l.slice(0, i + 1), x, ...l.slice(i + 1)];
export const moveUnder = <T>(l: T[], k: number, i: number): T[] => { const n = [...l]; const [x] = n.splice(k, 1); n.splice(i + (k > i ? 1 : 0), 0, x); return n; };
