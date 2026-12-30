import { momentsOf } from '../src/moments';
import { forgetRuns } from '../src/runs';
import { guessStory, machineOf, readyMade, tellNow, tellsOf } from '../src/stories';
import { stateText } from '../src/engine/model';
/* mode: welcome. Who sees what, the times, the price, the sentence, what needs you now, and the sky through the year. */
import { alertHits, ALERT_PRESETS, blocksOf, buildModel, clockSpot, contentFor, forViewer, hitsOf, hush, isHushed, joinNames, lampsOn, priceNow, priceSlots, priceAhead, guessPrice, roomsOf, roomList, sees, shortOf, skyOf, leanOf, dateText, defaultTap, forScreen, guessOwner, weekOf, timeText, topicBits, type Block, type WelcomeConfig } from '../src/welcome-data';
import { nightness, orbit, skyAt, SKIES, SKINS, topAt } from '../src/welcome-scene';
import { cardKind, switchKind } from '../src/editor/kinds';
import { translator } from '../src/i18n';
import { clock, takeWake } from '../src/engine/filter';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; messages.push(m); } };
  const eq = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);
  const t = translator('da'); const en = translator('en');
  let NOW = +new Date(2026, 2, 18, 17, 54); clock.now = () => NOW;
  const iso = (d: number) => new Date(d).toISOString(); const ago = (min: number) => iso(NOW - min * 60000);
  const hass: any = { states: {}, entities: {}, devices: {}, areas: { bad: { area_id: 'bad', name: 'Badet' } }, floors: {}, user: { id: 'u1', name: 'Anna' }, language: 'da', locale: { language: 'da', time_format: '24' }, localize: () => '' };
  const set = (id: string, state: string, attributes: any = {}, min = 12) => { hass.states = { ...hass.states, [id]: { entity_id: id, state, attributes: { friendly_name: id, ...attributes }, last_changed: ago(min), last_updated: ago(min) } }; };
  const say = (b: ReturnType<typeof topicBits>) => b?.map((x) => x.v).join('').replace(/\u00a0/g, ' ') ?? null;
  const c: WelcomeConfig = { type: '', mode: 'welcome' };

  // who
  const A = { id: 'u1', name: 'Anna' }, J = { id: 'u2', name: 'Jonas' }, N = { id: 'new', name: 'Ny' };
  ok(sees({}, A) && sees({}, N), 'everyone');
  ok(!sees({ not_for: ['u1'] }, A) && sees({ not_for: ['u1'] }, N), 'except one, new users still see it');
  ok(sees({ for: ['u1'] }, A) && !sees({ for: ['u1'] }, N) && !sees({ for: [] }, A), 'only the chosen, not new users');
  ok(sees({ for: ['anna'] }, A), 'by name, as someone may write it in YAML');
  ok(!sees({ for: ['u1'] }, { id: '', name: '' }), 'an unknown viewer is nobody');
  const b: Block = { type: 'greeting', own: { u2: { name: 'text', text: 'Hej' } } };
  ok(contentFor(b, J).text === 'Hej' && contentFor(b, A).text === undefined, 'own content');
  eq([joinNames([], 'og'), joinNames(['A'], 'og'), joinNames(['A', 'B', 'C'], 'og')], ['', 'A', 'A, B og C'], 'names');
  eq(blocksOf({ type: '', blocks: ['clock', { type: 'nope' } as any, null as any, { type: 'sun' }] }).map((x) => x.type), ['clock', 'sun'], 'unknown blocks are skipped');

  // times
  eq([timeText(0, true), timeText(720, true), timeText(785, true), timeText(65, false), timeText(1440, false)], ['12:00\u00a0AM', '12:00\u00a0PM', '1:05\u00a0PM', '01:05', '00:00'], 'times');

  // lamps
  set('light.a', 'on'); set('light.b', 'off'); set('light.g', 'on', { entity_id: ['light.a', 'light.b'] }); set('switch.s', 'on');
  eq([lampsOn(hass, c), lampsOn(hass, { ...c, lights: ['light.*', 'switch.s'] }), lampsOn(hass, { ...c, lights: ['light.g'] }), lampsOn(hass, c, 'bad')], [1, 2, 1, 0], 'lamps, groups not twice');
  eq(say(topicBits(hass, c, { type: 'lights' }, t, 'da')), 'Én lampe er tændt.', 'one lamp');
  eq(say(topicBits(hass, c, { type: 'lights', area: 'bad' }, t, 'da')), 'Lyset er slukket i Badet.', 'no lamps in a room');

  // weather
  set('weather.home', 'rainy', { temperature: 5.6 });
  eq([say(topicBits(hass, c, { type: 'weather' }, t, 'da')), say(topicBits(hass, c, { type: 'weather' }, en, 'en'))], ['Udenfor er det 6° og regnvejr.', 'Outside it is 6° and rainy.'], 'weather');
  set('weather.home', 'unavailable'); eq(topicBits(hass, c, { type: 'weather' }, t, 'da'), null, 'no weather, no words');
  eq(['clear-night', 'pouring', 'snowy', 'partlycloudy', 'made-up', undefined].map(skyOf), ['clear', 'pour', 'snow', 'few', 'clear', 'clear'], 'sky');
  eq(['fog', 'windy', 'windy-variant', 'lightning', 'lightning-rainy', 'hail', 'snowy-rainy', 'cloudy', 'rainy', 'sunny', 'exceptional'].map(skyOf), ['fog', 'wind', 'gale', 'thunder', 'storm', 'hail', 'sleet', 'cloud', 'rain', 'clear', 'clear'], 'each weather has its own sky');
  ok(!!SKIES.storm.bolt && SKIES.storm.fall === 'pour' && !!SKIES.thunder.bolt && !SKIES.thunder.fall && !SKIES.cloud.fall && SKIES.fog.mist === 1, 'what each sky does');
  // how rain leans: the picture looks south, so wind from the west comes from the right and sends it to the left
  const wind = (wind_speed: unknown, wind_bearing?: unknown, wind_speed_unit = 'm/s') => leanOf({ wind_speed, wind_bearing, wind_speed_unit });
  ok(wind(8, 270) < -0.3 && wind(8, 90) > 0.3 && wind(8, 'W') === wind(8, 270) && wind(8, 'e') === wind(8, 90), 'rain leans with the wind');
  eq([wind(36, 270, 'km/h'), wind(10, 270), wind(200, 270)], [wind(10, 270), -0.46, -0.62], 'units, and never flat');
  eq([leanOf(), leanOf({ wind_speed: 'unknown' }), wind(0, 270), wind(8, 180)], [-0.12, -0.12, -0.02, -0.02], 'no wind sensor, no wind, and wind towards you');
  ok(wind(8) === wind(8, 270), 'a speed without a direction');
  // what stands on the horizon, for what falls on it: the house's ridge, its slope, the shed, the trees, and nothing beside them
  eq([topAt(200, true, true), topAt(174, true, true)?.toFixed(1), topAt(258.5, true, true), topAt(141, true, true), topAt(288, true, true), topAt(60, true, true), topAt(200, false, true), topAt(141, true, false)], [82, '82.0', 92, 87, 88, undefined, undefined, undefined], 'roofs and trees');

  // your own thermometer, also while the weather service is away
  set('sensor.ude', '3.4'); const own = { ...c, temperature: 'sensor.ude' };
  eq(say(topicBits(hass, own, { type: 'weather' }, t, 'da')), 'Udenfor er det 3°.', 'own thermometer alone'); set('weather.home', 'rainy', { temperature: 5.6 });
  eq(say(topicBits(hass, own, { type: 'weather' }, t, 'da')), 'Udenfor er det 3° og regnvejr.', 'own thermometer'); set('sensor.ude', 'unavailable');
  eq(say(topicBits(hass, own, { type: 'weather' }, t, 'da')), 'Udenfor er det 6° og regnvejr.', 'falls back to the weather'); set('weather.home', 'unavailable');

  // who is home, by any entity
  set('person.a', 'home', { friendly_name: 'Anna' }); set('person.b', 'not_home', { friendly_name: 'Bo' }); set('device_tracker.phone_2', 'home', { friendly_name: 'Phone 2' }); set('binary_sensor.guest', 'on', { friendly_name: 'Gæst' }); set('sensor.room', 'Stuen', { friendly_name: 'Mis' }); set('device_tracker.work', 'Arbejde'); set('input_boolean.x', 'off');
  const home = (people?: any) => buildModel(hass, { ...c, blocks: [{ type: 'people', people }] }, A, undefined, t, 'da').parts[0]?.people?.map((x) => [x.name, x.home, x.where]);
  eq(home(), [['Anna', true, 'Hjemme'], ['Bo', false, 'Ude']], 'every person by itself');
  eq(home(['person.a', { entity: 'device_tracker.phone_2', name: 'Bo', icon: 'mdi:cat' }]), [['Anna', true, 'Hjemme'], ['Bo', true, 'Hjemme']], 'a phone with its own name');
  eq(home(['binary_sensor.guest', 'sensor.room', 'device_tracker.work', 'input_boolean.x', 'device_tracker.gone'])?.map((x) => [x[1], x[2]]), [[true, 'Hjemme'], [true, 'Stuen'], [false, 'Arbejde'], [false, 'Ude']], 'on, a room, a zone, off, and one that is gone');
  eq(home([]), undefined, 'nobody chosen, no block');
  eq(buildModel(hass, { ...c, blocks: [{ type: 'greeting', name: 'home', people: ['person.a', { entity: 'device_tracker.phone_2', name: 'Bo' }] }] }, A, undefined, t, 'da').parts[0].text, 'Goddag, Anna og Bo', 'greets by own names');

  // chosen doors, also a gate that is a cover
  set('cover.gate', 'open'); set('binary_sensor.w', 'off', { device_class: 'window' });
  eq(say(topicBits(hass, c, { type: 'open', entities: ['cover.gate', 'binary_sensor.w'] }, t, 'da')), '1 dør eller vindue står åbent.', 'chosen doors');

  // the look per screen, and blocks only on some of them
  const sc: WelcomeConfig = { ...c, size: 'normal', card_opacity: 80, blocks: ['clock', { type: 'greeting', screens: ['desktop'] }], screens: { phone: { size: 'compact' }, desktop: { card_opacity: 100, nope: 1 } as any } };
  eq([forScreen(sc, 'phone'), forScreen(sc, 'desktop'), forScreen(sc, 'tablet')].map((x) => [x.size, x.card_opacity, blocksOf(x).length, 'nope' in x, 'screens' in x]), [['compact', 80, 1, false, false], ['normal', 100, 2, false, false], ['normal', 80, 1, false, false]], 'per screen');
  ok(forScreen(sc, 'phone') === forScreen(sc, 'phone'), 'the same settings give the same object');
  ok(forScreen(c, 'phone') === c, 'nothing per screen: the very same settings');

  // the date and the week
  eq([weekOf('2026-03-18'), weekOf('2027-01-01'), weekOf('2024-12-30'), weekOf('2026-12-31')], [12, 53, 1, 53], 'ISO weeks');
  eq((['long', 'short', 'week', 'year'] as const).map((f) => dateText(hass, new Date(NOW), f, t, 'da').replace(/\u00a0/g, ' ')), ['onsdag 18. marts', 'ons. 18. mar.', 'onsdag 18. marts · uge 12', 'onsdag den 18. marts 2026'], 'the date');

  // greeting by the time of day
  const hi = (texts: any, text?: string) => buildModel(hass, { ...c, blocks: [{ type: 'greeting', name: 'text', text, texts }] }, A, undefined, t, 'da').parts[0].text;
  eq([hi({ day: 'Hej {navn}' }), hi({ morning: 'x' }, 'Hos os'), hi({ morning: 'x' })], ['Hej Anna', 'Hos os', 'Goddag, Anna'], 'own text for a part of the day');
  eq(buildModel(hass, { ...c, blocks: [{ type: 'clock', time_format: '12', seconds: true }] }, A, undefined, t, 'da').parts[0].time, '5:54', '12 hours on the clock');
  eq(buildModel(hass, { ...c, blocks: [{ type: 'greeting', name: 'text', text: 'Hej', own: { u1: { name: null as any, text: null as any } } }] }, A, undefined, t, 'da').parts[0].text, 'Goddag, Anna', 'own content can go back to the usual greeting');

  // people: only those at home
  const who = (p: any) => buildModel(hass, { ...c, blocks: [{ type: 'people', ...p }] }, A, undefined, t, 'da').parts[0];
  eq([who({ only_home: true }).people!.length, who({ only_home: true, people: ['person.b'] }).note], [1, 'Ingen er hjemme'], 'only those at home');

  // whose picture: linked, belonging to one person, or only asked about
  set('person.a', 'home', { friendly_name: 'Anna', entity_picture: '/a.jpg', device_trackers: ['device_tracker.own'] }); set('device_tracker.own', 'home', { friendly_name: 'SM-1' }); set('device_tracker.anna_phone_2', 'not_home', { friendly_name: 'x' });
  const face = (x: any) => who({ people: [x] }).people!.map((p) => [p.name, p.pic ?? null, p.icon ?? null, p.home])[0];
  eq(face({ entity: 'device_tracker.anna_phone_2', person: 'person.a' }), ['Anna', '/a.jpg', null, false], 'a tracker with the picture and name of a person');
  eq(face('device_tracker.own'), ['SM-1', '/a.jpg', null, true], 'a tracker that belongs to a person');
  eq(face('device_tracker.anna_phone_2'), ['x', null, null, false], 'a name alone is not enough');
  eq(face({ entity: 'device_tracker.own', icon: 'mdi:cat' }), ['SM-1', null, 'mdi:cat', true], 'an icon that was chosen stays');
  eq(face({ entity: 'device_tracker.own', icon: 'mdi:cat', picture: '/k.jpg', name: 'Mis' }), ['Mis', '/k.jpg', null, true], 'a picture of its own');
  eq(face({ entity: 'device_tracker.own', person: 'person.gone' }), ['SM-1', '/a.jpg', null, true], 'a person that is gone');
  eq([{ entity: 'device_tracker.anna_phone_2' }, { entity: 'device_tracker.own', name: 'Annas telefon' }, { entity: 'device_tracker.own' }, { entity: 'device_tracker.joanna' }].map((x) => guessOwner(hass, x) ?? null), ['person.a', 'person.a', null, null], 'the guess');

  // the sun's moments
  { const at = NOW; const h = (x: number) => new Date(NOW + x * 36e5).toISOString(); const so = hass.states['sun.sun'];
    set('sun.sun', 'below_horizon', { next_rising: h(8), next_setting: h(15), next_dawn: h(7.2), next_noon: h(11), next_dusk: h(16), next_midnight: h(1.5) });
    eq(momentsOf(hass, NOW).map((m) => m.k), ['midnight', 'dawn', 'rising', 'noon', 'setting', 'dusk'], 'in order of time');
    const sun = (x: any = {}, cc: any = c) => String(say(topicBits(hass, cc, { type: 'sun', ...x }, t, 'da')));
    ok(sun().startsWith('Om 1 t 30 min '), 'the next moment: ' + sun()); ok(sun({ moments: ['noon'] }).startsWith('Om 11 t '), 'only the chosen');
    eq(sun({}, { ...c, sun_texts: { midnight: 'Natten vender {om}. {in} er den halv.' } }), 'Natten vender om 1 t 30 min. Om 1 t 30 min er den halv.', 'own words, small and large letters');
    const two = { ...c, sun_texts: { midnight: 'A {om}|B {om}' } }; const a = sun({}, two)[0]; NOW += 864e5; set('sun.sun', 'below_horizon', { next_midnight: h(1.5) }); ok(sun({}, two)[0] !== a, 'the lines take turns'); NOW = at;
    set('sun.sun', 'above_horizon', { next_rising: h(900), next_setting: h(800), next_noon: h(3), next_midnight: h(15) }); eq(momentsOf(hass, NOW).map((m) => m.k), ['noon', 'midnight'], 'a day without sunset');
    set('sun.sun', 'above_horizon', {}); eq(topicBits(hass, c, { type: 'sun' }, t, 'da'), null, 'no moments, no words'); hass.states['sun.sun'] = so; }
  // stories
  { const tell = (id: string, k: string, x: any = {}) => { const b = topicBits(hass, c, { type: 'story', entity: id, tells: tellsOf(k, t), ...x }, t, 'da'); return b ? say(b) : null; };
    const pct = { unit_of_measurement: '%', friendly_name: 'Bil batteri' };
    set('sensor.b', '14', pct); eq(tell('sensor.b', 'car'), 'Bilen er sulten. Der er 14 tilbage.'.replace('14', stateText(hass, hass.states['sensor.b'])), 'hungry'); set('sensor.b', '97', pct); eq(tell('sensor.b', 'car'), 'Bilen er mæt og klar til at køre.', 'full'); eq(guessStory(hass.states['sensor.b']), 'car', 'guess car');
    set('sensor.w', 'running', { friendly_name: 'Vaskemaskine' }); eq(tell('sensor.w', 'washer'), 'Vasketøjet snurrer stadig.', 'runs'); eq(guessStory(hass.states['sensor.w']), 'washer', 'guess washer');
    set('sensor.w', 'Finished', { friendly_name: 'Vaskemaskine' }); hass.states['sensor.w'].last_changed = new Date(NOW - 6e5).toISOString(); eq(tell('sensor.w', 'washer'), 'Vasketøjet er færdigt og drømmer om tørresnoren.', 'done');
    hass.states['sensor.w'] = { ...hass.states['sensor.w'], last_changed: new Date(NOW - 135 * 6e4).toISOString() }; eq(tell('sensor.w', 'washer'), 'Vasketøjet føler sig glemt. Det har ligget i 2 t 15 min.', 'forgotten');
    set('sensor.w', 'idle', {}); eq(tell('sensor.w', 'washer'), null, 'nothing to tell'); set('sensor.w', 'unavailable', {}); eq(tell('sensor.w', 'washer'), null, 'gone');
    set('sensor.w', 'run', { options: ['ready', 'run', 'finished'] }); eq(tellsOf('washer', t, hass.states['sensor.w']).map((x) => x.when![0].conditions[0].value), ['run', 'finished, ready', 'finished, ready'], 'only the states it has');
    set('sensor.a', new Date(NOW + 42 * 6e4).toISOString(), { device_class: 'timestamp', friendly_name: 'Affald' }); eq(tell('sensor.a', 'bin'), 'Skraldebilen kommer om 42 min.', 'a moment in time');
    set('sensor.a', new Date(NOW + 30 * 36e5).toISOString(), { device_class: 'timestamp' }); eq(tell('sensor.a', 'bin'), null, 'too far away'); ok(!!tell('sensor.a', 'bin', { within: 0 }), 'always'); set('sensor.a', new Date(NOW - 6e4).toISOString(), { device_class: 'timestamp' }); eq(tell('sensor.a', 'bin'), null, 'over');
    const d = (n: number) => new Date(NOW + n * 864e5).toLocaleDateString('en-CA'); set('sensor.a', d(1), { device_class: 'date' }); eq(tell('sensor.a', 'bin'), 'Skraldebilen kommer i morgen.', 'tomorrow'); set('sensor.a', d(0), { device_class: 'date' }); eq(tell('sensor.a', 'bin'), 'Skraldebilen kommer i dag.', 'today');
    set('sensor.r', '42', {}); eq(tell('sensor.r', 'car', { tells: [{ text: '{name} har {sensor.r} og {sensor.gone}, {ukendt}.' }] }), 'sensor.r har 42 og –, {ukendt}.', 'other entities'); }

  // buttons
  set('light.sofa', 'on', { friendly_name: 'Sofa' }); set('scene.film', '2026-01-01T00:00:00', { friendly_name: 'Film' });
  const bt = (buttons: any[], u = A) => buildModel(hass, { ...c, blocks: [{ type: 'buttons', buttons }] }, u, undefined, t, 'da').parts[0]?.btns?.map((x) => [x.name, x.on, x.dead]);
  eq(bt([{ entity: 'light.sofa' }, { entity: 'scene.film', name: 'Biograf' }, { entity: 'light.gone' }, { icon: 'mdi:star' }]), [['Sofa', true, false], ['Biograf', false, false], ['light.gone', false, true], ['', false, false]], 'buttons');
  eq([bt([{ entity: 'light.sofa', not_for: ['u2'] }], J), bt([])], [undefined, undefined], 'no buttons for this person, no block');
  const onlyIf = (value: string, x = {}) => [{ entity: 'light.sofa', show_if: [{ conditions: [{ field: 'state', operator: 'is', value, ...x }] }] }];
  eq([bt(onlyIf('on'))?.length, bt(onlyIf('off')), bt(onlyIf('on', { entity: 'person.b' })), bt(onlyIf('not_home', { entity: 'person.b' }))?.length], [1, undefined, undefined, 1], 'show_if');
  eq([defaultTap('light.a').action, defaultTap('lock.a').action, defaultTap('cover.a').action, (defaultTap('scene.a') as any).perform_action], ['toggle', 'more-info', 'more-info', 'scene.turn_on'], 'what a tap does by itself');

  // price
  const day = +new Date(2026, 2, 18); const prices = Array.from({ length: 24 }, (_, i) => (i >= 17 && i < 20 ? 4 : i < 6 ? 1 : 2.2));
  const names: Record<string, (v: number, i: number) => any> = { nordpool: (value, i) => ({ start: iso(day + i * 36e5), end: iso(day + i * 36e5 + 36e5), value }), eds: (price, i) => ({ hour: iso(day + i * 36e5), price }), tibber: (total, i) => ({ startsAt: iso(day + i * 36e5), total }) };
  for (const [k, f] of Object.entries(names)) { set('sensor.p', '4', { list: prices.map(f) }); eq(say(topicBits(hass, c, { type: 'price', entity: 'sensor.p', amount: false }, t, 'da')), 'Strømmen er dyr for i dag indtil kl. 20.', `price ${k}`); ok(priceSlots(hass.states['sensor.p']).length === 24, k); }
  NOW = day + 3 * 36e5; eq(say(topicBits(hass, c, { type: 'price', entity: 'sensor.p', amount: false }, t, 'da')), 'Strømmen er billig for i dag indtil kl. 6.', 'cheap'); NOW = day + 17.9 * 36e5;
  const told = (st: string, x: any = {}) => { set('sensor.p', st, { list: prices.map(names.nordpool) }); return say(topicBits(hass, c, { type: 'price', entity: 'sensor.p', ...x }, t, 'da')); };
  eq(told('4'), 'Strømmen koster 4 og er dyr for i dag indtil kl. 20.', 'the price and until when');
  eq(told('2.2', { low: 1, high: 9 }), 'Strømmen koster 2.2, og det er normalt.', 'an ordinary price');
  eq(told('2.2', { low: 1, high: 9, amount: false }), 'Strømmen koster det, den plejer.', 'without the number');
  eq(told('1.843762', { low: 1, high: 9 }), 'Strømmen koster 1.84, og det er normalt.', 'a long tail is cut');
  eq(told('0.08349', { low: 0.01, high: 9 }), 'Strømmen koster 0.083, og det er normalt.', 'a small price keeps a digit more');
  eq(told('dyr'), 'Strømmen er dyr for i dag indtil kl. 20.', 'no number to say');
  // judged by the day it says so, by own limits it doesn't
  eq([told('4', { low: 1, high: 3 }), told('4', { low: 1, high: 3, amount: false })], ['Strømmen koster 4 og er dyr indtil kl. 20.', 'Strømmen er dyr indtil kl. 20.'], 'own limits keep the plain words');
  const at2 = (h: number, list: number[], x: any = {}) => { NOW = day + h * 36e5; set('sensor.p', String(list[Math.floor(h)]), { list: list.map(names.nordpool) }); const y: any = { type: 'price', entity: 'sensor.p', ...x }; const b = topicBits(hass, c, y, t, 'da'); const s = shortOf(hass, c, y, b!, t, 'da', false); return [say(b!), s.v, s.l]; };
  const flat = Array.from({ length: 24 }, (_, i) => (i < 6 ? 1 : i >= 22 ? 4 : 2)); const two = [...flat, ...Array.from({ length: 24 }, (_, i) => (i < 6 ? 4 : 2))];
  eq(at2(10, flat), ['Strømmen koster 2, og det er normalt for i dag.', '2', 'normal for i dag'], 'normal for the day');
  eq(at2(10, flat, { amount: false }), ['Strømmen koster det normale for i dag.', 'normal pris', 'for i dag'], 'normal without the number');
  eq(at2(23, flat), ['Strømmen koster 4 og er dyr for i dag.', '4', 'dyr for i dag'], 'no end known');
  eq(at2(23, flat, { amount: false }), ['Strømmen er lige nu dyr for i dag.', 'dyr strøm', 'for i dag'], 'no end, no number');
  eq(at2(23, two), ['Strømmen koster 4 og er dyr for i dag, helt indtil kl. 6 i morgen.', '4', 'dyr for i dag'], 'past midnight');
  eq(at2(23, two, { amount: false })[0], 'Strømmen er dyr for i dag, helt indtil kl. 6 i morgen.', 'past midnight, no number');
  ok(/dyr for i dag indtil kl\. (0|00|24)\.$/.test(at2(23, [...flat, ...Array(24).fill(2)])[0]!), 'midnight itself is today');
  eq(at2(23, two, { low: 1, high: 3, amount: false }), ['Strømmen er dyr indtil kl. 6.', 'dyr strøm', ''], 'own limits past midnight, as before');
  NOW = day + 17.9 * 36e5;
  set('sensor.p', '4', { unit_of_measurement: 'kr' }); eq(priceNow(hass.states['sensor.p'], {}, NOW, String), {}, 'a price alone has no level');
  eq(priceNow(hass.states['sensor.p'], { high: 3 }, NOW, String).level, 'high', 'own limit');
  const day2 = (d: Date) => String(d.getDate()); set('sensor.p', '-1', { l: [-2, -2, -2, -2, -2, -2, 2].map((value, i) => ({ start: iso(day + (i + 12) * 36e5), value })) });
  ok(!!priceNow(hass.states['sensor.p'], {}, NOW, day2).level, 'negative prices do not break it');

  // the calendar
  const cal = (start: string, extra = {}) => set('calendar.f', 'off', { message: 'Tandlæge', start_time: start, ...extra });
  cal('2026-03-19 08:15:00'); eq(say(topicBits(hass, c, { type: 'calendar', entity: 'calendar.f' }, t, 'da')), 'I morgen kl. 8:15: Tandlæge.', 'tomorrow');
  cal('2026-03-18 00:00:00', { all_day: true }); eq(say(topicBits(hass, c, { type: 'calendar', entity: 'calendar.f' }, t, 'da')), 'I dag: Tandlæge.', 'all day');
  eq(topicBits(hass, c, { type: 'calendar' }, t, 'da'), null, 'no calendar chosen');

  // own words and only_if
  eq(say(topicBits(hass, c, { type: 'text', text: 'Husk {x}' }, t, 'da')), 'Husk {x}', 'unknown word is left alone');
  const only = [{ conditions: [{ field: 'state', operator: 'is', value: 'on', entity: 'light.b', match: 'any' }] }] as any;
  eq(topicBits(hass, c, { type: 'text', text: 'Hej', only_if: only }, t, 'da'), null, 'not told'); set('light.b', 'on');
  eq(say(topicBits(hass, c, { type: 'text', text: 'Hej', only_if: only }, t, 'da')), 'Hej', 'told');

  // what needs you
  const P = (k: string) => JSON.parse(JSON.stringify(ALERT_PRESETS[k]));
  set('binary_sensor.d', 'on', { device_class: 'door', friendly_name: 'Døren' }, 4); const open = P('open'); takeWake();
  eq(alertHits(hass, open), [], 'open for 4 min'); ok(Math.abs(takeWake() - (NOW + 6 * 60000)) < 1000, 'and it wakes again when the 10 min are up');
  set('binary_sensor.d', 'on', { device_class: 'door', friendly_name: 'Døren' }, 12);
  eq(hitsOf(hass, [open], A, t).map((h) => [h.title, h.sub]), [['Døren står åben', 'I 12 min']], 'open for 12 min');
  eq(hitsOf(hass, [{ ...open, not_for: ['u1'] }], A, t), [], 'not for Anna');
  eq(alertHits(hass, P('own')), [], 'a rule that is not finished matches nothing');
  eq(alertHits(hass, { rules: [] }), [], 'no rules, no line');
  eq(hitsOf(hass, [{ rules: [{ conditions: [{ field: 'state', operator: 'is', value: 'on', entity: 'binary_sensor.d', match: 'any' }] }], text: '{name} {time}' }] as any, A, t)[0]?.title, 'Døren 12 min', 'a named entity, own words');
  const key = hitsOf(hass, [open], A, t)[0].key; hush(key); ok(isHushed(key), 'put aside');
  set('binary_sensor.d', 'on', { device_class: 'door', friendly_name: 'Døren' }, 11); ok(!isHushed(hitsOf(hass, [open], A, t)[0].key), 'comes back the next time');

  // the whole card
  const m = buildModel(hass, { ...c, blocks: ['clock', 'greeting', 'weather', { type: 'sun', for: ['u2'] }] }, A, undefined, t, 'da');
  eq(m.parts.map((p) => p.type), ['clock', 'greeting'], 'only what there is to show'); eq(m.parts[1].text, 'Goddag, Anna', 'greeting'); ok(!m.blank && buildModel(hass, { ...c, blocks: [{ type: 'sun', for: [] }] }, A, undefined, t, 'da').blank, 'blank');

  // the sky: no jump at midnight or any other time, in summer, winter and the far north
  for (const [rise, set0] of [[6.4, 18.5], [8.7, 15.6], [4.4, 21.9], [11.5, 12.5], [2.2, 23.6]]) for (const [n, k] of Object.entries(SKINS)) {
    let far = 0; const rgb = (x: string) => x.match(/\d+/g)!.map(Number); let old = skyAt(k.dark, 0, rise, set0);
    for (let h = 0.02; h <= 24; h += 0.02) { const now = skyAt(k.dark, h, rise, set0); now.forEach((x, i) => rgb(x).forEach((v, j) => (far = Math.max(far, Math.abs(v - rgb(old[i])[j]))))); old = now; }
    const a = skyAt(k.dark, 0, rise, set0), z = skyAt(k.dark, 24, rise, set0); far = Math.max(far, ...a.flatMap((x, i) => rgb(x).map((v, j) => Math.abs(v - rgb(z[i])[j]))));
    ok(far < 30, `sky jumps ${far} in ${n} ${rise}-${set0}`); ok(!old.join().includes('NaN'), 'NaN');
  }
  ok(nightness(12, 6, 18) === 0 && nightness(1, 6, 18) === 1, 'night'); eq([orbit({ t: 6, rise: 6, set: 18, up: true }).u, orbit({ t: 18, rise: 6, set: 18, up: true }).u, orbit({ t: 0, rise: 6, set: 18, up: false }).u], [0, 1, 0.5], 'orbit');


  // sentences with a place of their own, more prices, the rooms, and machines that only show watts
  {
    const keep = NOW; const day0 = +new Date(2026, 2, 18); NOW = day0 + 17.5 * 36e5; hass.entities = {}; const Q = (n: number, from: number, f: (i: number) => number, key = 'value') => Array.from({ length: n }, (_, i) => ({ start: iso(from + i * 9e5), [key]: f(i) }));
    set('sensor.pq', '3', { friendly_name: 'Pris', prices: Q(96, day0, (i) => (i === 80 ? 5 : i > 91 ? 1 : 3), 'price') });
    const P = (show: any, x: any = {}) => { const r = priceAhead(hass, { entity: 'sensor.pq', show, ...x }, NOW); return r && [Math.round(r.v * 100) / 100, r.at ? new Date(r.at).toTimeString().slice(0, 5) : '']; };
    eq([P('max'), P('min'), P('best'), P('rest'), P('tomorrow')], [[5, '20:00'], [1, '23:00'], [1, '23:00'], [2.76, ''], null], 'quarters: highest, lowest, cheapest hour, average');
    // the list for tomorrow lies on another entity of the same device
    set('binary_sensor.tm', 'on', { forecast_data: false, prices: Q(96, day0 + 864e5, (i) => (i > 11 && i < 16 ? 0.5 : i === 40 ? 0.1 : 4), 'price') });
    hass.entities = { 'sensor.pq': { device_id: 'd', translation_key: 'current_price_vat' }, 'binary_sensor.tm': { device_id: 'd', translation_key: 'tomorrow_available_vat' } };
    eq([P('best'), P('tomorrow_min'), P('tomorrow_max')], [[0.5, '03:00'], [0.1, '10:00'], [4, '00:00']], 'tomorrow, and the cheapest whole hour beats a single quarter');
    eq(say(topicBits(hass, c, { type: 'price', entity: 'sensor.pq', show: 'best' }, t, 'da')), 'Den billigste time er i morgen kl. 3: 0.50.', 'cheapest hour in words');
    eq(say(topicBits(hass, c, { type: 'price', entity: 'sensor.pq', show: 'tomorrow_min' }, t, 'da')), 'I morgen er strømmen billigst kl. 10: 0.10.', 'tomorrow in words');
    set('binary_sensor.tm', 'on', { forecast_data: true, prices: Q(96, day0 + 864e5, () => 4, 'price') }); eq(P('tomorrow'), null, 'a forecast is not a price');
    set('sensor.hi', '5', { friendly_name: 'Højeste pris i morgen', at: '17:45:00' }); eq([P('tomorrow_max', { entity: 'sensor.hi', as_is: true }), P('tomorrow_max', { entity: 'sensor.hi' }), guessPrice(hass, 'sensor.hi'), guessPrice(hass, 'sensor.pq')], [[5, '17:45'], null, 'tomorrow_max', undefined], 'a sensor that holds the price itself');
    eq(new Date(priceAhead(hass, { entity: 'sensor.hi', show: 'tomorrow_max', as_is: true }, NOW)!.at!).getDate(), 19, 'its time is tomorrow');

    set('climate.a', 'heat', { friendly_name: 'Stue', current_temperature: 21.44, hvac_action: 'heating' }); set('climate.b', 'heat', { friendly_name: 'Kontor', current_temperature: 25.5, hvac_action: 'idle' }); set('sensor.bad', '16.5', { friendly_name: 'Termometer', device_class: 'temperature' });
    hass.entities = { 'sensor.bad': { area_id: 'bad' } }; const R = (x: any = {}) => say(topicBits(hass, c, { type: 'rooms', ...x }, t, 'da'));
    eq(R(), 'Huset er 23,5° i snit og opvarmer 1 rum lige nu.', 'the thermostats by themselves'); eq(R({ entities: ['climate.a', 'climate.b', 'sensor.bad'], heating: false }), 'Huset er 21,1° i snit.', 'chosen rooms');
    eq(R({ entities: ['sensor.bad'] }), 'Badet er 16,5°.', 'one room by the name of its area'); eq(R({ entities: ['climate.a', 'sensor.bad', 'climate.b'], tell: 'odd' }), 'Koldt: Badet 16,5°. Varmt: Kontor 25,5°.', 'only the odd ones'); eq(R({ tell: 'odd', high: 26 }), null, 'nothing odd, no words');
    eq(R({ entities: ['climate.a'] }), 'Stue er 21,4° og varmes op lige nu.', 'one room being heated'); eq(R({ entities: ['climate.a', 'climate.b'], tell: 'each' }), 'Stue 21,4°, Kontor 25,5°. Huset opvarmer 1 rum lige nu.', 'each room');
    { const O = (l: string[], area?: string) => say(topicBits(hass, c, { type: 'open', entities: l, area }, t, 'da')); const k: [string, string][] = [['w1', 'window'], ['w2', 'window'], ['d1', 'door'], ['d2', 'door'], ['g1', 'garage_door']]; k.forEach(([id, dc]) => set(`binary_sensor.o_${id}`, 'on', { device_class: dc })); const b = (...x: string[]) => x.map((y) => `binary_sensor.o_${y}`);
      eq([b('w1'), b('w1', 'w2'), b('d1'), b('d1', 'd2'), b('g1'), b('w1', 'd1', 'g1')].map((x) => O(x)), ['1 vindue står åbent.', '2 vinduer står åbne.', '1 dør står åben.', '2 døre står åbne.', '1 port står åben.', '3 døre og vinduer står åbne.'], 'what stands open, in the words for it'); k.forEach(([id]) => { delete hass.states[`binary_sensor.o_${id}`]; }); }
    hass.areas.bad.temperature_entity_id = 'sensor.bad'; eq(roomsOf(hass).map((x) => x.name), ['Badet'], 'the area has its own thermometer'); delete hass.areas.bad.temperature_entity_id;

    { // three rooms with a thermostat, a shed without one, a garden and a room of one's own choice
      const st: any = {}, areas: any = {}, entities: any = {}; const put = (k: string, name: string, v: number, heat: boolean) => { const id = `${heat ? 'climate' : 'sensor'}.${k}`; st[id] = { entity_id: id, state: heat ? 'heat' : String(v), attributes: { current_temperature: v } }; entities[id] = { area_id: k }; areas[k] = { area_id: k, name, ...(heat ? {} : { temperature_entity_id: id }) }; };
      put('a', 'Stue', 22, true); put('b', 'Kontor', 23, true); put('c', 'Entré', 24, true); put('d', 'Loft', 9, false); put('e', 'Haven', 5, false); const h: any = { ...hass, states: st, areas, entities };
      eq(roomList(h).map((x) => x.out), [undefined, undefined, undefined, 'heat', 'heat'], 'an area without a thermostat is not the heated house');
      eq(roomsOf(h, { also: ['sensor.d'], without: ['climate.a'] }).map((x) => x.name), ['Kontor', 'Entré', 'Loft'], 'your own in and out'); eq(roomsOf(h, { entities: ['sensor.e'] }).length, 1, 'your own list always counts');
      delete st['climate.c']; eq(roomList(h).map((x) => x.out), [undefined, undefined, undefined, 'place'].slice(0, 2).concat([undefined, 'place'] as any), 'few thermostats: every room, but not the garden');
    }

    const parts = (topics: any[]) => { const p = buildModel(hass, { ...c, blocks: [{ type: 'sentence', topics }] }, A, undefined, t, 'da').parts[0]; return p && [p.lines!.length, p.notes!.map((n) => [n.at, n.v, n.l])]; };
    eq(parts([{ type: 'lights' }, { type: 'lights', place: 'ground' }, { type: 'lights', place: 'nowhere' }]), [2, [['ground', '3', 'lamper tændt']]], 'a place of its own, and an unknown place stays in the sentence');
    eq(parts([{ type: 'rooms', place: 'sun', tell: 'each', entities: ['climate.a', 'climate.b'] }]), [0, [['sun', '21,4°', 'Stue'], ['sun', '25,5°', 'Kontor']]], 'room by room');
    set('sensor.v', 'x', { friendly_name: 'Vask' }); eq(parts([{ type: 'text', place: 'text', text: 'Husk brødet.' }, { type: 'story', entity: 'sensor.v', place: 'clock', label: 'tøj', tells: [{ text: '{name}: {state}.' }] }]), [0, [['text', '', 'Husk brødet.'], ['clock', 'x', 'tøj']]], 'own words, and a label');

    const W = (w: string, min: number) => { set('sensor.wm', w, { friendly_name: 'Vaskemaskine', unit_of_measurement: 'W' }, min); return say(topicBits(hass, c, { type: 'story', entity: 'sensor.wm', tells: tellsOf('washer', t, hass.states['sensor.wm']) }, t, 'da')); };
{ const M = 6e4; const H = async (l: [string, number][] | undefined, w: string, min: number) => { forgetRuns(); hass.callWS = async () => (l ? { 'sensor.wm': l.map(([s, m]) => ({ s, lu: (NOW - m * M) / 1000 })) } : {}); W(w, min); await new Promise((r) => setTimeout(r, 0)); return W(w, min); };
      const done = 'Vasketøjet er færdigt og drømmer om tørresnoren.', runs = 'Vasketøjet snurrer stadig.';
      eq(W('430', 1), runs, 'a machine by its watts: runs'); eq(W('0', 10), null, 'nothing is said before the history has told');
      eq(await H([['0', 180], ['400', 90], ['2', 60], ['300', 58], ['0', 10]], '0', 10), done, 'it ran, and is done');
      eq(await H([['0', 180], ['400', 90], ['0', 1]], '0', 1), runs, 'a short break in the program');
      eq(await H([['0', 180]], '0', 10), null, 'it has not run: 0 watts is not a finished wash');
      eq(await H([['0', 180], ['9', 12], ['0', 11.8]], '0', 11.8), null, 'a blip is not a wash');
      eq(await H([['0', 180], ['400', 110], ['0', 50], ['unavailable', 6], ['0', 5]], '0', 5), done, 'a restart does not count the time anew');
      eq(await H([['400', 180], ['0', 150], ['0.3', 9], ['0', 8]], '0', 8), null, 'done long ago: quiet, however new the number is');
      eq(await H(undefined, '0', 10), null, 'without a history nothing is said'); eq(await H([['0', 180], ['400', 90]], '0', 10), done, 'the history is a breath behind');
      eq(machineOf(hass.states['sensor.wm'], tellsOf('car', t, hass.states['sensor.wm'])), undefined, 'a car has nothing to say afterwards'); delete hass.callWS; forgetRuns(); }
    ok(guessStory(hass.states['sensor.wm']) === 'washer' && readyMade(tellsOf('washer', t, hass.states['sensor.wm']), t) && readyMade([{ text: '{name}: {state}.' }], t) && !readyMade([{ text: 'Mit eget' }], t), 'ready-made words may be replaced, own words not');
    ok(tellNow(hass, 'sensor.wm', [{ text: '' }, { text: 'b' }]) === 1, 'a half-written situation is passed over as before');
    ['da', 'en'].forEach((l) => { const x = translator(l); for (const k of ['rest0', 'max', 'max0', 'min', 'min0', 'best', 'best0', 'tomorrow0', 'tomorrow_max', 'tomorrow_max0', 'tomorrow_min', 'tomorrow_min0']) ok(x(`wc_s_${k}`, '') !== '', `${l} ${k}`); });
    NOW = keep; hass.entities = {};
  }

  // the clock's place, and numbers read as the nearest place
  eq([undefined, 0, 20, 25, 50, 70, 75, 100, '50', 'middle', 'text', 'x'].map(clockSpot), [undefined, undefined, undefined, 'middle', 'middle', 'middle', 'text', 'text', 'middle', 'middle', 'text', undefined], "the clock's place");

  // a theme of one's own
  { const c0 = { type: 'x', mode: 'welcome', theme: 'aurora', scheme: 'light', color: 'red', size: 'compact', looks: { a1: { theme: 'instrument' }, Jonas: { theme: 'glass', scheme: 'dark', color: 'teal' }, b2: { scheme: 'dark' }, z: null } } as any;
    const see = (id: string, name = '') => { const c = forViewer(c0, { id, name }); return [c.theme, c.scheme, c.color, c.size]; };
    eq(see('nobody'), ['aurora', 'light', 'red', 'compact'], 'the shared theme'); eq(see('a1'), ['instrument', undefined, undefined, 'compact'], 'their own theme, and the rest is shared');
    eq(see('x9', 'jonas'), ['glass', 'dark', 'teal', 'compact'], 'found by name'); eq(see('b2'), ['aurora', 'dark', undefined, 'compact'], 'only light or dark'); eq(see('z'), ['aurora', 'light', 'red', 'compact'], 'an empty one is no look');
    ok(forViewer(c0, { id: 'a1', name: '' }) === forViewer(c0, { id: 'a1', name: '' }), 'the same object again'); const plain = { type: 'x', mode: 'welcome' } as any; ok(forViewer(plain, { id: 'a1', name: '' }) === plain, 'nothing set, nothing changed'); }

  // switching between the kinds of card
  const card = { type: 'x', title: 'Stue', theme: 'pulse', layout: 'list', entities: ['light.a'] };
  let s = switchKind(card, {}, 'welcome'); ok(cardKind(s.next as any) === 'welcome' && s.next.theme === 'pulse' && !('title' in s.next) && !('layout' in s.next), 'card to welcome');
  let s2 = switchKind(s.next, s.stash, 'card'); eq(Object.entries(s2.next).sort(), Object.entries(card).sort(), 'and back');
  s = switchKind(card, {}, 'separator'); ok(s.next.title === 'Stue' && s.next.style === 'heading', 'card to separator'); s2 = switchKind({ ...s.next, title: 'Nyt' }, s.stash, 'card'); ok(s2.next.title === 'Nyt' && s2.next.layout === 'list', 'the title follows back');
  s2 = switchKind(s.next, s.stash, 'welcome'); s2 = switchKind(s2.next, s2.stash, 'separator'); eq(Object.entries(s2.next).sort(), Object.entries(s.next).sort(), 'separator to welcome and back');

  // messages with a weight, a place, a look, buttons and several in one
  {
    hass.states = {}; const on = (id: string, more = {}) => ({ rules: [{ conditions: [{ field: 'state', operator: 'is', value: 'on', entity: id }] }], ...more }) as any;
    set('binary_sensor.v1', 'on', { device_class: 'window', friendly_name: 'Badet' }); set('binary_sensor.v2', 'on', { device_class: 'window', friendly_name: 'Loftet' }); set('binary_sensor.v3', 'on', { device_class: 'window', friendly_name: 'Kontoret' }); set('switch.s', 'on', { friendly_name: 'Pumpen' });
    const win = (more = {}) => ({ rules: [{ conditions: [{ field: 'device_class', operator: 'is', value: 'window' }, { field: 'state', operator: 'is', value: 'on' }] }], ...more }) as any; const H = (l: any[], T = t) => hitsOf(hass, l, A, T);
    eq(Object.keys(H([on('switch.s')])[0]), ['key', 'id', 'title', 'sub', 'icon', 'color', 'tap'], 'a message without anything new carries nothing new');
    eq(H([on('switch.s', { level: 'calm', text: 'c' }), on('switch.s', { text: 'm' }), on('switch.s', { level: 'urgent', text: 'u' }), on('switch.s', { text: 'n' })]).map((h) => h.title), ['u', 'm', 'n', 'c'], 'urgent first, calm last, the rest in their order');
    eq(H([on('switch.s', { sub: false })])[0].sub, '', 'no small line'); eq(H([on('switch.s', { sub: '{name} i {time}' })])[0].sub, 'Pumpen i 12 min', 'a small line in own words');
    let j = H([win({ join: true })]); eq([j.length, j[0].title, j[0].sub, j[0].many!.length], [1, '3 vinduer står åbne', 'Badet, Loftet og Kontoret', 3], 'three windows in one'); eq(H([win({ join: true })], en)[0].title, '3 windows are open', 'in English');
    eq(H([win({ join: true, text: 'Luk {names}' })]).map((h) => [h.title, h.sub]), [['Luk Badet, Loftet og Kontoret', '']], 'own words with the names'); eq(H([win({ join: true, text: 'Husk vinduerne', sub: '{count} i alt' })]).map((h) => [h.title, h.sub]), [['Husk vinduerne', '3 i alt']], 'own words about all'); eq(H([win({ join: true, text: '{name} er åbent' })])[0].title, '3 vinduer står åbne', 'words about one do not fit three');
    hush(j[0].key); ok(isHushed(j[0].key), 'all put aside'); set('binary_sensor.v3', 'off', { device_class: 'window', friendly_name: 'Kontoret' }); ok(isHushed(H([win({ join: true })])[0].key), 'one is closed: still put aside');
    set('binary_sensor.v3', 'on', { device_class: 'window', friendly_name: 'Kontoret' }, 1); ok(!isHushed(H([win({ join: true })])[0].key), 'one is opened again: it comes back');
    set('binary_sensor.v1', 'off', { device_class: 'window' }); set('binary_sensor.v2', 'off', { device_class: 'window' }); j = H([win({ join: true })]); ok(!j[0].many && j[0].title === 'Kontoret står åbent', 'one alone is told as one'); eq(H([win({ join: true, text: 'Luk {names} ({count})' })])[0].title, 'Luk Kontoret (1)', 'the same words for one');
    const b = H([on('switch.s', { buttons: [{ name: 'Stop', tap_action: { action: 'toggle', entity: 'switch.s' } }, { name: 'Jonas', for: ['u2'] }] })])[0].btns!; eq([b.length, b[0].on, b[0].state], [1, true, 'on'], 'a button on the message shows the state of what it turns off, and only for those who may see it');
    const M = (b2: any) => buildModel(hass, { ...c, blocks: [{ type: 'alert', ...b2 }] } as any, A, undefined, t, 'da').parts[0]?.hits?.map((h) => h.level ?? '-');
    hush(H([on('switch.s', { level: 'urgent' })])[0].key); eq(M({ alerts: [on('switch.s', { level: 'urgent' })] }), ['urgent'], 'an urgent one cannot be put aside'); eq(M({ alerts: [on('switch.s')] }), undefined, 'the same as a common one can');
  }
  return { passed, failed, messages };
}
