/* Ready-made colour rules: a starting point the user can change like any other rule. Plain conditions only,
   so they read and work exactly like rules written by hand. */
import type { ColorRule } from '../types';

export interface RulePreset { id: string; rule: ColorRule }
export const COLOR_PRESETS: RulePreset[] = [
  { id: 'low_battery', rule: { conditions: [{ field: 'device_class', operator: 'is', value: 'battery' }, { field: 'state', operator: 'lt', value: '20' }], color: '#ff6b5e' } },
  { id: 'open_long', rule: { conditions: [{ field: 'device_class', operator: 'in', value: 'door, window, garage_door, garage, gate, opening' }, { field: 'state', operator: 'in', value: 'on, open', for: '00:10:00' }], color: '#ffb340', animation: 'pulse', speed: 'slow' } },
  { id: 'on_long', rule: { conditions: [{ field: 'domain', operator: 'in', value: 'light, switch, fan' }, { field: 'state', operator: 'is', value: 'on', for: '02:00:00' }], color: '#ffb340' } },
  { id: 'high_power', rule: { conditions: [{ field: 'device_class', operator: 'is', value: 'power' }, { field: 'state', operator: 'gt', value: '2000' }], color: '#ffb340' } },
  { id: 'unavailable', rule: { conditions: [{ field: 'state', operator: 'in', value: 'unavailable, unknown' }], color: '#8e8e93' } },
];
