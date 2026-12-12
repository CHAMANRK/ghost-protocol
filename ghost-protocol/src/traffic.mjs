// Gaadi sim: lanes + turns ka path graph, IDM following, signal, spillback, conflict-aware turns, insaan/player ke liye rukna.
import { DIRS, HS, LANE, leftOf } from './config.mjs';

export const VTYPES = {
  car:  { len: 4.2, wid: 1.8, v0: [10, 13.5], a: 2.2, b: 3.0, s0: 2.0, T: 1.2 },
  bike: { len: 2.0, wid: 0.75, v0: [9, 13], a: 3.2, b: 4.0, s0: 1.3, T: 0.9 },
  auto: { len: 2.7, wid: 1.4, v0: [7, 9.5], a: 1.8, b: 3.0, s0: 1.8, T: 1.2 },
  bus:  { len: 9.5, wid: 2.5, v0: [8, 10.5], a: 1.4, b: 2.5, s0: 2.5, T: 1.4 },
};

const CAR_COLORS = [0xf2f2ee, 0xd8d8d4, 0x2b2f36, 0xb23a3a, 0x3a5f9e, 0x8a9296, 0xe8c84a, 0x4c7a56, 0x7b4b3a];
const BIKE_COLORS = [0x1f2428, 0xb23a3a, 0x3a5f9e, 0xd8d8d4, 0x6b6f73];

// Left-hand traffic me right turn: (dout - din + 4) % 4 === 1 (opposite lane ko kaatta hai)
const isRightTurn = (din, dout) => ((dout - din + 4) % 4) === 1;

// Kya do turns (d1->o1 aur d2->o2) ek hi chauraahe me takra sakte hain?
function turnsConflict(d1, o1, d2, o2) {
  if (d1 === d2) return false;
  if (d2 === (d1 + 2) % 4) {
    // Opposite approaches: straight/left apne-apne side pe rehte hain, right turn conflict karta hai
    return isRightTurn(d1, o1) || isRightTurn(d2, o2);
  }
  return true; // perpendicular approach ki koi bhi gaadi chauraahe me ho to ruko
}

function makePath(kind, pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { kind, pts, cum, len: cum[cum.length - 1], vehicles: [], next: [], inter: -1, din: -1, dout: -1, vmax: 99, id: -1 };
}

export function sample(path, s, out) {
  const c = path.cum, pts = path.pts;
  if (s < 0) s = 0;
  if (s > path.len) s = path.len;
  let i = 1;
  while (i < c.length - 1 && c[i] < s) i++;
  const seg = c[i] - c[i - 1] || 1, f = (s - c[i - 1]) / seg;
  const ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1];
  out.x = ax + (bx - ax) * f; out.y = ay + (by - ay) * f;
  const dl = Math.hypot(bx - ax, by - ay) || 1;
  out.dx = (bx - ax) / dl; out.dy = (by - ay) / dl;
  return out;
}

export class Traffic {
  constructor(city, signals, rng) {
    this.city = city; this.signals = signals; this.rng = rng;
    this.paths = [];
    this.laneOut = city.inters.map(() => [null, null, null, null]);
    this.laneIn = city.inters.map(() => [null, null, null, null]);
    this.turn = city.inters.map(() => [0, 1, 2, 3].map(() => [null, null, null, null]));
    this.vehicles = [];
    this.stats = { enters: 0, redEnters: 0, yellowEnters: 0 };
    this._tmp = { x: 0, y: 0, dx: 0, dy: 0 };
    this._tmp2 = { x: 0, y: 0, dx: 0, dy: 0 };
    this._build();
  }

  _out(I, d) { const u = DIRS[d], l = leftOf(d); return [I.x + u[0] * HS + l[0] * LANE, I.y + u[1] * HS + l[1] * LANE]; }
  _in(I, d) { const u = DIRS[d], l = leftOf(d); return [I.x - u[0] * HS + l[0] * LANE, I.y - u[1] * HS + l[1] * LANE]; }

  _add(p) { p.id = this.paths.length; this.paths.push(p); return p; }

  _build() {
    const city = this.city;
    for (const A of city.inters) for (let d = 0; d < 4; d++) {
      if (!A.arms[d]) continue;
      const B = city.interAt(A.i + DIRS[d][0], A.j + DIRS[d][1]);
      const lane = this._add(makePath('lane', [this._out(A, d), this._in(B, d)]));
      lane.inter = B.id; lane.din = d; lane.vmax = 99;
      this.laneOut[A.id][d] = lane;
      this.laneIn[B.id][d] = lane;
    }
    for (const I of city.inters) for (let din = 0; din < 4; din++) {
      if (!I.arms[(din + 2) % 4]) continue;      // is disha se aane ka raasta nahi
      for (let dout = 0; dout < 4; dout++) {
        if (!I.arms[dout] || dout === (din + 2) % 4) continue; // U-turn nahi
        const p0 = this._in(I, din), p2 = this._out(I, dout);
        let pts;
        if (din === dout) pts = [p0, p2];
        else {
          const u = DIRS[din];
          const k = (p2[0] - p0[0]) * u[0] + (p2[1] - p0[1]) * u[1];
          const c = [p0[0] + u[0] * k, p0[1] + u[1] * k];
          pts = [];
          for (let t = 0; t <= 1.0001; t += 0.125) {
            const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, e = t * t;
            pts.push([a * p0[0] + b * c[0] + e * p2[0], a * p0[1] + b * c[1] + e * p2[1]]);
          }
        }
        const t = this._add(makePath('turn', pts));
        t.inter = I.id; t.din = din; t.dout = dout;
        t.vmax = din === dout ? 99 : (isRightTurn(din, dout) ? 6.5 : 4.5); // right turn badi, left tight
        t.next = [this.laneOut[I.id][dout]];
        this.turn[I.id][din][dout] = t;
      }
    }
    for (const lane of this.paths) {
      if (lane.kind !== 'lane') continue;
      for (let dout = 0; dout < 4; dout++) {
        const t = this.turn[lane.inter][lane.din][dout];
        if (t) lane.next.push(t);
      }
    }
    this.lanes = this.paths.filter((p) => p.kind === 'lane');
  }

  _chooseNext(p) {
    if (p.kind === 'turn') return p.next[0];
    if (p.next.length === 1) return p.next[0];
    const r = this.rng.next();
    const straight = p.next.find((t) => t.dout === t.din);
    if (straight && r < 0.6) return straight;
    const others = p.next.filter((t) => t !== straight);
    return others.length ? others[Math.floor(this.rng.next() * others.length)] : straight;
  }

  spawn(type, count) {
    const T = VTYPES[type];
    let made = 0, guard = 0;
    while (made < count && guard++ < count * 60) {
      const lane = this.lanes[Math.floor(this.rng.next() * this.lanes.length)];
      const s = this.rng.range(T.len + 4, lane.len - 6);
      let ok = true;
      for (const o of lane.vehicles) if (Math.abs(o.s - s) < (o.len + T.len) / 2 + 9) { ok = false; break; }
      if (!ok) continue;
      const v0 = this.rng.range(T.v0[0], T.v0[1]);
      const v = {
        id: this.vehicles.length, type, def: T, len: T.len, wid: T.wid, v0,
        s, v: v0 * 0.5, acc: 0, path: lane, next: null,
        color: type === 'bike' ? this.rng.pick(BIKE_COLORS) : type === 'bus' ? this.rng.pick([0xc0463c, 0x3a6ea5, 0xd8b04a]) : type === 'auto' ? this.rng.pick([0xe8c84a, 0x4c7a56]) : this.rng.pick(CAR_COLORS),
        lat: type === 'bike' ? this.rng.range(-0.5, 0.9) : this.rng.range(-0.25, 0.25),
        x: 0, y: 0, hx: 1, hy: 0, still: 0,
      };
      v.next = this._chooseNext(lane);
      lane.vehicles.push(v);
      this.vehicles.push(v);
      this._pose(v);
      made++;
    }
    return made;
  }

  _pose(v) {
    const sc = Math.max(0, v.s - v.len / 2);
    const o = sample(v.path, sc, this._tmp);
    const lx = o.dy, ly = -o.dx; // baayen
    v.x = o.x + lx * v.lat; v.y = o.y + ly * v.lat;
    v.hx = o.dx; v.hy = o.dy;
  }

  update(dt, obstacles) {
    let rem = Math.min(dt, 0.25);
    while (rem > 1e-6) { const h = Math.min(rem, 0.05); this._step(h, obstacles); rem -= h; }
  }

  _step(h, obstacles) {
    for (const p of this.paths) if (p.vehicles.length > 1) p.vehicles.sort((a, b) => b.s - a.s);
    for (const v of this.vehicles) v.acc = this._acc(v, obstacles);
    for (const v of this.vehicles) {
      v.v = Math.max(0, v.v + v.acc * h);
      v.s += v.v * h;
      v.still = v.v < 0.1 ? v.still + h : 0;
      let p = v.path;
      while (v.s >= p.len) {
        v.s -= p.len;
        p.vehicles.splice(p.vehicles.indexOf(v), 1);
        if (p.kind === 'lane') {
          const st = this.signals[p.inter].state(p.din);
          this.stats.enters++;
          if (st === 'red') this.stats.redEnters++; else if (st === 'yellow') this.stats.yellowEnters++;
        }
        p = v.next;
        v.path = p; p.vehicles.push(v);
        v.next = this._chooseNext(p);
      }
      this._pose(v);
    }
  }

  _acc(v, obstacles) {
    const T = v.def, p = v.path;
    let vt = v.v0;
    if (p.vmax < vt) vt = p.vmax;
    // aage mod hai to dheere
    if (p.kind === 'lane' && v.next && v.next.vmax < vt) {
      const dist = Math.max(0, p.len - v.s);
      const allow = Math.sqrt(v.next.vmax * v.next.vmax + 2 * 2.5 * dist);
      if (allow < vt) vt = Math.max(allow, 2);
    }
    const free = 1 - Math.pow(v.v / vt, 4);
    let best = T.a * free;
    const sq = 2 * Math.sqrt(T.a * T.b);
    const consider = (gap, vl, s0) => {
      if (gap < 0.05) gap = 0.05;
      const sStar = s0 + Math.max(0, v.v * T.T + (v.v * (v.v - vl)) / sq);
      const a2 = T.a * (free - (sStar / gap) * (sStar / gap));
      if (a2 < best) best = a2;
    };

    // leader (same path ya aage ke path)
    const idx = p.vehicles.indexOf(v);
    if (idx > 0) {
      const l = p.vehicles[idx - 1];
      consider(l.s - l.len - v.s, l.v, T.s0);
    } else {
      let dist = p.len - v.s, q = v.next, hops = 0;
      if (p.kind === 'lane') {
        // dusre mod pe mudi gaadi ki dum abhi stop line ke paas ho sakti hai
        for (const t of p.next) {
          if (t === v.next || !t.vehicles.length) continue;
          const last = t.vehicles[t.vehicles.length - 1];
          if (last.s - last.len < 1) consider(dist + last.s - last.len, last.v, T.s0);
        }
      }
      while (q && hops < 2) {
        if (q.vehicles.length) {
          const last = q.vehicles[q.vehicles.length - 1];
          consider(dist + last.s - last.len, last.v, T.s0);
          break;
        }
        dist += q.len;
        q = q.kind === 'turn' ? q.next[0] : null;
        hops++;
      }
    }

    // signal + chauraahe me jagah (conflict-aware)
    if (p.kind === 'lane') {
      const dStop = p.len - v.s;
      const st = this.signals[p.inter].state(p.din);
      const canStop = dStop > (v.v * v.v) / (2 * 3.5);
      let hold = false;
      if (st === 'red') hold = true;
      else if (st === 'yellow') hold = canStop;
      else if (v.next && v.next.next[0]) {
        const out = v.next.next[0];
        if (out.vehicles.length) {
          const last = out.vehicles[out.vehicles.length - 1];
          if (last.s - last.len < v.len + 6) hold = true;   // aage jagah nahi, chauraahe me mat ghus
        }
        // sirf conflicting disha/mod ki gaadi chauraahe me ho to ruko
        if (!hold) {
          const tt = this.turn[p.inter];
          const myOut = v.next.dout;
          for (let d2 = 0; d2 < 4 && !hold; d2++) {
            if (d2 === p.din) continue;
            for (let o2 = 0; o2 < 4; o2++) {
              const t = tt[d2][o2];
              if (t && t.vehicles.length && turnsConflict(p.din, myOut, d2, o2)) { hold = true; break; }
            }
          }
        }
        // right turn (LHT) lene pe saamne se aati gaadi ko rasta do
        if (!hold && isRightTurn(p.din, v.next.dout) && dStop < 16) {
          const opp = (p.din + 2) % 4;
          const oppLane = this.laneIn[p.inter][opp];
          if (oppLane && oppLane.vehicles.length) {
            const lead = oppLane.vehicles[0];
            const od = oppLane.len - lead.s;
            const oppSt = this.signals[p.inter].state(opp);
            if (oppSt !== 'red' && od < 24) {
              const oppRight = lead.next && isRightTurn(opp, lead.next.dout);
              // dono right turn chahein to chhota din (0/1) pehle jaye, deadlock na ho
              if (!oppRight || p.din > opp) {
                if (lead.v > 0.8 || od < 6) hold = true;
              }
            }
          }
        }
      }
      if (hold) consider(dStop - 0.4, 0, 0.5);
    }

    // insaan / player saamne
    if (obstacles && obstacles.length) {
      const o = sample(p, v.s, this._tmp2);
      for (let k = 0; k < obstacles.length; k++) {
        const ox = obstacles[k][0] - o.x, oy = obstacles[k][1] - o.y;
        if (ox > 22 || ox < -22 || oy > 22 || oy < -22) continue;
        const fwd = ox * o.dx + oy * o.dy;
        if (fwd < 0.3 || fwd > 16) continue;
        const lat = Math.abs(-ox * o.dy + oy * o.dx - v.lat);
        if (lat < v.wid / 2 + 0.9) consider(fwd - 0.8, 0, 1.5);
      }
    }
    if (best < -9) best = -9;
    return best;
  }

  // test ke liye: kya koi do gaadi overlap hain?
  minGap() {
    let m = Infinity;
    for (const p of this.paths) {
      const vs = p.vehicles.slice().sort((a, b) => b.s - a.s);
      for (let i = 1; i < vs.length; i++) m = Math.min(m, vs[i - 1].s - vs[i - 1].len - vs[i].s);
    }
    return m;
  }
}
