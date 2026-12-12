// Gaadiyan: car, bike (rider ke saath), auto, bus. Har type ek InstancedMesh (vertex colors + instance color).
import {
  InstancedMesh, MeshLambertMaterial, MeshBasicMaterial, BoxGeometry, PlaneGeometry, Object3D, Color,
  AdditiveBlending, DynamicDrawUsage,
} from 'three';
import { GeoBuilder } from './geo.mjs';
import { glowTexture } from './textures.mjs';

const WHITE = [1, 1, 1];
const GLASS = '#14181d', DARK = '#0c0d0e', RUBBER = '#101112';

function carGeo() {
  const g = new GeoBuilder();
  g.box(0, 0.58, 0, 4.2, 0.62, 1.8, WHITE);
  g.box(-0.2, 1.12, 0, 2.3, 0.52, 1.62, GLASS);
  g.box(-0.2, 1.42, 0, 2.2, 0.07, 1.6, WHITE);
  g.box(0.95, 0.95, 0, 1.2, 0.05, 1.7, WHITE);
  g.box(2.07, 0.38, 0, 0.12, 0.2, 1.74, DARK);
  g.box(-2.07, 0.38, 0, 0.12, 0.2, 1.74, DARK);
  for (const sx of [1.3, -1.3]) for (const sz of [0.9, -0.9]) g.cyl(sx, 0.33, sz, 0.33, 0.24, RUBBER, 8, 'z');
  g.box(2.12, 0.56, 0, 0.02, 0.16, 0.44, '#e9e9e4');   // aage ki number plate
  g.box(-2.12, 0.56, 0, 0.02, 0.16, 0.44, '#e9e9e4');  // peeche ki number plate
  return g.build();
}
function bikeGeo() {
  const g = new GeoBuilder();
  g.box(0, 0.62, 0, 1.1, 0.22, 0.28, WHITE);
  g.box(0.28, 0.86, 0, 0.5, 0.22, 0.32, WHITE);
  g.box(-0.3, 0.84, 0, 0.62, 0.09, 0.28, DARK);
  g.cyl(0.78, 0.33, 0, 0.33, 0.12, RUBBER, 8, 'z');
  g.cyl(-0.78, 0.33, 0, 0.33, 0.12, RUBBER, 8, 'z');
  g.box(0.66, 0.72, 0, 0.07, 0.75, 0.07, DARK);
  g.box(0.62, 1.1, 0, 0.07, 0.07, 0.72, DARK);
  g.box(-0.55, 0.5, 0.16, 0.5, 0.1, 0.12, DARK);
  return g.build();
}
function riderGeo() {
  const g = new GeoBuilder();
  g.box(-0.12, 1.3, 0, 0.34, 0.56, 0.42, WHITE);           // dhad (shirt colour)
  g.box(0.0, 1.78, 0, 0.27, 0.27, 0.27, '#0e0f10');        // helmet
  g.box(0.08, 0.98, 0.17, 0.52, 0.17, 0.14, '#16181c');    // taange
  g.box(0.08, 0.98, -0.17, 0.52, 0.17, 0.14, '#16181c');
  g.box(0.3, 1.22, 0.24, 0.5, 0.11, 0.11, WHITE);          // baanhein
  g.box(0.3, 1.22, -0.24, 0.5, 0.11, 0.11, WHITE);
  return g.build();
}
function autoGeo() {
  const g = new GeoBuilder();
  g.box(-0.05, 0.66, 0, 2.4, 0.46, 1.3, WHITE);
  g.box(-0.3, 1.22, 0, 1.6, 0.84, 1.28, WHITE);
  g.box(-0.15, 1.7, 0, 2.1, 0.07, 1.42, '#101214');
  g.box(0.62, 1.2, 0, 0.06, 0.62, 1.1, GLASS);
  g.box(0.92, 0.9, 0, 0.5, 0.14, 0.6, WHITE);
  g.cyl(1.0, 0.27, 0, 0.27, 0.16, RUBBER, 8, 'z');
  g.cyl(-0.8, 0.27, 0.66, 0.27, 0.16, RUBBER, 8, 'z');
  g.cyl(-0.8, 0.27, -0.66, 0.27, 0.16, RUBBER, 8, 'z');
  return g.build();
}
function busGeo() {
  const g = new GeoBuilder();
  g.box(0, 1.25, 0, 9.5, 1.7, 2.5, WHITE);
  g.box(0, 2.35, 0, 9.4, 0.85, 2.46, WHITE);
  g.box(0, 2.35, 0, 9.5, 0.62, 2.52, GLASS);
  g.box(0, 2.82, 0, 9.3, 0.06, 2.4, '#d0d2d0');
  g.box(4.78, 1.0, 0, 0.1, 0.4, 2.3, DARK);
  g.box(-4.78, 1.0, 0, 0.1, 0.4, 2.3, DARK);
  for (const sx of [3.2, -3.1]) for (const sz of [1.15, -1.15]) g.cyl(sx, 0.5, sz, 0.5, 0.3, RUBBER, 10, 'z');
  return g.build();
}

const LAMPS = {
  car:  [[2.1, 0.66, 0.65, 0], [2.1, 0.66, -0.65, 0], [-2.1, 0.72, 0.65, 1], [-2.1, 0.72, -0.65, 1]],
  bike: [[1.0, 0.95, 0.1, 0], [1.0, 0.95, -0.1, 0], [-1.0, 0.78, 0.1, 1], [-1.0, 0.78, -0.1, 1]],
  auto: [[1.2, 0.95, 0.2, 0], [1.2, 0.95, -0.2, 0], [-1.25, 0.8, 0.45, 1], [-1.25, 0.8, -0.45, 1]],
  bus:  [[4.78, 1.0, 0.9, 0], [4.78, 1.0, -0.9, 0], [-4.78, 1.15, 0.9, 1], [-4.78, 1.15, -0.9, 1]],
};
const BEAM = { car: [8, 3.4], bike: [6, 1.8], auto: [6, 2.6], bus: [10, 4] };

// brake: tez brake ya road pe bilkul ruki hui gaadi (signal pe) = peeche ki batti roshan
const RED_ON = new Color(1, 0.12, 0.08), _tmpRed = new Color();
function brakeAmt(v) {
  let b = Math.min(1, Math.max(0, (-v.acc - 0.6) / 2.0));
  if (v.v < 0.5) b = Math.max(b, 0.6);
  return b;
}
function rearColor(b) { const k = 0.55 + 0.9 * b; return _tmpRed.setRGB(RED_ON.r * k, RED_ON.g * k, RED_ON.b * k); }

const dummy = new Object3D();
const SHIRTS = ['#c9c4b4', '#4a6a8a', '#a8503c', '#5c8a52', '#d2b04a', '#7a4a6a', '#2f3a44'].map((c) => new Color(c));

export class Vehicles {
  constructor(scene, vehicles) {
    this.vehicles = vehicles;
    const mat = () => new MeshLambertMaterial({ vertexColors: true });
    const geos = { car: carGeo(), bike: bikeGeo(), auto: autoGeo(), bus: busGeo() };
    this.meshes = {};
    this.idx = {};
    for (const t of Object.keys(geos)) {
      const list = vehicles.filter((v) => v.type === t);
      const m = new InstancedMesh(geos[t], mat(), Math.max(1, list.length));
      m.instanceMatrix.setUsage(DynamicDrawUsage);
      m.castShadow = true; m.frustumCulled = false;
      list.forEach((v, i) => { m.setColorAt(i, new Color(v.color)); this.idx[v.id] = i; });
      m.count = list.length;
      scene.add(m);
      this.meshes[t] = m;
    }
    const bikes = vehicles.filter((v) => v.type === 'bike');
    this.riders = new InstancedMesh(riderGeo(), mat(), Math.max(1, bikes.length));
    this.riders.instanceMatrix.setUsage(DynamicDrawUsage);
    this.riders.castShadow = true; this.riders.frustumCulled = false; this.riders.count = bikes.length;
    bikes.forEach((v, i) => this.riders.setColorAt(i, SHIRTS[i % SHIRTS.length]));
    scene.add(this.riders);

    const n = vehicles.length;
    this.lamps = new InstancedMesh(new BoxGeometry(0.1, 0.17, 0.3), new MeshBasicMaterial({ color: '#ffffff' }), n * 4);
    this.lamps.instanceMatrix.setUsage(DynamicDrawUsage); this.lamps.frustumCulled = false;
    vehicles.forEach((v, i) => LAMPS[v.type].forEach((l, k) => this.lamps.setColorAt(i * 4 + k, l[3] ? new Color(1, 0.12, 0.08) : new Color(1, 0.93, 0.72))));
    scene.add(this.lamps);

    const bg = new PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2);
    this.beams = new InstancedMesh(bg, new MeshBasicMaterial({ map: glowTexture(), color: '#ffe2a8', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), n);
    this.beams.instanceMatrix.setUsage(DynamicDrawUsage); this.beams.frustumCulled = false;
    scene.add(this.beams);
  }

  update(night) {
    const cnt = { car: 0, bike: 0, auto: 0, bus: 0 };
    let bi = 0;
    this.vehicles.forEach((v, i) => {
      const rot = -Math.atan2(v.hy, v.hx);
      const k = this.idx[v.id];
      dummy.position.set(v.x, 0.03, v.y); dummy.rotation.set(0, rot, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      this.meshes[v.type].setMatrixAt(k, dummy.matrix);
      if (v.type === 'bike') this.riders.setMatrixAt(bi++, dummy.matrix);
      const L = LAMPS[v.type];
      for (let j = 0; j < 4; j++) {
        const c = Math.cos(rot), s = Math.sin(rot);
        // local (x,z) -> world (rotation.y = rot)
        const wx = v.x + L[j][0] * c + L[j][2] * s, wz = v.y - L[j][0] * s + L[j][2] * c;
        dummy.position.set(wx, L[j][1] + 0.03, wz); dummy.rotation.set(0, rot, 0); dummy.updateMatrix();
        this.lamps.setMatrixAt(i * 4 + j, dummy.matrix);
      }
      const br = brakeAmt(v);
      for (let j = 0; j < 4; j++) if (L[j][3]) this.lamps.setColorAt(i * 4 + j, rearColor(br));
      const B = BEAM[v.type], c2 = Math.cos(rot), s2 = Math.sin(rot);
      const off = v.len / 2 + B[0] / 2 - 0.5;
      dummy.position.set(v.x + off * c2, 0.07, v.y - off * s2); dummy.rotation.set(0, rot, 0); dummy.scale.set(B[0], 1, B[1]); dummy.updateMatrix();
      this.beams.setMatrixAt(i, dummy.matrix);
      cnt[v.type]++;
    });
    for (const t of Object.keys(this.meshes)) this.meshes[t].instanceMatrix.needsUpdate = true;
    this.riders.instanceMatrix.needsUpdate = true;
    this.lamps.instanceMatrix.needsUpdate = true;
    if (this.lamps.instanceColor) this.lamps.instanceColor.needsUpdate = true;
    this.beams.instanceMatrix.needsUpdate = true;
    this.lamps.material.color.setScalar(0.4 + 0.6 * night);
    this.beams.material.opacity = 0.55 * night;
    this.beams.visible = night > 0.04;
  }
}
