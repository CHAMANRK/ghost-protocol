// Traffic signal: ek waqt me ek hi approach ko green (conflict nahi), phir sabke liye red + insaan ke liye crossing phase.
import { DIRS } from './config.mjs';

export const GREEN = 9, YELLOW = 2, ALLRED = 1.5, PED = 16;

export class Signal {
  constructor(inter, city, rng) {
    this.inter = inter;
    this.phases = [];
    for (let d = 0; d < 4; d++) {
      // gaadi disha d me chalti hui is chauraahe pe aati hai, peeche ka padosi hona chahiye
      const pi = inter.i - DIRS[d][0], pj = inter.j - DIRS[d][1];
      if (!city.has(pi, pj)) continue;
      this.phases.push({ k: 'green', d, dur: GREEN }, { k: 'yellow', d, dur: YELLOW }, { k: 'allred', d: -1, dur: ALLRED });
    }
    this.phases.push({ k: 'ped', d: -1, dur: PED });
    this.cycle = this.phases.reduce((a, p) => a + p.dur, 0);
    this.t = rng.range(0, this.cycle);
    this.hack = null; // baad me: hacking se override ('red' / 'green')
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
    if (c.d === d) return c.k === 'green' ? 'green' : c.k === 'yellow' ? 'yellow' : 'red';
    return 'red';
  }
  get pedWalk() { return this.cur.k === 'ped' && this.hack !== 'nowalk'; }
  get pedRemaining() { return this.cur.k === 'ped' ? this.cur.dur - this.elapsed : 0; }
  pedCanStart(need) { return this.pedWalk && this.elapsed >= 1.5 && this.pedRemaining >= need; }
}
