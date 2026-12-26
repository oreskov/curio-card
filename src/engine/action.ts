/* An action as it is sent: "current" in its data becomes the entity it belongs to, and an action that says nothing
   about where it goes is sent to that entity, when the service takes a target. */
import { revealAct } from '../reveal';
import type { ActionConfig, HomeAssistant } from '../types';

export function resolveAction(hass: HomeAssistant | undefined, id: string, action: ActionConfig, autoTarget = true): ActionConfig {
  const swap = (v: unknown): unknown =>
    v === 'current' ? id : Array.isArray(v) ? v.map(swap) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)])) : v;
  const a: any = swap(action);
  const svc: string | undefined = a.perform_action ?? a.service;
  if (autoTarget && (a.action === 'perform-action' || a.action === 'call-service') && svc) {
    const data = a.data ?? a.service_data ?? {};
    const tgt = a.target ?? {};
    const hasTarget = ['entity_id', 'device_id', 'area_id', 'floor_id', 'label_id'].some((k) => tgt[k] !== undefined || data[k] !== undefined);
    const [d, s] = svc.split('.');
    const accepts = !!(hass as any)?.services?.[d]?.[s]?.target;
    if (!hasTarget && accepts) a.target = { entity_id: id };
  }
  if ((a.action === 'toggle' || a.action === 'more-info') && !a.entity) a.entity = id;
  return a;
}

/** "Vis eller skjul Musik" */
export const sayReveal = (t: (k: string, d?: string) => string, r: { card: string; do?: string; page?: string }): string => t(r.page || r.do === 'show' ? 'rv_say_show' : r.do === 'hide' ? 'rv_say_hide' : 'rv_say').replace('{n}', r.card);
/** what a button without a name says when the pointer rests on it: what it is about, or else what a tap does */
export function tipOf(hass: HomeAssistant | undefined, t: (k: string, d?: string) => string, a: ActionConfig | undefined, entity?: string): string {
  const x: any = a ?? {}; const act: string = x.action ?? 'none'; if (act === 'menu') return t('bm_menu');
  const id = [x.entity, x.target?.entity_id, x.data?.entity_id, entity].flat().find((e) => typeof e === 'string' && hass?.states[e]) as string | undefined;
  const name = id ? String(hass!.states[id].attributes.friendly_name ?? id) : '';
  const rv = revealAct(x); if (rv) return sayReveal(t, rv);
  if (act === 'navigate') return `${t('a2_navigate')} ${String(x.navigation_path ?? '').replace(/^.*[/#]/, '').replace(/[-_]+/g, ' ')}`.trim();
  if (act === 'url') return t('a2_url');
  if (act === 'assist') return t('a2_assist');
  if (act === 'perform-action' || act === 'call-service') {
    const [d, s] = String(x.perform_action ?? x.service ?? '').split('.');
    const say = (hass as any)?.services?.[d]?.[s]?.name || (d === 'script' && hass?.states[`script.${s}`]?.attributes.friendly_name) || '';
    return [say, name].filter(Boolean).join(': ') || t('a2_perform');
  }
  if (act === 'toggle') return name ? `${t('a2_toggle')}: ${name}` : t('a2_toggle');
  return name || (act === 'more-info' ? t('a2_more_info') : '');
}
