/* A house with many users: who is shown right away in the editor, and how a long list of names is told. */
import { near, whoText, type User } from '../src/editor/viewers';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  const users = (n: number): User[] => Array.from({ length: n }, (_, i) => ({ id: `u${i}`, name: `N${i}`, color: '' }));
  const ids = (l: User[]) => l.map((u) => u.id.slice(1)).join();
  const t: any = (k: string) => ({ we_except: 'not {n}', we_only: 'only {n}', wc_and: 'and', we_others: '{n} others' } as Record<string, string>)[k] ?? k;

  eq(near(users(8), () => false).length, 8, 'eight are all shown');
  eq(ids(near(users(30), () => false)), '0,1,2,3,4', 'of many, the first five');
  eq(ids(near(users(30), (u) => u.id === 'u20')), '0,1,2,3,20', 'the ones that matter are always there, in the same order as the list');
  eq(near(users(30), (u) => Number(u.id.slice(1)) > 9).length, 20, 'all that matter');
  eq(near(users(30), () => true, 5, 8).length, 8, 'and no more than there is room for');

  const not_for = users(6).map((u) => u.id);
  eq(whoText(t, { not_for }, users(8)), 'not N0, N1, N2, N3, N4 and N5', 'few users: every name');
  eq(whoText(t, { not_for }, users(30)), 'not N0, N1, N2 and 3 others', 'many users: the first names');
  eq(whoText(t, { not_for }, users(30), true), 'not N0, N1, N2, N3, N4 and N5', 'the tooltip has every name');
  return { passed, failed, messages };
}
