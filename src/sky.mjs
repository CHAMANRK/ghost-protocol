import { SHADOW_MAP } from './config.mjs';
// Aasmaan, roshni, din-raat. update(hour) se sab badalta hai.
import {
  Color, HemisphereLight, DirectionalLight, Fog, Mesh, SphereGeometry, MeshBasicMaterial, Points, BufferGeometry,
  Float32BufferAttribute, PointsMaterial, Vector3,
} from 'three';
import { RNG } from './rng.mjs';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const SKY_DAY = new Color('#8dbbe6'), SKY_DUSK = new Color('#f09a6a'), SKY_NIGHT = new Color('#060a14');
const GROUND_DAY = new Color('#5a5a48'), GROUND_NIGHT = new Color('#10141c');
const SUN_DAY = new Color('#fff4e0'), SUN_LOW = new Color('#ffb070');

export class Sky {
  constructor(scene) {
    this.scene = scene;
    scene.background = new Color(SKY_DAY);
    scene.fog = new Fog(SKY_DAY.clone(), 80, 520);
    this.hemi = new HemisphereLight(0xffffff, 0x444444, 1);
    this.sun = new DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
    const c = this.sun.shadow.camera; c.left = -75; c.right = 75; c.top = 75; c.bottom = -75; c.near = 10; c.far = 800;
    this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.6;
    this.moon = new DirectionalLight(0x8fa6ff, 0);
    scene.add(this.hemi, this.sun, this.sun.target, this.moon);

    this.sunDisc = new Mesh(new SphereGeometry(16, 12, 8), new MeshBasicMaterial({ color: '#fff2c8', fog: false }));
    this.moonDisc = new Mesh(new SphereGeometry(11, 12, 8), new MeshBasicMaterial({ color: '#e4ecff', fog: false }));
    scene.add(this.sunDisc, this.moonDisc);

    const rng = new RNG(3), pos = [];
    for (let i = 0; i < 700; i++) {
      const a = rng.range(0, Math.PI * 2), e = Math.acos(rng.range(0.02, 1));
      pos.push(Math.sin(e) * Math.cos(a) * 1000, Math.cos(e) * 1000, Math.sin(e) * Math.sin(a) * 1000);
    }
    const sg = new BufferGeometry(); sg.setAttribute('position', new Float32BufferAttribute(pos, 3));
    this.stars = new Points(sg, new PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    this.stars.frustumCulled = false;
    scene.add(this.stars);
    this._tmp = new Color(); this.dir = new Vector3(); this.night = 0; this.day = 1;
  }

  // hour 0..24, focus = player position (shadow camera isse chalta hai)
  update(hour, focus, camPos) {
    const ang = ((hour - 6) / 24) * Math.PI * 2;
    const e = Math.sin(ang);
    this.dir.set(Math.cos(ang), e, -0.38).normalize();
    const day = smooth(-0.1, 0.3, e);
    const night = 1 - smooth(-0.14, 0.14, e);
    const dusk = Math.max(0, 1 - Math.abs(e - 0.02) / 0.26);
    this.day = day; this.night = night;

    const sky = this._tmp.copy(SKY_NIGHT).lerp(SKY_DAY, day).lerp(SKY_DUSK, dusk * 0.75);
    this.scene.background.copy(sky); this.scene.fog.color.copy(sky);
    this.scene.fog.far = 420 + 140 * day;

    this.hemi.color.copy(sky).lerp(new Color(0xffffff), 0.35 * day);
    this.hemi.groundColor.copy(GROUND_NIGHT).lerp(GROUND_DAY, day);
    this.hemi.intensity = 0.28 + 1.05 * day;

    this.sun.position.copy(focus).addScaledVector(this.dir, 300);
    this.sun.target.position.copy(focus);
    this.sun.color.copy(SUN_LOW).lerp(SUN_DAY, smooth(0, 0.5, e));
    this.sun.intensity = 3.4 * smooth(-0.02, 0.22, e);
    this.sun.castShadow = e > 0.0;
    this.moon.position.copy(focus).addScaledVector(this.dir, -300);
    this.moon.target.position.copy(focus);
    this.moon.intensity = 0.55 * night;

    this.sunDisc.position.copy(camPos).addScaledVector(this.dir, 720);
    this.moonDisc.position.copy(camPos).addScaledVector(this.dir, -720);
    this.sunDisc.visible = e > -0.1; this.moonDisc.visible = e < 0.1;
    this.stars.position.copy(camPos);
    this.stars.material.opacity = Math.max(0, night * 1.2 - 0.2);
    return { day, night };
  }
}
