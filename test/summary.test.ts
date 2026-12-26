/* The bubble by the title: the card's own words, the user's words, and one against several. */
import { summaryOf } from '../src/engine/summary';
import { translator } from '../src/i18n';

export async function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${m}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); } };
  const l = (kind: string, on: number, off = 0, attention = false): any[] => [...Array(on).fill({ kind, active: true, attention }), ...Array(off).fill({ kind, active: false, attention: false })];
  const say = (items: any[], cfg: object = {}, lang = 'da') => { const s = summaryOf(items, cfg, translator(lang)); return `${s.tone}${s.dot ? '•' : ''}${s.bits.map((b) => (b.b ? `*${b.v}*` : b.v)).join('')}`; };
  eq([say(l('light', 1)), say(l('light', 3)), say(l('media', 1)), say(l('media', 2)), say([...l('light', 1), ...l('fan', 1)])], ['acc•*1* tændt', 'acc•*3* tændt', 'acc•*1* aktiv', 'acc•*2* aktive', 'acc•*2* aktive'], 'everything is on');
  eq([say(l('light', 1), {}, 'en'), say(l('cover', 2), {}, 'en')], ['acc•*1* on', 'acc•*2* active'], 'in English');
  eq([say(l('light', 3, 5)), say(l('light', 0, 1)), say(l('media', 1, 2)), say(l('number', 4)), say([...l('light', 1), ...l('number', 1)])], ['acc•*3* af 8 tændt', '•*0* af 1 tændt', 'acc•*1* af 3 aktive', '*4*', '*2*'], 'otherwise as before');
  eq(say([...l('binary', 2, 0, true), ...l('light', 1)]), 'bad•*2* kræver opmærksomhed', 'attention');
  const own = { summary_text: '{count} lamper er tændt', summary_text_one: '{count} lampe er tændt' };
  eq([0, 1, 2].map((n) => say(l('light', n, 3), own)), ['•*0* lamper er tændt', 'acc•*1* lampe er tændt', 'acc•*2* lamper er tændt'], 'one and several');
  eq([say(l('light', 1), { summary_text: '{count} af {total} lys' }), say(l('light', 1), { summary_text: '{antal} lys, {ialt} i alt' }), say(l('light', 1), { summary_text: ' ', summary_text_one: ' ' }), say(l('light', 1), { summary_text: 'Lys {hej} {constructor}' })], ['acc•*1* af *1* lys', 'acc•*1* lys, *1* i alt', 'acc•*1* tændt', 'acc•Lys {hej} {constructor}'], 'the words that are filled in, and nothing else');
  eq(say(l('binary', 2, 3, true), { summary_text: '{count} vinduer er åbne' }), 'bad•*2* vinduer er åbne', 'own words win over attention, and the colour stays');
  return { passed, failed, messages };
}
