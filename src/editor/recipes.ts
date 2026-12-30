import type { CardConfig } from '../types';

export interface Recipe { id: string; icon: string; color: string; cat: 'ctl' | 'watch' | 'measure' | 'dash' | 'own'; config: Partial<CardConfig> }

const c = (field: string, operator: string, value: string) => ({ field, operator, value });

/** Each recipe sets the card's content. The look (theme, density, colours) is kept. */
export const RECIPE_CATS = ['ctl', 'watch', 'measure', 'dash'] as const;

export const RECIPES: Recipe[] = [
  { id: 'lights', cat: 'ctl', icon: 'mdi:lightbulb-group', color: '#ffb86b',
    config: { title: '', layout: 'tiles', filter: { include: [{ conditions: [c('domain', 'is', 'light'), c('state', 'is', 'on')] }] }, entities: [] } },
  { id: 'batt', cat: 'watch', icon: 'mdi:battery-alert-variant-outline', color: '#ff6b5e',
    config: { title: '', layout: 'list', sort_by: 'state', filter: { include: [{ conditions: [c('device_class', 'is', 'battery'), c('state', 'lt', '30')] }] },
      color_rules: [{ conditions: [c('state', 'lt', '15')], animation: 'pulse' }], entities: [] } },
  { id: 'open', cat: 'watch', icon: 'mdi:door-open', color: '#f2b84b',
    config: { title: '', layout: 'chips', filter: { include: [{ conditions: [c('domain', 'is', 'binary_sensor'), c('device_class', 'in', 'door, window, garage_door, opening'), c('state', 'is', 'on')] }] }, entities: [] } },
  { id: 'attention', cat: 'watch', icon: 'mdi:bell-alert-outline', color: '#ff8a5c',
    config: { title: '', layout: 'chips', only_active: true, filter: { include: [
      { conditions: [c('domain', 'is', 'binary_sensor'), c('device_class', 'in', 'door, window, garage_door, opening, moisture, smoke, gas, problem, safety'), c('state', 'is', 'on')] },
      { conditions: [c('domain', 'is', 'lock'), c('state', 'in', 'unlocked, open, jammed')] },
      { conditions: [c('domain', 'is', 'alarm_control_panel'), c('state', 'is', 'triggered')] },
    ] }, entities: [] } },
  { id: 'media', cat: 'ctl', icon: 'mdi:speaker-play', color: '#c2417a',
    config: { title: '', layout: 'tiles', filter: { include: [{ conditions: [c('domain', 'is', 'media_player'), c('state', 'in', 'playing, paused, buffering')] }] }, entities: [] } },
  { id: 'temp', cat: 'measure', icon: 'mdi:thermometer', color: '#5b9cf0',
    config: { title: '', layout: 'grid', filter: { include: [{ conditions: [c('domain', 'is', 'sensor'), c('device_class', 'is', 'temperature')] }] }, entities: [] } },
  { id: 'power', cat: 'measure', icon: 'mdi:flash-outline', color: '#5fd39a',
    config: { title: '', layout: 'grid', sort_by: 'state', sort_dir: 'desc', filter: { include: [{ conditions: [c('domain', 'is', 'sensor'), c('device_class', 'is', 'power'), c('state', 'gt', '5')] }] }, entities: [] } },
  { id: 'rooms', cat: 'ctl', icon: 'mdi:floor-plan', color: '#ffd27a',
    config: { title: '', layout: 'tiles', group_by: 'area', filter: { include: [{ conditions: [c('domain', 'is', 'light')] }] }, entities: [] } },
  { id: 'climate', cat: 'ctl', icon: 'mdi:thermostat', color: '#ff8f5c',
    config: { title: '', layout: 'tiles', filter: { include: [{ conditions: [c('domain', 'is', 'climate')] }] }, entities: [] } },
  { id: 'covers', cat: 'ctl', icon: 'mdi:blinds', color: '#7fb6e8',
    config: { title: '', layout: 'tiles', filter: { include: [{ conditions: [c('domain', 'is', 'cover')] }] }, entities: [] } },
  { id: 'vacuum', cat: 'ctl', icon: 'mdi:robot-vacuum', color: '#5fc9b8',
    config: { title: '', layout: 'tiles', filter: { include: [{ conditions: [c('domain', 'is', 'vacuum')] }] }, entities: [] } },
  { id: 'scenes', cat: 'ctl', icon: 'mdi:palette-outline', color: '#b38cf0',
    config: { title: '', layout: 'grid', filter: { include: [{ conditions: [c('domain', 'is', 'scene')] }] }, entities: [] } },
  { id: 'people', cat: 'watch', icon: 'mdi:account-group-outline', color: '#6fd0f0',
    config: { title: '', layout: 'chips', filter: { include: [{ conditions: [c('domain', 'is', 'person')] }] }, entities: [] } },
  { id: 'motion', cat: 'watch', icon: 'mdi:motion-sensor', color: '#f2d35b',
    config: { title: '', layout: 'chips', filter: { include: [{ conditions: [c('domain', 'is', 'binary_sensor'), c('device_class', 'in', 'motion, occupancy, presence'), c('state', 'is', 'on')] }] }, entities: [] } },
  { id: 'offline', cat: 'watch', icon: 'mdi:lan-disconnect', color: '#9aa0ad',
    config: { title: '', layout: 'list', group_by: 'domain', filter: { include: [{ conditions: [c('state', 'in', 'unavailable')] }] }, entities: [] } },
  { id: 'updates', cat: 'watch', icon: 'mdi:package-up', color: '#5fd39a',
    config: { title: '', layout: 'list', filter: { include: [{ conditions: [c('domain', 'is', 'update'), c('state', 'is', 'on')] }] }, entities: [] } },
  { id: 'humid', cat: 'measure', icon: 'mdi:water-percent', color: '#4fa8f0',
    config: { title: '', layout: 'grid', filter: { include: [{ conditions: [c('domain', 'is', 'sensor'), c('device_class', 'is', 'humidity')] }] }, entities: [] } },
  // not a list of entities but another kind of card (mode: welcome, messages, separator or cards); the editor switches over
  { id: 'welcome', cat: 'dash', icon: 'mdi:weather-sunset-up', color: '#ffb35c', config: {} },
  { id: 'messages', cat: 'dash', icon: 'mdi:message-alert-outline', color: '#8fd18a', config: {} },
  { id: 'separator', cat: 'dash', icon: 'mdi:minus', color: '#ee9b5d', config: {} },
  { id: 'cards', cat: 'dash', icon: 'mdi:cards-outline', color: '#7fb4ff', config: {} },
  { id: 'own', cat: 'own', icon: 'mdi:creation-outline', color: '#9a9aa3', config: { entities: [], filter: undefined, color_rules: undefined } },
];
