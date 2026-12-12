// HUD: ghadi, FPS, minimap.
import { N, P } from './config.mjs';

export class Hud {
  constructor(city, clock) {
    this.city = city; this.clock = clock;
    this.timeEl = document.getElementById('ctime');
    this.speedBtn = document.getElementById('cspeed');
    this.fpsEl = document.getElementById('fps');
    this.mini = document.getElementById('mini');
    this.mctx = this.mini.getContext('2d');
    this.size = 132; this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.mini.width = this.mini.height = Math.round(this.size * this.dpr);
    this.span = N * P + 50;                       // minimap pe jitna shehar dikhe
    this.speeds = [1, 4, 16, 60];                  // x * 0.5 game min / sec
    this.si = 0;
    this.speedBtn.addEventListener('click', () => { this.si = (this.si + 1) % this.speeds.length; this.clock.speed = 0.5 * this.speeds[this.si]; this.speedBtn.textContent = 'x' + this.speeds[this.si]; });
    this._base = this._drawBase();
    this._frames = 0; this._acc = 0; this._lastMini = 0;
    this.fps = 60;
  }

  _w2m(x, y) { const k = (this.size * this.dpr) / this.span; return [(x + this.span / 2) * k, (y + this.span / 2) * k]; }

  _drawBase() {
    const c = document.createElement('canvas'); c.width = c.height = this.mini.width;
    const x = c.getContext('2d'), k = c.width / this.span;
    x.fillStyle = '#0f150f'; x.fillRect(0, 0, c.width, c.height);
    for (const b of this.city.blocks) {
      const [ax, ay] = this._w2m(b.x0, b.y0);
      x.fillStyle = b.type === 'park' ? '#3d5a34' : '#2b362b';
      x.fillRect(ax, ay, (b.x1 - b.x0) * k, (b.y1 - b.y0) * k);
    }
    const col = { police: '#6a8cc4', bank: '#6fc48a', home: '#e6efe0' };
    for (const lm of this.city.landmarks) {
      const [mx, my] = this._w2m(lm.x, lm.y);
      x.fillStyle = col[lm.type]; x.beginPath(); x.arc(mx, my, 3.2 * this.dpr, 0, 7); x.fill();
    }
    return c;
  }

  mini2(vehicles, player) {
    const x = this.mctx;
    x.drawImage(this._base, 0, 0);
    x.fillStyle = '#c8cfc4';
    for (const v of vehicles) { const [mx, my] = this._w2m(v.x, v.y); x.fillRect(mx - 1, my - 1, 2 * this.dpr * 0.8, 2 * this.dpr * 0.8); }
    const [px, py] = this._w2m(player.x, player.y);
    x.save(); x.translate(px, py); x.rotate(Math.atan2(player.hy, player.hx));
    x.fillStyle = '#7fcf7a'; x.beginPath(); x.moveTo(5 * this.dpr, 0); x.lineTo(-4 * this.dpr, 3.4 * this.dpr); x.lineTo(-4 * this.dpr, -3.4 * this.dpr); x.closePath(); x.fill();
    x.restore();
  }

  update(dt, vehicles, player, now) {
    this.timeEl.textContent = this.clock.text();
    this._frames++; this._acc += dt;
    if (this._acc >= 0.5) {
      this.fps = Math.round(this._frames / this._acc);
      this.fpsEl.textContent = this.fps + ' fps';
      this._frames = 0; this._acc = 0;
    }
    if (now - this._lastMini > 120) { this._lastMini = now; this.mini2(vehicles, player); }
  }
}
