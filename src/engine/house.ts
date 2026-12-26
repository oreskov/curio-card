/* Facts about the whole house, shared by the separator and the welcome: how many lamps are on, what is open,
   which minute of the day it is where the house is, and where the sun stands. */
import type { HomeAssistant } from '../types';
import { areaIdOf } from './filter';

const OPEN = new Set(['door', 'window', 'garage_door', 'opening', 'garage', 'gate']);
/** the lamps that are on, or the doors and windows that are open */
export function foundOf(hass: HomeAssistant, v: { count?: 'light' | 'open'; area?: string }): string[] {
  const l: string[] = [];
  for (const id in hass.states) {
    const so = hass.states[id];
    const hit = v.count === 'light'
      // a light group would count its lamps twice
      ? id.startsWith('light.') && so.state === 'on' && !Array.isArray(so.attributes.entity_id)
      : id.startsWith('binary_sensor.') && so.state === 'on' && OPEN.has(so.attributes.device_class) && !Array.isArray(so.attributes.entity_id);
    if (hit && !hass.entities?.[id]?.hidden && (!v.area || areaIdOf(hass, id) === v.area)) l.push(id);
  }
  return l;
}
export const countOf = (hass: HomeAssistant, v: { count?: 'light' | 'open'; area?: string }): number => foundOf(hass, v).length;

const DAY = 1440;
/** the minute of the day where the person, or the house, is */
export function minuteOf(d: Date, hass: HomeAssistant): number {
  const l: any = hass.locale;
  const tz = l?.time_zone === 'server' ? (hass as any).config?.time_zone : undefined;
  if (!tz) return d.getHours() * 60 + d.getMinutes();
  const p = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz }).formatToParts(d);
  return Number(p.find((x) => x.type === 'hour')!.value) * 60 + Number(p.find((x) => x.type === 'minute')!.value);
}
/** where the sun is on the day, from Home Assistant's own sun */
export function sunOf(hass: HomeAssistant, now = new Date()) {
  const so = hass.states['sun.sun'];
  const up = Date.parse(so?.attributes.next_rising ?? ''); const down = Date.parse(so?.attributes.next_setting ?? '');
  if (!up || !down) return null;
  const rise = minuteOf(new Date(up), hass);
  let set = minuteOf(new Date(down), hass);
  // in the far north the sun can set after midnight
  if (set < rise) set = DAY;
  const light = down < up;
  return { p: minuteOf(now, hass) / DAY, rise: rise / DAY, set: set / DAY, light, left: Math.max(0, Math.round(((light ? down : up) - now.getTime()) / 60000)) };
}
