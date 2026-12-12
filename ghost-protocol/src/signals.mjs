// Traffic signal: opposite approaches (E+W, N+S) ko ek saath green (conflict-aware turns traffic.mjs me), phir sabke liye red + ped crossing phase.
import { DIRS } from './config.mjs';

export const GREEN = 12, YELLOW = 2, ALLRED = 1.5, PED = 15;

export class Signal {
  constructor(inter, city, rng) {
    this.inter = inter;
    this.phases = [];
    // axis 0: East(0) + West(2), axis 1: South(1) + North(3)
    const axes = [[0, 2], [1, 3]];
    for (const pair of axes) {
      const dirs = [];
      for (const d of pair) {
        const pi = inter.i - DIRS[d][0], pj = inter.j - DIRS[d][1];
        if (city.has(pi, pj)) dirs.push(d);
      }
      if (!dirs.length) continue;
      this.phases.push(
        { k: 'green', dirs, dur: GREEN },
        { k: 'yellow', dirs, dur: YELLOW },
        { k: 'allred', dirs: [], dur: ALLRED },
      );
    }
    this.phases.push({ k: 'ped', dirs: [], dur: PED });
    this.cycle = this.phases.reduce((a, p) => a + p.dur, 0);
    // Green-wave offset: padosi chauraahon pe lagatar green milne ka chance badhe + halka jitter
    const wave = ((inter.i + inter.j) * 6.5) % this.cycle;
    this.t = (wave + rng.range(0, 2.5)) % this.cycle;
    this.hack = null; // baad me: hacking se override ('allred' / 'nowalk')
    this._locate();
  }
  _locate() {
    let acc = 0;
    for (let i = 0; i < this.phases.length; i++) {
      const p = this.phases[i];
      if (this.t < acc + p.dur) { this.cur = p; this.elapsed = this.t - acc; this.idx = i; return; }
      acc += p.dur;
    }
    this.cur = this.phases[0]; this.elapsed = 0; this.idx = 0;
  }
  update(dt) {
    this.t = (this.t + dt) % this.cycle;
    this._locate();
  }
  // 'green' | 'yellow' | 'red' disha d me aane wali gaadi ke liye
  state(d) {
    if (this.hack === 'allred') return 'red';
    const c = this.cur;
    if (c.dirs.includes(d)) return c.k === 'green' ? 'green' : c.k === 'yellow' ? 'yellow' : 'red';
    return 'red';
  }
  get pedWalk() { return this.cur.k === 'ped' && this.hack !== 'nowalk'; }
  get pedRemaining() { return this.cur.k === 'ped' ? this.cur.dur - this.elapsed : 0; }
  pedCanStart(need) { return this.pedWalk && this.elapsed >= 1.5 && this.pedRemaining >= need; }
}
