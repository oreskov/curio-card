/* What the small bubble by the title says: how many are on, or your own words. */
import type { CardConfig } from '../types';
import { fill, type Translator } from '../i18n';
import type { Item } from '../types';

/** the kinds that are on or off, so "3 of 8" says something */
const ON_OFF = new Set(['light', 'toggle', 'fan', 'humidifier', 'media', 'cover']);
export interface Summary { /** pieces of text; b: a number that stands out */ bits: { v: string; b?: boolean }[]; dot: boolean; tone: '' | 'acc' | 'bad' }

export function summaryOf(items: Pick<Item, 'kind' | 'active' | 'attention'>[], cfg: Pick<CardConfig, 'summary_text' | 'summary_text_one'>, t: Translator): Summary {
  const total = items.length; const on = items.filter((i) => i.active).length; const att = items.filter((i) => i.attention).length;
  const all = total > 0 && items.every((i) => ON_OFF.has(i.kind));
  const tone = att ? 'bad' : all && on ? 'acc' : '';
  // one may need other words than several
  const one = String(cfg.summary_text_one ?? '').trim(); const own = (on === 1 && one) || String(cfg.summary_text ?? '').trim();
  if (own) {
    const v: Record<string, number> = { count: on, total, antal: on, ialt: total };
    return { bits: own.split(/(\{\w+\})/).filter(Boolean).map((s) => { const k = /^\{(\w+)\}$/.exec(s)?.[1].toLowerCase(); return k && Object.keys(v).includes(k) ? { v: String(v[k]), b: true } : { v: s }; }), dot: all || att > 0, tone };
  }
  const say = (n: number, words: string) => [{ v: String(n), b: true }, { v: ` ${words}` }];
  if (att) return { bits: say(att, t('pill_attention')), dot: true, tone };
  if (!all) return { bits: [{ v: String(total), b: true }], dot: false, tone };
  const lamps = items.every((i) => i.kind === 'light');
  // everything is on: "3 of 3" says no more than "3"
  if (on === total) return { bits: say(on, t(lamps ? 'pill_on' : on === 1 ? 'pill_act1' : 'pill_act')), dot: true, tone };
  return { bits: say(on, fill(t(lamps ? 'pill_of_on' : 'pill_of'), total)), dot: true, tone };
}
