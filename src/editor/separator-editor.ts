/* The editor's page for mode: separator, drawn with the card editor's own pieces. It shows only what the chosen style uses. */
import { html, nothing, css } from 'lit';
import type { HassEntity, HomeAssistant } from '../types';
import { fill, type Translator } from '../i18n';
import { stateText } from '../engine/model';
import { I } from '../render/icons';
import { niceTop } from './separator-recipes';
import { THEMES } from '../themes/index';
import { laneWho, boardItem, buttonList, laneNames, type WelHost } from './welcome-editor';
import { laneBoard, placed } from './lanes';
import { flick } from './flick';
import { canTell, LANES, laneOf, showOf, withMenus, type Lane, type WelcomeButton } from '../buttons';
import { laneRoom } from '../separator';
import { roomLevel, valueIn } from '../follow';
import { tellsCard } from '../reveal';
import { roomKind, sameIn } from '../engine/room';
import { all, asNow, seeAs, usersOf, versions, who, whoText, type User } from './viewers';
import { putPersonal, type Viewer, type Who } from '../viewer';
import { lessMotion, levelOf, levelRange, lineOf, motionEntity, motionMax, lineFor, SEP_MINE, sepStyle, sepValues, tryMotion, type SeparatorConfig, type SepMotion, type SepStyle, type SepValue } from '../separator';

/** the made up number behind the small preview of the meter */
const DEMO = 'sensor.curio_preview';

/** what the page borrows from the card's editor */
export interface SepHost {
  hass?: HomeAssistant;
  t: Translator;
  c: SeparatorConfig;
  put(p: Partial<SeparatorConfig>): void;
  /** the settings as they are written, shared and for each person, when c is what one person gets */
  base?: SeparatorConfig;
  segv(cur: string, opts: [string, string][], pick: (v: string) => void): unknown;
  /** set: the settings that tell whether something in it is changed, when it is not the card's own */
  blk(id: string, title: string, sum: string, keys: string[], body: () => unknown, set?: object): unknown;
  swatches(cur: string | undefined, pick: (c: string | undefined) => void): unknown;
  dd(id: string, value: string, opts: [string, string, string?][], pick: (v: string) => void): unknown;
  action(id: string, label: string, a: any, set: (a: any) => void, own?: string, only?: string[], lone?: boolean): unknown;
  /** what the list of buttons needs, which is the same one as in the welcome */
  s: WelHost['s']; up: WelHost['up']; root: WelHost['root']; does: WelHost['does']; rules: WelHost['rules']; clip: WelHost['clip'];
}

/** Home Assistant's rooms, as choices */
const rooms = (h: SepHost) => Object.values(h.hass?.areas ?? {}).map((a) => [a.area_id, a.name, a.icon || 'mdi:sofa'] as [string, string, string]).sort((a, b) => a[1].localeCompare(b[1]));

function valuesOf(h: SepHost) {
    const t = h.t;
    const list = sepValues(h.c);
    const set = (l: SepValue[]) => h.put({ values: l.map((v) => (v.entity && !v.icon ? v.entity : v)) });
    const upd = (i: number, v: SepValue) => { const n: any = { ...v }; for (const k of Object.keys(n)) if (!n[k]) delete n[k]; set(list.map((x, k) => (k === i ? n : x))); };
    const areas = rooms(h);
    return html`<div class="field"><label>${t('sp_vals')}<small>${t('sp_vals_d')}</small></label>
      ${list.map((v, i) => html`<div class="sval">
        <div class="smain">${v.count
          ? html`<div class="scount"><b>${t(v.count === 'light' ? 'sp_lights' : 'sp_doors')}</b>${h.dd(`sa-${i}`, v.area ?? '', [['', t('sp_house'), 'mdi:home'], ...areas], (a) => upd(i, { ...v, area: a }))}</div>`
          : html`<curio-entity-pick .hass=${h.hass} .value=${v.entity ?? ''} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); if (e.detail.value) upd(i, { ...v, entity: e.detail.value }); }}></curio-entity-pick>`}</div>
        <div class="tools">
          <button title=${t('ed_up')} ?disabled=${i === 0} @click=${() => { const l = [...list]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; set(l); }}>${I.up}</button>
          <button title=${t('ed_down')} ?disabled=${i === list.length - 1} @click=${() => { const l = [...list]; [l[i + 1], l[i]] = [l[i], l[i + 1]]; set(l); }}>${I.down}</button>
          <button title=${t('ed_remove')} @click=${() => set(list.filter((_, k) => k !== i))}>${I.x}</button>
        </div></div>`)}
      ${list.length < 3 ? html`<curio-entity-pick class="sadd" .hass=${h.hass} .value=${''} .placeholder=${t('sp_add')} @value-changed=${(e: CustomEvent) => {
        e.stopPropagation(); const el = e.target as any; const id = e.detail.value; el.value = ''; if (id) set([...list, { entity: id }]); }}></curio-entity-pick>
        <div class="adds"><button @click=${() => set([...list, { count: 'light' }])}>+ ${t('sp_lights')}</button><button @click=${() => set([...list, { count: 'open' }])}>+ ${t('sp_doors')}</button></div>` : nothing}
    </div>`;
}

function level(h: SepHost) {
    const t = h.t; const c = h.c;
    const so = c.level_entity ? h.hass?.states[c.level_entity] : undefined;
    const l = levelOf(so);
    const [lo, hi] = levelRange(c, so);
    const num = (k: 'level_min' | 'level_max', label: string, ph: number) => html`<div class="field"><label>${label}</label><input class="txt wide" type="number" step="any" .value=${c[k] === undefined ? '' : String(c[k])} placeholder=${ph}
      @change=${(e: Event) => { const x = (e.target as HTMLInputElement).value; h.put({ [k]: x === '' ? undefined : Number(x) }); }} /></div>`;
    return html`<div class="field"><label>${t('sp_level')}<small>${t('sp_level_d')}</small></label>
      <curio-entity-pick .hass=${h.hass} .value=${c.level_entity ?? ''} .placeholder=${t('sp_level_ph')} clearable @value-changed=${(e: CustomEvent) => {
        e.stopPropagation(); const id: string | undefined = e.detail.value || undefined;
        const s = id ? h.hass?.states[id] : undefined; const n = levelOf(s);
        // a number without a range of its own gets a sensible full mark, which can be changed below
        h.put({ level_entity: id, level_min: undefined, level_max: n && !n.pct && !/^(number|input_number)\./.test(id!) ? niceTop(n.v) : undefined });
      }}></curio-entity-pick>
      ${c.level_entity && !l ? html`<p class="hint">${t('sp_level_no')}</p>` : nothing}</div>
      ${c.level_entity ? html`<div class="two">${num('level_min', t('sp_min'), lo)}${num('level_max', t('sp_max'), hi)}</div>` : nothing}`;
}

/** the states an entity can change to, for "only when it becomes" */
function statesOf(so?: HassEntity): string[] {
  if (!so) return [];
  const d = so.entity_id.split('.')[0];
  const l: Record<string, string[]> = { binary_sensor: ['on', 'off'], light: ['on', 'off'], switch: ['on', 'off'], input_boolean: ['on', 'off'], fan: ['on', 'off'], lock: ['locked', 'unlocked'], cover: ['open', 'closed'], person: ['home', 'not_home'], device_tracker: ['home', 'not_home'], sun: ['above_horizon', 'below_horizon'], media_player: ['playing', 'paused', 'idle', 'off'], vacuum: ['cleaning', 'docked', 'returning', 'error'], alarm_control_panel: ['disarmed', 'armed_home', 'armed_away', 'triggered'], timer: ['active', 'idle'] };
  return l[d] ?? (Array.isArray(so.attributes.options) ? so.attributes.options : []);
}

function range(h: SepHost, k: keyof SeparatorConfig, label: string, cur: number, lo: number, hi: number, step: number, unit: string, base: number) {
  const put = (v: number) => h.put({ [k]: v === base ? undefined : v });
  return html`<div class="field"><label class="rl" for="r-${k}"><span>${label}</span><b>${cur} ${unit}</b></label>
    <input id="r-${k}" type="range" class="range" min=${lo} max=${hi} step=${step} .value=${String(cur)} @input=${(e: Event) => put(Number((e.target as HTMLInputElement).value))} /></div>`;
}

function motion(h: SepHost) {
  const t = h.t; const c = h.c; const l = lineOf(c);
  const text = (id: string, s: string) => { const so = h.hass?.states[id]; return so ? stateText(h.hass!, { ...so, state: s }) : s; };
  const meter = sepStyle(c) === 'meter' && c.source !== 'sun' ? c.level_entity : undefined;
  const ear = l.motion === 'number' ? motionEntity(c) : c.motion_entity;
  const so = ear ? h.hass?.states[ear] : undefined;
  const opts = statesOf(so);
  const n = levelOf(so);
  const pick = (m: SepMotion) => h.put({ motion: m === 'none' ? undefined : m, ...(m === 'number' || m === 'event' ? {} : { motion_entity: undefined }), ...(m === 'event' ? {} : { motion_to: undefined }), ...(m === 'number' ? { motion_speed: undefined } : { motion_max: undefined }), ...(m === 'none' ? { motion_speed: undefined, motion_strength: undefined } : {}) });
  return html`<div class="field"><label>${t('sp_when')}</label>${h.segv(l.motion, [['none', t('sp_m_none')], ['event', t('sp_m_event')], ['always', t('sp_m_always')], ['number', t('sp_m_number')]], (v) => pick(v as SepMotion))}
      ${l.motion === 'event' || l.motion === 'number' ? html`<p class="hint">${t(`sp_m_${l.motion}_d`)}</p>` : nothing}
      ${l.motion !== 'none' && lessMotion() ? html`<p class="hint warn">${t('sp_less')}</p>` : nothing}</div>
    ${l.motion === 'event' || l.motion === 'number' ? html`<div class="field"><label>${t(l.motion === 'event' ? 'sp_ear' : 'sp_flow')}</label>
      <curio-entity-pick class="sear" .hass=${h.hass} .value=${c.motion_entity ?? ''} .placeholder=${l.motion === 'number' && meter ? t('sp_same') : t('sp_level_ph')} clearable @value-changed=${(e: CustomEvent) => {
        e.stopPropagation(); const id: string | undefined = e.detail.value || undefined; const v = levelOf(id ? h.hass?.states[id] : undefined);
        h.put({ motion_entity: id, motion_to: undefined, motion_max: l.motion === 'number' && v && !v.pct ? niceTop(v.v) : undefined });
      }}></curio-entity-pick>
      ${l.motion === 'number' && ear && !n ? html`<p class="hint">${t('sp_flow_no')}</p>` : nothing}</div>` : nothing}
    ${l.motion === 'event' && ear && opts.length ? html`<div class="field"><label>${t('sp_to')}</label>${h.segv(c.motion_to ?? '', [['', t('sp_any')], ...opts.map((s) => [s, text(ear, s)] as [string, string])], (v) => h.put({ motion_to: v || undefined }))}</div>` : nothing}
    ${l.motion === 'event' ? html`<div class="adds strym"><button @click=${() => tryMotion(c)}>${t('sp_try')}</button></div>` : nothing}
    ${l.motion === 'number' && ear ? html`<div class="field"><label>${t('sp_top')}</label><input class="txt wide" type="number" min="0" step="any" .value=${c.motion_max === undefined ? '' : String(c.motion_max)} placeholder=${motionMax(c)}
      @change=${(e: Event) => { const x = Number((e.target as HTMLInputElement).value); h.put({ motion_max: x > 0 ? x : undefined }); }} /></div>` : nothing}
    ${l.motion === 'always' ? range(h, 'motion_speed', t('sp_pace'), l.speed, 25, 250, 25, '%', 100) : nothing}
    ${l.motion !== 'none' && !(l.theme === 'instrument' && sepStyle(c) === 'meter') ? range(h, 'motion_strength', t('sp_strength'), l.strength, 20, 100, 10, '%', 100) : nothing}`;
}

/** everyone who can be chosen, and those the line and its buttons name */
const named = (h: SepHost): User[] => { const c = h.base ?? h.c; return usersOf(h, [c, ...withMenus(c.buttons), Object.keys(c.looks ?? {})]); };
/** the page as it is for the person in "Se som": with a version of their own every setting below shows and changes that one */
export function sepFor(h: SepHost): { h: SepHost; me: Viewer; us: User[] } {
  const us = named(h); const me = asNow(h); const { key, own } = mine(h, us, me);
  if (!own) return { h, me, us };
  const c = h.c; const set = { ...own, buttons: c.buttons, for: c.for, not_for: c.not_for };
  return { me, us, h: { ...h, base: c, c: lineFor(c, me), put: (p) => h.put(putPersonal(c, key!, p, SEP_MINE)), blk: (a, b, s, d, e) => h.blk(a, b, s, d, e, set) } };
}
const mine = (h: SepHost, us: User[], me: Viewer) => versions(h, us, me, 'we_give', () => { const { theme, scheme, color, color_end } = h.c; return { theme: THEMES.includes(theme as any) ? theme : 'glass', scheme, color, color_end }; });
/** the top of the page: whose eyes the preview is seen with, and whose version is being changed. With one person in the house there is nothing to choose */
export function separatorWho(h: SepHost, us: User[], me: Viewer) {
  const { t, c } = h; const { key, own, row, save } = mine(h, us, me);
  if (us.length < 2 && !c.looks && all(c)) return nothing;
  return html`<div class="sepwho">${seeAs(h, us)}<div class="field"><label>${t('sp_whose')}</label>${row}
    ${own ? html`<p class="hint">${t('sp_whose_d').replace('{n}', us.find((u) => u.id === me.id)?.name ?? me.name)} <button class="link" @click=${() => save(key!)}>${t('we_own_del')}</button></p>` : nothing}</div></div>`;
}

/** the line has numbers that belong to a room, so each button that shows a card can say which one */
const roomy = (h: SepHost): boolean => sepStyle(h.c) === 'meter' && (sepValues(h.c).length > 0 || roomLevel(h.hass, h.c));
const btnName = (h: SepHost, x: WelcomeButton) => x.name || (x.entity && h.hass?.states[x.entity]?.attributes.friendly_name) || '';
/** the title follows the card that is out. Turned on, a button named as a room gets that room */
function follow(h: SepHost) {
  const { t, c } = h; const l = (Array.isArray(c.buttons) ? c.buttons : []).filter(Boolean); const show = withMenus(l).filter((x) => tellsCard(x.tap_action));
  if (!show.length && !c.title_follow) return nothing;
  const fit = (x: WelcomeButton): WelcomeButton => { const n = btnName(h, x).trim().toLowerCase(); const a = !x.area && n && tellsCard(x.tap_action) ? rooms(h).find((r) => r[1].trim().toLowerCase() === n)?.[0] : undefined; return { ...x, ...(a ? { area: a } : {}), ...(Array.isArray(x.menu) ? { menu: x.menu.map(fit) } : {}) }; };
  const without = roomy(h) ? show.filter((x) => !x.area || !h.hass?.areas?.[x.area]) : [];
  return html`${flick(t('sp_follow'), t('sp_follow_d'), !!c.title_follow, (v) => h.put(v ? { title_follow: true, ...(roomy(h) ? { buttons: l.map(fit) } : {}) } : { title_follow: undefined }))}
    ${!c.title_follow ? nothing : html`<p class="hint">${show.length ? t('sp_follow_own') : t('sp_follow_none')}${without.length ? html` ${t('sp_follow_room').replace('{n}', [...new Set(without.map((x) => btnName(h, x) || t('we_b_buttons')))].join(', '))}` : nothing}</p>`}`;
}
/** the room a button's card is about, and a word when it doesn't have every number of the line */
function roomOf(h: SepHost, id: string, x: WelcomeButton, set: (area: string | undefined) => void) {
  const { t, c, hass } = h; const area = x.area && hass?.areas?.[x.area] ? x.area : '';
  const gaps = !!area && !!hass && (sepValues(c).some((v) => !valueIn(hass, v, area)) || (!!c.level_entity && !!roomKind(hass.states[c.level_entity]) && !sameIn(hass, area, c.level_entity)));
  return html`<div class="field mt"><label>${t('sp_room')}<small>${t('sp_room_d')}</small></label>${h.dd(id, area, [['', t('sp_room_no'), 'mdi:home-off-outline'], ...rooms(h)], (a) => set(a || undefined))}
    ${gaps ? html`<p class="hint" style="margin-top:8px">${t('sp_room_gap')}</p>` : nothing}</div>`;
}

/** the buttons on the line: the same list as in the welcome, and how they stand here */
function buttons(h: SepHost) {
  const { t, c } = h; const l = (Array.isArray(c.buttons) ? c.buttons : []).filter(Boolean);
  const w = { ...h, ...(c.title_follow && roomy(h) ? { room: (id: string, x: WelcomeButton, set: (a: string | undefined) => void) => roomOf(h, id, x, set) } : {}) } as unknown as WelHost; const us = named(h); const style = sepStyle(c); const meter = style === 'meter';
  // the last button takes its settings along
  // following a card there is a title most of the time, also without one of its own
  const room = laneRoom(c.title_follow ? { ...c, title: c.title || ' ' } : c); const own = (x: { place?: unknown }) => LANES.includes(x.place as Lane);
  // a title in the middle stands where the middle lane would be
  const at = (x: { place?: unknown } | null, i: number) => { const v = laneOf(x, room.base, i, l.length); return room.split && v === 'center' ? 'right' : v; };
  const lane = (x: { place?: unknown }, i: number) => (room.lanes ? at(x, i) : ''); const mixed = room.lanes && l.some((x, i) => lane(x, i) !== at(null, i));
  const base = c.buttons_look === 'icon' ? 'icon' : c.buttons_look === 'name' ? 'text' : 'both';
  const names = room.split ? laneNames(t).filter(([k]) => k !== 'center') : laneNames(t);
  return html`${h.base ? html`<p class="hint">${t('sp_bshared')}</p>` : nothing}${buttonList(w, l, us, (n) => h.put(n.length ? { buttons: n } : { buttons: undefined, buttons_place: undefined, buttons_look: undefined, buttons_state: undefined, buttons_spill: undefined, two_lines: undefined }), lane, base, 'line')}
    ${l.length && room.lanes ? laneBoard(h, t('lb_title'), t('lb_d'), names, l.map((x, i) => boardItem(h, x, i, lane(x, i), us)), (o) => { h.s.btn = undefined; h.put({ buttons: placed(l, o, (i) => at(null, i)) }); }, room.split ? { after: 0, body: html`${c.icon ? html`<ha-icon .icon=${c.icon}></ha-icon>` : nothing}<span>${c.title || c.subtitle || ''}</span>` } : undefined, (k) => laneWho(w, l, k, us, (n) => h.put({ buttons: n }))) : nothing}
    ${l.length && style !== 'line' && (c.title || c.icon || c.subtitle || c.title_follow || (meter && (sepValues(c).length || c.source === 'sun'))) ? html`<div class="field"><label>${t('sp_rows')}</label>${h.segv(c.two_lines ? 'two' : 'auto', [['auto', t('sp_rows_auto')], ['two', t('sp_rows_two')]], (v) => h.put({ two_lines: v === 'two' || undefined }))}<p class="hint">${t(c.two_lines ? 'sp_rows_two_d' : 'sp_rows_auto_d')}</p></div>` : nothing}
    ${l.length ? html`${meter ? (c.two_lines ? nothing : html`<p class="hint">${t('sp_bmeter')}</p>`) : html`${h.base && l.some(own) ? nothing : html`<div class="field"><label>${t(room.split ? 'sp_bplace_r' : 'sp_bplace')}</label>${h.segv(mixed && !room.split ? '-' : c.buttons_place ?? 'center', [['left', t('al_left')], ['center', t('al_center')], ['right', t('al_right')], ['spread', t('sp_bspread')]], (v) => h.put({ buttons_place: v === 'center' ? undefined : (v as 'left'), ...(l.some(own) && !room.split ? { buttons: l.map(({ place: _p, ...b }) => b) } : {}) }))}</div>`}`}
      <div class="field"><label>${t('we_blook')}<small>${t('sp_blook_d')}</small></label>${h.segv(c.buttons_look ?? 'both', [['both', t('we_bl_pill')], ['icon', t('we_bl_icon')], ['name', t('sp_bl_name')]], (v) => h.put({ buttons_look: v === 'both' ? undefined : (v as 'icon') }))}${l.every((x) => x.show) ? html`<p class="hint">${t('we_bown_all')}</p>` : nothing}</div>
      ${!l.some((x) => x.state === undefined && showOf(x, base) !== 'icon' && canTell(h.hass, x)) ? nothing : flick(t('we_bstate'), '', !!c.buttons_state, (v) => h.put({ buttons_state: v || undefined }))}
      ${meter ? nothing : flick(t('sp_bspill'), t('sp_bspill_d'), c.buttons_spill !== false, (v) => h.put({ buttons_spill: v ? undefined : false }))}` : nothing}`;
}

/** what a tap on the line does, in a few words */
function tapText(h: SepHost): string {
  const a = h.c.tap_action;
  if (!a?.action || a.action === 'none') return h.t('act_none');
  return a.action === 'navigate' && !a.navigation_path ? h.t('act_navigate') : h.does(a);
}

export function separatorPage(h: SepHost) {
  const t = h.t; const c = h.c;
  const style = sepStyle(c);
  const l = lineOf(c);
  const { theme } = l;
  const base = lineOf({ ...c, thickness: undefined, glow: undefined, space_top: undefined, space_bottom: undefined, space: undefined });
  const demo: Record<SepStyle, Partial<SeparatorConfig>> = { line: {}, heading: { title: t('ed_title') }, meter: { title: t('ed_title'), level_entity: DEMO } };
  const own = style === 'meter' ? c.level_entity ?? sepValues(c).find((v) => v.entity)?.entity : undefined;
  const sun = style === 'meter' && c.source === 'sun';
  // the small previews of the three kinds stand still, with a number made up for the meter
  const hass = h.hass ? { ...h.hass, states: { ...h.hass.states, [DEMO]: { entity_id: DEMO, state: '62', attributes: { unit_of_measurement: '%' } } as unknown as HassEntity } } : undefined;
  const looks = { type: '', theme, look: c.look, color: c.color, color_end: c.color_end, thickness: c.thickness, glow: c.glow, ends: c.ends };
  const old = { title_align: undefined };
  return html`<div class="sep">
    <div class="field"><label>${t('sp_style')}</label><div class="stys">${(['line', 'heading', 'meter'] as SepStyle[]).map((s) => html`<button class="sty ${s === style ? 'on' : ''}" aria-pressed=${s === style ? 'true' : 'false'} @click=${() => h.put({ style: s })}>
      <span class="sm" inert><curio-line .hass=${hass} .config=${{ ...looks, style: s, ...demo[s] } as SeparatorConfig}></curio-line></span>${t('sp_' + s)}</button>`)}</div></div>
    <div class="field"><label>${t('ed_theme')}</label>${h.segv(theme, THEMES.map((id) => [id, t('t_' + id)] as [string, string]), (v) => h.put({ theme: v as any, ...(v === 'pulse' && c.ends === 'straight' ? { ends: undefined } : {}) }))}</div>
    <div class="field"><label>${t('ed_scheme')}<small>${t('sp_scheme_d')}</small></label>${h.segv(c.scheme ?? 'auto', [['auto', t('sc_auto')], ['dark', t('sc_dark')], ['light', t('sc_light')]], (v) => h.put({ scheme: v === 'auto' ? undefined : (v as 'dark' | 'light') }))}</div>
    ${style !== 'line' ? h.blk('sep-title', t('sp_b_title'), c.title || t('sp_no_title'), ['title', 'subtitle', 'icon', 'title_follow', 'title_size', 'long_text'], () => html`
      <div class="two"><div class="field"><label>${t('ed_title')}</label><input class="txt wide" .value=${c.title ?? ''} placeholder=${t('sp_title_ph')} @change=${(e: Event) => h.put({ title: (e.target as HTMLInputElement).value || undefined })} /></div>
        <div class="field"><label>${t('ed_icon_own')}</label><curio-icon-pick .hass=${h.hass} .value=${c.icon ?? ''} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); h.put({ icon: e.detail.value || undefined }); }}></curio-icon-pick></div></div>
      <div class="field"><label>${t('sp_sub')}</label><input class="txt wide" .value=${c.subtitle ?? ''} placeholder=${t('sp_sub_ph')} @change=${(e: Event) => h.put({ subtitle: (e.target as HTMLInputElement).value || undefined })} /></div>
      ${follow(h)}
      ${c.title || c.icon || c.title_follow ? range(h, 'title_size', t('sp_size'), c.title_size ?? 20, 12, 36, 1, 'px', 20) : nothing}
      ${c.title || c.subtitle || c.title_follow ? flick(t('ed_long'), t('sp_long_d'), c.long_text !== 'truncate', (v) => h.put({ long_text: v ? undefined : 'truncate' })) : nothing}`) : nothing}
    ${style === 'meter' ? h.blk('sep-meter', t('sp_b_meter'), sun ? t('sp_src_sun') : (own && h.hass?.states[own]?.attributes.friendly_name) || t('sp_level_ph'), ['source', 'values', 'level_entity', 'level_min', 'level_max'], () => html`
      <div class="field"><label>${t('sp_source')}</label>${h.segv(sun ? 'sun' : 'number', [['number', t('sp_src_num')], ['sun', t('sp_src_sun')]], (v) => h.put({ source: v === 'sun' ? 'sun' : undefined, ...(v === 'sun' ? { level_entity: undefined, level_min: undefined, level_max: undefined } : {}) }))}
        ${sun ? html`<p class="hint">${t(h.hass?.states['sun.sun'] ? 'sp_sun_d' : 'sp_sun_no')}</p>` : nothing}</div>
      ${sun ? nothing : level(h)}${valuesOf(h)}`) : nothing}
    ${h.blk('sep-line', t('sp_b_line'), `${l.thickness} px · ${l.length} %`, ['look', 'thickness', 'length', 'align', 'title_align', 'ends', 'glow', 'color', 'color_end'], () => html`
      <div class="field"><label>${t('sp_look')}<small>${t('sp_look_d')}</small></label>${h.segv(c.look ?? 'clear', [['quiet', t('sp_quiet')], ['clear', t('sp_clear')]], (v) => h.put({ look: v === 'clear' ? undefined : v as any, thickness: undefined, glow: undefined }))}</div>
      ${range(h, 'thickness', t('sp_thick'), l.thickness, 1, 8, 1, 'px', base.thickness)}
      ${range(h, 'length', t('sp_length'), l.length, 20, 100, 5, '%', 100)}
      ${style === 'meter' || l.length < 100 || (style === 'heading' && (c.title || c.icon || c.subtitle || c.title_follow)) ? html`<div class="field"><label>${t('sp_place')}</label>${h.segv(l.align, [['left', t('al_left')], ['center', t('al_center')], ['right', t('al_right')]], (v) => h.put({ ...old, align: v === 'left' ? undefined : v as any }))}</div>` : nothing}
      <div class="field"><label>${t('sp_ends')}</label>${h.segv(theme === 'pulse' && l.ends === 'straight' ? 'round' : l.ends, [['round', t(theme === 'pulse' ? 'sp_e_plain' : 'sp_e_round')], ...(theme === 'pulse' ? [] : [['straight', t('sp_e_straight')] as [string, string]]), ['fade', t('sp_e_fade')], ['marks', t('sp_e_marks')]], (v) => h.put({ ends: v === 'round' ? undefined : v as any }))}</div>
      ${range(h, 'glow', t('sp_glow'), l.glow, 0, 100, 5, '%', base.glow)}
      ${sun ? nothing : html`<div class="field"><label>${t('sp_color')}</label>${h.swatches(c.color, (v) => h.put({ color: v, ...(v ? {} : { color_end: undefined }) }))}</div>
      ${c.color ? html`<div class="field"><label>${t('sp_color2')}</label>${h.swatches(c.color_end, (v) => h.put({ color_end: v }))}</div>` : nothing}`}`)}
    ${h.blk('sep-buttons', t('we_b_buttons'), Array.isArray(c.buttons) && c.buttons.length ? t(c.buttons.length === 1 ? 'sp_bn1' : 'sp_bn').replace('{n}', String(c.buttons.length)) : t('sp_bn0'), ['buttons', 'buttons_place', 'buttons_look', 'buttons_state', 'buttons_spill', 'two_lines'], () => buttons(h))}
    ${h.blk('sep-tap', t('sp_tap'), tapText(h), ['tap_action'], () => html`<p class="hint">${t('sp_tap_d')}</p>
      <div class="acts">${h.action('sep-tap', t('ed_tap'), c.tap_action ?? { action: 'none' }, (a) => h.put({ tap_action: a?.action && a.action !== 'none' ? a : undefined }), own, ['none', 'navigate', 'curio', 'more-info', 'url', 'perform-action'])}</div>`)}
    ${h.blk('sep-motion', t('sp_b_motion'), t('sp_m_' + l.motion), ['motion', 'motion_speed', 'motion_strength', 'motion_entity', 'motion_to', 'motion_max'], () => motion(h))}
    ${h.blk('sep-space', t('sp_b_space'), fill(t('sp_space_sum'), l.top).replace('{m}', String(l.bottom)), ['space', 'space_top', 'space_bottom'], () => html`
      ${range({ ...h, put: (p) => h.put({ space: undefined, space_bottom: l.bottom === 6 ? undefined : l.bottom, ...p }) }, 'space_top', t('sp_top_space'), l.top, 0, 40, 2, 'px', 6)}
      ${range({ ...h, put: (p) => h.put({ space: undefined, space_top: l.top === 6 ? undefined : l.top, ...p }) }, 'space_bottom', t('sp_bottom_space'), l.bottom, 0, 40, 2, 'px', 6)}`)}
    ${h.blk('sep-who', t('sp_who'), whoText(t, h.base ?? c, named(h)), ['for', 'not_for'], () => who(h, h.base ?? c, named(h), (w: Who) => h.put(w), false))}
  </div>`;
}

export const sepCss = css`
    .lmo .hint { margin: 8px 0 0; } .lmo .adds { margin-top: 10px; }
    .sep { padding-top: 6px; } .sepwho { padding-top: 6px; }
    .field label.rl { display: flex; justify-content: space-between; gap: 10px; } .field label.rl b { font-weight: 500; color: var(--t1); font-variant-numeric: tabular-nums; }
    .hint.warn { color: var(--acc); } .sep .strym { margin: -4px 0 14px; }
    .stys { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .sty { min-width: 0; padding: 10px 10px 9px; border-radius: 12px; border: 1px solid var(--b1); background: var(--s1); font-size: 12.5px; color: var(--t2); }
    .sty.on { border-color: var(--acc); color: var(--t1); background: color-mix(in srgb, var(--acc) 10%, transparent); }
    span.sm { display: grid; align-items: center; height: 46px; margin-bottom: 5px; overflow: hidden; pointer-events: none; } span.sm curio-line { width: 100%; zoom: 0.7; min-width: 0; }
    .sval { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; } .smain { flex: 1; min-width: 0; }
    .scount { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px 10px; min-height: 42px; padding: 5px 6px 5px 12px; border-radius: 11px; border: 1px solid var(--b1); background: var(--s1); font-size: 13px; } .scount b { font-weight: 500; }
    .sval .tools { display: flex; flex: none; }
`;
