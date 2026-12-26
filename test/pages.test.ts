/* The places a press can go to: what they are called, which are for people, and the pages of each dashboard. */
import { loadViews, pageName, pagesOf, popupsIn, popupsOf, viewsOf } from '../src/editor/pages';

export async function run() {
  let passed = 0; const messages: string[] = [];
  const eq = (name: string, got: unknown, want: unknown) => { if (JSON.stringify(got) === JSON.stringify(want)) passed++; else messages.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  let asked = 0;
  const p = (url_path: string, component_name: string, title: string | null, icon: string | null = null) => [url_path, { url_path, component_name, title, icon }];
  const h: any = {
    connection: {}, localize: (k: string) => ({ 'panel.states': 'Overblik', 'panel.config': 'Indstillinger' } as any)[k] ?? '',
    panels: Object.fromEntries([p('lovelace', 'lovelace', null), p('hus-plan', 'lovelace', 'Husplan', 'mdi:home-heart'), p('auto', 'lovelace', 'Auto'), p('config', 'config', 'config'), p('_my_redirect', 'my', null), p('notfound', 'notfound', 'notfound')]),
    callWS: async (m: any) => { asked++; if (m.url_path === 'auto') return { strategy: { type: 'x' } }; if (m.url_path === 'lovelace') throw new Error('unknown'); if (m.url_path === null) return { views: [{ title: 'Hjem' }] }; return { views: [{ title: 'Stue', path: 'stue', icon: 'mdi:sofa' }, { title: 'Kontor' }, { title: 'Elforbrug', path: 'el', subview: true }, {}] }; },
  };
  const all = pagesOf(h); const by = (u: string) => all.find((x) => x.url === u)!;
  eq('own words', [by('lovelace').name, by('config').name, by('hus-plan').name], ['Overblik', 'Indstillinger', 'Husplan']);
  eq('inner pages', all.filter((x) => x.inner).map((x) => x.url).sort(), ['_my_redirect', 'notfound']);
  eq('not asked yet', pageName(h, '/hus-plan/stue').name, '');
  await new Promise<void>((done) => { let n = 0; loadViews(h, () => { if (++n === 3) done(); }); });
  eq('pages', viewsOf('hus-plan').map((v) => [v.path, v.name, v.sub]), [['/hus-plan/stue', 'Stue', false], ['/hus-plan/1', 'Kontor', false], ['/hus-plan/el', 'Elforbrug', true], ['/hus-plan/3', '4', false]]);
  eq('the old default dashboard', viewsOf('lovelace').map((v) => v.path), ['/lovelace/0']);
  eq('a dashboard that makes itself', viewsOf('auto'), []);
  eq('named', ['/hus-plan/el', '/hus-plan/0', '/hus-plan', '/hus-plan/', '/hus-plan/stue?x=1#y', '/lovelace/0'].map((x) => pageName(h, x).name), ['Husplan › Elforbrug', 'Husplan › Stue', 'Husplan', 'Husplan', 'Husplan › Stue', 'Overblik']);
  eq('not a page', ['/hus-plan/nej', '/nej', '', undefined, 'https://x.dk/a', '#pop'].map((x) => pageName(h, x).name), ['', '', '', '', '', '']);
  const n = asked; loadViews(h, () => undefined); eq('kept for a while', asked, n);
  /* pop-ups */
  const pop = (hash: any, more: any = {}) => ({ type: 'custom:bubble-card', card_type: 'pop-up', hash, ...more });
  const deep = { sections: [{ cards: [{ type: 'vertical-stack', cards: [pop('#bad', { name: 'Bad', icon: 'mdi:shower' })] }] }], cards: [{ type: 'conditional', card: pop('kontor', { entity: 'light.kontor' }) }, pop('#stor', { name: '{{ x }}', cards: [pop('#inde', { name: 'Inde' })] }), pop('#bad', { name: 'To' }), pop('/side'), pop('[[navn]]'), pop(''), { type: 'custom:bubble-card', card_type: 'button', tap_action: { navigation_path: '#knap' } }, { type: 'custom:anden', hash: '#anden', title: 'Anden' }, { type: 'custom:anden', hash: 'abc123' }] };
  const hs: any = { ...h, connection: {}, states: { 'light.kontor': { attributes: { friendly_name: 'Kontorlys', icon: 'mdi:desk' } } }, callWS: async (m: any) => (m.url_path === 'hus-plan' ? { views: [{ title: 'Stue', path: 'stue', ...deep }, { title: 'Kontor', cards: [pop('#bad', { name: 'Andet bad' })] }] } : { views: [{ title: 'Hjem', cards: [pop('#ude', { name: 'Ude' })] }] }) };
  eq('pop-ups found', [...popupsIn(hs, deep).values()].map((x) => [x.hash, x.name, x.icon ?? '']), [['#bad', 'Bad', 'mdi:shower'], ['#kontor', 'Kontorlys', 'mdi:desk'], ['#stor', '#stor', ''], ['#inde', 'Inde', ''], ['#anden', 'Anden', '']]);
  const had = Object.getOwnPropertyDescriptor(globalThis, 'location'); const stand = (pathname: string) => Object.defineProperty(globalThis, 'location', { value: { pathname }, configurable: true, writable: true });
  stand('/hus-plan/1'); await new Promise<void>((done) => { let k = 0; loadViews(hs, () => { if (++k === 3) done(); }); });
  const of = (hash: string) => popupsOf(hs).filter((x) => x.pop.hash === hash).map((x) => [x.path, x.far]);
  eq('the page that is shown comes first and needs no page', of('#bad'), [['#bad', 0], ['/hus-plan/stue#bad', 1]]);
  eq('another dashboard', of('#ude').find((x) => String(x[0]).startsWith('/lovelace'))!, ['/lovelace/0#ude', 2]);
  eq('pop-ups named', ['#bad', '/hus-plan/stue#bad', '/hus-plan#bad', '#inde', '/hus-plan/stue#nej'].map((x) => pageName(hs, x).name), ['Andet bad', 'Bad', 'Bad', '', 'Husplan › Stue']);
  stand('/hus-plan'); eq('a dashboard without a page is its first', of('#bad'), [['#bad', 0], ['/hus-plan/1#bad', 1]]);
  if (had) Object.defineProperty(globalThis, 'location', had); else delete (globalThis as any).location;
  eq('no house', [pagesOf(undefined), pageName(undefined, '/a').name], [[], '']);
  return { passed, failed: messages.length, messages };
}
