// Shehar sim test: node tests/sim-city.mjs  (project root se)
import { buildCity } from '../src/city.mjs';
import { Signal } from '../src/signals.mjs';
import { Traffic, VTYPES } from '../src/traffic.mjs';
import { Peds, pedHitsVehicle } from '../src/peds.mjs';
import { RNG } from '../src/rng.mjs';
import { N } from '../src/config.mjs';

let pass = 0, fail = 0;
const check = (name, cond, extra) => { if (cond) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + (extra ? '  -> ' + extra : '')); } };

function makeWorld(seed, startHour = 15.5, counts = { car: 36, bike: 24, auto: 10, bus: 4 }, peds = 110) {
  const city = buildCity(11);
  const rng = new RNG(seed);
  const signals = city.inters.map((I) => new Signal(I, city, rng));
  const traffic = new Traffic(city, signals, rng);
  const made = {};
  for (const k of Object.keys(counts)) made[k] = traffic.spawn(k, counts[k]);
  const pd = new Peds(city, signals, rng, peds, startHour);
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
  let minGap = Infinity, bad = 0, maxStill = 0, sumV = 0, nV = 0, t = 0;
  const dt = 0.1;
  const t0 = performance.now();
  for (let step = 0; step < 6000; step++) {   // 600 sec
    w.signals.forEach((s) => s.update(dt));
    w.traffic.update(dt, []);
    t += dt;
    const g = w.traffic.minGap(); if (g < minGap) minGap = g;
    for (const v of w.traffic.vehicles) {
      if (!isFinite(v.x) || !isFinite(v.y) || !isFinite(v.v)) bad++;
      if (v.still > maxStill) maxStill = v.still;
      if (step % 10 === 0) { sumV += v.v; nV++; }
    }
  }
  const ms = (performance.now() - t0) / 6000;
  check('koi NaN position nahi', bad === 0);
  check('gaadiyan kabhi overlap nahi (min gap > -0.3m)', minGap > -0.3, 'min gap ' + minGap.toFixed(2));
  check('red light pe entry <= 3 (dilemma ke alawa nahi)', w.traffic.stats.redEnters <= 3, JSON.stringify(w.traffic.stats));
  check('kaafi chauraahe paar hue', w.traffic.stats.enters > 400, String(w.traffic.stats.enters));
  check('average speed > 2 m/s (queue/signal ke saath)', sumV / nV > 2, (sumV / nV).toFixed(2));
  check('koi gaadi 4 min se zyada atki nahi', maxStill < 240, maxStill.toFixed(0) + 's');
  check('step cost < 3ms (74 gaadi)', ms < 3, ms.toFixed(2) + ' ms');
  console.log('       stats', JSON.stringify(w.traffic.stats), 'avg v', (sumV / nV).toFixed(1), 'step ms', ms.toFixed(2));
}

console.log('== Insaan: 28 game ghante (0.5 game min = 1 sec) ==');
{
  const w = makeWorld(9);
  let hour = 15.5, onRoadViolations = 0, crossingSeen = 0, minVisible = 1e9, maxVisible = 0, sampleHours = {};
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
    minVisible = Math.min(minVisible, vis); maxVisible = Math.max(maxVisible, vis);
  }
  check('crossing sirf ped phase me (violation 0)', onRoadViolations === 0, String(onRoadViolations));
  check('crossing hui bhi (insaan sadak paar karte hain)', crossingSeen > 50, String(crossingSeen));
  check('subah 8 baje kaafi log sadak pe', (sampleHours[8] || 0) >= 25, String(sampleHours[8]));
  check('dopahar 12 baje kam log (kaam pe)', (sampleHours[12] || 0) < (sampleHours[8] || 0) + 40, String(sampleHours[12]));
  check('raat 2 baje lagbhag sunsaan', (sampleHours[2] === undefined ? 99 : sampleHours[2]) <= 25, String(sampleHours[2]));
  check('shaam 18 baje bheed', (sampleHours[18] || 0) >= 30, String(sampleHours[18]));
  console.log('       peak visible by hour:', JSON.stringify(sampleHours));
}

console.log('== Gaadi + insaan saath (v0.004): overlap nahi ==');
{
  const w = makeWorld(9, 8.0);
  let overlaps = 0, pedSteps = 0;
  for (let step = 0; step < 3000; step++) {   // 300 sec, subah 8 baje
    w.signals.forEach((s) => s.update(0.1));
    w.traffic.update(0.1, w.peds.visible.map((p) => [p.x, p.y]));
    w.peds.update(0.1, 8.0, w.traffic.vehicles);
    for (const p of w.peds.list) if (p.st === 'walk') { pedSteps++; if (pedHitsVehicle(p.x, p.y, w.traffic.vehicles)) overlaps++; }
  }
  check('insaan gaadi ke box me nahi (overlap 0)', overlaps === 0, overlaps + '/' + pedSteps);
  check('insaan ko chalne ka mauka mila', pedSteps > 1000, String(pedSteps));
}

console.log('== Determinism ==');
{
  const run = () => {
    const w = makeWorld(21);
    for (let i = 0; i < 1200; i++) { w.signals.forEach((s) => s.update(0.1)); w.traffic.update(0.1, []); w.peds.update(0.1, 15.5 + i * 0.0006); }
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
    w.signals[lane.inter].forceGreen(lane.din);
    w.traffic.update(0.05, [[mid.x, mid.y]]);
    const d = Math.hypot(v.x - mid.x, v.y - mid.y);
    if (d < 1.2 && v.path === lane) hit = true;
  }
  check('gaadi insaan ke saamne ruk gayi (takkar nahi)', !hit && v.v < 3, 'v=' + v.v.toFixed(1));
}

console.log('\n' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
