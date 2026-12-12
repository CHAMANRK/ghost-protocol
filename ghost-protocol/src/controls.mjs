// Touch joystick + camera drag + keyboard + mouse. State yahin rehti hai, main.mjs padhta hai.
export class Controls {
  constructor(canvas) {
    this.mx = 0; this.my = 0;          // mx: daayein(+), my: aage(+)
    this.run = false;
    this.yaw = 0.0; this.pitch = 0.32; this.dist = 9.5;
    this.keys = {};
    this.joy = document.getElementById('joy');
    this.knob = document.getElementById('knob');
    this.runBtn = document.getElementById('runbtn');
    this.hint = document.getElementById('hint');
    this._jid = null; this._lid = null; this._lx = 0; this._ly = 0; this._joyV = { x: 0, y: 0 }; this._runBtn = false;
    this._hintHidden = false;

    const hideHint = () => {
      if (this._hintHidden || !this.hint) return;
      this._hintHidden = true;
      this.hint.classList.add('hide');
    };

    const joy = this.joy;
    joy.addEventListener('pointerdown', (e) => { hideHint(); this._jid = e.pointerId; joy.classList.add('on'); try { joy.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } this._jmove(e); e.preventDefault(); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === this._jid) this._jmove(e); });
    const jend = (e) => { if (e.pointerId !== this._jid) return; this._jid = null; joy.classList.remove('on'); this._joyV = { x: 0, y: 0 }; this.knob.style.transform = ''; };
    joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);

    const rb = this.runBtn;
    rb.addEventListener('pointerdown', (e) => { hideHint(); this._runBtn = true; rb.classList.add('on'); try { rb.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } e.preventDefault(); });
    const rend = () => { this._runBtn = false; rb.classList.remove('on'); };
    rb.addEventListener('pointerup', rend); rb.addEventListener('pointercancel', rend);

    canvas.addEventListener('pointerdown', (e) => { hideHint(); if (this._lid !== null) return; this._lid = e.pointerId; this._lx = e.clientX; this._ly = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this._lid) return;
      const dx = e.clientX - this._lx, dy = e.clientY - this._ly; this._lx = e.clientX; this._ly = e.clientY;
      this.yaw -= dx * 0.0055; this.pitch = Math.max(0.06, Math.min(1.3, this.pitch + dy * 0.0042));
    });
    const lend = (e) => { if (e.pointerId === this._lid) this._lid = null; };
    canvas.addEventListener('pointerup', lend); canvas.addEventListener('pointercancel', lend);
    canvas.addEventListener('wheel', (e) => { this.dist = Math.max(4, Math.min(22, this.dist + e.deltaY * 0.01)); e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', (e) => { hideHint(); this.keys[e.key.toLowerCase()] = true; });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', () => { this.keys = {}; });
  }

  _jmove(e) {
    const r = this.joy.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const R = r.width / 2 - 8, d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    this.knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    const vx = dx / R, vy = dy / R;
    this._joyV = Math.hypot(vx, vy) < 0.12 ? { x: 0, y: 0 } : { x: vx, y: vy };
  }

  // har frame: keyboard + joystick milake mx,my,run set karo
  poll(dt) {
    const k = this.keys;
    let x = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);
    let y = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0);
    if (x || y) { const l = Math.hypot(x, y); x /= l; y /= l; }
    if (this._joyV.x || this._joyV.y) { x = this._joyV.x; y = -this._joyV.y; }
    this.mx = x; this.my = y;
    this.run = !!(k.shift || this._runBtn);
    if (k.q) this.yaw += 1.8 * dt;
    if (k.e) this.yaw -= 1.8 * dt;
  }
}
