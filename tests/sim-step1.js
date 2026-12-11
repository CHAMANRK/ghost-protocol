/* Step 1 sim: node tests/sim-step1.js  (project root se) */
'use strict';
const GP = require('../js/engine.js');

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name); }
}
function txt(res) { return res.lines.map((l) => l.t).join('\n'); }
function go(s, cmd) { return txt(GP.run(s, cmd)); }

console.log('== Negative cases ==');
{
  const s = GP.newState();
  check('scan me hidden node nahi', !/10\.66\.6\.6/.test(go(s, 'scan')));
  check('hidden node connect nahi hota', /Host nahi mila/.test(go(s, 'connect 10.66.6.6')));
  go(s, 'connect bank-server');
  check('bina bruteforce cat denied', /Access denied/.test(go(s, 'cat transactions.log')));
  check('bina bruteforce ls denied', /Access denied/.test(go(s, 'ls')));
  check('galat command handle', /samajh nahi aaya/.test(go(s, 'hackkk')));
  check('arrest bina saboot fail', /Saboot kam/.test(go(s, 'arrest kaala')));
  check('mission abhi active', s.mission === 'active');
}

console.log('== Ghar + light ==');
{
  const s = GP.newState();
  go(s, 'connect smart-light');
  go(s, 'bruteforce');
  check('light ON', /ON ho gayi/.test(go(s, 'run toggle')));
  check('light OFF', /OFF ho gayi/.test(go(s, 'run toggle')));
  check('disconnect se laptop', /wapas/i.test(go(s, 'disconnect')) && s.loc === '192.168.1.2');
}

console.log('== Full mission flow ==');
{
  const s = GP.newState();
  go(s, 'scan');                                   // 1
  go(s, 'connect police-db');                      // 2
  go(s, 'bruteforce');                             // 3
  check('wanted_list padh sakta hai', /Kaala Bhai/.test(go(s, 'cat wanted_list.txt'))); // 4 -> rumor
  check('rumor aaya', s.flags.rumor === true);
  go(s, 'connect bank-server');                    // 5
  go(s, 'bruteforce');                             // 6
  check('hamle se pehle log me trail nahi', !/10\.66\.6\.6/.test(go(s, 'cat transactions.log'))); // 7 -> attack
  check('attack fire hua (tick 7)', s.flags.attack === true);
  go(s, 'download transactions.log');
  check('trail bina cat ke known nahi', s.known.indexOf('10.66.6.6') < 0);
  const log = go(s, 'cat transactions.log');
  check('hamle ke baad log me anomaly', /ANOMALY/.test(log));
  check('trail unlock hua', s.known.indexOf('10.66.6.6') >= 0);
  check('arrest abhi bhi fail (identity nahi)', /identity\.txt/.test(go(s, 'arrest kaala')));
  go(s, 'download transactions.log');
  check('hamle ke baad ka tx saboot', s.downloads['transactions.log'].afterEvent === true);
  go(s, 'connect 10.66.6.6');
  check('darknet node pe locked', /Login chahiye/.test(go(s, 'ls')) === false && /Access denied/.test(go(s, 'ls')));
  go(s, 'bruteforce');
  check('identity.txt dikhti hai', /identity\.txt/.test(go(s, 'ls')));
  go(s, 'download identity.txt');
  go(s, 'disconnect');
  check('laptop pe saboot files', /identity\.txt/.test(go(s, 'ls')) && /transactions\.log/.test(go(s, 'ls')));
  const win = go(s, 'arrest kaala');
  check('arrest success', /MISSION 1 COMPLETE/.test(win) && s.mission === 'done');
  check('xp mila', s.xp >= 100 * 3 + 150 + 500);
  check('status me complete', /COMPLETE/.test(go(s, 'status')));
}

console.log('== Edge: hamle se pehle ka tx saboot nahi ginta ==');
{
  const s = GP.newState();
  go(s, 'connect bank-server'); go(s, 'bruteforce');
  go(s, 'download transactions.log');              // tick 3, attack nahi hua
  check('pre-attack download afterEvent=false', s.downloads['transactions.log'].afterEvent === false);
  for (let i = 0; i < 5; i++) go(s, 'ls');         // attack fire
  go(s, 'connect 10.20.0.9'); // already there, fine
  go(s, 'cat transactions.log');
  go(s, 'connect 10.66.6.6'); go(s, 'bruteforce'); go(s, 'download identity.txt');
  check('purane tx se arrest nahi', /transactions\.log/.test(go(s, 'arrest kaala')) && s.mission !== 'done');
}

console.log('== Heat kabhi game over nahi ==');
{
  const s = GP.newState();
  go(s, 'connect police-db'); go(s, 'bruteforce');
  s.heat = 95;
  go(s, 'connect bank-server');
  const t = go(s, 'bruteforce');
  check('heat 100+ pe auto-VPN, game chalta rehta hai', /Auto-VPN/.test(t) && s.heat < 100);
}

console.log('== reset / clear ==');
{
  const s = GP.newState();
  go(s, 'scan'); go(s, 'scan');
  const r = GP.run(s, 'reset');
  check('reset flag + fresh state', r.reset === true && s.tick === 0 && s.xp === 0);
  check('clear flag', GP.run(s, 'clear').clear === true);
  check('prompt format', GP.prompt(s) === 'ghost@laptop:~$');
}

console.log('\n' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
