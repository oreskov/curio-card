/* A separator whose title follows the card that is out: which button gives the title, whose numbers are shown, and what is remembered. */
import { place, restore, store, win } from './fake-page';
import { join, lastShown, leave, press, type Reveal, type Shy } from '../src/reveal';
import { btnsOf } from '../src/buttons';
import { followed, shownBtn } from '../src/follow';
import { sameIn } from '../src/engine/room';
import { fitButton } from '../src/editor/clip-fit';
import { sepStyle, type SeparatorConfig } from '../src/separator';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  const s = (entity_id: string, state: string, device_class?: string, more = {}) => ({ entity_id, state, attributes: { friendly_name: entity_id, device_class, ...more } });
  const all = [s('sensor.entre_temp', '21.8', 'temperature'), s('sensor.bad_temp', '23.1', 'temperature'), s('sensor.bad_temp_2', '9', 'temperature'), s('sensor.bad_hum', '61', 'humidity'), s('sensor.ude', '3', 'temperature'), s('sensor.effekt', '900', 'power'), s('sensor.bad_batteri', '80', 'battery'), s('climate.gang', 'heat', undefined, { current_temperature: 19.5 }), s('light.bad', 'on', undefined, { icon: 'mdi:x' })];
  const at: Record<string, string> = { 'sensor.entre_temp': 'entre', 'sensor.bad_temp': 'bad', 'sensor.bad_temp_2': 'bad', 'sensor.bad_hum': 'bad', 'sensor.bad_batteri': 'bad', 'climate.gang': 'gang', 'light.bad': 'bad' };
  const hass: any = { states: Object.fromEntries(all.map((x) => [x.entity_id, x])), entities: Object.fromEntries(Object.entries(at).map(([id, area_id]) => [id, { entity_id: id, area_id }])), areas: { entre: { area_id: 'entre', name: 'Entréen' }, bad: { area_id: 'bad', name: 'Bad' }, gang: { area_id: 'gang', name: 'Gang' }, tom: { area_id: 'tom', name: 'Tom' } } };
  const show = (card: string, o = {}) => ({ action: 'fire-dom-event', curio: { card, ...o } });
  const buttons: any[] = [{ name: 'Entréen', icon: 'mdi:coat-rack', area: 'entre', tap_action: show('Entre') }, { name: 'Bryggers', tap_action: show('Bryggers') }, { name: 'Flere', menu: [{ name: 'Badet', icon: 'mdi:shower', area: 'bad', tap_action: show('Bad') }, { entity: 'light.bad', area: 'tom', tap_action: show('Tom') }] }, { icon: 'mdi:sofa', area: 'gang', tap_action: show('Gangen') }, { name: 'Væk', tap_action: show('Entre', { do: 'hide' }) }];
  const c: SeparatorConfig = { type: 'x', mode: 'separator', style: 'meter', title: 'Huset', icon: 'mdi:home', subtitle: 'Vælg', title_follow: true, values: ['sensor.entre_temp', { count: 'light', area: 'entre' }, 'sensor.effekt'], buttons };
  const now = (o: Partial<SeparatorConfig> = {}) => { const f = followed(hass, { ...c, ...o }, btnsOf(hass, buttons, { id: 'u', name: 'U' }, 's')); return [f.c.title, f.c.icon, f.c.subtitle, (f.c.values as any[]).map((v) => v.entity ?? v.area ?? v), f.entity]; };
  const made: Shy[] = [];
  const card = (r: Reveal) => { const x = { isConnected: true, hidden: false, parentElement: null, may: true, reveal: () => r, mayShow() { return this.may; }, follow() { /* nothing to draw */ } }; made.push(x); join(x); return x; };
  const clear = (more = 'x') => { made.splice(0).forEach(leave); place.pathname += more; win.dispatchEvent(new Event('location-changed')); return new Promise((r) => setTimeout(r, 5)); };
  const own = ['Huset', 'mdi:home', 'Vælg', ['sensor.entre_temp', 'entre', 'sensor.effekt'], undefined];
  try {
    const [, , bad] = ['Entre', 'Bryggers', 'Bad', 'Tom', 'Gangen'].map((name) => card({ name, start: 'hidden' }));
    eq(now(), own, 'nothing out: its own title and numbers');
    press({ card: 'Bad' }); eq(now(), ['Badet', 'mdi:shower', undefined, ['sensor.bad_temp', 'bad'], undefined], 'a button in a menu, the room\'s own numbers, and nothing the room has not got');
    eq(now({ title_follow: undefined }), own, 'turned off nothing changes');
    press({ card: 'Entre' }); eq(now(), ['Entréen', 'mdi:coat-rack', undefined, ['sensor.entre_temp', 'entre'], undefined], 'several out: the last one shown');
    press({ card: 'Bad', do: 'show' }); eq(now()[0], 'Badet', 'shown again it is the last'); press({ card: 'Bad' }); eq(now()[0], 'Entréen', 'put away: the one before');
    press({ card: 'Bryggers' }); eq(now(), ['Bryggers', undefined, undefined, [], undefined], 'no room, no numbers');
    press({ card: 'Tom' }); eq(now(), ['light.bad', undefined, undefined, ['tom'], 'light.bad'], 'name and icon from the entity');
    press({ card: 'Gangen' }); eq(now(), ['Gangen', 'mdi:sofa', undefined, ['climate.gang', 'gang'], undefined], 'no name: the card\'s, and a thermostat for a thermometer');
    press({ card: 'Bad' }); bad.may = false; eq(now()[0], 'Gangen', 'a card that is empty or not for this person does not count'); bad.may = true;

    // the line's own level
    const level = (id: string, o = {}) => followed(hass, { ...c, level_entity: id, ...o }, btnsOf(hass, buttons, { id: 'u', name: 'U' }, 's')).c.level_entity;
    eq([level('sensor.entre_temp'), level('sensor.effekt'), level('sensor.bad_batteri')], ['sensor.bad_temp', 'sensor.effekt', 'sensor.bad_batteri'], 'a room\'s reading follows, the house\'s stays');
    press({ card: 'Bryggers', do: 'show' }); eq(level('sensor.entre_temp'), undefined, 'and goes when there is no room');
    hass.areas.bad.temperature_entity_id = 'sensor.bad_temp_2'; eq(sameIn(hass, 'bad', 'sensor.ude'), 'sensor.bad_temp_2', 'the one chosen in the room\'s settings wins');
    eq(sameIn(hass, 'bad', 'sensor.bad_temp'), 'sensor.bad_temp', 'one that is in the room already stays'); delete hass.areas.bad.temperature_entity_id;

    eq([sepStyle({ type: 'x', title_follow: true }), sepStyle({ type: 'x' })], ['heading', 'line'], 'without a title of its own it is still a heading');
    eq(followed(hass, { ...c, style: 'line' }, btnsOf(hass, buttons, { id: 'u', name: 'U' }, 's')).c.title, 'Huset', 'a line has no title to change');
    await clear();

    // before anybody has pressed, and what is remembered
    ['Entre', 'Bryggers'].forEach((name) => card({ name })); eq(now()[0], 'Entréen', 'out from the start: the first button'); await clear();
    const home = place.pathname; const set = () => ['Entre', 'Bryggers', 'Bad'].forEach((name) => card({ name, start: 'hidden', remember: name !== 'Bryggers' }));
    set(); for (const x of ['Bad', 'Entre', 'Bryggers']) press({ card: x }); eq(now()[0], 'Bryggers', 'the last of three');
    await clear('/væk'); place.pathname = home; win.dispatchEvent(new Event('location-changed')); await new Promise((r) => setTimeout(r, 5)); set();
    eq(now()[0], 'Entréen', 'back again: the last of the remembered ones'); eq(lastShown(['bad', 'ENTRE ']), 'entre', 'big letters do not matter');
    store.set('curio-order:' + home, '{x'); eq(shownBtn([]), undefined, 'no buttons');

    // copied to another place
    eq([fitButton(hass, buttons[0], 'line', 'menu').data.area, fitButton(hass, buttons[0], 'line', 'title').data.area, fitButton(hass, buttons[2], 'line', 'welcome').data.menu[0].area], ['entre', undefined, undefined], 'the room stays on separators');
    await clear();
  } finally { made.splice(0).forEach(leave); restore(); }
  return { passed, failed, messages };
}
