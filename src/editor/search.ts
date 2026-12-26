/* One search for every picker in the editor: icons, entities, actions and the suggestion boxes.
   Words may come in any order and in Danish; æ, ø and å match ae, oe and aa; a small typo is forgiven
   when nothing matches exactly. */

export const fold = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/å/g, 'a').replace(/aa/g, 'a').replace(/oe/g, 'o');

export const SYN: Record<string, string> = {
  /* things */
  lys: 'lightbulb lamp light', lampe: 'lamp lightbulb', pære: 'lightbulb', loft: 'ceiling', støvsuger: 'vacuum robot-vacuum', robot: 'robot',
  dør: 'door', vindue: 'window', gardin: 'curtains blinds', rullegardin: 'roller-shade blinds', persienne: 'blinds', port: 'garage gate',
  garage: 'garage', lås: 'lock', nøgle: 'key', alarm: 'alarm shield', varme: 'heat radiator fire', radiator: 'radiator', termostat: 'thermostat',
  temperatur: 'thermometer', fugt: 'water-percent humidity', luft: 'air', ventilator: 'fan', blæser: 'fan', vand: 'water', regn: 'rain weather-rainy',
  sol: 'sun weather-sunny', sky: 'cloud weather-cloudy', vejr: 'weather', sne: 'snow', vind: 'wind weather-windy', strøm: 'flash power lightning-bolt',
  energi: 'flash lightning-bolt meter', batteri: 'battery', oplader: 'charger battery-charging', stik: 'power-plug power-socket', kontakt: 'toggle-switch light-switch',
  tv: 'television', fjernsyn: 'television', musik: 'music', højttaler: 'speaker', afspil: 'play', pause: 'pause', stop: 'stop', næste: 'skip-next', forrige: 'skip-previous',
  lydstyrke: 'volume', kamera: 'camera cctv', billede: 'image', kort: 'map floor-plan', rum: 'floor-plan door', stue: 'sofa', sofa: 'sofa', køkken: 'stove fridge silverware',
  soveværelse: 'bed', seng: 'bed', bad: 'shower bathtub', badeværelse: 'shower toilet', toilet: 'toilet', kontor: 'desk monitor', have: 'flower tree grass', græs: 'grass',
  plæneklipper: 'robot-mower mower', vaskemaskine: 'washing-machine', tørretumbler: 'tumble-dryer', opvaskemaskine: 'dishwasher', ovn: 'stove oven', køleskab: 'fridge',
  kaffe: 'coffee', bil: 'car', cykel: 'bicycle', person: 'account human', hjem: 'home house', hus: 'home house', ude: 'exit-run walk', væk: 'exit-run',
  bevægelse: 'motion run', røg: 'smoke smoke-detector', tid: 'clock timer', ur: 'clock', kalender: 'calendar', klokke: 'bell', ringeklokke: 'doorbell bell',
  hjerte: 'heart', stjerne: 'star', mop: 'mop', moppe: 'mop', sug: 'fan vacuum', vifte: 'fan', telefon: 'cellphone phone', computer: 'monitor laptop',
  netværk: 'wifi network router', signal: 'signal wifi', sikkerhed: 'shield', scene: 'palette movie', film: 'movie', spil: 'gamepad controller',
  rengør: 'broom vacuum spray', kost: 'broom', børste: 'brush', filter: 'air-filter filter', pumpe: 'pump', pool: 'pool', tænd: 'power', sluk: 'power-off',
};
/* doing: Danish verbs find the English names of actions; words both lists have get both meanings */
const ACT: Record<string, string> = {
  slukke: 'turn_off off', sluk: 'turn_off off', taend: 'turn_on on', tænde: 'turn_on on', skift: 'toggle', skifte: 'toggle', vend: 'toggle',
  start: 'start turn_on', stop: 'stop', genstart: 'restart reload', opdater: 'reload update refresh', genindlaes: 'reload', åbn: 'open', åben: 'open', luk: 'close',
  hæv: 'increase up raise', saenk: 'decrease down lower', sænk: 'decrease down lower', op: 'up increase', ned: 'down decrease', hent: 'get fetch', send: 'send notify',
  besked: 'notify message notification', meddelelse: 'notify notification', tal: 'speak tts say', sig: 'speak say tts', vælg: 'select', indstil: 'set', saet: 'set', sæt: 'set',
  lys: 'light lightbulb lamp', lampe: 'light lamp', farve: 'color colour hs rgb', varme: 'climate heat thermostat radiator', temperatur: 'temperature thermometer climate',
  støvsuger: 'vacuum robot-vacuum', stoevsuger: 'vacuum robot-vacuum', gardin: 'cover blinds curtains', gardiner: 'cover blinds', rullegardin: 'cover roller-shade blinds', port: 'cover garage gate',
  lås: 'lock', laas: 'lock', dør: 'door', vindue: 'window', alarm: 'alarm alarm_control_panel siren', afspiller: 'media_player speaker', højtaler: 'speaker media_player',
  knap: 'button press', tryk: 'press button', automatisering: 'automation', automation: 'automation', scene: 'scene', script: 'script', notifikation: 'notify notification',
  aktiver: 'enable turn_on activate', deaktiver: 'disable turn_off', udløs: 'trigger', koer: 'run turn_on trigger', kør: 'run turn_on trigger',
};

for (const [k, v] of Object.entries(ACT)) SYN[k] = SYN[k] ? `${SYN[k]} ${v}` : v;

const SYN_F: [string, string[]][] = Object.entries(SYN).map(([k, v]) => [fold(k), v.split(' ').map(fold)]);

/** what a word can mean: itself, and the English words of a Danish one */
export function alts(w: string, loose = false): string[] {
  if (w.length < 2) return [w];
  return [w, ...SYN_F.filter(([k]) => k.startsWith(w) || (w.length > 3 && w.startsWith(k)) || (loose && w.length > 3 && near(k, w))).flatMap(([, v]) => v)];
}

/** the fields of one thing to find, already folded: its name, its id, and anything else that describes it */
export interface Hay { n: string; id?: string; x?: string }

const starts = (s: string, w: string) => { if (s.startsWith(w)) return 2; const i = s.indexOf(w); if (i < 0) return 0; return ' -_.:/'.includes(s[i - 1]) ? 1.5 : 1; };

/** one typo: a letter too many, too few, wrong or swapped */
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return true;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
const tokens = (s: string) => s.split(/[\s\-_.:/,()]+/).filter(Boolean);
function fuzzy(h: Hay, w: string) {
  if (w.length < 4) return false;
  for (const t of [...tokens(h.n), ...tokens(h.id ?? '')]) if (near(t, w) || (t.length > w.length && near(t.slice(0, w.length), w))) return true;
  return false;
}

/** how well one thing matches the words, 0 when it does not */
function score(h: Hay, words: string[][], loose: boolean) {
  let s = 0;
  for (const alt of words) {
    let best = 0;
    for (const w of alt) {
      const own = w === alt[0] ? 1 : 0.8;
      const n = starts(h.n, w);
      if (n) { best = Math.max(best, (n === 2 ? 6 : n === 1.5 ? 4 : 3) * own); continue; }
      const i = h.id ? starts(h.id, w) : 0;
      if (i) { best = Math.max(best, (i >= 1.5 ? 3 : 2) * own); continue; }
      if (h.x && h.x.includes(w)) best = Math.max(best, 1 * own);
    }
    if (!best && loose && fuzzy(h, alt[0])) best = 1;
    if (!best) return 0;
    s += best;
  }
  return s;
}

/** the things that match, best first; with no exact match it tries again forgiving one typo per word */
export function rank<T>(list: T[], hay: (t: T) => Hay, q: string, tie?: (a: T, b: T) => number): T[] {
  const raw = fold(q).split(/[\s,]+/).filter(Boolean);
  if (!raw.length) return list;
  for (const loose of [false, true]) {
    const words = raw.map((w) => alts(w, loose));
    const out: [number, T][] = [];
    for (const t of list) { const h = hay(t); const sc = score(h, words, loose); if (sc) out.push([sc * 100 - Math.min(h.n.length, 99), t]); }
    if (out.length) return out.sort((a, b) => b[0] - a[0] || (tie ? tie(a[1], b[1]) : 0)).map((x) => x[1]);
  }
  return [];
}

/** a small list remembered in the browser, newest first */
export function recentList(key: string) {
  const get = (): string[] => { try { return JSON.parse(localStorage.getItem(key) ?? '[]'); } catch { return []; } };
  return { get, add: (v: string) => { try { localStorage.setItem(key, JSON.stringify([v, ...get().filter((x) => x !== v)].slice(0, 12))); } catch { /* private mode */ } } };
}
