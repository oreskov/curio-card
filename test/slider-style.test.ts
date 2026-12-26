/* Whose bar the sliders get: slider_style, else the card's theme. */
import { audit } from '../src/editor/migrate';
import { barStyle } from '../src/render/meter';

export function run() {
  const messages: string[] = []; let passed = 0, failed = 0;
  const is = (what: string, a: unknown, b: unknown) => { if (JSON.stringify(a) === JSON.stringify(b)) passed++; else { failed++; messages.push(`${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`); } };
  const style = (c: object) => barStyle({ type: 'custom:curio-card', ...c } as any);
  is('nothing set', style({}), 'glass');
  is("the card's theme", style({ theme: 'pulse' }), 'pulse');
  is('theme', style({ theme: 'pulse', slider_style: 'theme' }), 'pulse');
  is('borrowed', style({ theme: 'pulse', slider_style: 'aurora' }), 'aurora');
  is('filled', style({ theme: 'thermal', slider_style: 'bar' }), 'bar');
  is('unknown', style({ theme: 'thermal', slider_style: 'nonsense' }), 'thermal');
  is('Clean up leaves it alone', audit({ type: 'custom:curio-card', entities: ['light.x'], slider_style: 'bar' } as any).changes, []);
  return { passed, failed, messages };
}
