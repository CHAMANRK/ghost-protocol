// Insaan: low-poly log (instanced, 7 hisse + contact shadow blob) + player ka apna model. Walk bob + idle breathing.
import {
  InstancedMesh, MeshLambertMaterial, MeshBasicMaterial, PlaneGeometry, Mesh, Group, Matrix4, Quaternion, Vector3, Color, DynamicDrawUsage,
} from 'three';
import { GeoBuilder } from './geo.mjs';
import { groundH } from './city.mjs';
import { shadowBlobTexture } from './textures.mjs';

const SKIN = ['#f0c8a4', '#dfab81', '#c58a5c', '#a56a42', '#7a4a2c'];
const SHIRT = ['#d9d4c7', '#2f4858', '#b5523b', '#6a8f5a', '#c9a227', '#3b5b8c', '#8c4a6b', '#e8e2d0', '#4a4a4a', '#a14b3a', '#5b8c85', '#c97b3a'];
const PANTS = ['#2b2f3a', '#3e3a36', '#5b6b7a', '#1f2a44', '#6b5b4a', '#4a4f45'];
const HAIR = ['#1b1512', '#2b1d14', '#3d2b1f', '#707070'];

function part(w, h, d, cy, color = '#ffffff') { const g = new GeoBuilder(); g.box(0, cy, 0, w, h, d, color); return g.build(); }
const GEO = () => ({
  torso: part(0.5, 0.62, 0.3, 1.13),
  head: part(0.24, 0.26, 0.24, 1.58),
  hair: part(0.27, 0.1, 0.27, 1.72),
  leg: part(0.2, 0.8, 0.22, -0.4),
  arm: part(0.13, 0.6, 0.13, -0.3),
});

let _shadowTex = null;
function getShadowTex() { if (!_shadowTex) _shadowTex = shadowBlobTexture(); return _shadowTex; }

const Z = new Vector3(0, 0, 1);
const _m = new Matrix4(), _base = new Matrix4(), _q = new Quaternion(), _qy = new Quaternion(), _v = new Vector3(), _one = new Vector3(1, 1, 1), _s = new Vector3();
const _zero = new Matrix4().makeScale(0, 0, 0);
const _identQ = new Quaternion();
const Y = new Vector3(0, 1, 0);

export class Humans {
  constructor(scene, peds) {
    this.peds = peds;
    this._t = 0;
    const g = GEO();
    const mk = (geo) => { const m = new InstancedMesh(geo, new MeshLambertMaterial({ vertexColors: true }), peds.length); m.instanceMatrix.setUsage(DynamicDrawUsage); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; };
    this.m = { torso: mk(g.torso), head: mk(g.head), hair: mk(g.hair), legL: mk(g.leg), legR: mk(g.leg), armL: mk(g.arm), armR: mk(g.arm) };
    peds.forEach((p, i) => {
      const L = p.look, shirt = new Color(SHIRT[L.shirt]), skin = new Color(SKIN[L.skin]), pants = new Color(PANTS[L.pants]), hair = new Color(HAIR[L.hair]);
      this.m.torso.setColorAt(i, shirt); this.m.head.setColorAt(i, skin); this.m.hair.setColorAt(i, hair);
      this.m.legL.setColorAt(i, pants); this.m.legR.setColorAt(i, pants);
      this.m.armL.setColorAt(i, L.shirt % 3 === 0 ? skin : shirt); this.m.armR.setColorAt(i, L.shirt % 3 === 0 ? skin : shirt);
    });
    const sg = new PlaneGeometry(0.95, 0.95); sg.rotateX(-Math.PI / 2);
    this.shadows = new InstancedMesh(sg, new MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), peds.length);
    this.shadows.instanceMatrix.setUsage(DynamicDrawUsage);
    this.shadows.frustumCulled = false;
    scene.add(this.shadows);
  }

  _put(mesh, i, lx, ly, lz, ang) {
    _q.setFromAxisAngle(Z, ang); _v.set(lx, ly, lz);
    _m.compose(_v, _q, _one); _m.premultiply(_base); mesh.setMatrixAt(i, _m);
  }

  update(dt = 0.016) {
    this._t += dt;
    const m = this.m;
    this.peds.forEach((p, i) => {
      if (p.st === 'inside') {
        for (const k in m) m[k].setMatrixAt(i, _zero);
        this.shadows.setMatrixAt(i, _zero);
        return;
      }
      const gy = groundH(p.x, p.y);
      const sw = p.moving ? Math.sin(p.phase) * 0.7 : 0;
      const bob = p.moving ? Math.abs(Math.sin(p.phase)) * 0.045 : Math.sin(this._t * 2.2 + p.id) * 0.012;
      _qy.setFromAxisAngle(Y, -Math.atan2(p.hy, p.hx));
      _s.set(p.look.h, p.look.h, p.look.h);
      _base.compose(_v.set(p.x, gy, p.y), _qy, _s);
      this._put(m.torso, i, 0, bob, 0, 0); this._put(m.head, i, 0, bob, 0, 0); this._put(m.hair, i, 0, bob, 0, 0);
      this._put(m.legL, i, 0, 0.82, 0.12, sw); this._put(m.legR, i, 0, 0.82, -0.12, -sw);
      this._put(m.armL, i, 0, 1.4 + bob, 0.32, -sw * 0.8); this._put(m.armR, i, 0, 1.4 + bob, -0.32, sw * 0.8);
      _m.compose(_v.set(p.x, gy + 0.03, p.y), _identQ, _s);
      this.shadows.setMatrixAt(i, _m);
    });
    for (const k in m) { m[k].instanceMatrix.needsUpdate = true; if (m[k].instanceColor) m[k].instanceColor.needsUpdate = true; }
    this.shadows.instanceMatrix.needsUpdate = true;
  }
}

// Player: alag Group (non-instanced), taaki camera/animation aasan rahe.
export class PlayerModel {
  constructor(scene) {
    const g = GEO();
    const mat = (c) => new MeshLambertMaterial({ color: c });
    const root = new Group();
    const upper = new Group();
    root.add(upper);
    const add = (geo, color, parent, x = 0, y = 0, z = 0) => { const me = new Mesh(geo, mat(color)); me.castShadow = true; me.position.set(x, y, z); parent.add(me); return me; };
    add(g.torso, '#2e4a3f', upper); add(g.head, '#c58a5c', upper); add(g.hair, '#15110e', upper);
    // peeth pe chhota laptop bag (hacker!)
    add(part(0.18, 0.4, 0.34, 1.15), '#23282c', upper, -0.2, 0, 0);
    this.armL = new Group(); this.armL.position.set(0, 1.4, 0.32); upper.add(this.armL); add(g.arm, '#2e4a3f', this.armL);
    this.armR = new Group(); this.armR.position.set(0, 1.4, -0.32); upper.add(this.armR); add(g.arm, '#2e4a3f', this.armR);
    this.legL = new Group(); this.legL.position.set(0, 0.82, 0.12); root.add(this.legL); add(g.leg, '#1d2228', this.legL);
    this.legR = new Group(); this.legR.position.set(0, 0.82, -0.12); root.add(this.legR); add(g.leg, '#1d2228', this.legR);
    // pairon ke neeche contact shadow blob
    const sg = new PlaneGeometry(1.05, 1.05); sg.rotateX(-Math.PI / 2);
    const shadow = new Mesh(sg, new MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    shadow.position.y = 0.03;
    root.add(shadow);
    root.scale.setScalar(1.05);
    this.root = root; this.upper = upper; this.phase = 0; this._t = 0;
    scene.add(root);
  }
  update(x, y, z, yaw, speed, dt) {
    this._t += dt;
    this.root.position.set(x, z, y);
    this.root.rotation.y = yaw;
    const moving = speed > 0.2;
    this.phase += dt * speed * 3.4;
    const sw = moving ? Math.sin(this.phase) * Math.min(0.9, 0.35 + speed * 0.09) : 0;
    this.upper.position.y = moving ? Math.abs(Math.sin(this.phase)) * (speed > 4 ? 0.06 : 0.035) : Math.sin(this._t * 2.3) * 0.012;
    this.legL.rotation.z = sw; this.legR.rotation.z = -sw;
    this.armL.rotation.z = -sw * 0.9; this.armR.rotation.z = sw * 0.9;
  }
}
