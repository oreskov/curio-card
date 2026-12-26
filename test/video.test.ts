import { appIcon, appOf, canVideo, isVideo, skips, videoText } from '../src/engine/video';

/* Films, series and TV on a player: what counts as video, what is said about it, and which skip buttons it gets. */
export async function run() {
  let passed = 0, failed = 0; const messages: string[] = [];
  const eq = (name: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${name}: ${JSON.stringify(a)} is not ${JSON.stringify(b)}`); } };
  const so = (attributes: any, state = 'playing'): any => ({ entity_id: 'media_player.p', state, attributes });
  const on = (platform: string): any => ({ entities: { 'media_player.p': { platform } } });

  // music stays music, whatever plays it
  eq('a song', isVideo(so({ media_content_type: 'music', media_title: 'A' }), on('apple_tv')), false);
  eq('a song on a TV', isVideo(so({ media_content_type: 'music', device_class: 'tv' }), on('cast')), false);
  eq('an artist and no type', isVideo(so({ media_artist: 'B', device_class: 'tv' })), false);
  eq('a speaker that says nothing', isVideo(so({ media_title: 'A', app_name: 'Music Assistant' }), on('music_assistant')), false);
  eq('radio is a channel too', isVideo(so({ media_content_type: 'channel' }), on('sonos')), false);
  eq('nothing at all', isVideo(so({})), false);
  eq('another kind of entity', isVideo({ entity_id: 'light.a', state: 'on', attributes: { device_class: 'tv' } } as any), false);
  // video
  for (const t of ['movie', 'tvshow', 'video', 'episode']) eq(t, isVideo(so({ media_content_type: t }), on('kodi')), true);
  eq('a TV that is on', isVideo(so({ device_class: 'tv' }, 'on')), true);
  eq('a TV that is off', isVideo(so({ device_class: 'tv' }, 'off')), false);
  eq('Apple TV without a type', isVideo(so({ app_name: 'TV' }), on('apple_tv')), true);
  eq('Kodi at rest', isVideo(so({}, 'idle'), on('kodi')), false);
  // the editor
  eq('offered while off', canVideo(so({}, 'off'), on('kodi')), true);
  eq('not for speakers', canVideo(so({ device_class: 'speaker' }, 'off'), on('cast')), false);
  eq('not for music players', canVideo(so({}, 'off'), on('sonos')), false);
  // words
  eq('a series', videoText(so({ media_series_title: 'S', media_title: 'Ep', media_season: 2, media_episode: 4 }), 'Playing'), { title: 'S', line: 'S2 E4 · Ep', bare: false });
  eq('season 0 counts', videoText(so({ media_series_title: 'S', media_season: 0, media_episode: 1 }), ''), { title: 'S', line: 'S0 E1', bare: false });
  eq('a film', videoText(so({ media_title: 'F' }), 'Playing'), { title: 'F', line: '', bare: false });
  eq('only the app', videoText(so({ app_name: 'com.netflix.ninja' }, 'on'), 'On'), { title: 'Netflix', line: 'On', bare: true });
  eq('the app as the title', videoText(so({ media_title: 'YouTube', app_name: 'YouTube' }), 'On').bare, true);
  eq('an unknown package', appOf(so({ app_name: 'com.some.thing' })), '');
  eq('a source', appOf(so({ source: 'HDMI 1' })), 'HDMI 1');
  eq('icons', [appIcon('Netflix'), appIcon('HDMI 2'), appIcon('DR TV') ?? null], ['mdi:netflix', 'mdi:video-input-hdmi', null]);
  // the buttons beside play
  const both = { seconds: true, tracks: true }, sec = { seconds: true, tracks: false }, tr = { seconds: false, tracks: true };
  eq('a film', skips(undefined, true, false, false), sec);
  eq('a series', skips('auto', true, true, false), both);
  eq('a series on a small player', skips('auto', true, true, true), sec);
  eq('cannot seek', [skips('seconds', false, false, false), skips(undefined, false, true, true)], [tr, tr]);
  eq('chosen', [skips('tracks', true, false, true), skips('both', true, false, true), skips('seconds', true, true, false)], [tr, both, sec]);
  return { passed, failed, messages };
}
