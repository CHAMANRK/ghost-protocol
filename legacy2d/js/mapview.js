/* Ghost Protocol - map view (canvas, joystick, keyboard, HACK button) */
(function () {
  'use strict';

  const M = window.GPMap;
  const POS_KEY = 'gp_pos_v1';
  const SPEED = 160;
  const CAR_SPEED = 320;
  const COL = {
    ground: '#0d120d', road: '#151c15', dash: '#283428', floor: '#101810', lightOn: '#3a3a24',
    wall: '#3d5a3a', block: '#171f17', blockLine: '#283428', text: '#b9d4b0', dim: '#6c8566',
    ok: '#7fcf7a', warn: '#d9bf6a', info: '#7fb8c9', err: '#d98a7a', news: '#e6efe0',
  };

  function loadPos() {
    try {
      const p = JSON.parse(localStorage.getItem(POS_KEY));
      if (p && isFinite(p.x) && isFinite(p.y) && !M.hit(p.x, p.y)) return { x: p.x, y: p.y };
    } catch (e) { /* ignore */ }
    return { x: M.SPAWN.x, y: M.SPAWN.y };
  }
  function savePos(p) {
    try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(p.x), y: Math.round(p.y) })); } catch (e) { /* ignore */ }
  }

  function init(opts) {
    const s = opts.state;
    const D = window.GP_WORLD.DEVICES;
    const cv = document.getElementById('map');
    const wrap = document.getElementById('mapwrap');
    const ctx = cv.getContext ? cv.getContext('2d') : null;
    const joy = document.getElementById('joy');
    const knob = document.getElementById('knob');
    const hackBtn = document.getElementById('hackbtn');
    const hackDev = document.getElementById('hackdev');
    const hZone = document.getElementById('zone');
    const hObj = document.getElementById('obj');
    const hStats = document.getElementById('stats');

    let pos = loadPos();
    let near = null;
    let jv = { x: 0, y: 0 };
    let jid = null;
    const keys = {};
    let lastMission = s.mission;
    let car = null;
    const hud = { z: '', o: '', st: '', hb: '', hd: '' };

    /* ---------- input ---------- */
    function jmove(e) {
      const r = joy.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const R = r.width / 2 - 10;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      const vx = dx / R, vy = dy / R;
      jv = Math.hypot(vx, vy) < 0.15 ? { x: 0, y: 0 } : { x: vx, y: vy };
    }
    function jend(e) {
      if (e.pointerId !== jid) return;
      jid = null; jv = { x: 0, y: 0 }; knob.style.transform = '';
    }
    joy.addEventListener('pointerdown', function (e) {
      jid = e.pointerId;
      try { joy.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      jmove(e); e.preventDefault();
    });
    joy.addEventListener('pointermove', function (e) { if (e.pointerId === jid) jmove(e); });
    joy.addEventListener('pointerup', jend);
    joy.addEventListener('pointercancel', jend);

    function hack() { if (near && !opts.isOpen()) { clearKeys(); opts.onHack(near); } }
    function clearKeys() { Object.keys(keys).forEach(function (k) { keys[k] = false; }); jv = { x: 0, y: 0 }; }

    hackBtn.addEventListener('click', hack);
    window.addEventListener('keydown', function (e) {
      if (opts.isOpen()) { if (e.key === 'Escape') opts.onClose(); return; }
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright' || k === ' ') e.preventDefault();
      if (k === 'e' || k === ' ' || k === 'enter') { hack(); return; }
      keys[k] = true;
    });
    window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', clearKeys);

    function inputVec() {
      if (jv.x || jv.y) return jv;
      const x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
      const y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
      const l = Math.hypot(x, y);
      return l ? { x: x / l, y: y / l } : { x: 0, y: 0 };
    }

    /* ---------- update ---------- */
    function update(dt) {
      const v = inputVec();
      if (v.x || v.y) M.move(pos, v.x * SPEED * dt, v.y * SPEED * dt);
    }

    function setText(el, key, val) {
      if (hud[key] !== val) { hud[key] = val; el.textContent = val; }
    }

    function updateHud() {
      near = M.nearest(s, pos.x, pos.y);
      const open = opts.isOpen();
      const hb = near && !open ? '1' : '0';
      if (hud.hb !== hb) { hud.hb = hb; hackBtn.disabled = hb === '0'; }
      setText(hackDev, 'hd', near ? D[near.ip].id : '');
      setText(hZone, 'z', M.placeName(pos.x, pos.y));
      setText(hObj, 'o', M.objective(s));
      const heat = Math.min(100, s.heat);
      setText(hStats, 'st', M.rankOf(s.xp) + '  |  XP ' + s.xp + '  |  Heat ' + heat + '%');
    }

    /* ---------- draw ---------- */
    function fit() {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      return { w: w, h: h, dpr: dpr };
    }

    function carState(t) {
      if (!car) return null;
      const pts = M.CAR_PATH;
      let total = 0;
      const segs = [];
      for (let i = 1; i < pts.length; i++) {
        const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        segs.push(l); total += l;
      }
      const d = (t - car.t0) * CAR_SPEED;
      if (d >= total) {
        const end = pts[pts.length - 1];
        const hold = (t - car.t0) - total / CAR_SPEED;
        if (hold > 4) { car = null; return null; }
        return { x: end[0], y: end[1], arrived: true };
      }
      let acc = 0;
      for (let i = 0; i < segs.length; i++) {
        if (d <= acc + segs[i]) {
          const f = (d - acc) / segs[i];
          return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, arrived: false };
        }
        acc += segs[i];
      }
      return null;
    }

    function draw(t) {
      if (!ctx) return;
      const f = fit();
      const zoom = Math.max(0.5, Math.min(f.w, f.h) / 520);
      const vw = f.w / zoom, vh = f.h / zoom;
      const cs = carState(t);
      const fx = cs ? cs.x : pos.x, fy = cs ? cs.y : pos.y;   // gadi chalte waqt camera gadi pe
      const camX = vw >= M.WORLD.w ? (M.WORLD.w - vw) / 2 : Math.max(0, Math.min(M.WORLD.w - vw, fx - vw / 2));
      const camY = vh >= M.WORLD.h ? (M.WORLD.h - vh) / 2 : Math.max(0, Math.min(M.WORLD.h - vh, fy - vh / 2));

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#080b08';
      ctx.fillRect(0, 0, cv.width, cv.height);
      const k = f.dpr * zoom;
      ctx.setTransform(k, 0, 0, k, -camX * k, -camY * k);

      ctx.fillStyle = COL.ground;
      ctx.fillRect(0, 0, M.WORLD.w, M.WORLD.h);
      ctx.strokeStyle = COL.dash; ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, M.WORLD.w, M.WORLD.h);

      // sadkein
      ctx.fillStyle = COL.road;
      M.ROADS.forEach(function (r) { ctx.fillRect(r.x, r.y, r.w, r.h); });
      ctx.strokeStyle = COL.dash; ctx.lineWidth = 2; ctx.setLineDash([18, 16]);
      ctx.beginPath(); ctx.moveTo(0, 425); ctx.lineTo(M.WORLD.w, 425); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1090, 470); ctx.lineTo(1090, 600); ctx.stroke();
      ctx.setLineDash([]);

      // solid blocks (mall, office, basti ke ghar)
      M.BLOCKS.forEach(function (b) {
        ctx.fillStyle = COL.block; ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = COL.blockLine; ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h);
        if (b.label) {
          ctx.fillStyle = COL.dim; ctx.font = '15px monospace'; ctx.textAlign = 'center';
          ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
        }
      });

      // imaaratein: farsh + deewarein + naam
      M.BUILDINGS.forEach(function (b) {
        ctx.fillStyle = (b.id === 'ghar' && s.light) ? COL.lightOn : COL.floor;
        ctx.fillRect(b.x, b.y, b.w, b.h);
      });
      ctx.fillStyle = COL.wall;
      M.WALLS.forEach(function (w, i) {
        if (i < M.WALLS.length - M.BLOCKS.length) ctx.fillRect(w.x, w.y, w.w, w.h);
      });
      ctx.textAlign = 'left'; ctx.font = 'bold 15px monospace';
      M.BUILDINGS.forEach(function (b) {
        ctx.fillStyle = COL.dim;
        ctx.fillText(b.label, b.x + 16, b.y + 30);
      });

      // bank alert
      if (s.flags.attack && s.mission !== 'done') {
        const bk = M.BUILDINGS[2];
        ctx.strokeStyle = 'rgba(217,138,122,' + (0.35 + 0.35 * Math.sin(t * 5)).toFixed(2) + ')';
        ctx.lineWidth = 6;
        ctx.strokeRect(bk.x - 4, bk.y - 4, bk.w + 8, bk.h + 8);
        ctx.fillStyle = COL.err; ctx.font = 'bold 15px monospace';
        ctx.fillText('ALERT', bk.x + bk.w - 70, bk.y + 30);
      }

      // Kaala ke ghar ka marker
      if (s.known.indexOf('10.66.6.6') >= 0 && s.mission !== 'done') {
        const h = M.BUILDINGS[3];
        const cx = h.x + h.w / 2, cy = h.y - 26;
        const pr = 10 + 4 * Math.sin(t * 4);
        ctx.strokeStyle = COL.warn; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = COL.warn; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
        ctx.fillText('!', cx, cy + 6);
        ctx.font = '13px monospace'; ctx.fillText('Kaala', cx, cy - 20);
        ctx.textAlign = 'left';
      }

      // devices
      M.HOTSPOTS.forEach(function (hs) {
        if (s.known.indexOf(hs.ip) < 0) return;
        const own = D[hs.ip].own;
        const c = own ? COL.info : s.auth[hs.ip] ? COL.ok : COL.warn;
        if (hs.id === 'smart-light' && s.light) {
          const g = ctx.createRadialGradient(hs.x, hs.y, 4, hs.x, hs.y, 90);
          g.addColorStop(0, 'rgba(230,210,138,0.35)'); g.addColorStop(1, 'rgba(230,210,138,0)');
          ctx.fillStyle = g; ctx.fillRect(hs.x - 90, hs.y - 90, 180, 180);
        }
        ctx.fillStyle = '#0b0e0b'; ctx.fillRect(hs.x - 9, hs.y - 9, 18, 18);
        ctx.fillStyle = c; ctx.fillRect(hs.x - 6, hs.y - 6, 12, 12);
        if (near && near.ip === hs.ip) {
          ctx.strokeStyle = COL.news; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(hs.x, hs.y, 18 + 2 * Math.sin(t * 6), 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = COL.news; ctx.font = '14px monospace'; ctx.textAlign = 'center';
          ctx.fillText(D[hs.ip].naam, hs.x, hs.y - 26);
          ctx.textAlign = 'left';
        }
      });

      // police gadi
      if (cs) {
        ctx.fillStyle = '#e6efe0'; ctx.fillRect(cs.x - 12, cs.y - 7, 24, 14);
        const flip = Math.floor(t * 6) % 2 === 0;
        ctx.fillStyle = flip ? '#c46a5a' : '#6a8cc4'; ctx.fillRect(cs.x - 10, cs.y - 9, 8, 4);
        ctx.fillStyle = flip ? '#6a8cc4' : '#c46a5a'; ctx.fillRect(cs.x + 2, cs.y - 9, 8, 4);
        if (cs.arrived) {
          ctx.fillStyle = COL.ok; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
          ctx.fillText('Kaala giraftaar!', cs.x, cs.y - 20);
          ctx.textAlign = 'left';
        }
      }

      // player
      ctx.fillStyle = COL.news;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COL.ok; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, 9, 0, Math.PI * 2); ctx.stroke();
    }

    /* ---------- loop ---------- */
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      if (s.mission === 'done' && lastMission !== 'done') car = { t0: t };
      if (s.mission !== 'done') car = null;
      lastMission = s.mission;
      if (!opts.isOpen()) update(dt);
      updateHud();
      draw(t);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    setInterval(function () { savePos(pos); }, 1500);
    window.addEventListener('pagehide', function () { savePos(pos); });

    return {
      getZone: function () { return M.zoneAt(pos.x, pos.y); },
      getPos: function () { return { x: pos.x, y: pos.y }; },
      resetPos: function () { pos = { x: M.SPAWN.x, y: M.SPAWN.y }; car = null; savePos(pos); },
    };
  }

  window.GPView = { init: init };
})();
