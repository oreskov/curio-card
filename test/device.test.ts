import { chosenSwitches, deviceButtons, deviceSiblings, deviceSwitches, shownSiblings, switchButtons } from '../src/render/device';

/* The buttons an item gets from its device: a Music Assistant player's queue switches come by themselves, other switches when chosen. */
export async function run() {
  let passed = 0, failed = 0; const messages: string[] = [];
  const eq = (name: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${name}: ${JSON.stringify(a)} is not ${JSON.stringify(b)}`); } };
  type E = [string, string | null, string?];
  const make = (platform: string, list: E[], state: Record<string, string> = {}): any => {
    const all: E[] = [['media_player.p', null], ...list];
    return { language: 'en', devices: { d: { id: 'd', name: 'P' } },
      states: Object.fromEntries(all.map(([id]) => [id, { entity_id: id, state: state[id] ?? 'off', attributes: { friendly_name: 'P ' + id.split('.')[1] } }])),
      entities: Object.fromEntries(all.map(([id, cat, key]) => [id, { entity_id: id, device_id: 'd', platform, entity_category: cat, translation_key: key }])) };
  };
  const item = (h: any, row: any = {}): any => ({ id: 'media_player.p', so: h.states['media_player.p'], row });
  const Q: E[] = [['switch.fade', 'config', 'queue_crossfade'], ['switch.auto', 'config', 'queue_autoplay'], ['switch.loud', 'config', 'loudness'], ['button.fav', null, 'favorite_now_playing']];
  const ids = (l: any[]) => l.map((b) => b._dev);

  const ma = make('music_assistant', Q, { 'switch.auto': 'on' });
  eq('the queue comes along, after favourite', ids(deviceButtons(ma, item(ma), true)), ['button.fav', 'switch.auto', 'switch.fade']);
  eq('nothing when the device buttons are off', deviceButtons(ma, item(ma), false), []);
  eq('a tap turns it on and off', deviceButtons(ma, item(ma), true)[1].tap_action, { action: 'perform-action', perform_action: 'switch.toggle', target: { entity_id: 'switch.auto' } });
  const other = make('sonos', Q);
  eq('not for another integration', ids(deviceButtons(other, item(other), true)), ['button.fav']);
  const full = make('music_assistant', [...Q, ['select.a', null], ['select.b', null], ['select.c', null], ['select.d', null]]);
  eq('nothing is pushed out', deviceSiblings(full, 'media_player.p'), ['button.fav', 'switch.auto', 'switch.fade', 'select.a', 'select.b', 'select.c']);
  const no = make('music_assistant', Q, { 'switch.fade': 'unavailable' });
  eq('a player that cannot crossfade', shownSiblings(no, 'media_player.p'), ['button.fav', 'switch.auto']);
  no.states = { ...no.states, 'switch.fade': { ...no.states['switch.fade'], state: 'on' } };
  eq('and when it can again', shownSiblings(no, 'media_player.p'), ['button.fav', 'switch.auto', 'switch.fade']);
  eq('only on the player', ids(deviceButtons(ma, { id: 'button.fav', so: ma.states['button.fav'], row: {} } as any, true)), []);

  eq('switches to choose from', deviceSwitches(other, 'media_player.p'), ['switch.auto', 'switch.fade', 'switch.loud']);
  eq('chosen ones, in the order chosen', ids(switchButtons(other, item(other, { device_switches: ['switch.loud', 'switch.auto', 'switch.gone', 'switch.loud'] }), true)), ['switch.loud', 'switch.auto']);
  eq('one that comes by itself is not there twice', chosenSwitches(ma, 'media_player.p', ['switch.auto', 'switch.loud'], true), ['switch.loud']);
  eq('but is when the device buttons are off', chosenSwitches(ma, 'media_player.p', ['switch.auto', 'switch.loud'], false), ['switch.auto', 'switch.loud']);
  eq('a broken setting', chosenSwitches(ma, 'media_player.p', 'switch.auto', false), []);
  return { passed, failed, messages };
}
