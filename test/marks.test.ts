/* What shows a card, as the mark tells it while the dashboard is edited: every button in the settings, and when it is sure that there is none. */
import { leadsIn, ledBy, vagueIn } from '../src/leads';
import { leadsTo, onPages } from '../src/editor/pages';

import { secondaryLine } from '../src/engine/secondary';

export async function run() {
  let passed = 0; const messages: string[] = [];
  const eq = (got: unknown, want: unknown, name: string) => { if (JSON.stringify(got) === JSON.stringify(want)) passed++; else messages.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const go = (card: string, more: object = {}) => ({ action: 'fire-dom-event', curio: { card, ...more } }); const C = (o: object) => ({ type: 'custom:curio-card', ...o });
  const by = (c: object) => leadsIn([c]).map((l) => [l.card, l.by, l.what, l.kind ?? '']);
  eq(by(C({ mode: 'separator', buttons: [{ name: 'Rum', menu: [{ name: 'Entré', tap_action: go('Entré ') }] }] })), [['entré', 'Rum', 'menu', 'separator']], 'a menu is what one looks for');
  eq(by(C({ mode: 'separator', title: 'Hjemme', buttons: [{ name: 'Rum', tap_action: go('gammel'), hold_action: go('y'), menu: [{ name: 'A', tap_action: go('x') }] }] })), [['y', 'Rum', 'menu', 'separator'], ['x', 'Rum', 'menu', 'separator']], 'a tap left behind on a button with a menu does nothing');
  eq(by(C({ mode: 'separator', title: 'Hjemme', buttons: [{ name: 'A', hold_action: go('x') }] })), [['x', 'Hjemme', 'card', 'separator']], 'the title of the card, and any gesture');
  eq(by(C({ title: '{{ x }}', title_buttons: [{ name: 'Vejr', tap_action: go('x') }, { icon: 'a', tap_action: go('x') }] })), [['x', 'Vejr', 'button', 'card'], ['x', '', 'none', 'card']], 'no title: the button, or nothing');
  eq(by(C({ mode: 'welcome', blocks: [{ buttons: [{ name: 'A', tap_action: go('x') }] }] })), [['x', '', 'none', 'welcome']], 'a welcome is known by its kind');
  eq(by({ type: 'vertical-stack', cards: [{ type: 'button', name: 'Knap', tap_action: go('x', { do: 'hide' }) }] }), [['x', 'Knap', 'card', '']], 'another card');
  eq(leadsIn([C({ mode: 'cards', reveal: { name: 'Ramme' }, cards: [{ card: { type: 'button', name: 'K', tap_action: go('x') } }] })])[0].inside, ['ramme'], 'inside a frame');
  eq([vagueIn({ views: [{ cards: [{ tap_action: go('a') }] }] }), vagueIn({ views: [{ cards: [{ t: '[[[ return {curio: 1} ]]]' }] }] }).all, vagueIn({ views: [{ cards: [{ tap_action: go('[[navn]]') }] }] }).all, vagueIn({ views: [{ cards: [{ content: '{{ states("x") }}' }] }] }).all, vagueIn({ strategy: { type: 'custom:y' } }).all, vagueIn({ strategy: { type: 'home' } }).all], [{ all: false, names: [] }, true, true, false, true, false], 'what may hide a button');
  eq(vagueIn({ button_card_templates: { a: { tap_action: go('Entré') } }, views: [] }).names, ['entré'], 'one kept for later');
  eq([ledBy({ tap_action: go('A'), menu: [{ tap_action: go('B') }, { hold_action: go('c') }] } as any), typeof ledBy({ tap_action: { action: 'toggle' } })], ['b|c', 'symbol'], 'what lights a button: the tap on one with a menu opens the menu');

  const conf: any = {
    hjem: { views: [{ title: 'Hjem', path: 'start', sections: [{ cards: [C({ reveal: { name: 'Entré', start: 'hidden' } }), C({ reveal: { name: 'entré' } }), C({ reveal: { name: 'Selv', start: 'hidden' }, title: 'Selv', title_buttons: [{ tap_action: go('Selv') }] }), C({ title: 'Top', title_buttons: [{ tap_action: go('Entré') }] })] }] },
      { title: 'Stue', cards: [C({ title: 'Genveje', title_buttons: [{ tap_action: go('Entré', { page: '/hjem/start' }) }, { tap_action: go('Bad') }] })] }] },
    andet: { views: [{ title: 'Alt', cards: [C({ title: 'Menu', title_buttons: [{ tap_action: go('Bad', { page: '/hjem/0' }) }] })] }] },
  };
  let heard: any; let stopped = 0; let fail: any;
  const h: any = { panels: Object.fromEntries(['lovelace', 'hjem', 'andet', 'config'].map((u) => [u, { url_path: u, component_name: u === 'config' ? 'config' : 'lovelace', title: u }])), localize: () => '', states: {},
    connection: { subscribeEvents: async (f: any) => { heard = f; return () => { stopped++; }; } },
    callWS: async (m: any) => { if (fail?.[m.url_path]) throw fail[m.url_path]; if (conf[m.url_path]) return conf[m.url_path]; throw { code: 'config_not_found' }; } };
  const had = Object.getOwnPropertyDescriptor(globalThis, 'location'); Object.defineProperty(globalThis, 'location', { value: { pathname: '/hjem/start' }, configurable: true, writable: true });
  const wait = () => new Promise((r) => setTimeout(r, 15)); let told = 0; const what = (n: string) => { const x = leadsTo(h, { name: n }); return [x.leads.map((l) => l.lead.by + (l.where ? `@${l.where}` : '')), x.sure, x.start]; };
  eq(leadsTo(h, { name: 'Entré' }).sure, false, 'nothing is sure before they are read'); const off = onPages(h, () => told++); await wait();
  eq(told > 0, true, 'told'); eq(what('Entré'), [['Top', 'Genveje@Stue'], true, true], 'here first, and one of the two is there from the start');
  eq(what('Bad'), [['Menu@andet'], true, false], 'another dashboard, and the page by its number'); eq(what('Selv'), [[], true, false], 'a card that is away can\'t bring itself out');
  conf.hjem.views[0].cards = [C({ title: 'Ny', title_buttons: [{ tap_action: go('Selv') }] })]; heard({ data: { url_path: 'hjem' } }); await wait(); eq(what('Selv')[0], ['Ny'], 'a change is seen at once');
  heard({ data: { url_path: 'hjem' } }); conf.hjem = { views: conf.hjem.views.slice(0, 1) }; heard({ data: { url_path: 'hjem' } }); await wait(); eq(what('Entré')[0], ['Top'], 'a change while it was being read');
  // the same name in two rooms: each has the button beside it, and one from outside is for both
  const room = (n: string) => [C({ mode: 'separator', title: `Lyd ${n}`, buttons: [{ name: 'K', tap_action: go('Afspiller') }], reveal: { name: n } }), C({ reveal: { name: 'Afspiller', within: n, start: 'hidden' } })];
  conf.hjem = { views: [{ title: 'Hjem', path: 'start', cards: [...room('Stue'), ...room('Loft'), C({ title: 'Top', title_buttons: [{ tap_action: go('Afspiller') }] })] }] }; heard({ data: { url_path: 'hjem' } }); await wait();
  eq(['Stue', 'Loft'].map((within) => leadsTo(h, { name: 'afspiller', within }).leads.map((l) => l.lead.by)), [['Lyd Stue', 'Top'], ['Lyd Loft', 'Top']], 'the button in the same room');
  eq(leadsIn([C({ title: 'Selv', reveal: { name: 'A', within: 'Stue' }, title_buttons: [{ tap_action: go('Stue') }] })])[0].inside, ['stue', 'a'], 'a card in a room is away with it');
  fail = { andet: { code: 'unknown_error' } }; heard({ data: { url_path: 'andet' } }); await wait(); eq(what('Bad'), [[], false, false], 'one that couldn\'t be read'); off(); await wait(); eq(stopped, 1, 'and it stops listening');
  if (had) Object.defineProperty(globalThis, 'location', had); else delete (globalThis as any).location;

  // the colour as a choice of its own in the line under the name
  const line = (a: object, l: string[], state = 'on') => secondaryLine(h, 'light.a', { entity_id: 'light.a', state, attributes: a } as any, l, undefined, 'da');
  const hue = { color_mode: 'hs', hs_color: [270, 90], brightness: 191 }; const white = { color_mode: 'color_temp', color_temp_kelvin: 2752, hs_color: [28, 60], brightness: 191 };
  eq([line(hue, ['kelvin', 'color']), line(white, ['kelvin', 'color']), line(hue, ['color', 'brightness', 'state']), line(hue, ['color'], 'off'), line({ color_mode: 'brightness', brightness: 9 }, ['color'])], [['Lilla'], ['2750 K'], ['Lilla', '75 %', 'on'], [], []], 'the one that fits how it is lit, in the order chosen');
  return { passed, failed: messages.length, messages };
}
