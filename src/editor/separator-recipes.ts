/* Ready-made separators. A recipe sets what the line shows and how it moves; theme, colours, length, space and tap stay as they are.
   It picks a room or a sensor by itself only when there is one clear match, and asks otherwise. */
import { html, nothing, css } from 'lit';
import type { HassEntity, HomeAssistant } from '../types';
import { fill, type Translator } from '../i18n';
import { areaIdOf } from '../engine/filter';
import { stateText } from '../engine/model';
import { I } from '../render/icons';
import { sepStyle, sepValues, type SeparatorConfig, type SepValue } from '../separator';

/** a round number with air above, as the place where the line is full */
export const niceTop = (v: number) => {
  const x = Math.abs(v) * 1.6; if (!x) return 100;
  const m = 10 ** Math.floor(Math.log10(x));
  return [1, 2, 3, 4, 5, 6, 8, 10].find((k) => k * m >= x)! * m;
};

export type SepRecipe = 'clean' | 'room' | 'roomvals' | 'show' | 'flow' | 'home' | 'day' | 'tank';
export const SEP_RECIPES: [string, SepRecipe[]][] = [['calm', ['clean', 'room', 'roomvals']], ['move', ['show', 'flow', 'home']], ['meter', ['day', 'tank']]];
/** what a recipe needs to know before it can be used */
const NEEDS: Partial<Record<SepRecipe, 'room' | 'sensor'>> = { room: 'room', roomvals: 'room', flow: 'sensor', home: 'sensor', tank: 'sensor' };
/** what each recipe starts from, so nothing from the one before is left behind */
const CLEAR = { style: undefined, look: undefined, values: undefined, level_entity: undefined, level_min: undefined, level_max: undefined, source: undefined,
  motion: undefined, motion_speed: undefined, motion_strength: undefined, motion_entity: undefined, motion_to: undefined, motion_max: undefined };

export interface SepRecipeState { open?: boolean; ask?: SepRecipe; title?: string; icon?: string }
export interface SepRecipeHost {
  hass?: HomeAssistant;
  t: Translator;
  c: SeparatorConfig;
  s: SepRecipeState;
  /** the recipe just used, while it can be undone */
  used?: SepRecipe;
  set(s: SepRecipeState): void;
  apply(id: SepRecipe, patch: Partial<SeparatorConfig>, s: SepRecipeState): void;
  undo(): void;
  hide(): void;
}

const nameOf = (so?: HassEntity) => so?.attributes.friendly_name ?? so?.entity_id ?? '';
const gone = (so: HassEntity) => so.state === 'unavailable' || so.state === 'unknown';
const FITS: Partial<Record<SepRecipe, { is: (so: HassEntity, d: string) => boolean; best: RegExp }>> = {
  flow: { is: (so, d) => d === 'sensor' && so.attributes.device_class === 'power', best: /total|samlet|i alt|hele huset|husets|elmåler|hovedmåler|house|home|grid|mains?\b|smart ?meter/ },
  home: { is: (so, d) => d === 'binary_sensor' && ['door', 'garage_door', 'opening'].includes(String(so.attributes.device_class)), best: /hoved ?dør|yderdør|fordør|entr[eéy]|front ?door|main door/ },
  tank: { is: (so, d) => d === 'sensor' && (so.attributes.device_class === 'battery' || (so.attributes.unit_of_measurement === '%' && /tank/.test(nameOf(so).toLowerCase()))), best: /tank|hus ?batteri|hjemme ?batteri|solcelle|powerwall|home battery|solar/ },
};

/** the entities a recipe can use, best first, and the one it can take without asking */
export function matches(hass: HomeAssistant | undefined, id: SepRecipe): { list: string[]; sure?: string } {
  const f = FITS[id];
  if (!f || !hass) return { list: [] };
  const l = Object.values(hass.states).filter((so) => f.is(so, so.entity_id.split('.')[0]) && !(hass.entities?.[so.entity_id] as any)?.hidden)
    .map((so) => ({ id: so.entity_id, n: nameOf(so), best: !gone(so) && f.best.test(nameOf(so).toLowerCase()), gone: gone(so) }))
    .sort((a, b) => Number(b.best) - Number(a.best) || Number(a.gone) - Number(b.gone) || a.n.localeCompare(b.n));
  const best = l.filter((x) => x.best);
  return { list: l.map((x) => x.id), sure: best.length === 1 ? best[0].id : l.length === 1 && !l[0].gone ? l[0].id : undefined };
}

const areasOf = (hass?: HomeAssistant) => Object.values(hass?.areas ?? {}).sort((a, b) => a.name.localeCompare(b.name));

/** the numbers of a room: its temperature, and the lights that are on */
function roomValues(hass: HomeAssistant, area: string): (SepValue | string)[] {
  const here = Object.values(hass.states).filter((so) => areaIdOf(hass, so.entity_id) === area && !(hass.entities?.[so.entity_id] as any)?.hidden);
  const own = (hass.areas?.[area] as any)?.temperature_entity_id as string | undefined;
  const temp = own && hass.states[own] ? own : here.filter((so) => so.entity_id.startsWith('sensor.') && so.attributes.device_class === 'temperature' && !gone(so) && !/cpu|chip|processor|enhed|device/.test(nameOf(so).toLowerCase()))
    .sort((a, b) => nameOf(a).length - nameOf(b).length)[0]?.entity_id;
  return [...(temp ? [temp] : []), ...(here.some((so) => so.entity_id.startsWith('light.')) ? [{ count: 'light', area } as SepValue] : [])];
}

/** the recipe a separator looks like now */
export function activeSepRecipe(c: SeparatorConfig): SepRecipe | undefined {
  const s = sepStyle(c); const m = c.motion ?? 'none';
  if (s === 'meter') return c.source === 'sun' ? 'day' : m === 'number' ? 'flow' : m !== 'none' ? undefined : c.level_entity ? 'tank' : sepValues(c).length ? 'roomvals' : undefined;
  if (m === 'event') return 'home';
  if (m === 'always') return c.glow === 100 ? 'show' : undefined;
  if (m !== 'none') return undefined;
  return s === 'heading' ? (c.title ? 'room' : undefined) : c.look === 'quiet' ? 'clean' : undefined;
}

const HOUSE = new Set(['type', 'mode', 'theme', 'title', 'style', 'view_layout', 'grid_options', 'layout_options', 'visibility', 'card_mod']);
/** nothing chosen yet, so the recipes are open from the start */
const blank = (c: SeparatorConfig) => Object.keys(c).every((k) => HOUSE.has(k));

function build(h: SepRecipeHost, id: SepRecipe, pick?: string): { patch: Partial<SeparatorConfig>; s: SepRecipeState } {
  const { t, c, hass } = h;
  // a title a recipe wrote is replaced by the next recipe, a title the user wrote stays
  const made = new Set([h.s.title, t('sr_t_title'), t('sr_t_flow'), t('sr_t_day')]);
  const title = c.title && !made.has(c.title) ? c.title : undefined;
  const icon = c.icon && c.icon !== h.s.icon ? c.icon : undefined;
  const out: Partial<SeparatorConfig> = { ...CLEAR, title, icon };
  if (activeSepRecipe(c) === 'show') out.glow = undefined;
  const so = pick ? hass?.states[pick] : undefined;
  const name = (own: string, i?: string) => { out.title = title ?? own; out.icon = icon ?? i; };
  if (id === 'clean') Object.assign(out, { style: 'line', look: 'quiet', thickness: undefined, glow: undefined });
  if (id === 'show') Object.assign(out, { style: title ? 'heading' : 'line', motion: 'always', glow: 100 });
  if (id === 'home') Object.assign(out, { style: title ? 'heading' : 'line', motion: 'event', motion_entity: pick, motion_to: pick?.startsWith('person.') ? 'home' : pick?.startsWith('binary_sensor.') ? 'on' : undefined });
  if (id === 'room' || id === 'roomvals') {
    const a = pick ? hass?.areas?.[pick] : undefined;
    out.style = id === 'room' ? 'heading' : 'meter';
    // the room was picked by name, so it also names the line
    if (a) { out.title = a.name; out.icon = icon ?? ((a as any).icon || undefined); } else name(t('sr_t_title'));
    if (id === 'roomvals') out.values = a ? roomValues(hass!, pick!) : [{ count: 'light' }];
  }
  if (id === 'flow') {
    const kw = so?.attributes.unit_of_measurement === 'kW';
    name(t('sr_t_flow'), 'mdi:flash');
    // the reading right now says little about the most a house can use, so the line gets room to grow
    Object.assign(out, { style: 'meter', values: [pick], level_entity: pick, level_max: Math.max(kw ? 5 : 2000, niceTop(Number(so?.state) || 0)), motion: 'number' });
  }
  if (id === 'day') { name(t('sr_t_day')); Object.assign(out, { style: 'meter', source: 'sun' }); }
  if (id === 'tank') { name(nameOf(so) || t('sr_tank')); Object.assign(out, { style: 'meter', values: [pick], level_entity: pick }); }
  return { patch: out, s: { title: out.title === title ? undefined : out.title, icon: out.icon === icon ? undefined : out.icon } };
}

function use(h: SepRecipeHost, id: SepRecipe, pick?: string) {
  const need = NEEDS[id];
  if (need && pick === undefined) {
    const title = h.c.title?.trim().toLowerCase();
    const sure = need === 'room' ? areasOf(h.hass).find((a) => a.name.toLowerCase() === title)?.area_id ?? (areasOf(h.hass).length ? undefined : '') : matches(h.hass, id).sure;
    if (sure === undefined) return h.set({ ...h.s, open: true, ask: id });
    pick = sure;
  }
  const r = build(h, id, pick || undefined);
  h.apply(id, r.patch, r.s);
}

/* the small live versions: made up numbers, so each one shows what it can do in any home */
const POWER = 'sensor.curio_demo_power', TEMP = 'sensor.curio_demo_temp', FULL = 'sensor.curio_demo_full';
let demoOf: HomeAssistant | undefined; let demoHass: HomeAssistant | undefined;
function demo(hass?: HomeAssistant) {
  if (!hass || hass === demoOf) return demoHass;
  const s = (entity_id: string, state: string, unit: string, device_class: string) => ({ [entity_id]: { entity_id, state, attributes: { unit_of_measurement: unit, device_class } } as unknown as HassEntity });
  demoOf = hass;
  return (demoHass = { ...hass, states: { ...hass.states, ...s(POWER, '1240', 'W', 'power'), ...s(TEMP, '21.4', '°C', 'temperature'), ...s(FULL, '72', '%', 'battery') } });
}
function sample(t: Translator, id: SepRecipe): Partial<SeparatorConfig> {
  const title = t('sr_ex');
  return {
    clean: { style: 'line', look: 'quiet' }, room: { style: 'heading', title, icon: 'mdi:sofa' }, roomvals: { style: 'meter', title, values: [TEMP] },
    show: { style: 'line', motion: 'always', glow: 100 }, flow: { style: 'meter', title: t('sr_t_flow'), values: [POWER], level_entity: POWER, level_max: 2000, motion: 'number' },
    home: { style: 'line', motion: 'event' }, day: { style: 'meter', source: 'sun' }, tank: { style: 'meter', title: t('sr_ex_tank'), values: [FULL], level_entity: FULL },
  }[id] as Partial<SeparatorConfig>;
}

function ask(h: SepRecipeHost, id: SepRecipe) {
  const { t, hass } = h;
  const room = NEEDS[id] === 'room';
  const own = (id === 'home' ? Object.keys(hass?.states ?? {}).filter((e) => e.startsWith('person.')).slice(0, 3) : []);
  const list = [...matches(hass, id).list.slice(0, 6), ...own];
  return html`<div class="srask">
    <div class="srq"><b>${t('sr_' + id)}</b><button class="link" @click=${() => h.set({ ...h.s, ask: undefined })}>${t('sr_back')}</button></div>
    <p class="hint">${t(room ? 'sr_q_room' : list.length || id === 'home' ? 'sr_q_' + id : 'sr_q_none')}</p>
    <div class="srl">${room
      ? html`${areasOf(hass).map((a) => html`<button @click=${() => use(h, id, a.area_id)}>${a.name}</button>`)}<button class="dim" @click=${() => use(h, id, '')}>${t('sr_noroom')}</button>`
      : list.map((e) => { const so = hass!.states[e]; return html`<button @click=${() => use(h, id, e)}>${nameOf(so)}<small>${stateText(hass!, so)}</small></button>`; })}</div>
    ${room ? nothing : html`<curio-entity-pick class="srpick" .hass=${hass} .value=${''} .placeholder=${t('sr_other')} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); if (e.detail.value) use(h, id, e.detail.value); }}></curio-entity-pick>`}
  </div>`;
}

export function separatorRecipes(h: SepRecipeHost) {
  const { t, c } = h;
  const active = activeSepRecipe(c);
  const open = h.s.open ?? blank(c);
  const eye = h.used && NEEDS[h.used] === 'sensor' ? c.level_entity ?? c.motion_entity : undefined;
  const done = h.used ? html`<div class="undo srdone">${I.undo}<span>${eye ? fill(t('sr_done_eye'), t('sr_' + h.used)).replace('{e}', nameOf(h.hass?.states[eye]) || eye) : fill(t('sr_done'), t('sr_' + h.used))}
      ${NEEDS[h.used] === 'sensor' || (NEEDS[h.used] && areasOf(h.hass).length) ? html`<button class="srother" @click=${() => h.set({ ...h.s, open: true, ask: h.used })}>${t(NEEDS[h.used] === 'room' ? 'sr_room2' : 'sr_other2')}</button>` : nothing}</span>
    <button @click=${() => h.undo()}>${t('ed_rcp_undo')}</button><button class="x" aria-label=${t('ed_rcp_hide')} @click=${() => h.hide()}>${I.x}</button></div>` : nothing;
  if (!open) return html`<div class="rcpbar srbar"><div class="ri" style="--rc:var(--acc)">${I.sparkle}</div>
      <div class="rt"><small>${t('ed_rcp_lbl')}</small><b>${active ? t('sr_' + active) : t('ed_rcp_none')}</b></div>
      <button class="link" @click=${() => h.set({ ...h.s, open: true, ask: undefined })}>${t('ed_rcp_change')}${I.chev}</button></div>${done}<div class="gap"></div>`;
  const look = { type: '', theme: c.theme, color: c.color, color_end: c.color_end };
  return html`<div class="srbox"><div class="rcph"><h3>${t('sr_head')}</h3><button class="link" @click=${() => h.set({ ...h.s, open: false, ask: undefined })}>${t('ed_rcp_hide')}</button></div>
    ${h.s.ask ? ask(h, h.s.ask) : html`<p class="hint">${t('sr_hint')}</p>
    ${SEP_RECIPES.map(([cat, ids]) => html`<div class="rcat">${t('sr_c_' + cat)}</div><div class="recipes srs">${ids.map((id) => html`<button class="rcp sr ${active === id && !blank(c) ? 'on' : ''}" data-r=${id} @click=${() => use(h, id)}>
      <span class="sm" inert><curio-line .hass=${demo(h.hass)} .config=${{ ...look, ...sample(t, id) } as SeparatorConfig}></curio-line></span><b>${t('sr_' + id)}</b><span class="srd">${t(`sr_${id}_d`)}</span></button>`)}</div>`)}`}
    ${done}</div>`;
}

export const sepRecipeCss = css`
    .recipes.srs { display: flex; flex-wrap: wrap; } .srs .sr { flex: 1 1 max(135px, 30%); }
    .sr { display: flex; flex-direction: column; min-width: 0; } .sr .sm { margin-bottom: 8px; height: 52px; }
    .srbox { padding-bottom: 6px; margin-bottom: 14px; border-bottom: 1px solid var(--b1); }
    .srq { display: flex; align-items: baseline; gap: 10px; margin: 6px 0 4px; } .srq b { font-size: 13.5px; font-weight: 600; } .srq .link { margin: 0 0 0 auto; }
    .srl { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
    .srl button { display: inline-flex; align-items: baseline; gap: 8px; max-width: 100%; min-height: 38px; padding: 9px 14px; border-radius: 11px; font-size: 13px; text-align: left; background: var(--s1); border: 1px solid var(--b1); }
    .srl button:hover { border-color: var(--acc); } .srl small { font-size: 11.5px; color: var(--t2); white-space: nowrap; } .srl .dim { color: var(--t2); border-style: dashed; }
    .srask { margin-bottom: 14px; }
    .undo .srother { display: inline; padding: 0; margin-left: 4px; background: none; color: var(--acc); font-weight: 500; text-decoration: underline; text-underline-offset: 2px; white-space: normal; }
`;
