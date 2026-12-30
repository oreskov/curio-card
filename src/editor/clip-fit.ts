/* A copied button or a copied set of conditions, made to fit where it is pasted. The places don't share every key: a button on
   the card is about the item it stands on, a button on a line has an entity of its own, and only some places can ask twice.
   What has a counterpart is translated, what has none is left out, and what the user would miss is said with a word. */
import { defaultTap, isHead } from '../buttons';
import { resolveAction } from '../engine/action';
import type { ActionConfig, Condition, HomeAssistant, Rule } from '../types';

/** card: every item's buttons. row: one entity's own. title: the title's line. line: the separator. welcome: the button block. message: on a message. menu: in the menu of a button */
export type Spot = 'card' | 'row' | 'title' | 'line' | 'welcome' | 'message' | 'menu';
/** what the bar says before it is pasted: keys in i18n, clipn_… */
export type ClipNote = 'off' | 'off_two' | 'target' | 'show_if' | 'cond' | 'when' | 'choices' | 'one' | 'menu' | 'values' | 'head' | 'cut_home' | 'cut_else';
export interface Fit<T> { data?: T; notes: ClipNote[] }

const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const onItem = (s: Spot) => s === 'card' || s === 'row';
const GESTURES = ['tap_action', 'hold_action', 'double_tap_action'] as const;
const isChoice = (id?: string) => !!id && /^(input_)?select\./.test(id);
const domainIcon = (hass: HomeAssistant | undefined, id: string) => String(hass?.states[id]?.attributes.icon ?? '');

/** it says nothing about where it goes, so away from its item it would do nothing */
function lost(hass: HomeAssistant | undefined, a: any): boolean {
  if (!a?.action) return false;
  if (JSON.stringify([a.target, a.data, a.service_data, a.entity]).includes('"current"')) return true;
  if (a.action === 'toggle' || a.action === 'more-info') return !a.entity && !a.target?.entity_id;
  if (a.action !== 'perform-action' && a.action !== 'call-service') return false;
  // with an entity put on it, does it send it there?
  return JSON.stringify(resolveAction(hass, '@', a)).includes('"@"');
}
const unmeasured = (l: unknown): boolean => Array.isArray(l) && l.some((r: Rule) => r?.conditions?.some((c) => c.entity === undefined));
/** conditions about "the entity itself" get that entity by name. Without one they are left open, for the user to choose */
const nameIn = (l: Rule[], e: string | undefined): Rule[] => l.map((r) => ({ ...r, conditions: (r.conditions ?? []).map((c): Condition => (c.entity === undefined ? { ...c, entity: e ?? '' } : c)) }));

/** a button copied at one spot, for another. owner: the entity it stood on (row). has: the buttons that are there already */
export function fitButton(hass: HomeAssistant | undefined, raw: any, from: Spot, to: Spot, owner?: string, has: any[] = []): Fit<any> {
  const b = copy(raw ?? {}); const notes = new Set<ClipNote>();
  if (b.type === 'all_off') {
    if (to !== 'title') return { notes: ['off'] };
    return has.some((x) => x?.type === 'all_off') ? { notes: ['off_two'] } : { data: b, notes: [] };
  }
  // a heading stands between the rows of a menu, and nowhere else
  if (isHead(b)) return to === 'menu' ? { data: b, notes: [] } : { notes: ['head'] };
  // a menu opens from the separator and from Welcome's button block, and not from inside another menu
  if (Array.isArray(b.menu)) { if (to !== 'line' && to !== 'welcome') return { notes: ['menu'] }; }
  if (to === 'menu' && from !== 'menu') { delete b.place; delete b.show; }
  // only a row in a menu has room for values of other entities
  if (from === 'menu' && to !== 'menu' && b.values) { if (b.values.length) notes.add('values'); delete b.values; }
  // the room is for the numbers of a separator, so only there and in its menus it is kept
  if (to !== 'line' && to !== 'menu') { delete b.area; if (Array.isArray(b.menu)) b.menu = b.menu.map(({ area: _a, ...x }: any) => x); }
  if (from === to || (onItem(from) && onItem(to))) return { data: b, notes: [...notes] };

  const own: string | undefined = b.entity || undefined;
  const pin = (e: string) => { for (const g of GESTURES) if (b[g]) b[g] = resolveAction(hass, e, b[g] as ActionConfig); };
  // left, middle and right mean the same on the separator and in Welcome only
  if (!((from === 'line' && to === 'welcome') || (from === 'welcome' && to === 'line'))) delete b.place;
  if (b.show === 'auto') delete b.show;

  if (onItem(from)) {
    // on an item a button with an entity opens its choices, and any other one is about the item
    if (own && !isChoice(own)) delete b.entity;
    if (b.entity) { notes.add('choices'); if (to === 'title') b.tap_action = { action: 'more-info', entity: own }; else delete b.tap_action; }
    if (owner) { pin(owner); if (!b.hold_action) b.hold_action = { action: 'more-info', entity: owner }; }
    if (b.show_if) b.show_if = b.show_if.length ? (owner || !unmeasured(b.show_if) ? nameIn(b.show_if, owner) : (notes.add('cond'), nameIn(b.show_if, undefined))) : undefined;
  } else if (onItem(to)) {
    if (own && isChoice(own) && !b.tap_action) { pin(own); if (b.show_if) b.show_if = nameIn(b.show_if, own); } else if (own) {
      b.tap_action ??= from === 'title' ? { action: 'none' } : defaultTap(own); b.hold_action ??= { action: 'more-info' }; pin(own);
      const so = hass?.states[own];
      if (!b.name && so?.attributes.friendly_name) b.name = String(so.attributes.friendly_name);
      if (!b.icon && domainIcon(hass, own)) b.icon = domainIcon(hass, own);
      if (b.show_if) b.show_if = nameIn(b.show_if, own);
      delete b.entity;
    }
    // the card has no second press, but Home Assistant asks first when it is told to
    if (b.confirm && b.tap_action?.action && b.tap_action.action !== 'none') b.tap_action = { ...b.tap_action, confirmation: b.tap_action.confirmation ?? true };
    for (const k of ['confirm', 'show', 'state']) delete b[k];
  } else if (to === 'title') {
    if (own) { b.tap_action ??= defaultTap(own); pin(own); }
    delete b.state;
  } else if (from === 'title' && own && !b.tap_action) b.tap_action = { action: 'none' };

  if (to === 'title' && b.show_if?.length) { notes.add('show_if'); notes.delete('cond'); }
  if (to === 'title') delete b.show_if;
  if (to !== 'title') { if (b.when === 'on') notes.add('when'); delete b.when; }
  // on a message a button without an entity is about what the message is about
  if (to !== 'message' && !onItem(to) && !b.entity && GESTURES.some((g) => lost(hass, b[g]))) notes.add('target');
  for (const k of Object.keys(b)) if (b[k] === undefined) delete b[k];
  return { data: b, notes: [...notes] };
}

/** how a list of conditions reads one without an entity. item: tested on many. an id: about that entity. none: it has to be named */
export type Subject = 'item' | 'none' | { id: string };
/** a copied set of conditions, for another list. one: the list has room for one set only */
export function fitRules(raw: unknown, from: Subject | undefined, to: Subject, one = false, has = 0): Fit<Rule[]> {
  let l = (Array.isArray(raw) ? copy(raw as Rule[]) : []).filter((r) => Array.isArray(r?.conditions));
  if (!l.length) return { notes: [] };
  if (one && (l.length > 1 || has)) return { notes: ['one'] };
  const notes: ClipNote[] = [];
  if (to === 'none' && unmeasured(l)) { const e = typeof from === 'object' ? from.id : undefined; if (!e) notes.push('cond'); l = nameIn(l, e); }
  return { data: l, notes };
}
