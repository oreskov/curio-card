/* The needle of Instrument's scale: what each kind of number is measured against. */
import { scaleOf } from '../src/render/scale';

export function run() {
  let passed = 0; const messages: string[] = [];
  const eq = (name: string, got: unknown, want: unknown) => { if (JSON.stringify(got) === JSON.stringify(want)) passed++; else messages.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const it = (kind: string, o: object = {}, a: object = {}, id = 'sensor.x') => ({ kind, id, so: { attributes: a }, ...o }) as any;
  eq('percent', scaleOf(it('number', { num: 63, level: 0.63 })), { at: 0.63 });
  eq('light', scaleOf(it('light', { level: 0.8 })), { at: 0.8 });
  eq('light off', scaleOf(it('light')), null);
  eq('battery has its bar', scaleOf(it('battery', { num: 50, level: 0.5 })), null);
  eq('between lowest and highest', scaleOf(it('number', { num: 20 }), [10, 15, 30]), { at: 0.5 });
  eq('a new highest', scaleOf(it('number', { num: 40 }), [10, 30]), { at: 1 });
  eq('never moved', scaleOf(it('number', { num: 5 }), [5, 5]), { at: 0.5 });
  eq('no history yet', scaleOf(it('number', { num: 5 })), {});
  eq('own limits', scaleOf(it('number', { num: 0 }, { min: -10, max: 10 }, 'number.bas'), [0, 9]), { at: 0.5 });
  eq('limits as text', scaleOf(it('number', { num: 25 }, { min: '0', max: '100' }, 'input_number.x')), { at: 0.25 });
  eq('thermostat on target', scaleOf(it('climate', { num: 22 }, { current_temperature: 22, temperature: 22 })), { at: 0.5, mark: 0.5 });
  eq('thermostat far below', scaleOf(it('climate', { num: 5 }, { current_temperature: 5, temperature: 22 })), { at: 0, mark: 0.5 });
  eq('fahrenheit', scaleOf(it('climate', { num: 75 }, { current_temperature: 75, temperature: 70, max_temp: 95 })), { at: 0.75, mark: 0.5 });
  eq('thermostat without a target', scaleOf(it('climate', { num: 19 }, { current_temperature: 19, temperature: null })), null);
  eq('text', scaleOf(it('text')), null);
  return { passed, failed: messages.length, messages };
}
