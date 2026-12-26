/* secondary_info: what the line under the name shows, chosen by the user, in the order they chose */
import type { HassEntity, HomeAssistant } from '../types';
import { fmtNum, fmtRaw, relTime, stateText } from './model';
import { isVideo, videoText } from './video';
import { areaName, toNum } from './filter';

export const SECONDARY = ['state', 'area', 'brightness', 'kelvin', 'cover_position', 'cover_tilt', 'fan_speed', 'climate_temps', 'climate_action', 'vacuum_fan', 'battery',
  'media_title', 'media_volume', 'dev_status', 'entity', 'dev_signal', 'dev_power', 'dev_energy', 'dev_temperature', 'dev_humidity', 'last_changed', 'attribute'] as const;

/** which kinds of entity a choice is for, so the editor lists only what the card has */
export const SECONDARY_FOR: Record<string, string[] | undefined> = {
  brightness: ['light'], kelvin: ['light'], cover_position: ['cover'], cover_tilt: ['cover'], fan_speed: ['fan'],
  climate_temps: ['climate'], climate_action: ['climate'], vacuum_fan: ['vacuum'], media_title: ['media'], media_volume: ['media'],
};

const DEV_CLASS: Record<string, string> = { dev_signal: 'signal_strength', dev_power: 'power', dev_energy: 'energy', dev_temperature: 'temperature', dev_humidity: 'humidity' };

const pct = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? `${Math.round(n)} %` : '');
const attrText = (hass: HomeAssistant, so: HassEntity, a: string, lang: string) => {
  const v = so.attributes[a];
  if (v === undefined || v === null || v === '') return '';
  try { if (hass.formatEntityAttributeValue) return hass.formatEntityAttributeValue(so, a); } catch { /* old HA */ }
  return typeof v === 'number' ? fmtRaw(v, lang) : Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v);
};

/** What the device is doing, in words, when its integration has a sensor for it: a robot's "Segment cleaning" next to the
    vacuum's own "Cleaning". A text sensor of the same device named status or activity. */
const STATUS_KEY = /^(status|state|activity|task_status|cleaning_status|vacuum_status|robot_status|mower_status|mower_activity|work_status)$/;
export function deviceStatus(hass: HomeAssistant, id: string): HassEntity | undefined {
  const reg = hass.entities;
  const dev = reg?.[id]?.device_id;
  if (!reg || !dev) return undefined;
  let best: HassEntity | undefined;
  let score = 0;
  for (const e of Object.values(reg)) {
    if (e.device_id !== dev || e.entity_id === id || !e.entity_id.startsWith('sensor.')) continue;
    const so = hass.states[e.entity_id];
    if (!so || so.attributes.unit_of_measurement || /dock|error|charg|wifi|signal|mop|water|filter|brush/.test(e.entity_id)) continue;
    const s = STATUS_KEY.test(e.translation_key ?? '') ? 3 : /_(status|activity)$/.test(e.entity_id) ? 2 : 0;
    if (s > score) { best = so; score = s; }
  }
  return best;
}

/** a sensor of the same device with the given device class */
function deviceSensor(hass: HomeAssistant, id: string, dc: string): HassEntity | undefined {
  const dev = hass.entities?.[id]?.device_id;
  if (!dev) return undefined;
  for (const e of Object.values(hass.entities ?? {})) {
    if (e.device_id !== dev || e.entity_id === id || e.hidden) continue;
    const so = hass.states[e.entity_id];
    if (so && so.attributes.device_class === dc && (e.entity_id.startsWith('sensor.') || e.entity_id.startsWith('number.'))) return so;
  }
  return undefined;
}

function piece(hass: HomeAssistant, id: string, so: HassEntity, k: string, attr: string | undefined, lang: string, other?: string, short = false): string {
  const a = so.attributes;
  const d = id.split('.')[0];
  switch (k) {
    case 'state': return stateText(hass, so);
    case 'brightness': return d === 'light' && so.state === 'on' && typeof a.brightness === 'number' ? `${Math.max(1, Math.round((a.brightness / 255) * 100))} %` : '';
    case 'kelvin': return d === 'light' && so.state === 'on' && a.color_temp_kelvin && a.color_mode === 'color_temp' ? `${Math.round(a.color_temp_kelvin / 50) * 50} K` : '';
    case 'cover_position': return d === 'cover' ? pct(a.current_position) : '';
    case 'cover_tilt': return d === 'cover' ? pct(a.current_tilt_position) : '';
    case 'fan_speed': return d === 'fan' && so.state === 'on' ? pct(a.percentage) : '';
    case 'climate_temps': {
      if (d !== 'climate') return '';
      const u = (hass as any).config?.unit_system?.temperature ?? '°';
      // written as the main value is: the user's own decimal sign, at most one decimal
      const deg = (v: unknown) => { const n = toNum(v as any); return n === null ? null : fmtNum(n, lang); };
      const cur = deg(a.current_temperature), tgt = deg(a.temperature), lo = deg(a.target_temp_low), hi = deg(a.target_temp_high);
      const two = tgt === null && lo !== null && hi !== null ? `${lo}-${hi}` : null;
      if (two) return cur != null ? `${cur} → ${two} ${u}` : `→ ${two} ${u}`;
      return cur != null && tgt != null ? `${cur} → ${tgt} ${u}` : cur != null ? `${cur} ${u}` : tgt != null ? `→ ${tgt} ${u}` : '';
    }
    case 'climate_action': return d === 'climate' ? attrText(hass, so, 'hvac_action', lang) : '';
    case 'vacuum_fan': return d === 'vacuum' ? attrText(hass, so, 'fan_speed', lang) : '';
    case 'battery':
      if (a.battery_level != null) return pct(Number(a.battery_level));
      return a.device_class === 'battery' && d === 'sensor' ? stateText(hass, so) : '';
    case 'media_title': if (isVideo(so, hass)) { const v = videoText(so!, ''); return [v.title, v.line].filter(Boolean).join(' · '); } return d === 'media_player' ? [a.media_artist, a.media_title].filter(Boolean).join(' – ') : '';
    case 'media_volume': return d === 'media_player' && typeof a.volume_level === 'number' ? pct(a.volume_level * 100) : '';
    case 'area': return areaName(hass, id) ?? '';
    case 'last_changed': return so.last_changed ? relTime(so.last_changed, lang, short) : '';
    case 'attribute': return attr ? attrText(hass, so, attr, lang) : '';
    case 'dev_status': { const s = deviceStatus(hass, id); return s && !/^(unavailable|unknown)$/.test(s.state) ? stateText(hass, s) : ''; }
    case 'entity': { const o = other ? hass.states[other] : undefined; return o && !/^(unavailable|unknown)$/.test(o.state) ? stateText(hass, o) : ''; }
    default: {
      const dc = DEV_CLASS[k];
      const s = dc ? deviceSensor(hass, id, dc) : undefined;
      return s ? stateText(hass, s) : '';
    }
  }
}

/** the parts of the line, in the chosen order. undefined when nothing is chosen, so the card's own line is used */
export function secondaryLine(hass: HomeAssistant, id: string, so: HassEntity | undefined, list: string[] | string | undefined, attr: string | undefined, lang: string, skip?: string, other?: string, short = false): string[] | undefined {
  if (list === undefined) return undefined;
  const l = Array.isArray(list) ? list : [list];
  if (!so || !l.length || l.includes('none')) return [];
  const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();
  const out: string[] = [];
  for (const k of l) {
    const p = piece(hass, id, so, k, attr, lang, other, short);
    // the same as the big value next to it would say the same thing twice
    if (p && !(skip && norm(p) === norm(skip)) && !out.includes(p)) out.push(p);
  }
  return out;
}

