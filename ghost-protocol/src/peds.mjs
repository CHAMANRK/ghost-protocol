// Insaan sim: roz ki routine (ghar -> kaam -> ghoomna -> ghar), footpath graph pe chalna, sadak sirf crossing phase me paar + gaadi se overlap rokna.
const R_PED = 0.45;

function pedHitsVehicle(x, y, vehicles) {
  if (!vehicles || !vehicles.length) return false;
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const dx = x - v.x, dy = y - v.y;
    if (dx > 7 || dx < -7 || dy > 7 || dy < -7) continue;
    const along = dx * v.hx + dy * v.hy;
    const across = -dx * v.hy + dy * v.hx;
    if (Math.abs(along) < v.len / 2 + R_PED && Math.abs(across) < v.wid / 2 + R_PED) return true;
  }
  return false;
}

export class Peds {
  constructor(city, signals, rng, count, startHour) {
    this.city = city; this.signals = signals; this.rng = rng;
    this.list = [];
    const nodes = city.nodes;
    // har 2nd node ko "darwaza" maan lo (imaarat ke saamne ka footpath)
    const doors = nodes.filter((n, i) => i % 2 === 0);
    for (let i = 0; i < count; i++) {
      const home = rng.pick(doors);
      let work = rng.pick(doors);
      for (let k = 0; k < 40; k++) { const w2 = rng.pick(doors); const dd = Math.hypot(w2.x - home.x, w2.y - home.y); if (dd > 60 && dd < 300) { work = w2; break; } }
      const p = {
        id: i, hasJob: rng.chance(0.65),
        home: home.id, work: work.id,
        leaveHome: rng.range(6.3, 9.2), leaveWork: rng.range(16.8, 18.8), bed: rng.range(19.8, 22.3),
        leisureLeft: 0, wentToday: false,
        mode: 'home', st: 'inside', at: home.id,
        a: home.id, b: home.id, t: 0, route: [], ri: 0,
        speed: rng.range(1.15, 1.55), lat: rng.range(-0.8, 0.8), idleUntil: 0, phase: rng.range(0, 6.28),
        x: home.x, y: home.y, hx: 1, hy: 0, moving: false,
        look: { skin: rng.int(0, 4), shirt: rng.int(0, 11), pants: rng.int(0, 5), hair: rng.int(0, 3), h: rng.range(0.93, 1.07) },
      };
      this.list.push(p);
      this._initial(p, startHour);
    }
  }

  _bfs(from, to) {
    const adj = this.city.adj, prev = new Int32Array(adj.length).fill(-2);
    const q = [from]; prev[from] = -1;
    for (let h = 0; h < q.length; h++) {
      const u = q[h];
      if (u === to) break;
      for (const e of adj[u]) if (prev[e.to] === -2) { prev[e.to] = u; q.push(e.to); }
    }
    if (prev[to] === -2) return [from];
    const r = [];
    for (let u = to; u !== -1; u = prev[u]) r.push(u);
    return r.reverse();
  }

  _goTo(p, target) {
    p.route = this._bfs(p.at, target); p.ri = 0;
    p.st = p.route.length > 1 ? 'walk' : 'arrived';
    p.a = p.at; p.b = p.route[1] !== undefined ? p.route[1] : p.at; p.t = 0;
    if (p.st === 'walk') { const e = this._edge(p.a, p.b); if (e && e.cross >= 0) p.st = 'wait'; }
    this._place(p);
  }

  _edge(a, b) { return this.city.adj[a].find((e) => e.to === b); }

  _posAt(p, t) {
    const A = this.city.nodes[p.a], B = this.city.nodes[p.b];
    const x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t;
    const dl = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    const dx = (B.x - A.x) / dl, dy = (B.y - A.y) / dl;
    return [x - dy * p.lat, y + dx * p.lat, dx, dy];
  }

  _place(p) {
    const [nx, ny, dx, dy] = this._posAt(p, p.t);
    p.x = nx; p.y = ny;
    if (p.a !== p.b) { p.hx = dx; p.hy = dy; }
  }

  _randomNode() { return this.rng.int(0, this.city.nodes.length - 1); }

  // paas ki koi jagah (lambi walk se bachne ke liye)
  _nearNode(fromId, maxD) {
    const A = this.city.nodes[fromId];
    for (let k = 0; k < 30; k++) {
      const n = this.city.nodes[this._randomNode()];
      const d = Math.hypot(n.x - A.x, n.y - A.y);
      if (d > 30 && d < maxD) return n.id;
    }
    return this._randomNode();
  }

  _initial(p, hour) {
    // shuru ke waqt kaun kahan hai
    if (hour >= p.bed || hour < 5.5) { p.mode = 'home'; p.st = 'inside'; p.at = p.home; return; }
    if (p.hasJob) {
      if (hour < p.leaveHome) { p.mode = 'home'; p.st = 'inside'; p.at = p.home; return; }
      if (hour < p.leaveWork) {
        p.wentToday = true;
        if (hour > p.leaveHome + 1.2) { p.mode = 'work'; p.st = 'inside'; p.at = p.work; return; }
        p.mode = 'toWork'; p.at = this._randomNode(); this._goTo(p, p.work); this._scatter(p); return;
      }
      p.wentToday = true; p.mode = 'leisure'; p.leisureLeft = this.rng.int(0, 2);
      p.at = this._randomNode(); this._goTo(p, this._randomNode()); this._scatter(p); return;
    }
    if (hour < p.leaveHome) { p.mode = 'home'; p.st = 'inside'; p.at = p.home; return; }
    if (this.rng.chance(0.3)) { p.mode = 'home'; p.st = 'inside'; p.at = p.home; p.leaveHome = hour + this.rng.range(0.1, 1.5); return; }
    p.mode = 'leisure'; p.leisureLeft = 99; p.wentToday = true;
    p.at = this._randomNode(); this._goTo(p, this._randomNode()); this._scatter(p);
  }

  _scatter(p) {
    // route ke beech kisi bhi jagah se shuru
    if (p.route.length < 2) return;
    const k = this.rng.int(0, p.route.length - 2);
    p.ri = k; p.a = p.route[k]; p.b = p.route[k + 1]; p.at = p.a;
    const e = this._edge(p.a, p.b);
    if (e && e.cross >= 0) { p.t = 0; p.st = 'wait'; } else { p.t = this.rng.next(); p.st = 'walk'; }
    this._place(p);
  }

  get visible() { return this.list.filter((p) => p.st !== 'inside'); }

  update(dt, hour, vehicles) {
    if (hour < 4) for (const p of this.list) p.wentToday = false;
    for (const p of this.list) this._tick(p, dt, hour, vehicles);
  }

  _leave(p, target, mode) { p.mode = mode; this._goTo(p, target); }

  _tick(p, dt, hour, vehicles) {
    switch (p.st) {
      case 'inside': this._decideInside(p, hour); break;
      case 'idle': p.moving = false; if (hour >= p.idleUntil || hour < p.idleUntil - 12) this._afterIdle(p, hour); break;
      case 'arrived': this._arrive(p, hour); break;
      case 'wait': {
        p.moving = false;
        const e = this._edge(p.a, p.b);
        const need = e.len / (p.speed * 1.25) + 1;
        if (this.signals[e.cross].pedCanStart(need)) {
          // crossing shuru karne se pehle check: sadak ke shuruat me gaadi to nahi atki
          if (vehicles && vehicles.length) {
            const [nx, ny] = this._posAt(p, Math.min(1, 1.2 / (e.len || 1)));
            if (pedHitsVehicle(nx, ny, vehicles)) break;
          }
          p.st = 'walk'; p.crossing = true;
        }
        break;
      }
      case 'walk': {
        const e = this._edge(p.a, p.b);
        const sp = p.speed * (e.cross >= 0 ? 1.25 : 1);
        const nextT = p.t + (sp * dt) / (e.len || 1);
        // gaadi ke oriented box me ghusne se pehle ruk jao (agar pehle se bahar ho)
        if (e.cross >= 0 && vehicles && vehicles.length) {
          const [nx, ny] = this._posAt(p, Math.min(1, nextT));
          if (!pedHitsVehicle(p.x, p.y, vehicles) && pedHitsVehicle(nx, ny, vehicles)) {
            p.moving = false;
            break;
          }
        }
        p.moving = true;
        p.t = nextT;
        p.phase += dt * sp * 4.2;
        if (p.t >= 1) {
          p.crossing = false;
          p.t = 0; p.ri++; p.a = p.b; p.at = p.a;
          if (p.ri >= p.route.length - 1) { p.st = 'arrived'; p.moving = false; this._place(p); break; }
          p.b = p.route[p.ri + 1];
          const e2 = this._edge(p.a, p.b);
          if (e2.cross >= 0) { p.st = 'wait'; p.moving = false; }
        }
        this._place(p);
        break;
      }
      default: break;
    }
  }

  _decideInside(p, hour) {
    if (p.mode === 'home') {
      if (hour >= p.bed || hour < 5.5) return;
      if (p.hasJob) {
        if (!p.wentToday && hour >= p.leaveHome && hour < p.leaveHome + 2.5) { p.wentToday = true; p.at = p.home; this._leave(p, p.work, 'toWork'); }
      } else if (hour >= p.leaveHome && hour < p.bed - 1) {
        p.wentToday = true; p.leisureLeft = 99; p.at = p.home; this._leave(p, this._nearNode(p.home, 200), 'leisure');
      }
    } else if (p.mode === 'work') {
      if (hour >= p.leaveWork && hour < 23) {
        p.at = p.work;
        if (this.rng.chance(0.6)) { p.leisureLeft = this.rng.int(1, 2); this._leave(p, this._nearNode(p.home, 200), 'leisure'); }
        else this._leave(p, p.home, 'toHome');
      }
    }
  }

  _arrive(p, hour) {
    p.st = 'idle';
    if (p.mode === 'toWork') { p.st = 'inside'; p.mode = 'work'; return; }
    if (p.mode === 'toHome') { p.st = 'inside'; p.mode = 'home'; return; }
    // leisure: thodi der khade rahe
    p.idleUntil = hour + this.rng.range(0.08, 0.5);
    if (p.idleUntil >= 24) p.idleUntil -= 24;
  }

  _afterIdle(p, hour) {
    if (p.mode === 'leisure') {
      const late = hour >= p.bed || hour < 5.5;
      p.leisureLeft--;
      if (late || (p.leisureLeft <= 0 && p.hasJob) || (!p.hasJob && hour >= p.bed - 0.3)) { this._leave(p, p.home, 'toHome'); }
      else this._leave(p, this._nearNode(p.home, 200), 'leisure');
    }
  }
}
