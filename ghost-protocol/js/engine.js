/* Ghost Protocol - game engine (pure logic, browser + node dono me chalta hai) */
(function (root) {
  'use strict';

  const W = root.GP_WORLD || require('./world.js');
  const OWN_IP = '192.168.1.2';
  const RUMOR_TICK = 4;
  const EVENT_TICK = 7;
  const SILENT = new Set(['help', 'status', 'clear', 'reset']);
  const TRIES = ['123456', 'password', 'qwerty', 'admin@123', 'letmein', 'welcome1', 'iloveyou', 'root1234'];

  function L(t, c, d) { return { t: String(t), c: c || 'out', d: d || 0 }; }
  function dev(ip) { return W.DEVICES[ip]; }

  function newState() {
    return {
      loc: OWN_IP,
      auth: { [OWN_IP]: true },
      hacked: [],
      known: Object.keys(W.DEVICES).filter((ip) => !W.DEVICES[ip].hidden),
      tick: 0,
      heat: 10,
      xp: 0,
      light: false,
      downloads: {},
      flags: { rumor: false, attack: false, trail: false },
      mission: 'active',
    };
  }

  function prompt(s) { return 'ghost@' + dev(s.loc).id + ':~$'; }

  function bootLines() {
    return [
      L('GHOST PROTOCOL  v0.2  (Step 2: map)', 'news'),
      L('--------------------------------', 'sys'),
      L('Tu shehar ka sabse tez hacker hai. Har device tera target.', 'out'),
      L('Koi NPC tujhe haraa nahi sakta. Tu hamesha sabse powerful hai.', 'out'),
      L('', 'out'),
      L("Map pe chal, device ke paas HACK daba. Pehle 'scan' chala. 'help' = commands.", 'info'),
      L('IP ya file naam pe tap karke seedha chala sakta hai.', 'sys'),
    ];
  }

  function resolve(s, arg) {
    if (!arg) return null;
    const a = arg.toLowerCase();
    for (const ip of s.known) {
      if (ip === a || dev(ip).id === a) return ip;
    }
    return null;
  }

  function fileNames(s, ip) {
    const d = dev(ip);
    const names = Object.keys(d.files);
    if (d.own) Object.keys(s.downloads).forEach((n) => { if (names.indexOf(n) < 0) names.push(n); });
    return names;
  }

  function readFile(s, ip, name) {
    const d = dev(ip);
    const n = String(name).toLowerCase();
    const found = fileNames(s, ip).find((f) => f.toLowerCase() === n);
    if (!found) return null;
    if (d.files[found] !== undefined) {
      const c = d.files[found];
      return { name: found, content: typeof c === 'function' ? c(s) : c };
    }
    return { name: found, content: s.downloads[found].content };
  }

  function needAuth(s, out) {
    if (s.auth[s.loc]) return true;
    out.push(L('[-] Access denied. Pehle bruteforce chala.', 'err'));
    return false;
  }

  function rank(xp) { return xp < 200 ? 'Rookie' : xp < 600 ? 'Pro' : 'Ghost'; }

  function addXp(s, out, n) { s.xp += n; out.push(L('[XP +' + n + ']', 'info', 100)); }

  function heatUp(s, out, n) {
    s.heat += n;
    if (s.heat >= 100) {
      out.push(L('[!!] Police ko tera trace mil raha hai...', 'warn', 300));
      out.push(L('[+] Auto-VPN chain re-route ho gayi. Tu safe hai. Heat reset.', 'ok', 500));
      s.heat = 25;
    }
  }

  /* ---------- commands ---------- */
  const H = {};

  H.help = function (s, a, out) {
    [
      'COMMANDS:',
      'scan              - network ke devices dikhao',
      'connect <ip/naam> - device se judo',
      'bruteforce        - password todo (connected device)',
      'ls                - files dekho',
      'cat <file>        - file padho',
      'download <file>   - file apne laptop me lo (saboot)',
      'run <action>      - device pe action (jaise light: run toggle)',
      'arrest <naam>     - saboot hone par criminal pakdo',
      'disconnect        - apne laptop pe wapas',
      'status            - tera haal + mission',
      'clear / reset     - screen saaf / game restart',
    ].forEach((t, i) => out.push(L(t, i === 0 ? 'info' : 'out')));
  };

  H.status = function (s, a, out) {
    const bar = '#'.repeat(Math.min(10, Math.round(s.heat / 10))).padEnd(10, '-');
    out.push(L('Rank    : ' + rank(s.xp) + '  (XP ' + s.xp + ')', 'info'));
    out.push(L('Heat    : [' + bar + '] ' + s.heat + '%', s.heat > 70 ? 'warn' : 'out'));
    out.push(L('Location: ' + dev(s.loc).naam + ' (' + s.loc + ')', 'out'));
    out.push(L('Hacked  : ' + s.hacked.length + ' device', 'out'));
    out.push(L('Mission : ' + (s.mission === 'done' ? 'Kaala Bhai pakda gaya. COMPLETE' : s.flags.attack ? 'Kaala Bhai active hai. Trail dhundh aur arrest kar.' : 'Shaant... shehar pe nazar rakh (scan, hack, explore).'), 'out'));
  };

  H.scan = function (s, a, out) {
    out.push(L('[*] Network scan chal raha hai...', 'sys', 400));
    s.known.forEach((ip) => {
      const d = dev(ip);
      const st = d.own ? 'TU' : s.auth[ip] ? 'HACKED' : 'LOCKED';
      out.push(L(ip.padEnd(13) + d.id.padEnd(14) + '[' + st + ']', s.auth[ip] && !d.own ? 'ok' : 'out', 120));
    });
    out.push(L('[+] ' + s.known.length + ' device mile.', 'ok', 200));
  };

  H.connect = function (s, a, out) {
    if (!a[0]) { out.push(L('Use: connect <ip ya naam>   (jaise: connect police-db)', 'err')); return; }
    const ip = resolve(s, a[0]);
    if (!ip) { out.push(L('[-] Host nahi mila. Pehle scan chala ya trail dhundh.', 'err')); return; }
    const d = dev(ip);
    s.loc = ip;
    if (d.own) { out.push(L('[+] Wapas apne laptop pe.', 'ok')); return; }
    out.push(L('[*] ' + ip + ' se connect ho raha hai...', 'sys', 400));
    out.push(L('[+] Connected: ' + d.naam + ' (' + d.id + ')', 'ok', 300));
    out.push(s.auth[ip]
      ? L('[+] Pehle se unlocked hai. ls / cat / download chala.', 'ok')
      : L('[!] Login chahiye. bruteforce chala.', 'warn'));
  };

  H.disconnect = function (s, a, out) {
    if (dev(s.loc).own) { out.push(L('Tu pehle se apne laptop pe hai.', 'sys')); return; }
    s.loc = OWN_IP;
    out.push(L('[+] Disconnect. Apne laptop pe wapas.', 'ok'));
  };

  H.bruteforce = function (s, a, out) {
    const ip = s.loc, d = dev(ip);
    if (d.own) { out.push(L('Apne hi laptop pe? Tu pehle se admin hai.', 'sys')); return; }
    if (s.auth[ip]) { out.push(L('[+] Access pehle se hai. Dobara zarurat nahi.', 'sys')); return; }
    out.push(L('[*] Target: ' + d.id + ' (' + ip + ')  Firewall level ' + d.fw, 'info', 300));
    out.push(L('[*] Wordlist load ho rahi hai...', 'sys', 500));
    for (let i = 0; i < 2 + d.fw; i++) {
      out.push(L('[~] try: ' + TRIES[(i + d.fw) % TRIES.length] + ' ... fail', 'sys', 220));
    }
    out.push(L('[*] Firewall rules bypass ho rahe hain...', 'warn', 600));
    out.push(L('[###-------] 30%', 'sys', 400));
    out.push(L('[######----] 60%', 'sys', 400));
    out.push(L('[##########] 100%', 'sys', 400));
    out.push(L('[+] Password mila: ' + d.pass, 'ok', 400));
    out.push(L('[+] Access granted. ls / cat / download chala.', 'ok', 200));
    s.auth[ip] = true;
    s.hacked.push(ip);
    addXp(s, out, 100);
    heatUp(s, out, d.zone === 'Police' ? 35 : d.zone === 'Bank' ? 25 : d.zone === 'Darknet' ? 10 : 5);
  };

  H.ls = function (s, a, out) {
    if (!needAuth(s, out)) return;
    const d = dev(s.loc);
    const names = fileNames(s, s.loc);
    if (!names.length && !d.actions) out.push(L('(khaali)', 'sys'));
    names.forEach((n) => out.push(L(n, 'out', 60)));
    if (d.actions) out.push(L('[actions] ' + Object.keys(d.actions).join(', ') + '   (run <action>)', 'info', 60));
  };

  H.cat = function (s, a, out) {
    if (!a[0]) { out.push(L('Use: cat <file>', 'err')); return; }
    if (!needAuth(s, out)) return;
    const f = readFile(s, s.loc, a[0]);
    if (!f) { out.push(L('[-] File nahi mili. ls se dekh.', 'err')); return; }
    f.content.split('\n').forEach((line) => out.push(L(line, 'out', 40)));
    if (f.name === 'transactions.log' && s.flags.attack && !s.flags.trail) {
      s.flags.trail = true;
      if (s.known.indexOf('10.66.6.6') < 0) s.known.push('10.66.6.6');
      out.push(L('', 'out', 200));
      out.push(L('[!] Naya trail mila: 10.66.6.6  (relay node). Ab connect kar sakta hai.', 'warn', 300));
      addXp(s, out, 150);
    }
  };

  H.download = function (s, a, out) {
    if (!a[0]) { out.push(L('Use: download <file>', 'err')); return; }
    if (!needAuth(s, out)) return;
    if (dev(s.loc).own) { out.push(L('Ye teri apni hi file hai.', 'sys')); return; }
    const f = readFile(s, s.loc, a[0]);
    if (!f) { out.push(L('[-] File nahi mili. ls se dekh.', 'err')); return; }
    out.push(L('[*] ' + f.name + ' download ho rahi hai...', 'sys', 300));
    out.push(L('[##########] 100%', 'sys', 500));
    s.downloads[f.name] = { from: s.loc, afterEvent: s.flags.attack, content: f.content };
    out.push(L('[+] Saved: laptop me ' + f.name, 'ok', 200));
  };

  H.run = function (s, a, out) {
    if (!a[0]) { out.push(L('Use: run <action>   (ls me [actions] dekh)', 'err')); return; }
    if (!needAuth(s, out)) return;
    const d = dev(s.loc);
    const fn = d.actions && d.actions[a[0].toLowerCase()];
    if (!fn) { out.push(L('[-] Is device pe aisa action nahi hai.', 'err')); return; }
    out.push(L('[+] ' + fn(s), 'ok', 200));
  };

  H.arrest = function (s, a, out) {
    if (s.mission === 'done') { out.push(L('Kaala Bhai pehle hi pakda ja chuka hai.', 'sys')); return; }
    if (!a[0]) { out.push(L('Kisko? Use: arrest kaala', 'err')); return; }
    const t = a[0].toLowerCase();
    if (['kaala', 'kamal', 'k4l4'].indexOf(t) < 0) {
      out.push(L('[-] Is naam ka koi wanted nahi mila.', 'err')); return;
    }
    const tx = s.downloads['transactions.log'];
    const idn = s.downloads['identity.txt'];
    const missing = [];
    if (!tx || !tx.afterEvent) missing.push('bank ka transactions.log (hamle ke BAAD ka) download kar');
    if (!idn) missing.push('Kaala ke node se identity.txt download kar');
    if (missing.length) {
      out.push(L('[-] Saboot kam hain. Court me nahi tikega.', 'err', 300));
      missing.forEach((m) => out.push(L('    - ' + m, 'warn')));
      return;
    }
    out.push(L('[*] Saboot court ko bheje ja rahe hain...', 'sys', 500));
    out.push(L('[*] Police team Gali no. 9, Purani Basti pahunch rahi hai...', 'sys', 700));
    out.push(L('[+] Kamal "Kaala" Rathore giraftaar!', 'ok', 700));
    out.push(L('', 'out', 200));
    out.push(L('=== MISSION 1 COMPLETE ===', 'news', 300));
    out.push(L('Shehar safe. Tu ab bhi sabse powerful hai.', 'news', 200));
    s.mission = 'done';
    addXp(s, out, 500);
  };

  /* ---------- main entry ---------- */
  function run(s, raw) {
    const out = [];
    const parts = String(raw || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return { lines: out };
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    if (cmd === 'clear') return { lines: out, clear: true };
    if (cmd === 'reset') {
      const fresh = newState();
      Object.keys(s).forEach((k) => delete s[k]);
      Object.assign(s, fresh);
      return { lines: out, reset: true };
    }
    if (!H[cmd]) {
      out.push(L("'" + cmd + "' samajh nahi aaya. 'help' likh.", 'err'));
      return { lines: out };
    }
    H[cmd](s, args, out);

    if (!SILENT.has(cmd)) {
      s.tick++;
      s.heat = Math.max(0, s.heat - 3);
      if (!s.flags.rumor && s.tick >= RUMOR_TICK) {
        s.flags.rumor = true;
        out.push(L('', 'out', 300));
        out.push(L('[DARKNET RUMOR] Koi bada hacker bank pe hamle ki taiyari kar raha hai...', 'warn', 400));
      }
      if (!s.flags.attack && s.tick >= EVENT_TICK) {
        s.flags.attack = true;
        out.push(L('', 'out', 400));
        out.push(L('=== BREAKING NEWS ===', 'news', 400));
        out.push(L('Shehar ke bank pe cyber hamla! Vault se Rs 48 lakh gayab.', 'news', 500));
        out.push(L('Shak: hacker "Kaala Bhai". Tera kaam: usse pakad.', 'news', 500));
        out.push(L('Hint: bank-server ke transactions.log me trail dhundh.', 'warn', 400));
      }
    }
    return { lines: out };
  }

  root.GP = { newState: newState, run: run, prompt: prompt, bootLines: bootLines };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GP;
})(typeof window !== 'undefined' ? window : globalThis);
