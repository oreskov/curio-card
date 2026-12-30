/* The two nights a year when the clocks change: a day has 23 or 25 hours, and "tomorrow" is still the next date.
   And a clock time is never split between two lines. */
import { buildModel, nextDay, priceAhead, topicBits, type WelcomeConfig } from '../src/welcome-data';
import { momentIn } from '../src/engine/dates';
import { translator } from '../src/i18n';
import { clock } from '../src/engine/filter';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  const t = translator('da'); const was = clock.now; let NOW = 0; clock.now = () => NOW;
  // the house's own zone, so the test gives the same wherever it runs
  const hass: any = { states: {}, entities: {}, devices: {}, areas: {}, floors: {}, user: { id: 'u1', name: 'Anna' }, language: 'da', config: { time_zone: 'Europe/Copenhagen' }, locale: { language: 'da', time_format: '24', time_zone: 'server' }, localize: () => '' };
  const set = (id: string, state: string, attributes: any = {}) => { hass.states = { ...hass.states, [id]: { entity_id: id, state, attributes: { friendly_name: id, ...attributes }, last_changed: '', last_updated: '' } }; };

  eq(['2026-10-25', '2026-03-28', '2026-12-31', '2028-02-28'].map(nextDay), ['2026-10-26', '2026-03-29', '2027-01-01', '2028-02-29'], 'the day after');
  const at = (d: number, mo: number, h: number, mi = 0) => new Date(momentIn({ y: 2026, m: mo, d, h, mi }, 'Europe/Copenhagen')).toISOString();
  eq([at(28, 3, 12), at(29, 3, 12), at(24, 10, 12), at(25, 10, 12)], ['2026-03-28T11:00:00.000Z', '2026-03-29T10:00:00.000Z', '2026-10-24T10:00:00.000Z', '2026-10-25T11:00:00.000Z'], 'a clock time on each side of the change');

  // tomorrow's weather
  const c: WelcomeConfig = { type: '', mode: 'welcome', weather: 'weather.x', blocks: [{ type: 'weather' }] } as any;
  set('weather.x', 'sunny', { temperature: 10 });
  const fc = (y: string, d: string[]) => d.map((x, i) => ({ datetime: `${y}-${x}T10:00:00Z`, condition: 'rainy', temperature: 20 + i }));
  const note = (now: string, f: any[]) => { NOW = Date.parse(now); return /2\d/.exec(buildModel(hass, c, { id: 'u1', name: 'Anna' }, f, t, 'da').parts.find((p) => p.e === 'weather.x')?.note ?? '')?.[0]; };
  eq(note('2026-10-24T22:30:00Z', fc('2026-10', ['25', '26', '27'])), '21', '00:30 on the day with 25 hours');
  eq(note('2026-03-28T22:30:00Z', fc('2026-03', ['28', '29', '30'])), '21', '23:30 before the day with 23 hours');
  eq(note('2026-06-10T10:00:00Z', fc('2026-06', ['10', '11', '12'])), '21', 'an ordinary day');

  // a sensor that says at which clock time tomorrow the price is lowest
  set('sensor.low', '0.5', { at: '17:00:00' }); const low = () => new Date(priceAhead(hass, { entity: 'sensor.low', show: 'tomorrow_min', as_is: true }, NOW)!.at!).toISOString();
  NOW = Date.parse('2026-10-24T10:00:00Z'); eq(low(), '2026-10-25T16:00:00.000Z', 'tomorrow at 17 after the clocks go back');
  NOW = Date.parse('2026-03-28T10:00:00Z'); eq(low(), '2026-03-29T15:00:00.000Z', 'tomorrow at 17 after the clocks go forward');
  NOW = Date.parse('2026-06-10T10:20:30Z'); eq(low(), '2026-06-11T15:00:00.000Z', 'an ordinary day');

  // the time is one piece
  const say = (x: any, lang = 'da') => topicBits(hass, c, x, translator(lang), lang)?.map((y) => y.v).join('') ?? '';
  const split = (s: string) => /(kl\.|\d) (\d|[AP]M)/.test(s);
  set('sensor.p', '4', { list: Array.from({ length: 24 }, (_, h) => ({ start: new Date(Date.parse('2026-06-09T22:00:00Z') + h * 36e5).toISOString(), value: h < 15 ? 1 : 4 })) });
  set('calendar.f', 'off', { message: 'Tandlæge', start_time: '2026-06-11 08:15:00' });
  const all = [say({ type: 'price', entity: 'sensor.low', show: 'tomorrow_min', as_is: true }), say({ type: 'calendar', entity: 'calendar.f' })];
  eq(all.map((s) => [/kl\.\u00a0\d/.test(s), split(s)]), all.map(() => [true, false]), `kl. and the hour: ${all.join(' ')}`);
  hass.locale.time_format = '12'; eq(split(say({ type: 'calendar', entity: 'calendar.f' }, 'en')), false, 'and AM or PM in English');
  const texts = ['wc_s_price_u', 'wc_s_price_nu', 'wc_s_price_o', 'wc_s_price_no', 'wc_s_cal', 'we_p_morning', 'we_p_day', 'we_p_evening'];
  eq(texts.filter((k) => !/kl\.\u00a0/.test(t(k))), [], 'every text with kl.');
  clock.now = was;
  return { passed, failed, messages };
}
