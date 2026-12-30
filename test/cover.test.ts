/* Which cover lies behind a player: what each layout starts with, what is chosen, and when there is nothing to show. */
import { coverAuto, coverBg, coverOf } from '../src/render/cover';

export function run() {
  let passed = 0; const messages: string[] = [];
  const eq = (name: string, got: unknown, want: unknown) => { if (JSON.stringify(got) === JSON.stringify(want)) passed++; else messages.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const c = (o: object) => ({ type: 'x', ...o }) as any;
  eq('nothing chosen', [{}, { layout: 'tiles' }, { layout: 'list' }, { layout: 'grid' }, { layout: 'chips' }].map((o) => coverBg(c(o))), ['calm', 'calm', 'none', 'none', 'none']);
  eq('tiles without a background', [{ item_fill: false }, { item_style: 'plain' }, { item_style: 'theme' }, { item_fill: true, item_style: 'plain' }].map((o) => coverAuto(c(o))), ['none', 'none', 'calm', 'calm']);
  eq('chosen', ['tiles', 'list', 'grid', 'chips'].map((layout) => coverBg(c({ layout, media_cover: 'strong' }))), ['strong', 'strong', 'strong', 'none']);
  eq('chosen without a background', coverBg(c({ item_fill: false, media_cover: 'calm' })), 'calm');
  eq('turned off, and a word it does not know', [coverBg(c({ media_cover: 'none' })), coverBg(c({ media_cover: 'x' })), coverBg(c({ layout: 'list', media_cover: 'x' }))], ['none', 'calm', 'none']);
  const cls = (o: object, pic: string | undefined, on: boolean) => coverOf(c(o), pic, on).cls.trim();
  eq('the classes', [cls({}, '/a.png', true), cls({}, '/a.png', false), cls({}, undefined, true), cls({ layout: 'list' }, '/a.png', true), cls({ media_cover: 'strong' }, '/a.png', true)], ['cov cov-calm', 'cov cov-calm cov-rest', '', '', 'cov cov-strong']);
  return { passed, failed: messages.length, messages };
}
