/* Ghost Protocol - map logic (pure, DOM nahi). Browser + node dono me chalta hai. */
(function (root) {
  'use strict';

  const WORLD = { w: 1400, h: 900 };
  const T = 8;          // deewar ki motai
  const HALF = 7;       // player ka aadha size
  const NEAR = 44;      // HACK ke liye kitna paas
  const SPAWN = { x: 150, y: 165 };

  const BUILDINGS = [
    { id: 'ghar', zone: 'Ghar', label: 'GHAR', naam: 'Ghar', x: 80, y: 60, w: 340, h: 260, door: { side: 'bottom', from: 220, to: 280 } },
    { id: 'police', zone: 'Police', label: 'POLICE STATION', naam: 'Police Station', x: 500, y: 60, w: 300, h: 240, door: { side: 'bottom', from: 630, to: 690 } },
    { id: 'bank', zone: 'Bank', label: 'BANK', naam: 'Bank', x: 900, y: 60, w: 380, h: 260, door: { side: 'bottom', from: 1060, to: 1120 } },
    { id: 'basti', zone: 'Darknet', label: 'PURANI BASTI', naam: 'Kaala ka Ghar (Purani Basti)', x: 980, y: 600, w: 320, h: 240, door: { side: 'top', from: 1050, to: 1130 } },
  ];

  const BLOCKS = [
    { x: 80, y: 560, w: 300, h: 260, label: 'Mall (jaldi aayega)' },
    { x: 440, y: 560, w: 300, h: 260, label: 'Office (jaldi aayega)' },
    { x: 800, y: 580, w: 110, h: 90, label: '' },
    { x: 820, y: 720, w: 110, h: 100, label: '' },
  ];

  const ROADS = [
    { x: 0, y: 380, w: 1400, h: 90 },
    { x: 1040, y: 470, w: 100, h: 130 },
  ];

  const HOTSPOTS = [
    { ip: '192.168.1.2', id: 'laptop', x: 140, y: 130 },
    { ip: '192.168.1.1', id: 'router', x: 260, y: 110 },
    { ip: '192.168.1.10', id: 'smart-light', x: 350, y: 130 },
    { ip: '10.10.0.5', id: 'police-db', x: 650, y: 130 },
    { ip: '10.20.0.9', id: 'bank-server', x: 1090, y: 150 },
    { ip: '10.66.6.6', id: 'darknet-node', x: 1140, y: 740 },
  ];

  // police gadi ka raasta (arrest ke baad)
  const CAR_PATH = [[660, 296], [660, 425], [1090, 425], [1090, 700]];

  function makeWalls(b) {
    const o = [];
    function horiz(y, side) {
      if (b.door && b.door.side === side) {
        o.push({ x: b.x, y: y, w: b.door.from - b.x, h: T });
        o.push({ x: b.door.to, y: y, w: b.x + b.w - b.door.to, h: T });
      } else {
        o.push({ x: b.x, y: y, w: b.w, h: T });
      }
    }
    horiz(b.y, 'top');
    horiz(b.y + b.h - T, 'bottom');
    o.push({ x: b.x, y: b.y + T, w: T, h: b.h - 2 * T });
    o.push({ x: b.x + b.w - T, y: b.y + T, w: T, h: b.h - 2 * T });
    return o;
  }

  const WALLS = [];
  BUILDINGS.forEach(function (b) { makeWalls(b).forEach(function (w) { WALLS.push(w); }); });
  BLOCKS.forEach(function (b) { WALLS.push({ x: b.x, y: b.y, w: b.w, h: b.h }); });

  function hit(x, y) {
    for (let i = 0; i < WALLS.length; i++) {
      const w = WALLS[i];
      if (x + HALF > w.x && x - HALF < w.x + w.w && y + HALF > w.y && y - HALF < w.y + w.h) return true;
    }
    return false;
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function move(pos, dx, dy) {
    const nx = clamp(pos.x + dx, HALF, WORLD.w - HALF);
    if (!hit(nx, pos.y)) pos.x = nx;
    const ny = clamp(pos.y + dy, HALF, WORLD.h - HALF);
    if (!hit(pos.x, ny)) pos.y = ny;
    return pos;
  }

  function buildingAt(x, y) {
    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return b;
    }
    return null;
  }

  function zoneAt(x, y) { const b = buildingAt(x, y); return b ? b.zone : null; }
  function placeName(x, y) { const b = buildingAt(x, y); return b ? b.naam : 'Sadak'; }

  function nearest(s, x, y) {
    let best = null, bd = NEAR + 1;
    HOTSPOTS.forEach(function (h) {
      if (s.known.indexOf(h.ip) < 0) return;
      const d = Math.hypot(h.x - x, h.y - y);
      if (d <= NEAR && d < bd) { best = h; bd = d; }
    });
    return best;
  }

  function devices() { return (root.GP_WORLD || require('../../js/world.js')).DEVICES; }

  // connect sirf usi jagah se jahan device hai (apna laptop kahin se bhi)
  function guardConnect(s, zone, arg) {
    if (!arg) return null;
    const a = String(arg).toLowerCase();
    const D = devices();
    let ip = null;
    for (let i = 0; i < s.known.length; i++) {
      const k = s.known[i];
      if (k === a || D[k].id === a) { ip = k; break; }
    }
    if (!ip) return null;
    const d = D[ip];
    if (d.own || d.zone === zone) return null;
    const b = BUILDINGS.find(function (x) { return x.zone === d.zone; });
    return '[-] Is device ka signal yahan nahi aata. ' + (b ? b.naam : d.zone) + ' jaake HACK dabao.';
  }

  function rankOf(xp) { return xp < 200 ? 'Rookie' : xp < 600 ? 'Pro' : 'Ghost'; }

  function objective(s) {
    if (s.mission === 'done') return 'Mission 1 complete. Shehar safe.';
    const tx = s.downloads['transactions.log'];
    const idn = s.downloads['identity.txt'];
    const txOk = !!(tx && tx.afterEvent);
    if (txOk && idn) return 'Saboot poore! Kisi bhi terminal me: arrest kaala';
    if (s.flags.trail) {
      const need = [];
      if (!txOk) need.push('bank ka transactions.log (hamle ke baad) download kar');
      if (!idn) need.push('Purani Basti me Kaala ke node se identity.txt nikaal');
      return 'Trail mil gaya. ' + need.join(', phir ') + '.';
    }
    if (s.flags.attack) return 'Bank pe hamla hua! Bank-server ke transactions.log me trail dhundh.';
    if (s.tick === 0) return 'Laptop ke paas HACK daba. Phir shehar explore kar.';
    return 'Shehar explore kar: ghar, police station, bank. Kuch hone wala hai...';
  }

  root.GPMap = {
    WORLD: WORLD, T: T, HALF: HALF, NEAR: NEAR, SPAWN: SPAWN,
    BUILDINGS: BUILDINGS, BLOCKS: BLOCKS, ROADS: ROADS, HOTSPOTS: HOTSPOTS, WALLS: WALLS, CAR_PATH: CAR_PATH,
    hit: hit, move: move, zoneAt: zoneAt, placeName: placeName, buildingAt: buildingAt,
    nearest: nearest, guardConnect: guardConnect, objective: objective, rankOf: rankOf,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GPMap;
})(typeof window !== 'undefined' ? window : globalThis);
