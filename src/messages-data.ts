/* mode: messages. What a message is, the ready-made ones, and which of them have something to say right now.
   What is true is found by the engine behind Velkomst's "what needs you" (alertHits), and this file gives it its words, tone and button.
   Nothing here draws anything: messages.ts does, and it knows how a message comes, is solved and leaves. */
import type { Condition, HassEntity, HomeAssistant, Rule, ThemeId } from './types';
import type { Reveal } from './reveal';
import type { Translator } from './i18n';
import { btnsOf, type Btn } from './buttons';
import { sees, type Viewer, type Who } from './viewer';
import { clock, createFilterEngine, parseFor, resolveTarget, splitList } from './engine/filter';
import { deviceName, stateText } from './engine/model';
import { DONE, power, rule } from './stories';
import { ranOf } from './runs';
import { ALERT_PRESETS, ALSO, alertHits, bits, factsOf, hushAlso, hushedAt, isHushed, joinNames, lasted, OPENS, type Alert, type OwnLook } from './welcome-data';

export type Tone = 'info' | 'good' | 'warn' | 'urgent';
export const TONES: Tone[] = ['info', 'good', 'warn', 'urgent'];
/** the most important stands on top */
const RANK: Record<Tone, number> = { urgent: 0, warn: 1, info: 2, good: 3 };
export type MsgKind = 'lamp' | 'open' | 'garage' | 'lock' | 'battery' | 'danger' | 'machine' | 'gone' | 'own';

export interface Message extends Pick<Alert, 'rules' | 'text' | 'sub' | 'icon' | 'tap_action' | 'buttons' | 'join' | 'for' | 'not_for'> {
  /** a ready-made one: its rules, words, icon, tone and button are used where the message has none of its own */
  kind?: MsgKind;
  tone?: Tone;
  /** machine: what tells that it is done, a plug that measures watts or the machine's own status */
  machine?: string;
  /** how long it must have been so before it is said, as in a rule, or 0 for at once. Without it half a minute, and at once when urgent */
  wait?: string | number;
  /** what is said when it is solved, with {name} and {state}, or false to leave without a word */
  solved?: string | false;
  /** the words on a button that says you have taken care of it. It takes the place of the cross */
  done_button?: string | false;
  /** false: no cross to put it aside with */
  dismiss?: boolean;
}
export type MsgLook = 'card' | 'bare' | 'small';
export const MSG_LOOKS: MsgLook[] = ['card', 'bare', 'small'];
export interface MessagesConfig extends Who {
  type: string; mode: 'messages';
  reveal?: Reveal; visibility?: unknown;
  theme?: ThemeId; scheme?: 'auto' | 'dark' | 'light'; color?: string; looks?: Record<string, OwnLook>;
  look?: MsgLook;
  /** say: a quiet line when all is well. Without it the card takes no room then */
  when_ok?: 'say'; ok_text?: string;
  card_opacity?: number; card_radius?: number; hide_border?: boolean; hide_shadow?: boolean;
  messages?: (Message | MsgKind)[];
}
export const MSG_KEYS = new Set(['reveal', 'type', 'mode', 'theme', 'scheme', 'color', 'looks', 'look', 'when_ok', 'ok_text', 'card_opacity', 'card_radius', 'hide_border', 'hide_shadow', 'messages', 'for', 'not_for', 'view_layout', 'grid_options', 'layout_options', 'visibility', 'card_mod']);
export const isMessages = (c: unknown): c is MessagesConfig => (c as { mode?: string } | undefined)?.mode === 'messages';

/* ---------------- the ready-made ones ---------------- */
const c = (field: string, operator: string, value: string, more: Partial<Condition> = {}): Condition => ({ field, operator, value, ...more });
interface Ready { tone: Tone; icon: string; rules?: Rule[]; join?: boolean; wait?: string; button?: { name: string; icon: string; service: string; confirm?: boolean }; done?: string; /** the state an example of it has in the editor, and the kind of entity */ like: [string, string, Record<string, unknown>?] }
export const READY: Record<MsgKind, Ready> = {
  // a lamp is often gone for a moment, so it gets a little longer than the others
  lamp: { tone: 'warn', icon: 'mdi:light-switch-off', join: true, wait: '00:01:00', like: ['light.x', 'unavailable'], rules: [{ conditions: [c('domain', 'is', 'light'), c('state', 'is', 'unavailable')] }] },
  open: { tone: 'info', icon: 'mdi:window-open-variant', join: true, like: ['binary_sensor.x', 'on', { device_class: 'window' }], rules: ALERT_PRESETS.open.rules },
  garage: { tone: 'warn', icon: 'mdi:garage-open', like: ['cover.x', 'open', { device_class: 'garage' }], button: { name: 'ms_do_close', icon: 'mdi:garage', service: 'cover.close_cover', confirm: true }, rules: [{ conditions: [c('domain', 'is', 'cover'), c('device_class', 'in', 'garage, gate'), c('state', 'is', 'open', { for: '00:10:00' })] }] },
  lock: { tone: 'warn', icon: 'mdi:lock-open-variant-outline', like: ['lock.x', 'unlocked'], button: { name: 'ms_do_lock', icon: 'mdi:lock-outline', service: 'lock.lock' }, rules: ALERT_PRESETS.lock.rules },
  battery: { tone: 'info', icon: 'mdi:battery-10', join: true, like: ['sensor.x', '8', { device_class: 'battery', unit_of_measurement: '%' }], rules: [...ALERT_PRESETS.battery.rules!, { conditions: [c('domain', 'is', 'binary_sensor'), c('device_class', 'is', 'battery'), c('state', 'is', 'on')] }] },
  danger: { tone: 'urgent', icon: 'mdi:alert-outline', like: ['binary_sensor.x', 'on', { device_class: 'moisture' }], rules: ALERT_PRESETS.danger.rules },
  machine: { tone: 'good', icon: 'mdi:washing-machine', done: 'ms_do_empty', like: ['sensor.x', 'done'] },
  gone: { tone: 'info', icon: 'mdi:lan-disconnect', join: true, like: ['sensor.x', 'unavailable'], rules: [{ conditions: [c('state', 'is', 'unavailable', { for: '00:10:00' })] }] },
  own: { tone: 'warn', icon: '', like: ['sensor.x', ''], rules: ALERT_PRESETS.own.rules },
};
export const MSG_KINDS = Object.keys(READY) as MsgKind[];
const DANGER: Record<string, [icon: string, word: string]> = { moisture: ['mdi:water-alert', 'water'], smoke: ['mdi:smoke-detector-variant-alert', 'smoke'], gas: ['mdi:gas-cylinder', 'gas'], carbon_monoxide: ['mdi:molecule-co', 'co'] };
const TONE_ICON: Record<Tone, string> = { info: 'mdi:information-outline', good: 'mdi:check-circle-outline', warn: 'mdi:alert-outline', urgent: 'mdi:alert-octagon-outline' };
const OPEN_ICON: Record<string, string> = { door: 'mdi:door-open', garage_door: 'mdi:garage-open', gate: 'mdi:gate-open' };

const said = new WeakMap<object, Message[]>();
/** the messages in the settings. One written with only its name is the ready-made one as it is */
export function messagesOf(cfg: { messages?: unknown }): Message[] {
  const l = cfg.messages; if (!Array.isArray(l)) return [];
  let r = said.get(l); if (!r) said.set(l, r = l.map((x) => (typeof x === 'string' ? { kind: x as MsgKind } : x)).filter((x): x is Message => !!x && typeof x === 'object'));
  return r;
}
export const kindOf = (m: Message): MsgKind => (m.kind && m.kind in READY ? m.kind : 'own');
export const toneOf = (m: Message): Tone => (TONES.includes(m.tone!) ? m.tone! : READY[kindOf(m)].tone);
export const rulesOf = (m: Message): Rule[] => m.rules ?? READY[kindOf(m)].rules ?? [];
export const joins = (m: Message): boolean => m.join ?? !!READY[kindOf(m)].join;
export const iconOf = (m: Message): string => m.icon || READY[kindOf(m)].icon || TONE_ICON[toneOf(m)];
export const doneOf = (m: Message, t: Translator): string => { const d = READY[kindOf(m)].done; return m.done_button === false ? '' : m.done_button || (d ? t(d) : ''); };
/** its buttons: its own, or the one the ready-made message comes with */
export function buttonsOf(m: Message, t: Translator): NonNullable<Message['buttons']> {
  if (Array.isArray(m.buttons)) return m.buttons;
  const b = READY[kindOf(m)].button;
  return b ? [{ name: t(b.name), icon: b.icon, ...(b.confirm ? { confirm: true } : {}), tap_action: { action: 'perform-action', perform_action: b.service } as any }] : [];
}
/** in ms. The house is allowed a moment: a restart, or a lamp that is gone for a second, is nothing to be told about */
export function waitOf(m: Message): number {
  if (m.wait !== undefined && m.wait !== null && m.wait !== '') return parseFor(m.wait) ?? 0;
  return toneOf(m) === 'urgent' ? 0 : parseFor(READY[kindOf(m)].wait) ?? 3e4;
}

/* ---------------- what is true ---------------- */
const seek = new WeakMap<Message, { all: Alert; loose?: Alert }>();
/** all: the rules as they are. loose: the same without their waits, or nothing when they have none */
function asks(m: Message) {
  let s = seek.get(m); if (s) return s;
  const r = rulesOf(m); const waits = r.some((x) => x?.conditions?.some((y) => y?.for));
  s = { all: { rules: r }, ...(waits ? { loose: { rules: r.map((x) => ({ ...x, conditions: (x.conditions ?? []).map(({ for: _f, ...y }) => y as Condition) })) } } : {}) };
  seek.set(m, s); return s;
}
/** a break shorter than this belongs to the program, and after half a day nobody waits to hear it */
const BREAK = 18e4; const STALE = 432e5;
/** what didn't answer often comes back for a moment and is gone again, so it must have answered this long before it is called solved */
const SETTLE = 2e4;
const DONES = DONE.split(', ');
/** can this one tell when it is done? */
export const canEnd = (so?: HassEntity): boolean => !!so && (!!power(so) || DONES.includes(so.state.toLowerCase()) || (Array.isArray(so.attributes.options) && so.attributes.options.some((x: unknown) => DONES.includes(String(x).toLowerCase()))));
const runs = new Map<number, Rule[]>();
const running = (w: number): Rule[] => { let r = runs.get(w); if (!r) runs.set(w, r = rule('gt', 5 * w)); return r; };
/** when the machine was done, as long as it still is */
function endOf(hass: HomeAssistant, id: string): number | undefined {
  const so = hass.states[id]; const w = power(so);
  if (!w) return so && DONES.includes(so.state.toLowerCase()) ? Date.parse(so.last_changed ?? '') || undefined : undefined;
  if (Number(so.state) > 5 * w || !Number.isFinite(Number(so.state))) return undefined;
  return ranOf(hass, id, running(w), STALE).end ?? undefined;
}
/** a device is gone when nothing on it answers. One entity for each is enough */
function devicesIn(hass: HomeAssistant, ids: string[], told: Set<string>): string[] {
  const ents = hass.entities ?? {}; const by = new Map<string, string[]>(); const out = new Map<string, string>();
  for (const id of ids) { const d = ents[id]?.device_id; if (d && !told.has(d) && !by.has(d)) by.set(d, []); }
  if (by.size) for (const [id, e] of Object.entries(ents)) { const l = e.device_id ? by.get(e.device_id) : undefined; if (l && hass.states[id]) l.push(id); }
  for (const [d, l] of by) if (l.every((id) => dead(hass.states[id]))) out.set(d, l.sort()[0]);
  return [...out.values()];
}
export const dead = (so?: HassEntity) => !so || so.state === 'unavailable' || so.state === 'unknown';

/** something the card has to say */
export interface Told {
  /** the same from one time to the next */
  k: string;
  m: Message; at: number; kind: MsgKind; tone: Tone;
  ids: string[]; title: string; sub: string; icon: string;
  /** names, when several are gathered */
  many?: { id: string; name: string }[];
  since: number;
  /** what it is put aside by */
  key: string;
  btns: Btn[]; done: string;
  /** it is about something that doesn't answer: the state each had then */
  silent?: (string | undefined)[];
  /** only shown in the editor */
  sample?: boolean;
}
const words = (tpl: string, v: Record<string, string>) => bits(tpl, v).map((b) => b.v).join('');
const generic = (tpl: string) => !/\{(name|state|time)\}/.test(tpl);
/** a device calls its sensors "Bryggers batteri" and "Vaskemaskine effekt": only the first part is the name here */
const TAILS: Partial<Record<MsgKind, RegExp>> = { battery: /[\s:,-]+(batteri|battery)([\s-]?(niveau|level|state|status))?$/i, machine: /[\s:,-]+(effekt|power|strøm|forbrug|energi|energy|status|state|operation state|driftstilstand)$/i };
const nameFor = (hass: HomeAssistant, kind: MsgKind, id: string, n: string) => (kind === 'gone' ? deviceName(hass, id) ?? n : TAILS[kind] ? n.replace(TAILS[kind]!, '') || n : n);
const small = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** the words of a message about these entities, as they are now */
function say(hass: HomeAssistant, m: Message, kind: MsgKind, ids: string[], since: number, t: Translator): Pick<Told, 'title' | 'sub' | 'icon' | 'many'> {
  const f = factsOf(hass, ids[0], t); const n = nameFor(hass, kind, ids[0], f.n); const dcs = [...new Set(ids.map((id) => String(hass.states[id]?.attributes.device_class ?? '')))]; const dc = dcs[0];
  const age = clock.now() - since; const time = f.num && kind !== 'machine' ? '' : lasted(age, t);
  const last = !time ? '' : age < 6e4 ? time : t(kind === 'machine' ? 'ms_ago' : 'wc_a_for').replace('{time}', time);
  const icon = m.icon || (kind === 'danger' ? DANGER[dc]?.[0] : kind === 'open' && dcs.length === 1 ? OPEN_ICON[dc] : undefined) || iconOf(m);
  if (ids.length > 1) {
    const many = ids.map((id) => ({ id, name: nameFor(hass, kind, id, factsOf(hass, id, t).n) })).filter((x) => x.name); const names = joinNames(many.map((x) => x.name), t('wc_and')); const v = { names, count: String(ids.length) };
    const title = m.text && generic(m.text) ? words(m.text, v)
      : kind === 'lamp' ? t('ms_lamp') : kind === 'danger' ? t(dcs.length === 1 && DANGER[dc] ? `ms_${DANGER[dc][1]}` : 'ms_danger_x')
      : t(kind === 'open' ? `wc_j_${dcs.every((x) => x === 'window') ? 'w' : dcs.every((x) => x === 'door') ? 'd' : 'o'}` : ['garage', 'lock', 'battery', 'gone'].includes(kind) ? `ms_${kind}_n` : 'wc_j_x').replace('{n}', String(ids.length));
    return { title, icon, many, sub: m.sub === false || m.text?.includes('{names}') ? '' : m.sub && generic(m.sub) ? words(m.sub, v) : names };
  }
  const v = { name: n, state: f.st, time, names: n, count: '1' };
  // the message says what is wrong, and the small line where, when the title has no name in it
  let named = true; let title: string;
  if (m.text) { title = words(m.text, v); named = title.includes(n); }
  else if (kind === 'lamp') { title = t('ms_lamp'); named = false; }
  else if (kind === 'danger' && DANGER[dc]) { title = t(`ms_${DANGER[dc][1]}`); named = false; }
  else if (kind === 'open') title = OPENS.has(dc) ? t(dc === 'window' ? 'wc_a_open_w' : 'wc_a_open').replace('{name}', n) : `${n}: ${f.st}`;
  else if (kind === 'lock') title = t(f.so?.state === 'jammed' ? 'ms_jammed' : 'ms_lock').replace('{name}', n);
  else if (kind === 'garage' || kind === 'battery' || kind === 'machine' || kind === 'gone' || (kind === 'own' && f.so?.state === 'unavailable')) title = t(`ms_${kind === 'own' ? 'gone' : kind}`).replace('{name}', n);
  else title = f.so ? `${n}: ${f.st}` : t('ms_x_own');
  const auto = kind === 'battery' && f.num ? t('ms_left').replace('{state}', f.st) : m.text?.includes('{time}') ? '' : last;
  return { title, icon, sub: m.sub === false ? '' : m.sub ? words(m.sub, v) : [named ? '' : n, named || !n ? auto : small(auto)].filter(Boolean).join(' · ') };
}
/** the words when it is solved. The house is as it is now, so {state} is the new one */
export function solvedOf(hass: HomeAssistant, n: Told, t: Translator, pressed = false): string {
  const { m, kind } = n; const one = n.ids.length === 1; const id = n.ids[0]; const so = hass.states[id]; const name = nameFor(hass, kind, id, factsOf(hass, id, t).n);
  if (m.solved) return words(m.solved, { name, state: so ? stateText(hass, so) : '', names: joinNames(n.many?.map((x) => x.name) ?? [name], t('wc_and')), count: String(n.ids.length) }).trim();
  const dc = String(so?.attributes.device_class ?? '');
  if (kind === 'own' && pressed) return t('ms_ok_done');
  if (kind === 'danger') return t(one && DANGER[dc] ? `ms_ok_${DANGER[dc][1]}` : 'ms_ok_own');
  if (kind === 'lamp' || kind === 'machine' || kind === 'own' || !name && one) return t(`ms_ok_${kind === 'lamp' || kind === 'machine' ? kind : 'own'}`);
  const k = kind === 'garage' ? 'open' : kind;
  return t(`ms_ok_${k}${one ? '' : '_n'}`).replace('{name}', name);
}
/** on its way: a gate that closes is no longer open, and not closed yet */
const MOVES = new Set(['closing', 'opening', 'locking', 'unlocking']);
export const movingOf = (hass: HomeAssistant, n: Told, t: Translator): string | undefined => {
  const so = n.ids.length === 1 ? hass.states[n.ids[0]] : undefined;
  return so && MOVES.has(so.state) ? t(`ms_${so.state}`).replace('{name}', factsOf(hass, n.ids[0], t).n) : undefined;
};
export const isPut = (n: Told): boolean => (n.kind === 'machine' ? hushedAt(n.key) >= n.since : isHushed(n.key));

/** since when it has answered again, or undefined. A device answers when anything on it does */
function answered(hass: HomeAssistant, kind: MsgKind, id: string): number | undefined {
  const d = kind === 'gone' ? hass.entities?.[id]?.device_id : undefined; const ids = d ? Object.keys(hass.entities!).filter((x) => hass.entities![x].device_id === d) : [id];
  const l = ids.map((x) => hass.states[x]).filter((so) => !dead(so)); if (!l.length) return undefined;
  return Math.min(clock.now(), ...l.map((so) => Date.parse(so.last_changed ?? '') || Infinity));
}
/** own rules can also be about something else than the silence. When the state is the same, that is what changed */
const elsewhere = (hass: HomeAssistant, kind: MsgKind, id: string, was?: string) => kind === 'own' && hass.states[id]?.state === was;
/** a message is no longer true, but nobody knows if it is solved: it only stopped answering, or went from one silence to another */
export const unsure = (hass: HomeAssistant, n: Told): boolean => (n.silent
  ? n.ids.some((id, i) => !elsewhere(hass, n.kind, id, n.silent![i]) && answered(hass, n.kind, id) === undefined)
  : n.ids.every((id) => dead(hass.states[id])));

/** something told of that doesn't answer. so: how it was then. key: what it is put aside by. from: since when it has been otherwise, and whether it answers now */
interface Silence { so: HassEntity; key: string; from?: number; answers?: boolean }
/** what the card remembers between two looks at the house */
export interface Memory { /** when each became true */ first: Map<string, number>; /** what is on the card now, by message */ on: Map<number, Set<string>>; silent: Map<string, Silence> }
/** a silent thing that was put aside went away again. It is the same silence, unless it has really been back in between */
function sameSilence(s: Silence, so: HassEntity): boolean {
  return s.from !== undefined && !(s.answers && (Date.parse(so.last_changed ?? '') || clock.now()) - s.from >= SETTLE);
}
/** until when a message about something silent stays, though it is no longer true */
function settles(hass: HomeAssistant, kind: MsgKind, id: string, s?: Silence): number {
  if (!s || elsewhere(hass, kind, id, s.so.state)) return 0;
  const at = answered(hass, kind, id); const answers = at !== undefined;
  if (s.from === undefined || s.answers !== answers) Object.assign(s, { from: at ?? clock.now(), answers });
  return s.from! + SETTLE;
}
/** everything that is true right now for this person, the most important first, and when something that waits is due */
export function toldNow(hass: HomeAssistant, list: Message[], u: Viewer, t: Translator, mem: Memory): { told: Told[]; due: number } {
  const now = clock.now(); const told: Told[] = []; let due = Infinity; const keep = new Set<string>(); const devices = new Set<string>();
  list.forEach((m, at) => {
    if (!sees(m, u)) return;
    const kind = kindOf(m); const wait = waitOf(m); const since = new Map<string, number>(); let h = hass;
    if (kind === 'machine') {
      const end = m.machine ? endOf(hass, m.machine) : undefined; if (end === undefined || now - end > STALE) return;
      const from = end + (power(hass.states[m.machine!]) ? BREAK : 0); if (now < from) { due = Math.min(due, from); return; }
      since.set(m.machine!, end);
    } else {
      const s = asks(m); let ids = alertHits(hass, s.all);
      // what was put aside is followed like what is on the card, so it stays aside until it has really been back
      const aside = new Set([...mem.silent].filter(([k, x]) => k.startsWith(`${at}|`) && isHushed(x.key)).map(([k]) => k.slice(`${at}|`.length))); const on = new Set([...(mem.on.get(at) ?? []), ...aside]);
      // what is on the card stays there until it is solved, also when it moved and has to be true for ten minutes once more
      if (s.loose && on.size) { const of = (id: string) => (kind === 'gone' && hass.entities?.[id]?.device_id) || id; const there = new Set([...on].map(of)); ids = [...new Set([...ids, ...alertHits(hass, s.loose).filter((id) => there.has(of(id)))])]; }
      if (kind === 'gone') ids = devicesIn(hass, ids, devices);
      for (const id of ids) { const so = hass.states[id]; const k = `${at}|${id}`; if (!so || !dead(so)) { mem.silent.delete(k); continue; }
        const was = mem.silent.get(k); const key = keyOf(hass, m, id, t); if (was && was.key !== key && sameSilence(was, so)) hushAlso(key, was.key);
        mem.silent.set(k, { so, key }); }
      // what is settling stands as it was, words and all
      const held = [...on].filter((id) => { if (ids.includes(id)) return false; const x = mem.silent.get(`${at}|${id}`); let till = settles(hass, kind, id, x); if (till && aside.has(id) && !x!.answers) till = Infinity; if (till <= now) return false; due = Math.min(due, till); return true; });
      if (held.length) { h = { ...hass, states: { ...hass.states, ...Object.fromEntries(held.map((id) => [id, mem.silent.get(`${at}|${id}`)!.so])) } }; ids = [...on].filter((id) => ids.includes(id) || held.includes(id)).concat(ids.filter((id) => !on.has(id))); }
      for (const id of ids) {
        const k = `${at}|${id}`; const own = Date.parse(h.states[id]?.last_changed ?? '') || now; const first = Math.min(mem.first.get(k) ?? Infinity, own); keep.add(k); mem.first.set(k, first);
        if (now - first < wait && !on.has(id)) { due = Math.min(due, first + wait); continue; }
        since.set(id, first); const d = kind === 'lamp' && hass.entities?.[id]?.device_id; if (d) devices.add(d);
      }
    }
    const all = [...since.keys()]; if (!all.length) return;
    for (const ids of joins(m) ? [all] : all.map((id) => [id])) told.push(make(h, m, at, ids, Math.min(...ids.map((id) => since.get(id)!)), u, t, joins(m)));
  });
  for (const l of [mem.first, mem.silent]) for (const k of l.keys()) if (!keep.has(k)) l.delete(k);
  return { told: inOrder(told), due };
}
export const inOrder = (l: Told[]) => l.map((n, i) => [n, i] as const).sort((a, b) => RANK[a[0].tone] - RANK[b[0].tone] || a[1] - b[1]).map(([n]) => n);
const keyOf = (hass: HomeAssistant, m: Message, id: string, t: Translator): string => { const kind = kindOf(m); return kind === 'machine' ? `${id}|done` : `${id}|${m.text ?? kind}|${factsOf(hass, id, t).num ? 'n' : hass.states[id]?.last_changed ?? ''}`; };
function make(hass: HomeAssistant, m: Message, at: number, ids: string[], since: number, u: Viewer, t: Translator, joined: boolean): Told {
  const kind = kindOf(m);
  return { k: joined ? String(at) : `${at}|${ids[0]}`, m, at, kind, tone: toneOf(m), ids, ...say(hass, m, kind, ids, since, t), since, key: ids.map((id) => keyOf(hass, m, id, t)).join(ALSO), btns: btnsOf(hass, buttonsOf(m, t), u, `m${at}-${ids[0]}`), done: doneOf(m, t), silent: ids.every((id) => dead(hass.states[id])) ? ids.map((id) => hass.states[id]?.state) : undefined };
}

/* ---------------- in the editor ---------------- */
/** the message that is open in the editor is shown in the preview, also when nothing is wrong. The preview is another element, made by
    Home Assistant, so they share this. play: counts up when it is to be seen solved */
export const SHOW: { at?: number; play: number; on: Set<() => void>; set(at?: number, play?: boolean): void } = { play: 0, on: new Set(), set(at, play) { if (at === SHOW.at && !play) return; SHOW.at = at; if (play) SHOW.play++; SHOW.on.forEach((f) => f()); } };
const STATEFUL = new Set(['state', 'attribute', 'last_changed', 'last_updated']);
/** an entity the message could be about */
function likely(hass: HomeAssistant, m: Message): string | undefined {
  if (m.machine) return hass.states[m.machine] ? m.machine : undefined;
  for (const r of rulesOf(m)) {
    const l = (r?.conditions ?? []).filter(Boolean);
    const named = l.flatMap((x) => (x.entity ? splitList(String(x.entity)).flatMap((y) => resolveTarget(y, hass)) : [])).find((id) => hass.states[id]); if (named) return named;
    const about = l.filter((x) => !STATEFUL.has(x.field)); const e = about.length ? createFilterEngine({ include: [{ conditions: about }] }) : null;
    const id = e?.update(hass).find((x) => !hass.entities?.[x]?.hidden); if (id) return id;
  }
  return undefined;
}
/** how the message will look, with an entity it could be about, or a made-up one */
export function sampleOf(hass: HomeAssistant, m: Message, at: number, u: Viewer, t: Translator): Told {
  const kind = kindOf(m); const [id0, state, attributes] = READY[kind].like; const id = likely(hass, m) ?? id0; const real = hass.states[id]; const since = clock.now() - 12 * 6e4; const when = new Date(since).toISOString();
  const so = { ...(real ?? { entity_id: id, attributes: { ...attributes, friendly_name: t(`ms_x_${kind}`) } }), ...(state && !(kind === 'machine' && real) ? { state } : {}), last_changed: when, last_updated: when } as HassEntity;
  const h = { ...hass, states: { ...hass.states, [id]: so } } as HomeAssistant;
  return { ...make(h, m, at, [id], since, u, t, joins(m)), sample: true };
}
