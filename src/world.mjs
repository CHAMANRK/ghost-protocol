// Static shehar ka 3D: zameen, sadkein, footpath, imaaratein, ped, lamps, signal poles, CCTV.
import {
  Mesh, PlaneGeometry, MeshLambertMaterial, MeshBasicMaterial, InstancedMesh, Object3D, Color,
  CylinderGeometry, BoxGeometry, IcosahedronGeometry, AdditiveBlending, DynamicDrawUsage, DoubleSide,
} from 'three';
import { GeoBuilder, rgb } from './geo.mjs';
import { facadeTextures, roadTexture, plainAsphalt, glowTexture, signTexture } from './textures.mjs';
import { RNG } from './rng.mjs';
import { N, P, R, S, HALF, HS, LANE, DIRS, CURB, leftOf } from './config.mjs';

const dummy = new Object3D();

function setInst(mesh, i, x, y, z, rotY = 0, sx = 1, sy = 1, sz = 1) {
  dummy.position.set(x, y, z); dummy.rotation.set(0, rotY, 0); dummy.scale.set(sx, sy, sz);
  dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
}

export function buildWorld(city, scene, aniso) {
  const W = {};
  const rng = new RNG(77);
  const fac = facadeTextures(aniso);

  // ---- zameen ----
  const ground = new Mesh(new PlaneGeometry(5000, 5000), new MeshLambertMaterial({ color: '#566a40' }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03; ground.receiveShadow = true;
  scene.add(ground);

  // ---- sadkein ----
  const roadGB = new GeoBuilder(), plainGB = new GeoBuilder(), markGB = new GeoBuilder();
  const roadY = 0.02, markY = 0.035;
  for (const A of city.inters) {
    // chauraahe ka square
    plainGB.quad([A.x - HALF, roadY, A.y - HALF], [A.x + HALF, roadY, A.y - HALF], [A.x + HALF, roadY, A.y + HALF], [A.x - HALF, roadY, A.y + HALF], [0, 1, 0], [1, 1, 1],
      [[0, 0], [2, 0], [2, 2], [0, 2]]);
    for (const d of [0, 1]) {
      if (!A.arms[d]) continue;
      const B = city.interAt(A.i + DIRS[d][0], A.j + DIRS[d][1]);
      const len = P - R, rep = Math.round(len / 9.5);
      if (d === 0) {
        const x0 = A.x + HALF, x1 = B.x - HALF;
        roadGB.quad([x0, roadY, A.y - HALF], [x1, roadY, A.y - HALF], [x1, roadY, A.y + HALF], [x0, roadY, A.y + HALF], [0, 1, 0], [1, 1, 1], [[0, 0], [0, rep], [1, rep], [1, 0]]);
      } else {
        const y0 = A.y + HALF, y1 = B.y - HALF;
        roadGB.quad([A.x - HALF, roadY, y0], [A.x - HALF, roadY, y1], [A.x + HALF, roadY, y1], [A.x + HALF, roadY, y0], [0, 1, 0], [1, 1, 1], [[0, 0], [0, rep], [1, rep], [1, 0]]);
      }
    }
    // zebra + stop line har arm pe
    for (let d = 0; d < 4; d++) {
      if (!A.arms[d]) continue;
      const u = DIRS[d], l = leftOf(d), w = [1, 1, 0.97];
      for (let k = -6; k <= 5; k++) {      // zebra: arm ke saath 7.5..10.5, sadak ke aar-paar
        const along0 = 7.6, along1 = 10.4, ac0 = k * 1.1 + 0.15, ac1 = k * 1.1 + 0.75;
        const P0 = [A.x + u[0] * along0 + l[0] * ac0, markY, A.y + u[1] * along0 + l[1] * ac0];
        const P1 = [A.x + u[0] * along1 + l[0] * ac0, markY, A.y + u[1] * along1 + l[1] * ac0];
        const P2 = [A.x + u[0] * along1 + l[0] * ac1, markY, A.y + u[1] * along1 + l[1] * ac1];
        const P3 = [A.x + u[0] * along0 + l[0] * ac1, markY, A.y + u[1] * along0 + l[1] * ac1];
        markGB.quad(P0, P1, P2, P3, [0, 1, 0], w, null);
      }
      // stop line (gaadi jo is arm se chauraahe me aati hai: disha -u)
      const sl = [A.x + u[0] * (HS - 0.25) , A.y + u[1] * (HS - 0.25)];
      const sl2 = [A.x + u[0] * (HS + 0.25), A.y + u[1] * (HS + 0.25)];
      const a0 = 0.3, a1 = LANE + 1.7, lh = leftOf((d + 2) % 4);   // aane wali gaadi ka baayan taraf
      markGB.quad([sl[0] + lh[0] * a0, markY, sl[1] + lh[1] * a0], [sl2[0] + lh[0] * a0, markY, sl2[1] + lh[1] * a0], [sl2[0] + lh[0] * a1, markY, sl2[1] + lh[1] * a1], [sl[0] + lh[0] * a1, markY, sl[1] + lh[1] * a1], [0, 1, 0], w, null);
    }
  }
  const roadMat = new MeshLambertMaterial({ map: roadTexture(aniso), vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const plainMat = new MeshLambertMaterial({ map: plainAsphalt(aniso), vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const markMat = new MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  for (const [gb, m] of [[roadGB, roadMat], [plainGB, plainMat], [markGB, markMat]]) {
    const mesh = new Mesh(gb.build(), m); mesh.receiveShadow = true; scene.add(mesh);
  }

  // ---- footpath (block) ----
  const walkGB = new GeoBuilder();
  const concrete = rgb('#a9a79f'), grass = rgb('#6f8f4a'), curbCol = rgb('#bdbbb2');
  for (const b of city.blocks.concat(city.ring)) {
    walkGB.box((b.x0 + b.x1) / 2, CURB / 2, (b.y0 + b.y1) / 2, b.x1 - b.x0, CURB, b.y1 - b.y0, concrete, { noBottom: true });
    if (b.grass) {
      const x0 = b.x0 + S, x1 = b.x1 - S, y0 = b.y0 + S, y1 = b.y1 - S;
      walkGB.quad([x0, CURB + 0.02, y1], [x1, CURB + 0.02, y1], [x1, CURB + 0.02, y0], [x0, CURB + 0.02, y0], [0, 1, 0], grass, null);
    }
    void curbCol;
  }
  const walk = new Mesh(walkGB.build(), new MeshLambertMaterial({ vertexColors: true }));
  walk.receiveShadow = true; scene.add(walk);

  // ---- imaaratein ----
  const wallsGB = new GeoBuilder(), roofGB = new GeoBuilder();
  const lotsAll = [];
  for (const b of city.blocks.concat(city.ring)) for (const lot of b.lots) lotsAll.push(lot);
  for (const lot of lotsAll) {
    const base = CURB, top = base + lot.h, { x0, y0, x1, y1 } = lot, w = x1 - x0, d = y1 - y0;
    const col = rgb(lot.color), U = (len) => len / 12.8, V = lot.h / 14.4;
    wallsGB.quad([x0, base, y1], [x1, base, y1], [x1, top, y1], [x0, top, y1], [0, 0, 1], col, [[0, 0], [U(w), 0], [U(w), V], [0, V]]);
    wallsGB.quad([x1, base, y0], [x0, base, y0], [x0, top, y0], [x1, top, y0], [0, 0, -1], col, [[0, 0], [U(w), 0], [U(w), V], [0, V]]);
    wallsGB.quad([x1, base, y1], [x1, base, y0], [x1, top, y0], [x1, top, y1], [1, 0, 0], col, [[0, 0], [U(d), 0], [U(d), V], [0, V]]);
    wallsGB.quad([x0, base, y0], [x0, base, y1], [x0, top, y1], [x0, top, y0], [-1, 0, 0], col, [[0, 0], [U(d), 0], [U(d), V], [0, V]]);
    const rc = rgb(lot.roof);
    roofGB.quad([x0, top, y1], [x1, top, y1], [x1, top, y0], [x0, top, y0], [0, 1, 0], rc, null);
    // chhat pe parapet + tanki / AC
    const pc = rgb('#cfcac0');
    roofGB.box((x0 + x1) / 2, top + 0.3, y0 + 0.15, w, 0.6, 0.3, pc);
    roofGB.box((x0 + x1) / 2, top + 0.3, y1 - 0.15, w, 0.6, 0.3, pc);
    roofGB.box(x0 + 0.15, top + 0.3, (y0 + y1) / 2, 0.3, 0.6, d, pc);
    roofGB.box(x1 - 0.15, top + 0.3, (y0 + y1) / 2, 0.3, 0.6, d, pc);
    if (w > 8 && d > 8) {
      if (rng.chance(0.7)) roofGB.cyl(x0 + w * rng.range(0.25, 0.75), top + 1.0, y0 + d * rng.range(0.25, 0.75), 0.9, 1.6, '#2f5f8a', 8);
      if (rng.chance(0.6)) roofGB.box(x0 + w * rng.range(0.2, 0.8), top + 0.6, y0 + d * rng.range(0.2, 0.8), 1.8, 1.0, 1.2, '#8a8f94');
    }
  }
  const facadeMat = new MeshLambertMaterial({ map: fac.map, vertexColors: true, emissive: new Color(0xffffff), emissiveMap: fac.emissive, emissiveIntensity: 0 });
  const walls = new Mesh(wallsGB.build(), facadeMat); walls.castShadow = true; walls.receiveShadow = true; scene.add(walls);
  const roofs = new Mesh(roofGB.build(), new MeshLambertMaterial({ vertexColors: true })); roofs.castShadow = true; roofs.receiveShadow = true; scene.add(roofs);
  W.facadeMat = facadeMat;

  // ---- landmark signs ----
  const SIGN = { police: ['POLICE STATION', '#1f3b66', '#f2f4f8'], bank: ['BANK', '#1f5a3e', '#f2f4f8'], home: ['GHAR', '#7a4a2a', '#f7ecd2'] };
  for (const lm of city.landmarks) {
    const [txt, bg, fg] = SIGN[lm.type];
    const wdt = lm.type === 'home' ? 7 : 15;
    const sign = new Mesh(new PlaneGeometry(wdt, wdt / 4), new MeshBasicMaterial({ map: signTexture(txt, bg, fg) }));
    sign.position.set(lm.x, lm.type === 'home' ? 4.2 : 5.2, lm.lot.y1 + 0.08);
    scene.add(sign);
  }

  // ---- ped ----
  const nTrees = city.trees.length;
  const canopy = new InstancedMesh(new IcosahedronGeometry(1.9, 0), new MeshLambertMaterial({ flatShading: true }), nTrees);
  const trunk = new InstancedMesh(new CylinderGeometry(0.16, 0.22, 2.6, 6), new MeshLambertMaterial({ color: '#5a4332' }), nTrees);
  const greens = ['#4f7a3c', '#5c8a45', '#6b9650', '#47703a', '#7a9a4e'].map((c) => new Color(c));
  city.trees.forEach((t, i) => {
    setInst(canopy, i, t.x, CURB + 3.6 * t.s, t.y, rng.range(0, 6), t.s, t.s * 0.95, t.s);
    canopy.setColorAt(i, greens[i % greens.length]);
    setInst(trunk, i, t.x, CURB + 1.3 * t.s, t.y, 0, t.s, t.s, t.s);
  });
  canopy.castShadow = true; trunk.castShadow = true;
  scene.add(canopy, trunk);

  // ---- street lamps ----
  const nl = city.lamps.length;
  const poles = new InstancedMesh(new CylinderGeometry(0.08, 0.11, 7, 6), new MeshLambertMaterial({ color: '#4a4f54' }), nl);
  const heads = new InstancedMesh(new BoxGeometry(1.5, 0.16, 0.4), new MeshBasicMaterial({ color: '#ffffff' }), nl);
  const glowTex = glowTexture();
  const glowGeo = new PlaneGeometry(15, 15); glowGeo.rotateX(-Math.PI / 2);
  const pools = new InstancedMesh(glowGeo, new MeshBasicMaterial({ map: glowTex, color: '#ffd9a0', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), nl);
  city.lamps.forEach((l, i) => {
    setInst(poles, i, l.x, CURB + 3.5, l.y);
    setInst(heads, i, l.x + l.ox * 0.7, CURB + 7.05, l.y + l.oy * 0.7, -Math.atan2(l.oy, l.ox));
    setInst(pools, i, l.x + l.ox * 3.0, CURB + 0.06, l.y + l.oy * 3.0);
  });
  poles.castShadow = true;
  scene.add(poles, heads, pools);
  W.lampHeads = heads; W.lampPools = pools;
  for (const m of [heads, pools]) m.frustumCulled = false;

  // ---- traffic signals ----
  const sigPos = [];
  for (const I of city.inters) for (let d = 0; d < 4; d++) {
    const pi = I.i - DIRS[d][0], pj = I.j - DIRS[d][1];
    if (!city.has(pi, pj)) continue;
    const u = DIRS[d], l = leftOf(d);
    sigPos.push({ inter: I.id, d, x: I.x - u[0] * (HS + 0.9) + l[0] * (HALF + 1.0), y: I.y - u[1] * (HS + 0.9) + l[1] * (HALF + 1.0), ux: u[0], uy: u[1] });
  }
  const sp = new InstancedMesh(new CylinderGeometry(0.09, 0.12, 5.6, 6), new MeshLambertMaterial({ color: '#3d4247' }), sigPos.length);
  const sh = new InstancedMesh(new BoxGeometry(0.42, 1.3, 0.42), new MeshLambertMaterial({ color: '#202428' }), sigPos.length);
  const lampGeo = new BoxGeometry(0.1, 0.3, 0.3);
  const sl = new InstancedMesh(lampGeo, new MeshBasicMaterial({ color: '#ffffff' }), sigPos.length * 3);
  sl.instanceMatrix.setUsage(DynamicDrawUsage);
  const slIndex = {};
  sigPos.forEach((s, i) => {
    const rot = -Math.atan2(s.uy, s.ux);
    setInst(sp, i, s.x, CURB + 2.8, s.y);
    setInst(sh, i, s.x, CURB + 5.2, s.y, rot);
    for (let k = 0; k < 3; k++) setInst(sl, i * 3 + k, s.x - s.ux * 0.24, CURB + 5.55 - k * 0.38, s.y - s.uy * 0.24, rot);
    slIndex[s.inter * 4 + s.d] = i;
  });
  sp.castShadow = true;
  scene.add(sp, sh, sl);
  const LAMPC = {
    red: [new Color(0.22, 0.04, 0.04), new Color(1, 0.12, 0.1)],
    yellow: [new Color(0.22, 0.17, 0.03), new Color(1, 0.78, 0.1)],
    green: [new Color(0.03, 0.18, 0.07), new Color(0.12, 1, 0.38)],
  };
  const lastSig = new Map();
  for (let i = 0; i < sigPos.length * 3; i++) sl.setColorAt(i, LAMPC.red[0]);
  W.updateSignals = (signals) => {
    let dirty = false;
    for (const s of sigPos) {
      const st = signals[s.inter].state(s.d);
      const key = s.inter * 4 + s.d;
      if (lastSig.get(key) === st) continue;
      lastSig.set(key, st); dirty = true;
      const i = slIndex[key] * 3;
      sl.setColorAt(i, st === 'red' ? LAMPC.red[1] : LAMPC.red[0]);
      sl.setColorAt(i + 1, st === 'yellow' ? LAMPC.yellow[1] : LAMPC.yellow[0]);
      sl.setColorAt(i + 2, st === 'green' ? LAMPC.green[1] : LAMPC.green[0]);
    }
    if (dirty) sl.instanceColor.needsUpdate = true;
  };

  // ---- CCTV (har chauraahe pe ek) ----
  const cp = new InstancedMesh(new CylinderGeometry(0.08, 0.1, 6.4, 6), new MeshLambertMaterial({ color: '#555b61' }), city.inters.length);
  const cc = new InstancedMesh(new BoxGeometry(0.7, 0.3, 0.3), new MeshLambertMaterial({ color: '#d7d9db' }), city.inters.length);
  city.inters.forEach((I, i) => {
    const px = I.x + 10.6, py = I.y + 10.6;
    setInst(cp, i, px, CURB + 3.2, py);
    setInst(cc, i, px - 0.3, CURB + 6.5, py - 0.3, -Math.atan2(-1, -1));
  });
  scene.add(cp, cc);
  W.cctv = city.inters.map((I) => ({ inter: I.id, x: I.x + 10.6, y: I.y + 10.6 }));

  W.solids = city.solids;
  return W;
}
