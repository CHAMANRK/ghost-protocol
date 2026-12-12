// Ghost Protocol v0.004: zinda 3D shehar. Sab jodta hai: sim + render + player + camera.
import { WebGLRenderer, Scene, PerspectiveCamera, PCFShadowMap, Vector3, Color } from 'three';
import { buildCity, groundH } from './city.mjs';
import { Signal } from './signals.mjs';
import { Traffic } from './traffic.mjs';
import { Peds } from './peds.mjs';
import { Clock } from './clock.mjs';
import { RNG } from './rng.mjs';
import { N, P } from './config.mjs';
import { buildWorld } from './world.mjs';
import { Vehicles } from './vehicles.mjs';
import { Humans, PlayerModel } from './humans.mjs';
import { Sky } from './sky.mjs';
import { Controls } from './controls.mjs';
import { Hud } from './hud.mjs';
import { makeGrid } from './spatial.mjs';

const canvas = document.getElementById('gl');
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let curDpr = Math.min(window.devicePixelRatio || 1, 1.75);
renderer.setPixelRatio(curDpr);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

const scene = new Scene();
const camera = new PerspectiveCamera(62, 1, 0.4, 1100);

// ---- sim (alag RNG har subsystem ke liye) ----
const sigRng = new RNG(2024);
const trRng = new RNG(2025);
const pedRng = new RNG(2026);
const city = buildCity(11);
const signals = city.inters.map((I) => new Signal(I, city, sigRng));
const traffic = new Traffic(city, signals, trRng);
traffic.spawn('car', 36); traffic.spawn('bike', 24); traffic.spawn('auto', 10); traffic.spawn('bus', 4);
const clock = new Clock(16.5, 0.5);
const peds = new Peds(city, signals, pedRng, 110, clock.hour);

// ---- render objects ----
const world = buildWorld(city, scene, aniso);
const sky = new Sky(scene);
const vehicles = new Vehicles(scene, traffic.vehicles);
const humans = new Humans(scene, peds.list);
const playerModel = new PlayerModel(scene);
const controls = new Controls(canvas);
const hud = new Hud(city, clock);

// ---- player ----
const player = { x: city.spawn.x, y: city.spawn.y, z: 0.15, vx: 0, vy: 0, yaw: 0, hx: 0, hy: 1, speed: 0 };
controls.yaw = 0.95; player.hx = 0; player.hy = -1; player.yaw = Math.PI / 2; // camera sadak ki taraf, player ghar ki taraf
const solids = city.solids;
const R_PLAYER = 0.42;
const grid = makeGrid(solids, 20, 0.5);   // imaaratein grid me: player + camera check tez
// gaadi ka oriented box (hx,hy = aage ki disha) + player radius
const hitsVehicle = (x, y) => {
  for (const v of traffic.vehicles) {
    const dx = x - v.x, dy = y - v.y;
    const along = dx * v.hx + dy * v.hy, across = -dx * v.hy + dy * v.hx;
    if (Math.abs(along) < v.len / 2 + R_PLAYER && Math.abs(across) < v.wid / 2 + R_PLAYER) return true;
  }
  return false;
};
const hitsBuilding = (x, y) => {
  const list = grid.at(x, y);
  for (let i = 0; i < list.length; i++) { const s = list[i]; if (x > s.x0 - R_PLAYER && x < s.x1 + R_PLAYER && y > s.y0 - R_PLAYER && y < s.y1 + R_PLAYER) return true; }
  return false;
};
const LIM = (N * P) / 2 + 2 * P;
let lastVib = 0;
function bumpHaptic(now) {
  if (now - lastVib > 450 && navigator.vibrate) {
    lastVib = now;
    try { navigator.vibrate(25); } catch (e) { /* ok */ }
  }
}

function updatePlayer(dt, now) {
  controls.poll(dt);
  const yaw = controls.yaw;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const wantX = fx * controls.my + rx * controls.mx, wantY = fz * controls.my + rz * controls.mx;
  const sp = controls.run ? 6.6 : 2.7;
  const k = Math.min(1, dt * 12);
  player.vx += (wantX * sp - player.vx) * k; player.vy += (wantY * sp - player.vy) * k;
  let nx = player.x + player.vx * dt, ny = player.y + player.vy * dt;
  const hitVehX = hitsVehicle(nx, player.y);
  if (!hitsBuilding(nx, player.y) && !hitVehX) player.x = nx;
  else { player.vx = 0; if (hitVehX) bumpHaptic(now); }
  const hitVehY = hitsVehicle(player.x, ny);
  if (!hitsBuilding(player.x, ny) && !hitVehY) player.y = ny;
  else { player.vy = 0; if (hitVehY) bumpHaptic(now); }
  player.x = Math.max(-LIM, Math.min(LIM, player.x)); player.y = Math.max(-LIM, Math.min(LIM, player.y));
  player.speed = Math.hypot(player.vx, player.vy);
  if (player.speed > 0.25) { player.hx = player.vx / player.speed; player.hy = player.vy / player.speed; }
  const target = -Math.atan2(player.hy, player.hx);
  let d = target - player.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  player.yaw += d * Math.min(1, dt * 12);
  player.z += (groundH(player.x, player.y) - player.z) * Math.min(1, dt * 18);
}

const camPos = new Vector3(), focus = new Vector3(), camTarget = new Vector3();
function updateCamera(dt) {
  const running = controls.run && player.speed > 3.2;
  const runBob = running ? Math.sin(playerModel.phase * 2) * 0.04 : 0;
  focus.set(player.x, player.z + 1.55 + runBob, player.y);
  const cp = Math.cos(controls.pitch), sp = Math.sin(controls.pitch);
  const d = controls.dist;
  // camera imaarat ke andar/upar na jaye: focus se camera tak chalke pehli imaarat pe ruk jao
  const dx = Math.sin(controls.yaw) * cp, dy = sp, dz = Math.cos(controls.yaw) * cp;
  let dd = d;
  for (let t = 1.2; t <= d; t += 0.6) {
    const px = focus.x + dx * t, py = focus.y + dy * t, pz = focus.z + dz * t;
    let hit = false;
    const cell = grid.at(px, pz);
    for (let i = 0; i < cell.length; i++) { const s = cell[i]; if (px > s.x0 - 0.5 && px < s.x1 + 0.5 && pz > s.y0 - 0.5 && pz < s.y1 + 0.5 && py < s.h + 0.5) { hit = true; break; } }
    if (hit) { dd = Math.max(2.8, t - 0.9); break; }
  }
  camTarget.set(focus.x + dx * dd, Math.max(0.6, focus.y + dy * dd), focus.z + dz * dd);
  camPos.lerp(camTarget, Math.min(1, dt * 14));
  camera.position.copy(camPos);
  camera.lookAt(focus);
  // DAUD pe FOV 62 -> 69 smooth lerp
  const targetFov = running ? 69 : 62;
  const nextFov = camera.fov + (targetFov - camera.fov) * Math.min(1, dt * 7);
  if (Math.abs(nextFov - camera.fov) > 0.01) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }
}
camPos.set(player.x, 4, player.y + 9);

const obstacles = [];
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

const tmpCol = new Color();
let last = performance.now(), first = true, lowFpsSec = 0;
function frame(now) {
  const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000)); last = now;
  clock.update(dt);
  for (let i = 0; i < signals.length; i++) signals[i].update(dt);
  updatePlayer(dt, now);

  obstacles.length = 0;
  for (const p of peds.list) if (p.st !== 'inside') obstacles.push([p.x, p.y]);
  obstacles.push([player.x, player.y]);
  traffic.update(dt, obstacles);
  peds.update(dt, clock.hour, traffic.vehicles);

  updateCamera(dt);
  const { night } = sky.update(clock.hour, focus, camera.position);
  world.updateSignals(signals);
  world.facadeMat.emissiveIntensity = 0.7 * night;
  world.lampHeads.material.color.copy(tmpCol.set('#9a9a96').lerp(new Color('#ffd9a0'), night));
  world.lampPools.material.opacity = 0.5 * night;
  world.lampPools.visible = night > 0.03;
  vehicles.update(night);
  humans.update(dt);
  playerModel.update(player.x, player.y, player.z, player.yaw, player.speed, dt);

  renderer.render(scene, camera);
  hud.update(dt, traffic.vehicles, player, now);
  // Adaptive pixelRatio: 3 sec tak < 35 FPS rahe to 1 pe aa jaye
  if (curDpr > 1) {
    if (hud.fps > 0 && hud.fps < 35) {
      lowFpsSec += dt;
      if (lowFpsSec >= 3.0) { curDpr = 1; renderer.setPixelRatio(1); resize(); }
    } else lowFpsSec = Math.max(0, lowFpsSec - dt * 0.5);
  }
  if (first) { first = false; document.getElementById('loading').style.display = 'none'; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// testing / aage hacking integration ke liye
window.GP3D = {
  city, traffic, peds, signals, clock, player, controls, camera, renderer, scene, world,
  teleport(x, y) { player.x = x; player.y = y; },
  setHour(h) { clock.hour = h; },
};
