// Shehar sim test: node tests/sim-city.mjs  (project root se)
import { buildCity } from '../src/city.mjs';
import { Signal } from '../src/signals.mjs';
import { Traffic } from '../src/traffic.mjs';
import { Peds } from '../src/peds.mjs';
import { RNG } from '../src/rng.mjs';
import { N } from '../src/config.mjs';

let pass = 0, fail = 0;
const check = (name, cond, extra) => { if (cond) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + (extra ? '  -> ' + extra : '')); } };

function makeWorld(seed, startHour = 15.5, counts = { car: 36, bike: 24, auto: 10, bus: 4 }, peds = 110) {
  const city = buildCity(11);
  // Alag RNG har subsystem ke liye: signal timing badalne se ped test flaky na ho
  const sigRng = new RNG(seed);
  const trRng = new RNG(seed + 1009);
  const pedRng = new RNG(seed + 2017);
  const signals = city.inters.map((I) => new Signal(I, city, sigRng));
  const traffic = new Traffic(city, signals, trRng);
  const made = {};
  for (const k of Object.keys(counts)) made[k] = traffic.spawn(k, counts[k]);
  const pd = new Peds(city, signals, pedRng, peds, startHour);
  return { city, signals, traffic, peds: pd, made };
}

console.log('== Shehar layout ==');
{
  const { city } = makeWorld(1);
  check('chauraahe (N+1)^2', city.inters.length === (N + 1) * (N + 1));
  check('block N*N', city.blocks.length === N * N);
  check('police/bank/home landmarks', ['police', 'bank', 'home'].every((t) => city.landmarks.some((l) => l.type === t)));
  check('imaaratein bahut hain', city.solids.length > 200, String(city.solids.length));
  // footpath graph connected
  const seen = new Set([0]); const q = [0];
  while (q.length) { const u = q.pop(); for (const e of city.adj[u]) if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); } }
  check('footpath graph poora connected', seen.size === city.nodes.length, seen.size + '/' + city.nodes.length);
  check('crossing edges hain', city.adj.some((a) => a.some((e) => e.cross >= 0)));
  const lotsOverlap = (() => { for (const b of city.blocks) for (let i = 0; i < b.lots.length; i++) for (let j = i + 1; j < b.lots.length; j++) { const a = b.lots[i], c = b.lots[j]; if (a.x0 < c.x1 && a.x1 > c.x0 && a.y0 < c.y1 && a.y1 > c.y0) return true; } return false; })();
  check('ek block me imaaratein overlap nahi', !lotsOverlap);
  check('spawn kisi imaarat ke andar nahi', !city.solids.some((s) => city.spawn.x > s.x0 && city.spawn.x < s.x1 && city.spawn.y > s.y0 && city.spawn.y < s.y1));
}

console.log('== Traffic: 10 minute sim ==');
{
  const w = makeWorld(5);
  const total = Object.values(w.made).reduce((a, b) => a + b, 0);
  check('sab gaadiyan spawn hui', total === 74, String(total));
  let minGap = Infinity, bad = 0, maxStill = 0, sumV = 0, nV = 0, turnOverlap = 0;
  const dt = 0.1;
  const t0 = performance.now();
  for (let step = 0; step < 6000; step++) {   // 600 sec
    w.signals.forEach((s) => s.update(dt));
    w.traffic.update(dt, []);
    const g = w.traffic.minGap(); if (g < minGap) minGap = g;
    const vs = w.traffic.vehicles;
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i];
      if (!isFinite(v.x) || !isFinite(v.y) || !isFinite(v.v)) bad++;
      if (v.still > maxStill) maxStill = v.still;
      if (step % 10 === 0) { sumV += v.v; nV++; }
      // alag turn paths pe 2D takkar check
      if (v.path.kind === 'turn') {
        for (let j = i + 1; j < vs.length; j++) {
          const u = vs[j];
          if (u.path.kind !== 'turn' || u.path.inter !== v.path.inter || u.path === v.path) continue;
          const dx = u.x - v.x, dy = u.y - v.y;
          const minR = (v.wid + u.wid) * 0.45;
          if (dx * dx + dy * dy < minR * minR) turnOverlap++;
        }
      }
    }
  }
  const ms = (performance.now() - t0) / 6000;
  const avgV = sumV / nV;
  check('koi NaN position nahi', bad === 0);
  check('gaadiyan kabhi overlap nahi (min gap > -0.3m)', minGap > -0.3, 'min gap ' + minGap.toFixed(2));
  check('chauraahe me alag paths pe takkar nahi', turnOverlap === 0, 'turnOverlap=' + turnOverlap);
  check('red light pe entry <= 3 (dilemma ke alawa nahi)', w.traffic.stats.redEnters <= 3, JSON.stringify(w.traffic.stats));
  check('kaafi chauraahe paar hue', w.traffic.stats.enters > 400, String(w.traffic.stats.enters));
  check('average speed > 3.5 m/s (opposing green + green wave)', avgV > 3.5, avgV.toFixed(2));
  check('koi gaadi 4 min se zyada atki nahi', maxStill < 240, maxStill.toFixed(0) + 's');
  check('step cost < 3ms (74 gaadi)', ms < 3, ms.toFixed(2) + ' ms');
  console.log('       stats', JSON.stringify(w.traffic.stats), 'avg v', avgV.toFixed(1), 'step ms', ms.toFixed(2));
}

console.log('== Insaan: 28 game ghante (0.5 game min = 1 sec) ==');
{
  const w = makeWorld(9);
  let hour = 15.5, onRoadViolations = 0, crossingSeen = 0, sampleHours = {};
  const dt = 0.5, SPEED = 0.5;   // game min / real sec (game ka default)
  for (let step = 0; step < (28 * 3600) / (dt * SPEED); step++) { // ~28 game hours
    hour += (dt * SPEED) / 60;
    if (hour >= 24) hour -= 24;
    w.signals.forEach((s) => s.update(dt));
    w.peds.update(dt, hour);
    let vis = 0;
    for (const p of w.peds.list) {
      if (p.st !== 'inside') vis++;
      if (p.st === 'walk') {
        const e = w.city.adj[p.a].find((x) => x.to === p.b);
        if (e && e.cross >= 0 && p.t > 0) { crossingSeen++; if (!w.signals[e.cross].pedWalk) onRoadViolations++; }
      }
      if (!isFinite(p.x) || !isFinite(p.y)) onRoadViolations += 1000;
    }
    const hk = Math.floor(hour);
    if (step % 10 === 0) { sampleHours[hk] = Math.max(sampleHours[hk] || 0, vis); }
  }
  check('crossing sirf ped phase me (violation 0)', onRoadViolations === 0, String(onRoadViolations));
  check('crossing hui bhi (insaan sadak paar karte hain)', crossingSeen > 50, String(crossingSeen));
  check('subah 8 baje kaafi log sadak pe', (sampleHours[8] || 0) >= 25, String(sampleHours[8]));
  check('dopahar 12 baje kam log (kaam pe)', (sampleHours[12] || 0) < (sampleHours[8] || 0) + 40, String(sampleHours[12]));
  check('raat 2 baje lagbhag sunsaan', (sampleHours[2] === undefined ? 99 : sampleHours[2]) <= 25, String(sampleHours[2]));
  check('shaam 18 baje bheed', (sampleHours[18] || 0) >= 30, String(sampleHours[18]));
  console.log('       peak visible by hour:', JSON.stringify(sampleHours));
}

console.log('== Determinism ==');
{
  const run = () => {
    const w = makeWorld(21);
    for (let i = 0; i < 1200; i++) { w.signals.forEach((s) => s.update(0.1)); w.traffic.update(0.1, []); w.peds.update(0.1, 15.5 + i * 0.0006, w.traffic.vehicles); }
    let h = 0;
    for (const v of w.traffic.vehicles) h = (h * 31 + Math.round(v.x * 100) + Math.round(v.y * 100)) | 0;
    for (const p of w.peds.list) h = (h * 31 + Math.round(p.x * 100) + Math.round(p.y * 100)) | 0;
    return h;
  };
  check('same seed => same result', run() === run());
}

console.log('== Player/insaan saamne aaye to gaadi rukti hai ==');
{
  const w = makeWorld(3, 15.5, { car: 0 }, 0);
  // ek lane pe ek car, uske saamne ek insaan khada
  const lane = w.traffic.lanes[10];
  w.traffic.spawn('car', 1);
  const v = w.traffic.vehicles[0];
  const lane2 = v.path; lane2.vehicles.splice(lane2.vehicles.indexOf(v), 1);
  v.path = lane; lane.vehicles.push(v); v.s = 6; v.v = 10; v.next = w.traffic._chooseNext(lane);
  // saamne 30m pe khade insaan
  const mid = { x: lane.pts[0][0] + (lane.pts[1][0] - lane.pts[0][0]) * (36 / lane.len), y: lane.pts[0][1] + (lane.pts[1][1] - lane.pts[0][1]) * (36 / lane.len) };
  w.signals.forEach((s) => { s.hack = null; });
  let hit = false;
  for (let i = 0; i < 400; i++) {
    // lane ke signal ko green rakho taaki sirf insaan rok sake
    const sig = w.signals[lane.inter];
    const gp = sig.phases.find((p) => p.k === 'green' && p.dirs.includes(lane.din));
    let acc = 0;
    for (const ph of sig.phases) { if (ph === gp) break; acc += ph.dur; }
    sig.t = acc + 0.5; sig._locate();
    w.traffic.update(0.05, [[mid.x, mid.y]]);
    const d = Math.hypot(v.x - mid.x, v.y - mid.y);
    if (d < 1.2 && v.path === lane) hit = true;
  }
  check('gaadi insaan ke saamne ruk gayi (takkar nahi)', !hit && v.v < 3, 'v=' + v.v.toFixed(1));
}

console.log('== NPC crossing me atki gaadi ke andar nahi ghusta ==');
{
  const w = makeWorld(7, 15.5, { car: 0 }, 1);
  // pehli crossing edge dhundho
  let a = -1, e = null;
  for (let i = 0; i < w.city.adj.length && !e; i++) {
    for (const ed of w.city.adj[i]) if (ed.cross >= 0) { a = i; e = ed; break; }
  }
  const p = w.peds.list[0];
  p.st = 'walk'; p.a = a; p.b = e.to; p.route = [a, e.to]; p.ri = 0; p.t = 0.05; p.lat = 0;
  w.peds._place(p);
  // crossing ke beech me ek ruki hui gaadi rakh do
  const A = w.city.nodes[a], B = w.city.nodes[e.to];
  const fakeCar = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, hx: 1, hy: 0, len: 4.2, wid: 1.8 };
  let overlapped = false;
  for (let i = 0; i < 120; i++) {
    w.peds.update(0.1, 15.5, [fakeCar]);
    const dx = p.x - fakeCar.x, dy = p.y - fakeCar.y;
    if (Math.abs(dx) < fakeCar.len / 2 + 0.3 && Math.abs(dy) < fakeCar.wid / 2 + 0.3) overlapped = true;
  }
  check('NPC crossing pe gaadi ke box se pehle ruk gaya', !overlapped && p.t < 0.6, 't=' + p.t.toFixed(2));
}

console.log('\n' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
