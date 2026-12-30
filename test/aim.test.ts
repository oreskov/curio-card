/* A condition about the rules' own entity names none. Choosing another entity ties it to that one, and choosing the own one again unties it. */
import { aimAt } from '../src/editor/sentence';
import type { Condition } from '../src/types';

export function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const is = (what: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`); } };
  const hass = { states: { 'light.a': { state: 'on' }, 'sensor.t': { state: '21.5' } } } as any; const own = 'light.a';
  const c: Condition = { field: 'state', operator: 'is_not', value: 'unavailable' };
  is('another entity', aimAt(c, 'sensor.t', hass, own), { ...c, entity: 'sensor.t' });
  is('the own one is not written', aimAt(c, own, hass, own), c);
  is('an emptied field keeps the suggestion', aimAt(c, ' ', hass, own), c);
  is('nothing to save when nothing changed', aimAt(c, own, hass, own) === c, true);
  is('back to the own one', aimAt({ ...c, entity: 'sensor.t', match: 'all' }, own, hass, own), c);
  is('the time stays on the way back', aimAt({ ...c, entity: 'sensor.t', for: '00:10:00' }, own, hass, own), { ...c, for: '00:10:00' });
  is('a number just started', aimAt({ field: 'state', operator: 'is', value: '' }, 'sensor.t', hass, own), { field: 'state', operator: 'gt', value: '', entity: 'sensor.t' });
  is('a word just started', aimAt({ field: 'state', operator: 'is', value: '', entity: '' }, 'light.a', hass), { field: 'state', operator: 'is', value: '', entity: 'light.a' });
  is('a value already written keeps its comparison', aimAt({ field: 'state', operator: 'is', value: '20' }, 'sensor.t', hass, own).operator, 'is');
  is('a pattern is kept as typed', aimAt({ ...c, entity: 'sensor.t' }, 'light.*', hass, own).entity, 'light.*');
  is('emptied without an own entity', aimAt({ ...c, entity: 'sensor.t' }, '', hass).entity, '');
  return { passed, failed, messages };
}
