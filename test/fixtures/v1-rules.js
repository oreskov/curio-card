/* Curio Card v1.3.0's rule engine, copied unchanged from curio-card.js (lines 1764-1984, MIT).
   The tests run the same rules through it and through v2's engine, so nothing v1 could match is lost. */
const LANG = 'en';
  const _wild = new Map();
  const wildRe = (pat) => {
    let r = _wild.get(pat);
    if (!r) {
      r = new RegExp('^' + pat.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', 'i');
      _wild.set(pat, r);
    }
    return r;
  };
  const toNum = (v) => {
    if (v === null || v === undefined || typeof v === 'boolean') return null;
    if (typeof v === 'string' && v.trim() === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const eqVal = (a, exp) => {
    if (exp.indexOf('*') >= 0) return wildRe(exp).test(String(a));
    const na = toNum(a);
    const ne = toNum(exp);
    if (na !== null && ne !== null) return na === ne;
    return String(a).toLowerCase() === exp.toLowerCase();
  };
  const splitList = (t) => t.split(',').map((x) => x.trim()).filter(Boolean);
  const lower = (v) => String(v).toLowerCase();
  const numCmp = (fn) => (vals, exp) => { const n = toNum(exp); return n !== null && vals.some((a) => { const x = toNum(a); return x !== null && fn(x, n); }); };
  const OPERATORS = [
    { id: 'is', test: (v, e) => v.some((a) => eqVal(a, e)) },
    { id: 'is_not', test: (v, e) => !v.some((a) => eqVal(a, e)) },
    { id: 'in', test: (v, e) => splitList(e).some((x) => v.some((a) => eqVal(a, x))) },
    { id: 'not_in', test: (v, e) => !splitList(e).some((x) => v.some((a) => eqVal(a, x))) },
    { id: 'contains', test: (v, e) => v.some((a) => lower(a).includes(lower(e))) },
    { id: 'not_contains', test: (v, e) => !v.some((a) => lower(a).includes(lower(e))) },
    { id: 'starts_with', test: (v, e) => v.some((a) => lower(a).startsWith(lower(e))) },
    { id: 'lt', numeric: true, test: numCmp((x, n) => x < n) },
    { id: 'gt', numeric: true, test: numCmp((x, n) => x > n) },
    { id: 'lte', numeric: true, test: numCmp((x, n) => x <= n) },
    { id: 'gte', numeric: true, test: numCmp((x, n) => x >= n) }
  ];
  const OPERATOR_BY_ID = Object.fromEntries(OPERATORS.map((o) => [o.id, o]));

  const flat = (v) => (v === undefined || v === null ? [] : Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? JSON.stringify(x) : x)) : typeof v === 'object' ? [JSON.stringify(v)] : [v]);
  const entReg = (c) => (c.hass.entities && c.hass.entities[c.id]) || null;
  const devReg = (c) => { const e = entReg(c); return e && e.device_id && c.hass.devices ? c.hass.devices[e.device_id] || null : null; };
  const areaIdOf = (c) => { const e = entReg(c); const d = devReg(c); return (e && e.area_id) || (d && d.area_id) || null; };
  const FIELDS = [
    { id: 'domain', get: (c) => [c.id.split('.')[0]] },
    { id: 'entity_id', get: (c) => [c.id] },
    { id: 'name', get: (c) => [c.so.attributes.friendly_name || c.id] },
    { id: 'state', numeric: true, get: (c) => [c.so.state] },
    { id: 'attribute', numeric: true, get: (c, cond) => (cond.attribute ? flat(c.so.attributes[cond.attribute]) : []) },
    { id: 'device_class', get: (c) => flat(c.so.attributes.device_class) },
    { id: 'area', needs: 'areas', get: (c) => { const a = areaIdOf(c); return a ? [a, c.hass.areas[a] && c.hass.areas[a].name].filter(Boolean) : []; } },
    { id: 'floor', needs: 'floors', get: (c) => { const a = areaIdOf(c); const ar = a && c.hass.areas && c.hass.areas[a]; const f = ar && ar.floor_id; return f ? [f, c.hass.floors[f] && c.hass.floors[f].name].filter(Boolean) : []; } },
    { id: 'label', needs: 'entities', get: (c) => { const e = entReg(c); const ids = (e && e.labels) || []; return ids.flatMap((l) => [l, c.hass.labels && c.hass.labels[l] && c.hass.labels[l].name].filter(Boolean)); } },
    { id: 'device', needs: 'devices', get: (c) => { const d = devReg(c); const e = entReg(c); return d ? [e.device_id, d.name_by_user, d.name].filter(Boolean) : []; } }
  ];
  const FIELD_BY_ID = Object.fromEntries(FIELDS.map((f) => [f.id, f]));

  // En betingelse kan måles på andre entiteter end elementet selv (feltet 'entity'). Tom = elementet selv.
  // 'entity' er ét id, flere adskilt med komma, eller mønstre med * (fx media_player.*). 'match' (any | all | none) siger,
  // om mindst én, alle eller ingen af dem skal passe.
  const condEntity = (c) => (c && typeof c.entity === 'string' ? c.entity.trim() : '');
  const hasWild = (t) => t.indexOf('*') >= 0;
  const _tg = new Map();
  const targetsOf = (text) => { let r = _tg.get(text); if (!r) { r = splitList(text); _tg.set(text, r); } return r; };
  const condTargets = (c) => targetsOf(condEntity(c));
  const condMode = (c) => (c && (c.match === 'all' || c.match === 'none') ? c.match : 'any');
  // Mønstre løses op mod HA's entiteter; resultatet huskes pr. tilstandsobjekt, så det kun beregnes én gang pr. opdatering.
  const _resolveMemo = new WeakMap();
  function resolveTarget(t, hass) {
    const st = hass && hass.states;
    if (!st) return [];
    if (!hasWild(t)) return st[t] ? [t] : [];
    let m = _resolveMemo.get(st);
    if (!m) { m = new Map(); _resolveMemo.set(st, m); }
    let r = m.get(t);
    if (!r) { const re = wildRe(t); r = []; for (const id in st) if (re.test(id)) r.push(id); m.set(t, r); }
    return r;
  }
  function resolveTargets(list, hass) {
    if (list.length === 1) return resolveTarget(list[0], hass);
    const seen = new Set();
    const out = [];
    for (const t of list) for (const id of resolveTarget(t, hass)) if (!seen.has(id)) { seen.add(id); out.push(id); }
    return out;
  }
  // Alle entiteter og mønstre, som betingelserne i en liste af regler peger på.
  function ruleRefs(list, into) {
    const out = into || new Set();
    if (Array.isArray(list)) for (const r of list) if (r && Array.isArray(r.conditions)) for (const c of r.conditions) for (const t of condTargets(c)) out.add(t);
    return out;
  }

  function condMatches(cond, ctx) {
    const f = FIELD_BY_ID[cond.field];
    const o = OPERATOR_BY_ID[cond.operator];
    const exp = cond.value === undefined || cond.value === null ? '' : String(cond.value).trim();
    if (!f || !o || exp === '') return false; // ufærdig betingelse passer aldrig
    const tg = condTargets(cond);
    if (!tg.length) return o.test(f.get(ctx, cond), exp);
    const ids = resolveTargets(tg, ctx.hass);
    const hit = (id) => o.test(f.get({ id, so: ctx.hass.states[id], hass: ctx.hass }, cond), exp);
    const mode = condMode(cond);
    if (mode === 'none') return !ids.some(hit);
    if (!ids.length) return false; // ingen træf: 'mindst én' og 'alle' passer ikke
    return mode === 'all' ? ids.every(hit) : ids.some(hit);
  }

  // Regler uden gyldige felter/sammenligninger eller uden betingelser ignoreres.
  function cleanRules(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const r of list) {
      const conds = r && Array.isArray(r.conditions) ? r.conditions : [];
      if (!conds.length || !conds.every((c) => c && FIELD_BY_ID[c.field] && OPERATOR_BY_ID[c.operator])) continue;
      out.push(conds);
    }
    return out;
  }

  // Sortering følger kortets sprog (dansk eller engelsk), så æ, ø, å og ä, ö havner rigtigt.
  const collators = {};
  const collator = () => collators[LANG] || (collators[LANG] = new Intl.Collator(LANG, { numeric: true, sensitivity: 'base' }));
  // Skåner HA: filterets resultat vises højst så mange gange, medmindre 'Vis alle filterresultater' er slået til.
  const FILTER_LIMIT = 100;
  const BROAD_WARN = 200;

  // Sammenligner entiteter (id'er) efter navn, ID, tilstand eller sidst ændret. Manglende entiteter sorteres på id.
  function makeComparator(hass, by) {
    const st = (id) => hass.states[id];
    const name = (id) => (st(id) ? st(id).attributes.friendly_name || id : id);
    if (by === 'entity_id') return (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    if (by === 'state') return (a, b) => { const x = st(a) ? toNum(st(a).state) : null; const y = st(b) ? toNum(st(b).state) : null; return x !== null && y !== null ? x - y : collator().compare(String(st(a) ? st(a).state : ''), String(st(b) ? st(b).state : '')); };
    if (by === 'last_changed') return (a, b) => (st(a) && st(b) ? new Date(st(a).last_changed) - new Date(st(b).last_changed) : 0);
    return (a, b) => collator().compare(name(a), name(b));
  }

  // Holder styr på, hvilke entiteter der passer, og genberegner kun det, der er ændret.
  function createFilterEngine(filter) {
    const inc = cleanRules(filter && filter.include);
    if (!inc.length) return null;
    const exc = cleanRules(filter && filter.exclude);
    const ruleHit = (conds, ctx) => conds.every((c) => condMatches(c, ctx));
    const refT = [...ruleRefs(filter && filter.include, ruleRefs(filter && filter.exclude))];
    let refKey = '';
    const cache = new Map();
    let refs = null;
    let refSt = null;
    let matched = [];
    let ver = 0;
    let memo = null;
    return {
      update(hass) {
        if (!hass || !hass.states) return false;
        let dirty = false;
        const r = [hass.entities, hass.devices, hass.areas, hass.floors, hass.labels];
        const rid = refT.length ? resolveTargets(refT, hass) : [];
        const rs = rid.map((id) => hass.states[id]);
        const rk = rid.length ? rid.join('|') : '';
        if (!refs || r.some((x, i) => x !== refs[i]) || (refSt && (rk !== refKey || rs.some((x, i) => x !== refSt[i])))) { cache.clear(); refs = r; dirty = true; }
        refSt = rs; refKey = rk;
        let seen = 0;
        for (const id in hass.states) {
          seen++;
          const so = hass.states[id];
          const c = cache.get(id);
          if (c && c.so === so) continue;
          const ctx = { id, so, hass };
          const m = inc.some((x) => ruleHit(x, ctx)) && !exc.some((x) => ruleHit(x, ctx));
          if (m || (c && c.m)) dirty = true;
          cache.set(id, { so, m });
        }
        if (cache.size !== seen) {
          for (const [id, c] of cache) if (!(id in hass.states)) { if (c.m) dirty = true; cache.delete(id); }
        }
        if (dirty) { matched = []; for (const [id, c] of cache) if (c.m) matched.push(id); ver++; }
        return dirty;
      },
      ids(hass, by, dir) {
        if (memo && memo.ver === ver && memo.by === by && memo.dir === dir) return memo.list;
        const cmp = makeComparator(hass, by);
        const list = matched.filter((id) => hass.states[id]).sort(cmp);
        if (dir === 'desc') list.reverse();
        memo = { ver, by, dir, list };
        return list;
      }
    };
  }

  // En betingelse er færdig, når feltet og sammenligningen findes, og der er en værdi.
  const condComplete = (c) => !!(c && FIELD_BY_ID[c.field] && OPERATOR_BY_ID[c.operator] && c.value !== undefined && c.value !== null && String(c.value).trim() !== '');

  // Farveregler: første regel hvis betingelser alle passer vinder. Ufærdige regler (uden værdi eller farve) ignoreres.
  const ANIMATIONS = ['pulse', 'pulse_size', 'blink', 'glow', 'spin'];
  // Varighed i sekunder pr. animation: [langsom, normal, hurtig]
  const ANIM_SECONDS = { pulse: [3, 1.8, 0.9], pulse_size: [3, 1.8, 0.9], blink: [2, 1.2, 0.6], glow: [3.2, 2, 1], spin: [4, 2, 1] };
  function createColorRules(list) {
    if (!Array.isArray(list) || !list.length) return null;
    const rules = [];
    for (const r of list) {
      const conds = r && Array.isArray(r.conditions) ? r.conditions : [];
      const anim = r && ANIMATIONS.includes(r.animation) ? r.animation : '';
      if (!r || (!r.color && !anim) || !conds.length) continue;
      if (!conds.every(condComplete)) continue;
      rules.push({ conds, color: r.color || '', affects: r.affects === 'icon' || r.affects === 'indicator' ? r.affects : 'all', animation: anim, speed: r.speed === 'slow' || r.speed === 'fast' ? r.speed : 'normal' });
    }
    if (!rules.length) return null;
    return (id, so, hass) => {
      const ctx = { id, so, hass };
      for (const r of rules) if (r.conds.every((c) => condMatches(c, ctx))) return { color: r.color, affects: r.affects, animation: r.animation, speed: r.speed };
      return null;
    };
  }

  // "Vis kun hvis": en liste af regler (ELLER mellem regler, OG mellem betingelser). Ufærdige regler ignoreres;
  // uden færdige regler er der ingen begrænsning (null).
  function createRequireFromRules(list) {
    const rules = cleanRules(list).filter((conds) => conds.every(condComplete));
    if (!rules.length) return null;
    return (id, so, hass) => { const ctx = { id, so, hass }; return rules.some((conds) => conds.every((c) => condMatches(c, ctx))); };
  }
export { condMatches, cleanRules, createFilterEngine, createColorRules, createRequireFromRules, condComplete, FIELDS, OPERATORS };
