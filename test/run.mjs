/* Runs every test/*.test.ts: each is bundled with the card's own TypeScript settings and run in Node.
   npm test runs them all; node test/run.mjs rules-engine runs the ones whose name contains that word. */
import { rollup } from 'rollup';
import typescript from '@rollup/plugin-typescript';
import resolve from '@rollup/plugin-node-resolve';
import { readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
process.env.CURIO_ROOT = join(here, '..');
const only = process.argv[2];
const files = readdirSync(here).filter((f) => f.endsWith('.test.ts') && (!only || f.includes(only))).sort();
const out = mkdtempSync(join(tmpdir(), 'curio-test-'));
let failed = 0;
try {
  for (const f of files) {
    const bundle = await rollup({
      input: join(here, f),
      plugins: [resolve({ exportConditions: ['node'] }), typescript({ tsconfig: join(here, "tsconfig.json"), outDir: out, outputToFilesystem: false })],
      onwarn: (w, warn) => { if (w.code !== 'CIRCULAR_DEPENDENCY' && w.code !== 'THIS_IS_UNDEFINED') warn(w); },
    });
    const file = join(out, f.replace(/\.ts$/, '.mjs'));
    await bundle.write({ file, format: 'es' });
    await bundle.close();
    const mod = await import(pathToFileURL(file).href);
    const res = await mod.run();
    failed += res.failed;
    console.log(`${res.failed ? '✗' : '✓'} ${f}: ${res.passed} passed, ${res.failed} failed`);
    for (const m of res.messages) console.log('   ' + m);
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
