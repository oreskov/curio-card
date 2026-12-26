import { createItemSource } from '../src/engine/items';

/* max_items keeps the top of the sorted list, with and without headings, groups and the limit of a hundred. */
export async function run() {
  let passed = 0, failed = 0; const messages: string[] = [];
  const eq = (name: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${name}: ${JSON.stringify(a)} is not ${JSON.stringify(b)}`); } };
  const house = (v: Record<string, number | string>): any => ({ states: Object.fromEntries(Object.entries(v).map(([k, s], i) => [`sensor.${k}`, { entity_id: `sensor.${k}`, state: String(s), attributes: { friendly_name: k, unit_of_measurement: '%' }, last_changed: new Date(1e12 + i * 1e3).toISOString(), last_updated: '' }])), entities: {}, devices: {}, areas: {}, floors: {}, labels: {}, locale: { language: 'en' } });
  const get = (cfg: any, h: any) => createItemSource(cfg)(h, ((k: string) => k) as any, 'en');
  const ids = (l: any) => l.rows.map((r: any) => (r.section ? '#' + r.label : r.id.slice(7)));
  const filter = { include: [{ conditions: [{ field: 'domain', operator: 'is', value: 'sensor' }] }] };
  const h = house({ a: 9, b: 88, c: 12, d: 24 });
  eq('top 2', ids(get({ filter, sort_by: 'state', sort_dir: 'desc', max_items: 2 }, h)), ['b', 'd']);
  eq('lowest 2', ids(get({ filter, sort_by: 'state', max_items: 2 }, h)), ['a', 'c']);
  eq('newest', ids(get({ filter, sort_by: 'last_changed', max_items: 1 }, h)), ['d']);
  eq('found, by name', ids(get({ filter, max_items: 3 }, h)), ['a', 'b', 'c']);
  eq('picked keep their order', ids(get({ entities: ['sensor.c', 'sensor.a', 'sensor.b'], max_items: 2 }, h)), ['c', 'a']);
  eq('picked first, then found', ids(get({ entities: ['sensor.d'], filter, max_items: 2 }, h)), ['d', 'a']);
  eq('no more than there are', get({ filter, max_items: 9 }, h).count, 4);
  eq('the count', get({ filter, sort_by: 'state', max_items: 2 }, h).count, 2);
  eq('a heading with nothing left goes', ids(get({ entities: [{ type: 'section', label: 'A' }, 'sensor.a', 'sensor.b', { type: 'section', label: 'B' }, 'sensor.c'], sort_by: 'state', sort_dir: 'desc', max_items: 2 }, h)), ['#A', 'b', 'a']);
  const g = get({ filter, sort_by: 'state', sort_dir: 'desc', max_items: 3, group_by: 'custom', group_rules: [{ name: 'high', conditions: [{ field: 'state', operator: 'gt', value: 50 }] }] }, h);
  eq('groups hold the top 3', g.groups!.map((x) => x.items.map((i) => i.id.slice(7))), [['b'], ['d', 'c']]);
  const big = house(Object.fromEntries(Array.from({ length: 300 }, (_, i) => ['s' + i, i])));
  eq('looks past the first hundred', ids(get({ filter, sort_by: 'state', sort_dir: 'desc', max_items: 2 }, big)), ['s299', 's298']);
  const all = get({ filter, sort_by: 'state' }, big); eq('the limit of a hundred stays', [all.count, all.limited], [100, true]);
  eq('show all', get({ filter, filter_show_all: true }, big).count, 300);
  return { passed, failed, messages };
}
