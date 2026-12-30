/* The editor's page for mode: messages: the messages, who sees each of them, how they look, and what the card does when all is well.
   A message is set up like the ones in Velkomst, so nothing here is new to learn. The one that is open is shown in the preview, also
   when nothing is wrong. */
import { html, nothing } from 'lit';
import { formatFor } from '../engine/filter';
import { buttonsOf, canEnd, doneOf, iconOf, joins, kindOf, messagesOf, MSG_KINDS, MSG_LOOKS, READY, rulesOf, SHOW, toldNow, TONES, toneOf, waitOf, type Message, type MessagesConfig, type MsgKind, type MsgLook, type Tone } from '../messages-data';
import { I } from '../render/icons';
import { nameOf } from '../welcome-data';
import { cardWho, whoMark } from './card-people';
import { flick } from './flick';
import { forWords } from './sentence';
import { all, asNow, clean, seeAs, usersOf, whoText, type User } from './viewers';
import { buttonList, fold, move, pick, text, themes, themesOn, tools, whoOne, type WelHost } from './welcome-editor';

/** can stand there more than once: each is about something of its own */
const AGAIN = new Set<MsgKind>(['machine', 'own']);
const WAITS = [0, 3e4, 6e4, 12e4, 3e5, 6e5];
/** the message as everybody would see it. Kept, so the house is not searched again each time the editor is drawn */
const open = new WeakMap<Message, Message>();
const forAll = (m: Message): Message => { let o = open.get(m); if (!o) { const { for: _f, not_for: _n, ...x } = m; open.set(m, o = x); } return o; };
/** the names of what it is about right now */
const about = (h: WelHost, m: Message): string[] => toldNow(h.hass!, [forAll(m)], asNow(h), h.t, { first: new Map(), on: new Map(), silent: new Map() }).told.flatMap((n) => n.many?.map((x) => x.name) ?? n.ids.map((id) => (h.hass!.states[id] ? nameOf(h.hass!, id) : id))).filter(Boolean);
const fresh = (kind: MsgKind, h: WelHost): Message => {
  if (kind === 'own') return { rules: JSON.parse(JSON.stringify(READY.own.rules)) };
  return { kind, ...(READY[kind].button ? { buttons: buttonsOf({ kind }, h.t) } : {}) };
};

function one(h: WelHost, m: Message, i: number, us: User[], upd: (p: Partial<Message>) => void) {
  const { t, hass, s } = h; const kind = kindOf(m); const tone = toneOf(m); const wait = waitOf(m); const own = kind === 'own'; const so = m.machine ? hass!.states[m.machine] : undefined; const done = doneOf(m, t); const btns = buttonsOf(m, t);
  const rules = html`${h.rules(`ms-${i}`, rulesOf(m), (r) => upd({ rules: JSON.stringify(r) === JSON.stringify(READY[kind].rules) && !own ? undefined : r }), t('ms_when'), t('ed_add_rule'), { field: 'state', operator: 'is', value: '', entity: '' })}`;
  return html`<div class="wsub">${whoOne(h, m, us, (w) => upd(w))}
    ${kind === 'machine' ? html`<div class="field"><label>${t('ms_machine_w')}<small>${t('ms_machine_d')}</small></label>${pick(h, m.machine, ['sensor'], (v) => upd({ machine: v }), t('sp_level_ph'))}${m.machine && !canEnd(so) ? html`<p class="hint">${t('ms_machine_no')}</p>` : nothing}</div>` : rules}
    <div class="gap"></div>
    <div class="field"><label>${t('ms_tone')}</label>${h.segv(tone, TONES.map((x) => [x, t('ms_t_' + x)] as [string, string]), (v) => upd({ tone: v === READY[kind].tone ? undefined : (v as Tone) }))}<p class="hint">${t(`ms_t_${tone}_d`)}</p></div>
    ${text(t('we_writes'), m.text, t('we_writes_ph'), (v) => upd({ text: v }), t('we_writes_d'))}
    <div class="field"><label>${t('ed_icon_own')}</label><curio-icon-pick .hass=${hass} .value=${m.icon ?? ''} @value-changed=${(e: CustomEvent) => { e.stopPropagation(); upd({ icon: e.detail.value || undefined }); }}></curio-icon-pick></div>
    ${flick(t('ms_says'), t('ms_says_d'), m.solved !== false, (v) => upd({ solved: v ? undefined : false }))}
    ${m.solved === false ? nothing : text(t('ms_solved_w'), m.solved || undefined, t('we_writes_ph'), (v) => upd({ solved: v }), t('ms_solved_d'))}
    <div class="adds"><button class="play" @click=${() => SHOW.set(i, true)}>${I.eye}${t('ms_play')}</button></div>
    <div class="gap"></div>
    ${fold(h, `b${i}`, t('wm_btns'), [...btns.map((x) => x.name || (x.entity && hass!.states[x.entity] ? nameOf(hass!, x.entity) : '')), done].filter(Boolean).join(', ') || (btns.length ? t('wm_btns_n').replace('{n}', String(btns.length)) : t('wm_btns_0')), () => html`${buttonList(h, btns, us, (n) => upd({ buttons: n.length || READY[kind].button ? n : undefined }), undefined, undefined, 'message')}
      ${flick(t('ms_done_on'), t('ms_done_on_d'), !!done, (v) => upd({ done_button: v ? (READY[kind].done ? undefined : t('ms_do_done')) : READY[kind].done ? false : undefined }))}
      ${done ? text(t('ms_done_w'), m.done_button || undefined, READY[kind].done ? t(READY[kind].done!) : t('ms_do_done'), (v) => upd({ done_button: v ?? (READY[kind].done ? undefined : t('ms_do_done')) })) : nothing}`)}
    ${fold(h, `m${i}`, t('wm_more'), [`${t('ms_wait')}: ${wait ? forWords(wait, t) : t('ms_wait_0').toLowerCase()}`, ...(joins(m) ? [t('wm_join')] : [])].join(' · '), () => html`
      ${kind === 'machine' ? nothing : html`<div class="field"><label>${t('ms_wait')}</label>${h.dd(`ms-${i}-wait`, String(wait), [...new Set([...WAITS, wait])].sort((a, b) => a - b).map((x) => [String(x), x ? forWords(x, t) : t('ms_wait_0')] as [string, string]), (v) => { const n = Number(v); upd({ wait: n === waitOf({ ...m, wait: undefined }) ? undefined : n ? formatFor(n) : 0 }); })}<p class="hint">${t('ms_wait_d')}</p></div>
      ${flick(t('wm_join'), t('wm_join_d'), joins(m), (v) => upd({ join: v === !!READY[kind].join ? undefined : v }))}`}
      ${flick(t('wm_sub_on'), '', m.sub !== false, (v) => upd({ sub: v ? undefined : false }))}
      ${m.sub === false ? nothing : text(t('wm_sub'), m.sub, t('wm_sub_ph'), (v) => upd({ sub: v }), t(joins(m) ? 'wm_sub_dj' : 'wm_sub_d'))}
      ${tone === 'urgent' ? html`<p class="hint">${t('ms_cross_u')}</p>` : done ? html`<p class="hint">${t('ms_cross_done')}</p>` : flick(t('ms_cross'), t('ms_cross_d'), m.dismiss !== false, (v) => upd({ dismiss: v ? undefined : false }))}`)}
    <div class="acts">${h.action(`ms-${i}-tap`, t('ed_tap'), m.tap_action ?? { action: 'more-info' }, (x) => upd({ tap_action: x?.action && x.action !== 'more-info' ? x : x?.entity ? x : undefined }))}${joins(m) && !m.tap_action ? html`<p class="hint">${t('wm_unf')}</p>` : nothing}</div></div>`;
}

export function messagesPage(h: WelHost) {
  const { hass, t, s } = h; const c = h.c as unknown as MessagesConfig; if (!hass) return nothing;
  const l = messagesOf(c); const set = (p: Partial<MessagesConfig>) => h.put(p as any); const put = (n: Message[]) => set({ messages: n.map(clean) });
  const us = usersOf(h, [c, ...l.flatMap((m) => [m, ...(Array.isArray(m.buttons) ? m.buttons : [])]).filter(Boolean), Object.keys(c.looks ?? {})]); const me = asNow(h);
  const look = MSG_LOOKS.includes(c.look!) ? c.look! : 'card'; const inUse = themesOn(h.c); const rad = c.card_radius ?? -1; const op = c.card_opacity ?? 100;
  if (s.alert !== undefined && !l[s.alert]) s.alert = undefined;
  SHOW.set(s.alert);
  const at = (i?: number) => { s.alert = i; s.fold = s.btn = undefined; h.up(); };
  return html`<div class="wel">
    ${themes(h, us, me)}
    ${us.length < 2 ? nothing : seeAs(h, us)}
    <div class="field"><label>${t('r_messages')}<small>${t('ms_list_d')}</small></label>${l.map((m, i) => {
      const kind = kindOf(m); const names = kind === 'machine' && !m.machine ? [] : about(h, m); const on = s.alert === i;
      return html`<div class="wrow ${on ? 'op' : ''}"><button class="wmain wic" aria-expanded=${on} @click=${() => at(on ? undefined : i)}><ha-icon .icon=${iconOf(m)}></ha-icon><span><b>${m.text || t('ms_k_' + kind)}</b>
          <small>${t('ms_t_' + toneOf(m))} · ${kind === 'machine' && !m.machine ? t('ms_pick') : names.length ? `${t('sn_hits')}: ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}` : t('we_quiet')}</small></span></button>${whoMark(h, us, m)}
        ${tools(t, i, l.length, (d) => { at(); put(move(l, i, d)); }, () => { at(); put(l.filter((_, k) => k !== i)); })}</div>
        ${on ? one(h, m, i, us, (p) => put(l.map((x, k) => (k === i ? { ...x, ...p } : x)))) : nothing}`;
    })}
      <div class="adds">${MSG_KINDS.filter((k) => AGAIN.has(k) || !l.some((m) => m.kind === k)).map((k) => html`<button @click=${() => { at(l.length); put([...l, fresh(k, h)]); }}>+ ${t('ms_k_' + k)}</button>`)}</div></div>
    <div class="field"><label>${t('wm_look')}</label>${h.segv(look, MSG_LOOKS.map((x) => [x, t('ms_l_' + x)] as [string, string]), (v) => set({ look: v === 'card' ? undefined : (v as MsgLook) }))}<p class="hint">${t(`ms_l_${look}_d`)}</p></div>
    <div class="field"><label>${t('ms_quiet')}</label>${h.segv(c.when_ok === 'say' ? 'say' : 'none', [['none', t('ms_quiet_none')], ['say', t('ms_quiet_say')]], (v) => set({ when_ok: v === 'say' ? 'say' : undefined }))}<p class="hint">${t(c.when_ok === 'say' ? 'ms_quiet_say_d' : 'ms_quiet_none_d')}</p></div>
    ${c.when_ok === 'say' ? text(t('we_writes'), c.ok_text, t('ms_all_ok'), (v) => set({ ok_text: v })) : nothing}
    ${h.blk('msg-look', t('we_card'), look === 'card' ? `${op} %` : t('we_nobg'), ['color', 'card_opacity', 'card_radius', 'hide_border', 'hide_shadow'], () => html`
      <div class="field"><label>${t('we_accent')}<small>${t('ms_accent_d')}</small></label>${h.swatches(c.color, (v) => set({ color: v }))}</div>
      ${look !== 'card' ? nothing : html`<div class="field"><label>${t('ed_opacity')}<small>${op} %</small></label>
        <input type="range" class="range" min="0" max="100" step="5" aria-label=${t('ed_opacity')} .value=${String(op)} @input=${(e: Event) => { const v = Number((e.target as HTMLInputElement).value); set({ card_opacity: v === 100 ? undefined : v }); }} /></div>
      <div class="field"><label>${t('ed_radius')}${rad >= 0 ? html`<small>${rad} px</small>` : nothing}</label>${h.segv(rad >= 0 ? 'own' : 'theme', [['theme', t('bg_theme')], ['own', t('rad_own')]], (v) => set({ card_radius: v === 'own' ? 16 : undefined }))}
        ${rad >= 0 ? html`<input type="range" class="range" style="margin-top:10px" min="0" max="40" step="1" aria-label=${t('ed_radius')} .value=${String(rad)} @input=${(e: Event) => set({ card_radius: Number((e.target as HTMLInputElement).value) })} />` : nothing}</div>
      ${flick(t('ed_hide_border'), '', !!c.hide_border, (v) => set({ hide_border: v || undefined }))}
      ${inUse.includes('glass') || inUse.includes('instrument') ? flick(t('ed_hide_shadow'), '', !!c.hide_shadow, (v) => set({ hide_shadow: v || undefined })) : nothing}`}`)}
    ${us.length < 2 && all(c) ? nothing : h.blk('wel-who', t('pc_card'), whoText(t, c, us), ['for', 'not_for'], () => cardWho(h, us, c, (w) => set(w)))}
  </div>`;
}
