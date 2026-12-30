/* Showing and hiding cards: which one is out, what a press does, who it holds for, and what the editor finds in a dashboard. */
import { place, restore, store, win } from './fake-page';
import { arriving, isOut, isShutIn, join, leave, litOf, joinNamed, namedIn, outersFor, press, revealAct, revealOf, type Reveal, type Shy } from '../src/reveal';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  try {
    const made: Shy[] = [];
    const card = (r: Reveal, may = true) => { const c = { isConnected: true, hidden: false, parentElement: null, may, reveal: () => r, mayShow() { return this.may; }, follow() { /* nothing to draw */ } }; made.push(c); join(c); return c; };
    const clear = () => { made.splice(0).forEach(leave); store.clear(); place.pathname += 'x'; win.dispatchEvent(new Event('location-changed')); return new Promise((r) => setTimeout(r, 5)); };
    const act = (c: string, o: object = {}) => ({ action: 'fire-dom-event', curio: { card: c, ...o } });
    const is = (name: string) => isOut({ name });
    const outs = (...n: string[]) => n.filter(is).join();

    eq(revealOf({ reveal: { name: ' ' } }), undefined, 'without a name there is nothing');
    eq(revealAct({ action: 'navigate', curio: { card: 'A' } }), undefined, 'only fire-dom-event');

    card({ name: 'A' }); card({ name: 'B', start: 'hidden' });
    eq(outs('A', 'B'), 'A', 'as they start');
    press({ card: ' a ' }); press({ card: 'b' }); eq(outs('A', 'B'), 'B', 'a press switches, and big letters do not matter');
    press({ card: 'B', do: 'show' }); eq(is('B'), true, 'show twice is still out'); press({ card: 'B', do: 'hide' }); eq(is('B'), false, 'hide');
    eq(litOf(act('B')), 'off', 'the button is not lit'); eq(litOf(act('Nej')), 'gone', 'there is none with that name'); eq(litOf(act('B', { page: '/hus/andet' })), 'off', 'on another page nothing is known');
    press({ card: 'B' }); eq(litOf(act('B')), 'on', 'lit'); eq(litOf(act('B', { do: 'hide' })), 'off', 'a button that only hides is never lit');
    await clear();

    card({ name: 'A', turns: true }); const b = card({ name: 'B', turns: true, start: 'hidden' }); card({ name: 'C', turns: true, start: 'hidden' }); card({ name: 'Fri', start: 'hidden' });
    press({ card: 'B' }); eq(outs('A', 'B', 'C'), 'B', 'one at a time'); press({ card: 'B' }); eq(outs('A', 'B', 'C'), 'B', 'one is always out');
    press({ card: 'Fri' }); eq(outs('A', 'B', 'C', 'Fri'), 'B,Fri', 'one outside the group is by itself');
    b.may = false; eq(outs('A', 'B', 'C'), 'A', 'the one in front may no longer be seen: the first takes over'); eq(litOf(act('B')), 'closed', 'and its button goes'); press({ card: 'B' }); eq(outs('A', 'B', 'C'), 'A', 'a press does not bring it out');
    b.may = true; press({ card: 'C' }); press({ card: 'C', do: 'hide' }); eq(outs('A', 'B', 'C'), 'A', 'hiding the one in front brings the first back');
    await clear();

    card({ name: 'A', turns: true }, false); card({ name: 'B', turns: true, start: 'hidden' }); eq(outs('A', 'B'), '', 'the first is not for this person'); press({ card: 'B' }); eq(outs('B'), 'B', 'the other works'); press({ card: 'B' }); eq(outs('B'), '', 'and goes away again, since none starts in front');
    await clear();

    card({ name: 'A', start: 'hidden', remember: true }); press({ card: 'A' }); eq([...store].filter(([k]) => k.startsWith('curio-show:')).map(([, v]) => v), ['1'], 'remembered');
    card({ name: 'To', start: 'hidden' }); card({ name: 'to', start: 'hidden' }); press({ card: 'To' }); eq(is('to'), true, 'two with the same name');
    const p = place.pathname; press({ card: 'Der', page: '/hus/andet' }); eq(place.pathname, '/hus/andet', 'the other page opens'); card({ name: 'Der', start: 'hidden' }); eq(is('Der'), true, 'and its card is out');
    await new Promise((r) => setTimeout(r, 5)); place.pathname = p; win.dispatchEvent(new Event('popstate')); await new Promise((r) => setTimeout(r, 5));
    eq(outs('A', 'To'), 'A', 'back again: only the remembered one');

    // a card that is empty: its button goes, and the next time the page opens it waits until the card has said how it is
    await clear(); const e1 = card({ name: 'Lys', start: 'hidden' }, false), e2 = card({ name: 'Lys', start: 'hidden' }, false); const lys = act('Lys');
    eq(litOf(lys), 'closed', 'both are empty'); e2.may = true; eq(litOf(lys), 'off', 'one has something'); press({ card: 'Lys' }); eq(litOf(lys), 'on', 'out'); e2.may = false; eq([litOf(lys), store.size], ['closed', 1], 'empty again, and noted'); e2.may = true; eq([litOf(lys), store.size], ['on', 0], 'it comes back as it was, and the note is gone');
    e2.may = false; litOf(lys); const dim = card({ name: 'Ny', start: 'hidden' }) as any; dim.ready = () => false; eq(litOf(act('Ny')), 'off', 'not known yet, and nothing noted: it is there'); made.splice(0, 2).forEach(leave); arriving();
    eq(litOf(lys), 'closed', 'the page is being built, and it was empty last time'); const e3 = card({ name: 'Lys', start: 'hidden' }) as any; e3.ready = () => false; eq(litOf(lys), 'closed', 'the card is there but does not know yet'); e3.ready = () => true; eq(litOf(lys), 'on', 'now it does, and it is out as before'); await clear();

    // a card inside another: Rum shows Entré, and in it a button shows the player
    const at = (name: string, within?: string) => isOut({ name, within }); const see = () => [at('Entré'), at('Bryggers'), at('Afspiller', 'Entré')].map(Number).join('');
    const rooms = () => [card({ name: 'Entré', turns: true, remember: true }), card({ name: 'Bryggers', turns: true, remember: true, start: 'hidden' })];
    rooms(); const pl = card({ name: 'Afspiller', within: 'Entré', turns: true, start: 'hidden' });
    eq(see(), '100', 'it starts away'); press({ card: 'Afspiller' }); eq([see(), litOf(act('Afspiller'))], ['101', 'on'], 'out, and its room is still there');
    press({ card: 'Bryggers' }); eq([see(), litOf(act('Afspiller')), isShutIn({ name: 'Afspiller', within: 'Entré' })], ['010', 'off', true], 'the room goes, and it goes with it'); press({ card: 'Entré' }); eq(see(), '101', 'back again: as it was left');
    press({ card: 'Afspiller' }); eq(see(), '100', 'its own button puts it away'); press({ card: 'Bryggers' }); press({ card: 'Afspiller' }); eq(see(), '101', 'a button elsewhere brings the room along');
    press({ card: 'Bryggers' }); press({ card: 'Afspiller', do: 'hide' }); press({ card: 'Entré' }); eq(see(), '100', 'put away while the room is away'); press({ card: 'Afspiller' });
    eq(JSON.stringify([...store].filter(([k]) => k.startsWith('curio-show:')).map(([k]) => k.split('|')[1]).sort()), '["bryggers","entré"]', 'only the rooms are remembered');
    pl.may = false; eq([see(), litOf(act('Afspiller'))], ['100', 'closed'], 'not for this person: its button goes'); await clear();
    // the same name in two rooms, and two in one room that take turns
    rooms(); card({ name: 'Afspiller', within: 'Entré', start: 'hidden', remember: true }); card({ name: 'Afspiller', within: 'Bryggers', start: 'hidden' }); card({ name: 'Lys', within: 'Entré', start: 'hidden', turns: true }); card({ name: 'Varme', within: 'Entré', start: 'hidden', turns: true });
    press({ card: 'Afspiller' }); eq([at('Afspiller', 'Entré'), at('Afspiller', 'Bryggers')], [true, false], 'the one in the room that is out'); press({ card: 'Bryggers' }); eq([at('Afspiller', 'Bryggers'), litOf(act('Afspiller'))], [false, 'off'], 'the other room has its own'); press({ card: 'Entré' }); eq(at('Afspiller', 'Entré'), true, 'and the first is as it was');
    press({ card: 'Lys' }); press({ card: 'Varme' }); eq([at('Lys', 'Entré'), at('Varme', 'Entré'), at('Entré'), at('Afspiller', 'Entré')], [false, true, true, true], 'turns are taken inside the room'); press({ card: 'Varme' }); eq([at('Varme', 'Entré'), at('Entré')], [false, true], 'none has to be out in there');
    await clear(); const gone = card({ name: 'A', within: 'Findes ikke' }); eq(at('A', 'Findes ikke'), false, 'what it is inside is not there'); press({ card: 'A' }); leave(gone); card({ name: 'X', within: 'Y' }); card({ name: 'Y', within: 'x' }); eq([at('X', 'Y'), at('Y', 'X')], [true, true], 'inside each other: nobody holds the other back'); card({ name: 'Z', within: ' z ' }); eq(at('Z'), true, 'inside itself says nothing');
    await clear(); card({ name: 'Uden', within: 'Tom' }); const tom = card({ name: 'Tom' }, false); eq(at('Uden', 'Tom'), false, 'the room is not for this person'); tom.may = true; eq(at('Uden', 'Tom'), true, 'now it is');
    await clear(); press({ card: 'Der', page: '/hus/rum' }); card({ name: 'Ude', turns: true }); card({ name: 'Inde', turns: true, start: 'hidden' }); card({ name: 'Der', within: 'Inde', start: 'hidden' }); await new Promise((r) => setTimeout(r, 10)); eq([at('Ude'), at('Inde'), at('Der', 'Inde')], [false, true, true], 'from another page the room comes along');
    const nest = namedIn([{ type: 'custom:curio-card', reveal: { name: 'Entré' } }, ...['Entré', 'Bad'].map((within) => ({ type: 'custom:curio-card', reveal: { name: 'Lyd', within, start: 'hidden' } })), { type: 'custom:curio-card', reveal: { name: 'Bas', within: 'lyd' } }]);
    eq([nest.map((x) => [x.name, x.within, x.n]), joinNamed(nest[1]), outersFor(nest, 'Entré'), outersFor(nest, 'Bas')], [[['Entré', undefined, 1], ['Lyd', 'Entré', 1], ['Lyd', 'Bad', 1], ['Bas', 'lyd', 1]], { name: 'Lyd', within: 'Entré', start: 'hidden' }, [], ['Entré', 'Lyd']], 'in the editor: each on its own, and never in a ring');
    await clear();

    const l = namedIn({ cards: [{ type: 'custom:curio-card', reveal: { name: 'Lys', turns: true } }, { type: 'grid', cards: [{ type: 'custom:curio-card', reveal: { name: 'lys', start: 'hidden' } }] }, { type: 'button', reveal: { name: 'Nej' } },
      { type: 'button', tap_action: act('Lys') }, { type: 'button', tap_action: act('Lys', { do: 'hide' }) }] });
    eq(l, [{ name: 'Lys', n: 2, turns: true, start: true, remember: false, by: 1 }], 'what the editor finds');
    eq(joinNamed(l[0]), { name: 'Lys', turns: true }, 'a card that takes the name does as they do together');
    const shy = namedIn([{ type: 'custom:curio-card', reveal: { name: 'Bad', start: 'hidden' } }, { type: 'custom:curio-card', reveal: { name: 'bad', start: 'hidden', remember: true } }])[0];
    eq([joinNamed(shy), 'turns' in joinNamed(shy) && joinNamed(shy).turns], [{ name: 'Bad', start: 'hidden', remember: true }, undefined], 'hidden and remembered; turns is cleared, not left as it was');
  } finally { restore(); }
  return { passed, failed, messages };
}
