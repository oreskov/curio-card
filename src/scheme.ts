/* Light or dark. A card follows Home Assistant by default: a light dashboard gets the light version of its theme,
   a dark one the dark version. It can also be told to stay dark or light.
   Thermal is a thermal camera and has no light version, so it stays dark. */
import type { HomeAssistant, ThemeId } from './types';

export type Scheme = 'auto' | 'dark' | 'light';
/** the card themes that have a light version */
export const LIGHT_THEMES: ThemeId[] = ['glass', 'aurora', 'pulse', 'instrument'];

/** light, by the card's own choice or else by Home Assistant's */
export const isLight = (s: Scheme | undefined, hass?: HomeAssistant) => (s === 'light' ? true : s === 'dark' ? false : hass?.themes?.darkMode === false);
/** the card's classes: lt for the light version, sch-dark / sch-light when the choice is the card's own, not Home Assistant's,
    ha-lt when the dashboard itself is light (a dark card there must not borrow Home Assistant's white card colour) */
export function schemeClasses(theme: ThemeId, s: Scheme | undefined, hass?: HomeAssistant): string {
  const haLight = hass?.themes?.darkMode === false ? 'ha-lt' : '';
  if (!LIGHT_THEMES.includes(theme)) return haLight;
  return [isLight(s, hass) ? 'lt' : '', s === 'dark' ? 'sch-dark' : s === 'light' ? 'sch-light' : '', haLight].filter(Boolean).join(' ');
}
