/* Showing and hiding cards: which one is out, what a press does, who it holds for, and what the editor finds in a dashboard. */
import { place, restore, store, win } from './fake-page';
import { arriving, isOut, join, leave, litOf, namedIn, press, revealAct, revealOf, type Reveal, type Shy } from '../src/reveal';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  try {
    const made: Shy[] = [];
    const card = (r: Reveal, may = true) => { const c = { isConnected: true, hidden: false, parentElement: null, may, reveal: () => r, mayShow() { return this.may; }, follow() { /* nothing to draw */ } }; made.push(c); join(c); return c; };
    const clear = () => { made.splice(0).forEach(leave); store.clear(); place.pathname += 'x'; win.dispatchEvent(new Event('location-changed')); return new Promise((r) => setTimeout(r, 5)); };
    const act = (c: string, o: object = {}) => ({ action: 'fire-dom-event', curio: { card: c, ...o } });
    const outs = (...n: string[]) => n.filter(isOut).join();

    eq(revealOf({ reveal: { name: ' ' } }), undefined, 'without a name there is nothing');
    eq(revealAct({ action: 'navigate', curio: { card: 'A' } }), undefined, 'only fire-dom-event');

    card({ name: 'A' }); card({ name: 'B', start: 'hidden' });
    eq(outs('A', 'B'), 'A', 'as they start');
    press({ card: ' a ' }); press({ card: 'b' }); eq(outs('A', 'B'), 'B', 'a press switches, and big letters do not matter');
    press({ card: 'B', do: 'show' }); eq(isOut('B'), true, 'show twice is still out'); press({ card: 'B', do: 'hide' }); eq(isOut('B'), false, 'hide');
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

    card({ name: 'A', start: 'hidden', remember: true }); press({ card: 'A' }); eq([...store.values()], ['1'], 'remembered');
    card({ name: 'To', start: 'hidden' }); card({ name: 'to', start: 'hidden' }); press({ card: 'To' }); eq(isOut('to'), true, 'two with the same name');
    const p = place.pathname; press({ card: 'Der', page: '/hus/andet' }); eq(place.pathname, '/hus/andet', 'the other page opens'); card({ name: 'Der', start: 'hidden' }); eq(isOut('Der'), true, 'and its card is out');
    await new Promise((r) => setTimeout(r, 5)); place.pathname = p; win.dispatchEvent(new Event('popstate')); await new Promise((r) => setTimeout(r, 5));
    eq(outs('A', 'To'), 'A', 'back again: only the remembered one');

    // a card that is empty: its button goes, and the next time the page opens it waits until the card has said how it is
    await clear(); const e1 = card({ name: 'Lys', start: 'hidden' }, false), e2 = card({ name: 'Lys', start: 'hidden' }, false); const lys = act('Lys');
    eq(litOf(lys), 'closed', 'both are empty'); e2.may = true; eq(litOf(lys), 'off', 'one has something'); press({ card: 'Lys' }); eq(litOf(lys), 'on', 'out'); e2.may = false; eq([litOf(lys), store.size], ['closed', 1], 'empty again, and noted'); e2.may = true; eq([litOf(lys), store.size], ['on', 0], 'it comes back as it was, and the note is gone');
    e2.may = false; litOf(lys); const dim = card({ name: 'Ny', start: 'hidden' }) as any; dim.ready = () => false; eq(litOf(act('Ny')), 'off', 'not known yet, and nothing noted: it is there'); made.splice(0, 2).forEach(leave); arriving();
    eq(litOf(lys), 'closed', 'the page is being built, and it was empty last time'); const e3 = card({ name: 'Lys', start: 'hidden' }) as any; e3.ready = () => false; eq(litOf(lys), 'closed', 'the card is there but does not know yet'); e3.ready = () => true; eq(litOf(lys), 'on', 'now it does, and it is out as before'); await clear();

    const l = namedIn({ cards: [{ type: 'custom:curio-card', reveal: { name: 'Lys', turns: true } }, { type: 'grid', cards: [{ type: 'custom:curio-card', reveal: { name: 'lys', start: 'hidden' } }] }, { type: 'button', reveal: { name: 'Nej' } },
      { type: 'button', tap_action: act('Lys') }, { type: 'button', tap_action: act('Lys', { do: 'hide' }) }] });
    eq(l, [{ name: 'Lys', n: 2, turns: true, start: true, by: 1 }], 'what the editor finds');
  } finally { restore(); }
  return { passed, failed, messages };
}
