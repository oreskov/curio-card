/* A frame with other cards: what it holds, what follows along when a card becomes one, and what the clean up leaves alone. */
import { heldIn, isFrame } from '../src/frame';
import { audit } from '../src/editor/migrate';
import { switchKind } from '../src/editor/kinds';
import { limits } from '../src/personal-card';
import { aboutCard, cardTypes, typeOf } from '../src/editor/ha-cards';
import { translator } from '../src/i18n';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  const g = globalThis as any; const had = Object.getOwnPropertyDescriptor(g, 'window');
  Object.defineProperty(g, 'window', { value: { customCards: [{ type: 'curio-card', name: 'Curio Card' }, { type: 'nameless' }, {}] }, configurable: true, writable: true });
  try {
    const tile = { type: 'tile', entity: 'light.a' }; const held = { card: tile, half: true, for: ['x'] };
    eq([isFrame({ mode: 'cards' }), isFrame({ mode: 'welcome' }), isFrame({}), isFrame(undefined)], [true, false, false, false], 'which cards are frames');
    eq(heldIn({ cards: [held, tile, null, 'tile', { card: null }, {}] }), [held, { card: tile }], 'a card written straight into the list counts, nonsense does not');
    eq([heldIn({}), heldIn({ cards: 'x' })], [[], []], 'no list');

    const cfg = { type: 'custom:curio-card', mode: 'cards', cards: [held, { card: { type: 'custom:curio-card', theme: 'nonsense' } }], reveal: { name: 'A' }, for: ['x'], grid_options: { columns: 6 }, visibility: [] } as any;
    eq(audit(cfg).changes, [], 'nothing to clean in a frame'); eq(audit(cfg).next, cfg, 'and the cards in it are left alone');
    eq(audit({ ...cfg, layout: 'list' }).changes.length, 1, 'a setting a frame does not read'); eq(limits(cfg).length, 2, 'the frame and one card are only for some');

    const card = { type: 'custom:curio-card', title: 'Lys', theme: 'pulse', entities: ['light.a'], reveal: { name: 'A' }, for: ['x'], grid_options: { columns: 6 } };
    const there = switchKind(card, {}, 'cards'); eq(there.next, { type: card.type, mode: 'cards', cards: [], reveal: card.reveal, for: card.for, grid_options: card.grid_options }, 'a card becomes a frame');
    const back = switchKind({ ...there.next, cards: [held] }, there.stash, 'card'); const sort = (o: object) => Object.fromEntries(Object.entries(o).sort());
    eq(sort(back.next), sort(card), 'and back again, as it was'); eq((switchKind(back.next, back.stash, 'cards').next as any).cards, [held], 'and the cards are still there');
    eq((switchKind({ type: 'x', title: 'T', theme: 'pulse' }, {}, 'separator').next as any).theme, 'pulse', 'the theme still follows to a separator');

    const words: Record<string, string> = { 'ui.panel.lovelace.editor.card.tile.name': 'Flise', 'ui.panel.lovelace.editor.card.energy-compare.name': 'Sammenlign' };
    const hass = { states: { 'light.a': { attributes: { friendly_name: 'Loft' } } }, localize: (k: string) => words[k] ?? '' } as any; const t = translator('da');
    eq(cardTypes(hass).map((x) => [x.type, x.name, x.part]), [['custom:curio-card', 'Curio Card', 'own'], ['custom:nameless', 'nameless', 'own'], ['tile', 'Flise', 'ha'], ['energy-compare', 'Sammenlign', 'energy']], 'only the types Home Assistant has a name for');
    eq([typeOf(hass, 'tile').name, typeOf(hass, 'gone').name, typeOf(hass, 'custom:gone').name], ['Flise', 'gone', 'gone'], 'an unknown card is called by its type');
    const say = (c: object) => aboutCard(t, hass, { type: 'tile', ...c } as any);
    eq([say({ entity: 'light.a' }), say({ entity: 'light.b' }), say({ name: { type: 'entity' }, entity: 'light.a' }), say({ cards: [tile] }), say({ cards: [tile, tile] }), say({ content: '\nHej\nmed dig' }), say({ entities: ['a', 'b'] }), say({}), say({ type: 'custom:curio-card', mode: 'separator' })],
      ['Loft', 'light.b', 'Loft', '1 kort', '2 kort', 'Hej', '2 entiteter', '', t('r_separator')], 'the words that tell cards apart');
  } finally { if (had) Object.defineProperty(g, 'window', had); else delete g.window; }
  return { passed, failed, messages };
}
