/* Home Assistant does not hand its labels to cards, so they are asked for once. */
import type { HassLabel, HomeAssistant } from '../types';

let labels: Record<string, HassLabel> | undefined; let asked: Promise<void> | undefined;
export function loadLabels(h: HomeAssistant | undefined, done: () => void) {
  if (h?.labels || labels || typeof (h as any)?.callWS !== 'function') return;
  asked ??= (h as any).callWS({ type: 'config/label_registry/list' }).then((l: HassLabel[]) => { labels = Object.fromEntries((l ?? []).map((x) => [x.label_id, x])); }).catch(() => { labels = {}; }) as Promise<void>;
  asked.then(done);
}
export const labelsOf = (h: HomeAssistant | undefined): Record<string, HassLabel> => h?.labels ?? labels ?? {};
