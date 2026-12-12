/* Step 2 sim (map logic): node tests/sim-step2.js  (project root se) */
'use strict';
const GP = require('../../js/engine.js');
const M = require('../js/maplogic.js');

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name); }
}
function go(s, cmd) { return GP.run(s, cmd).lines.map((l) => l.t).join('\n'); }

// seedha chalo (3 unit ke chhote kadam, taaki deewar se tunnel na ho)
function walkTo(pos, tx, ty) {
  for (let i = 0; i < 2000; i++) {
    const dx = tx - pos.x, dy = ty - pos.y, d = Math.hypot(dx, dy);
    if (d < 2) return true;
    const st = Math.min(3, d);
    M.move(pos, (dx / d) * st, (dy / d) * st);
  }
  return Math.hypot(tx - pos.x, ty - pos.y) < 2;
}
function walkVia(pos, pts) { return pts.every((p) => walkTo(pos, p[0], p[1])); }

console.log('== Collision ==');
{
  const p = { x: M.SPAWN.x, y: M.SPAWN.y };
  check('spawn deewar me nahi', !M.hit(p.x, p.y));
  walkTo(p, 150, 420);
  check('seedha neeche deewar rokti hai', p.y < 320);
  const q = { x: 5, y: 5 };
  M.move(q, -50, -50);
  check('world ke bahar nahi jaata', q.x >= M.HALF && q.y >= M.HALF);
  const r = { x: 600, y: 425 };
  M.move(r, 0, 4);
  check('khuli sadak pe chal sakta hai', r.y === 429);
  check('Mall solid hai', M.hit(200, 700));
}

console.log('== Zone + HACK paas ==');
{
  const s = GP.newState();
  check('spawn zone = Ghar', M.zoneAt(M.SPAWN.x, M.SPAWN.y) === 'Ghar');
  check('sadak pe zone null', M.zoneAt(600, 425) === null);
  check('placeName sadak', M.placeName(600, 425) === 'Sadak');
  const n = M.nearest(s, M.SPAWN.x, M.SPAWN.y);
  check('spawn pe laptop paas hai', n && n.id === 'laptop');
  check('door ke paas koi device nahi', M.nearest(s, 250, 300) === null);
  check('darknet node known nahi to hotspot nahi', M.nearest(s, 1140, 740) === null);
  s.known.push('10.66.6.6');
  const k = M.nearest(s, 1140, 740);
  check('known hone par hotspot mila', k && k.id === 'darknet-node');
}

console.log('== Poore shehar me raasta ==');
{
  const p = { x: M.SPAWN.x, y: M.SPAWN.y };
  const s = GP.newState(); s.known.push('10.66.6.6');
  check('Ghar se sadak tak (darwaze se)', walkVia(p, [[250, 165], [250, 350], [250, 425]]) && M.zoneAt(p.x, p.y) === null);
  check('Police station pahunch', walkVia(p, [[660, 425], [660, 320], [660, 160]]) && M.nearest(s, p.x, p.y).id === 'police-db');
  check('Bank pahunch', walkVia(p, [[660, 425], [1090, 425], [1090, 300], [1090, 170]]) && M.nearest(s, p.x, p.y).id === 'bank-server');
  check('Kaala ke ghar pahunch', walkVia(p, [[1090, 425], [1090, 600], [1090, 740], [1140, 740]]) && M.nearest(s, p.x, p.y).id === 'darknet-node');
  check('wapas Ghar pahunch', walkVia(p, [[1090, 700], [1090, 425], [250, 425], [250, 300], [150, 165]]) && M.nearest(s, p.x, p.y).id === 'laptop');
}

console.log('== Signal guard ==');
{
  const s = GP.newState();
  check('Ghar se bank connect block', /Bank jaake HACK/.test(M.guardConnect(s, 'Ghar', 'bank-server') || ''));
  check('Ghar se ip se bhi block', /Bank jaake/.test(M.guardConnect(s, 'Ghar', '10.20.0.9') || ''));
  check('Bank me bank connect ok', M.guardConnect(s, 'Bank', 'bank-server') === null);
  check('Ghar me router ok', M.guardConnect(s, 'Ghar', 'router') === null);
  check('laptop kahin se ok', M.guardConnect(s, 'Bank', 'laptop') === null);
  check('anjaan node pe guard chup (engine bolega)', M.guardConnect(s, 'Bank', '10.66.6.6') === null);
  check('khaali arg ok', M.guardConnect(s, 'Bank', '') === null);
  s.known.push('10.66.6.6');
  check('trail ke baad Bank se Kaala node block', /Kaala ka Ghar/.test(M.guardConnect(s, 'Bank', '10.66.6.6') || ''));
  check('Darknet zone me ok', M.guardConnect(s, 'Darknet', '10.66.6.6') === null);
}

console.log('== Objective (mission ke har mod pe) ==');
{
  const s = GP.newState();
  check('start: laptop hint', /Laptop ke paas HACK/.test(M.objective(s)));
  go(s, 'scan');
  check('tick>0: explore', /explore/.test(M.objective(s)));
  go(s, 'connect bank-server'); go(s, 'bruteforce'); go(s, 'ls'); go(s, 'ls'); go(s, 'ls'); go(s, 'ls');
  check('attack ke baad bank hint', s.flags.attack && /transactions\.log me trail/.test(M.objective(s)));
  go(s, 'cat transactions.log');
  check('trail ke baad dono saboot maange', /transactions\.log/.test(M.objective(s)) && /identity\.txt/.test(M.objective(s)));
  go(s, 'download transactions.log');
  check('tx ke baad sirf identity maange', !/transactions\.log \(/.test(M.objective(s)) && /identity\.txt/.test(M.objective(s)));
  go(s, 'connect 10.66.6.6'); go(s, 'bruteforce'); go(s, 'download identity.txt');
  check('saboot poore: arrest hint', /arrest kaala/.test(M.objective(s)));
  go(s, 'arrest kaala');
  check('mission done text', /complete/.test(M.objective(s)));
  check('rank', M.rankOf(0) === 'Rookie' && M.rankOf(300) === 'Pro' && M.rankOf(900) === 'Ghost');
}

console.log('\n' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
