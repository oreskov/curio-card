/* Changing recipe: what belonged to the old content goes, the look and everything that may still fit stays. */
import { RECIPES } from '../src/editor/recipes';
import { leftovers } from '../src/editor/leftovers';
import { customizeMatches } from '../src/engine/items';
import { createFilterEngine } from '../src/engine/filter';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  const states: any = {}; const add = (id: string, state: string, a: any = {}) => { states[id] = { entity_id: id, state, attributes: a }; };
  add('sensor.t1', '21', { device_class: 'temperature' }); add('sensor.h1', '40', { device_class: 'humidity' }); add('sensor.p1', '9', { device_class: 'power' }); add('sensor.b1', '10', { device_class: 'battery' });
  add('climate.a', 'auto'); add('light.a', 'off'); add('light.b', 'on'); add('media_player.a', 'playing'); add('cover.a', 'open'); add('vacuum.a', 'docked'); add('scene.a', 'x'); add('person.a', 'home');
  add('binary_sensor.d', 'on', { device_class: 'door' }); add('binary_sensor.m', 'off', { device_class: 'motion' }); add('lock.a', 'locked'); add('update.a', 'on'); add('switch.off', 'unavailable'); add('alarm_control_panel.a', 'disarmed');
  const hass: any = { states, entities: {}, devices: {}, areas: {} };
  const inc = (id: string) => RECIPES.find((r) => r.id === id)!.config.filter?.include; const co = (field: string, value: string, operator = 'is') => ({ field, operator, value });
  const cz = (l: any[], to: string) => { const o = leftovers({ type: 'x', customize: l } as any, inc(to), false, hass); return 'customize' in o ? o.customize ?? [] : l; };
  const T = { entity: 'sensor.t1', name: 'Masterbad' }, L = { entity: 'light.a', name: 'Lampe' };
  eq(cz([T, { entity: 'sensor.t1, sensor.h1', icon: 'x' }], 'climate'), [], 'the picture: sensors to thermostats');
  eq(cz([T], 'humid'), [], 'another kind of sensor'); eq(cz([T], 'temp'), [T], 'still there'); eq(cz([T, L], 'offline'), [T, L], 'anything can be offline');
  eq(cz([L], 'rooms'), [L], 'lights to lights'); eq(cz([L], 'lights'), [L], 'a light that is off right now'); eq(cz([T, L, { entity: 'climate.a', color: 'red' }], 'climate'), [{ entity: 'climate.a', color: 'red' }], 'only what does not fit');
  const gen = [{ entity: '*', color: 'red' }, { conditions: [co('area', 'x')], color: 'red' }, { conditions: [co('state', '5', 'gt')] }, { entity: '*bad*', name: 'n' }, { conditions: [co('domain', 'climate, light', 'in')] }, { entity: 'sensor.t1, climate.a' }, {}];
  eq(cz(gen, 'climate'), gen, 'what may still fit'); eq(cz([{ entity: 'sensor.*' }, { entity: 'sensor.none_*' }, { conditions: [co('domain', 'sensor')] }, { conditions: [co('device_class', 'temperature'), co('state', '25', 'gt')] }], 'climate'), [], 'patterns and conditions that never can');
  eq(cz([{ entity: 'climate.gone' }, { entity: 'sensor.gone' }, { entity: 'climate.none_*' }], 'climate'), [{ entity: 'climate.gone' }, { entity: 'climate.none_*' }], 'gone from Home Assistant'); eq(cz([{ entity: 'sensor.gone' }], 'temp'), [{ entity: 'sensor.gone' }], 'gone, and its kind unknown');
  eq(cz([T, { entity: '*' }, { conditions: [co('domain', 'sensor')] }], 'own'), [{ entity: '*' }, { conditions: [co('domain', 'sensor')] }], 'an empty card');
  eq(leftovers({ type: 'x', customize: [T] } as any, inc('climate'), false, undefined), {}, 'without Home Assistant nothing is judged');
  // every recipe: nothing is dropped that has an effect on the new card, now or when the states change
  for (const r of RECIPES) { const i = r.config.filter?.include; if (!i) continue; const found = createFilterEngine(r.config.filter)!.update(hass);
    const l = Object.keys(states).map((entity) => ({ entity })); const left = cz(l, r.id); const gone = l.filter((e) => !left.includes(e));
    eq(gone.filter((e) => found.some((id) => customizeMatches(e, id, hass))), [], `${r.id}: nothing in use is lost`); }
  // the other settings
  const look = { type: 'x', theme: 'pulse', layout: 'list', buttons: [{ name: 'a' }], button_look: { media: { media_play: { hidden: true } } }, controls: ['brightness'], group_look: { area: { k: { name: 'K' } } }, max_items: 3, tap_action: { action: 'none' }, for: ['u'], reveal: { name: 'r' }, title_buttons: [{ type: 'all_off' }], secondary_info: ['area', 'brightness'] };
  eq(leftovers(look as any, inc('climate'), false, hass), {}, 'the look stays');
  const lo = (c: any, to: string, same = false) => { const o: any = leftovers({ type: 'x', ...c }, inc(to), same, hass); return Object.fromEntries(Object.entries({ ...c, ...o }).filter(([, v]) => v !== undefined)); };
  eq(lo({ summary_text: '{count} lamper', summary_text_one: 'en lampe', empty_text: 'Mørkt' }, 'climate'), {}, 'words about the old'); eq(lo({ summary_text: '{count}/{total}' }, 'climate'), { summary_text: '{count}/{total}' }, 'numbers fit anything'); eq(lo({ summary_text: 'Viser {total} Rum', empty_text: 'x' }, 'climate', true), { summary_text: 'Viser {total} Rum', empty_text: 'x' }, 'the same recipe again keeps the words');
  eq(lo({ looks: { a: { title: 'Mine', theme: 'glass' }, b: { title: 'B' }, c: { title: null } } }, 'climate'), { looks: { a: { theme: 'glass' }, c: { title: null } } }, "a person's own title");
  eq(lo({ group_rules: [{ name: 'S', conditions: [co('entity_id', 'sensor.t1')] }, { name: 'R', conditions: [co('area', 'k')] }], group_rest_label: 'z' }, 'climate'), { group_rules: [{ name: 'R', conditions: [co('area', 'k')] }], group_rest_label: 'z' }, 'own groups'); eq(lo({ group_rules: [{ conditions: [co('domain', 'sensor')] }], group_rest_label: 'z' }, 'climate'), {}, 'no groups left');
  eq(lo({ secondary_info: ['brightness'] }, 'climate'), {}, 'a line that would be empty'); eq(lo({ secondary_info: ['brightness'] }, 'rooms'), { secondary_info: ['brightness'] }, 'a line that works');
  eq(lo({ hide_unavailable: true }, 'offline'), {}, 'offline and hidden'); eq(lo({ hide_unavailable: true }, 'climate'), { hide_unavailable: true }, 'elsewhere it stays');
  return { passed, failed, messages };
}
