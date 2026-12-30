/* What a person can have of their own in the ordinary card, and who sees what in it. The separator and the welcome have their own rules. */
import type { ButtonLook, CardConfig, EntityRow, HomeAssistant, Kind } from './types';
import { deviceSiblings, devWho, isRole } from './render/device';
import { isVideo } from './engine/video';
import { personal, sees, type Mine, type Viewer, type Who } from './viewer';

/** the settings that can be somebody's own. More can be added later: a look that is already saved goes on meaning the same,
    because a setting it doesn't have follows the shared one */
export const CARD_MINE: Mine = { keys: new Set(['theme', 'scheme', 'color_mode', 'color', 'title']), whole: ['scheme', 'color_mode', 'color'] };

const obj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
export const limited = (w: unknown): w is Who => obj(w) && ((w.for !== undefined && w.for !== null) || (Array.isArray(w.not_for) ? w.not_for.length > 0 : !!w.not_for));
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
/** every place in the card that only some see: the card itself, entities and headings, customize, groups, buttons, and the cards in a frame */
export function limits(c: CardConfig): Who[] {
  const rows = [...list(c.entities), ...list(c.customize)];
  const all: unknown[] = [c, ...rows, ...list(c.cards), ...list(c.group_rules), ...list(c.title_buttons), ...list(c.buttons), ...rows.flatMap((r) => [...list(r?.buttons), ...(obj(r?.button_look) ? Object.values(r.button_look) : [])])];
  // group_look: grouping, then group. button_look: type, then button
  for (const m of [c.group_look, c.button_look]) if (obj(m)) for (const g of Object.values(m)) if (obj(g)) all.push(...Object.values(g));
  return all.filter(limited);
}
/** the single buttons in the groups that are one control elsewhere. Who sees them is chosen one by one, in button_look like the rest */
export const PARTS: Record<string, string[]> = { media_buttons: ['media_prev', 'media_play', 'media_next', 'media_seek'], cover_buttons: ['cover_open', 'cover_stop', 'cover_close'], fan_buttons: ['fan_swing', 'fan_direction'], climate_modes: ['climate_modes:hvac', 'climate_modes:preset', 'climate_modes:fanm'], timer_buttons: ['timer_play', 'timer_stop', 'timer_add'], vacuum_buttons: ['vacuum_start', 'vacuum_dock', 'vacuum_locate', 'vacuum_map'] };
/** looks without a choice of who for these buttons. Nothing left: undefined */
export function dropWho(l: Record<string, ButtonLook> | undefined, keys: string[]): Record<string, ButtonLook> | undefined {
  if (!l || !keys.some((k) => whoSet(l[k]))) return l;
  const n = { ...l };
  for (const k of keys) if (whoSet(n[k])) { const { for: _f, not_for: _n, ...x } = n[k]; if (Object.keys(x).length) n[k] = x; else delete n[k]; }
  return Object.keys(n).length ? n : undefined;
}
/** moving in time on a player, on the timeline and with a film's ±10 s, is no button of its own. Until something is chosen for it, it
    follows the previous and next buttons */
export const SEEK = 'media_seek';
/** is there a choice of who sees this? "Everybody" can be one too: for this entity, though not for the others */
export const whoSet = (l: ButtonLook | undefined): boolean => !!l && (l.for != null || Array.isArray(l.not_for));
/** a player's button for grouping speakers. It stands by itself on the player, so it belongs to none of the groups */
export const GROUP_BTN = 'media_group';
/** an entity's settings with the buttons this person gets. The device's own controls are named in _no. A button of one's own leaves
    an empty place, because its place in the list is its name in button_look and button_rows. Nothing to leave out: the same object back */
export function buttonsForMe(c: CardConfig, row: EntityRow, kind: Kind, me: Viewer, hass?: HomeAssistant): EntityRow {
  const no = (w: unknown) => limited(w) && !sees(w, me);
  const own = Array.isArray(row.buttons) ? row.buttons : list(c.buttons);
  const look: Record<string, ButtonLook> = { ...(obj(c.button_look) ? (c.button_look as any)[kind] : {}), ...row.button_look };
  const off = Object.keys(look).filter((k) => no(look[k]) && !isRole(k));
  // a choice for all buttons of a sort, such as Autoplay on every player, is about the ones this device has
  if (hass && Object.keys(look).some((k) => isRole(k) && no(look[k]))) for (const id of new Set([...deviceSiblings(hass, row.entity), ...list(row.device_switches), ...list(row.device_numbers)])) if (typeof id === 'string' && !off.includes(`dev:${id}`) && no(devWho(hass, look, id))) off.push(`dev:${id}`);
  // the group comes first: who doesn't see it can't move in time either
  const seek = kind === 'media' && whoSet(look[SEEK]) ? !off.includes(SEEK) && !off.includes('media_buttons') : undefined;
  // none of a group's buttons left: the group goes. A film's ±10 s are buttons too
  const jumps = !!seek && isVideo(hass?.states[row.entity], hass);
  for (const [g, ps] of Object.entries(PARTS)) if (!off.includes(g) && ps.every((p) => (p === SEEK ? !jumps : off.includes(p)))) off.push(g);
  if (!off.length && !own.some(no)) return row;
  const out: EntityRow = { ...row };
  if (seek !== undefined) out._seek = seek;
  if (own.some(no)) out.buttons = own.map((b) => (no(b) ? null : b)) as any;
  if (off.length) { out._no = off; out.button_look = { ...row.button_look, ...Object.fromEntries(off.map((k) => [k, { ...look[k], hidden: true }])) }; }
  return out;
}
export const hasLooks = (c: CardConfig) => obj(c.looks) && Object.keys(c.looks).length > 0;
/** is there anything about persons in the card? Without it the card works as if persons didn't exist */
export const byPerson = (c: CardConfig) => hasLooks(c) || limits(c).length > 0;
/** the card's settings as this person gets them. What depends on the entity is worked out with the list of entities, see createItemSource */
export function cardFor(c: CardConfig, me: Viewer): CardConfig {
  const p = personal(c, me, CARD_MINE);
  const tb = list(p.title_buttons);
  return tb.some((b) => limited(b) && !sees(b, me)) ? { ...p, title_buttons: tb.filter((b) => !limited(b) || sees(b, me)) } : p;
}
