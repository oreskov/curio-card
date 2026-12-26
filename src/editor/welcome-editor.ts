/* The editor's page for mode: welcome: the blocks in their order, who sees each of them, and the sky.
   "See as" shows the card in the preview the way another person gets it. */
import { ownCorners, FIELDS, fielded, glowOf } from '../menu';
import { html, nothing, css, type LitElement } from 'lit';
import { pictureFailed, pictureOf } from '../pictures';
import { cssColor } from '../engine/color';
import type { Condition, HomeAssistant, Rule } from '../types';
import { areaIdOf, toNum } from '../engine/filter';
import type { Translator } from '../i18n';
import { I } from '../render/icons';
import { stateText } from '../engine/model';
import { pvShow } from '../arrange';
import { SCREENS, type Screen } from '../screen';
import { lineOf, MOMENT_COLOR, MOMENTS } from '../moments';
import { machineOf, machineRan, guessStory, isTime, readyMade, storiesFor, tellNow, tellsOf, type Tell } from '../stories';
import { THEMES } from '../themes/index';
import { LIGHT_THEMES } from '../scheme';
import { laneBoard, placed, type BoardItem } from './lanes';
import { btnsOf, canTell, isHead, laneOf, showOf, withMenus, type ButtonShow } from '../buttons';
import { tellsCard } from '../reveal';
import type { Spot } from './clip-fit';
import { buttonLanes } from '../welcome-data';
import { cardWho, whoMark } from './card-people';
import { all, asNow, clean, face, faces, flip, gen, initial, isMe, many, NEW, rest, same, see, seeAs, tidy, usersOf, versions, who, whoText, type User } from './viewers';
import { ALERT_LOOKS, ALERT_PLACES, type AlertLook, type AlertPlace, ALERT_PRESETS, AS, clockSpot, type ClockSpot, lookKey, type OwnLook, alertHits, blocksOf, BLOCK_TYPES, forScreen, LOOK, contentFor, dateText, defaultTap, DATE_FORMATS, DAY_PARTS, joinNames, nameOf, guessOwner, ownerOf, personIds, dayKey, priceNow, rowName, rowPic, rowsOf, whereOf, sees, shortOf, topicBits, topicsOf, TOPIC_TYPES, PLACES, PRICES, pricesOf, roomLimits, roomList, temp1, guessPrice, type PriceShow, weatherId, type Alert, type Block, type BlockContent, type BlockType, type PersonRow, type Topic, type Viewer, type WelcomeButton, type WelcomeConfig, type Who } from '../welcome-data';

export interface WelState {
  /** the open block, whose content is shown (all, or a user's id), the open topic and alert, and what is typed in the search */
  open?: number; tab?: string; topic?: string; words?: 'sun_texts' | 'pass_texts'; alert?: number; fold?: string; person?: number; pic?: 'busy' | 'bad'; btn?: number; lane?: number; q?: string;
  /** what a machine said after its run, by entity, while that is turned off */
  after?: Record<string, Tell[]>;
  /** the screen whose look is being set. Without it: every screen */
  screen?: Screen;
  /** the users from Home Assistant: asked for once, and only an administrator gets them */
  users?: Viewer[]; asked?: boolean;
}
/** what the page borrows from the card's editor */
export interface WelHost {
  hass?: HomeAssistant; t: Translator; c: WelcomeConfig; s: WelState;
  put(p: Partial<WelcomeConfig>): void;
  up(): void;
  /** the editor itself, for a picture that comes back later */
  host: LitElement;
  root(): ShadowRoot;
  segv(cur: string, opts: [string, string][], pick: (v: string) => void): unknown;
  dd(id: string, value: string, opts: [string, string, string?][], pick: (v: string) => void): unknown;
  blk(id: string, title: string, sum: string, keys: string[], body: () => unknown): unknown;
  swatches(cur: string | undefined, pick: (c: string | undefined) => void): unknown;
  /** what an action does, in a few words */
  does(a: any): string;
  action(id: string, label: string, a: any, set: (a: any) => void, own?: string, only?: string[], lone?: boolean): unknown;
  /** copy a button, and paste one that is copied */
  clip: { /** at: its list and row, and what happens to the open rows when one is put in under it or moved there */ btn(id: string, b: WelcomeButton, spot: Spot, label: string, at: { l: WelcomeButton[]; i: number; put: (l: any[]) => void; came: () => void; moved: () => void }): unknown; /** is it cut, and waiting to be pasted? */ cut(b: WelcomeButton): boolean; bar(spot: Spot, l: WelcomeButton[], set: (l: any[]) => void): unknown };
  rules(key: string, rules: Rule[], set: (r: Rule[]) => void, lead: string, add: string, first?: Condition, own?: string): unknown;
}
const ICON: Record<BlockType, string> = { clock: 'mdi:clock-outline', greeting: 'mdi:hand-wave-outline', sentence: 'mdi:text', alert: 'mdi:bell-alert-outline', weather: 'mdi:weather-partly-cloudy', people: 'mdi:account-group-outline', buttons: 'mdi:gesture-tap-button', sun: 'mdi:weather-sunset' };
/** every theme somebody sees on this card: a setting is offered when it does something for one of them */
const themesOn = (c: WelcomeConfig) => [c.theme, ...Object.values(c.looks ?? {}).map((l) => l?.theme ?? c.theme)].map((x) => (THEMES.includes(x as any) ? x! : 'glass'));
/* ---------------- what a block shows ---------------- */
const pick = (h: WelHost, value: string | undefined, domains: string[] | undefined, set: (v: string | undefined) => void, ph: string) => html`<curio-entity-pick .hass=${h.hass} .value=${value ?? ''} .domains=${domains} .placeholder=${ph} clearable
  @value-changed=${(e: CustomEvent) => { e.stopPropagation(); set(e.detail.value || undefined); }}></curio-entity-pick>`;
const text = (label: string, value: string | undefined, ph: string, set: (v: string | undefined) => void, hint = '') => html`<div class="field"><label>${label}</label>
  <input class="txt wide" .value=${value ?? ''} placeholder=${ph} @change=${(e: Event) => set((e.target as HTMLInputElement).value || undefined)} />${hint ? html`<p class="hint">${hint}</p>` : nothing}</div>`;
const flick = (label: string, desc: string, on: boolean, set: (v: boolean) => void) => html`<div class="tgl" role="switch" tabindex="0" aria-checked=${on} @click=${() => set(!on)} @keydown=${(e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(!on); } }}>
  <div>${label}${desc ? html`<small>${desc}</small>` : nothing}</div><span class="sw ${on ? 'on' : ''}"></span></div>`;
/** a picture of one's own: a file, which Home Assistant keeps like the pictures of persons, or an address */
function picture(h: WelHost, value: string | undefined, set: (v: string | undefined) => void) {
  const { t, s, hass } = h;
  const send = async (e: Event) => {
    const el = e.target as HTMLInputElement; const f = el.files?.[0]; el.value = ''; if (!f) return;
    s.pic = 'busy'; h.up();
    try {
      const d = new FormData(); d.append('file', f);
      const r = await (hass as any).fetchWithAuth('/api/image/upload', { method: 'POST', body: d });
      if (!r.ok) throw new Error(String(r.status));
      s.pic = undefined; set(`/api/image/serve/${(await r.json()).id}/512x512`);
    } catch { s.pic = 'bad'; }
    h.up();
  };
  return html`<div class="field"><label>${t('we_pic')}</label><div class="wup"><input class="txt wide" .value=${value ?? ''} placeholder="/local/kat.jpg" aria-label=${t('we_pic')} @change=${(e: Event) => set((e.target as HTMLInputElement).value.trim() || undefined)} />
    <label class="wfile">${t(s.pic === 'busy' ? 'we_pic_busy' : 'we_pic_up')}<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" ?disabled=${s.pic === 'busy'} @change=${send} /></label></div>
    ${s.pic === 'bad' ? html`<p class="hint">${t('we_pic_bad')}</p>` : nothing}</div>`;
}
/** the kinds of entity that can tell whether someone is home */
const PRESENCE = ['person', 'device_tracker', 'binary_sensor', 'input_boolean', 'switch', 'group', 'sensor', 'input_select'];
/** who the block is about: persons, and any other entity that knows whether someone is home, each with its own name and icon */
function persons(h: WelHost, o: BlockContent, set: (p: BlockContent) => void) {
  const { t, s, hass } = h; const all = personIds(hass!); const l = rowsOf(hass!, o.people); const greets = o.name === 'home';
  const put = (n: PersonRow[]) => {
    const w = n.map((x) => { const y = clean(x); return Object.keys(y).length === 1 ? y.entity : y; });
    // every person and nothing else is what the block does by itself, also for persons added later
    set({ people: JSON.stringify(w) === JSON.stringify(all) ? undefined : w });
  };
  const upd = (i: number, p: Partial<PersonRow>) => put(l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  // another entity on a person's row still is that person, so the picture and the name stay
  const swap = (i: number, id: string) => { const x = l[i]; upd(i, { entity: id, person: id.startsWith('person.') ? undefined : x.person ?? (x.entity.startsWith('person.') ? x.entity : undefined) }); };
  const left = all.filter((id) => !l.some((x) => x.entity === id || x.person === id));
  return html`<div class="field"><label>${t('we_people')}<small>${t('we_people_d')}</small></label>${l.map((x, i) => {
    const so = hass!.states[x.entity]; const open = s.person === i; const name = rowName(hass!, x); const isP = x.entity.startsWith('person.'); const raw = rowPic(hass!, x); const pic = pictureOf(raw, x.entity, h.host);
    const ask = !greets && !isP && !x.person && !raw ? guessOwner(hass!, x) ?? ownerOf(hass!, x.entity) : undefined; const face = ask ? hass!.states[ask].attributes.entity_picture as string | undefined : undefined; const shown = pictureOf(face, ask ?? '', h.host);
    return html`<div class="wrow ${open ? 'op' : ''}"><button class="wmain ${greets ? '' : 'wic'}" aria-expanded=${open} @click=${() => { s.person = open ? undefined : i; h.up(); }}>${greets ? nothing : pic ? html`<img class="wpic" src=${pic} alt="" @error=${() => pictureFailed(pic, x.entity, h.host)}>` : x.icon ? html`<ha-icon .icon=${x.icon}></ha-icon>` : html`<span class="wpic">${initial(name)}</span>`}<span><b>${name}</b><small>${so ? whereOf(hass!, so, t) : t('ep_missing')} · ${x.entity}</small></span></button>
      ${tools(t, i, l.length, (d) => { s.person = undefined; put(move(l, i, d)); }, () => { s.person = undefined; put(l.filter((_, k) => k !== i)); })}</div>
      ${open ? html`<div class="wsub"><div class="field"><label>${t('we_entity')}</label><curio-entity-pick .hass=${hass} .value=${x.entity} .domains=${PRESENCE} .exclude=${l.filter((_, k) => k !== i).map((y) => y.entity)} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); if (e.detail.value) swap(i, e.detail.value); }}></curio-entity-pick></div>
        ${isP ? nothing : html`<div class="field"><label>${t(greets ? 'we_pname' : 'we_pfrom')}</label>${pick(h, x.person, ['person'], (v) => upd(i, { person: v }), t('we_pnone'))}</div>`}
        <div class=${greets ? '' : 'two'}>${text(t('ed_name_mode'), x.name, so ? rowName(hass!, { ...x, name: undefined }) : '', (v) => upd(i, { name: v }))}
        ${greets ? nothing : html`<div class="field"><label>${t('ed_icon_own')}</label><curio-icon-pick .hass=${hass} .value=${x.icon ?? ''} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); upd(i, { icon: e.detail.value || undefined, ...(e.detail.value ? { picture: undefined } : {}) }); }}></curio-icon-pick></div>`}</div>
        ${greets ? nothing : picture(h, x.picture, (v) => upd(i, { picture: v, ...(v ? { icon: undefined } : {}) }))}</div>` : nothing}
      ${face ? html`<button class="wask" @click=${() => upd(i, { person: ask, icon: undefined })}>${shown ? html`<img class="wpic" src=${shown} alt="" @error=${() => pictureFailed(shown, ask!, h.host)}>` : html`<span class="wpic">${initial(nameOf(hass!, ask!))}</span>`}<span>${t('we_pask').replace('{n}', nameOf(hass!, ask!))}</span></button>` : nothing}`;
  })}
    <curio-entity-pick class="padd" .hass=${hass} .value=${''} .domains=${PRESENCE} .exclude=${l.map((x) => x.entity)} .placeholder=${t('we_padd')} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); const el = e.target as any; const id = e.detail.value; el.value = ''; if (id) put([...l, { entity: id }]); }}></curio-entity-pick>
    ${left.length ? html`<div class="adds">${left.map((id) => html`<button @click=${() => put([...l, { entity: id }])}>+ ${nameOf(hass!, id)}</button>`)}</div>` : nothing}</div>`;
}
/** a list of entities to count, for lamps and for doors and windows. Nothing chosen means all of them */
const counted = (h: WelHost, label: string, hint: string, list: string[], domains: string[], ph: [none: string, more: string], set: (l: string[] | undefined) => void) => html`<div class="field"><label>${label}<small>${hint}</small></label>
  ${list.map((x, i) => html`<div class="wrow"><span class="wmain"><b>${h.hass!.states[x] ? nameOf(h.hass!, x) : x}</b></span><div class="tools"><button title=${h.t('ed_remove')} aria-label=${h.t('ed_remove')} @click=${() => { const n = list.filter((_, k) => k !== i); set(n.length ? n : undefined); }}>${I.x}</button></div></div>`)}
  <curio-entity-pick .hass=${h.hass} .value=${''} .domains=${domains} .exclude=${list} .placeholder=${ph[list.length ? 1 : 0]} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); const el = e.target as any; const v = e.detail.value; el.value = ''; if (v && !list.includes(v)) set([...list, v]); }}></curio-entity-pick></div>`;
/** the rooms the card counts right now, with their numbers. A press takes one out or in */
function rooms(h: WelHost, x: Topic, set: (p: Partial<Topic>) => void) {
  const { t } = h; const l = roomList(h.hass!, x); if (!l.length) return nothing; const auto = !(Array.isArray(x.entities) && x.entities.length); const lang = h.hass!.locale?.language ?? 'en';
  const on = l.filter((r) => !r.out); const off = l.filter((r) => r.out); const w = Array.isArray(x.without) ? x.without : [], a = Array.isArray(x.also) ? x.also : [];
  const list = (y: string[]) => (y.length ? y : undefined);
  const press = (id: string, out: boolean) => {
    const w1 = w.filter((y) => y !== id), a1 = a.filter((y) => y !== id); if (!out) return set({ also: list(a1), without: list([...w1, id]) });
    // back in: when the card would leave it out by itself, it has to be asked for
    const self = roomList(h.hass!, { ...x, without: w1, also: a1 }).find((r) => r.id === id)?.out; set({ without: list(w1), also: list(self ? [...a1, id] : a1) });
  };
  const chip = (r: (typeof l)[number]) => html`<button class="al ${r.out ? '' : 'on'}" aria-pressed=${!r.out} ?disabled=${!r.out && on.length === 1} @click=${() => press(r.id, !!r.out)}>${r.name} <b>${temp1(r.v, lang)}</b>${r.out && r.out !== 'you' ? html`<small>${t('we_rout_' + r.out)}</small>` : nothing}</button>`;
  const mean = html`<p class="hint">${t('we_rmean').replace('{n}', String(on.length)).replace('{t}', temp1(on.reduce((s, r) => s + r.v, 0) / (on.length || 1), lang))}</p>`;
  return auto ? html`<div class="field wrooms"><label>${t('we_rcount')}<small>${t('we_rcount_d')}</small></label><div class="wwho">${on.map(chip)}</div>${mean}${off.length ? html`<label class="wout">${t('we_rout')}</label><div class="wwho">${off.map(chip)}</div>` : nothing}</div>` : mean;
}
function move<T>(l: T[], i: number, d: number): T[] { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return n; [n[i], n[j]] = [n[j], n[i]]; return n; }
const tools = (t: Translator, i: number, n: number, mv: (d: number) => void, del: () => void, more: unknown = nothing) => html`<div class="tools">
  <button title=${t('ed_up')} aria-label=${t('ed_up')} ?disabled=${i === 0} @click=${() => mv(-1)}>${I.up}</button><button title=${t('ed_down')} aria-label=${t('ed_down')} ?disabled=${i === n - 1} @click=${() => mv(1)}>${I.down}</button>
  ${more}<button title=${t('ed_remove')} aria-label=${t('ed_remove')} @click=${del}>${I.x}</button></div>`;

/** the person's own words for the sun's moments. They belong to the card, so the sentence and the journey say the same */
function sunWords(h: WelHost, pass = false) {
  const { t, s } = h; const key = pass ? 'pass_texts' : 'sun_texts'; const w = h.c[key] ?? {}; const n = Object.keys(w).length; const open = s.words === key;
  return html`<button class="link" aria-expanded=${open} @click=${() => { s.words = open ? undefined : key; h.up(); }}>${t(pass ? 'we_pass_words' : 'we_words')}${n ? ` (${n})` : ''}</button>
    ${open ? html`<div class="wsay">${pass ? nothing : html`<p class="hint">${t('we_words_d')}</p>`}${MOMENTS.map((k) => html`<div style="--c:${MOMENT_COLOR[k]}">${text(t('mo_' + k), w[k], pass ? t(`mo_${k}_n`) : lineOf(t(`mo_${k}_l`), 0), (v) => { const x = clean({ ...w, [k]: v }); h.put({ [key]: Object.keys(x).length ? x : undefined }); })}</div>`)}</div>` : nothing}`;
}
/** the sun tells by itself when it reaches a moment. It can be seen at once in the preview */
function passing(h: WelHost, b: Block, set: (p: Partial<Block>) => void, small: boolean) {
  const { t } = h; const greet = blocksOf(h.c).some((x) => x.type === 'greeting');
  return html`${flick(t('we_pass'), t('we_pass_d'), !!b.pass, (v) => set({ pass: v ? 'under' : undefined }))}
    ${b.pass ? html`${small ? html`<p class="hint">${t('we_pass_small')}</p>` : greet ? html`<div class="field mt"><label>${t('we_pass_where')}</label>${h.segv(b.pass, [['under', t('we_pass_under')], ['greeting', t('we_pass_greeting')]], (v) => set({ pass: v as 'under' | 'greeting' }))}</div>` : nothing}
      <div class="field mt"><label>${t('we_pass_time')}</label>${h.segv(String(b.pass_time ?? 1), [['1', '1'], ['2', '2'], ['5', '5'], ['10', '10']], (v) => set({ pass_time: v === '1' ? undefined : Number(v) }))}</div>
      <div class="field mt"><label>${t('we_pass_see')}</label><div class="adds">${MOMENTS.map((k) => html`<button @click=${() => { AS.show = { k, n: (AS.show?.n ?? 0) + 1 }; AS.on.forEach((f) => f()); }}><ha-icon icon="mdi:play" class="mini"></ha-icon>${t('mo_' + k)}</button>`)}</div></div>${sunWords(h, true)}` : nothing}`;
}
/** what an entity says, one row of words for each situation */
function story(h: WelHost, x: Topic, i: number, upd: (p: Partial<Topic>) => void) {
  const { t, s, hass } = h; const l = Array.isArray(x.tells) ? x.tells : []; const so = x.entity ? hass!.states[x.entity] : undefined; const now = so ? tellNow(hass!, x.entity!, l) : -1;
  const put = (n: Tell[]) => upd({ tells: n.length ? n.map(clean) : undefined }); const one = (k: number, p: Partial<Tell>) => put(l.map((y, j) => (j === k ? { ...y, ...p } : y)));
  // ready-made words may take the place of other ready-made ones, and of nothing else
  const free = readyMade(l, t);
  const choose = (v?: string) => { const st = v ? hass!.states[v] : undefined; const g = st && free ? guessStory(st) : undefined; upd({ entity: v, ...(g ? { tells: tellsOf(g, t, st) } : st && !l.length ? { tells: [{ text: isTime(st) ? '{om}: {name}.' : '{name}: {state}.' }] } : {}) }); };
  return html`<div class="field"><label>${t('we_from')}</label>${pick(h, x.entity, undefined, choose, t('sp_level_ph'))}</div>
    ${so && free ? html`<div class="field"><label>${t('we_ready')}</label><div class="adds">${storiesFor(so).map((k) => html`<button @click=${() => put(tellsOf(k, t, so))}>${t('st_' + k)}</button>`)}</div></div>` : nothing}
    ${so && machineOf(so, l) ? html`<div class="field"><label>${t('we_mach')}</label>${h.segv(l.length > 1 ? 'both' : 'run', [['run', t('we_mach_run')], ['both', t('we_mach_both')]], (v) => {
      // what was written about the time after is kept, in case it is wanted back
      if (v === 'run' && l.length > 1) { (s.after ??= {})[x.entity!] = l.slice(1); put(l.slice(0, 1)); }
      if (v === 'both' && l.length === 1) put([l[0], ...(s.after?.[x.entity!] ?? tellsOf(guessStory(so) === 'dishes' || l[0].text === t('st_dishes_1') ? 'dishes' : 'washer', t, so).slice(1))]);
    })}<p class="hint">${t(l.length < 2 ? 'we_mach_d1' : tellNow(hass!, x.entity!, l) === 0 ? 'we_mach_on' : (() => { const e = machineRan(hass!, x.entity!, l)?.end; return typeof e === 'number' ? 'we_mach_ran' : e === null ? 'we_mach_no' : 'we_mach_q'; })())}</p></div>` : nothing}
    ${so && isTime(so) ? html`<div class="field"><label>${t('we_within')}</label><input class="txt wide" type="number" min="0" .value=${String(x.within ?? 24)} @change=${(e: Event) => { const v = (e.target as HTMLInputElement).value; upd({ within: v === '' || Number(v) === 24 ? undefined : Number(v) }); }} /><p class="hint">${t('we_within_d')}</p></div>` : nothing}
    ${so ? html`${l.length ? html`<div class="field"><label>${t('we_sits')}<small>${t('we_sits_d')}</small></label></div>` : nothing}${l.map((y, k) => html`<div class="tell ${k === now ? 'on' : ''}">
        ${y.when?.length || k < l.length - 1 || l.length === 1 ? nothing : html`<p class="hint">${t('we_else')}</p>`}
        ${h.rules(`wy-${s.open}-${s.tab ?? ''}-${i}-${k}`, y.when ?? [], (r) => one(k, { when: r.length ? r : undefined }), t('we_when'), t('we_whenadd'), { field: 'state', operator: 'is', value: '' }, x.entity)}
        <div class="tl"><input class="txt wide" .value=${y.text ?? ''} aria-label=${t('we_says')} placeholder=${t(y.quiet ? 'we_quiet_tell' : 'we_tell_ph')} @change=${(e: Event) => { const v = (e.target as HTMLInputElement).value; one(k, { text: v, ...(v ? { quiet: undefined } : {}) }); }} />${tools(t, k, l.length, (d) => put(move(l, k, d)), () => put(l.filter((_, j) => j !== k)))}</div>${!y.text && y.when?.length ? flick(t('we_quiet_opt'), '', !!y.quiet, (v) => one(k, { quiet: v || undefined })) : nothing}</div>`)}
      <div class="adds"><button @click=${() => put([...l, { when: [{ conditions: [{ field: 'state', operator: 'is', value: so.state }] }], text: '' }])}>+ ${t('we_tell_add')}</button></div><p class="hint">${t('we_tell_d')}</p>` : nothing}`;
}

function topics(h: WelHost, o: BlockContent, set: (p: BlockContent) => void) {
  const { t, s, hass } = h; const l = topicsOf(o); const lang = hass!.locale?.language ?? hass!.language ?? 'en';
  const put = (n: Topic[]) => set({ topics: n.map((x) => { const y = clean(x); return Object.keys(y).length === 1 ? y.type : y; }) });
  const upd = (i: number, p: Partial<Topic>) => put(l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const areas = Object.values(hass!.areas ?? {}).map((a) => [a.area_id, a.name, a.icon || 'mdi:sofa'] as [string, string, string]).sort((a, b) => a[1].localeCompare(b[1]));
  // one more price begins with the same sensor, and the first of the others that is not told yet
  const another = (): Topic => { const p = l.find((y) => y.type === 'price' && y.entity); if (!p) return { type: 'price' }; const id = pricesOf(hass!, p.entity!).length > 1 ? p.entity : undefined; return { type: 'price', entity: id, show: PRICES.find((k) => !l.some((y) => y.type === 'price' && (y.show ?? 'now') === k)), ...(p.place ? { place: p.place, look: p.look, size: p.size } : {}) }; };
  const num = (i: number, k: 'low' | 'high', label: string, ph?: number) => html`<div class="field"><label>${label}</label><input class="txt wide" type="number" step="any" .value=${l[i][k] === undefined ? '' : String(l[i][k])} placeholder=${ph ?? t('ed_auto')}
    @change=${(e: Event) => { const v = (e.target as HTMLInputElement).value; upd(i, { [k]: v === '' ? undefined : Number(v) }); }} /></div>`;
  // a rule for the sentence begins with what the sentence is about, and with a number it begins at "above 0"
  const start = (x: Topic): Condition => { const so = x.entity ? hass!.states[x.entity] : undefined; const wid = x.type === 'weather' && !so ? weatherId(hass!, h.c) : undefined;
    return so ? (toNum(so.state as any) !== null ? { field: 'state', operator: 'gt', value: '0' } : { field: 'state', operator: 'is', value: '' }) : { field: 'state', operator: 'is', value: '', entity: wid ?? (x.type === 'sun' ? 'sun.sun' : '') }; };
  // a price nobody can call cheap or expensive is told by its number, so there the number is not a choice
  const rated = (x: Topic) => { const so = x.entity ? hass!.states[x.entity] : undefined; return !!so && !!priceNow(so, x, Date.now(), (d) => dayKey(d, hass!)).level; };
  // the other prices are worked out from the hours the sensor knows. One that knows none holds the price itself
  const knows = (id?: string) => !!id && pricesOf(hass!, id).length > 1;
  const price = (x: Topic, i: number) => { const show = x.show ?? 'now'; const other = show !== 'now';
    const choose = (id?: string) => { const g = id && !knows(id) ? guessPrice(hass!, id) : undefined; const sh = g ?? x.show; upd(i, { entity: id, show: sh, as_is: id && sh && sh !== 'now' && !knows(id) ? true : undefined }); };
    return html`<div class="field"><label>${t('we_price')}</label>${pick(h, x.entity, ['sensor', 'number', 'input_number'], choose, t('sp_level_ph'))}</div>
      <div class="field"><label>${t('we_which')}</label>${h.dd(`wp-${s.tab}-${i}`, show, PRICES.map((k) => [k, t('we_pr_' + k)] as [string, string]), (v) => upd(i, { show: v === 'now' ? undefined : (v as PriceShow), as_is: v !== 'now' && x.entity && !knows(x.entity) ? true : undefined }))}
        ${other && x.as_is ? html`<p class="hint">${t('we_pr_asis')}</p>` : show === 'best' ? html`<p class="hint">${t('we_pr_best_d')}</p>` : show.startsWith('tomorrow') ? html`<p class="hint">${t('we_pr_tm_d')}</p>` : nothing}</div>
      ${other ? nothing : html`<div class="two">${num(i, 'low', t('we_low'))}${num(i, 'high', t('we_high'))}</div><p class="hint">${t('we_price_d')}</p>${rated(x) ? flick(t('we_amount'), '', x.amount !== false, (v) => upd(i, { amount: v ? undefined : false })) : nothing}`}`; };
  const screens = SCREENS.map((x) => forScreen(h.c, x)); const small = screens.every((x) => x.size === 'compact'); const on = (k: string) => blocksOf(h.c).some((b) => b.type === k);
  // in the sentence with the others, or a place of its own with its own look
  // beside a clock that is larger or smaller than usual, a sentence grows with it until it gets a size of its own
  const byClock = (x: Topic) => x.place === 'clock' && blocksOf(h.c).some((b) => b.type === 'clock' && b.size && b.size !== 'm');
  // room by room each room has its own name, so there is none to write
  const perRoom = (x: Topic) => x.type === 'rooms' && (x.tell === 'each' || x.tell === 'odd');
  // the name by the number. Empty shows the one the card uses now, and your own sentence is only used whole as text
  const named = (x: Topic, i: number) => { const said = topicBits(hass!, h.c, x, t, lang); const now = said?.length ? shortOf(hass!, h.c, { ...x, label: undefined }, said, t, lang, false) : undefined;
    const own = x.type === 'story' || x.type === 'text';
    return text(t('we_label'), x.label, now?.l || (own && x.entity && hass!.states[x.entity] ? nameOf(hass!, x.entity) : '') || t('ed_auto'), (v) => upd(i, { label: v }), t(!own ? 'we_label_d' : now && !now.v ? 'we_label_all' : 'we_label_own')); };
  const stand = (x: Topic, i: number) => { const look = x.look ?? 'pill';
    return html`<div class="field wplace"><label>${t('we_place')}</label><div class="wwho">${(['', ...PLACES] as const).map((k) => html`<button class="al ${(x.place ?? '') === k ? 'on' : ''}" aria-pressed=${(x.place ?? '') === k} @click=${() => upd(i, { place: k || undefined })}>${t('we_pl_' + (k || 'in'))}</button>`)}</div>
        ${x.place && x.place !== 'text' && small ? html`<p class="hint">${t('we_pl_small')}</p>` : x.place === 'clock' && !on('clock') ? html`<p class="hint">${t('we_pl_noclock')}</p>` : x.place === 'sun' && !on('sun') ? html`<p class="hint">${t('we_pl_nosun')}</p>` : nothing}</div>
      ${x.place ? html`<div class="field"><label>${t('we_lk')}</label>${h.segv(look, [['text', t('we_lk_text')], ['pill', t('we_lk_pill')], ...(small && look !== 'tile' ? [] : [['tile', t('we_lk_tile')] as [string, string]]), ['number', t('we_lk_number')]], (v) => upd(i, { look: v === 'pill' ? undefined : (v as 'text') }))}</div>
        ${look === 'text' || perRoom(x) ? nothing : named(x, i)}
        <div class="two"><div class="field"><label>${t('ed_size')}</label>${byClock(x) ? h.segv(x.size ?? '', [['', t('we_sz_clock')], ['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL']], (v) => upd(i, { size: (v || undefined) as Topic['size'] })) : h.segv(x.size ?? 'm', [['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL']], (v) => upd(i, { size: v === 'm' ? undefined : (v as 's') }))}</div>
          <div class="field"><label>${t('sp_color')}</label>${h.swatches(x.color, (v) => upd(i, { color: v }))}</div></div>
        ${look === 'number' ? nothing : html`${x.icon || shortOf(hass!, h.c, x, topicBits(hass!, h.c, x, t, lang) ?? [], t, lang, false).icon ? flick(t('ed_icon'), '', x.icon !== 'none', (v) => upd(i, { icon: v ? undefined : 'none' })) : nothing}
          ${x.icon === 'none' ? nothing : html`<div class="field mt"><label>${t('ed_icon_own')}</label><curio-icon-pick .hass=${hass} .value=${x.icon ?? ''} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); upd(i, { icon: e.detail.value || undefined }); }}></curio-icon-pick></div>`}`}` : nothing}`; };
  const body = (x: Topic, i: number) => html`<div class="wsub">
    ${x.type === 'weather' ? html`<div class="field"><label>${t('we_wfrom')}</label>${pick(h, x.entity, ['weather'], (v) => upd(i, { entity: v }), t('we_wsame'))}</div>` : nothing}
    ${x.type === 'lights' || x.type === 'open' ? html`<div class="field"><label>${t('we_where')}</label>${h.dd(`wt-${s.tab}-${i}`, x.area ?? '', [['', t('sp_house'), 'mdi:home'], ...areas], (v) => upd(i, { area: v || undefined }))}</div>` : nothing}
    ${x.type === 'open' ? counted(h, t('we_doors'), t('we_doors_d'), Array.isArray(x.entities) ? x.entities : [], ['binary_sensor', 'cover', 'group', 'input_boolean'], [t('we_door_all'), t('we_door_add')], (l) => upd(i, { entities: l })) : nothing}
    ${x.type === 'rooms' ? html`${counted(h, t('we_rooms'), t('we_rooms_d'), Array.isArray(x.entities) ? x.entities : [], ['sensor', 'climate'], [t('we_rooms_all'), t('we_rooms_add')], (l) => upd(i, { entities: l }))}${rooms(h, x, (p) => upd(i, p))}
      <div class="field"><label>${t('we_rtell')}</label>${h.dd(`wr-${s.tab}-${i}`, x.tell ?? 'mean', [['mean', t('we_rt_mean')], ['each', t('we_rt_each')], ['odd', t('we_rt_odd')]], (v) => upd(i, { tell: v === 'mean' ? undefined : (v as 'each' | 'odd') }))}</div>
      ${x.tell === 'odd' ? html`<div class="two">${num(i, 'low', t('we_rlow'), roomLimits(hass!, {}).low)}${num(i, 'high', t('we_rhigh'), roomLimits(hass!, {}).high)}</div>` : flick(t('we_rheat'), '', x.heating !== false, (v) => upd(i, { heating: v ? undefined : false }))}` : nothing}
    ${x.type === 'price' ? price(x, i) : nothing}
    ${x.type === 'calendar' ? html`<div class="field"><label>${t('we_cal')}</label>${pick(h, x.entity, ['calendar'], (v) => upd(i, { entity: v }), t('sp_level_ph'))}</div>` : nothing}
    ${x.type === 'story' ? story(h, x, i, (p) => upd(i, p)) : nothing}
    ${x.type === 'sun' ? html`${hass!.states['sun.sun'] ? nothing : html`<p class="hint">${t('sp_sun_no')}</p>`}<div class="field"><label>${t('we_moments')}</label><div class="wwho">${MOMENTS.map((k) => { const own = Array.isArray(x.moments) && x.moments.length ? x.moments : [...MOMENTS]; const on = own.includes(k); return html`<button class="al ${on ? 'on' : ''}" aria-pressed=${on} ?disabled=${on && own.length === 1} @click=${() => { const n = MOMENTS.filter((y) => (y === k ? !on : own.includes(y))); upd(i, { moments: n.length === MOMENTS.length ? undefined : n }); }}>${t('mo_' + k)}</button>`; })}</div></div>${sunWords(h)}` : nothing}
    ${x.type === 'text' ? html`<div class="field"><label>${t('we_from')}</label>${pick(h, x.entity, undefined, (v) => upd(i, { entity: v }), t('sp_level_ph'))}</div>
      ${text(t('we_text'), x.text, x.entity ? '{name}: {state}.' : t('we_text_ph'), (v) => upd(i, { text: v }), t('we_text_d'))}` : nothing}
    ${stand(x, i)}
    <div class="field wall"><label>${t('we_whole')}<small>${t(x.type !== 'story' ? 'we_whole_d' : (Array.isArray(x.tells) ? x.tells : []).some((y) => y.quiet) ? 'we_whole_q' : 'we_whole_s')}</small></label>
    ${h.rules(`wt-${s.open}-${s.tab ?? ''}-${i}`, x.only_if ?? [], (r) => upd(i, { only_if: r.length ? r : undefined }), t('we_only_when'), t('we_add_when'), start(x), x.entity && hass!.states[x.entity] ? x.entity : undefined)}</div></div>`;
  return html`<div class="field"><label>${t('we_tells')}</label>${l.map((x, i) => {
    const says = topicBits(hass!, h.c, x, t, lang)?.map((b) => b.v).join(''); const k = `${s.tab ?? ''}-${i}`; const open = s.topic === k;
    return html`<div class="wrow ${open ? 'op' : ''}"><button class="wmain" aria-expanded=${open} @click=${() => { s.topic = open ? undefined : k; h.up(); }}><b>${x.type === 'price' && x.show && x.show !== 'now' ? t('we_pr_' + x.show) : t('we_t_' + x.type)}${x.place ? html`<i class="wat">${t('we_pl_' + x.place)}</i>` : nothing}</b><small>${says || t(x.type === 'price' || x.type === 'calendar' || x.type === 'text' || x.type === 'story' ? (x.entity || x.text ? 'we_silent' : 'we_choose') : 'we_silent')}</small></button>
      ${tools(t, i, l.length, (d) => { s.topic = undefined; put(move(l, i, d)); }, () => { s.topic = undefined; put(l.filter((_, j) => j !== i)); })}</div>${open ? body(x, i) : nothing}`;
  })}
    <div class="adds">${TOPIC_TYPES.filter((x) => x === 'text' || x === 'calendar' || x === 'story' || x === 'price' || x === 'rooms' || !l.some((y) => y.type === x)).map((x) => html`<button @click=${() => { if (x !== 'weather' && x !== 'lights' && x !== 'open' && x !== 'sun') s.topic = `${s.tab ?? ''}-${l.length}`; put([...l, x === 'price' ? another() : { type: x }]); }}>+ ${t('we_t_' + x)}</button>`)}</div></div>`;
}

/** "Hvem ser den?" at the top of a button or a message. With one person in the house there is nothing to choose */
const whoOne = (h: WelHost, w: Who, us: User[], set: (w: Who) => void) => (us.length < 2 && all(w) ? nothing : who(h, w, us, set));
/** where a message stands and how it looks: for all of them, or for one */
function spot(h: WelHost, place: AlertPlace | undefined, look: AlertLook | undefined, set: (p: { place?: AlertPlace; look?: AlertLook }) => void, one: boolean) {
  const { t } = h; const small = SCREENS.every((x) => forScreen(h.c, x).size === 'compact'); const on = (k: string) => blocksOf(h.c).some((b) => b.type === k); const at = place ?? (one ? '' : 'text');
  return html`<div class="field"><label>${t('wm_place')}</label><div class="wwho">${[...(one ? [''] : []), ...ALERT_PLACES].map((k) => html`<button class="al ${at === k ? 'on' : ''}" aria-pressed=${at === k} @click=${() => set({ place: !k || (!one && k === 'text') ? undefined : (k as AlertPlace), look })}>${t(k ? 'wm_pl_' + k : 'wm_same')}</button>`)}</div>
      ${small && at && at !== 'text' && at !== 'top' ? html`<p class="hint">${t('wm_small')}</p>` : at === 'clock' && !on('clock') ? html`<p class="hint">${t('we_pl_noclock')}</p>` : at === 'sun' && !on('sun') ? html`<p class="hint">${t('we_pl_nosun')}</p>` : nothing}</div>
    <div class="field"><label>${t('wm_look')}</label><div class="wwho">${[...(one ? [''] : []), ...ALERT_LOOKS].map((k) => { const cur = look ?? (one ? '' : 'card'); return html`<button class="al ${cur === k ? 'on' : ''}" aria-pressed=${cur === k} @click=${() => set({ place, look: !k || (!one && k === 'card') ? undefined : (k as AlertLook) })}>${t(k ? 'wm_lk_' + k : 'wm_same')}</button>`; })}</div></div>`;
}
/** a choice most people never need: folded, with what it is set to now */
const fold = (h: WelHost, id: string, title: string, sum: string, body: () => unknown) => { const open = h.s.fold === id;
  return html`<div class="wrow ${open ? 'op' : ''}"><button class="wmain" aria-expanded=${open} @click=${() => { h.s.fold = open ? undefined : id; h.s.btn = undefined; h.up(); }}><b>${title}</b><small>${sum}</small></button></div>${open ? html`<div class="wsub">${body()}</div>` : nothing}`; };
function alerts(h: WelHost, b: Block, us: User[], set: (p: Partial<Block>) => void) {
  const { t, s, hass } = h; const l = b.alerts ?? [];
  const put = (n: Alert[]) => set({ alerts: n.map(clean) });
  const upd = (i: number, p: Partial<Alert>) => put(l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  return html`<div class="field"><label>${t('we_alerts')}<small>${t('we_alerts_d')}</small></label>${l.map((a, i) => {
    const hits = alertHits(hass!, a); const open = s.alert === i; const names = hits.map((id) => (hass!.states[id] ? nameOf(hass!, id) : id)).filter(Boolean);
    const kind = Object.keys(ALERT_PRESETS).find((k) => k !== 'own' && JSON.stringify(ALERT_PRESETS[k].rules) === JSON.stringify(a.rules));
    return html`<div class="wrow ${open ? 'op' : ''}"><button class="wmain" aria-expanded=${open} @click=${() => { s.alert = open ? undefined : i; s.fold = s.btn = undefined; h.up(); }}><b>${a.text || t('we_a_' + (kind ?? 'own'))}</b>
        <small>${a.level ? `${t('wm_lv_' + a.level)} · ` : ''}${hits.length ? `${t('sn_hits')}: ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}` : t('we_quiet')}</small></button>${whoMark(h, us, a)}
      ${tools(t, i, l.length, (d) => { s.alert = s.fold = undefined; put(move(l, i, d)); }, () => { s.alert = s.fold = undefined; put(l.filter((_, k) => k !== i)); })}</div>
      ${open ? html`<div class="wsub">${whoOne(h, a, us, (w) => upd(i, w))}${h.rules(`wa-${i}`, a.rules ?? [], (r) => upd(i, { rules: r }), t('we_show_when'), t('ed_add_rule'), { field: 'state', operator: 'is', value: '', entity: '' })}
        <div class="gap"></div>
        ${text(t('we_writes'), a.text, t('we_writes_ph'), (v) => upd(i, { text: v }), t('we_writes_d'))}
        <div class="two"><div class="field"><label>${t('ed_icon_own')}</label><curio-icon-pick .hass=${hass} .value=${a.icon ?? ''} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); upd(i, { icon: e.detail.value || undefined }); }}></curio-icon-pick></div>
          <div class="field"><label>${t('sp_color')}</label>${h.swatches(a.color, (v) => upd(i, { color: v }))}</div></div>
        <div class="field"><label>${t('wm_level')}</label>${h.segv(a.level ?? 'mid', ['calm', 'mid', 'urgent'].map((k) => [k, t('wm_lv_' + k)] as [string, string]), (v) => upd(i, { level: v === 'mid' ? undefined : (v as 'calm') }))}<p class="hint">${t(`wm_lv_${a.level ?? 'mid'}_d`)}</p></div>
        ${fold(h, `b${i}`, t('wm_btns'), a.buttons?.length ? a.buttons.map((x) => x.name || (x.entity && hass!.states[x.entity] ? nameOf(hass!, x.entity) : '')).filter(Boolean).join(', ') || t('wm_btns_n').replace('{n}', String(a.buttons.length)) : t('wm_btns_0'), () => buttonList(h, a.buttons ?? [], us, (n) => upd(i, { buttons: n.length ? n : undefined }), undefined, undefined, 'message'))}
        ${fold(h, `p${i}`, t('wm_own'), a.place || a.look ? [a.place && t('wm_pl_' + a.place), a.look && t('wm_lk_' + a.look)].filter(Boolean).join(', ') : t('wm_own_0'), () => spot(h, a.place, a.look, (p) => upd(i, p), true))}
        ${fold(h, `m${i}`, t('wm_more'), [a.sub === false ? `${t('wm_sub_on')}: ${t('wm_off')}` : a.sub || t('wm_sub_on'), t('wm_join')].join(' · '), () => html`${flick(t('wm_join'), t('wm_join_d'), !!a.join, (v) => upd(i, { join: v || undefined }))}${flick(t('wm_sub_on'), '', a.sub !== false, (v) => upd(i, { sub: v ? undefined : false }))}${a.sub === false ? nothing : text(t('wm_sub'), a.sub, t('wm_sub_ph'), (v) => upd(i, { sub: v }), t(a.join ? 'wm_sub_dj' : 'wm_sub_d'))}`)}
        <div class="acts">${h.action(`wa-${i}-tap`, t('ed_tap'), a.tap_action ?? { action: 'more-info' }, (x) => upd(i, { tap_action: x?.action && x.action !== 'more-info' ? x : x?.entity ? x : undefined }), hits[0])}${a.join && !a.tap_action ? html`<p class="hint">${t('wm_unf')}</p>` : nothing}</div></div>` : nothing}`;
  })}
    <div class="adds">${Object.keys(ALERT_PRESETS).filter((k) => k === 'own' || !l.some((a) => JSON.stringify(a.rules) === JSON.stringify(ALERT_PRESETS[k].rules))).map((k) => html`<button @click=${() => { if (k === 'own') s.alert = l.length; put([...l, { ...JSON.parse(JSON.stringify(ALERT_PRESETS[k])), ...(k === 'danger' ? { level: 'urgent' } : {}) }]); }}>+ ${t('we_a_' + k)}</button>`)}</div></div>`;
}

/** the clock: every form of the date is shown as it looks today */
function clockSet(h: WelHost, b: Block, set: (p: Partial<Block>) => void) {
  const { t, hass, c } = h; const lang = hass!.locale?.language ?? hass!.language ?? 'en'; const inUse = themesOn(c); const mono = inUse.every((x) => x === 'thermal');
  return html`<div class="field"><label>${t('we_tf')}</label>${h.segv(b.time_format ? String(b.time_format) : 'auto', [['auto', t('ed_auto')], ['24', t('we_24')], ['12', t('we_12')]], (v) => set({ time_format: v === 'auto' ? undefined : (v as '12' | '24') }))}</div>
    ${mono ? nothing : html`<div class="field"><label>${t('we_weight')}</label>${h.segv(b.weight ?? 'auto', [['auto', t('bg_theme')], ['thin', t('we_w_thin')], ['normal', t('we_normal')], ['bold', t('we_w_bold')]], (v) => set({ weight: v === 'auto' ? undefined : (v as 'thin' | 'normal' | 'bold') }))}</div>`}
    <div class="field"><label>${t('we_inset')}</label>${h.segv(clockSpot(b.inset) ?? 'edge', [['edge', t('we_inset_a')], ['middle', t('we_inset_m')], ['text', t('we_inset_b')]], (v) => set({ inset: v === 'edge' ? undefined : (v as ClockSpot) }))}
      <p class="hint">${t('we_inset_d')}</p></div>
    ${flick(t('we_secs'), '', !!b.seconds, (v) => set({ seconds: v || undefined }))}
    ${inUse.includes('instrument') ? flick(t('we_scale'), t('we_scale_d'), b.scale !== false, (v) => set({ scale: v ? undefined : false })) : nothing}
    ${SCREENS.every((x) => forScreen(c, x).size === 'compact') ? html`<p class="hint">${t('we_date_small')}</p>` : html`${flick(t('we_date'), '', b.date !== false, (v) => set({ date: v ? undefined : false }))}
      ${b.date === false ? nothing : html`<div class="field mt"><label>${t('we_dform')}</label>${h.dd('wb-date', b.date_format ?? 'long', DATE_FORMATS.map((f) => [f, dateText(hass!, new Date(), f, t, lang)] as [string, string]), (v) => set({ date_format: v === 'long' ? undefined : (v as 'short' | 'week' | 'year') }))}</div>`}`}`;
}
/** on which screens a block is shown. The last one stays: a block that is nowhere is hidden with the eye, or removed */
function where(h: WelHost, b: Block, set: (p: Partial<Block>) => void) {
  const { t } = h; const l = SCREENS.filter((x) => !Array.isArray(b.screens) || b.screens.includes(x));
  return html`<div class="field"><label>${t('we_onscreens')}</label><div class="wwho">${SCREENS.map((x) => { const on = l.includes(x); return html`<button class="al ${on ? 'on' : ''}" aria-pressed=${on} ?disabled=${on && l.length === 1} @click=${() => { const n = SCREENS.filter((y) => (y === x ? !on : l.includes(y))); set({ screens: n.length === SCREENS.length ? undefined : n }); }}>${t('we_scr_' + x)}</button>`; })}</div></div>`;
}

/* ---------------- a button that opens a menu ---------------- */
/** the list in a menu remembers its own open row, and a button that changes between doing something and opening a menu gets the other back */
const subs = new WeakMap<object, Record<number, any>>(); const was = new WeakMap<object, Record<number, { a?: Partial<WelcomeButton>; own?: string; m?: Partial<WelcomeButton> }>>();
const sub = (h: WelHost, i: number): WelHost => { const m = subs.get(h.s) ?? {}; subs.set(h.s, m); m[i] ??= {}; return Object.assign(Object.create(h), { s: m[i], hass: h.hass, t: h.t }); };
const forget = (s: object) => { subs.delete(s); was.delete(s); };
/** a button left its list for another: the rows after it moved up one, and what is open stays open */
export function buttonGone(s: WelState, p: (string | number)[]) {
  const i = p[p.length - 1] as number; const menu = p[p.length - 2] === 'menu'; const m = menu ? p[p.length - 3] as number : 0;
  const [, block, kind, alert] = p; if (p[0] !== 'buttons' && (p[0] !== 'blocks' || block !== s.open || (kind === 'alerts' && alert !== s.alert))) return;
  const l: { btn?: number; lane?: number } | undefined = menu ? subs.get(s)?.[m] : s; if (!l) return;
  if (l.btn !== undefined) l.btn = l.btn === i ? undefined : l.btn > i ? l.btn - 1 : l.btn;
  l.lane = undefined;
  for (const w of [subs, was] as WeakMap<object, Record<number, any>>[]) { const o = w.get(l); if (o) w.set(l, Object.fromEntries(Object.entries(o).filter(([k]) => Number(k) !== i).map(([k, v]) => [Number(k) > i ? Number(k) - 1 : Number(k), v]))); }
}
/** one is put in under row i: what is open further down moves along */
function buttonCame(s: { btn?: number; lane?: number }, i: number) {
  if (s.btn !== undefined && s.btn > i) s.btn++;
  s.lane = undefined;
  for (const w of [subs, was] as WeakMap<object, Record<number, any>>[]) { const o = w.get(s); if (o) w.set(s, Object.fromEntries(Object.entries(o).map(([k, v]) => [Number(k) > i ? Number(k) + 1 : Number(k), v]))); }
}
const DOES = ['entity', 'tap_action', 'confirm', 'state', 'name', 'icon'] as const; const MENU = ['menu', 'menu_lines', 'menu_lit', 'menu_close', 'menu_radius', 'menu_layout', 'menu_glow', 'menu_glow_when'] as const;
const only = (x: WelcomeButton, l: readonly (keyof WelcomeButton)[]) => Object.fromEntries(l.map((k) => [k, x[k]])) as Partial<WelcomeButton>;
const without = (x: WelcomeButton, l: readonly (keyof WelcomeButton)[]) => { const n = { ...x }; for (const k of l) delete n[k]; return n; };
function turn(s: object, i: number, x: WelcomeButton, own: { name?: string; icon?: string }): WelcomeButton {
  const m = Array.isArray(x.menu); const old = was.get(s)?.[i] ?? {};
  was.set(s, { ...was.get(s), [i]: m ? { ...old, m: only(x, MENU) } : { ...old, a: only(x, DOES), own: own.name } });
  if (!m) return { ...without(x, DOES), name: x.name || own.name, icon: x.icon || own.icon || 'mdi:menu-open', ...(old.m ?? { menu: [] }) };
  // the name and the icon it borrowed from its entity are not its own afterwards
  const a = old.a; return { ...without(x, MENU), ...(a ? { ...a, name: x.name === (a.name || old.own) ? a.name : x.name } : { tap_action: { action: 'none' } as any }) };
}
/** what measures a room: what Home Assistant knows about the room itself, or a sensor that stands in it */
const KINDS = ['temperature', 'humidity'] as const;
function gauge(hass: HomeAssistant, x: WelcomeButton, kind: (typeof KINDS)[number]): string | undefined {
  const name = (x.name ?? '').trim().toLowerCase(); const areas = Object.values(hass.areas ?? {}); const area = (x.entity && areaIdOf(hass, x.entity)) || areas.find((a) => name && a.name.toLowerCase() === name)?.area_id;
  if (!area) return undefined;
  const set = (hass.areas?.[area] as any)?.[`${kind}_entity_id`]; if (set && hass.states[set]) return set;
  return Object.keys(hass.states).filter((id) => { const r: any = hass.entities?.[id]; return id.startsWith('sensor.') && hass.states[id].attributes.device_class === kind && !r?.hidden && !r?.entity_category && toNum(hass.states[id].state) !== null && areaIdOf(hass, id) === area; }).sort((a, b) => a.length - b.length || a.localeCompare(b))[0];
}
const valuesIn = (x: WelcomeButton) => (Array.isArray(x.values) ? x.values : x.values ? [x.values as unknown as string] : []).filter(Boolean);
const has = (hass: HomeAssistant, x: WelcomeButton, kind: string) => valuesIn(x).some((id) => hass.states[id]?.attributes.device_class === kind);
/** up to two values on a row, such as the room's temperature and humidity */
function rowValues(h: WelHost, x: WelcomeButton, set: (v: string[] | undefined) => void) {
  const { t, hass } = h; const l = valuesIn(x); const put = (n: string[]) => set(n.length ? n : undefined);
  const tips = l.length < 2 ? KINDS.filter((k) => !has(hass!, x, k)).map((k) => [k, gauge(hass!, x, k)] as const).filter((y): y is readonly [(typeof KINDS)[number], string] => !!y[1] && y[1] !== x.entity) : [];
  return html`<div class="field"><label>${t('bm_vals')}<small>${t('bm_vals_d')}</small></label>${l.slice(0, 2).map((id, k) => pick(h, id, undefined, (v) => put(v ? l.map((y, n) => (n === k ? v : y)) : l.filter((_, n) => n !== k)), t('bm_vals_add')))}
    ${l.length < 2 ? html`<curio-entity-pick class="padd" .hass=${hass} .value=${''} .placeholder=${t('bm_vals_add')} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); const el = e.target as any; const id = e.detail.value; el.value = ''; if (id && !l.includes(id)) put([...l, id]); }}></curio-entity-pick>` : nothing}
    ${tips.length ? html`<div class="adds">${tips.map(([k, id]) => html`<button title=${nameOf(hass!, id)} @click=${() => put([...l, id])}>+ ${t(`bm_${k}`)} · ${stateText(hass!, hass!.states[id])}</button>`)}</div>` : nothing}</div>`;
}
/** the menu as it looks on the dashboard, seen with the eyes of the person in "Se som" */
function menuNow(h: WelHost, x: WelcomeButton) {
  const { t, hass } = h; const c = h.c as any; const who = asNow(h); if (!x.menu?.some((y) => y && !isHead(y))) return nothing;
  if (!btnsOf(hass!, [{ ...x, for: undefined, not_for: undefined, show_if: undefined }], who, 'p').length) return html`<p class="hint">${t('bm_sees_none').replace('{n}', who.id === NEW ? t('we_newone') : who.name)}</p>`;
  return html`<div class="field"><label>${t('bm_now')}${us1(h) ? nothing : html`<small>${t('bm_now_as').replace('{n}', who.id === NEW ? t('we_newone') : who.name)}</small>`}</label><div class="mnow" inert><curio-line .still=${true} preview .hass=${hass} .config=${{ type: '', style: 'line', theme: c.theme, scheme: c.scheme, color: c.color, color_end: c.color_end, motion: 'none', space_top: 4, space_bottom: 0, buttons: [clean({ ...x, for: undefined, not_for: undefined, show_if: undefined, show: undefined })] }}></curio-line></div></div>`;
}
const us1 = (h: WelHost) => usersOf(h, []).length < 2;
/** what is in the menu, and how it behaves */
function menuPart(h: WelHost, x: WelcomeButton, i: number, inner: string, us: User[], upd: (p: Partial<WelcomeButton>) => void) {
  const { t, hass } = h; const l = (x.menu ?? []).filter(Boolean); const close = x.menu_close ?? ''; const rad = ownCorners({ b: x } as any); const n = l.filter((y) => !isHead(y)).length; const glow = glowOf(x);
  // the same measuring on every row that has one, with one tap
  const fills = KINDS.map((k) => [k, l.map((y) => (valuesIn(y).length < 2 && !has(hass!, y, k) ? gauge(hass!, y, k) : undefined))] as const).filter(([, g]) => g.filter(Boolean).length > 1);
  return html`<div class="mbox">${menuNow(h, x)}${buttonList(sub(h, i), l, us, (n) => upd({ menu: n }), undefined, 'both', 'menu', `${inner}m${i}-`)}
      ${fills.length ? html`<div class="field"><label>${t('bm_all')}</label><div class="adds">${fills.map(([k, g]) => html`<button @click=${() => upd({ menu: l.map((y, n) => (g[n] ? { ...y, values: [...valuesIn(y), g[n]!] } : y)) })}>+ ${t(`bm_${k}`)}</button>`)}</div></div>` : nothing}</div>
    <div class="field mt"><label>${t('bm_layout')}</label>${h.segv(x.menu_layout ?? '', [['', t('bm_layout_auto')], ['list', t('bm_layout_list')], ['fields', t('bm_layout_fields')]], (v) => upd({ menu_layout: (v || undefined) as 'list' }))}<p class="hint">${x.menu_layout ? t(`bm_layout_${x.menu_layout}_d`) : t(fielded(x, n) ? 'bm_layout_auto_f' : 'bm_layout_auto_l').replace('{n}', String(FIELDS))}</p></div>
    <div class="field mt"><label>${t('bm_glow')}<small>${glow ? `${glow} %` : t('bm_glow_off')}</small></label><input type="range" class="range" min="0" max="100" step="5" aria-label=${t('bm_glow')} .value=${String(glow)} @input=${(e: Event) => { const v = Number((e.target as HTMLInputElement).value); upd({ menu_glow: v === glowOf(undefined) ? undefined : v }); }} /></div>
    ${glow ? html`<div class="field mt"><label>${t('bm_glow_when')}</label>${h.segv(x.menu_glow_when === 'always' ? 'always' : 'open', [['open', t('bm_glow_open')], ['always', t('bm_glow_always')]], (v) => upd({ menu_glow_when: v === 'always' ? 'always' : undefined }))}</div>` : nothing}
    ${flick(t('bm_lines'), t('bm_lines_d'), x.menu_lines !== false, (v) => upd({ menu_lines: v ? undefined : false }))}
    ${flick(t('bm_lit'), t('bm_lit_d'), x.menu_lit !== false, (v) => upd({ menu_lit: v ? undefined : false }))}
    <div class="field mt"><label>${t('bm_close')}</label>${h.segv(close, [['', t('bm_close_fit')], ['always', t('bm_close_always')], ['never', t('bm_close_never')]], (v) => upd({ menu_close: (v || undefined) as 'always' }))}<p class="hint">${t(`bm_close_${close || 'fit'}_d`)}</p></div>
    <div class="field mt"><label>${t('bm_radius')}${rad !== undefined ? html`<small>${rad} px</small>` : nothing}</label>${h.segv(rad !== undefined ? 'own' : 'theme', [['theme', t('bg_theme')], ['own', t('rad_own')]], (v) => upd({ menu_radius: v === 'own' ? 12 : undefined }))}
      ${rad !== undefined ? html`<input type="range" class="range" style="margin-top:10px" min="0" max="40" step="1" aria-label=${t('bm_radius')} .value=${String(rad)} @input=${(e: Event) => upd({ menu_radius: Number((e.target as HTMLInputElement).value) })} />` : nothing}<p class="hint">${t('bm_radius_d')}</p></div>`;
}

/** a button's icon in the editor, in the colour chosen for the button */
function iconOf(hass: HomeAssistant | undefined, x: WelcomeButton) {
  const so = x.entity ? hass?.states[x.entity] : undefined; const c = x.color && x.color !== 'accent' ? cssColor(x.color) : ''; const st = c ? `color:${c}` : nothing;
  return x.icon ? html`<ha-icon style=${st} .icon=${x.icon}></ha-icon>` : so ? html`<ha-state-icon style=${st} .hass=${hass} .stateObj=${so}></ha-state-icon>` : html`<ha-icon style=${st} icon="mdi:gesture-tap-button"></ha-icon>`;
}
/** a list of buttons: from an entity, or an action of your own. The separator's page uses it too. inner: the list in a menu, and what its ids start with */
export function buttonList(h: WelHost, l: WelcomeButton[], us: User[], save: (n: WelcomeButton[]) => void, lane: (b: WelcomeButton, i: number) => string = () => '', base: ButtonShow = 'both', spot: Spot = 'welcome', inner = ''): unknown {
  const { t, s, hass } = h; const put = (n: WelcomeButton[]) => save(n.map(clean));
  const upd = (i: number, p: Partial<WelcomeButton>) => put(l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  // messages are small, and a menu has no menus in it
  const menus = !inner && spot !== 'message';
  const here = (i: number) => ({ l, i, put, came: () => buttonCame(s, i), moved: () => { s.btn = s.lane = undefined; forget(s); } });
  return html`<div class="field"><label>${t(inner ? 'bm_in' : 'we_b_buttons')}</label>${l.map((x, i) => {
    // a heading in the menu has its text and nothing more
    if (inner && isHead(x)) return html`<div class="wrow whead ${h.clip.cut(x) ? 'iscut' : ''}"><div class="wmain"><input class="txt" .value=${x.label ?? ''} placeholder=${t('bm_head_ph')} aria-label=${t('bm_head')} @change=${(e: Event) => upd(i, { type: 'section', label: (e.target as HTMLInputElement).value.trim() || undefined })} />
        ${!l[i + 1] || isHead(l[i + 1]) ? html`<small>${t('bm_head_none')}</small>` : nothing}</div>
      ${tools(t, i, l.length, (d) => { s.btn = undefined; forget(s); const c = [...l]; [c[i], c[i + d]] = [c[i + d], c[i]]; put(c); }, () => { s.btn = undefined; forget(s); put(l.filter((_, k) => k !== i)); }, h.clip.btn(`${spot}-${inner}${i}`, x, spot, x.label || t('bm_line'), here(i)))}</div>`;
    const so = x.entity ? hass!.states[x.entity] : undefined; const open = s.btn === i; const own = so ? nameOf(hass!, x.entity!) : '';
    const m = menus && Array.isArray(x.menu); const many = m ? x.menu!.filter((y) => y && !isHead(y)).length : 0; const does = m ? t(many === 1 ? 'bm_does1' : 'bm_does').replace('{n}', String(many)) : h.does(x.tap_action ?? (x.entity ? defaultTap(x.entity) : undefined));
    return html`<div class="wrow ${open ? 'op' : ''} ${h.clip.cut(x) ? 'iscut' : ''}"><button class="wmain wic" aria-expanded=${open} @click=${() => { s.btn = open ? undefined : i; h.up(); }}>${iconOf(hass, x)}<span><b>${x.name || own || x.entity || t('ed_button_n').replace('{n}', String(i + 1))}</b>
        <small>${h.clip.cut(x) ? `${t('clip_cut_is')} · ` : ''}${x.entity && !so ? t('ep_missing') : does}${x.show_if?.length ? ` · ${t('eb_conditional')}` : ''}</small></span>${whoMark(h, us, x)}</button>
      ${(() => { const at = l.map((b, k) => [lane(b, k), k] as const).filter(([a]) => a === lane(x, i)).map(([, k]) => k); const n = at.indexOf(i);
        // up and down goes for the ones in the same place
        return tools(t, n, at.length, (d) => { s.btn = s.lane = undefined; forget(s); const c = [...l]; [c[i], c[at[n + d]]] = [c[at[n + d]], c[i]]; put(c); }, () => { s.btn = s.lane = undefined; forget(s); put(l.filter((_, k) => k !== i)); }, h.clip.btn(`${spot}-${inner}${i}`, x, spot, x.name || own || x.entity || t('ed_button_n').replace('{n}', String(i + 1)), here(i))); })()}</div>
      ${open ? html`<div class="wsub">${whoOne(h, x, us, (w) => upd(i, w))}${menus ? html`<div class="field"><label>${t('bm_kind')}</label>${h.segv(m ? 'm' : 'a', [['a', t('bm_kind_do')], ['m', t('bm_menu')]], (v) => { if ((v === 'm') !== m) put(l.map((y, k) => (k === i ? turn(s, i, x, { name: own, icon: so?.attributes.icon as string | undefined }) : y))); })}</div>` : nothing}
        ${m ? nothing : html`<div class="field"><label>${t('we_bent')}<small>${t('we_bent_d')}</small></label>${pick(h, x.entity, undefined, (v) => upd(i, { entity: v }), t('we_bent_no'))}</div>`}
        <div class="two">${text(t('eb_name'), x.name, own || t('eb_name'), (v) => upd(i, { name: v }))}
          <div class="field"><label>${t('ed_icon_own')}</label><curio-icon-pick .hass=${hass} .value=${x.icon ?? ''} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); upd(i, { icon: e.detail.value || undefined }); }}></curio-icon-pick></div></div>
        <div class="field"><label>${t('sp_color')}</label>${h.swatches(x.color, (v) => upd(i, { color: v }))}</div>
        ${inner ? rowValues(h, x, (v) => upd(i, { values: v })) : html`<div class="field"><label>${t('bl_show')}</label>${h.segv(x.show ?? '', [['', t('we_bas')], ['both', t('we_bl_pill')], ['icon', t('bl_show_icon')], ['text', t('we_bl_text')]], (v) => upd(i, { show: (v || undefined) as ButtonShow }))}</div>`}
        ${m || (!inner && showOf(x, base) === 'icon') || !(canTell(hass, x) || (inner && tellsCard(x.tap_action))) ? nothing : html`<div class="field"><label>${t('we_bstate1')}</label>${h.segv(x.state === undefined ? '' : x.state ? 'on' : 'off', [['', t(inner ? 'bm_auto' : 'we_bas')], ['on', t('we_bs_on')], ['off', t('we_bs_off')]], (v) => upd(i, { state: v ? v === 'on' : undefined }))}${inner && x.state === undefined ? html`<p class="hint">${t('bm_auto_d')}</p>` : nothing}</div>`}
        ${m ? menuPart(h, x, i, inner, us, (p) => upd(i, p)) : nothing}
        <div class="acts">${(['tap_action', 'hold_action', 'double_tap_action'] as const).filter((k) => !m || k !== 'tap_action').map((k) => h.action(`wk-${inner}${i}-${k}`, t(k === 'tap_action' ? 'ed_tap' : k === 'hold_action' ? 'ed_hold' : 'ed_double'), x[k], (a) => upd(i, { [k]: a?.action ? a : undefined }), x.entity, undefined, !x.entity))}</div>
        ${m ? nothing : flick(t('tb_confirm'), t('tb_confirm_d'), !!x.confirm, (v) => upd(i, { confirm: v || undefined }))}
        <div class="gap"></div>
        ${h.rules(`wk-${inner}${i}`, x.show_if ?? [], (r) => upd(i, { show_if: r.length ? r : undefined }), t('eb_show_if'), t('eb_add_show_if'), { field: 'state', operator: 'is', value: '', ...(x.entity ? {} : { entity: '' }) }, x.entity && hass!.states[x.entity] ? x.entity : undefined)}</div>` : nothing}`;
  })}
    ${h.clip.bar(spot, l, put)}
    <curio-entity-pick class="padd" .hass=${hass} .value=${''} .placeholder=${t('we_badd')} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); const el = e.target as any; const id = e.detail.value; el.value = ''; if (id) put([...l, { entity: id }]); }}></curio-entity-pick>
    <div class="adds"><button @click=${() => { s.btn = l.length; put([...l, { icon: 'mdi:star', tap_action: { action: 'none' } as any }]); }}>+ ${t('we_bown')}</button>${menus ? html`<button @click=${() => { s.btn = l.length; put([...l, { icon: 'mdi:menu-open', menu: [] }]); }}>+ ${t('bm_add')}</button>` : nothing}${inner ? html`<button @click=${() => put([...l, { type: 'section' }])}>+ ${t('bm_head')}</button>` : nothing}</div></div>`;
}
/** a button on the board: its name, its icon and who sees it */
export const boardItem = (h: { hass?: HomeAssistant; t: Translator }, x: WelcomeButton, key: number, lane: string, us: User[]): BoardItem => {
  const so = x.entity ? h.hass?.states[x.entity] : undefined;
  return { key, lane, label: x.name || (so ? nameOf(h.hass!, x.entity!) : '') || x.entity || h.t('ed_button_n').replace('{n}', String(key + 1)), icon: iconOf(h.hass, x),
    mark: all(x) ? undefined : (() => { const l = us.filter((u) => sees(x, u)); return html`<b class="wavs" title=${l.map((u) => u.name).join(', ')}>${faces(l)}</b>`; })() };
};
/** who sees the button that is tapped on the board: the same choice as under the button itself */
export const laneWho = (h: WelHost, l: WelcomeButton[], k: number, us: User[], save: (n: WelcomeButton[]) => void) => whoOne(h, l[k], us, (w) => save(l.map((x, i) => (i === k ? clean({ ...x, ...w }) : x))));
export const laneNames = (t: Translator): [string, string][] => [['left', t('bl_left')], ['center', t('bl_center')], ['right', t('bl_right')]];
const free = <B extends { place?: unknown }>(l: B[]) => l.map(({ place: _p, ...b }) => b as B);
function buttons(h: WelHost, b: Block, us: User[], set: (p: Partial<Block>) => void) {
  const { t } = h; const l = (Array.isArray(b.buttons) ? b.buttons : []).filter(Boolean);
  // the compact size has one row for everything, so there is no other place to stand
  const small = SCREENS.every((x) => forScreen(h.c, x).size === 'compact'); const base = small ? undefined : buttonLanes(b, h.c); const lane = (x: WelcomeButton) => (base ? laneOf(x, base) : ''); const mixed = !!base && l.some((x) => lane(x) !== base);
  const look: ButtonShow = b.look === 'icon' ? 'icon' : 'both';
  return html`${buttonList(h, l, us, (n) => set({ buttons: n }), lane, look)}
    ${l.length && base ? laneBoard(h, t('lb_title'), t('lb_d'), laneNames(t), l.map((x, i) => boardItem(h, x, i, lane(x), us)), (o) => { h.s.btn = undefined; set({ buttons: placed(l, o, () => base) }); }, undefined, (k) => laneWho(h, l, k, us, (n) => set({ buttons: n }))) : nothing}
    ${l.length ? html`${small ? nothing : html`<div class="field"><label>${t('we_bplace')}</label>${h.segv(b.place ?? 'ground', [['ground', t('we_bp_ground')], ['text', t('we_bp_text')], ['side', t('we_bp_side')]], (v) => set({ place: v === 'ground' ? undefined : (v as 'text' | 'side') }))}
        <p class="hint">${t(`we_bp_${b.place ?? 'ground'}_d`)}</p></div>`}
      ${b.fill ? nothing : html`<div class="field"><label>${t('we_balign')}</label>${h.segv(mixed ? '-' : b.align ?? '', [['', t('we_al_text')], ['left', t('al_left')], ['center', t('al_center')], ['right', t('al_right')]], (v) => set({ align: (v || undefined) as Block['align'], buttons: free(l) }))}</div>`}
      <div class="field"><label>${t('we_blook')}</label>${h.segv(b.look ?? 'pill', [['pill', t('we_bl_pill')], ['tile', t('we_bl_tile')], ['icon', t('we_bl_icon')]], (v) => set({ look: v === 'pill' ? undefined : (v as 'tile' | 'icon') }))}${l.every((x) => x.show) ? html`<p class="hint">${t('we_bown_all')}</p>` : nothing}</div>
      ${flick(t('we_fill'), '', !!b.fill, (v) => set({ fill: v || undefined }))}${!l.some((x) => x.state === undefined && showOf(x, look) !== 'icon' && canTell(h.hass, x)) ? nothing : flick(t('we_bstate'), '', !!b.state, (v) => set({ state: v || undefined }))}` : nothing}`;
}
function panel(h: WelHost, b: Block, us: User[], set: (p: Partial<Block>) => void, del: () => void) {
  const { t, s, hass } = h; const u = us.find((x) => x.id === s.tab);
  const key = u && Object.keys(b.own ?? {}).find((k) => same(k, u)); const o: BlockContent = key ? contentFor(b, u!) : b;
  // a person's own content lies on top of the shared one, so what is emptied there is written as empty and not taken from below again
  const put = (p: BlockContent) => {
    if (!key) return set(p);
    const n: any = { ...b.own![key], ...p }; for (const k of Object.keys(p)) if (n[k] === undefined && (b as any)[k] !== undefined) n[k] = null;
    set({ own: { ...b.own, [key]: clean(n) } });
  };
  const tab = (id?: string) => { s.tab = id; s.topic = undefined; s.person = undefined; };
  const owned = Object.keys(b.own ?? {}).map((k) => us.find((x) => same(k, x))).filter((x): x is User => !!x);
  const free = us.filter((x) => !owned.includes(x)); const few = many(us) ? free.filter((x) => x.id === asNow(h).id) : free;
  const one = (x: User, shut?: (e: Event) => void) => html`<button class="al add" title=${t('we_give').replace('{n}', x.name)} @click=${(e: Event) => { shut?.(e); tab(x.id); AS.set(isMe(h, x) ? null : x);
        const { name, text: tx, texts, people, topics: tp } = b; set({ own: { ...b.own, [x.id]: clean(JSON.parse(JSON.stringify({ name, text: tx, texts, people, topics: tp ?? (b.type === 'sentence' ? topicsOf(b) : undefined) }))) } }); }}>+ ${x.name}</button>`;
  // a person's own words, instead of the shared ones
  const versions = () => html`<div class="field"><label>${t('we_content')}</label><div class="wwho"><button class="al ${key ? '' : 'on'}" @click=${() => { tab(); h.up(); }}>${t('we_shared')}</button>
      ${owned.map((x) => html`<button class=${key && u === x ? 'on' : ''} style="--c:${x.color}" @click=${() => { tab(x.id); see(h, x); }}>${face(x)}${gen(t, x.name)}</button>`)}
      ${few.map((x) => one(x))}</div>${rest(h, free, few, one)}
    ${key ? html`<p class="hint">${t('we_own_d').replace('{n}', u!.name)} <button class="link" @click=${() => { const own = { ...b.own }; delete own[key]; tab(); set({ own: Object.keys(own).length ? own : undefined }); }}>${t('we_own_del')}</button></p>` : nothing}</div>`;
  const entity = b.type === 'weather' ? b.entity || weatherId(hass!, h.c) : undefined; const small = SCREENS.every((x) => forScreen(h.c, x).size === 'compact');
  const has = (k: string) => !entity || hass!.states[entity]?.attributes[k] !== undefined;
  return html`<div class="wpan">${who(h, b, us, (w) => set(w))}${where(h, b, set)}
    ${b.type === 'buttons' ? buttons(h, b, us, set) : nothing}
    ${b.type === 'greeting' || b.type === 'sentence' ? versions() : nothing}
    ${b.type === 'clock' ? clockSet(h, b, set) : nothing}
    ${b.type === 'greeting' ? html`<div class="field"><label>${t('we_greets')}</label>${h.segv(o.name ?? 'user', [['user', t('we_g_user')], ['home', t('we_g_home')], ['text', t('we_g_text')]], (v) => put({ name: v === 'user' ? undefined : (v as 'home' | 'text'), ...(v === 'text' ? {} : { text: undefined, texts: undefined }), ...(v === 'home' ? {} : { people: undefined }) }))}</div>
      ${o.name === 'text' ? text(t('we_text'), o.text, t('we_g_ph'), (v) => put({ text: v }), t('we_g_d')) : nothing}
      ${o.name === 'text' ? html`${flick(t('we_parts'), t('we_parts_d'), !!o.texts, (v) => put({ texts: v ? {} : undefined }))}
        ${o.texts ? html`<div class="two mt">${DAY_PARTS.map((k) => text(t('we_p_' + k), o.texts![k], o.text || t('wc_' + k), (v) => put({ texts: clean({ ...o.texts, [k]: v }) })))}</div>` : nothing}` : o.name === 'home' ? persons(h, o, put) : nothing}` : nothing}
    ${b.type === 'sentence' ? html`${topics(h, o, put)}${flick(t('we_lines'), '', !!b.lines, (v) => set({ lines: v || undefined }))}` : nothing}
    ${b.type === 'alert' ? html`${alerts(h, b, us, set)}<div class="field mt"><label>${t('wm_all')}</label></div>${spot(h, b.spot, b.style, (p) => set({ spot: p.place, style: p.look }), false)}${flick(t('we_showall'), t('we_showall_d'), !!b.show_all, (v) => set({ show_all: v || undefined }))}${flick(t('we_dismiss'), t('we_dismiss_d'), b.dismiss !== false, (v) => set({ dismiss: v ? undefined : false }))}` : nothing}
    ${b.type === 'people' ? html`${persons(h, b, set)}${flick(t('we_onlyhome'), '', !!b.only_home, (v) => set({ only_home: v || undefined }))}
      ${small ? nothing : html`${flick(t('we_names'), '', b.look !== 'faces', (v) => set({ look: v ? undefined : 'faces' }))}${b.look === 'faces' ? nothing : flick(t('we_whereis'), '', b.where !== false, (v) => set({ where: v ? undefined : false }))}`}` : nothing}
    ${b.type === 'weather' ? html`<div class="field"><label>${t('we_wfrom')}</label>${pick(h, b.entity, ['weather'], (v) => set({ entity: v }), t('we_wsame'))}
        <p class="hint">${entity ? `${nameOf(hass!, entity)}: ${hass!.states[entity] ? stateText(hass!, hass!.states[entity]) : t('ep_missing')}` : t('we_noweather')}</p></div>
      ${small ? nothing : html`<div class="field"><label>${t('we_note')}</label>${h.dd('wb-note', b.note ?? 'tomorrow', ['tomorrow', 'now', 'days', 'none'].map((k) => [k, t('we_n_' + k)] as [string, string]), (v) => set({ note: v === 'tomorrow' ? undefined : (v as 'now' | 'days' | 'none') }))}</div>
        ${has('wind_speed') ? flick(t('we_wind'), '', !!b.wind, (v) => set({ wind: v || undefined })) : nothing}${has('humidity') ? flick(t('we_hum'), '', !!b.humidity, (v) => set({ humidity: v || undefined })) : nothing}`}` : nothing}
    ${b.type === 'sun' ? html`<p class="hint">${t(!hass!.states['sun.sun'] ? 'sp_sun_no' : small ? 'we_sun_small' : 'we_sun_d')}</p>
      ${small ? nothing : html`<div class="mt">${flick(t('we_house'), t('we_house_d'), h.c.house !== false, (v) => h.put({ house: v ? undefined : false }))}
        ${flick(t('we_trees'), '', b.trees ?? h.c.house !== false, (v) => set({ trees: v === (h.c.house !== false) ? undefined : v }))}
        ${hass!.states['sun.sun'] ? flick(t('we_times'), t('we_times_d'), b.times !== false, (v) => set({ times: v ? undefined : false })) : nothing}</div>`}
      ${hass!.states['sun.sun'] ? html`<div class="mt">${passing(h, b, set, small)}</div><div class="mt">${flick(t('we_journey'), t('we_journey_d'), !!b.journey, (v) => set({ journey: v || undefined }))}
          ${b.journey ? html`${flick(t('we_dots'), t('we_dots_d'), b.dots !== false, (v) => set({ dots: v ? undefined : false }))}${flick(t('we_play'), t('we_play_d'), b.play !== false, (v) => set({ play: v ? undefined : false }))}${flick(t('we_events'), t('we_events_d'), b.events !== false, (v) => set({ events: v ? undefined : false }))}
            ${b.play === false ? nothing : html`<div class="field mt"><label>${t('we_pace')}</label>${h.segv(b.pace ?? 'normal', [['slow', t('we_slow')], ['normal', t('we_normal')], ['fast', t('we_fast')]], (v) => set({ pace: v === 'normal' ? undefined : (v as 'slow' | 'fast') }))}</div>`}${sunWords(h)}` : nothing}</div>` : nothing}` : nothing}
    ${b.type === 'sun' ? nothing : html`<div class="wlook"><div class="field"><label>${t('ed_size')}</label>${h.segv(b.size ?? 'm', [['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL']], (v) => set({ size: v === 'm' ? undefined : (v as 's' | 'l' | 'xl') }))}</div>
      ${b.type === 'alert' || b.type === 'buttons' ? nothing : html`<div class="field"><label>${t('sp_color')}</label>${h.swatches(b.color, (v) => set({ color: v }))}</div>`}</div>`}
    ${b.type === 'alert' || b.type === 'people' || b.type === 'buttons' || (b.type === 'sun' && b.journey) ? nothing : html`<div class="acts">${h.action(`wb-${b.type}`, t('ed_tap'), b.tap_action ?? { action: b.type === 'weather' ? 'more-info' : 'none' }, (a) => set({ tap_action: a?.action && a.action !== (b.type === 'weather' ? 'more-info' : 'none') ? a : undefined }), entity, ['none', 'navigate', 'curio', 'more-info', 'url', 'perform-action'])}</div>`}
    <div class="wdel"><button class="link" @click=${del}>${t('we_del')}</button></div></div>`;
}

/** a block is dragged by its handle. The rows move with transforms only, and the new order is written when it is let go */
function drag(e: PointerEvent, i: number, done: (to: number) => void) {
  if (e.button) return;
  e.preventDefault();
  const el = (e.currentTarget as HTMLElement).closest<HTMLElement>('.wbr')!; const list = Array.from(el.parentElement!.querySelectorAll<HTMLElement>(':scope > .wbr'));
  const box = list.map((x) => x.getBoundingClientRect()); const step = box[i].height + 7; let to = i;
  const id = e.pointerId; const grip = e.currentTarget as HTMLElement; grip.setPointerCapture?.(id); el.classList.add('dr');
  const mv = (m: PointerEvent) => {
    const dy = m.clientY - e.clientY; const mid = box[i].top + box[i].height / 2 + dy;
    to = box.filter((b, k) => k !== i && b.top + b.height / 2 < mid).length;
    list.forEach((x, k) => (x.style.transform = k === i ? `translateY(${dy}px)` : k > i && k <= to ? `translateY(${-step}px)` : k < i && k >= to ? `translateY(${step}px)` : ''));
  };
  const end = (ok: boolean) => () => {
    ac.abort(); el.classList.remove('dr'); list.forEach((x) => (x.style.transform = ''));
    if (ok && to !== i) done(to);
  };
  const ac = new AbortController(); const o = { signal: ac.signal };
  grip.addEventListener('pointermove', mv, o); grip.addEventListener('pointerup', end(true), o); grip.addEventListener('pointercancel', end(false), o);
}

/** the theme: one for everybody, and one of their own for those who want it. What is shown is the theme of the person in "See as" */
function themes(h: WelHost, us: User[], me: Viewer) {
  const { t, c } = h; const name = us.find((u) => u.id === me.id)?.name ?? me.name;
  const { key, own, row, save } = versions<OwnLook>(h, us, me, 'we_th_give', () => ({ theme: THEMES.includes(c.theme as any) ? c.theme : 'glass', scheme: c.scheme, color: c.color }));
  const l: OwnLook = own ?? c; const theme = [l.theme, c.theme].find((x) => THEMES.includes(x as any)) ?? 'glass';
  const put = (p: OwnLook) => (own ? save(key!, clean({ ...own, theme, ...p })) : h.put(p));
  return html`<div class="field"><label>${t('ed_theme')}</label>
      ${row}
      ${h.segv(theme, THEMES.map((id) => [id, t('t_' + id)] as [string, string]), (v) => put({ theme: v as OwnLook['theme'] }))}
      ${own ? html`<p class="hint">${t('we_th_own').replace('{n}', name)} <button class="link" @click=${() => save(key!)}>${t('we_th_del')}</button></p>` : nothing}</div>
    ${LIGHT_THEMES.includes(theme) ? html`<div class="field"><label>${t('ed_scheme')}</label>${h.segv(l.scheme ?? 'auto', [['auto', t('sc_auto')], ['dark', t('sc_dark')], ['light', t('sc_light')]], (v) => put({ scheme: v === 'auto' ? undefined : (v as 'dark' | 'light') }))}</div>` : nothing}
    ${own ? html`<div class="field"><label>${t('we_accent')}</label>${h.swatches(own.color, (v) => put({ color: v }))}</div>` : nothing}`;
}

export function welcomePage(h: WelHost) {
  const { hass, t, s } = h; const base = h.c; if (!hass) return nothing;
  // the look is shown and set for one kind of screen at a time, or for all of them
  const c: WelcomeConfig = s.screen ? { ...base, ...base.screens?.[s.screen] } : base;
  const layer = (k: Screen, l: object) => { const n = { ...base.screens, [k]: l }; for (const x of SCREENS) if (!Object.keys(n[x] ?? {}).length) delete n[x]; h.put({ screens: Object.keys(n).length ? n : undefined }); };
  const lput = (p: Partial<WelcomeConfig>) => {
    if (!s.screen) return h.put(p);
    // only what differs from the other screens is written
    const l: any = { ...base.screens?.[s.screen] }; const d = LOOK as any;
    for (const [k, v] of Object.entries(p)) { const want = v ?? d[k]; if (want === ((base as any)[k] ?? d[k])) delete l[k]; else l[k] = want; }
    layer(s.screen, l);
  };
  const us = usersOf(h, [base, ...blocksOf(base).flatMap((b) => [b, ...(b.alerts ?? []).flatMap((a) => [a, ...(a?.buttons ?? [])]), ...withMenus(b.buttons), Object.keys(b.own ?? {})] as (Who | string[])[]), Object.keys(base.looks ?? {})]); const list = blocksOf(base); const me = asNow(h); const isNew = me.id === NEW;
  const put = (l: Block[]) => h.put({ blocks: l.map((b) => { const x = clean(b); return Object.keys(x).length === 1 ? x.type : x; }) });
  const upd = (i: number, p: Partial<Block>) => put(list.map((b, k) => (k === i ? { ...b, ...p } : b)));
  const go = (i: number, to: number) => { const n = [...list]; const [b] = n.splice(i, 1); n.splice(to, 0, b); if (s.open !== undefined) { const o = list[s.open]; s.open = n.indexOf(o); } put(n); };
  const inUse = themesOn(base); const sky = c.sky ?? 'day';
  const lamps = Array.isArray(c.lights) ? c.lights : []; const rad = c.card_radius ?? -1; const small = c.size === 'compact'; const none = c.card_background === 'none' || c.card_background === 'transparent';
  const nameAs = isNew ? t('we_newone') : me.name;
  return html`<div class="wel">
    ${themes(h, us, me)}
    ${seeAs(h, us, (u) => list.some((b) => Object.keys(b.own ?? {}).some((k) => same(k, u))))}
    <div class="field"><label>${t('we_blocks')}<small>${t('we_blocks_d').replace('{n}', nameAs)}</small></label>
      <div class="wbs">${list.map((b, i) => {
        const on = sees(b, me); const open = s.open === i; const name = t('we_b_' + b.type); const lbl = t(on ? 'we_hide' : 'we_show').replace('{b}', name).replace('{n}', nameAs);
        return html`<div class="wbr ${on ? '' : 'off'} ${open ? 'op' : ''}"><div class="wbh">
          <button class="wgr" title=${t('we_move')} aria-label=${`${name}: ${t('we_move')}`} @pointerdown=${(e: PointerEvent) => drag(e, i, (to) => go(i, to))}
            @keydown=${(e: KeyboardEvent) => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!d) return; e.preventDefault(); if (i + d < 0 || i + d >= list.length) return; go(i, i + d); requestAnimationFrame(() => h.root().querySelectorAll<HTMLElement>('.wgr')[i + d]?.focus()); }}>${I.dots}</button>
          <button class="wbn" aria-expanded=${open} @click=${() => { s.open = open ? undefined : i; s.tab = undefined; s.topic = undefined; s.alert = undefined; s.person = undefined; s.btn = undefined; s.q = ''; const k = Object.keys(b.own ?? {}).find((x) => same(x, me)); if (k) s.tab = me.id; h.up(); }}><ha-icon .icon=${ICON[b.type]}></ha-icon><span>${name}<small>${whoText(t, b, us)}${Array.isArray(b.screens) ? ` · ${joinNames(b.screens.filter((x) => SCREENS.includes(x)).map((x) => t('we_scr_' + x).toLowerCase()), t('wc_and'))}` : ''}</small></span></button>
          <span class="wavs">${us.slice(0, us.length > 5 ? 4 : 5).map((u) => face(u, sees(b, u)))}${us.length > 5 ? html`<i class="wav no">+${us.length - 4}</i>` : nothing}</span>
          <button class="wey" title=${lbl} aria-label=${lbl} aria-pressed=${on} @click=${() => upd(i, tidy(flip(b, me, us)))}>${on ? I.eye : I.eyeOff}</button></div>
          ${open ? panel(h, b, us, (p) => upd(i, p), () => { s.open = undefined; put(list.filter((_, k) => k !== i)); }) : nothing}</div>`;
      })}</div>
      ${BLOCK_TYPES.some((x) => !list.some((b) => b.type === x)) ? html`<div class="adds">${BLOCK_TYPES.filter((x) => !list.some((b) => b.type === x)).map((x) => html`<button @click=${() => { s.open = list.length; put([...list, x === 'buttons' ? { type: x, buttons: [] } : x === 'alert' ? { type: x, alerts: [JSON.parse(JSON.stringify(ALERT_PRESETS.open))] } : { type: x }]); }}>+ ${t('we_b_' + x)}</button>`)}</div>` : nothing}
    </div>
    <div class="field wscr"><label>${t('we_for')}<small>${t(s.screen ? 'we_for_one' : 'we_for_d')}</small></label>${h.segv(s.screen ?? 'all', [['all', t('we_scr_all')], ...SCREENS.map((x) => [x, t('we_scr_' + x)] as [string, string])], (v) => { s.screen = v === 'all' ? undefined : (v as Screen); if (s.screen) pvShow(s.screen); h.up(); })}
      ${s.screen && Object.keys(base.screens?.[s.screen] ?? {}).length ? html`<p class="hint"><button class="link" @click=${() => layer(s.screen!, {})}>${t('we_scr_reset')}</button></p>` : nothing}
      ${!s.screen && SCREENS.some((x) => Object.keys(base.screens?.[x] ?? {}).length) ? html`<p class="hint">${t('we_scr_own').replace('{s}', joinNames(SCREENS.filter((x) => Object.keys(base.screens?.[x] ?? {}).length).map((x) => t('we_scr_' + x).toLowerCase()), t('wc_and')))}</p>` : nothing}</div>
    ${h.blk('wel-sky', t('we_sky'), t(none ? 'we_sky_none' : `we_sky_${sky}`), ['sky', 'sky_motion', 'sky_weather', 'stars'], () => none ? html`<p class="hint">${t('we_sky_bg')}</p>` : html`
      <div class="field"><label>${t('we_sky_is')}</label>${h.dd('wel-sky', sky, ['day', 'calm', 'dawn', 'noon', 'dusk', 'night', 'none'].map((k) => [k, t('we_sky_' + k)] as [string, string]), (v) => lput({ sky: v === 'day' ? undefined : (v as WelcomeConfig['sky']) }))}</div>
      ${sky !== 'none' || inUse.includes('instrument') ? flick(t('we_wsky'), t('we_wsky_d'), c.sky_weather !== false, (v) => lput({ sky_weather: v ? undefined : false })) : nothing}
      ${sky !== 'none' && inUse.some((x) => x !== 'instrument') ? html`${sky === 'dawn' || sky === 'noon' || sky === 'dusk' ? nothing : flick(t('we_stars'), '', c.stars !== false, (v) => lput({ stars: v ? undefined : false }))}
        <div class="field mt"><label>${t('we_motion')}<small>${t('we_motion_d')}</small></label>${h.segv(c.sky_motion ?? 'normal', [['normal', t('we_normal')], ['slow', t('we_slow')], ['none', t('bg_none')]], (v) => lput({ sky_motion: v === 'normal' ? undefined : (v as 'slow' | 'none') }))}</div>` : nothing}`)}
    ${h.blk('wel-look', t('we_card'), `${t(small ? 'we_compact' : 'we_normal')} · ${none ? t('we_nobg') : `${c.card_opacity ?? 100} %`}`, ['size', 'density', 'text_align', 'stacked', 'color', 'card_background', 'card_opacity', 'card_radius', 'hide_border', 'hide_shadow'], () => html`
      <div class="field"><label>${t('ed_size')}</label>${h.segv(small ? 'compact' : 'normal', [['normal', t('we_normal')], ['compact', t('we_compact')]], (v) => lput({ size: v === 'compact' ? 'compact' : undefined }))}</div>
      <div class="field"><label>${t('ed_density')}</label>${h.segv(c.density ?? 'normal', [['compact', t('d_compact')], ['normal', t('d_normal')], ['airy', t('d_airy')]], (v) => lput({ density: v === 'normal' ? undefined : (v as 'compact' | 'airy') }))}</div>
      <div class="field"><label>${t('ed_text_align')}</label>${h.segv(c.text_align ?? 'left', [['left', t('al_left')], ['center', t('al_center')], ['right', t('al_right')]], (v) => lput({ text_align: v === 'left' ? undefined : (v as 'center' | 'right') }))}</div>
      ${small ? nothing : flick(t('we_stack'), t('we_stack_d'), !!c.stacked, (v) => lput({ stacked: v || undefined }))}
      <div class="field mt"><label>${t('we_accent')}<small>${t('we_accent_d')}</small></label>${h.swatches(c.color, (v) => lput({ color: v }))}${lookKey(base, me) === undefined ? nothing : html`<p class="hint">${t('we_th_color').replace('{n}', nameAs)}</p>`}</div>
      <div class="field"><label>${t('ed_bg')}</label>${h.segv(none ? 'none' : 'theme', [['theme', t('bg_theme')], ['none', t('bg_none')]], (v) => lput({ card_background: v === 'none' ? 'none' : undefined }))}</div>
      ${none ? html`<p class="hint">${t('we_nobg_d')}</p>` : html`<div class="field"><label>${t('ed_opacity')}<small>${c.card_opacity ?? 100} %</small></label>
        <input type="range" class="range" min="0" max="100" step="5" aria-label=${t('ed_opacity')} .value=${String(c.card_opacity ?? 100)} @input=${(e: Event) => { const v = Number((e.target as HTMLInputElement).value); lput({ card_opacity: v === 100 ? undefined : v }); }} /></div>
      <div class="field"><label>${t('ed_radius')}${rad >= 0 ? html`<small>${rad} px</small>` : nothing}</label>${h.segv(rad >= 0 ? 'own' : 'theme', [['theme', t('bg_theme')], ['own', t('rad_own')]], (v) => lput({ card_radius: v === 'own' ? 16 : undefined }))}
        ${rad >= 0 ? html`<input type="range" class="range" style="margin-top:10px" min="0" max="40" step="1" aria-label=${t('ed_radius')} .value=${String(rad)} @input=${(e: Event) => lput({ card_radius: Number((e.target as HTMLInputElement).value) })} />` : nothing}</div>
      ${flick(t('ed_hide_border'), '', !!c.hide_border, (v) => lput({ hide_border: v || undefined }))}
      ${inUse.includes('glass') || inUse.includes('instrument') ? flick(t('ed_hide_shadow'), '', !!c.hide_shadow, (v) => lput({ hide_shadow: v || undefined })) : nothing}`}`)}
    ${h.blk('wel-more', t('we_more'), '', ['weather', 'temperature', 'lights'], () => html`
      <div class="field"><label>${t('we_wfrom')}</label>${pick(h, c.weather, ['weather'], (v) => h.put({ weather: v }), weatherId(hass, c) ? nameOf(hass, weatherId(hass, c)!) : t('we_noweather'))}</div>
      <div class="field"><label>${t('we_temp')}<small>${t('we_temp_d')}</small></label>${pick(h, c.temperature, ['sensor', 'input_number', 'number'], (v) => h.put({ temperature: v }), t('we_temp_ph'))}</div>
      ${counted(h, t('we_lamps'), t('we_lamps_d'), lamps, ['light', 'switch', 'input_boolean', 'group'], [t('we_lamp_all'), t('we_lamp_add')], (l) => h.put({ lights: l }))}`)}
    ${us.length < 2 && all(base) ? nothing : h.blk('wel-who', t('pc_card'), whoText(t, base, us), ['for', 'not_for'], () => cardWho(h, us, base, (w) => h.put(w)))}
    <p class="hint wnote">${t('we_secret')}</p>
  </div>`;
}

export const welEdCss = css`
    .wel { padding-top: 6px; } .wel .wthm { margin-bottom: 9px; } .wel .hint { margin: 8px 0 0; } .wel .wnote { margin-top: 16px; } .wel .acts { margin-top: 12px; }
    .wwho { display: flex; flex-wrap: wrap; gap: 6px; } .wwho button { display: flex; align-items: center; gap: 7px; min-height: 36px; padding: 0 12px 0 5px; border-radius: 99px; border: 1px solid var(--b1); background: var(--s1); font-size: 13px; color: var(--t2); max-width: 100%; }
    .tell ~ .hint { margin-bottom: 14px; } .wall { border-top: 1px solid var(--b1); padding-top: 12px; margin-top: 14px; }
    .wrooms .hint { margin: 8px 0 0; } .wrooms .wout { margin-top: 12px; } .wrooms button small { opacity: .75; }
    .wwho button.al { padding-left: 12px; } .wat { font-style: normal; font-weight: 400; font-size: 12px; margin-left: 8px; padding: 1px 8px; border-radius: 99px; background: color-mix(in srgb, var(--acc) 16%, transparent); color: var(--t2); white-space: nowrap; } .adds .mini { --mdc-icon-size: 15px; margin-right: 4px; } .wwho button.add { border-style: dashed; background: none; }
    .wwho button.on { color: var(--t1); border-color: var(--c, var(--acc)); background: color-mix(in srgb, var(--c, var(--acc)) 16%, transparent); }
    .wav { width: 25px; height: 25px; border-radius: 50%; display: grid; place-items: center; font: 600 11.5px/1 inherit; font-family: inherit; font-size: 11.5px; font-weight: 600; font-style: normal; background: var(--c); color: #111; flex: none; }
    .wav.no { background: none; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--t1) 24%, transparent); color: var(--t2); }
    .wsearch { margin-bottom: 8px; } .wav.more { --c: rgba(var(--ew, 255, 255, 255), 0.18); color: inherit; }
    .wrest { margin-top: 8px; } .wrest summary { display: inline-flex; align-items: center; min-height: 32px; cursor: pointer; font-size: 13px; color: var(--acc); list-style: none; } .wrest summary::-webkit-details-marker { display: none; } .wrest summary::after { content: '⌄'; margin: -5px 0 0 6px; } .wrest[open] summary::after { transform: scaleY(-1); margin-top: 7px; } .wrest summary:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; border-radius: 6px; }
    .wrest .wsearch { margin-top: 6px; } .wlist { max-height: 190px; overflow-y: auto; overscroll-behavior: contain; }
    .wbr { position: relative; border-radius: 13px; background: var(--s1); border: 1px solid var(--b1); margin-bottom: 7px; } .wbr.op { border-color: color-mix(in srgb, var(--acc) 50%, transparent); }
    .wbr.off .wbn { opacity: 0.55; } .wbr.dr { z-index: 3; background: color-mix(in srgb, var(--t1) 12%, var(--card-background-color, #1c1c1e)); box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4); } .wbs:has(.dr) .wbr:not(.dr) { transition: transform 0.16s; }
    .wbh { display: flex; align-items: center; gap: 4px; padding: 3px 5px 3px 2px; } .wbh > button { min-height: 44px; border-radius: 9px; color: var(--t2); } .wgr, .wey { width: 36px; display: grid; place-items: center; flex: none; } .wey[aria-pressed='true'] { color: var(--t1); }
    .wgr { cursor: grab; touch-action: none; } .wbr.dr .wgr { cursor: grabbing; } .wbh svg { width: 17px; height: 17px; }
    .wbn { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; text-align: left; font-size: 13.5px; font-weight: 500; } .wbh > .wbn { color: var(--t1); } .wbn ha-icon { --mdc-icon-size: 20px; color: var(--acc); flex: none; } .wbn span { min-width: 0; } .wbn small { display: block; font-weight: 400; font-size: 12px; color: var(--t2); margin-top: 1px; }
    .wavs { display: flex; padding-left: 5px; } .wavs .wav { width: 21px; height: 21px; font-size: 10px; margin-left: -4px; }
    .wpan { padding: 12px 12px 6px; border-top: 1px solid var(--b1); } .wpan .field { margin-bottom: 16px; } curio-entity-pick.padd { display: block; margin-top: 2px; } .wel .mt { margin-top: 12px; } .wscr { margin-top: 20px; } .wic { display: flex; align-items: center; gap: 10px; } .wic > :first-child { --mdc-icon-size: 20px; flex: none; color: var(--acc); } .wpic { width: 28px; height: 28px; border-radius: 50%; object-fit: cover; display: grid; place-items: center; font-size: 12px; font-weight: 600; background: color-mix(in srgb, var(--t1) 12%, transparent); flex: none; } .wmain.wic > span.wpic { color: var(--t1); }
    .wask { display: flex; align-items: center; gap: 9px; width: 100%; min-height: 40px; padding: 5px 11px; margin: -1px 0 8px; border: 1px dashed color-mix(in srgb, var(--acc) 55%, transparent); border-radius: 11px; color: var(--acc); font-size: 12.5px; text-align: left; }
    .wup { display: flex; gap: 8px; } .wup .txt { flex: 1; min-width: 0; } .wfile { display: inline-flex; align-items: center; padding: 0 13px; border-radius: 9px; border: 1px solid var(--b1); font-size: 13px; color: var(--t1); cursor: pointer; white-space: nowrap; position: relative; } .wfile input { position: absolute; inset: 0; opacity: 0; cursor: pointer; width: 100%; font-size: 0; } .wfile:focus-within { outline: 2px solid var(--acc); outline-offset: 2px; }
    .wsay { padding: 10px 0 0; } .wsay > .hint { margin-bottom: 14px; } .wsay label { color: var(--c); } .tell { border: 1px solid var(--b1); border-radius: 12px; padding: 10px 11px; margin-bottom: 9px; } .tell.on { border-color: var(--acc); } .tl { display: flex; gap: 6px; align-items: center; margin-top: 8px; } .tl .txt { flex: 1; min-width: 0; }
    .wic > span { min-width: 0; } .wwho button:disabled { cursor: default; } .wlook { margin-top: 14px; } .wpan .tgl + .field { margin-top: 12px; } .wdel { padding: 8px 0 4px; }
    .wrow { display: flex; align-items: center; gap: 6px; padding: 3px 5px 3px 11px; min-height: 44px; border-radius: 11px; border: 1px solid var(--b1); background: var(--s1); margin-bottom: 6px; } .wrow.op { border-color: color-mix(in srgb, var(--acc) 45%, transparent); margin-bottom: 0; border-radius: 11px 11px 0 0; }
    .wmain { flex: 1; min-width: 0; text-align: left; font-size: 13px; } .wmain b { font-weight: 500; display: block; } .wmain small { display: block; font-size: 12px; color: var(--t2); overflow-wrap: anywhere; }
    .mbox { margin: 4px 0 14px; padding: 12px 11px 4px; border-radius: 12px; border: 1px solid var(--b1); background: var(--s1); } .mnow { overflow: hidden; padding: 0 2px 4px; border-radius: 10px; } .mnow curio-line { display: block; }
    .wsub curio-entity-pick + curio-entity-pick { display: block; margin-top: 6px; }
    .wsub { border: 1px solid color-mix(in srgb, var(--acc) 45%, transparent); border-top: 0; border-radius: 0 0 11px 11px; padding: 12px 11px; margin-bottom: 8px; } .wsub .field:last-child { margin-bottom: 4px; }
    .wel :focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
    .wic > span:has(+ .pcm) { flex: 1; min-width: 0; } .wmain .pcm { margin-left: auto; }
    .whead { background: none; border-style: dashed; padding-left: 5px; } .whead .txt { width: 100%; box-sizing: border-box; height: 32px; padding: 0 9px; border: 1px solid var(--b1); border-radius: 8px; background: var(--s1); } .whead small { padding: 3px 0 3px 8px; }
    @media (max-width: 480px) { .wrow:has(.cutb) .wmain > span { min-width: 0; } .wrow:has(.cutb) .wmain small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .wrow:has(.cutb) .tools { gap: 0; } .wrow:has(.cutb) .tools button { width: 25px; } .wrow:has(.pasteb) .pcm { display: none; } }
    @container (max-width: 420px) { .wavs { display: none; } } @media (max-width: 480px) { .wavs { display: none; } }
`;
