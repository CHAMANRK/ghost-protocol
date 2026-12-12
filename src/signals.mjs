// Traffic signal: opposite arms ka group ek saath green (0+2 aur 1+3), phir sabke liye red + insaan ke liye crossing phase.
// Ek group ke andar seedhi/bayein turn ka takraav traffic.mjs ka _conflict() dekhta hai.
import { DIRS } from './config.mjs';

export const GREEN = 9, YELLOW = 2, ALLRED = 1.5, PED = 16;
const GROUPS = [[0, 2], [1, 3]];

export class Signal {
  constructor(inter, city, rng) {
    this.inter = inter;
    this.phases = [];
    // gaadi disha d me chalti hui is chauraahe pe aati hai, peeche ka padosi hona chahiye
    const arrives = [0, 1, 2, 3].map((d) => city.has(inter.i - DIRS[d][0], inter.j - DIRS[d][1]));
    for (const g of GROUPS) {
      const ds = g.filter((d) => arrives[d]);
      if (!ds.length) continue;
      this.phases.push({ k: 'green', ds, dur: GREEN }, { k: 'yellow', ds, dur: YELLOW }, { k: 'allred', ds: [], dur: ALLRED });
    }
    this.phases.push({ k: 'ped', ds: [], dur: PED });
    this.cycle = this.phases.reduce((a, p) => a + p.dur, 0);
    this.t = rng.range(0, this.cycle);
    this.hack = null; // baad me: hacking se override ('red' / 'green' / 'allred' / 'nowalk')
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
  // test / hacking ke liye: disha d ka green phase abhi chalu karo
  forceGreen(d) {
    let acc = 0;
    for (const p of this.phases) {
      if (p.k === 'green' && p.ds.includes(d)) { this.t = acc + 0.5; this._locate(); return true; }
      acc += p.dur;
    }
    return false;
  }
  // 'green' | 'yellow' | 'red' disha d me aane wali gaadi ke liye
  state(d) {
    if (this.hack === 'allred') return 'red';
    const c = this.cur;
    if (!c.ds.includes(d)) return 'red';
    return c.k === 'green' ? 'green' : c.k === 'yellow' ? 'yellow' : 'red';
  }
  get pedWalk() { return this.cur.k === 'ped' && this.hack !== 'nowalk'; }
  get pedRemaining() { return this.cur.k === 'ped' ? this.cur.dur - this.elapsed : 0; }
  pedCanStart(need) { return this.pedWalk && this.elapsed >= 1.5 && this.pedRemaining >= need; }
}
