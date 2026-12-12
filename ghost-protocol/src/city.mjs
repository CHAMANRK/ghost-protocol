// Shehar ka layout: chauraahe, block, imaaratein, insaan ke footpath graph, lamps, ped. Pure data, three.js nahi.
import { N, P, R, S, HALF, ORIGIN, FLOOR, DIRS, lineAt } from './config.mjs';
import { RNG } from './rng.mjs';

const WALLS = ['#e9e1d1', '#d8cdb7', '#cdd5d8', '#c8b6a3', '#b8c4ae', '#dcc2b8', '#a9b3c4', '#e6d6aa', '#d9d9d4', '#c2cdd6'];
const HOUSES = ['#e07a5f', '#f2cc8f', '#81b29a', '#9db4c0', '#e9c46a', '#d4a373', '#cdb4db', '#a8dadc'];
const ROOFS = ['#8a8f94', '#7d6f66', '#9a8c7e', '#6f7a80'];

const SPECIAL = {
  '3,1': 'police', '2,4': 'bank', '1,2': 'home', '4,1': 'market',
  '4,4': 'park', '0,4': 'park', '5,0': 'park',
  '1,4': 'houses', '0,1': 'houses', '5,2': 'houses', '0,2': 'houses',
};

const mod = (v, m) => ((v % m) + m) % m;
function inBlock1D(v) { const r = mod(v - ORIGIN, P); return r >= HALF && r <= P - HALF; }
// footpath/block ke upar unchai, sadak pe 0
export function groundH(x, y) { return inBlock1D(x) && inBlock1D(y) ? 0.15 : 0; }

export function buildCity(seed = 11) {
  const rng = new RNG(seed);
  const city = { seed, inters: [], blocks: [], ring: [], nodes: [], adj: [], solids: [], lamps: [], trees: [], landmarks: [], spawn: null };

  city.has = (i, j) => i >= 0 && j >= 0 && i <= N && j <= N;
  city.interAt = (i, j) => city.inters[j * (N + 1) + i];
  city.blockAt = (bi, bj) => (bi < 0 || bj < 0 || bi >= N || bj >= N ? null : city.blocks[bj * N + bi]);

  // chauraahe
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const arms = DIRS.map((dd) => city.has(i + dd[0], j + dd[1]));
    city.inters.push({ id: j * (N + 1) + i, i, j, x: lineAt(i), y: lineAt(j), arms });
  }

  function makeBlock(bi, bj, ring) {
    const b = { bi, bj, ring, x0: lineAt(bi) + HALF, y0: lineAt(bj) + HALF, x1: lineAt(bi + 1) - HALF, y1: lineAt(bj + 1) - HALF, type: ring ? 'ring' : (SPECIAL[bi + ',' + bj] || 'city'), lots: [], grass: false };
    b.cx = (b.x0 + b.x1) / 2; b.cy = (b.y0 + b.y1) / 2;
    return b;
  }

  function addLot(b, x0, y0, x1, y1, h, color, extra) {
    const lot = Object.assign({ x0, y0, x1, y1, h, color, roof: rng.pick(ROOFS), tag: null }, extra || {});
    b.lots.push(lot);
    city.solids.push({ x0, y0, x1, y1, h: h + 0.15 });
    return lot;
  }

  function grid(b, ix0, iy0, ix1, iy1, cols, rows, gap, fn) {
    const w = (ix1 - ix0 - gap * (cols - 1)) / cols, d = (iy1 - iy0 - gap * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      fn(ix0 + c * (w + gap), iy0 + r * (d + gap), ix0 + c * (w + gap) + w, iy0 + r * (d + gap) + d, c, r);
    }
  }

  function genLots(b) {
    const ix0 = b.x0 + S + 0.5, iy0 = b.y0 + S + 0.5, ix1 = b.x1 - S - 0.5, iy1 = b.y1 - S - 0.5;
    const dist = Math.hypot(b.cx, b.cy) / (N * P * 0.5);
    const c = Math.max(0, 1.1 - dist);
    const tallBase = 7 + c * 22;
    const hgt = (k) => Math.min(9 * FLOOR, Math.max(2 * FLOOR, Math.round((tallBase * k) / FLOOR) * FLOOR));

    if (b.type === 'ring') {
      grid(b, ix0, iy0, ix1, iy1, 2, 2, 4, (a, bb, cc, dd) => addLot(b, a, bb, cc, dd, hgt(rng.range(0.4, 0.9)), rng.pick(WALLS)));
      return;
    }
    if (b.type === 'park') {
      b.grass = true;
      for (let k = 0; k < 34; k++) city.trees.push({ x: rng.range(ix0 + 2, ix1 - 2), y: rng.range(iy0 + 2, iy1 - 2), s: rng.range(0.8, 1.5) });
      return;
    }
    if (b.type === 'police') {
      const lot = addLot(b, b.cx - 26, iy1 - 30, b.cx + 26, iy1, 18, '#b9c5d6', { tag: 'police', roof: '#55657a' });
      city.landmarks.push({ type: 'police', name: 'POLICE STATION', x: b.cx, y: iy1 + 1.5, lot });
      grid(b, ix0, iy0, ix1, iy0 + 26, 3, 1, 3, (a, bb, cc, dd) => addLot(b, a, bb, cc, dd, hgt(rng.range(0.4, 0.7)), rng.pick(WALLS)));
      return;
    }
    if (b.type === 'bank') {
      const lot = addLot(b, b.cx - 24, iy1 - 34, b.cx + 24, iy1, 21.6, '#a8c0b4', { tag: 'bank', roof: '#4d6358' });
      city.landmarks.push({ type: 'bank', name: 'BANK', x: b.cx, y: iy1 + 1.5, lot });
      grid(b, ix0, iy0, ix1, iy0 + 24, 3, 1, 3, (a, bb, cc, dd) => addLot(b, a, bb, cc, dd, hgt(rng.range(0.5, 0.9)), rng.pick(WALLS)));
      return;
    }
    if (b.type === 'home') {
      const hx = b.cx - 8;
      const lot = addLot(b, hx, iy1 - 14, hx + 16, iy1, 7.2, '#f2cc8f', { tag: 'home', roof: '#9b5b45' });
      city.landmarks.push({ type: 'home', name: 'GHAR', x: hx + 8, y: iy1 + 1.5, lot });
      grid(b, ix0, iy0, ix1, iy1 - 18, 4, 2, 3, (a, bb, cc, dd) => addLot(b, a, bb, cc, dd, rng.pick([7.2, 10.8]), rng.pick(HOUSES)));
      return;
    }
    if (b.type === 'houses') {
      grid(b, ix0, iy0, ix1, iy1, 4, 3, 3, (a, bb, cc, dd) => addLot(b, a, bb, cc, dd, rng.pick([7.2, 10.8, 10.8]), rng.pick(HOUSES)));
      return;
    }
    if (b.type === 'market') {
      grid(b, ix0, iy0, ix1, iy1, 4, 2, 3, (a, bb, cc, dd) => addLot(b, a, bb, cc, dd, rng.pick([7.2, 10.8]), rng.pick(HOUSES)));
      return;
    }
    const cols = rng.int(2, 3), rows = rng.int(2, 3);
    grid(b, ix0, iy0, ix1, iy1, cols, rows, 3, (a, bb, cc, dd) => addLot(b, a, bb, cc, dd, hgt(rng.range(0.6, 1.3)), rng.pick(WALLS)));
  }

  // andar ke blocks
  for (let bj = 0; bj < N; bj++) for (let bi = 0; bi < N; bi++) {
    const b = makeBlock(bi, bj, false);
    city.blocks.push(b);
  }
  city.blocks.forEach(genLots);

  // bahar ka ring (decor): 2 block moti
  for (let bj = -2; bj < N + 2; bj++) for (let bi = -2; bi < N + 2; bi++) {
    if (bi >= 0 && bi < N && bj >= 0 && bj < N) continue;
    const b = makeBlock(bi, bj, true);
    city.ring.push(b);
    genLots(b);
  }

  // lamps aur street trees: har block ke kinaron pe
  function edgePoints(b, t) {
    return [
      { x: b.x0 + (b.x1 - b.x0) * t, y: b.y0 + 1, ox: 0, oy: -1 },
      { x: b.x1 - 1, y: b.y0 + (b.y1 - b.y0) * t, ox: 1, oy: 0 },
      { x: b.x0 + (b.x1 - b.x0) * t, y: b.y1 - 1, ox: 0, oy: 1 },
      { x: b.x0 + 1, y: b.y0 + (b.y1 - b.y0) * t, ox: -1, oy: 0 },
    ];
  }
  for (const b of city.blocks.concat(city.ring)) {
    for (const t of [0.25, 0.75]) edgePoints(b, t).forEach((p) => city.lamps.push(p));
    if (b.type === 'park' || b.ring) continue;
    for (const t of [0.125, 0.375, 0.625, 0.875]) {
      edgePoints(b, t).forEach((p) => { if (rng.chance(0.3)) city.trees.push({ x: p.x - p.ox * 0.2, y: p.y - p.oy * 0.2, s: rng.range(0.7, 1.1) }); });
    }
  }

  // insaan ke liye footpath graph: har block ke aas-paas ka loop (16 node), chauraahon pe crossing
  const addNode = (x, y, bi, bj) => { const n = { id: city.nodes.length, x, y, bi, bj }; city.nodes.push(n); city.adj.push([]); return n.id; };
  const link = (a, b, cross) => {
    const A = city.nodes[a], B = city.nodes[b];
    const len = Math.hypot(A.x - B.x, A.y - B.y);
    city.adj[a].push({ to: b, len, cross });
    city.adj[b].push({ to: a, len, cross });
  };
  const loopOf = {};
  for (const b of city.blocks) {
    const lx0 = b.x0 + 2, ly0 = b.y0 + 2, lx1 = b.x1 - 2, ly1 = b.y1 - 2;
    const ids = [];
    for (let k = 0; k < 4; k++) ids.push(addNode(lx0 + (lx1 - lx0) * (k / 4), ly0, b.bi, b.bj));   // north edge, west->east
    for (let k = 0; k < 4; k++) ids.push(addNode(lx1, ly0 + (ly1 - ly0) * (k / 4), b.bi, b.bj));   // east edge
    for (let k = 0; k < 4; k++) ids.push(addNode(lx1 - (lx1 - lx0) * (k / 4), ly1, b.bi, b.bj));   // south edge, east->west
    for (let k = 0; k < 4; k++) ids.push(addNode(lx0, ly1 - (ly1 - ly0) * (k / 4), b.bi, b.bj));   // west edge, south->north
    for (let k = 0; k < 16; k++) link(ids[k], ids[(k + 1) % 16], -1);
    loopOf[b.bi + ',' + b.bj] = ids;   // 0 NW, 4 NE, 8 SE, 12 SW
  }
  const corner = (bi, bj, idx) => { const l = loopOf[bi + ',' + bj]; return l ? l[idx] : null; };
  for (const I of city.inters) {
    const bl = corner(I.i - 1, I.j - 1, 8), br = corner(I.i, I.j - 1, 12), tl = corner(I.i - 1, I.j, 4), tr = corner(I.i, I.j, 0);
    const pairs = [[bl, br], [tl, tr], [bl, tl], [br, tr]];
    for (const [a, b] of pairs) if (a !== null && b !== null) link(a, b, I.id);
  }
  city.loopOf = loopOf;

  // player ka spawn: ghar ke saamne footpath
  const home = city.landmarks.find((l) => l.type === 'home');
  city.spawn = { x: home.x, y: home.y + 1.5 };
  return city;
}
