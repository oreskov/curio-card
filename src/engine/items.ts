import type { CardConfig, ColorRule, Customize, EntityRow, HomeAssistant, Item, SectionItem, SectionRow } from '../types';
import { fill, type Translator } from '../i18n';
import { cssColor } from './color';
import { areaIdOf, areaName, condComplete, condMatches, createColorRules, createFilterEngine, createRequire, toNum, wildRe } from './filter';
import { buttonsForMe, limited as isLimited, limits } from '../personal-card';
import { sees, type Viewer } from '../viewer';
import { applyColorRule, buildItem, deviceName, kindOf, stateText } from './model';

export const FILTER_LIMIT = 100;

export interface Group { key: string; label: string; items: Item[]; color?: string; icon?: string }
export interface ItemList { rows: (Item | SectionItem)[]; groups?: Group[]; count: number; limited: boolean }

/** does a customize entry apply to this entity? */
export function customizeMatches(c: Customize, id: string, hass: HomeAssistant) {
  if (c.entity && !c.entity.split(',').map((x) => x.trim()).filter(Boolean).some((p) => wildRe(p).test(id))) return false;
  const conds = (c.conditions ?? []).filter(condComplete);
  if (conds.length) {
    const so = hass.states[id];
    if (!so || !conds.every((x) => condMatches(x, { id, so, hass }))) return false;
  }
  return !!c.entity || conds.length > 0;
}

const ruleCache = new WeakMap<ColorRule[], ReturnType<typeof createColorRules>>();
const ownColors = (list?: ColorRule[]) => {
  if (!Array.isArray(list) || !list.length) return null;
  if (!ruleCache.has(list)) ruleCache.set(list, createColorRules(list));
  return ruleCache.get(list) ?? null;
};

const isSection = (r: unknown): r is SectionRow => !!r && typeof r === 'object' && !(r as any).entity && ((r as any).type === 'section' || (r as any).type === 'divider');

/** may this person see the entity? Everything that says who must say yes: the customize entries that match it, and the group it
    is in. Undefined when nobody is left out of anything */
function createSees(cfg: CardConfig, me?: Viewer) {
  if (!me || !limits(cfg).length) return undefined;
  const custom = (cfg.customize ?? []).filter(isLimited).filter((c) => !sees(c, me));
  const gb = cfg.group_by ?? 'none';
  const look = cfg.group_look?.[gb];
  const rules = gb === 'custom' ? groupRules(cfg) : [];
  const groups = gb !== 'none' && (rules.some((r) => isLimited(r.g)) || Object.values(look ?? {}).some(isLimited));
  return (id: string, hass: HomeAssistant, t: Translator) => {
    if (custom.some((c) => customizeMatches(c, id, hass))) return false;
    if (!groups) return true;
    const so = hass.states[id];
    if (gb === 'custom') {
      const hit = so ? rules.find((x) => x.conds.every((c) => condMatches(c, { id, so, hass }))) : undefined;
      return sees(hit?.g ?? look?.['~'] ?? {}, me);
    }
    return sees(look?.[groupOf({ id, domain: id.split('.')[0], so }, gb, hass, t)[0]] ?? {}, me);
  };
}
/** your own groups that are ready to use, with their place in the list */
const groupRules = (cfg: CardConfig) => (cfg.group_rules ?? []).map((g, i) => ({ g, i, conds: Array.isArray(g?.conditions) ? g.conditions : [] })).filter((r) => r.conds.length && r.conds.every(condComplete));

/** Builds the list once per config; update(hass) returns the current list. me: the person who looks, when it matters */
export function createItemSource(cfg: CardConfig, me?: Viewer) {
  const maySee = createSees(cfg, me);
  const engine = createFilterEngine(cfg.filter);
  const req = createRequire(cfg.filter?.only_if);
  const colors = createColorRules(cfg.color_rules);
  const ownReq = new Map<EntityRow, ReturnType<typeof createRequire>>();

  return (hass: HomeAssistant, t: Translator, lang: string): ItemList => {
    const manual = (cfg.entities ?? []).map((r) => (typeof r === 'string' ? { entity: r } : r));
    const have = new Set(manual.filter((r): r is EntityRow => !isSection(r) && !!(r as EntityRow).entity).map((r) => r.entity));
    let found = engine ? engine.update(hass).filter((id) => !have.has(id)) : [];
    if (maySee) found = found.filter((id) => maySee(id, hass, t));
    // the largest or the newest few are looked for among all that match, not among the first hundred
    const top = !!cfg.sort_by && cfg.sort_by !== 'none' && !!cfg.max_items && cfg.max_items <= FILTER_LIMIT;
    const limited = !cfg.filter_show_all && !top && found.length > FILTER_LIMIT;
    if (limited) found = found.slice(0, FILTER_LIMIT);
    const rows: (EntityRow | SectionRow)[] = [...manual, ...found.map((id) => ({ entity: id }))];

    let out: (Item | SectionItem)[] = [];
    const seen = new Map<string, number>();
    let count = 0;
    // a heading that isn't for this person takes what is under it along, also what the rules find when it stands under it
    let off = false;
    const flat = (cfg.group_by ?? 'none') === 'none';
    rows.forEach((r, i) => {
      if (maySee) {
        if (isSection(r) && r.type !== 'divider') off = !sees(r, me!);
        if (off && (flat || i < manual.length)) return;
        if (!isSection(r) && r?.entity && (!sees(r, me!) || (i < manual.length && !maySee(r.entity, hass, t)))) return;
      }
      if (isSection(r)) { out.push({ key: '#' + i, section: true, label: r.label, divider: r.type === 'divider' }); return; }
      const row = r as EntityRow;
      if (!row?.entity) return;
      const so = hass.states[row.entity];
      const ctx = so ? { id: row.entity, so, hass } : null;
      let test = req;
      if (Array.isArray(row.only_if)) {
        if (!ownReq.has(row)) ownReq.set(row, createRequire(row.only_if));
        test = ownReq.get(row)!;
      }
      if (test && ctx && !test(ctx)) return;
      const n = (seen.get(row.entity) ?? 0) + 1;
      seen.set(row.entity, n);
      // customize entries in order, then the entity's own settings
      let eff: EntityRow = row;
      if (cfg.customize?.length) {
        const hits = cfg.customize.filter((c) => c && customizeMatches(c, row.entity, hass));
        if (hits.length) {
          eff = Object.assign({}, ...hits.map(({ entity: _e, conditions: _c, for: _f, not_for: _n, ...o }) => o), row) as EntityRow;
          const own = [...hits.flatMap((h) => h.color_rules ?? []), ...(row.color_rules ?? [])];
          if (own.length && (row.color_rules?.length ?? 0) !== own.length) eff.color_rules = own;
        }
      }
      if (maySee && so) eff = buttonsForMe(cfg, eff, kindOf(row.entity, so), me!, hass);
      let item = buildItem(hass, eff, `${row.entity}#${n}`, cfg, t, lang);
      const mine = ownColors(eff.color_rules);
      item = mine && mine({ id: item.id, so: item.so!, hass }) && item.so ? applyColorRule(item, mine, hass) : applyColorRule(item, colors, hass);
      if (cfg.only_active && !item.active && !item.attention) return;
      if (cfg.hide_unavailable && item.unavailable) return;
      count++;
      out.push(item);
    });

    // sort within each block between sections (manual order is kept unless a sort is chosen)
    const by = cfg.sort_by ?? (engine ? 'name' : 'none');
    if (by !== 'none') {
      const coll = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' });
      const sign = cfg.sort_dir === 'desc' ? -1 : 1;
      const cmp = (a: Item, b: Item) => {
        if (by === 'state') {
          const x = a.num ?? toNum(a.so?.state), y = b.num ?? toNum(b.so?.state);
          if (x !== null && x !== undefined && y !== null && y !== undefined) return x - y;
          return coll.compare(a.value, b.value);
        }
        if (by === 'last_changed') return Date.parse(b.so?.last_changed ?? '') - Date.parse(a.so?.last_changed ?? '');
        if (by === 'entity_id') return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
        return coll.compare(a.name, b.name);
      };
      let start = 0;
      for (let i = 0; i <= out.length; i++) {
        if (i === out.length || (out[i] as SectionItem).section) {
          const blk = out.slice(start, i) as Item[];
          // manual entities keep their place unless they come from the filter or sorting was asked for
          if (cfg.sort_by || blk.every((x) => !have.has(x.id))) blk.sort((a, b) => sign * cmp(a, b));
          else {
            const fromFilter = blk.filter((x) => !have.has(x.id)).sort((a, b) => sign * cmp(a, b));
            const kept = blk.filter((x) => have.has(x.id));
            blk.splice(0, blk.length, ...kept, ...fromFilter);
          }
          out.splice(start, blk.length, ...blk);
          start = i + 1;
        }
      }
    }

    // max_items cuts the sorted list, so what is kept is the top of it
    if (cfg.max_items && count > cfg.max_items) {
      const max = cfg.max_items; let n = 0;
      out = out.filter((r) => (r as SectionItem).section || ++n <= max);
      count = max;
    }

    // drop sections with nothing after them
    const clean = out.filter((r, i) => {
      if (!(r as SectionItem).section) return true;
      for (let j = i + 1; j < out.length; j++) { if (!(out[j] as SectionItem).section) return true; if (!(out[j] as SectionItem).divider) return false; }
      return false;
    });

    const gb = cfg.group_by ?? 'none';
    tellApart(clean, cfg, gb, hass);
    if (gb === 'none') return { rows: clean, count, limited };
    const groups = new Map<string, Group>();
    if (gb === 'custom') {
      // your own groups, in your order; an item goes in the first that matches, the rest last
      const rules = groupRules(cfg);
      for (const r of rules) groups.set(`g${r.i}`, { key: `g${r.i}`, label: r.g.name || fill(t('grp_n'), r.i + 1), items: [], color: r.g.color ? cssColor(r.g.color) : undefined });
      const rest: Group = { key: '~', label: cfg.group_rest_label || t('other'), items: [] };
      for (const r of clean) {
        if ((r as SectionItem).section) continue;
        const it = r as Item;
        const ctx = it.so ? { id: it.id, so: it.so, hass } : null;
        const hit = ctx ? rules.find((x) => x.conds.every((c) => condMatches(c, ctx))) : undefined;
        if (hit) groups.get(`g${hit.i}`)!.items.push(it);
        else if (cfg.group_rest_show !== false) rest.items.push(it);
      }
      const list = [...groups.values(), rest].filter((g) => g.items.length);
      // what isn't shown is left out of the rows too, so counts, the summary and Sluk alt never act on it
      if (cfg.group_rest_show === false) return dropUnshown(clean, list, count, limited);
      return { rows: clean, groups: list, count, limited };
    }
    for (const r of clean) {
      if ((r as SectionItem).section) continue;
      const it = r as Item;
      const [key, label] = groupOf(it, gb, hass, t);
      if (!groups.has(key)) groups.set(key, { key, label, items: [] });
      groups.get(key)!.items.push(it);
    }
    const coll = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' });
    const look = cfg.group_look?.[gb];
    let hid = false;
    if (look) for (const g of groups.values()) {
      const l = look[g.key];
      if (!l) continue;
      if (l.hidden) { groups.delete(g.key); hid = true; continue; }
      if (l.name?.trim()) g.label = l.name.trim();
      if (l.icon) g.icon = l.icon;
    }
    const list = sortGroups([...groups.values()], cfg.group_order?.[gb], coll);
    return hid ? dropUnshown(clean, list, count, limited) : { rows: clean, groups: list, count, limited };
  };
}

/* Entities on the card with the same name can't be told apart (three speakers all called "Nest Højtaler"). Their room is
   added to the name, "Nest Højtaler · Køkken", but only where the card doesn't already say it: not when it groups by room,
   not when the line under the name shows the room, and never for a name the person set. Same room or no room: unchanged. */
function tellApart(rows: (Item | SectionItem)[], cfg: CardConfig, gb: string, hass: HomeAssistant) {
  roomsApart(rows, hass);
  if (gb === 'area') return;
  const same = new Map<string, Item[]>();
  for (const r of rows) {
    const it = r as Item;
    if ((r as SectionItem).section || it.row.name || it.byRoom) continue;
    const k = it.name.trim().toLowerCase();
    same.set(k, [...(same.get(k) ?? []), it]);
  }
  const chips = (cfg.layout ?? 'tiles') === 'chips';
  for (const list of same.values()) {
    if (list.length < 2) continue;
    const rooms = list.map((it) => areaName(hass, it.id));
    if (new Set(rooms).size < 2) continue;
    list.forEach((it, i) => {
      const a = rooms[i];
      if (!a || it.name.endsWith(` · ${a}`)) return;
      if (!chips && it.sub && it.sub.split(' · ').includes(a)) return;
      it.name = `${it.name} · ${a}`;
    });
  }
}

/* Named after their room, two in the same room would both be "Køkken". They get what tells them apart: "Køkken · Loftlampe" and
   "Køkken · Højttaler", from their own name or else their device's. One that is alone in its room is just the room. */
function roomsApart(rows: (Item | SectionItem)[], hass: HomeAssistant) {
  const same = new Map<string, Item[]>();
  for (const r of rows) if ((r as Item).byRoom) same.set((r as Item).name, [...(same.get((r as Item).name) ?? []), r as Item]);
  for (const [room, list] of same) {
    // the same entity twice on the card is the same name twice
    if (new Set(list.map((it) => it.id)).size < 2) continue;
    const own = list.map((it) => pastRoom(String(it.so?.attributes.friendly_name ?? it.id), room));
    const dev = list.map((it) => pastRoom(deviceName(hass, it.id) ?? '', room));
    const best = new Set(own).size < list.length && new Set(dev).size > new Set(own).size ? dev : own;
    list.forEach((it, i) => { if (best[i]) it.name = `${room} · ${best[i]}`; });
  }
}
/** a name without the room in front: "Køkken Højttaler" in Køkken is "Højttaler" */
export function pastRoom(name: string, room: string) {
  if (!name.toLowerCase().startsWith(room.toLowerCase())) return name;
  const rest = name.slice(room.length);
  if (rest && !/^[\s\-–—:·|/_,]/.test(rest)) return name;
  const own = rest.replace(/^[\s\-–—:·|/_,]+/, '').trim();
  return own.charAt(0).toLocaleUpperCase() + own.slice(1);
}

/** keep only the rows that a shown group holds */
function dropUnshown(rows: (Item | SectionItem)[], list: Group[], count: number, limited: boolean): ItemList {
  const keep = new Set<Item>(list.flatMap((g) => g.items));
  const r = rows.filter((x) => (x as SectionItem).section || keep.has(x as Item));
  return { rows: r, groups: list, count: count - (rows.length - r.length), limited };
}

/** groups in your order first, then by name; Other always last */
export function sortGroups<G extends { key: string; label: string }>(list: G[], order: string[] | undefined, coll: Intl.Collator): G[] {
  const at = (k: string) => { const i = order?.indexOf(k) ?? -1; return i < 0 ? Infinity : i; };
  return list.sort((a, b) => (a.key === '~' ? 1 : b.key === '~' ? -1 : at(a.key) - at(b.key) || coll.compare(a.label, b.label)));
}

/** a group's Home Assistant name from its key, for a group that has nothing in it right now */
export function groupLabel(gb: string, key: string, hass: HomeAssistant, t: Translator): string {
  if (key === '~') return t('other');
  switch (gb) {
    case 'area': return hass.areas?.[key]?.name ?? key;
    case 'floor': return hass.floors?.[key]?.name ?? key;
    case 'device': { const d = hass.devices?.[key]; return d?.name_by_user || d?.name || key; }
    case 'domain': return t('domain_' + key, key);
    case 'device_class': return t('class_' + key, key);
    case 'state': return key;
  }
  return key;
}

export function groupOf(it: Pick<Item, 'id' | 'domain' | 'so'>, gb: string, hass: HomeAssistant, t: Translator): [string, string] {
  const other: [string, string] = ['~', t('other')];
  switch (gb) {
    case 'area': {
      const a = areaIdOf(hass, it.id);
      return a ? [a, hass.areas?.[a]?.name ?? a] : other;
    }
    case 'floor': {
      const a = areaIdOf(hass, it.id);
      const f = a ? hass.areas?.[a]?.floor_id : null;
      return f ? [f, hass.floors?.[f]?.name ?? f] : other;
    }
    case 'device': {
      const d = hass.entities?.[it.id]?.device_id;
      const dev = d ? hass.devices?.[d] : undefined;
      return d ? [d, dev?.name_by_user || dev?.name || d] : other;
    }
    case 'domain': return [it.domain, t('domain_' + it.domain, it.domain)];
    case 'device_class': {
      const dc = it.so?.attributes.device_class;
      return dc ? [dc, t('class_' + dc, dc)] : other;
    }
    case 'state': return [it.so?.state ?? '~', stateText(hass, it.so) || t('other')];
  }
  return other;
}
