/* The rule editor in a real browser, against test/page.html: every kind of place that has conditions, filled with
   the test conditions and the broken ones.
   1. Opened and saved after an unrelated change, every rule comes back exactly as it was written.
   2. Opening every menu and picking what is already chosen, tapping every value and leaving it, and switching between
      words and raw values changes nothing.
   3. The same choices as before: every field, the same comparisons per field, any/all/none, and any text can be typed.
   4. Every condition is shown, and the unfinished or unknown ones say that the card skips them.
   Needs Playwright and Chrome. Set PLAYWRIGHT to the module's path and CHROME to the browser if they are not found. */
import { conditions, ODD, FIELD_IDS } from './rules-corpus';
import { opsFor } from '../src/editor/sentence';
import type { Condition } from '../src/types';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.env.CURIO_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');

export async function run() {
  const messages: string[] = [];
  let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; if (messages.length < 40) messages.push(m); } };
  let pw: any;
  try { pw = await import(process.env.PLAYWRIGHT || 'playwright'); } catch { messages.push('skipped: Playwright not found (set PLAYWRIGHT)'); return { passed, failed, messages }; }
  const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const srv = createServer(async (q, r) => {
    try { const f = join(ROOT, decodeURIComponent((q.url ?? '/').split('?')[0])); r.setHeader('content-type', types[extname(f)] ?? 'application/octet-stream'); r.end(await readFile(f)); }
    catch { r.statusCode = 404; r.end(); }
  }).listen(0);
  const port = (srv.address() as any).port;
  const chromium = pw.chromium ?? pw.default?.chromium;
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const p = await b.newPage({ viewport: { width: 1100, height: 1400 } });
  const errors: string[] = [];
  p.on('pageerror', (e: Error) => errors.push(e.message));
  await p.goto(`http://localhost:${port}/test/page.html?theme=glass#ed`);
  await p.waitForFunction(() => { try { return !!(0, eval)('ed').shadowRoot && !!(0, eval)('hass'); } catch { return false; } });

  // the test conditions, split over every place that has conditions
  const all = [...conditions()].filter((_, i) => i % 23 === 0);
  const chunks: Condition[][] = [];
  for (let i = 0; i < all.length; i += 3) chunks.push(all.slice(i, i + 3));
  const P = 'playing, paused, buffering';
  const userRules = [
    [{ field: 'entity_id', operator: 'is', value: 'sensor.*_ip' }],
    [{ field: 'domain', operator: 'is', value: 'media_player' }, { field: 'name', operator: 'contains', value: 'mass' }, { field: 'state', operator: 'in', value: P }],
    [{ field: 'state', operator: 'lt', value: '25' }], [{ field: 'attribute', attribute: 'icon', operator: 'contains', value: 'charging' }],
    [{ field: 'domain', operator: 'is', value: 'input_select' }, { field: 'state', operator: 'in', value: P, entity: 'media_player.*', match: 'any' }],
    [{ field: 'state', operator: 'is_not', value: 'docked', entity: 'vacuum.robot', match: 'any' }, { field: 'state', operator: 'is_not', value: 'unavailable' }],
  ] as Condition[][];
  const rules = (list: Condition[][]) => list.map((c) => ({ conditions: c }));
  const configs: { name: string; view: string; cfg: any; conds: number }[] = [];
  const per = 18;
  for (let k = 0; k * per < chunks.length; k++) {
    const part = chunks.slice(k * per, (k + 1) * per);
    const third = Math.ceil(part.length / 3);
    configs.push({ name: `filter ${k}`, view: 'rules', cfg: { type: 'custom:curio-card', filter: { include: rules(part.slice(0, third)), exclude: rules(part.slice(third, 2 * third)), only_if: rules(part.slice(2 * third)) } }, conds: part.flat().length });
  }
  configs.push({ name: 'filter, user rules', view: 'rules', cfg: { type: 'custom:curio-card', filter: { include: rules(userRules.slice(0, 4)), only_if: rules(userRules.slice(4, 5)) } }, conds: userRules.slice(0, 5).flat().length });
  configs.push({ name: 'filter, odd', view: 'rules', cfg: { type: 'custom:curio-card', filter: { include: [{ conditions: [{ field: 'domain', operator: 'is', value: 'light' }] }], exclude: ODD.map((c) => ({ conditions: [c] })) } }, conds: 1 + ODD.length });
  configs.push({ name: 'colour rules', view: 'colors', cfg: { type: 'custom:curio-card', entities: ['light.stue'], color_rules: [...chunks.slice(0, 20), ...ODD.map((c) => [c])].map((c, i) => ({ conditions: c, color: i % 3 ? '#ff6b5e' : 'red', animation: i % 4 === 1 ? 'pulse' : i % 7 === 2 ? 'pulse_size' : undefined, affects: i % 5 === 3 ? 'icon' : undefined })) }, conds: chunks.slice(0, 20).flat().length + ODD.length });
  configs.push({ name: 'own groups', view: 'groups', cfg: { type: 'custom:curio-card', entities: ['light.stue'], group_by: 'custom', group_rules: [...chunks.slice(20, 35), ...ODD.map((c) => [c])].map((c, i) => ({ name: `G${i}`, conditions: c })) }, conds: chunks.slice(20, 35).flat().length + ODD.length });
  configs.push({ name: 'entity Vis kun hvis and colour rules', view: 'row', cfg: { type: 'custom:curio-card', entities: [{ entity: 'light.kokken', only_if: rules([...userRules.slice(5), ...chunks.slice(35, 45)]), color_rules: chunks.slice(45, 50).map((c) => ({ conditions: c, color: '#4c9aff' })) }] }, conds: [...userRules.slice(5), ...chunks.slice(35, 50)].flat().length });
  configs.push({ name: 'customize', view: 'cz', cfg: { type: 'custom:curio-card', entities: ['light.stue'], filter: { include: [{ conditions: [{ field: 'domain', operator: 'is', value: 'light' }] }] }, customize: [{ entity: 'light.*', conditions: [...chunks[50], ODD[0], ODD[13]], icon: 'mdi:lamp' }] }, conds: 1 + chunks[50].length + 2 });
  configs.push({ name: 'button Vis kun hvis', view: 'btn', cfg: { type: 'custom:curio-card', entities: ['light.stue'], buttons: [{ icon: 'mdi:star', tap_action: { action: 'none' }, show_if: rules([...chunks.slice(51, 56), [ODD[4]]]) }] }, conds: [...chunks.slice(51, 56), [ODD[4]]].flat().length });

  for (const c of configs) {
    const res = await p.evaluate(async ({ cfg, view }: any) => {
      const w = { setEd: (0, eval)('setEd') }; const ed = (0, eval)('ed');
      w.setEd(JSON.parse(JSON.stringify(cfg)));
      const events: any[] = [];
      const on = (e: any) => events.push(e.detail.config);
      ed.addEventListener('config-changed', on);
      if (view === 'rules') { ed._src = 'rules'; ed._step = 'content'; ed._openCz = ed._czTo = 'cz-0'; ed._czTab = 'adv'; }
      else if (view === 'colors') { ed._src = 'pick'; ed._step = 'look'; ed._setBlocks(['colors']); }
      else if (view === 'groups') { ed._src = 'pick'; ed._step = 'look'; ed._setBlocks(['groups']); }
      else if (view === 'row') { ed._src = 'pick'; ed._step = 'content'; ed._openRow = '0:light.kokken'; }
      else if (view === 'cz') { ed._src = 'rules'; ed._step = 'content'; ed._openCz = ed._czTo = 'cz-0'; ed._czTab = 'adv'; }
      else if (view === 'btn') { ed._src = 'pick'; ed._step = 'tap'; ed._openBtn = 'card-0'; }
      await ed.updateComplete; await new Promise((r) => setTimeout(r, 50)); await ed.updateComplete;
      const R = ed.shadowRoot;
      const shown = R.querySelectorAll('.cond').length;
      const skips = R.querySelectorAll('.cond.skip').length;
      const notes = R.querySelectorAll('.snote').length;
      // 2. look but don't change: every menu, every value, the words switch
      const settle = async () => { await ed.updateComplete; await new Promise((r) => setTimeout(r, 0)); };
      const n0 = events.length;
      let menus = 0;
      for (let i = 0; ; i++) {
        const dd = [...R.querySelectorAll('.cond .ddb')][i] as HTMLElement | undefined;
        if (!dd) break;
        dd.click(); await settle();
        const on2 = R.querySelector('.dd.open .menu button.on') as HTMLElement | null;
        if (on2) { on2.click(); menus++; } else { ed._open = null; }
        await settle();
      }
      for (let i = 0; i < 400; i++) {
        const v = [...R.querySelectorAll('.cond button.tok.sv')][i] as HTMLElement | undefined;
        if (!v) break;
        v.click(); await settle();
        const inp = R.querySelector('.cond input.sv:not(.add)') as HTMLInputElement | null;
        if (inp) { inp.dispatchEvent(new Event('change')); inp.blur(); }
        ed._editVal = null; await settle();
      }
      for (const sw of [...R.querySelectorAll('.rawsw button')] as HTMLElement[]) { sw.click(); await settle(); }
      for (const sw of [...R.querySelectorAll('.rawsw button')].reverse() as HTMLElement[]) { sw.click(); await settle(); }
      const lookEvents = events.slice(n0);
      // 1. an unrelated change goes through the editor's own save
      ed._set({ title: 'Test' }); await settle();
      const saved = events[events.length - 1];
      ed.removeEventListener('config-changed', on);
      return { shown, skips, notes, menus, lookEvents: lookEvents.map((x: any) => JSON.stringify(x)), saved };
    }, { cfg: c.cfg, view: c.view });
    // empty lists in filter mean no rules, and the editor leaves them out
    const fl = (f: any) => (f ? Object.fromEntries(Object.entries(f).filter(([, v]) => !(Array.isArray(v) && !v.length))) : f);
    const keep = (x: any) => JSON.stringify({ filter: fl(x.filter), color_rules: x.color_rules, group_rules: x.group_rules, customize: x.customize, buttons: x.buttons, entities: x.entities });
    const expect = keep(c.cfg);
    ok(keep(res.saved) === expect, `${c.name}: saved differently\n      before ${expect.slice(0, 300)}\n      after  ${keep(res.saved).slice(0, 300)}`);
    ok(res.lookEvents.length === 0, `${c.name}: looking changed the config ${res.lookEvents.length} times: ${String(res.lookEvents[0]).slice(0, 300)}`);
    ok(res.shown >= c.conds, `${c.name}: ${res.shown} of ${c.conds} conditions shown`);
    messages.push(`${c.name}: ${c.conds} conditions, ${res.shown} shown, ${res.skips} marked as skipped, ${res.menus} menus opened`);
  }

  // 3. the same choices as before
  const ch = await p.evaluate(async (FIELDS: string[]) => {
    const w = { setEd: (0, eval)('setEd') }; const ed = (0, eval)('ed');
    w.setEd({ type: 'custom:curio-card', filter: { include: [{ conditions: [{ field: 'state', operator: 'is', value: 'on' }, { field: 'state', operator: 'is', value: 'x', entity: 'light.*', match: 'all' }] }] } });
    ed._src = 'rules'; ed._step = 'content'; await ed.updateComplete;
    const R = ed.shadowRoot;
    const opts = async (sel: string, n = 0) => { (R.querySelectorAll(sel)[n] as HTMLElement).click(); await ed.updateComplete; const l = [...R.querySelectorAll('.dd.open .menu button')].map((b: any) => b.textContent.trim()); ed._open = null; await ed.updateComplete; return l; };
    const fields = await opts('.cond .ddb.sf');
    const perField: Record<string, number> = {};
    let cfg: any;
    ed.addEventListener('config-changed', (e: any) => (cfg = e.detail.config));
    for (const f of FIELDS) {
      ed._set({ filter: { include: [{ conditions: [{ field: f, operator: 'is', value: 'x' }] }] } }); await ed.updateComplete;
      const ddbs = [...R.querySelectorAll('.cond .ddb')];
      (ddbs[1] as HTMLElement).click(); await ed.updateComplete;
      perField[f] = R.querySelectorAll('.dd.open .menu button').length; ed._open = null; await ed.updateComplete;
    }
    ed._set({ filter: { include: [{ conditions: [{ field: 'state', operator: 'is', value: 'x', entity: 'light.*', match: 'all' }] }] } }); await ed.updateComplete;
    const match = await opts('.cond .ddb.so', 0);
    // any text can be typed
    const typed = 'Æble, "mærke"*lig ⚙';
    (R.querySelector('.cond button.tok.sv') as HTMLElement).click(); await ed.updateComplete;
    const inp = R.querySelector('.cond input.sv') as HTMLInputElement; inp.value = typed; inp.dispatchEvent(new Event('change')); await ed.updateComplete;
    return { fields, perField, match, typedBack: cfg?.filter?.include?.[0]?.conditions?.[0]?.value, typed };
  }, FIELD_IDS);
  ok(ch.fields.length === FIELD_IDS.length, `fields offered: ${ch.fields.length} (${ch.fields.join(', ')})`);
  for (const f of FIELD_IDS) ok(ch.perField[f] === opsFor(f).length, `comparisons for ${f}: ${ch.perField[f]}, before ${opsFor(f).length}`);
  ok(ch.match.length === 3, `any/all/none: ${ch.match.join(', ')}`);
  ok(ch.typedBack === ch.typed, `typed value came back as ${ch.typedBack}`);
  messages.push(`choices: ${ch.fields.length} fields, comparisons ${FIELD_IDS.map((f) => ch.perField[f]).join('/')}, ${ch.match.length} ways for other entities, free text kept`);

  // 4. time, a single entity by name, the match choice coming back with a pattern, presets, Tag ud
  const nw = await p.evaluate(async () => {
    const setEd = (0, eval)('setEd'); const ed = (0, eval)('ed'); const h = (0, eval)('hass');
    const R = ed.shadowRoot; let cfg: any;
    ed.addEventListener('config-changed', (e: any) => (cfg = e.detail.config));
    const one = Object.keys(h.states).find((x: string) => x.startsWith('light.'));
    setEd({ type: 'custom:curio-card', filter: { include: [{ conditions: [{ field: 'domain', operator: 'is', value: 'light' }] }], only_if: [{ conditions: [{ field: 'state', operator: 'is', value: 'on', entity: one }] }] } });
    ed._src = 'rules'; ed._step = 'content'; await ed.updateComplete;
    const out: any = {};
    // one entity without a pattern: its name, no "at least one of"
    const only = [...R.querySelectorAll('.rules')].find((r: any) => r.querySelector('.tok.se'))!;
    out.nameShown = only.querySelector('button.tok.se')?.textContent.trim();
    out.matchHidden = !only.querySelector('.ddb.so') || ![...only.querySelectorAll('.ddb.so')].some((b: any) => /mindst|at least/.test(b.textContent));
    // tapping the name gives the field to type in, and a pattern brings the match choice back
    (only.querySelector('button.tok.se') as HTMLElement).click(); await ed.updateComplete;
    const inp = R.querySelector('input.se') as HTMLInputElement; inp.value = 'light.*'; inp.dispatchEvent(new Event('change')); await ed.updateComplete;
    out.patternSaved = cfg?.filter?.only_if?.[0]?.conditions?.[0]?.entity;
    out.matchBack = [...R.querySelectorAll('.ddb.so')].some((b: any) => /mindst|at least/.test(b.textContent));
    // the clock adds 10 min, the × on the time takes it away again
    (R.querySelector('.xs.clk') as HTMLElement).click(); await ed.updateComplete;
    out.forAdded = JSON.stringify(cfg?.filter?.include?.[0]?.conditions?.[0]?.for ?? cfg?.filter?.only_if?.[0]?.conditions?.[0]?.for);
    (R.querySelector('.chipv .cx[title]') as HTMLElement)?.click(); await ed.updateComplete;
    out.forGone = !JSON.stringify(cfg?.filter).includes('"for"');
    // a preset becomes an ordinary colour rule
    setEd({ type: 'custom:curio-card', entities: [one] }); ed._step = 'look'; ed._setBlocks(['colors']); await ed.updateComplete;
    (R.querySelector('.presets .pre') as HTMLElement).click(); await ed.updateComplete;
    out.preset = cfg?.color_rules?.length === 1 && cfg.color_rules[0].conditions.length > 0;
    return out;
  });
  ok(!!nw.nameShown && !nw.nameShown.includes('.'), `one entity is shown by its name: ${nw.nameShown}`);
  ok(nw.matchHidden, 'one entity: no "at least one of"');
  ok(nw.patternSaved === 'light.*', `typed pattern saved: ${nw.patternSaved}`);
  ok(nw.matchBack, 'a pattern brings the any/all/none choice back');
  ok(nw.forAdded === '"00:10:00"', `the clock adds 00:10:00: ${nw.forAdded}`);
  ok(nw.forGone, 'the time can be taken away');
  ok(nw.preset, 'a ready-made rule is added as a colour rule');
  messages.push('new: names for one entity, any/all/none back with a pattern, time on and off, ready-made rules');

  // 5. pressed with a real mouse: every word that opens a field keeps its list open, and left alone it is the word again
  await p.evaluate(async () => {
    const ed = (0, eval)('ed'); const w = window as any; const c = { field: 'state', operator: 'is', value: 'on' };
    ed.addEventListener('config-changed', (e: any) => (w.saved = e.detail.config)); w.saved = undefined;
    (0, eval)('setEd')({ type: 'custom:curio-card', entities: [{ entity: 'light.kokken', only_if: [{ conditions: [{ ...c, value: 'off' }, { ...c, for: '00:10:00' }, { field: 'attribute', attribute: 'friendly_name', operator: 'is', value: 'x' }] }] }] });
    ed._src = 'pick'; ed._step = 'content'; ed._openRow = '0:light.kokken'; ed._rawVals = false; ed.hass = { ...ed.hass, formatEntityAttributeName: () => 'Navn' }; await ed.updateComplete;
  });
  const R = p.locator('#ed');
  for (const [name, sel] of [['own entity', '.cond button.tok.se'], ['value', '.cond:nth-of-type(n+2) button.tok.sv:not(.sf)'], ['time', '.cond .cv'], ['attribute', '.cond button.tok.sf']]) {
    const word = R.locator(sel).last(); const text = await word.textContent(); const n = await R.locator('.cond input').count();
    await word.click(); await p.waitForTimeout(80);
    const at = await p.evaluate(() => { const r = (0, eval)('ed').shadowRoot; const i = r.activeElement; return { menu: !!i?.parentElement.querySelector(':scope > .menu'), n: r.querySelectorAll('.dd.open').length }; });
    ok(at.menu && at.n === 1, `${name}: the list opens at the field with the cursor: ${JSON.stringify(at)}`);
    await p.keyboard.press('Tab'); await p.waitForTimeout(300);
    ok(await R.locator('.cond input').count() === n && await R.locator(sel).last().textContent() === text, `${name}: left alone it is the word again`);
  }
  ok(await p.evaluate(() => (window as any).saved === undefined), 'pressing and leaving saves nothing');
  const first = () => p.evaluate(() => (window as any).saved?.entities?.[0]?.only_if?.[0]?.conditions?.[0]);
  const other = await p.evaluate(() => Object.keys((0, eval)('hass').states).find((x) => x.startsWith('light.') && x !== 'light.kokken')!);
  for (const id of [other, 'light.kokken']) {
    await R.locator('.cond button.tok.se').first().click(); await p.keyboard.type(id); await p.locator(`#ed .menu button[title="${id}"]`).click({ timeout: 4000 }); await p.waitForTimeout(300);
    ok((await first())?.entity === (id === other ? id : undefined) && (await first())?.value === 'off', `chosen ${id}: ${JSON.stringify(await first())}`);
  }
  // a few letters and then a choice from the list: only the choice is saved, with the mouse and with the arrow keys
  for (const [op, enter] of [['is', false], ['is', true], ['in', false], ['in', true]] as const) {
    await p.evaluate((op) => { const ed = (0, eval)('ed'); (0, eval)('setEd')({ type: 'custom:curio-card', filter: { include: [{ conditions: [{ field: 'domain', operator: op, value: 'light' }] }] } }); ed._src = 'rules'; ed._step = 'content'; ed._openRow = null; return ed.updateComplete; }, op);
    await R.locator(op === 'is' ? '.cond button.tok.sv' : '.cond input.sv.add').first().click(); await p.keyboard.press('Control+A'); await p.keyboard.type('switc'); await p.waitForTimeout(80);
    if (enter) { await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); } else await p.locator('#ed .menu button[title="switch"]').click({ timeout: 4000 });
    await p.keyboard.press('Tab'); await p.waitForTimeout(300);
    const v = await p.evaluate(() => (window as any).saved?.filter?.include?.[0]?.conditions?.[0]?.value);
    ok(v === (op === 'is' ? 'switch' : 'light, switch'), `${op}, ${enter ? 'keys' : 'mouse'}: searched and chosen gives ${JSON.stringify(v)}`);
  }
  ok(!errors.length, `page errors: ${errors.slice(0, 3).join(' | ')}`);
  await b.close(); srv.close();
  return { passed, failed, messages };
}
