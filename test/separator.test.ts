/* mode: separator for each person: who sees the line, and what somebody has of their own. */
import { lineFor, SEP_KEYS, SEP_MINE } from '../src/separator';
import { putPersonal, sees } from '../src/viewer';
import { audit } from '../src/editor/migrate';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; messages.push(m); } };
  const eq = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);
  const A = { id: 'u1', name: 'Alma' }, V = { id: 'u2', name: 'Viggo' }, N = { id: 'new', name: '' };
  const c: any = { type: 'x', mode: 'separator', theme: 'glass', scheme: 'dark', color: 'red', title: 'Stuen', icon: 'mdi:sofa', motion: 'always', buttons: [{ name: 'a' }], for: ['u1', 'u2'],
    looks: { u1: { theme: 'aurora' }, viggo: { title: null, icon: 'mdi:tent', buttons: [], for: [], mode: 'welcome' }, z: null } };

  // what a person gets
  const a: any = lineFor(c, A), v: any = lineFor(c, V);
  eq([a.theme, a.scheme, a.color, a.title, a.motion], ['aurora', undefined, undefined, 'Stuen', 'always'], 'the look is whole, the rest lies on top');
  eq([v.theme, v.color, v.title, v.icon], ['glass', undefined, undefined, 'mdi:tent'], 'by name, a missing theme is the shared one, null is nothing');
  eq([v.buttons.length, v.for, v.mode, v.looks], [1, ['u1', 'u2'], 'separator', undefined], 'the buttons, who sees it and the kind are shared');
  ok(lineFor(c, N) === c && lineFor(c, { id: 'z', name: '' }) === c, 'nobody in particular gets the shared one');
  ok(lineFor(c, A) === a, 'the same object again');
  for (const looks of [undefined, null, 'x', [], {}]) { const d: any = { type: 'x', looks }; ok(lineFor(d, A) === d, `looks ${JSON.stringify(looks)} changes nothing`); }
  ok(sees(c, V) && !sees(c, N), 'who sees the line');

  // a change made for one person
  const put = (key: string, p: any) => ({ ...c, ...putPersonal(c, key, p, SEP_MINE) });
  eq(put('u1', { title: 'Mit' }).looks.u1, { theme: 'aurora', title: 'Mit' }, 'own title');
  eq(put('u1', { title: undefined }).looks.u1, { theme: 'aurora', title: null }, 'emptied');
  eq(put('viggo', { title: 'Stuen', icon: 'mdi:sofa' }).looks.viggo, { buttons: [], for: [], mode: 'welcome' }, 'the same as the shared one is not written');
  eq(put('u1', { color: 'red' }).looks.u1, { theme: 'aurora', color: 'red' }, 'a colour is always written, a look is whole');
  { const n = put('u1', { buttons: [], theme: 'pulse' }); eq([n.buttons, n.looks.u1, n.theme], [[], { theme: 'pulse' }, 'glass'], 'the list of buttons is changed for everybody'); }
  eq(c.looks.u1, { theme: 'aurora' }, 'the settings themselves are never touched');
  for (const k of SEP_KEYS) { const n = put('u1', { [k]: 'x' }); ok(SEP_MINE.keys.has(k) ? (lineFor(n, A) as any)[k] === 'x' && n[k] === c[k] : n[k] === 'x' || k === 'looks', `${k} lands in the right place`); }

  // Ryd op
  const before = JSON.stringify(c); const r = audit(c); ok(JSON.stringify(c) === before, 'the audit works on a copy');
  eq((r.next as any).looks.viggo, { title: null, icon: 'mdi:tent' }, 'what cannot be somebody\'s own goes, null stays');
  eq((audit({ ...c, looks: { u1: { theme: 'aurora', thickness: 'x', style: 'nope', length: 50 } } } as any).next as any).looks.u1, { theme: 'aurora', length: 50 }, 'values that are never read go');
  ok((audit({ ...c, looks: 'x' } as any).next as any).looks === undefined, 'looks that is not a list of people goes');
  return { passed, failed, messages };
}
