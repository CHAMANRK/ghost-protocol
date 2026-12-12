// Chhota geometry builder: boxes/cylinders/quads ko ek BufferGeometry me merge karta hai (vertex colors ke saath).
import { BufferGeometry, Float32BufferAttribute, Color } from 'three';

const _c = new Color();
export function rgb(hex) { _c.set(hex); return [_c.r, _c.g, _c.b]; }

const FACES = [
  { n: [1, 0, 0], v: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
  { n: [0, 1, 0], v: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
  { n: [0, -1, 0], v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
  { n: [0, 0, 1], v: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, -1], v: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
];

export class GeoBuilder {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }

  _push(pt, n, col, uv) {
    this.p.push(pt[0], pt[1], pt[2]);
    this.n.push(n[0], n[1], n[2]);
    this.c.push(col[0], col[1], col[2]);
    this.u.push(uv ? uv[0] : 0, uv ? uv[1] : 0);
  }

  tri(a, b, c, n, col, uv) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) { const t = b; b = c; c = t; if (uv) { const u = uv[1]; uv = [uv[0], uv[2], u]; } }
    this._push(a, n, col, uv && uv[0]); this._push(b, n, col, uv && uv[1]); this._push(c, n, col, uv && uv[2]);
  }

  // p0..p3 saamne se dekhne par ek order me; winding khud theek hoti hai
  quad(p0, p1, p2, p3, n, col, uv) {
    this.tri(p0, p1, p2, n, col, uv && [uv[0], uv[1], uv[2]]);
    this.tri(p0, p2, p3, n, col, uv && [uv[0], uv[2], uv[3]]);
  }

  box(cx, cy, cz, w, h, d, color, o = {}) {
    const col = typeof color === 'string' || typeof color === 'number' ? rgb(color) : color;
    const rot = o.rotY || 0, cs = Math.cos(rot), sn = Math.sin(rot);
    const T = (x, y, z) => [cx + x * cs + z * sn, cy + y, cz - x * sn + z * cs];
    const Nn = (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs];
    for (const f of FACES) {
      if (o.noBottom && f.n[1] === -1) continue;
      const vs = f.v.map((q) => T(q[0] * w / 2, q[1] * h / 2, q[2] * d / 2));
      this.quad(vs[0], vs[1], vs[2], vs[3], Nn(f.n[0], f.n[1], f.n[2]), col, null);
    }
  }

  // axis 'y' (khadi) ya 'z' (pahiye ka axle z pe) ya 'x'
  cyl(cx, cy, cz, r, len, color, seg = 8, axis = 'y') {
    const col = typeof color === 'string' || typeof color === 'number' ? rgb(color) : color;
    const map = axis === 'y' ? (a, b, c) => [a, c, b] : axis === 'z' ? (a, b, c) => [a, b, c] : (a, b, c) => [c, a, b];
    const ring = (z) => { const o = []; for (let i = 0; i < seg; i++) { const t = (i / seg) * Math.PI * 2; o.push([Math.cos(t) * r, Math.sin(t) * r, z]); } return o; };
    const a = ring(-len / 2), b = ring(len / 2);
    const P = (q) => { const m = map(q[0], q[1], q[2]); return [cx + m[0], cy + m[1], cz + m[2]]; };
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      const mid = (i + 0.5) / seg * Math.PI * 2;
      const nn = map(Math.cos(mid), Math.sin(mid), 0);
      this.quad(P(a[i]), P(a[j]), P(b[j]), P(b[i]), nn, col, null);
      const nz = map(0, 0, 1), nm = map(0, 0, -1);
      this.tri(P([0, 0, len / 2]), P(b[i]), P(b[j]), nz, col, null);
      this.tri(P([0, 0, -len / 2]), P(a[i]), P(a[j]), nm, col, null);
    }
  }

  build() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere();
    return g;
  }
}
