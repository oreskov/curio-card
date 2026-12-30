import { clock, met } from '../src/engine/filter';
import { devLook } from '../src/render/device';
import type { Condition, Rule } from '../src/types';

/* "Show only if" on a button, one's own or one that comes by itself: when it is met, and who decides when it is chosen for a sort
   of button and for one of them. */
export async function run() {
  let passed = 0, failed = 0; const messages: string[] = [];
  const is = (name: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${name}: ${JSON.stringify(a)} is not ${JSON.stringify(b)}`); } };
  const at = new Date(clock.now() - 60_000).toISOString();
  const so = (id: string, state: string): any => ({ entity_id: id, state, attributes: {}, last_changed: at, last_updated: at });
  const hass: any = { language: 'en', states: Object.fromEntries([['vacuum.a', 'docked'], ['vacuum.b', 'cleaning'], ['binary_sensor.charging', 'on'], ['select.mop_a', 'low']].map(([i, s]) => [i, so(i, s)])),
    entities: { 'select.mop_a': { entity_id: 'select.mop_a', device_id: 'a', translation_key: 'mop' } }, devices: {} };
  const rule = (...conditions: Partial<Condition>[]): Rule[] => [{ conditions: conditions as Condition[] }];
  const docked = rule({ field: 'state', operator: 'is', value: 'docked' });
  const ask = (r: Rule[] | undefined, id: string) => met(r, id, hass.states[id], hass);

  is('no rules', [ask(undefined, 'vacuum.a'), ask([], 'vacuum.a')], [true, true]);
  is('one that is not finished hides nothing', ask(rule({ field: 'state', operator: 'is', value: '' }), 'vacuum.b'), true);
  is('each entity is asked about itself', [ask(docked, 'vacuum.a'), ask(docked, 'vacuum.b')], [true, false]);
  is('another entity', ask(rule({ field: 'state', operator: 'is', value: 'on', entity: 'binary_sensor.charging' }), 'vacuum.b'), true);
  is('another entity that is gone', ask(rule({ field: 'state', operator: 'is', value: 'on', entity: 'binary_sensor.gone' }), 'vacuum.b'), false);
  is('and between the conditions', ask(rule({ field: 'state', operator: 'is', value: 'docked' }, { field: 'state', operator: 'is', value: 'off', entity: 'binary_sensor.charging' }), 'vacuum.a'), false);
  is('or between the rules', ask([...docked, ...rule({ field: 'state', operator: 'is', value: 'cleaning' })], 'vacuum.b'), true);
  is('for a while', [ask(rule({ field: 'state', operator: 'is', value: 'docked', for: '30s' }), 'vacuum.a'), ask(rule({ field: 'state', operator: 'is', value: 'docked', for: '5m' }), 'vacuum.a')], [true, false]);
  is('an entity that is gone', ask(docked, 'vacuum.gone'), false);

  const all = { 'dev:select:mop': { name: 'Mop', show_if: docked } };
  is('chosen for the sort', devLook(hass, all, 'select.mop_a'), { name: 'Mop', show_if: docked });
  is('one of them without it', devLook(hass, { ...all, 'dev:select.mop_a': { show_if: [] } }, 'select.mop_a'), { name: 'Mop', show_if: [] });
  is('one of them hidden goes on having it', devLook(hass, { ...all, 'dev:select.mop_a': { hidden: true } }, 'select.mop_a')?.show_if, docked);
  return { passed, failed, messages };
}
