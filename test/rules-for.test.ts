/* "for" on a condition: "in more than 10 min". Reading every way a duration can be written, then the hard cases:
   the value moves while the condition holds, attributes, other entities with any/all/none and wildcards,
   a restart of Home Assistant, Find med regler re-testing when the time runs out, and broken durations. */
import { parseFor, formatFor, condMatches, condComplete, cleanRules, createFilterEngine, createColorRules, clock, takeWake } from '../src/engine/filter';
import type { Condition } from '../src/types';

export async function run() {
  const messages: string[] = [];
  let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; if (messages.length < 40) messages.push(m); } };
  let NOW = Date.parse('2026-12-22T12:00:00Z');
  clock.now = () => NOW;
  const ago = (min: number) => new Date(NOW - min * 60000).toISOString();
  const st = (id: string, state: string, changedMin: number, attrs: Record<string, unknown> = {}, updatedMin = changedMin) =>
    ({ entity_id: id, state, attributes: { friendly_name: id, ...attrs }, last_changed: ago(changedMin), last_updated: ago(updatedMin), context: {} } as any);
  const hass: any = { states: {}, entities: {}, devices: {}, areas: {}, floors: {}, labels: {} };
  const set = (so: any) => { hass.states = { ...hass.states, [so.entity_id]: so }; };
  const m = (c: Condition, id: string) => condMatches(c, { id, so: hass.states[id], hass });

  // 1. reading durations
  const P: [unknown, number | null][] = [
    ['00:10:00', 600], ['0:10', 600], ['1:30', 5400], ['01:00:30', 3630], ['10 min', 600], ['10min', 600], ['10m', 600], ['10 minutter', 600],
    ['1 time', 3600], ['2 timer', 7200], ['2t', 7200], ['2h', 7200], ['1t 30m', 5400], ['1 time og 30 minutter', 5400], ['1 hour and 30 minutes', 5400],
    ['45s', 45], ['45 sek', 45], ['90', 90], [90, 90], ['1 døgn', 86400], ['2 days', 172800], ['1,5 t', 5400], ['0.5h', 1800],
    [{ minutes: 10 }, 600], [{ hours: 1, minutes: 30 }, 5400], [{ days: 1 }, 86400],
    ['', null], [null, null], [undefined, null], [0, null], ['0', null], ['00:00:00', null], [-5, null], ['abc', null], ['10 furlongs', null],
    ['10 min x', null], [{}, null], [{ weeks: 1 }, null], [{ minutes: -1 }, null], [{ minutes: 'x' }, null], ['1:75', null], [NaN, null], [Infinity, null],
  ];
  for (const [v, s] of P) { const r = parseFor(v); ok(r === (s === null ? null : s * 1000), `parseFor(${JSON.stringify(v)}) = ${r}, expected ${s === null ? null : s * 1000}`); }
  ok(formatFor(600000) === '00:10:00' && formatFor(5400000) === '01:30:00' && formatFor(45000) === '00:00:45', 'formatFor');
  for (const ms of [1000, 60000, 600000, 5400000, 86400000]) ok(parseFor(formatFor(ms)) === ms, `round trip ${ms}`);

  // 2. own state: door open for 10 min
  const door: Condition = { field: 'state', operator: 'is', value: 'on', for: '00:10:00' };
  set(st('binary_sensor.door', 'on', 4));
  takeWake();
  ok(!m(door, 'binary_sensor.door'), 'open 4 min: not yet');
  ok(takeWake() === NOW + 6 * 60000, 'wakes when the 10 min are up');
  NOW += 6 * 60000 + 1;
  ok(m(door, 'binary_sensor.door'), 'open 10 min: yes, without a new state');
  set(st('binary_sensor.door', 'off', 0));
  ok(!m(door, 'binary_sensor.door'), 'closed: no');
  set(st('binary_sensor.door', 'on', 0));
  ok(!m(door, 'binary_sensor.door'), 'opened again: starts over');
  ok(m({ field: 'state', operator: 'is', value: 'on' }, 'binary_sensor.door'), 'without for it matches at once');

  // 3. numbers that move while the condition holds: battery under 20 % for 30 min
  const low: Condition = { field: 'state', operator: 'lt', value: '20', for: '30 min' };
  set(st('sensor.bat', '19', 10));
  ok(!m(low, 'sensor.bat'), 'under 20 for 10 min: not yet');
  NOW += 15 * 60000;
  set(st('sensor.bat', '18', 0)); // the value moved: last_changed is new, but it has been under 20 all along
  ok(!m(low, 'sensor.bat'), 'after 25 min: not yet');
  NOW += 6 * 60000;
  ok(m(low, 'sensor.bat'), 'after 31 min: yes, though the value changed 6 min ago');
  set(st('sensor.bat', '25', 0));
  ok(!m(low, 'sensor.bat'), 'charged: no');
  set(st('sensor.bat', '17', 0));
  ok(!m(low, 'sensor.bat'), 'low again: starts over');
  set(st('sensor.bat', 'unavailable', 0));
  ok(!m(low, 'sensor.bat'), 'unavailable: no');

  // 4. attributes count from last_updated (any change on the entity), never too early
  const hot: Condition = { field: 'attribute', attribute: 'temperature', operator: 'gt', value: '25', for: '10 min' };
  set(st('climate.stue', 'heat', 60, { temperature: 26 }, 5));
  ok(!m(hot, 'climate.stue'), 'attribute: counts from last_updated (5 min), not last_changed (60 min)');
  NOW += 5 * 60000 + 1;
  ok(m(hot, 'climate.stue'), 'attribute: after 10 min yes');

  // 5. other entities with any / all / none and wildcards
  set(st('binary_sensor.w1', 'on', 20)); set(st('binary_sensor.w2', 'on', 3)); set(st('binary_sensor.w3', 'off', 30));
  set(st('light.x', 'on', 0));
  const w = (match: any): Condition => ({ field: 'state', operator: 'is', value: 'on', entity: 'binary_sensor.w*', match, for: '10 min' });
  ok(m(w('any'), 'light.x'), 'any window open 10 min: w1 yes');
  ok(!m(w('all'), 'light.x'), 'all windows open 10 min: no');
  ok(!m(w('none'), 'light.x'), 'no window open 10 min: no (w1 is)');
  ok(m({ ...w('none'), entity: 'binary_sensor.w2, binary_sensor.w3' }, 'light.x'), 'none of w2, w3 open 10 min: yes (w2 only 3 min)');
  takeWake();
  m({ ...w('all'), entity: 'binary_sensor.w1, binary_sensor.w2' }, 'light.x');
  ok(takeWake() === Date.parse(hass.states['binary_sensor.w2'].last_changed) + 600000, 'all: wakes when the last one is due');
  NOW += 7 * 60000 + 1;
  ok(m({ ...w('all'), entity: 'binary_sensor.w1, binary_sensor.w2' }, 'light.x'), 'all: after 7 more min yes');
  ok(!m({ ...w('any'), entity: 'binary_sensor.gone_*' }, 'light.x'), 'wildcard that finds nothing: no');
  ok(m({ ...w('none'), entity: 'binary_sensor.gone_*' }, 'light.x'), 'none with nothing found: yes, as without for');

  // 6. a restart of Home Assistant: every last_changed is the restart, so the time starts over (as in HA itself)
  const T0 = NOW;
  set(st('binary_sensor.door2', 'on', 120));
  ok(m(door, 'binary_sensor.door2'), 'open 2 h: yes');
  const fresh: Condition = { ...door };
  set(st('binary_sensor.door3', 'on', 1)); // restart one minute ago, the card is reloaded too (new condition object)
  ok(!m(fresh, 'binary_sensor.door3'), 'after restart: counts from the restart');
  ok(NOW === T0, 'clock');

  // 7. broken durations: the condition is unfinished and skipped, as any unfinished one in v2
  ok(!condComplete({ field: 'state', operator: 'is', value: 'on', for: 'abc' }), 'for: abc is unfinished');
  ok(condComplete({ field: 'state', operator: 'is', value: 'on', for: '' }), 'empty for = no duration');
  ok(cleanRules([{ conditions: [{ field: 'domain', operator: 'is', value: 'light' }, { field: 'state', operator: 'is', value: 'on', for: 'x' } as any] }])[0].length === 1, 'cleanRules skips a broken for');

  // 8. Find med regler re-tests an entity when its time runs out, with no new state
  hass.states = {};
  set(st('binary_sensor.d1', 'on', 8)); set(st('binary_sensor.d2', 'on', 15)); set(st('binary_sensor.d3', 'off', 15));
  const eng = createFilterEngine({ include: [{ conditions: [{ field: 'domain', operator: 'is', value: 'binary_sensor' }, { field: 'state', operator: 'is', value: 'on', for: '10 min' }] }] })!;
  ok(JSON.stringify(eng.update(hass)) === '["binary_sensor.d2"]', 'find: d2 only');
  ok(takeWake() === NOW + 2 * 60000, 'find: wakes for d1');
  ok(JSON.stringify(eng.update(hass)) === '["binary_sensor.d2"]', 'find: same before time');
  NOW += 2 * 60000 + 1;
  ok(JSON.stringify([...eng.update(hass)].sort()) === '["binary_sensor.d1","binary_sensor.d2"]', 'find: d1 joins when its 10 min are up');
  ok(takeWake() === Infinity, 'find: nothing more to wait for');
  // Undtagen with for: leave out what has been on for long
  const eng2 = createFilterEngine({ include: [{ conditions: [{ field: 'domain', operator: 'is', value: 'binary_sensor' }] }], exclude: [{ conditions: [{ field: 'state', operator: 'is', value: 'on', for: '1 t' }] }] })!;
  ok(eng2.update(hass).length === 3, 'undtagen with for: nothing left out yet');

  // 9. colour rules with for
  const cr = createColorRules([{ conditions: [{ field: 'state', operator: 'is', value: 'on', for: '00:20:00' }], color: 'red' }, { conditions: [{ field: 'state', operator: 'is', value: 'on' }], color: 'blue' }])!;
  const col = (id: string) => cr({ id, so: hass.states[id], hass })?.color;
  ok(col('binary_sensor.d1') === 'blue' && col('binary_sensor.d2') === 'blue', 'colour: on less than 20 min is blue');
  NOW += 8 * 60000;
  ok(col('binary_sensor.d2') === 'red', 'colour: on 25 min is red');
  return { passed, failed, messages };
}
