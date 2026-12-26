import resolve from '@rollup/plugin-node-resolve';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';

export default {
  input: 'src/curio-card.ts',
  output: { file: 'dist/curio-card.js', format: 'es', sourcemap: false },
  plugins: [resolve(), typescript(), terser({ format: { comments: false } })],
};
