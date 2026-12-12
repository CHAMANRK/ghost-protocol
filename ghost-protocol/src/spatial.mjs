// Simple uniform grid: rectangles ko cells me daalo, point query O(1) ke aas-paas.
// pad: rectangle ke aas-paas ka extra margin (player radius / camera check ke liye).
export function makeGrid(items, cell, pad) {
  const map = new Map();
  const EMPTY = [];
  const key = (i, j) => i * 100003 + j;
  for (const s of items) {
    const i0 = Math.floor((s.x0 - pad) / cell), i1 = Math.floor((s.x1 + pad) / cell);
    const j0 = Math.floor((s.y0 - pad) / cell), j1 = Math.floor((s.y1 + pad) / cell);
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const k = key(i, j);
        let list = map.get(k);
        if (!list) { list = []; map.set(k, list); }
        list.push(s);
      }
    }
  }
  return {
    at(x, y) { return map.get(key(Math.floor(x / cell), Math.floor(y / cell))) || EMPTY; },
  };
}
