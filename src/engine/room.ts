/* What measures a room: what Home Assistant knows about the room itself, or a sensor that stands in it. */
import type { HassEntity, HomeAssistant } from '../types';
import { areaIdOf, toNum } from './filter';

/** the sensor for a kind (a device class) in an area. The one chosen in the room's own settings wins, else the plainest one with a number */
export function roomSensor(hass: HomeAssistant, area: string, kind: string): string | undefined {
  const set = (hass.areas?.[area] as any)?.[`${kind}_entity_id`]; if (set && hass.states[set]) return set;
  return Object.keys(hass.states).filter((id) => { const r: any = hass.entities?.[id]; return id.startsWith('sensor.') && hass.states[id].attributes.device_class === kind && !r?.hidden && !r?.entity_category && toNum(hass.states[id].state) !== null && areaIdOf(hass, id) === area; }).sort((a, b) => a.length - b.length || a.localeCompare(b))[0];
}

/** what a room has one of. A battery or a power reading belongs to a thing, so another room's would say nothing in its place */
const AIR = ['temperature', 'humidity', 'carbon_dioxide', 'illuminance', 'pm25', 'pm10', 'aqi', 'volatile_organic_compounds', 'atmospheric_pressure', 'sound_pressure'];
/** the kind of room reading an entity gives, if it is one */
export function roomKind(so?: HassEntity): string | undefined {
  if (so?.entity_id.startsWith('climate.')) return so.attributes.current_temperature != null ? 'temperature' : undefined;
  const k = String(so?.attributes.device_class ?? '');
  return so?.entity_id.startsWith('sensor.') && AIR.includes(k) ? k : undefined;
}
/** the same reading in another room. A room without a thermometer has its thermostat's */
export function sameIn(hass: HomeAssistant, area: string, id: string): string | undefined {
  if (areaIdOf(hass, id) === area) return id;
  const kind = roomKind(hass.states[id]); if (!kind) return undefined;
  return roomSensor(hass, area, kind) ?? (kind !== 'temperature' ? undefined
    : Object.keys(hass.states).find((e) => e.startsWith('climate.') && !hass.entities?.[e]?.hidden && hass.states[e].attributes.current_temperature != null && areaIdOf(hass, e) === area));
}
