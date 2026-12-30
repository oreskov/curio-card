/* The cards that can be put in a frame: the installed ones, which tell about themselves, and Home Assistant's own. Home Assistant
   has no list of its own cards to ask for, so their types stand here, while their names and texts come from Home Assistant. A type
   it has no name for is left out: it is gone from this version. A new one has to be added here to show up in the picker. */
import type { HomeAssistant } from '../types';
import type { Translator } from '../i18n';
import type { CardIn } from '../frame';
import { cardKind } from './kinds';

export interface CardType { type: string; name: string; about: string; icon: string; color: string; part: 'own' | 'ha' | 'energy' }

const [BLUE, GREEN, WARM, SUN, GREY, VIOLET, ROSE, TEAL] = ['#6fb7f0', '#5fd39a', '#ff9a5c', '#f3c74f', '#b9bdc7', '#a99cf5', '#f08bb0', '#5fc9b8'];
const CORE: [string, string, string][] = [
  ['tile', 'card-text-outline', BLUE], ['button', 'gesture-tap-button', BLUE], ['entities', 'format-list-bulleted', BLUE], ['entity', 'card-outline', BLUE], ['glance', 'dots-grid', BLUE], ['area', 'floor-plan', BLUE],
  ['light', 'lightbulb-outline', SUN], ['thermostat', 'thermostat', WARM], ['humidifier', 'air-humidifier', WARM], ['media-control', 'play-box-outline', WARM], ['alarm-panel', 'shield-home-outline', WARM], ['plant-status', 'flower-outline', GREEN],
  ['sensor', 'chart-line-variant', GREEN], ['gauge', 'gauge', GREEN], ['history-graph', 'chart-line', GREEN], ['statistics-graph', 'chart-areaspline', GREEN], ['statistic', 'counter', GREEN], ['distribution', 'chart-donut', GREEN], ['logbook', 'text-box-outline', GREEN],
  ['weather-forecast', 'weather-partly-cloudy', SUN], ['clock', 'clock-outline', GREY], ['date', 'calendar-today', GREY], ['heading', 'format-title', GREY], ['markdown', 'format-text', GREY], ['alert', 'alert-circle-outline', GREY], ['shortcut', 'arrow-top-right', GREY],
  ['calendar', 'calendar', ROSE], ['todo-list', 'format-list-checks', ROSE], ['timer-list', 'timer-outline', ROSE], ['map', 'map-outline', ROSE], ['picture', 'image-outline', ROSE], ['picture-entity', 'image-text', ROSE], ['picture-glance', 'image-filter-center-focus', ROSE],
  ['picture-elements', 'image-edit-outline', ROSE], ['iframe', 'web', ROSE],
  ['vertical-stack', 'view-sequential-outline', VIOLET], ['horizontal-stack', 'view-parallel-outline', VIOLET], ['grid', 'view-grid-outline', VIOLET], ['conditional', 'help-rhombus-outline', VIOLET], ['entity-filter', 'filter-outline', VIOLET],
  ['energy-date-selection', 'calendar-range', TEAL], ['energy-distribution', 'transmission-tower', TEAL], ['energy-usage-graph', 'chart-bar', TEAL], ['energy-solar-graph', 'solar-power', TEAL], ['energy-gas-graph', 'fire', TEAL], ['energy-water-graph', 'water', TEAL],
  ['power-sources-graph', 'flash-outline', TEAL], ['energy-sources-table', 'table', TEAL], ['energy-devices-graph', 'power-plug-outline', TEAL], ['energy-devices-detail-graph', 'chart-bar-stacked', TEAL],
  ['energy-sankey', 'chart-sankey', TEAL], ['power-sankey', 'chart-sankey', TEAL], ['water-sankey', 'chart-sankey', TEAL], ['water-flow-sankey', 'chart-sankey', TEAL], ['gas-sankey', 'chart-sankey', TEAL], ['gas-flow-sankey', 'chart-sankey', TEAL],
  ['energy-solar-consumed-gauge', 'gauge', TEAL], ['energy-self-sufficiency-gauge', 'gauge', TEAL], ['energy-grid-neutrality-gauge', 'gauge', TEAL], ['energy-carbon-consumed-gauge', 'gauge', TEAL], ['energy-grid-balance', 'scale-balance', TEAL], ['energy-compare', 'compare', TEAL],
];
const ENERGY = /^(energy|power|water|gas)-/;
const said = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

const core = (hass: HomeAssistant | undefined, [type, icon, color]: (typeof CORE)[number]): CardType => {
  const say = (k: string) => said((hass as any)?.localize?.(`ui.panel.lovelace.editor.card.${type}.${k}`));
  return { type, name: say('name'), about: say('description'), icon: `mdi:${icon}`, color, part: ENERGY.test(type) ? 'energy' : 'ha' };
};
const installed = (): CardType[] => ((window as any).customCards ?? []).filter((c: any) => said(c?.type)).map((c: any) => ({
  type: `custom:${c.type}`, name: said(c.name) || c.type, about: said(c.description), part: 'own',
  ...(c.type === 'curio-card' ? { icon: 'mdi:creation-outline', color: '#ee9b5d' } : { icon: 'mdi:puzzle-outline', color: '#c38cf0' }) }));

const curio = (x: CardType) => x.type === 'custom:curio-card';
/** Curio first, then the other installed ones by name, then Home Assistant's own */
export const cardTypes = (hass?: HomeAssistant): CardType[] => [...installed().sort((a, b) => Number(curio(b)) - Number(curio(a)) || a.name.localeCompare(b.name)), ...CORE.map((x) => core(hass, x)).filter((x) => x.name)];
/** one that isn't known, such as a card that is no longer installed, is called by its type */
export function typeOf(hass: HomeAssistant | undefined, type: string): CardType {
  const own = String(type).startsWith('custom:'); const c = CORE.find((x) => x[0] === type);
  const k = own ? installed().find((x) => x.type === type) : c && core(hass, c);
  return k?.name ? k : { type, name: String(type).replace(/^custom:/, ''), about: '', icon: 'mdi:puzzle-outline', color: GREY, part: own ? 'own' : 'ha' };
}

/** a few words that tell one card from another of the same type */
export function aboutCard(t: Translator, hass: HomeAssistant | undefined, c: CardIn): string {
  const n = (k: string, l: unknown) => (Array.isArray(l) && l.length ? t(l.length === 1 ? `${k}1` : k).replace('{n}', String(l.length)) : '');
  const id = said(c.entity);
  return said(c.title) || said(c.name) || said(c.heading) || said(hass?.states[id]?.attributes.friendly_name) || id
    || (c.type === 'custom:curio-card' && cardKind(c as { mode?: string }) !== 'card' ? t(`r_${cardKind(c as { mode?: string })}`) : '')
    || n('fr_cards', c.cards) || said(c.content).split('\n')[0] || n('fr_ents', c.entities);
}

/** a new card as Home Assistant's own picker makes it, with the start its author chose. Some cards are fetched first, and one that
    never comes gets no start: its editor then says what is wrong */
export async function freshCard(hass: HomeAssistant, type: string): Promise<CardIn> {
  try {
    const helpers = await (window as any).loadCardHelpers(); const tag = type.startsWith('custom:') ? type.slice(7) : `hui-${type}-card`;
    if (!customElements.get(tag)) try { helpers.createCardElement({ type }); } catch { /* it was only asked to load */ }
    const late = new Promise<never>((_, no) => setTimeout(() => no(new Error(`${tag} did not load`)), 4000));
    const cls: any = await Promise.race([customElements.whenDefined(tag), late]); const ids = Object.keys(hass.states);
    return { type, ...(await Promise.race([Promise.resolve(cls?.getStubConfig?.(hass, ids, ids)), late])) };
  } catch (e) { console.warn('curio-card: new card', e); return { type }; }
}

/** a card copied with Home Assistant's own menu on the dashboard */
export function copiedInHa(): CardIn | undefined {
  try { const c = JSON.parse(sessionStorage.getItem('dashboardCardClipboard') ?? 'null'); return said(c?.type) ? c : undefined; } catch { return undefined; }
}
