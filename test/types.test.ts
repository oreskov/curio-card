/* Two targets, timers, humidifiers, updates, and dates and times: what the card makes of each state. */
import { fmtDay, partsOf } from '../src/engine/dates';
import { buildItem, kindOf } from '../src/engine/model';
import { isRange, timerLeft } from '../src/render/more';
import { scaleOf } from '../src/render/scale';

export function run() {
  let passed = 0; const messages: string[] = [];
  const eq = (name: string, got: unknown, want: unknown) => { if (JSON.stringify(got) === JSON.stringify(want)) passed++; else messages.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const so = (entity_id: string, state: string, attributes: object = {}) => ({ entity_id, state, attributes, last_changed: '', last_updated: '' }) as any;
  const hass = (s: any, o: object = {}) => ({ states: { [s.entity_id]: s }, ...o }) as any;
  const item = (s: any, cfg: object = {}, o: object = {}) => buildItem(hass(s, o), { entity: s.entity_id } as any, 'k', { layout: 'tiles', ...cfg } as any, ((k: string) => k) as any, 'en');

  // kinds
  for (const [id, k] of [['humidifier.x', 'humidifier'], ['timer.x', 'timer'], ['update.x', 'update'], ['input_datetime.x', 'date'], ['date.x', 'date'], ['time.x', 'date'], ['datetime.x', 'date'], ['switch.x', 'toggle'], ['siren.x', 'toggle'], ['calendar.x', 'text']]) eq(id, kindOf(id), k);

  // two targets only stand when there is no single one
  const cl = (a: object) => so('climate.x', 'heat_cool', { current_temperature: 21, ...a });
  eq('two targets', isRange(cl({ temperature: null, target_temp_low: 20, target_temp_high: 24 })), true);
  eq('one target wins', isRange(cl({ temperature: 21, target_temp_low: 20, target_temp_high: 24 })), false);
  eq('off, both empty', isRange(cl({ temperature: null, target_temp_low: null, target_temp_high: null })), false);
  eq('a target of zero', isRange(cl({ target_temp_low: 0, target_temp_high: 5 })), true);
  eq('line with two', item(cl({ target_temp_low: 20, target_temp_high: 24, hvac_action: 'idle' })).sub, 'target 20° to 24° · hvac_idle');
  eq('line with one', item(cl({ temperature: 22, hvac_action: 'heating' })).sub, 'target 22° · hvac_heating');
  eq('two marks', scaleOf({ kind: 'climate', id: 'climate.x', so: cl({ target_temp_low: 20, target_temp_high: 24, current_temperature: 22 }) } as any), { at: 0.5, mark: 0.3, mark2: 0.7 });

  // timers
  eq('idle shows its time', timerLeft(so('timer.x', 'idle', { duration: '0:06:30' })), 390);
  eq('more than a day', timerLeft(so('timer.x', 'idle', { duration: '1 day, 2:00:00' })), 93600);
  eq('paused shows what is left', timerLeft(so('timer.x', 'paused', { duration: '1:00:00', remaining: '0:11:20' })), 680);
  eq('running past its end', timerLeft(so('timer.x', 'active', { finishes_at: '2020-01-01T00:00:00Z' })), 0);
  eq('running without an end', timerLeft(so('timer.x', 'active', {})), 0);

  // humidifiers
  const hu = item(so('humidifier.x', 'on', { current_humidity: 63, humidity: 50, action: 'drying' }));
  eq('humidity now', [hu.value, hu.unit, hu.sub, hu.active], ['63', '%', 'target 50 % · hum_drying', true]);
  eq('no measurement', item(so('humidifier.x', 'on', { humidity: 45 })).unit, '');

  // updates
  eq('versions', item(so('update.x', 'on', { installed_version: '1.0', latest_version: '1.1' })).sub, '1.0 → 1.1');
  eq('skipped', item(so('update.x', 'off', { installed_version: '1.0', latest_version: '1.1', skipped_version: '1.1' })).value, 'up_skipped');
  eq('an older one was skipped', item(so('update.x', 'on', { installed_version: '1.0', latest_version: '1.2', skipped_version: '1.1' })).sub, '1.0 → 1.2');

  // dates
  const at = (s: any, o: object = {}) => { const p = partsOf(hass(s, o), s)!; return [p.y, p.m, p.d, p.h, p.mi, p.date, p.time, p.set]; };
  eq('date and time', at(so('input_datetime.x', '2026-12-24 17:15:00', { has_date: true, has_time: true })), [2026, 12, 24, 17, 15, true, true, true]);
  eq('only a date', at(so('input_datetime.x', '2026-12-24', { has_date: true, has_time: false })).slice(5), [true, false, true]);
  const server = { locale: { time_zone: 'server' }, config: { time_zone: 'Europe/Copenhagen' } };
  eq('winter time', at(so('datetime.x', '2026-12-24T16:15:00+00:00'), server).slice(0, 5), [2026, 12, 24, 17, 15]);
  eq('summer time', at(so('datetime.x', '2026-07-01T22:30:00+00:00'), server).slice(0, 5), [2026, 7, 2, 0, 30]);
  const back = (y: number, m: number, d: number, h: number, mi: number) => { const s = so('datetime.x', '2026-01-01T12:00:00+00:00'); const p = partsOf(hass(s, server), s)!; return p.iso({ ...p, y, m, d, h, mi }); };
  eq('back in winter', back(2026, 12, 24, 17, 15), '2026-12-24T16:15:00.000Z');
  eq('back in summer', back(2026, 7, 2, 0, 30), '2026-07-01T22:30:00.000Z');
  eq('the evening before the change', back(2026, 3, 28, 23, 30), '2026-03-28T22:30:00.000Z');
  eq('the morning after the change', back(2026, 3, 29, 4, 0), '2026-03-29T02:00:00.000Z');
  const never = so('datetime.x', 'unknown');
  eq('never set', partsOf(hass(never), never)!.set, false);
  const nv = item(never);
  eq('never set can still be set', [nv.value, nv.unavailable, nv.active], ['dt_unset', false, false]);
  eq('gone is gone', item(so('datetime.x', 'unavailable')).unavailable, true);
  const now = new Date();
  const p = (y: number) => ({ y, m: now.getMonth() + 1, d: 15 }) as any;
  eq('no year close by', /\d{4}/.test(fmtDay(p(now.getFullYear()), 'en')), false);
  eq('the year far off', /\d{4}/.test(fmtDay(p(now.getFullYear() + 2), 'en')), true);
  return { passed, failed: messages.length, messages };
}
