/* A recipe replaces what the card shows and keeps the look. This finds what belonged to the old content: changes to entities the
   new card can never show, and words about what was there. In doubt a setting stays: an extra row is better than lost work. */
import type { CardConfig, Condition, Customize, HassEntity, HomeAssistant, Rule } from '../types';
import { condComplete, condMatches, hasWild, splitList, wildRe } from '../engine/filter';
import { SECONDARY_FOR } from '../engine/secondary';
import { kindOf } from '../engine/model';
import { exactIds } from './found';

/** what an entity always is, unlike its state: only this can rule it out for good */
const FIXED = ['domain', 'device_class', 'entity_id'];
const fixed = (l?: Condition[]) => (Array.isArray(l) ? l : []).filter((c) => condComplete(c) && FIXED.includes(c.field) && !c.entity).map((c) => ({ ...c, for: undefined }));

/** could the entity match, whatever its state is? One that is gone from Home Assistant is judged by its id alone */
function could(conds: Condition[], id: string, hass: HomeAssistant) {
  const so = hass.states[id];
  return conds.every((c) => (!so && c.field === 'device_class') || condMatches(c, { id, so: so ?? ({ entity_id: id, state: '', attributes: {} } as HassEntity), hass }));
}

/** may an entry (a customize entry or a group) ever apply to something the rules can show? */
function fits(e: Pick<Customize, 'entity' | 'conditions'>, include: Rule[], hass: HomeAssistant) {
  const shown = (id: string) => include.some((r) => could(fixed(r.conditions), id, hass));
  const own = fixed(e.conditions); const all = Object.keys(hass.states);
  const parts = typeof e.entity === 'string' ? splitList(e.entity) : [];
  if (!parts.length) { const l = all.filter(shown); return !own.length || !l.length || l.some((id) => could(own, id, hass)); }
  return parts.some((p) => {
    if (!hasWild(p)) return shown(p) && could(own, p, hass);
    const re = wildRe(p); const l = all.filter((id) => re.test(id));
    // a pattern that finds nothing right now can only be judged by its type
    return l.length ? l.some((id) => shown(id) && could(own, id, hass)) : p.split('.')[0].includes('*') || shown(p);
  });
}

/** What to change besides what the recipe itself sets. include: the new card's rules, none when it starts empty.
    same: the recipe was already in use, so the words on the card are about the right thing */
export function leftovers(c: CardConfig, include: Rule[] | undefined, same: boolean, hass?: HomeAssistant): Partial<CardConfig> {
  const out: Partial<CardConfig> = {};
  if (hass && Array.isArray(c.customize)) {
    // an empty card has no rules to judge by: what names its entities goes with them, patterns and conditions stay
    const l = c.customize.filter((e) => !e || (include ? fits(e, include, hass) : !exactIds(e).length));
    if (l.length < c.customize.length) out.customize = l.length ? l : undefined;
  }
  if (hass && include && Array.isArray(c.group_rules)) {
    const l = c.group_rules.filter((g) => !g || fits({ conditions: g.conditions }, include, hass));
    if (l.length < c.group_rules.length) Object.assign(out, l.length ? { group_rules: l } : { group_rules: undefined, group_rest_label: undefined, group_rest_show: undefined });
  }
  // a line under the name made only of parts the new types don't have would be empty
  const sec = Array.isArray(c.secondary_info) ? c.secondary_info : [];
  if (hass && include && sec.length && sec.every((s) => SECONDARY_FOR[s])) {
    const kinds = new Set(Object.keys(hass.states).filter((id) => include.some((r) => could(fixed(r.conditions), id, hass))).map((id) => kindOf(id, hass.states[id]) as string));
    if (kinds.size && !sec.some((s) => SECONDARY_FOR[s]!.some((k) => kinds.has(k)))) out.secondary_info = undefined;
  }
  // a card for what is unavailable can't also hide it
  if (c.hide_unavailable && include?.length && include.every((r) => r.conditions.some((x) => x.field === 'state' && x.value === 'unavailable'))) out.hide_unavailable = undefined;
  if (same) return out;
  // words written about the old content, like the title a recipe replaces. {count} and {total} alone fit anything
  const words = (v?: string) => /\p{L}/u.test(String(v ?? '').replace(/\{(count|total)\}/g, ''));
  if (words(c.summary_text) || words(c.summary_text_one)) { out.summary_text = undefined; out.summary_text_one = undefined; }
  if (c.empty_text) out.empty_text = undefined;
  // a person's own title too; null means that person has none, and that stays
  const looks = c.looks && typeof c.looks === 'object' ? Object.entries(c.looks) : [];
  if (include && looks.some(([, l]) => l?.title)) {
    const l = looks.map(([k, v]) => { if (!v?.title) return [k, v] as const; const { title: _t, ...rest } = v; return [k, rest] as const; }).filter(([, v]) => v && Object.keys(v).length);
    out.looks = l.length ? Object.fromEntries(l) : undefined;
  }
  return out;
}
