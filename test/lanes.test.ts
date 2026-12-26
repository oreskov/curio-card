/* Buttons moved about: which place a button stands in, and how a new order is written. */
import { laneOf } from '../src/buttons';
import { laneRoom } from '../src/separator';
import { buttonLanes } from '../src/welcome-data';
import { placed } from '../src/editor/lanes';
import { audit } from '../src/editor/migrate';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; messages.push(m); } };
  const eq = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);

  eq([laneOf({}, 'center'), laneOf({ place: 'left' }, 'center'), laneOf({ place: 'x' }, 'right'), laneOf(null, 'left')], ['center', 'left', 'right', 'left'], 'its own place, else the shared one');
  for (const [n, want] of [[1, ['center']], [2, ['left', 'right']], [3, ['left', 'center', 'right']], [6, ['left', 'left', 'center', 'center', 'right', 'right']]] as [number, string[]][])
    eq(Array.from({ length: n }, (_, i) => laneOf(null, 'spread', i, n)), want, `${n} spread out`);

  const room = (c: any) => { const r = laneRoom({ type: 'x', mode: 'separator', ...c } as any); return [r.lanes, r.split, r.base]; };
  eq(room({}), [true, false, 'center'], 'a line'); eq(room({ buttons_place: 'right' }), [true, false, 'right'], 'the shared place');
  eq(room({ style: 'heading', title: 'A', align: 'center' }), [true, true, 'right'], 'a title in the middle has a line on either side');
  eq(room({ style: 'meter', title: 'A' }), [true, false, 'left'], 'a meter'); eq(room({ style: 'meter', title: 'A', align: 'center' }), [false, false, 'left'], 'a meter with its title in the middle');

  const w = (b: any, c: any = {}) => buttonLanes({ type: 'buttons', ...b }, c);
  eq([w({}), w({ align: 'right' }), w({}, { text_align: 'center' }), w({ fill: true }), w({ place: 'side' })], ['left', 'right', 'center', undefined, undefined], 'Velkomst');

  const list: any[] = [{ name: 'a' }, { name: 'b', place: 'left' }, { name: 'c' }]; const before = JSON.stringify(list);
  eq(placed(list, [{ key: 2, lane: 'left' }, { key: 1, lane: 'center' }, { key: 0, lane: 'right' }], () => 'center'), [{ name: 'c', place: 'left' }, { name: 'b' }, { name: 'a', place: 'right' }], 'the new order, and only the places that differ');
  ok(JSON.stringify(list) === before, 'the list itself is not touched');

  // Ryd op
  const b = [{ name: 'a', place: 'left', tap_action: { action: 'navigate', navigation_path: '/a' } }];
  for (const c of [{ mode: 'separator', buttons: b }, { mode: 'welcome', blocks: [{ type: 'buttons', buttons: b }] }, { filter: { include: [] }, title_buttons: b }]) eq(audit({ type: 'x', ...c } as any).changes, [], `Ryd op leaves the place alone: ${JSON.stringify(c).slice(0, 40)}`);
  return { passed, failed, messages };
}
