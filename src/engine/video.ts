/* Films, series and TV on a player. The card tells them from music by itself, and music is never touched: isVideo is false
   for it, and everything else follows from that. What a player tells varies a lot. Kodi and Apple TV give the series, the
   episode and the time; the Android TV remote only the app's name. */
import type { HassEntity, HomeAssistant } from '../types';

const MUSIC = new Set(['music', 'track', 'album', 'artist', 'playlist', 'podcast', 'composer', 'contributing_artist']);
const VIDEO = new Set(['movie', 'tvshow', 'video', 'episode', 'season']);
/** integrations that are always a screen, also when they don't say what plays */
const SCREENS = new Set(['apple_tv', 'androidtv', 'androidtv_remote', 'webostv', 'samsungtv', 'braviatv', 'philips_js', 'roku', 'vizio']);
/** integrations that play both music and video, and say which */
const MIXED = new Set(['kodi', 'plex', 'jellyfin', 'emby']);
const platformOf = (id: string, hass?: HomeAssistant) => String(hass?.entities?.[id]?.platform ?? '');

/** is it showing video, or TV, right now? */
export function isVideo(so?: HassEntity, hass?: HomeAssistant): boolean {
  if (!so || !so.entity_id.startsWith('media_player.') || ['off', 'standby', 'unavailable', 'unknown'].includes(so.state)) return false;
  const a = so.attributes;
  const type = String(a.media_content_type ?? '');
  if (MUSIC.has(type)) return false;
  if (VIDEO.has(type) || a.media_series_title) return true;
  if (a.media_artist) return false;
  return a.device_class === 'tv' || SCREENS.has(platformOf(so.entity_id, hass));
}

/** can it ever show video? The editor offers what belongs to video for these, also while they are off */
export function canVideo(so?: HassEntity, hass?: HomeAssistant): boolean {
  if (!so || !so.entity_id.startsWith('media_player.')) return false;
  const p = platformOf(so.entity_id, hass);
  return isVideo(so, hass) || so.attributes.device_class === 'tv' || SCREENS.has(p) || MIXED.has(p) || (p === 'cast' && so.attributes.device_class !== 'speaker');
}

/** names for the package ids an Android TV gives when it doesn't know the app */
const PACKAGES: Record<string, string> = {
  'com.netflix.ninja': 'Netflix', 'com.google.android.youtube.tv': 'YouTube', 'com.plexapp.android': 'Plex', 'org.xbmc.kodi': 'Kodi', 'com.disney.disneyplus': 'Disney+',
  'com.amazon.amazonvideo.livingroom': 'Prime Video', 'com.spotify.tv.android': 'Spotify', 'org.jellyfin.androidtv': 'Jellyfin',
};
/** the app or source in use. An id nobody can read is left out */
export function appOf(so?: HassEntity): string {
  const v = String(so?.attributes.app_name || so?.attributes.source || '');
  return PACKAGES[v] ?? (/^[a-z]\w*(\.\w+){2,}$/.test(v) ? '' : v);
}
export function appIcon(app: string): string | undefined {
  const k = app.toLowerCase();
  const known = ['netflix', 'youtube', 'plex', 'kodi', 'spotify', 'twitch', 'hulu'].find((x) => k.includes(x));
  return known ? `mdi:${known}` : k.startsWith('hdmi') ? 'mdi:video-input-hdmi' : undefined;
}
const has = (v: unknown) => v !== undefined && v !== null && v !== '';
/** "S2 E4", as much of it as is known */
const episode = (a: Record<string, any>) => [has(a.media_season) ? `S${a.media_season}` : '', has(a.media_episode) ? `E${a.media_episode}` : ''].filter(Boolean).join(' ');

/** the two lines of a video: a series by its name, a film by its title, a channel by its programme. When nothing says what
    plays (bare), it is the app and the state */
export function videoText(so: HassEntity, state: string): { title: string; line: string; bare: boolean } {
  const a = so.attributes;
  const app = appOf(so);
  if (a.media_series_title) return { title: String(a.media_series_title), line: [episode(a), a.media_title !== a.media_series_title ? a.media_title : ''].filter(Boolean).join(' · '), bare: false };
  if (a.media_title && a.media_title !== app) return { title: String(a.media_title), line: String(a.media_artist || (a.media_channel !== a.media_title ? a.media_channel : '') || episode(a) || ''), bare: false };
  return { title: app, line: state, bare: true };
}

/** what the buttons beside play do in a video: seconds, the previous and next one, or both */
export type Skip = 'auto' | 'seconds' | 'tracks' | 'both';
export function skips(mode: unknown, seek: boolean, series: boolean, small: boolean): { seconds: boolean; tracks: boolean } {
  if (!seek) return { seconds: false, tracks: true };
  if (mode === 'seconds') return { seconds: true, tracks: false };
  if (mode === 'tracks') return { seconds: false, tracks: true };
  // auto: a film has no next one, and a small player has room for three buttons
  return { seconds: true, tracks: mode === 'both' || (series && !small) };
}
