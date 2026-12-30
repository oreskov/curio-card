/* Every menu in the editor is its own, pressed in a real browser against test/page.html. What is open, and which fields
   are typed by hand, is remembered by id, so two places with the same id would open and change each other.
   Every page of the editor is filled and unfolded: the card's own presses beside a button's, an entity's beside its
   buttons', and the same entity found by a rule and in Customise.
   1. A press on a menu opens that one and no other, and a field gets only its own suggestions.
   2. What is chosen for a button lands on the button, and the card's own presses are left alone.
   3. "More fields" and "write it yourself" unfold only the action they stand in.
   Needs Playwright and Chrome. Set PLAYWRIGHT to the module's path and CHROME to the browser if they are not found. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.env.CURIO_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');

/** an action with a menu, a field to unfold and one that can be written by hand */
const run1 = { action: 'perform-action', perform_action: 'light.test', data: { flash: 'short' } };
const presses = { tap_action: run1, hold_action: run1, double_tap_action: { action: 'none' } };
const rule = [{ conditions: [{ field: 'state', operator: 'is', value: 'on' }, { field: 'attribute', attribute: 'brightness', operator: 'gt', value: '1', entity: 'light.*' }] }];
const button = { icon: 'mdi:star', ...presses, show_if: rule };
const line = { secondary_info: ['attribute'], secondary_attribute: 'brightness' };
const own = { ...presses, ...line, buttons: [button, button], color_rules: [{ ...rule[0], color: 'red', animation: 'pulse' }] };
const lights = { include: [{ conditions: [{ field: 'domain', operator: 'is', value: 'light' }] }] };
const card = { type: 'custom:curio-card', ...presses, ...line, buttons: [button, button], title: 'Lys', title_buttons: [{ type: 'all_off' }, { icon: 'mdi:star', ...presses }] };
const BLK = ['base', 'title', 'items', 'colors', 'groups', 'reveal', 'card-who', 'sep-title', 'sep-meter', 'sep-line', 'sep-buttons', 'sep-tap', 'sep-motion', 'sep-space', 'sep-who', 'wel-sky', 'wel-look', 'wel-more', 'wel-who'];
const pages: { name: string; cfg: any; st: any; least: number; press?: string }[] = [
  { name: 'taps, a button open', cfg: { ...card, entities: ['light.stue'] }, st: { _step: 'tap', _openBtn: 'card-1' }, least: 14 },
  { name: 'an entity in the list, its button open', cfg: { ...card, entities: [{ entity: 'light.stue', ...own, only_if: rule }] }, st: { _src: 'pick', _step: 'content', _openRow: '0:light.stue', _openBtn: 'r-light.stue-b-1' }, least: 20 },
  { name: 'an entity in the list and in Customise', cfg: { ...card, entities: [{ entity: 'light.stue', ...own }], customize: [{ entity: 'light.stue', ...own }] }, st: { _src: 'pick', _step: 'content', _openRow: '0:light.stue', _openCz: 'cz-0', _openBtn: 'r-light.stue-b-0' }, least: 27 },
  { name: 'a found entity and a shared entry in Customise', cfg: { ...card, filter: lights, customize: [{ entity: 'light.stue', ...own }, { entity: 'light.*', ...own }] }, st: { _src: 'rule', _step: 'content', _fd: 'light.stue', _openCz: 'cz-1', _openBtn: 'fd-light.stue-b-0' }, least: 20 },
  { name: 'a found entity, its button open', cfg: { ...card, filter: lights, customize: [{ entity: 'light.stue', ...own }] }, st: { _src: 'rule', _step: 'content', _fd: 'light.stue', _openBtn: 'fd-light.stue-b-1' }, least: 20 },
  { name: 'Customise, a button open', cfg: { ...card, filter: lights, customize: [{ entity: 'light.stue', ...own }] }, st: { _src: 'rule', _step: 'content', _openCz: 'cz-0', _openBtn: 'cz-0-b-1' }, least: 16 },
  { name: 'the buttons on the card, one with rules picked', cfg: { ...card, entities: ['vacuum.robot'], button_look: { vacuum: { vacuum_fan: { show_if: rule } } } }, st: { _step: 'tap', _openBtn: 'card-1', _blTab: 'vacuum.robot', _blSel: 'vacuum_fan' }, least: 18 },
  { name: 'look, everything unfolded', cfg: { ...card, entities: ['light.stue'], color_rules: own.color_rules, title_animation: 'pulse', group_by: 'custom', group_rules: [{ name: 'G', ...rule[0] }] }, st: { _step: 'look', _openBtn: 'tb-1' }, least: 14 },
  { name: 'separator, a button in a menu open', cfg: { type: card.type, mode: 'separator', style: 'meter', title: 'Stue', tap_action: run1, values: [{ count: 'light' }, { count: 'light' }], buttons: [button, { name: 'M', icon: 'mdi:menu', ...presses, menu: [button, button] }] }, st: { _wel: { btn: 1 } }, least: 12, press: '.mbox .wrow .wmain' },
  { name: 'Welcome, a button open', cfg: { type: card.type, mode: 'welcome', blocks: ['clock', { type: 'buttons', buttons: [button, button] }] }, st: { _wel: { open: 1, btn: 1 } }, least: 6 },
  { name: 'Welcome, a message open', cfg: { type: card.type, mode: 'welcome', blocks: [{ type: 'alert', alerts: [{ level: 'info', rules: rule, tap_action: run1, buttons: [button] }] }] }, st: { _wel: { open: 0, alert: 0, fold: 'b0', btn: 0 } }, least: 6 },
];

export async function run() {
  const messages: string[] = [];
  let passed = 0, failed = 0;
  const ok = (c: boolean, m: string) => { if (c) passed++; else { failed++; if (messages.length < 60) messages.push(m); } };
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
  try {
    const p = await b.newPage({ viewport: { width: 1100, height: 1400 } });
    p.on('pageerror', (e: Error) => ok(false, `error in the page: ${e.message}`));
    await p.route(/googleapis|gstatic/, (r: any) => r.abort());
    await p.goto(`http://localhost:${port}/test/page.html?theme=glass#ed`);
    await p.waitForFunction(() => { try { return !!(0, eval)('ed').shadowRoot && !!(0, eval)('hass'); } catch { return false; } });
    const show = (cfg: any, st: any) => p.evaluate(async ({ cfg, st, BLK }: any) => {
      const ed = (0, eval)('ed'); const h = (0, eval)('hass');
      const sel = { select: { options: ['short', 'long'] } };
      h.services = { ...h.services, light: { test: { target: {}, fields: { flash: { name: 'Flash', selector: sel }, more: { collapsed: true, fields: { deep: { name: 'Deep', selector: sel } } } } } } };
      Object.assign(ed, { _openBtn: null, _openCz: null, _openRow: null, _fd: null, _open: null, _more: {}, _wel: {} });
      ed._typedF.clear();
      (0, eval)('setEd')(JSON.parse(JSON.stringify(cfg))); ed._setBlocks(BLK); Object.assign(ed, JSON.parse(JSON.stringify(st))); ed.requestUpdate();
      await ed.updateComplete; await new Promise((r) => setTimeout(r, 60)); await ed.updateComplete;
    }, { cfg, st, BLK });

    // 1 and 3
    for (const { name, cfg, st, least, press } of pages) {
      await show(cfg, st);
      if (press) await p.evaluate(async (q: string) => { const ed = (0, eval)('ed'); ed.shadowRoot.querySelector(q)?.click(); await ed.updateComplete; }, press);
      const res = await p.evaluate(async () => {
        const ed = (0, eval)('ed'); const R = ed.shadowRoot as ShadowRoot; const out: string[] = [];
        const where = (e: Element) => { const box = e.closest('.act, .rule, .field, .tri'); return `${(box?.querySelector('.acth > span, label')?.textContent ?? e.className).trim().slice(0, 30)}`; };
        const all = <T extends Element>(q: string) => [...R.querySelectorAll<T & HTMLElement>(q)];
        const menus = all('.dd > .ddb').length; const fields = all('.dd > input').length;
        for (let i = 0; i < menus; i++) {
          const m = all('.dd > .ddb')[i]; const at = where(m); m.click(); await ed.updateComplete;
          const open = all('.dd.open');
          if (open.length !== 1 || !open[0].contains(all('.dd > .ddb')[i])) out.push(`menu ${i} (${at}) opens ${open.length} menus: ${open.map(where).join(' / ')}`);
          ed._open = null; await ed.updateComplete;
        }
        for (let i = 0; i < fields; i++) {
          const f = all<HTMLInputElement>('.dd > input')[i]; const at = f.dataset.id; f.focus(); await ed.updateComplete;
          const open = all('.dd.open'); if (open.length !== 1 || !open[0].contains(f)) out.push(`field ${i} (${at}) opens ${open.length} lists`);
          f.blur(); ed._open = null; await ed.updateComplete;
        }
        const folds = all('.act .adds button, .act .fx').length;
        for (let i = 0; i < folds; i++) {
          const b = all('.act .adds button, .act .fx')[i]; const text = () => all('.act').map((a) => [...a.querySelectorAll('button, input, textarea')].map((x) => `${x.tagName}${x.textContent}`).join());
          const acts = all('.act'); const mine = acts.indexOf(b.closest<HTMLElement>('.act')!); const was = text(); b.click(); await ed.updateComplete; const now = text();
          const moved = now.flatMap((x, k) => (x === was[k] ? [] : [k])); if (moved.length !== 1 || moved[0] !== mine) out.push(`unfolding in action ${mine} changes ${moved.join(', ') || 'none'}`);
          ed._typedF.clear(); ed.requestUpdate(); await ed.updateComplete;
        }
        return { menus, fields, folds, out };
      });
      ok(res.menus >= least, `${name}: only ${res.menus} menus are shown, ${least} expected`);
      ok(!res.out.length, `${name}: ${res.out.length} wrong of ${res.menus} menus, ${res.fields} fields and ${res.folds} to unfold. ${res.out.slice(0, 6).join('; ')}`);
      if (process.env.CURIO_VERBOSE) messages.push(`${name}: ${res.menus} menus, ${res.fields} fields, ${res.folds} to unfold`);
    }

    // 2. with the mouse, as a person does it: the menu that shows is the one that is pressed
    const choose = async (cfg: any, st: any, label: string) => {
      await show(cfg, st);
      const act = p.locator('#ed .bcard.open .bbody .act').filter({ has: p.locator('.acth > span', { hasText: new RegExp(`^${label}$`) }) }).last();
      await act.locator('.acth .ddb').click();
      await p.locator('#ed .dd.open > .menu button', { hasText: /^\s*(Åbn link|Open a link|Open link)\s*$/ }).first().click({ timeout: 1500 }).catch(() => { /* the menu went away under the pointer: nothing is chosen */ });
      return p.evaluate(() => JSON.parse(JSON.stringify((0, eval)('ed')._config)));
    };
    const t = { action: 'toggle' }; const n = { action: 'none' }; const mine = { tap_action: n, hold_action: n, double_tap_action: n };
    const plain = { type: card.type, ...mine, buttons: [{ icon: 'mdi:star', tap_action: t }] };
    for (const [label, key] of [['Tryk', 'tap_action'], ['Hold', 'hold_action'], ['Dobbelttryk', 'double_tap_action']]) {
      const same = (c: any) => ['tap_action', 'hold_action', 'double_tap_action'].every((k) => c[k]?.action === 'none');
      const a = await choose({ ...plain, entities: ['light.stue'] }, { _step: 'tap', _openBtn: 'card-0' }, label);
      ok(a.buttons[0][key]?.action === 'url' && same(a), `the card's button, ${label}: ${JSON.stringify(a)}`);
      const e = (await choose({ type: card.type, entities: [{ entity: 'light.stue', ...mine, buttons: plain.buttons }] }, { _src: 'pick', _step: 'content', _openRow: '0:light.stue', _openBtn: 'r-light.stue-b-0' }, label)).entities[0];
      ok(e.buttons[0][key]?.action === 'url' && same(e), `an entity's button, ${label}: ${JSON.stringify(e)}`);
    }

    // a button of an entry's own in Customise unfolds inside it, folds again, and comes along when the entry moves
    await show({ type: card.type, filter: lights, customize: [{ entity: 'light.*' }, { entity: 'light.stue', buttons: plain.buttons }] }, { _src: 'rule', _step: 'content' });
    const heads = () => p.evaluate(async () => { const ed = (0, eval)('ed'); await ed.updateComplete; return [...ed.shadowRoot.querySelectorAll('.blist > .bcard.open > .bhead b')].map((x: any) => x.textContent.trim()).length; });
    const press = (q: string) => p.evaluate((q: string) => { const x = (0, eval)('ed').shadowRoot.querySelectorAll('.blist > .bcard')[1].querySelector(q); x?.click(); return !!x; }, q);
    ok(await press('.bhead') && (await heads()) === 1, 'Customise: the entry opens');
    ok(await press('.bbody .bhead') && (await heads()) === 2, `Customise: its button opens inside it (${await heads()} open)`);
    ok(await press('.bbody .bhead') && (await heads()) === 1, 'Customise: the button folds, the entry stays');
    await press('.bbody .bhead'); await press(':scope > .bhead .tools button');
    ok((await heads()) === 2 && (await p.evaluate(() => { const ed = (0, eval)('ed'); return ed._config.customize[0].entity === 'light.stue' && ed._openCz === 'cz-0' && ed._openBtn === 'cz-0-b-0'; })), 'Customise: moved up, the entry and its button are still open');
  } finally { await b.close(); srv.close(); }
  return { passed, failed, messages };
}
