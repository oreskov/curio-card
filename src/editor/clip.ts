/* The editor's clipboard: copy an entity with its settings, a colour rule, a button, a set of conditions or a card in a frame, and paste it into
   this card or another Curio card. Kept in localStorage, so it survives closing the dialog and moving to another dashboard. */
import type { Spot, Subject } from './clip-fit';

export type ClipKind = 'entity' | 'color' | 'button' | 'rules' | 'card';
/** where it was copied: the kind of place, the entity a button stood on, and what the conditions were about */
export interface ClipFrom { spot?: Spot; owner?: string; subject?: Subject }
export interface Clip { kind: ClipKind; data: unknown; label: string; at: number; from?: ClipFrom; /** it is to be moved: the original goes when it is pasted */ cut?: boolean }

const KEY = 'curio-card-clipboard';
const EVT = 'curio-clipboard';
let mem: Clip | null = null;

export function clipGet(): Clip | null {
  try { const v = localStorage.getItem(KEY); if (v) return JSON.parse(v) as Clip; } catch { /* private mode */ }
  return mem;
}

export function clipSet(kind: ClipKind, data: unknown, label: string, from?: ClipFrom, cut?: boolean) {
  mem = { kind, data: JSON.parse(JSON.stringify(data)), label, at: Date.now(), from, ...(cut ? { cut } : {}) };
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* private mode */ }
  window.dispatchEvent(new Event(EVT));
}

/** the same thing in the clipboard, as it is now */
export function clipKeep(p: Partial<Clip>) {
  const c = clipGet(); if (!c) return;
  mem = { ...c, ...p };
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* private mode */ }
}

export function clipClear() {
  mem = null;
  try { localStorage.removeItem(KEY); } catch { /* private mode */ }
  window.dispatchEvent(new Event(EVT));
}

/** a fresh copy of the data, when the clipboard holds this kind */
export function clipTake<T>(kind: ClipKind): T | undefined {
  const c = clipGet();
  return c && c.kind === kind ? (JSON.parse(JSON.stringify(c.data)) as T) : undefined;
}

/** call back when the clipboard changes, here or in another tab */
export function clipWatch(cb: () => void): () => void {
  const st = (e: StorageEvent) => { if (e.key === KEY) cb(); };
  window.addEventListener(EVT, cb);
  window.addEventListener('storage', st);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener('storage', st); };
}
