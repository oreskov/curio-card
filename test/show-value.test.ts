/* The line's numbers are written as the main value is, and a hidden main value isn't left out of the line. */
import { secondaryLine } from '../src/engine/secondary';
import { buildItem } from '../src/engine/model';
import { translator } from '../src/i18n';

export function run() {
  let passed = 0; const messages: string[] = [];
  const eq = (name: string, got: unknown, want: unknown) => { if (JSON.stringify(got) === JSON.stringify(want)) passed++; else messages.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const hass = { states: {}, config: { unit_system: { temperature: '°C' } } } as any;
  const temps = (a: object, lang = 'da') => secondaryLine(hass, 'climate.a', { entity_id: 'climate.a', state: 'heat', attributes: a } as any, ['climate_temps'], undefined, lang)![0];
  eq('now and target', temps({ current_temperature: 22.2, temperature: 21 }), '22,2 → 21 °C');
  eq('in English', temps({ current_temperature: 22.2, temperature: 21.5 }, 'en'), '22.2 → 21.5 °C');
  eq('two targets', temps({ current_temperature: 22.2, target_temp_low: 20.5, target_temp_high: 23 }), '22,2 → 20,5-23 °C');
  eq('only now', temps({ current_temperature: 22.2 }), '22,2 °C');
  eq('only the target', temps({ temperature: 20.5 }), '→ 20,5 °C');
  eq('neither', temps({}), undefined);
  eq('one decimal, like the main value', temps({ current_temperature: 21.96, temperature: 21 }), '22 → 21 °C');
  const attr = (v: unknown) => secondaryLine(hass, 'sensor.a', { entity_id: 'sensor.a', state: '1', attributes: { x: v } } as any, ['attribute'], 'x', 'da')![0];
  eq('an attribute', [attr(3.25), attr('3.25'), attr([1, 2])], ['3,25', '3.25', '1, 2']);
  eq('a year or an id has no thousands separator', [attr(2026), attr(1234567.5), attr(-12000)], ['2026', '1234567,5', '-12000']);
  // the older key, secondary: attribute, on one entity
  const old = (v: unknown) => { const row = { entity: 'sensor.a', secondary: 'attribute', secondary_attribute: 'x' } as any; return buildItem({ ...hass, states: { 'sensor.a': { entity_id: 'sensor.a', state: '1', attributes: { x: v }, last_changed: '' } } } as any, row, 'k', { type: 'x', entities: [row] } as any, translator('da'), 'da').sub; };
  eq('the same with the older key', [old(2026), old(3.25), old('2.026')], ['2026', '3,25', '2.026']);
  return { passed, failed: messages.length, messages };
}
