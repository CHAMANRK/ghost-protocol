// Sab textures code se (canvas) banti hain, koi image file nahi.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, LinearMipmapLinearFilter, LinearFilter } from 'three';
import { RNG } from './rng.mjs';

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, repeat, aniso) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; }
  t.anisotropy = aniso || 1;
  t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
  return t;
}

// 4x4 khidkiyon ka tile (12.8m x 14.4m). Lit khidkiyan alag emissive map me.
export function facadeTextures(aniso) {
  const rng = new RNG(5);
  const W = 256, c = canvas(W, W), x = c.getContext('2d');
  x.fillStyle = '#f2efe8'; x.fillRect(0, 0, W, W);
  const e = canvas(W, W), ex = e.getContext('2d');
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, W);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const px = k * 64, py = r * 64;
    x.fillStyle = '#d9d4c8'; x.fillRect(px, py + 58, 64, 6);                 // slab
    x.fillStyle = '#c9c4b8'; x.fillRect(px + 8, py + 10, 48, 44);            // frame
    const glass = rng.chance(0.25) ? '#9fb0c0' : '#586c80';
    x.fillStyle = glass; x.fillRect(px + 11, py + 13, 42, 38);
    x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(px + 11, py + 13, 42, 8);
    x.fillStyle = '#c9c4b8'; x.fillRect(px + 31, py + 13, 2, 38);
    if (rng.chance(0.38)) { ex.fillStyle = rng.chance(0.5) ? '#ffd58a' : '#fff0c4'; ex.fillRect(px + 11, py + 13, 42, 38); }
  }
  return { map: tex(c, true, aniso), emissive: tex(e, true, aniso) };
}

// Sadak: u = chaudai (14m), v = lambai (9.5m ka ek tile). Kinaron pe safed line, beech me dashed.
export function roadTexture(aniso) {
  const rng = new RNG(8);
  const c = canvas(128, 256), x = c.getContext('2d');
  x.fillStyle = '#3a3d40'; x.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 2400; i++) { const v = rng.int(40, 78); x.fillStyle = `rgb(${v},${v + 1},${v + 3})`; x.fillRect(rng.int(0, 127), rng.int(0, 255), rng.int(1, 3), rng.int(1, 3)); }
  x.fillStyle = '#d8d6cc';
  x.fillRect(7, 0, 3, 256); x.fillRect(118, 0, 3, 256);
  x.fillRect(62, 0, 4, 120);
  return tex(c, true, aniso);
}
export function plainAsphalt(aniso) {
  const rng = new RNG(9);
  const c = canvas(128, 128), x = c.getContext('2d');
  x.fillStyle = '#3a3d40'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1500; i++) { const v = rng.int(40, 78); x.fillStyle = `rgb(${v},${v + 1},${v + 3})`; x.fillRect(rng.int(0, 127), rng.int(0, 127), rng.int(1, 3), rng.int(1, 3)); }
  return tex(c, true, aniso);
}

export function glowTexture() {
  const c = canvas(128, 128), x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return tex(c, false, 1);
}

// Player aur insaan ke pairon ke neeche sasta contact shadow blob
export function shadowBlobTexture() {
  const c = canvas(64, 64), x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.42)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.2)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return tex(c, false, 1);
}

export function signTexture(text, bg, fg) {
  const c = canvas(512, 128), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 512, 128);
  x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(6, 6, 500, 116);
  x.fillStyle = fg; x.font = 'bold 66px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 256, 68);
  return tex(c, false, 4);
}
