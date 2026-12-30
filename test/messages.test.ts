/* The messages: what is true, in which words, how long it waits, what counts as solved, and what the settings become. */
import { restore } from './fake-page';
import { buttonsOf, canEnd, doneOf, isPut, kindOf, messagesOf, movingOf, MSG_KINDS, MSG_KEYS, sampleOf, solvedOf, toldNow, toneOf, unsure, waitOf, type Memory, type Message, type Told } from '../src/messages-data';
import { hush, unhush } from '../src/welcome-data';
import { audit } from '../src/editor/migrate';
import { switchKind } from '../src/editor/kinds';
import { clock } from '../src/engine/filter';
import { translator } from '../src/i18n';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  const t = translator('da'); const en = translator('en'); const was = clock.now; let now = Date.parse('2026-12-29T12:00:00Z'); clock.now = () => now;
  try {
    const S: Record<string, any> = {}; let entities: Record<string, any> = {}; let devices: Record<string, any> = {};
    const put = (id: string, state: string, min = 60, attributes: object = {}) => { const at = new Date(now - min * 6e4).toISOString(); S[id] = { entity_id: id, state, attributes: { ...S[id]?.attributes, ...attributes }, last_changed: at, last_updated: at }; };
    const hass = () => ({ states: { ...S }, entities, devices, areas: {}, floors: {}, labels: {}, services: {}, user: { id: 'u1', name: 'Alma' }, language: 'da', locale: { language: 'da' }, localize: () => '', formatEntityState: (s: any) => [s.state, s.attributes.unit_of_measurement].filter(Boolean).join(' '), config: {} }) as any;
    const mem = (): Memory => ({ first: new Map(), on: new Map(), silent: new Map() }); const me = { id: 'u1', name: 'Alma' } as any;
    const tell = (l: (Message | string)[], m = mem(), tt = t) => toldNow(hass(), messagesOf({ messages: l }), me, tt, m); const line = (n: Told) => `${n.title}|${n.sub}`; const say = (l: (Message | string)[], tt = t) => tell(l, mem(), tt).told.map(line);

    put('light.loft', 'on', 60, { friendly_name: 'Loftslampen' }); put('light.gang', 'on', 60, { friendly_name: 'Gangen' }); put('binary_sensor.v1', 'off', 60, { friendly_name: 'Badeværelset', device_class: 'window' }); put('binary_sensor.v2', 'off', 60, { friendly_name: 'Kontoret', device_class: 'window' });
    put('cover.port', 'closed', 60, { friendly_name: 'Garagen', device_class: 'garage' }); put('cover.gardin', 'open', 60, { friendly_name: 'Gardinet', device_class: 'curtain' }); put('lock.dor', 'locked', 60, { friendly_name: 'Hoveddøren' }); put('sensor.bat', '80', 60, { friendly_name: 'Termostat batteri', device_class: 'battery', unit_of_measurement: '%' });
    put('binary_sensor.vand', 'off', 60, { friendly_name: 'Bryggerset', device_class: 'moisture' }); put('sensor.vask', 'wash', 60, { friendly_name: 'Vaskemaskinen status', options: ['wash', 'done'] });
    const all = ['lamp', 'open', 'garage', 'lock', 'battery', 'danger', { kind: 'machine', machine: 'sensor.vask' } as Message];
    eq(say(all), [], 'a home where all is well says nothing'); eq(say([]), [], 'no messages');
    put('light.loft', 'unavailable', 12); eq(say(all), ['Lyset er slukket på kontakten|Loftslampen · i 12 min'], 'a lamp off at the wall'); put('light.gang', 'unavailable', 5); eq(say(['lamp']), ['Lyset er slukket på kontakten|Loftslampen og Gangen'], 'two lamps are one message'); eq(say([{ kind: 'lamp', join: false }]).length, 2, 'or one each');
    put('binary_sensor.v1', 'on', 20); eq(say(['open']), ['Badeværelset står åbent|I 20 min'], 'a window'); put('binary_sensor.v2', 'on', 12); eq(say(['open']), ['2 vinduer står åbne|Badeværelset og Kontoret'], 'two windows');
    put('cover.port', 'open', 5); eq(say(['garage']), [], 'a gate gets ten minutes'); put('cover.port', 'open', 20); eq(say(['garage']), ['Garagen står åben|I 20 min'], 'then it is said, and a curtain is no gate');
    put('lock.dor', 'unlocked', 11); eq(say(['lock']), ['Hoveddøren er ikke låst|I 11 min'], 'a door'); put('sensor.bat', '8', 11); eq(say(['battery']), ['Termostat er ved at løbe tør|8 % tilbage'], 'a battery is called what it sits in');
    put('binary_sensor.vand', 'on', 0); put('sensor.vask', 'done', 25); eq(say(all).map((x) => x.split('|')[0])[0], 'Der er vand på gulvet', 'the most important on top'); eq(say(all).slice(-1)[0].split('|')[0], 'Vaskemaskinen er færdig', 'good news last'); eq(say(all, en).length, 7, 'in English too');
    eq(say([{ kind: 'lamp', text: 'Tænd {names} på væggen', sub: false }]), ['Tænd Loftslampen og Gangen på væggen|'], 'own words'); eq(say([{ kind: 'garage', text: 'Porten!', sub: '{name} er {state}' }])[0].startsWith('Porten!|Garagen er '), true, 'the small line in own words');

    // how long it waits
    const w = (m: Message) => waitOf(m); eq([w({ kind: 'lamp' }), w({ kind: 'open' }), w({ kind: 'danger' }), w({ kind: 'open', tone: 'urgent' }), w({ kind: 'danger', wait: '00:02:00' }), w({ wait: 0 }), w({ wait: 5 }), w({ kind: 'lamp', wait: '' })], [6e4, 3e4, 0, 0, 12e4, 0, 5e3, 6e4], 'waits');
    const m1 = mem(); put('light.gang', 'on', 0); put('light.loft', 'unavailable', 0); let r = tell(['lamp'], m1); eq([r.told.length, r.due - now], [0, 6e4], 'it waits and knows until when'); now += 6e4; r = tell(['lamp'], m1); eq([r.told.length, r.due], [1, Infinity], 'and comes'); put('light.loft', 'on', 0); eq(tell(['lamp'], m1).told.length, 0, 'gone when solved'); eq(m1.first.size, 0, 'and nothing is remembered');
    const m2 = mem(); put('cover.port', 'open', 20); r = tell(['garage'], m2); m2.on.set(0, new Set(r.told[0].ids)); put('cover.port', 'closing', 0); put('cover.port', 'open', 0); eq(tell(['garage'], m2).told.length, 1, 'what is on the card stays when the gate came back up'); eq(tell(['garage']).told.length, 0, 'elsewhere it gets its ten minutes');

    // words when it is solved
    const one = (l: (Message | string)[]) => { const x = tell(l).told[0]; if (!x) throw new Error('nothing told: ' + JSON.stringify(l)); return x; }; put('cover.port', 'open', 20); const g = one(['garage']); eq(g.btns.length, 1, 'a gate can be closed'); put('cover.port', 'closing', 0); eq(movingOf(hass(), g, t), 'Garagen lukker', 'on its way'); put('cover.port', 'closed', 0); eq([movingOf(hass(), g, t), solvedOf(hass(), g, t)], [undefined, 'Garagen er lukket'], 'closed');
    const v = one(['open']); eq(solvedOf(hass(), v, t).includes('{'), false, 'several solved at once'); eq(solvedOf(hass(), one([{ kind: 'lock', solved: '{name}: tak' }]), t), 'Hoveddøren: tak', 'own words');
    for (const tt of [t, en]) for (const k of MSG_KINDS) { const s = sampleOf(hass(), k === 'machine' ? { kind: k, machine: 'sensor.vask' } : { kind: k }, 0, me, tt); eq([!!s.title, !!s.icon, /\{|undefined|ms_/.test(line(s) + solvedOf(hass(), s, tt) + solvedOf(hass(), s, tt, true) + s.done + s.btns.map((b) => b.name).join())], [true, true, false], `the example of ${k}: ${line(s)}`); }
    const bare = { ...hass(), states: {}, entities: {} }; for (const k of MSG_KINDS) eq(!!sampleOf(bare, { kind: k }, 0, me, t).title, true, `${k} in an empty home`);

    // machines
    eq([canEnd(S['sensor.vask']), canEnd(S['sensor.bat']), canEnd(undefined)], [true, false, false], 'which can tell they are done'); eq(say([{ kind: 'machine' }]), [], 'no machine chosen yet'); put('sensor.vask', 'done', 13 * 60); eq(say([all[6]]), [], 'after half a day nobody waits for it');
    put('sensor.vask', 'done', 25); const vm = one([all[6]]); eq([doneOf(vm.m, t), doneOf({ kind: 'machine', done_button: false }, t), doneOf({ done_button: 'Klaret' }, t)], ['Tømt', '', 'Klaret'], 'the button that says so'); hush(vm.key); eq(isPut(one([all[6]])), true, 'emptied'); now += 6e5; put('sensor.vask', 'wash', 0); now += 6e5; put('sensor.vask', 'done', 0); now += 6e4; eq(isPut(one([all[6]])), false, 'until it has run again');
    put('lock.dor', 'unlocked', 11); const l1 = one(['lock']); hush(l1.key); eq(isPut(one(['lock'])), true, 'put aside'); unhush(l1.key); eq(isPut(one(['lock'])), false, 'undone'); hush(l1.key); put('lock.dor', 'locked', 5); put('lock.dor', 'unlocked', 2); eq(isPut(one(['lock'])), false, 'and back when it happens again');

    // a device that is gone is told once, and only when nothing on it answers
    entities = { 'sensor.a1': { entity_id: 'sensor.a1', device_id: 'd1' }, 'sensor.a2': { entity_id: 'sensor.a2', device_id: 'd1' }, 'light.loft': { entity_id: 'light.loft', device_id: 'd2' } }; devices = { d1: { id: 'd1', name: 'Vejrstationen' }, d2: { id: 'd2', name: 'Loftslampen' } };
    put('sensor.a1', 'unavailable', 30, { friendly_name: 'Vejrstationen temperatur' }); put('sensor.a2', '5', 30, { friendly_name: 'Vejrstationen fugt' }); eq(say(['gone']), [], 'one of its sensors is not the device'); put('sensor.a2', 'unavailable', 30); eq(say(['gone']).length, 1, 'both are'); eq(say(['gone'])[0].startsWith('Vejrstationen'), true, 'by the device\'s name');
    put('light.loft', 'unavailable', 30); eq(say(['lamp', 'gone']).filter((x) => x.includes('Loftslampen')).length, 1, 'a lamp already told of is not told twice');

    // what didn't answer must have answered for a while before it is solved
    const look = (l: Message[], m: Memory) => { const x = tell(l, m); m.on = new Map(); for (const n of x.told) m.on.set(n.at, new Set([...(m.on.get(n.at) ?? []), ...n.ids])); return x; }; const sec = (s: number) => { now += s * 1e3; };
    const settle = (what: string, l: Message[], id: string, back: string) => {
      const m = mem(); put(id, 'unavailable', 30); const was = look(l, m); const n = was.told[0]; eq(was.told.length, 1, `${what}: told`); const same = (s: string) => { const x = look(l, m).told; eq([x.length, x[0]?.title, x[0]?.key.split('|')[0], x[0]?.since], [1, n.title, n.key.split('|')[0], n.since], `${what}: ${s}`); };
      sec(1); put(id, back, 0); same('back for a moment'); eq(look(l, m).due - now, 2e4, `${what}: knows when to look again`); sec(15); same('still settling'); put(id, 'unavailable', 0); same('gone again'); sec(300); same('and it stays');
      put(id, 'unknown', 0); same('unknown'); sec(15); put(id, back, 0); sec(15); same('unknown does not count as time it answered'); sec(6); eq(look(l, m).told.length, 0, `${what}: settled`); eq(unsure(hass(), n), false, `${what}: solved`); eq(m.silent.size, 0, `${what}: nothing is remembered`);
      put(id, 'unavailable', 30); look(l, m); put(id, 'unknown', 0); sec(1); look(l, m); sec(21); eq([look(l, m).told.length, unsure(hass(), n)], [0, true], `${what}: only unknown is never solved`);
      put(id, 'unavailable', 30); look(l, m); put(id, back, 5); eq(look(l, m).told.length, 0, `${what}: back while nobody looked is solved at once`);
    };
    entities = {}; put('light.gang', 'on', 60); settle('a lamp', [{ kind: 'lamp' }], 'light.loft', 'on');
    settle('an own rule', [{ kind: 'own', rules: [{ conditions: [{ field: 'entity_id', operator: 'is', value: 'sensor.a2' }, { field: 'state', operator: 'is', value: 'unavailable' }] }] }], 'sensor.a2', '5');
    // the device has a button, which is unknown also when all is well, and is the first of its entities
    put('button.a0', 'unknown', 600, { friendly_name: 'Vejrstationen find' }); entities = { 'button.a0': { entity_id: 'button.a0', device_id: 'd1' }, 'sensor.a2': { entity_id: 'sensor.a2', device_id: 'd1' } }; settle('a device', [{ kind: 'gone' }], 'sensor.a2', '5'); entities = {};
    const two = mem(); put('light.gang', 'unavailable', 5); put('light.loft', 'unavailable', 12); const both = line(look([{ kind: 'lamp' }], two).told[0]); put('light.loft', 'on', 0); eq(line(look([{ kind: 'lamp' }], two).told[0]), both, 'one of two lamps back for a moment'); sec(21); eq(look([{ kind: 'lamp' }], two).told[0].sub.startsWith('Gangen'), true, 'and then back for good');
    // put aside: a jump is the same silence, and only when it has really been back does it come again
    entities = { 'sensor.a2': { entity_id: 'sensor.a2', device_id: 'd1' } }; put('sensor.a1', '5', 60);
    for (const [what, l, id, on] of [['a lamp', [{ kind: 'lamp' }], 'light.loft', 'on'], ['a device', [{ kind: 'gone' }], 'sensor.a2', '5']] as [string, Message[], string, string][]) {
      put('light.loft', 'on', 60); put('light.gang', 'on', 60); put('sensor.a2', '5', 60); const m = mem(); put(id, 'unavailable', 30); hush(look(l, m).told[0].key); m.on = new Map();
      const see = (x = m) => { const n = tell(l, x).told; return n.length ? (isPut(n[0]) ? 'aside' : 'shown') : 'gone'; }; eq(see(), 'aside', `${what}: put aside`);
      sec(60); put(id, on, 0); eq(see(), 'aside', `${what}: back for a moment`); sec(5); put(id, 'unavailable', 0); eq(see(), 'aside', `${what}: and gone again`); eq(see(mem()), 'gone', `${what}: a page opened now waits first`); sec(700); eq([see(), see(mem())], ['aside', 'aside'], `${what}: it stays aside, also on a page opened now`);
      put(id, 'unknown', 0); see(); sec(40); eq(see(), 'aside', `${what}: unknown is not back`); put(id, 'unavailable', 0); sec(700); eq(see(), 'aside', `${what}: still the same`);
      put(id, on, 0); see(); sec(21); eq(see(), 'gone', `${what}: really back`); eq(m.silent.size, 0, `${what}: forgotten`); sec(60); put(id, 'unavailable', 0); see(); sec(700); eq(see(), 'shown', `${what}: and told when it happens again`);
      // nobody looked while it was back, but its own times tell
      hush(tell(l, m).told[0].key); put(id, on, 0); see(); sec(300); put(id, 'unavailable', 0); see(); sec(700); eq(see(), 'shown', `${what}: back for five minutes that nobody saw end`);
    }
    entities = {};
    // two gathered, one of them jumps: the one that is new still brings the message
    { put('light.loft', 'unavailable', 30); put('light.gang', 'on', 60); const m = mem(); const l: Message[] = [{ kind: 'lamp' }]; hush(tell(l, m).told[0].key); put('light.loft', 'on', 0); tell(l, m); sec(3); put('light.loft', 'unavailable', 0); put('light.gang', 'unavailable', 5); const n = tell(l, m).told[0]; eq([n.ids.length, isPut(n)], [2, false], 'a new one brings it back'); }
    // a rule about something else than the silence, and what never was silent, is solved as soon as it is
    const other = [{ kind: 'own', rules: [{ conditions: [{ field: 'state', operator: 'is_not', value: '5', entity: 'button.a0' }, { field: 'state', operator: 'is', value: 'on', entity: 'light.gang' }] }] }] as Message[]; const mo = mem(); put('light.gang', 'on', 5); const no = look(other, mo).told[0]; put('light.gang', 'off', 0); eq([look(other, mo).told.length, unsure(hass(), no)], [0, false], 'a rule about something else');
    const ml = mem(); put('lock.dor', 'unlocked', 11); const lo = look([{ kind: 'lock' }], ml).told[0]; put('lock.dor', 'locked', 0); eq([look([{ kind: 'lock' }], ml).told.length, unsure(hass(), lo)], [0, false], 'a door that is locked'); put('lock.dor', 'unavailable', 0); eq(unsure(hass(), lo), true, 'a door that stopped answering');
    put('light.gang', 'on', 60); put('light.loft', 'unavailable', 30);

    // who sees it, and nonsense in the settings
    eq([say([{ kind: 'lamp', for: ['u2'] }]).length, say([{ kind: 'lamp', not_for: ['u1'] }]).length, say([{ kind: 'lamp', for: ['u1'] }]).length], [0, 0, 1], 'who sees it');
    eq([messagesOf({}), messagesOf({ messages: 'x' }), messagesOf({ messages: [null, 5, 'lamp'] })], [[], [], [{ kind: 'lamp' }]], 'nonsense counts as nothing'); eq([kindOf({ kind: 'x' as any }), toneOf({ kind: 'x' as any }), toneOf({ kind: 'lamp', tone: 'x' as any })], ['own', 'warn', 'warn'], 'an unknown kind or tone'); say([{ rules: [null, {}] as any }, { kind: 'own', rules: [] }]);
    eq(buttonsOf({ kind: 'garage', buttons: [] }, t), [], 'its button can be taken away');

    // the settings
    const cfg = { type: 'custom:curio-card', mode: 'messages', theme: 'pulse', look: 'small', messages: ['lamp', { kind: 'own', rules: [{ conditions: [{ field: 'state', operator: 'is', value: 'on' }] }], text: 'X' }], reveal: { name: 'A' }, for: ['u1'], grid_options: { columns: 6 } } as any;
    eq(audit(cfg).changes, [], 'nothing to clean'); eq(audit(cfg).next, cfg, 'left alone'); eq(audit({ ...cfg, layout: 'list' }).changes.length, 1, 'a setting it does not read'); eq(Object.keys(cfg).filter((k) => !MSG_KEYS.has(k)), [], 'all are known');
    const card = { type: 'custom:curio-card', title: 'Lys', theme: 'pulse', entities: ['light.a'], reveal: { name: 'A' }, for: ['u1'], grid_options: { columns: 6 } }; const sort = (o: object) => Object.fromEntries(Object.entries(o).sort());
    const there = switchKind(card, {}, 'messages'); eq([(there.next as any).mode, (there.next as any).theme, (there.next as any).entities, (there.next as any).reveal, (there.next as any).for], ['messages', 'pulse', undefined, card.reveal, card.for], 'a card becomes messages'); const back = switchKind({ ...there.next, messages: ['lamp'] }, there.stash, 'card'); eq(sort(back.next), sort(card), 'and back, as it was'); eq((switchKind(back.next, back.stash, 'messages').next as any).messages, ['lamp'], 'and the messages are still there');
  } finally { clock.now = was; restore(); }
  return { passed, failed, messages };
}
