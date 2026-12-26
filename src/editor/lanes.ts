/* Buttons moved about on a small copy of where they stand: drag one, or tap it and then the place. The same way as "Knapperne på kortet". */
import { html, nothing } from 'lit';
import type { Translator } from '../i18n';

export interface BoardItem { key: number; label: string; icon: unknown; lane: string; mark?: unknown; dim?: boolean }
export interface BoardHost { t: Translator; up(): void; s: { lane?: number } }

/** lanes: the places, from left to right. fixed: something between them that stands still, after the lane of that number.
    save: the buttons' new order, each with its lane, and which one was moved. more: what can be chosen for the button that is tapped */
export function laneBoard(h: BoardHost, label: string, hint: string, lanes: [string, string][], all: BoardItem[], save: (order: { key: number; lane: string }[], moved: number) => void, fixed?: { after: number; body: unknown }, more?: (key: number) => unknown) {
  const { t, s } = h; const items = lanes.flatMap(([l]) => all.filter((x) => x.lane === l)); const sel = items.find((x) => x.key === s.lane);
  const inLane = (l: string) => items.filter((x) => x.lane === l);
  /** gives back the button's new place in the list */
  const put = (key: number, lane: string, before?: number): number | undefined => {
    if (key === before) return key;
    const rest = lanes.map(([l]) => ({ l, keys: inLane(l).map((x) => x.key).filter((k) => k !== key) }));
    const to = rest.find((x) => x.l === lane)!; const at = before === undefined ? -1 : to.keys.indexOf(before);
    to.keys.splice(at < 0 ? to.keys.length : at, 0, key);
    const order = rest.flatMap((x) => x.keys.map((k) => ({ key: k, lane: x.l })));
    // the button is chosen no more, so the next tap doesn't move it again
    s.lane = undefined;
    if (order.every((o, i) => o.key === items[i]?.key && o.lane === items[i].lane)) { h.up(); return key; }
    save(order, key);
    return order.findIndex((o) => o.key === key);
  };
  const clear = (e: Event) => (e.currentTarget as HTMLElement).closest('.blcard')?.querySelectorAll('.over').forEach((x) => x.classList.remove('over'));
  const over = (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); (e.currentTarget as HTMLElement).classList.add('over'); };
  const leave = (e: DragEvent) => (e.currentTarget as HTMLElement).classList.remove('over');
  const drop = (e: DragEvent, lane: string, before?: number) => { e.preventDefault(); e.stopPropagation(); clear(e); const k = e.dataTransfer?.getData('text/plain'); if (k && items.some((x) => String(x.key) === k)) put(Number(k), lane, before); };
  // one step along: past the neighbour, or into the next lane
  const step = (d: -1 | 1) => {
    const l = inLane(sel!.lane).map((x) => x.key); const i = l.indexOf(sel!.key); const li = lanes.findIndex(([x]) => x === sel!.lane);
    s.lane = l[i + d] !== undefined ? put(sel!.key, sel!.lane, d < 0 ? l[i - 1] : l[i + 2]) : put(sel!.key, lanes[li + d][0], d < 0 ? undefined : inLane(lanes[li + d][0])[0]?.key);
    h.up();
  };
  const first = !!sel && sel.lane === lanes[0][0] && inLane(sel.lane)[0].key === sel.key; const last = !!sel && sel.lane === lanes[lanes.length - 1][0] && inLane(sel.lane).slice(-1)[0].key === sel.key;
  const under = sel && more ? more(sel.key) : nothing;
  return html`<div class="field mt bl lb"><label>${label}<small>${hint}</small></label>
    <div class="blcard ${sel ? 'picking' : ''}"><div class="blline" style="grid-template-columns:${lanes.map((_, i) => `minmax(0,1fr)${fixed?.after === i ? ' auto' : ''}`).join(' ')}">${lanes.map(([l, name], i) => html`<div class="bllane l-${lanes.length < 2 ? 'left' : i === 0 ? 'left' : i === lanes.length - 1 ? 'right' : 'center'}" data-lane=${l} @dragover=${over} @dragleave=${leave} @drop=${(e: DragEvent) => drop(e, l)} @click=${() => { if (sel) put(sel.key, l); }}>
        <span class="blname">${name}</span>${inLane(l).map((x) => html`<button class="blchip ${x === sel ? 'sel' : ''} ${x.dim ? 'hid' : ''}" draggable="true" title=${x.label} aria-pressed=${x === sel ? 'true' : 'false'}
          @dragstart=${(e: DragEvent) => { e.dataTransfer?.setData('text/plain', String(x.key)); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; }} @dragend=${clear} @dragover=${over} @dragleave=${leave} @drop=${(e: DragEvent) => drop(e, l, x.key)}
          @click=${(e: Event) => { e.stopPropagation(); s.lane = x === sel ? undefined : x.key; h.up(); }}><b class="nm">${x.icon}<span>${x.label}</span></b>${x.mark ?? nothing}</button>`)}</div>${fixed?.after === i ? html`<div class="blfix">${fixed.body}</div>` : nothing}`)}</div></div>
    <div class="orow">${sel ? html`<button class="link" ?disabled=${first} @click=${() => step(-1)}>← ${t('lb_left')}</button><button class="link" ?disabled=${last} @click=${() => step(1)}>${t('lb_right')} →</button>` : nothing}
      <small class="blhint">${sel ? t('lb_pick') : nothing}</small></div>${under !== nothing ? html`<div class="lbmore"><b class="nm">${sel!.icon}<span>${sel!.label}</span></b>${under}</div>` : nothing}</div>`;
}
/** the list in its new order. A button in the place it has anyway doesn't carry it, so it follows the shared choice */
export function placed<B extends { place?: unknown }>(list: B[], order: { key: number; lane: string }[], base: (i: number) => string): B[] {
  return order.map((o, i) => { const { place: _p, ...b } = list[o.key]; return (o.lane === base(i) ? b : { ...b, place: o.lane }) as B; });
}
