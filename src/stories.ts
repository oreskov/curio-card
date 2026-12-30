/* Entities that tell a small story: words for each situation, and ready-made ones to begin with. */
import type { HassEntity, HomeAssistant, Rule } from './types';
import type { Translator } from './i18n';
import { fold } from './editor/search';
import { clock, createRequire, parseFor, toNum } from './engine/filter';
import { longest, ranOf, type Ran } from './runs';

/** what is said in one situation. Without when it is said whenever nothing above it fits */
export interface Tell { when?: Rule[]; text: string; /** in this situation nothing is said, and nothing below is asked */ quiet?: boolean }

export const rule = (operator: string, value: string | number, more = {}): Rule[] => [{ conditions: [{ field: 'state', operator, value, ...more }] }];
const RUNS = 'on, run, running, wash, washing, rinsing, spinning, drying, in_use, cleaning';
export const DONE = 'end, finish, finished, complete, completed, done, ready, program_ended';
const machine: (Rule[] | undefined)[] = [rule('in', RUNS), rule('in', DONE, { for: '02:00:00' }), rule('in', DONE)];
/** the words are st_<name>_1, 2 ... in the languages. The first situation that fits is told */
export const STORIES: Record<string, (Rule[] | undefined)[]> = {
  washer: machine,
  dishes: machine,
  car: [rule('lte', 20), rule('gte', 95), rule('gt', 20)],
  plant: [rule('lte', 25), rule('gte', 60)],
  bin: [undefined],
  vacuum: [rule('is', 'cleaning'), rule('is', 'returning'), rule('is', 'error')],
};
/** a plug that measures watts knows nothing of programs. The machine runs above a few watts, and is done when it has been still for a while.
    A short break in the program is not the end, and after two hours nobody needs to hear it */
export const power = (so?: HassEntity) => { const u = String(so?.attributes.unit_of_measurement ?? ''); return u === 'W' ? 1 : u === 'kW' ? 0.001 : 0; };
const POWER = new Set(['washer', 'dishes', 'car']);
function powerTells(k: string, t: Translator, w: number): Tell[] {
  if (k === 'car') return [{ when: rule('gt', 100 * w), text: t('st_car_w') }];
  const runs = t(`st_${k}_1`); const still = (time: string) => rule('lte', 5 * w, { for: time });
  return [{ when: rule('gt', 5 * w), text: runs }, { when: still('02:00:00'), text: '', quiet: true }, { when: still('00:03:00'), text: t(`st_${k}_3`) }, { text: runs }];
}
/** the words are untouched ready-made ones, so others may take their place */
export const readyMade = (l: Tell[], t: Translator) => !l.some((y) => y.text) || (l.length === 1 && /^\{(name\}: \{state|om\}: \{name)\}\.$/.test(l[0].text)) || Object.keys(STORIES).some((k) => [tellsOf(k, t), ...(POWER.has(k) ? [powerTells(k, t, 1)] : [])].some((r) => JSON.stringify(r.map((y) => y.text)) === JSON.stringify(l.map((y) => y.text))));
/** the ready-made ones that make sense for the entity */
export const storiesFor = (so?: HassEntity) => (power(so) ? [...POWER] : Object.keys(STORIES));
export function tellsOf(k: string, t: Translator, so?: HassEntity): Tell[] {
  const w = power(so); if (w && POWER.has(k)) return powerTells(k, t, w);
  // an entity that lists its own states only needs those of them that fit
  const can = Array.isArray(so?.attributes.options) ? (so!.attributes.options as unknown[]).map((x) => String(x).toLowerCase()) : undefined;
  return STORIES[k].map((when, i) => {
    const w: Rule[] | undefined = when && JSON.parse(JSON.stringify(when)); const c = w?.[0].conditions[0];
    if (c?.operator === 'in' && can) { const l = String(c.value).split(', ').filter((x) => can.includes(x)); if (l.length) c.value = l.join(', '); }
    return { ...(w ? { when: w } : {}), text: t(`st_${k}_${i + 1}`) };
  });
}

/** a moment in time: 2026-12-22T14:10:00Z, or a day without a time */
export const isTime = (so?: HassEntity) => !!so && (/^(timestamp|date)$/.test(String(so.attributes.device_class ?? '')) || /^\d{4}-\d\d-\d\d/.test(so.state));
/** which of the ready-made ones the entity looks like */
export function guessStory(so: HassEntity): string | undefined {
  const w = fold(`${so.attributes.friendly_name ?? ''} ${so.entity_id}`); const has = (...l: string[]) => l.some((x) => w.includes(fold(x)));
  const word = (...l: string[]) => l.some((x) => w.split(/[^\p{L}\p{N}]+/u).includes(fold(x)));
  if (so.entity_id.startsWith('vacuum.')) return 'vacuum';
  if (isTime(so)) return has('skrald', 'affald', 'waste', 'garbage', 'trash', 'renovation') ? 'bin' : undefined;
  if (so.attributes.unit_of_measurement === '%') {
    if (so.attributes.device_class === 'moisture' || has('jordfugt', 'soil')) return 'plant';
    return word('bil', 'bilen', 'car', 'ev', 'tesla') ? 'car' : undefined;
  }
  if (power(so) && word('bil', 'bilen', 'car', 'ev', 'tesla', 'ladeboks', 'wallbox', 'charger', 'elbil')) return 'car';
  if (toNum(so.state) !== null && !power(so)) return undefined;
  if (has('opvask', 'dishwash')) return 'dishes';
  return has('vaskemaskine', 'washing', 'washer', 'tørretumbler', 'dryer') ? 'washer' : undefined;
}

/** the situations of a machine whose plug measures watts: the first is that it runs, and the rest are about the time after */
export function machineOf(so: HassEntity | undefined, tells: Tell[]): Rule[] | undefined {
  const w = power(so); const when = tells[0]?.when; const own = (c: Rule['conditions'][number]) => c.entity === undefined && c.field === 'state';
  if (!w || !Array.isArray(when) || when.length !== 1 || when[0]?.conditions?.length !== 1) return undefined;
  const c = when[0].conditions[0]; const v = toNum(c.value as any);
  // a car that charges has nothing to say afterwards
  return own(c) && (c.operator === 'gt' || c.operator === 'gte') && !c.for && v !== null && v < 60 * w ? when : undefined;
}
export const machineRan = (hass: HomeAssistant, id: string, tells: Tell[]): Ran | undefined => { const m = machineOf(hass.states[id], tells); return m && ranOf(hass, id, m, longest(tells.map((x) => x?.when))); };
const past = new WeakMap<object, { req: ReturnType<typeof createRequire>; for: number }>();
/** after a run the time counts from the run's end, and not from the last time the number moved */
function after(hass: HomeAssistant, id: string, so: HassEntity, when: Rule[], still: number): boolean {
  return when.some((r) => {
    const key = r.conditions; let k = past.get(key);
    if (!k) { const own = (c: (typeof r.conditions)[number]) => c.entity === undefined && c.for !== undefined; past.set(key, k = { req: createRequire([{ ...r, conditions: r.conditions.map((c) => { if (!own(c)) return c; const { for: _, ...rest } = c; return rest as typeof c; }) }]), for: Math.max(0, ...r.conditions.filter(own).map((c) => parseFor(c.for) ?? 0)) }); }
    return still >= k.for && !!k.req?.({ id, so, hass });
  });
}

const made = new WeakMap<Rule[], ReturnType<typeof createRequire>>();
export function tellNow(hass: HomeAssistant, id: string, tells: Tell[]): number {
  const so = hass.states[id]; if (!so) return -1;
  // "done" is only said by a machine that really ran
  const m = tells.length > 1 ? machineOf(so, tells) : undefined;
  return tells.findIndex((x, i) => {
    if (m && i && (x?.text || x?.quiet)) {
      const end = machineRan(hass, id, tells)?.end; if (typeof end !== 'number') return false;
      return !Array.isArray(x.when) || !x.when.length || after(hass, id, so, x.when, clock.now() - end);
    }
    if (!x?.text && !x?.quiet) return false;
    if (!Array.isArray(x.when) || !x.when.length) return true;
    if (!made.has(x.when)) made.set(x.when, createRequire(x.when));
    return !!made.get(x.when)?.({ id, so, hass });
  });
}
