// dist/game.js banata hai (three.js samet, ek file). Chalao: npm i && node build.mjs
import { build } from 'esbuild';
await build({
  entryPoints: ['src/main.mjs'],
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'es2019',
  outfile: 'dist/game.js',
  logLevel: 'info',
});
