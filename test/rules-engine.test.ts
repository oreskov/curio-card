/* The rule engine against v1's: every field, every operator, every value, on the entity itself and on other
   entities with any/all/none, plus broken conditions. Each one must give the same answer for every entity in the
   test home. Then whole rules: several AND, several OR, Undtagen, Vis kun hvis, colour rules. */
// @ts-ignore: plain JavaScript copied from v1
import * as v1 from './fixtures/v1-rules.js';
import { condMatches, cleanRules, createFilterEngine, createColorRules, createRequire, FIELDS, OPERATORS } from '../src/engine/filter';
import { conditions, makeHass, ODD, FIELD_IDS, OPERATOR_IDS } from './rules-corpus';
import type { Condition, Rule } from '../src/types';

export async function run() {
  const messages: string[] = [];
  let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; if (messages.length < 40) messages.push(m); } };
  const hass = makeHass();
  const ids = Object.keys(hass.states);
  const ctx = (id: string) => ({ id, so: hass.states[id], hass });

  // the same fields and operators as v1, no fewer
  ok(JSON.stringify(FIELDS.map((f) => f.id)) === JSON.stringify(v1.FIELDS.map((f: any) => f.id)), 'fields differ from v1');
  ok(JSON.stringify(OPERATORS.map((o) => o.id)) === JSON.stringify(v1.OPERATORS.map((o: any) => o.id)), 'operators differ from v1');
  ok(FIELD_IDS.length === FIELDS.length && OPERATOR_IDS.length === OPERATORS.length, 'corpus does not cover every field and operator');

  // one condition at a time
  let n = 0, hits = 0;
  for (const c of [...conditions(), ...ODD]) {
    n++;
    for (const id of ids) {
      let a: boolean, b: boolean;
      try { a = v1.condMatches(c, ctx(id)); } catch { a = false; }
      try { b = condMatches(c, ctx(id)); } catch (e) { ok(false, `v2 throws on ${JSON.stringify(c)}: ${e}`); continue; }
      if (b) hits++;
      ok(a === b, `${JSON.stringify(c).slice(0, 160)} on ${id}: v1 ${a}, v2 ${b}`);
    }
  }
  messages.push(`${n} conditions × ${ids.length} entities compared with v1 (${hits} matches)`);

  // whole rules, built from a fixed sample so the run is the same every time
  const pool = [...conditions()].filter((_, i) => i % 97 === 0);
  const pick = (seed: number, k: number): Condition[] => Array.from({ length: k }, (_, j) => pool[(seed * 31 + j * 17) % pool.length]);
  const lists: Rule[][] = [];
  for (let seed = 0; seed < 400; seed++) lists.push(Array.from({ length: 1 + (seed % 3) }, (_, r) => ({ conditions: pick(seed + r * 7, 1 + ((seed + r) % 4)) })));
  let rulesSame = 0;
  for (let i = 0; i < lists.length; i++) {
    const inc = lists[i], exc = lists[(i * 7 + 3) % lists.length].slice(0, 1);
    for (const filter of [{ include: inc }, { include: inc, exclude: exc }]) {
      const e1 = v1.createFilterEngine(filter), e2 = createFilterEngine(filter);
      let r1: string[] = [];
      if (e1) { e1.update(hass); r1 = e1.ids(hass, 'entity_id', 'asc'); }
      const r2 = e2 ? [...e2.update(hass)].sort() : [];
      const same = JSON.stringify([...r1].sort()) === JSON.stringify(r2);
      if (same) rulesSame++;
      ok(same, `filter ${JSON.stringify(filter).slice(0, 200)}: v1 ${r1.length}, v2 ${r2.length}`);
    }
    const q1 = v1.createRequireFromRules(inc), q2 = createRequire(inc);
    for (const id of ids) ok(!!(q1 ? q1(id, hass.states[id], hass) : true) === !!(q2 ? q2(ctx(id)) : true), `only_if ${JSON.stringify(inc).slice(0, 160)} on ${id}`);
    const cr = inc.map((r, k) => ({ ...r, color: k ? '#00f' : '#f00', animation: k === 2 ? 'spin' : undefined }));
    const c1 = v1.createColorRules(cr), c2 = createColorRules(cr as any);
    for (const id of ids) ok((c1 ? c1(id, hass.states[id], hass)?.color ?? null : null) === (c2 ? c2(ctx(id))?.color ?? null : null), `color_rules ${JSON.stringify(cr).slice(0, 160)} on ${id}`);
  }
  messages.push(`${lists.length * 2} filters, ${lists.length} Vis kun hvis lists and ${lists.length} colour rule lists compared with v1 (${rulesSame} filters equal)`);

  // A rule with an unfinished or unknown condition. Known difference from v1 (kept on purpose):
  // v1 ignored the whole rule, v2 skips only that condition, so the rule works as if it were not there.
  // The editor marks such a condition as skipped. Pinned here so it never changes by accident.
  let known = 0;
  const base = [{ conditions: [{ field: 'domain', operator: 'is', value: 'light' } as Condition] }];
  const e0 = createFilterEngine({ include: base }); const r0 = e0 ? e0.update(hass) : [];
  for (const bad of ODD.slice(0, 7)) {
    const rule = [{ conditions: [base[0].conditions[0], bad] }];
    const e1 = v1.createFilterEngine({ include: rule }), e2 = createFilterEngine({ include: rule });
    let r1: string[] = []; if (e1) { e1.update(hass); r1 = e1.ids(hass, 'entity_id', 'asc'); }
    const r2 = e2 ? e2.update(hass) : [];
    const skips = cleanRules(rule)[0]?.length === 1; // v2 drops it
    if (skips) ok(JSON.stringify([...r2].sort()) === JSON.stringify([...r0].sort()), `v2 skips ${JSON.stringify(bad)}: finds ${r2.length}, without it ${r0.length}`);
    else ok(r1.length === r2.length, `${JSON.stringify(bad)} kept: v1 finds ${r1.length}, v2 finds ${r2.length}`);
    if (r1.length !== r2.length) known++;
  }
  messages.push(`known difference from v1: ${known} of 7 unfinished/unknown conditions (v1 ignores the whole rule, v2 skips the condition)`);
  ok(cleanRules([{ conditions: ODD }]).length <= 1, 'cleanRules');
  return { passed, failed, messages };
}
