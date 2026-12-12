// v0.003: spatial grid ka brute-force se match check
import { makeGrid } from '../src/spatial.mjs';
import { RNG } from '../src/rng.mjs';
const rng = new RNG(7);
const items = [];
for (let i = 0; i < 300; i++) { const x0 = rng.range(-300, 300), y0 = rng.range(-300, 300); items.push({ x0, y0, x1: x0 + rng.range(5, 40), y1: y0 + rng.range(5, 40), h: 5 }); }
const pad = 0.5, g = makeGrid(items, 20, pad);
let bad = 0;
for (let t = 0; t < 3000; t++) {
  const x = rng.range(-320, 320), y = rng.range(-320, 320);
  const brute = items.some((s) => x > s.x0 - pad && x < s.x1 + pad && y > s.y0 - pad && y < s.y1 + pad);
  const viaGrid = g.at(x, y).some((s) => x > s.x0 - pad && x < s.x1 + pad && y > s.y0 - pad && y < s.y1 + pad);
  if (brute !== viaGrid) bad++;
}
console.log(bad === 0 ? '  ok   spatial grid == brute force' : '  FAIL spatial grid mismatch ' + bad);
console.log(bad === 0 ? '1 pass, 0 fail' : '0 pass, 1 fail');
process.exitCode = bad === 0 ? 0 : 1;
