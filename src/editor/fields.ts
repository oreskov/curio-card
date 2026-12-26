/* The field of an action, drawn by what Home Assistant says it holds: a menu, a slider, a clock, a colour and so on.
   A value that does not fit its control is shown as it is written, and every field can be typed by hand. */
import { html, nothing } from 'lit';
import type { HomeAssistant } from '../types';
import type { Translator } from '../i18n';
import { I } from '../render/icons';
import { thing, type Thing } from './rich';

export interface FieldHost {
  hass?: HomeAssistant; t: Translator; id: string; name: unknown; desc?: string; label: string; example?: string;
  dd(id: string, value: string, opts: [string, string, string?][], pick: (v: string) => void): unknown;
  /** typed by hand instead of picked */
  typed: boolean; type(on: boolean): void;
}
const str = (v: unknown) => (v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v));
const listOf = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v === undefined || v === null || v === '' ? [] : String(v).split(',').map((x) => x.trim()).filter(Boolean));
const flat = (v: unknown) => v === undefined || typeof v === 'string' || (Array.isArray(v) && v.every((x) => typeof x === 'string'));
const numeric = (v: unknown) => v === undefined || typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v)));
const pad = (n: number) => String(n).padStart(2, '0');
const hex = (v: unknown) => (Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === 'number') ? '#' + v.map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('') : '');
/** a length of time as hours, minutes and seconds, or nothing when it is written in another way */
function span(v: unknown): [number, number, number] | undefined {
  if (v === undefined) return [0, 0, 0];
  const m = typeof v === 'string' ? /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(v.trim()) : null;
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
  if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every((k) => ['hours', 'minutes', 'seconds'].includes(k))) { const o = v as any; const l = [o.hours, o.minutes, o.seconds].map((x) => Number(x ?? 0)); return l.some(isNaN) ? undefined : (l as [number, number, number]); }
  return undefined;
}

/** things that are chosen, as chips with a cross, and a field that adds one more */
export function thingChips(h: { hass?: HomeAssistant; t: Translator }, on: [Thing, string][], kinds: Thing[], add: (kind: Thing, id: string) => void, drop: (kind: Thing, id: string) => void, domains?: string[]) {
  const t = h.t;
  return html`${on.length ? html`<div class="tchips">${on.map(([k, id]) => { const x = thing(h.hass, k, id); const own = id === 'current';
      return html`<span class="tchip" title=${id}>${x.so ? html`<ha-state-icon .hass=${h.hass} .stateObj=${x.so}></ha-state-icon>` : html`<ha-icon .icon=${own ? 'mdi:target' : x.icon}></ha-icon>`}<span>${own ? t('th_self') : x.name}</span><button aria-label=${`${t('ed_remove')} ${x.name}`} title=${t('ed_remove')} @click=${() => drop(k, id)}>${I.x}</button></span>`; })}</div>` : nothing}
    <curio-thing-pick adding .hass=${h.hass} .kinds=${kinds} .domains=${domains} .exclude=${on.map(([k, id]) => `${k}:${id}`)} .value=${''} .placeholder=${on.length ? t('th_more') : ''} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); if (e.detail.value) add(e.detail.kind, e.detail.value); }}></curio-thing-pick>`;
}

const THINGS: Thing[] = ['entity', 'device', 'area', 'floor', 'label'];
/** the control for one field. set gets undefined when the field is emptied */
export function fieldInput(h: FieldHost, sel: Record<string, any>, v: any, set: (v: unknown) => void, optName: (key: string, opt: string) => string) {
  const t = h.t; const kind = Object.keys(sel)[0] ?? ''; const s = sel[kind] ?? {};
  const wrap = (body: unknown, menu = true) => html`<div class="field mt"><label>${h.name}${menu ? html`<button class="fx" @click=${(e: Event) => { e.preventDefault(); h.type(!h.typed); }}>${t(h.typed ? 'fx_menu' : 'fx_type')}</button>` : nothing}${h.desc ? html`<small>${h.desc}</small>` : nothing}</label>${body}</div>`;
  const val = (e: Event) => (e.target as HTMLInputElement).value;
  // written by hand: a number and a list are kept as what they are, anything else is text
  const plain = (menu: boolean) => {
    const many = typeof v === 'object' && v !== null; const json = many || kind === 'object';
    const put = (e: Event) => {
      const el = e.target as HTMLInputElement; const x = el.value; el.classList.remove('bad'); if (!x.trim()) return set(undefined);
      if (json || (menu && /^\s*[[{]/.test(x) && !/^\s*\{\{/.test(x))) { try { return set(JSON.parse(x)); } catch { if (json) { el.classList.add('bad'); el.title = t('fx_bad'); return; } } }
      set((kind === 'number' || kind === 'color_temp') && !isNaN(Number(x)) ? Number(x) : x);
    };
    return wrap(json || s.multiline ? html`<textarea class="txt ${json ? 'json' : 'lines'}" aria-label=${h.label} .value=${str(v)} placeholder=${h.example ?? ''} @change=${put}></textarea>`
      : html`<input class="txt wide" aria-label=${h.label} type="text" .value=${str(v)} placeholder=${h.example ?? ''} @change=${put} />`, menu);
  };
  const num = (lo: number | undefined, hi: number | undefined, step: any, unit: string) => {
    if (h.typed || !numeric(v)) return plain(true);
    const slide = lo !== undefined && hi !== undefined && hi > lo && s.mode !== 'box'; const put = (e: Event) => { const x = val(e); set(x === '' ? undefined : Number(x)); };
    return wrap(html`<div class="fnum">${slide ? html`<input class="range ${v === undefined ? 'unset' : ''}" type="range" aria-label=${h.label} min=${lo} max=${hi} step=${step ?? 1} .value=${String(v ?? lo)} @input=${(e: Event) => { const n = (e.target as HTMLElement).parentElement!.querySelector<HTMLInputElement>('.txt'); if (n) n.value = val(e); }} @change=${put} />` : nothing}
      <input class="txt ${slide ? 'short' : 'wide'}" type="number" aria-label=${h.label} min=${lo ?? nothing} max=${hi ?? nothing} step=${step ?? 'any'} .value=${str(v)} placeholder=${slide ? '–' : h.example ?? ''} @change=${put} />${unit ? html`<span class="un">${({ seconds: t('fx_s'), minutes: t('fx_m'), hours: t('fx_h') } as Record<string, string>)[unit] ?? unit}</span>` : nothing}</div>`);
  };
  if (THINGS.includes(kind as Thing)) {
    if (h.typed || !flat(v)) return plain(true);
    const k = kind as Thing; const dm = k === 'entity' ? [s?.domain ?? [], ...[s?.filter ?? []].flat().map((x: any) => x?.domain ?? [])].flat(2).filter(Boolean) as string[] : undefined;
    if (s?.multiple || Array.isArray(v)) { const l = listOf(v); return wrap(thingChips(h, l.map((x) => [k, x]), [k], (_, x) => set([...l, x]), (_, x) => { const n = l.filter((y) => y !== x); set(n.length ? n : undefined); }, dm?.length ? dm : undefined)); }
    if (k === 'entity') return wrap(html`<curio-entity-pick .hass=${h.hass} .value=${v ?? ''} .domains=${dm?.length ? dm : undefined} clearable @value-changed=${(e: CustomEvent) => { e.stopPropagation(); set(e.detail.value || undefined); }}></curio-entity-pick>`);
    return wrap(html`<curio-thing-pick .hass=${h.hass} .kinds=${[k]} .value=${v ?? ''} clearable @value-changed=${(e: CustomEvent) => { e.stopPropagation(); set(e.detail.value || undefined); }}></curio-thing-pick>`);
  }
  if (kind === 'select') {
    const opts = (s?.options ?? []).map((o: any) => (typeof o === 'string' ? [o, optName(s?.translation_key ?? '', o) || o] : [String(o.value), o.label ?? o.value])) as [string, string][];
    if (h.typed || !(flat(v) || typeof v === 'number') || !opts.length) return plain(!!opts.length);
    if (s?.multiple || Array.isArray(v)) { const l = listOf(v); const all = [...opts, ...l.filter((x) => !opts.some(([o]) => o === x)).map((x) => [x, x] as [string, string])];
      return wrap(html`<div class="secp">${all.map(([o, n]) => html`<button class="sp ${l.includes(o) ? 'on' : ''}" aria-pressed=${l.includes(o)} @click=${() => { const x = l.includes(o) ? l.filter((y) => y !== o) : [...l, o]; set(x.length ? x : undefined); }}>${n}</button>`)}</div>`); }
    return wrap(h.dd(h.id, str(v), [['', '–'], ...opts], (x) => set(x || undefined)));
  }
  if (kind === 'theme') {
    const l = Object.keys((h.hass as any)?.themes?.themes ?? {}).sort(); if (h.typed || !l.length) return plain(!!l.length);
    return wrap(h.dd(h.id, str(v), [['', '–'], ['default', 'default'], ...l.map((x) => [x, x] as [string, string])], (x) => set(x || undefined)));
  }
  if (kind === 'icon' && (v === undefined || typeof v === 'string')) return wrap(html`<curio-icon-pick .hass=${h.hass} .value=${v ?? ''} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); set(e.detail.value || undefined); }}></curio-icon-pick>`, false);
  if (kind === 'number') return num(s?.min, s?.max, s?.step, s?.unit_of_measurement ?? '');
  if (kind === 'color_temp') return num(s?.min ?? s?.min_mireds ?? 2000, s?.max ?? s?.max_mireds ?? 6500, 1, s?.unit === 'mired' || s?.max_mireds ? 'mired' : 'K');
  if (kind === 'color_rgb' && !h.typed && (v === undefined || hex(v))) return wrap(html`<div class="fnum"><label class="fcol ${v ? '' : 'none'}" style="--c:${hex(v) || 'transparent'}"><input type="color" aria-label=${h.label} .value=${hex(v) || '#ff9a3c'} @change=${(e: Event) => { const x = val(e); set([1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16))); }} /></label><span class="un">${v ? (v as number[]).join(', ') : '–'}</span>${v ? html`<button class="xs" aria-label=${t('ip_clear')} title=${t('ip_clear')} @click=${() => set(undefined)}>${I.x}</button>` : nothing}</div>`);
  if (kind === 'time' && !h.typed && (v === undefined || /^\d{2}:\d{2}(:\d{2})?$/.test(str(v)))) return wrap(html`<input class="txt wide" type="time" aria-label=${h.label} step=${s?.no_second ? 60 : 1} .value=${str(v)} @change=${(e: Event) => { const x = val(e); set(!x ? undefined : x.length === 5 ? `${x}:00` : x); }} />`);
  if (kind === 'date' && !h.typed && (v === undefined || /^\d{4}-\d{2}-\d{2}$/.test(str(v)))) return wrap(html`<input class="txt wide" type="date" aria-label=${h.label} .value=${str(v)} @change=${(e: Event) => set(val(e) || undefined)} />`);
  if (kind === 'datetime' && !h.typed && (v === undefined || /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(str(v)))) return wrap(html`<input class="txt wide" type="datetime-local" step="1" aria-label=${h.label} .value=${str(v).replace(' ', 'T')} @change=${(e: Event) => { const x = val(e).replace('T', ' '); set(!x ? undefined : x.length === 16 ? `${x}:00` : x); }} />`);
  if (kind === 'duration' && !h.typed && span(v)) {
    const l = span(v)!; const words = [t('fx_h'), t('fx_m'), t('fx_s')];
    return wrap(html`<div class="fnum">${words.map((w, i) => html`<input class="txt short" type="number" min="0" aria-label=${`${h.label}, ${w}`} .value=${v === undefined ? '' : String(l[i])} placeholder="0" @change=${(e: Event) => { const n = [...l]; n[i] = Math.max(0, Number(val(e)) || 0); set(n.some(Boolean) ? (typeof v === 'object' ? { hours: n[0], minutes: n[1], seconds: n[2] } : n.map(pad).join(':')) : undefined); }} /><span class="un">${w}</span>`)}</div>`);
  }
  // a menu to go back to only where there is one
  return plain(['color_rgb', 'time', 'date', 'datetime', 'duration'].includes(kind));
}

export const fieldCss = `
    .fx { float: right; margin-left: 10px; font-size: 11.5px; color: var(--t2); text-decoration: underline; text-underline-offset: 2px; text-decoration-color: color-mix(in srgb, var(--t2) 40%, transparent); } .fx:hover { color: var(--acc); }
    .fnum { display: flex; align-items: center; gap: 10px; } .fnum .range { flex: 1; min-width: 0; } .fnum .range.unset { opacity: 0.45; } .fnum .txt.wide { flex: 1; min-width: 0; } .fnum .txt.short { width: 84px; flex: none; height: 34px; padding: 0 9px; border-radius: 9px; border: 1px solid rgba(var(--ew, 255, 255, 255), 0.14); background: rgba(var(--efill, 0, 0, 0, 0.18)); color: inherit; font: inherit; font-size: 13px; } .fnum .un { font-size: 12.5px; color: var(--t2); white-space: nowrap; }
    .fcol { width: 44px; height: 30px; border-radius: 9px; background: var(--c); border: 1px solid rgba(var(--ew, 255, 255, 255), 0.2); position: relative; overflow: hidden; cursor: pointer; } .fcol.none { border-style: dashed; } .fcol input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; }
    textarea.txt.lines { width: 100%; min-height: 64px; resize: vertical; padding: 8px 10px; font: inherit; font-size: 13px; border-radius: 10px; border: 1px solid rgba(var(--ew, 255, 255, 255), 0.14); background: rgba(var(--efill, 0, 0, 0, 0.18)); color: inherit; outline: none; } textarea.txt.lines:focus { border-color: var(--acc); } .txt.bad { border-color: #ff5f57 !important; }
    .tchips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; } .tchip { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 4px 4px 4px 9px; border-radius: 9px; font-size: 12.5px; background: color-mix(in srgb, var(--acc) 13%, transparent); --mdc-icon-size: 16px; }
    .tchip > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .tchip button { width: 22px; height: 22px; display: grid; place-items: center; border-radius: 6px; flex: none; } .tchip button:hover { background: rgba(var(--ew, 255, 255, 255), 0.1); } .tchip svg { width: 11px; height: 11px; }
`;
