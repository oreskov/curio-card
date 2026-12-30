/* A separator whose title follows the card its buttons have brought out: the title and the icon are the button's, and the numbers
   are those of the room chosen on it. Nothing is saved; it is only what the line shows while the card is out. */
import type { HomeAssistant } from './types';
import { lastShown, revealAct, sameName } from './reveal';
import { roomKind, sameIn } from './engine/room';
import type { Btn } from './buttons';
import { sepStyle, sepValues, type SeparatorConfig, type SepValue } from './separator';

const cardOf = (x: Btn) => revealAct(x.b.tap_action)!.card;
/** the button whose card is out, also in a menu. With several out it is the one shown last, or before anybody has pressed the first */
export function shownBtn(l: Btn[]): Btn | undefined {
  const on = l.flatMap((x) => [x, ...(x.menu ?? [])]).filter((x) => x.card?.on);
  const last = on.length > 1 ? lastShown(on.map(cardOf)) : undefined;
  return on.find((x) => sameName(cardOf(x)) === last) ?? on[0];
}

/** a number of the line, in a room. One the room doesn't have is left out, so it never shows another room's */
export function valueIn(hass: HomeAssistant, v: SepValue, area: string): SepValue | undefined {
  if (v.count) return { ...v, area };
  const id = sameIn(hass, area, v.entity!); return id ? { ...v, entity: id } : undefined;
}
/** the line's level is a reading of a room, and not something the whole house shares such as a battery or the power use */
export const roomLevel = (hass: HomeAssistant | undefined, c: SeparatorConfig): boolean => !!c.level_entity && !!roomKind(hass?.states[c.level_entity]);

/** the line as it is now. entity: the title has no icon of its own and takes this one's */
export function followed(hass: HomeAssistant, c: SeparatorConfig, l: Btn[]): { c: SeparatorConfig; entity?: string } {
  const x = c.title_follow && sepStyle(c) !== 'line' ? shownBtn(l) : undefined; if (!x) return { c };
  const area = x.b.area && hass.areas?.[x.b.area] ? x.b.area : undefined;
  const values = area ? sepValues(c).map((v) => valueIn(hass, v, area)).filter((v): v is SepValue => !!v) : [];
  const level = !roomLevel(hass, c) ? c.level_entity : area ? sameIn(hass, area, c.level_entity!) : undefined;
  return { c: { ...c, style: sepStyle(c), title: x.name || String(cardOf(x)).trim(), icon: x.icon || undefined, subtitle: undefined, values, level_entity: level }, ...(x.icon ? {} : { entity: x.e || undefined }) };
}
