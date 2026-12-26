/* A made-up home for the rule tests, with the awkward cases on purpose: numbers written in many ways, empty and
   unknown states, names with commas, quotes, æøå and emoji, attributes that are lists, objects, booleans or null,
   entities missing from the registry, devices renamed by the user, areas with and without a floor. No real data. */
import type { Condition, HomeAssistant, HassEntity } from '../src/types';

const s = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): HassEntity =>
  ({ entity_id, state, attributes, last_changed: '2026-12-22T10:00:00Z', last_updated: '2026-12-22T10:00:00Z', context: { id: entity_id } }) as unknown as HassEntity;

export function makeHass(): HomeAssistant {
  const list = [
    s('light.stue', 'on', { friendly_name: 'Stue', brightness: 204, color_mode: 'color_temp', supported_color_modes: ['color_temp', 'hs'] }),
    s('light.kokken', 'off', { friendly_name: 'Køkken' }),
    s('light.have_lys_1', 'unavailable', { friendly_name: 'Have lys 1' }),
    s('light.no_name', 'on', {}),
    s('switch.kaffe', 'on', { friendly_name: 'Kaffe, maskine', icon: 'mdi:coffee' }),
    s('sensor.router_wan_ip', '10.0.0.1', { friendly_name: 'Router WAN IP' }),
    s('sensor.nas_ip', 'unknown', { friendly_name: 'NAS "lager" IP' }),
    s('sensor.ip_tael', '3', { friendly_name: 'IP tæller' }),
    s('sensor.temp_ude', '-3.5', { friendly_name: 'Ude 🌡', unit_of_measurement: '°C', device_class: 'temperature' }),
    s('sensor.temp_stue', '21.5', { friendly_name: 'Stue temperatur', device_class: 'temperature' }),
    s('sensor.temp_komma', '21,5', { friendly_name: 'Temp med komma' }),
    s('sensor.stor', '1e3', { friendly_name: 'Stor' }),
    s('sensor.nul', '0', { friendly_name: 'Nul' }),
    s('sensor.tom', '', { friendly_name: 'Tom' }),
    s('sensor.mellemrum', '  25 ', { friendly_name: 'Mellemrum' }),
    s('sensor.telefon_batteri', '24', { friendly_name: 'Telefon batteri', device_class: 'battery', icon: 'mdi:battery-charging-20' }),
    s('sensor.ur_batteri', '80', { friendly_name: 'Ur batteri', device_class: 'battery', icon: 'mdi:battery-80' }),
    s('sensor.dor_batteri', '8', { friendly_name: 'Dør batteri', device_class: 'battery' }),
    s('binary_sensor.dor', 'on', { friendly_name: 'Hoveddør', device_class: 'door' }),
    s('binary_sensor.vindue', 'off', { friendly_name: 'Vindue', device_class: 'window' }),
    s('media_player.mass_stue', 'playing', { friendly_name: 'MASS Stue', volume_level: 0.38, group_members: ['media_player.mass_stue', 'media_player.mass_kokken'] }),
    s('media_player.mass_kokken', 'paused', { friendly_name: 'mass køkken' }),
    s('media_player.tv', 'idle', { friendly_name: 'TV' }),
    s('media_player.radio', 'buffering', { friendly_name: 'Radio (mass)' }),
    s('input_select.lyd', 'Musik', { friendly_name: 'Lyd', options: ['Musik', 'Film', 'Tale'] }),
    s('vacuum.robot', 'docked', { friendly_name: 'Robot', battery_level: 100, fan_speed: null, extra: { a: 1 } }),
    s('vacuum.robot_2', 'unavailable', { friendly_name: 'Robot 2' }),
    s('climate.stue', 'heat', { friendly_name: 'Termostat', temperature: 22, current_temperature: 21.4, hvac_modes: ['off', 'heat'], is_on: true }),
    s('custom_x.ting', 'MÆRKELIG', { friendly_name: 'Æblemost, tør ⚙', weird_attr: 'a,b' }),
    s('lock.dor', 'locked', { friendly_name: 'Lås' }),
  ];
  const states = Object.fromEntries(list.map((x) => [x.entity_id, x]));
  return {
    states,
    entities: {
      'light.stue': { entity_id: 'light.stue', device_id: 'd_lamp', area_id: null, labels: ['lbl_dash'] },
      'light.kokken': { entity_id: 'light.kokken', device_id: null, area_id: 'kokken', labels: [] },
      'switch.kaffe': { entity_id: 'switch.kaffe', device_id: 'd_kaffe', area_id: 'kokken', labels: ['lbl_dash', 'lbl_x'] },
      'media_player.mass_stue': { entity_id: 'media_player.mass_stue', device_id: 'd_tv', labels: [] },
      'vacuum.robot': { entity_id: 'vacuum.robot', device_id: 'd_robot', area_id: 'gang', labels: [] },
      'sensor.telefon_batteri': { entity_id: 'sensor.telefon_batteri', device_id: 'd_tlf', labels: [] },
    },
    devices: {
      d_lamp: { id: 'd_lamp', name: 'Hue lampe', name_by_user: 'Stuelampe', area_id: 'stue' },
      d_kaffe: { id: 'd_kaffe', name: 'Smart plug', name_by_user: null, area_id: 'stue' },
      d_tv: { id: 'd_tv', name: 'Music Assistant', area_id: 'stue' },
      d_robot: { id: 'd_robot', name: 'Roborock S8', area_id: null },
      d_tlf: { id: 'd_tlf', name: 'Telefon', area_id: null },
    },
    areas: {
      stue: { area_id: 'stue', name: 'Stue', floor_id: 'st' },
      kokken: { area_id: 'kokken', name: 'Køkken', floor_id: null },
      gang: { area_id: 'gang', name: 'Gang, nede', floor_id: '1sal' },
    },
    floors: { st: { floor_id: 'st', name: 'Stueetage' }, '1sal': { floor_id: '1sal', name: '1. sal' } },
    labels: { lbl_dash: { label_id: 'lbl_dash', name: 'Dashboard' }, lbl_x: { label_id: 'lbl_x', name: 'X, med komma' } },
    language: 'da',
    callService: async () => undefined,
    callWS: async () => undefined as any,
  } as unknown as HomeAssistant;
}

export const FIELD_IDS = ['domain', 'entity_id', 'name', 'state', 'attribute', 'device_class', 'area', 'floor', 'label', 'device'];
export const OPERATOR_IDS = ['is', 'is_not', 'in', 'not_in', 'contains', 'not_contains', 'starts_with', 'lt', 'gt', 'lte', 'gte'];

/** values to test every field with: real ones, wildcards in every position, lists that mix both, numbers in many forms */
export const VALUES: (string | number)[] = [
  'light', 'sensor', 'media_player', 'custom_x', 'LIGHT',
  'light.stue', 'sensor.*_ip', '*_batteri', 'light.*', '*', 'media_player.mass*', '*mass*', 'sensor.*,light.stue', 'vacuum.robot, media_player.*',
  'Stue', 'stue', 'Køkken', 'Gang, nede', 'Stueetage', '1sal', 'Dashboard', 'lbl_x', 'X, med komma', 'Stuelampe', 'Hue lampe', 'd_robot',
  'mass', 'MASS', 'Kaffe, maskine', 'NAS "lager" IP', 'Æblemost', '🌡', 'tør ⚙',
  'on', 'off', 'unavailable', 'unknown', 'playing, paused, buffering', 'docked', 'MÆRKELIG', 'Musik',
  '25', 25, '20', '0', '-3.5', '21.5', '21,5', '1000', '1e3', '0.38', '100', 'abc', ' 25 ',
  'charging', 'battery', 'door, window', 'temperature', 'color_temp', 'a,b', '{"a":1}', 'true', 'null',
];
export const ATTRIBUTES = ['icon', 'brightness', 'supported_color_modes', 'volume_level', 'group_members', 'fan_speed', 'extra', 'is_on', 'battery_level', 'options', 'weird_attr', 'missing_attr', 'current_temperature'];
export const TARGETS: (string | undefined)[] = [undefined, 'vacuum.robot', 'media_player.*', 'missing.entity', 'vacuum.robot, media_player.*', 'sensor.*_batteri', ''];
export const MATCHES: (Condition['match'] | undefined)[] = [undefined, 'any', 'all', 'none'];

/** every field with every operator and value, on the entity itself and on other entities with any/all/none */
export function* conditions(): Generator<Condition> {
  for (const field of FIELD_IDS) for (const operator of OPERATOR_IDS) for (const value of VALUES) {
    const attrs = field === 'attribute' ? ATTRIBUTES : [undefined];
    for (const attribute of attrs) {
      yield { field, operator, value, ...(attribute ? { attribute } : {}) } as Condition;
    }
  }
  // other entities: a smaller set of values, every target and match
  for (const entity of TARGETS) for (const match of MATCHES) for (const operator of OPERATOR_IDS)
    for (const [field, value] of [['state', 'docked'], ['state', 'playing, paused, buffering'], ['state', '50'], ['domain', 'vacuum'], ['attribute', '50'], ['name', 'mass'], ['area', 'Gang, nede']] as [string, string][])
      yield { field, operator, value, ...(field === 'attribute' ? { attribute: 'battery_level' } : {}), ...(entity !== undefined ? { entity } : {}), ...(match ? { match } : {}) } as Condition;
}

/** conditions that are broken or unknown on purpose: they must never throw, and never be lost by the editor */
export const ODD: Condition[] = [
  { field: 'state', operator: 'is', value: '' },
  { field: 'state', operator: 'is', value: '   ' },
  { field: 'state', operator: 'is' } as Condition,
  { field: 'state', operator: 'is', value: null as unknown as string },
  { field: 'feild', operator: 'is', value: 'on' },
  { field: 'state', operator: 'equals', value: 'on' },
  { field: 'attribute', operator: 'is', value: 'on' },
  { field: 'state', operator: 'is', value: ['playing', 'paused'] as unknown as string },
  { field: 'state', operator: 'in', value: ['playing', 'paused'] as unknown as string },
  { field: 'state', operator: 'is', value: true as unknown as string },
  { field: 'state', operator: 'lt', value: 'tyve' },
  { field: 'state', operator: 'is', value: 'on', entity: 'light.*', match: 'some' as unknown as 'any' },
  { field: 'state', operator: 'is', value: 'on', entity: 42 as unknown as string },
  { field: 'state', operator: 'is', value: 'on', future_key: 'kept' } as Condition,
  { field: 'state', operator: 'is', value: 'x'.repeat(2000) },
];
