/* Dates and times that can be set: input_datetime keeps the house's own time as plain text, date and time likewise,
   and datetime is a moment in UTC that is shown in the person's time zone, or the server's when their profile says so */
import type { HassEntity, HomeAssistant } from '../types';

export interface DateParts { y: number; m: number; d: number; h: number; mi: number; date: boolean; time: boolean; set: boolean; iso: (v: DateParts) => string }

const zoneOf = (hass: HomeAssistant): string | undefined => ((hass as any).locale?.time_zone === 'server' ? (hass as any).config?.time_zone : undefined);
function inZone(t: Date, tz?: string) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const o = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, Number(x.value)]));
  return { y: o.year, m: o.month, d: o.day, h: o.hour, mi: o.minute };
}
/** the moment these clock times are in a zone. Twice, so a change to or from summer time in between is right too */
export function momentIn(v: Pick<DateParts, 'y' | 'm' | 'd' | 'h' | 'mi'>, tz?: string): number {
  const want = Date.UTC(v.y, v.m - 1, v.d, v.h, v.mi);
  let t = want;
  for (let i = 0; i < 2; i++) { const z = inZone(new Date(t), tz); t += want - Date.UTC(z.y, z.m - 1, z.d, z.h, z.mi); }
  return t;
}

export function partsOf(hass: HomeAssistant, so?: HassEntity): DateParts | null {
  if (!so) return null;
  const dom = so.entity_id.split('.')[0], st = so.state, a = so.attributes;
  const date = dom === 'date' || dom === 'datetime' || (dom === 'input_datetime' && a.has_date !== false);
  const time = dom === 'time' || dom === 'datetime' || (dom === 'input_datetime' && a.has_time !== false);
  const tz = zoneOf(hass);
  const base = { date, time, iso: (v: DateParts) => new Date(momentIn(v, tz)).toISOString() };
  if (dom === 'datetime' && !Number.isNaN(Date.parse(st))) return { ...inZone(new Date(st), tz), ...base, set: true };
  const dm = /(\d{4})-(\d\d)-(\d\d)/.exec(st), tm = /(\d\d):(\d\d)/.exec(st);
  const n = inZone(new Date(), tz);
  // nothing set yet: a change starts from today, at noon
  if ((date && !dm) || (time && !tm)) return { ...n, h: 12, mi: 0, ...base, set: false };
  return { y: dm ? Number(dm[1]) : n.y, m: dm ? Number(dm[2]) : n.m, d: dm ? Number(dm[3]) : n.d, h: tm ? Number(tm[1]) : 0, mi: tm ? Number(tm[2]) : 0, ...base, set: true };
}

/** more than eleven months away: the date needs its year to be understood */
export const farOff = (p: DateParts) => Math.abs(new Date(p.y, p.m - 1, p.d).getTime() - Date.now()) > 330 * 86400000;
/** 24. dec., with the year when it is far off, and with the weekday where there is room */
export function fmtDay(p: DateParts, lang: string, week = false, year = farOff(p)) {
  const d = new Date(p.y, p.m - 1, p.d);
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', ...(week ? { weekday: 'short' } : {}), ...(year ? { year: 'numeric' } : {}) }).format(d);
}
export const fmtWeek = (p: DateParts, lang: string) => { const x = new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(new Date(p.y, p.m - 1, p.d)); return x.charAt(0).toLocaleUpperCase() + x.slice(1); };
/** a clock time as the person's profile writes it. plain: the hours are already the ones to show */
export function fmtTime(hass: HomeAssistant, d: Date, lang: string, plain = false) {
  const f = (hass as any).locale?.time_format;
  const danish = lang.startsWith('da');
  const x = new Intl.DateTimeFormat(f === 'system' ? undefined : lang, { hour: danish ? '2-digit' : 'numeric', minute: '2-digit', ...(f === '12' ? { hour12: true } : f === '24' ? { hourCycle: 'h23' as const } : {}), ...(plain ? {} : { timeZone: zoneOf(hass) }) }).format(d);
  return x;
}
