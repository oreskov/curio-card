import { isVideo, videoText } from './video';
import { cssColor } from './color';
import { deviceStatus, secondaryLine } from './secondary';
/* Turns a state object into an Item: what kind of thing it is, its main value, unit, level,
   colour and whether it needs attention. Layouts and themes only read Items. */
import type { CardConfig, ColorRule, EntityOverrides, EntityRow, HassEntity, HomeAssistant, Item, Kind } from '../types';
import { areaName, toNum, type Ctx } from './filter';
import type { Translator } from '../i18n';
import { farOff, fmtDay, fmtTime, fmtWeek, partsOf } from './dates';

export const INACTIVE = new Set(['off', 'closed', 'locked', 'idle', 'standby', 'paused', 'docked', 'not_home', 'unavailable', 'unknown', 'disarmed', 'clear', 'none', 'stopped']);
const ALWAYS_ACTIVE = new Set(['sensor', 'number', 'input_number', 'counter', 'input_text', 'input_select', 'select', 'weather', 'sun', 'input_datetime', 'zone', 'event', 'button', 'input_button', 'scene', 'script']);
const ATTENTION_CLASSES = new Set(['door', 'window', 'garage_door', 'opening', 'moisture', 'smoke', 'gas', 'carbon_monoxide', 'problem', 'safety', 'tamper', 'heat', 'cold', 'vibration', 'lock']);

export function isActive(domain: string, state?: string) {
  if (state === undefined) return false;
  if (ALWAYS_ACTIVE.has(domain)) return state !== 'unavailable' && state !== 'unknown';
  return !INACTIVE.has(state);
}

export function kindOf(id: string, so?: HassEntity): Kind {
  const d = id.split('.')[0];
  const a = so?.attributes ?? {};
  switch (d) {
    case 'light': return 'light';
    case 'switch': case 'input_boolean': case 'automation': case 'siren': return 'toggle';
    case 'humidifier': return 'humidifier';
    case 'timer': return 'timer';
    case 'update': return 'update';
    case 'input_datetime': case 'date': case 'time': case 'datetime': return 'date';
    case 'fan': return 'fan';
    case 'cover': case 'valve': return 'cover';
    case 'media_player': return 'media';
    case 'climate': case 'water_heater': return 'climate';
    case 'binary_sensor': return 'binary';
    case 'lock': return 'lock';
    case 'alarm_control_panel': return 'alarm';
    case 'vacuum': case 'lawn_mower': return 'vacuum';
    case 'image': case 'camera': return 'image';
    case 'scene': case 'script': case 'button': case 'input_button': return 'scene';
    case 'person': case 'device_tracker': return 'person';
    case 'select': case 'input_select': return 'select';
    case 'sensor': case 'number': case 'input_number': case 'counter':
      if (a.device_class === 'battery') return 'battery';
      return toNum(so?.state) !== null ? 'number' : 'text';
    default: return 'text';
  }
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Colour of a light from its attributes (rgb, then colour temperature, then a warm default). */
export function lightColor(so?: HassEntity): string {
  const a = so?.attributes ?? {};
  if (Array.isArray(a.rgb_color) && a.color_mode !== 'color_temp') {
    const [r, g, b] = a.rgb_color;
    // a little lift, so very dark colours still read as light
    const m = Math.max(r, g, b) || 1;
    const k = Math.max(1, 200 / m);
    return `rgb(${Math.min(255, Math.round(r * k))}, ${Math.min(255, Math.round(g * k))}, ${Math.min(255, Math.round(b * k))})`;
  }
  if (a.color_temp_kelvin) return kelvinColor(a.color_temp_kelvin);
  return '#ffb46b';
}

export function kelvinColor(k: number): string {
  const p = clamp01((k - 2000) / 4500);
  const stops = [[255, 159, 67], [255, 214, 160], [246, 246, 255], [190, 216, 255]];
  const x = p * 3, i = Math.min(2, Math.floor(x)), f = x - i;
  const c = stops[i].map((v, n) => Math.round(v + (stops[i + 1][n] - v) * f));
  return `rgb(${c.join(', ')})`;
}

export function hueName(h: number, t: Translator) {
  const keys = ['red', 'orange', 'yellow', 'green', 'turquoise', 'blue', 'purple', 'pink', 'red'];
  const lim = [15, 45, 70, 160, 200, 250, 300, 340, 361];
  return t('color_' + keys[lim.findIndex((l) => h < l)]);
}

function decimalsOf(hass: HomeAssistant, id: string, state: string) {
  const p = (hass.entities?.[id] as any)?.display_precision;
  if (typeof p === 'number') return p;
  const m = /\.(\d+)/.exec(state);
  return m ? Math.min(2, m[1].length) : 0;
}

export function fmtNum(n: number, lang: string, decimals = 1) {
  return new Intl.NumberFormat(lang, { minimumFractionDigits: 0, maximumFractionDigits: decimals }).format(n);
}

export function stateText(hass: HomeAssistant, so?: HassEntity): string {
  if (!so) return '';
  try { if (hass.formatEntityState) return hass.formatEntityState(so); } catch { /* old HA */ }
  return so.state;
}

const batteryColor = (lvl: number) => (lvl < 0.2 ? 'var(--cc-bad)' : lvl < 0.5 ? 'var(--cc-warn)' : 'var(--cc-ok)');

export type NameMode = 'full' | 'entity' | 'device' | 'area';
export const nameMode = (row: EntityOverrides, cfg: CardConfig): NameMode =>
  row.name_mode ?? (row.name_hide_device !== undefined ? (row.name_hide_device ? 'entity' : 'full') : undefined)
  ?? cfg.name_mode ?? (cfg.name_hide_device ? 'entity' : 'full');

/** the device an entity belongs to, by the name the user sees */
export function deviceName(hass: HomeAssistant, id: string): string | undefined {
  const dev = hass.entities?.[id]?.device_id;
  const d = dev ? hass.devices?.[dev] : undefined;
  return (d?.name_by_user || d?.name || undefined) as string | undefined;
}

/** the name with or without the device's name: "Asus XT8 External IP" is "External IP" or "Asus XT8".
    The device's name is only taken off when it stands first and something is left. Without a room, area is the whole name. */
export function itemName(hass: HomeAssistant, id: string, full: string, mode: NameMode): string {
  if (mode === 'full') return full;
  if (mode === 'area') return areaName(hass, id) || full;
  const dn = deviceName(hass, id);
  if (!dn) return full;
  if (mode === 'device') return dn;
  if (!full.toLowerCase().startsWith(dn.toLowerCase())) return full;
  const rest = full.slice(dn.length).replace(/^[\s\-–—:·|/_]+/, '').trim();
  return rest ? rest.charAt(0).toLocaleUpperCase() + rest.slice(1) : full;
}

export function buildItem(hass: HomeAssistant, row: EntityRow, key: string, cfg: CardConfig, t: Translator, lang: string): Item {
  const id = row.entity;
  const so = hass.states[id];
  const domain = id.split('.')[0];
  const kind = kindOf(id, so);
  const a = so?.attributes ?? {};
  const state = so?.state;
  // a date or time that was never set is unknown, but it can still be set
  const unavailable = !so || state === 'unavailable' || (state === 'unknown' && kind !== 'date');
  const active = kind === 'date' ? !unavailable && state !== 'unknown' : isActive(domain, state);
  const mode = nameMode(row, cfg);
  const name = row.name || itemName(hass, id, String(a.friendly_name || id), mode);
  const room = areaName(hass, id);
  // named after its room, the line under the name doesn't say the room once more, unless it was asked for
  const byRoom = !row.name && mode === 'area' && !!room;
  const area = byRoom ? undefined : room;
  const st = stateText(hass, so);
  let value = st;
  let unit = '';
  let sub = area ?? '';
  let level: number | undefined;
  let num: number | undefined;
  let color = 'var(--cc-acc)';
  let heat = active ? 0.62 : 0.1;
  let attention = false;

  switch (kind) {
    case 'light': {
      color = lightColor(so);
      if (state === 'on') {
        const b = toNum(a.brightness);
        level = b !== null ? b / 255 : 1;
        value = String(Math.max(1, Math.round(level * 100)));
        unit = '%';
        if (a.color_mode === 'color_temp' && a.color_temp_kelvin) sub = `${Math.round(a.color_temp_kelvin / 50) * 50} K`;
        else if (Array.isArray(a.hs_color) && a.color_mode && a.color_mode !== 'brightness' && a.color_mode !== 'onoff') sub = hueName(a.hs_color[0], t);
        heat = 0.35 + level * 0.6;
      } else heat = 0.06;
      break;
    }
    case 'fan': {
      const p = toNum(a.percentage);
      if (state === 'on' && p !== null) { level = p / 100; value = String(Math.round(p)); unit = '%'; }
      break;
    }
    case 'cover': {
      const p = toNum(a.current_position ?? a.current_valve_position);
      if (p !== null) { level = p / 100; value = String(Math.round(p)); unit = '%'; sub = st; }
      color = 'var(--cc-acc2)';
      heat = level !== undefined ? 0.15 + level * 0.5 : heat;
      break;
    }
    case 'media': {
      if (isVideo(so, hass)) { const v = videoText(so!, st); value = v.title || st; sub = [v.title ? v.line : '', area].filter(Boolean).join(' · '); }
      else if (a.media_title) { value = a.media_title; sub = [a.media_artist || a.media_album_name, area].filter(Boolean).join(' · '); }
      const v = toNum(a.volume_level);
      if (v !== null) level = v;
      heat = state === 'playing' ? 0.8 : 0.15;
      break;
    }
    case 'climate': {
      const cur = toNum(a.current_temperature);
      const target = toNum(a.temperature);
      if (cur !== null) { num = cur; value = fmtNum(cur, lang, 1); unit = '°'; }
      const action = a.hvac_action as string | undefined;
      // without a current temperature the state word is the value itself, so it isn't said again on the line
      const lo = target === null ? toNum(a.target_temp_low) : null, hi = target === null ? toNum(a.target_temp_high) : null;
      sub = [target !== null ? `${t('target')} ${fmtNum(target, lang, 1)}°` : lo !== null && hi !== null ? `${t('target')} ${fmtNum(lo, lang, 1)}° ${t('to')} ${fmtNum(hi, lang, 1)}°` : '', action ? t('hvac_' + action) : cur !== null ? st : ''].filter(Boolean).join(' · ');
      color = action === 'cooling' ? 'var(--cc-acc2)' : action === 'heating' ? 'var(--cc-acc)' : state === 'off' ? 'var(--cc-muted)' : 'var(--cc-acc)';
      heat = cur !== null ? clamp01((cur - 15) / 13) : heat;
      break;
    }
    case 'battery': {
      const n = toNum(state);
      if (n !== null) { num = n; level = clamp01(n / 100); value = String(Math.round(n)); unit = '%'; color = batteryColor(level); attention = level < 0.2; heat = level; }
      break;
    }
    case 'number': {
      const n = toNum(state)!;
      num = n;
      value = fmtNum(n, lang, decimalsOf(hass, id, state!));
      unit = a.unit_of_measurement ?? '';
      const dc = a.device_class;
      if (dc === 'temperature') { color = 'var(--cc-acc2)'; heat = clamp01((n - 15) / 13); }
      else if (dc === 'humidity' || dc === 'moisture') { color = 'var(--cc-acc2)'; level = clamp01(n / 100); heat = level * 0.6; }
      else if (dc === 'power') { color = 'var(--cc-warn)'; heat = clamp01(Math.log10(Math.max(1, n)) / 4); }
      else if (dc === 'monetary' || /kr|€|\$/.test(unit)) { color = 'var(--cc-ok)'; heat = 0.5; }
      else if (unit === '%') { level = clamp01(n / 100); heat = level; }
      else heat = 0.45;
      break;
    }
    case 'binary': {
      const dc = a.device_class;
      if (state === 'on' && dc && ATTENTION_CLASSES.has(dc)) { attention = true; color = dc === 'smoke' || dc === 'gas' || dc === 'moisture' || dc === 'carbon_monoxide' ? 'var(--cc-bad)' : 'var(--cc-warn)'; heat = 0.9; }
      else if (state === 'on') color = 'var(--cc-acc2)';
      break;
    }
    case 'lock': {
      color = state === 'locked' ? 'var(--cc-ok)' : 'var(--cc-bad)';
      attention = state === 'unlocked' || state === 'open' || state === 'jammed';
      heat = attention ? 0.85 : 0.2;
      break;
    }
    case 'alarm': {
      // armed is calm and green, leaving is quiet, someone coming in is a warning, and only a real alarm is red
      color = state === 'triggered' ? 'var(--cc-bad)' : state === 'pending' ? 'var(--cc-warn)' : state === 'arming' || state === 'disarming' ? 'var(--cc-acc2)' : 'var(--cc-ok)';
      attention = state === 'triggered' || state === 'pending';
      heat = state === 'triggered' ? 0.62 : state === 'pending' ? 0.78 : state === 'arming' ? 0.3 : active ? 0.4 : 0.1;
      sub = area ?? '';
      break;
    }
    case 'vacuum': {
      color = 'var(--cc-acc2)';
      const b = toNum(a.battery_level);
      // the robot's own status says more than its state ("Segment cleaning" next to "Cleaning"), so both stand
      const ds = deviceStatus(hass, id);
      const dst = ds && !/^(unavailable|unknown)$/.test(ds.state) ? stateText(hass, ds) : '';
      sub = [st === value ? '' : st, dst && dst.toLowerCase() !== st.toLowerCase() ? dst : '', b !== null ? `${Math.round(b)} %` : sub].filter(Boolean).join(' · ');
      attention = state === 'error';
      if (attention) color = 'var(--cc-bad)';
      heat = state === 'cleaning' ? 0.75 : 0.15;
      break;
    }
    case 'humidifier': {
      const cur = toNum(a.current_humidity), target = toNum(a.humidity);
      const action = typeof a.action === 'string' ? t('hum_' + a.action) : '';
      if (cur !== null) { num = cur; level = clamp01(cur / 100); value = String(Math.round(cur)); unit = '%'; }
      sub = [state !== 'off' && target !== null ? `${t('target')} ${Math.round(target)} %` : '', state === 'off' ? (cur !== null ? st : '') : action || (cur !== null ? st : '')].filter(Boolean).join(' · ');
      color = 'var(--cc-acc2)';
      heat = state === 'on' ? 0.3 : 0.08;
      break;
    }
    case 'timer': {
      color = 'var(--cc-acc)';
      heat = state === 'active' ? 0.6 : 0.12;
      break;
    }
    case 'update': {
      const from = a.installed_version, to = a.latest_version;
      const skipped = state === 'off' && !!a.skipped_version && a.skipped_version === to;
      if (skipped) value = t('up_skipped');
      sub = state === 'on' && from && to ? `${from} → ${to}` : skipped ? String(to) : from ? String(from) : '';
      color = 'var(--cc-acc)';
      heat = state === 'on' ? 0.55 : 0.1;
      break;
    }
    case 'date': {
      const p = partsOf(hass, so);
      // where there is a big value, the time is it and the date stands on the line; elsewhere both are said in one
      const wide = cfg.layout === 'list' || cfg.layout === 'chips';
      color = 'var(--cc-acc2)';
      heat = 0.3;
      if (!p) break;
      if (!p.set) { value = t('dt_unset'); break; }
      const d = p.date ? fmtDay(p, lang, wide) : '', h = p.time ? fmtTime(hass, new Date(2000, 0, 1, p.h, p.mi), lang, true) : '';
      if (wide) value = [d, h].filter(Boolean).join(' ');
      else if (p.time) { value = h; sub = d ? fmtDay(p, lang, true) : sub; } else { value = fmtDay(p, lang, false, false); sub = `${fmtWeek(p, lang)}${farOff(p) ? ` · ${p.y}` : ''}`; }
      break;
    }
    case 'select': {
      color = 'var(--cc-acc2)';
      break;
    }
    case 'person': {
      color = state === 'home' ? 'var(--cc-ok)' : 'var(--cc-muted)';
      break;
    }
    case 'toggle': {
      color = 'var(--cc-acc)';
      break;
    }
    case 'scene': {
      value = name; sub = '';
      break;
    }
  }

  if (cfg.color_mode === 'theme') color = attention ? color : 'var(--cc-acc)';
  if (cfg.color_mode === 'fixed' && cfg.color) color = attention ? color : cssColor(cfg.color);
  if (row.color) color = cssColor(row.color);
  // a chip has room for "6 h", not for "6 hours ago"
  const short = cfg.layout === 'chips';
  switch (row.secondary) {
    case 'state': sub = st; break;
    case 'area': sub = room ?? ''; break;
    case 'none': sub = ''; break;
    case 'attribute': sub = row.secondary_attribute && a[row.secondary_attribute] !== undefined ? (typeof a[row.secondary_attribute] === 'number' ? fmtRaw(a[row.secondary_attribute], lang) : String(a[row.secondary_attribute])) : ''; break;
    case 'last_changed': sub = so?.last_changed ? relTime(so.last_changed, lang, short) : ''; break;
  }
  if (kind === 'image') value = '';
  // secondary_info: the user's own choice of what the line shows, in their order
  const secList0 = row.secondary_info ?? (row.secondary ? undefined : cfg.secondary_info);
  // a word lifted as the main value is not repeated on the line under the name; where the big value is something else
  // (a light's brightness, a climate's temperature) the state stays, and the big value itself is left out below as always
  const vst = row.value_style ?? cfg.value_style;
  const stateIsMain = vst === 'hero' && (row.show_value ?? cfg.show_value) !== false && (!['light', 'toggle', 'fan', 'cover', 'media', 'scene', 'image', 'climate', 'number', 'battery', 'humidifier', 'timer', 'date'].includes(kind)
    // a switch, light or fan lifts its state word only when hero is chosen on the entity (see ownHeroWord in render/item)
    || (row.value_style === 'hero' && ['light', 'toggle', 'fan'].includes(kind) && !unit));
  const secList = Array.isArray(secList0) && stateIsMain ? secList0.filter((x: string) => x !== 'state') : secList0;
  const subSkip = unit || kind === 'light' || kind === 'fan' || kind === 'toggle' ? `${value}${unit}` : undefined;
  const secLine = secondaryLine(hass, id, so, secList, row.secondary_attribute ?? cfg.secondary_attribute, lang, subSkip, row.secondary_entity ?? cfg.secondary_entity, short);
  // the whole line too: where the item shows its value nowhere else (a switch's state beside its toggle), nothing is left out
  const subFull = secLine && subSkip ? secondaryLine(hass, id, so, secList, row.secondary_attribute ?? cfg.secondary_attribute, lang, undefined, row.secondary_entity ?? cfg.secondary_entity, short) : undefined;
  if (secLine) sub = secLine.join(' · ');
  if (unavailable) { value = t('unavailable'); unit = ''; }

  return {
    key, id, row, byRoom, so, domain, kind, name, icon: row.icon, subCustom: !!secLine, subFull, subSkip,
    value, unit, sub, active: active && !unavailable, unavailable, level, num, color, heat: clamp01(heat), attention,
    // a scene is never on, so its own colour is always on its icon
    ...(kind === 'scene' && row.color && state !== 'unavailable' ? { iconColor: cssColor(row.color) } : {}),
    options: kind === 'select' && Array.isArray(a.options) ? a.options.map(String) : undefined,
  };
}

/** a number out of an attribute: the user's decimal sign, but no thousands separator, since it may be a year or an id */
export const fmtRaw = (n: number, lang: string) => new Intl.NumberFormat(lang, { maximumFractionDigits: 10, useGrouping: false }).format(n);

/** "5 min ago" in the user's language, or just "5 min" where there is little room */
export function relTime(iso: string, lang: string, short = false) {
  const sec = (Date.parse(iso) - Date.now()) / 1000;
  if (short && isFinite(sec)) {
    const da = lang.startsWith('da');
    const s = Math.abs(sec);
    // rounded before the unit is picked, so it never says "60 min"
    const m = Math.round(s / 60); const h = Math.round(s / 3600);
    return s < 60 ? (da ? 'nu' : 'now') : m < 60 ? `${Math.max(1, m)} min` : h < 24 ? `${Math.max(1, h)} ${da ? 't' : 'h'}` : `${Math.max(1, Math.round(s / 86400))} d`;
  }
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  const abs = Math.abs(sec);
  if (abs < 60) return rtf.format(Math.round(sec), 'second');
  if (abs < 3600) return rtf.format(Math.round(sec / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(sec / 3600), 'hour');
  return rtf.format(Math.round(sec / 86400), 'day');
}

export function applyColorRule(item: Item, rule: ((ctx: Ctx) => { color?: string; animation?: string } | null) | null, hass: HomeAssistant) {
  if (!rule || !item.so) return item;
  const r = rule({ id: item.id, so: item.so, hass });
  if (!r) return item;
  const aff = (r as ColorRule).affects ?? 'all';
  const sp = (r as ColorRule).speed;
  if (r.animation && (sp === 'slow' || sp === 'fast')) item.animSpeed = sp === 'slow' ? 1.8 : 0.55;
  if (aff === 'indicator') {
    if (r.color) item.indColor = cssColor(r.color);
    if (r.animation) item.indAnim = r.animation;
  } else if (aff === 'icon') {
    if (r.color) item.iconColor = cssColor(r.color);
    if (r.animation) item.anim = r.animation;
  } else {
    if (r.color) item.color = cssColor(r.color);
    if (r.animation) item.anim = r.animation;
  }
  return item;
}
