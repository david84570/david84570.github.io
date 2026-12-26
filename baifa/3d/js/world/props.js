// 景物工廠：樹、竹、石、燈柱——低模色塊＋toon，統一氛圍
import * as THREE from 'three';
import { toon } from '../core/engine.js';
import { groundHeight, addSolid, pathDist, POND } from './terrain.js';
import { seeded } from '../core/util.js';

const M = {
  trunk: toon('#7a5a3e'),
  leafA: toon('#5c9c4e'),
  leafB: toon('#7cb45e'),
  leafC: toon('#4a8a52'),
  bamboo: toon('#7fae62'),
  bambooLeaf: toon('#8fc06e'),
  rock: toon('#95a096'),
  rockDark: toon('#7c877e'),
  post: toon('#5c4432'),
  paper: toon('#f5e6c8'),
};

export function makeTree(scale = 1, rnd = Math.random) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.26 * scale, 1.6 * scale, 6), M.trunk);
  trunk.position.y = 0.8 * scale;
  trunk.castShadow = true;
  g.add(trunk);
  const mats = [M.leafA, M.leafB, M.leafC];
  let y = 1.7 * scale;
  const blobs = 2 + Math.floor(rnd() * 2);
  for (let i = 0; i < blobs; i++) {
    const r = (1.25 - i * 0.3) * scale * (0.9 + rnd() * 0.25);
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mats[Math.floor(rnd() * 3)]);
    blob.position.set((rnd() - 0.5) * 0.5 * scale, y + r * 0.5, (rnd() - 0.5) * 0.5 * scale);
    blob.scale.y = 0.75;
    blob.castShadow = true;
    g.add(blob);
    y += r * 0.72;
  }
  return g;
}

export function makeBambooCluster(rnd = Math.random) {
  const g = new THREE.Group();
  const n = 4 + Math.floor(rnd() * 4);
  for (let i = 0; i < n; i++) {
    const h = 4.5 + rnd() * 2.5;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, h, 5), M.bamboo);
    stalk.position.set((rnd() - 0.5) * 1.6, h / 2, (rnd() - 0.5) * 1.6);
    stalk.rotation.z = (rnd() - 0.5) * 0.12;
    stalk.castShadow = true;
    g.add(stalk);
    for (let k = 0; k < 3; k++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.1, 4), M.bambooLeaf);
      leaf.position.set(stalk.position.x + (rnd() - 0.5) * 0.8, h * (0.65 + rnd() * 0.3), stalk.position.z + (rnd() - 0.5) * 0.8);
      leaf.rotation.set(rnd() * 0.8, rnd() * Math.PI, 2.2 + (rnd() - 0.5) * 0.5);
      g.add(leaf);
    }
  }
  return g;
}

export function makeRock(scale = 1, rnd = Math.random) {
  const rock = new THREE.Mesh(
    new THREE.IcosahedronGeometry(scale * (0.5 + rnd() * 0.4), 0),
    rnd() < 0.5 ? M.rock : M.rockDark
  );
  rock.scale.set(1, 0.6 + rnd() * 0.3, 0.8 + rnd() * 0.4);
  rock.rotation.y = rnd() * Math.PI;
  rock.castShadow = true;
  return rock;
}

/** 石燈籠路燈：柱＋燈室（暖光）＋頂 */
export function makeLantern() {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.5, 6), M.rockDark);
  post.position.y = 0.75;
  g.add(post);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.42), M.paper);
  box.position.y = 1.7;
  g.add(box);
  const glow = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.26, 0.3),
    new THREE.MeshBasicMaterial({ color: 0xffd98a })
  );
  glow.position.y = 1.7;
  g.add(glow);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.3, 4), M.rockDark);
  cap.position.y = 2.02;
  cap.rotation.y = Math.PI / 4;
  g.add(cap);
  g.userData.glow = glow;
  return g;
}

/** 依地形散佈樹、竹、石；避開路與池 */
export function scatterNature(scene) {
  const rnd = seeded(2026);
  const place = (obj, x, z, solidR) => {
    obj.position.set(x, groundHeight(x, z), z);
    scene.add(obj);
    if (solidR) addSolid(x, z, solidR);
  };

  let guard = 0;
  for (let i = 0; i < 26 && guard < 500; ) {
    guard++;
    const a = rnd() * Math.PI * 2;
    const r = 24 + rnd() * 42;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (pathDist(x, z) < 4 || groundHeight(x, z) > 4.5) continue;
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 5) continue;
    if (z < -24 && Math.abs(x) < 10) continue; // 村長家前留空
    place(makeTree(0.9 + rnd() * 0.9, rnd), x, z, 0.7);
    i++;
  }
  // 竹林：東北角成片
  for (let i = 0; i < 10; i++) {
    const x = 26 + rnd() * 22, z = -20 - rnd() * 20;
    if (pathDist(x, z) < 3.5) continue;
    place(makeBambooCluster(rnd), x, z, 1.0);
  }
  // 石
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 16 + rnd() * 50;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (pathDist(x, z) < 3) continue;
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 3) continue;
    place(makeRock(0.8 + rnd() * 1.6, rnd), x, z, 0.9);
  }
  // 路燈：沿南路與環道
  const lanternSpots = [
    [2.8, 36], [-2.8, 28], [2.8, 20], [-9, 9.5], [9, 9.5],
    [-12.5, -4], [12.5, -4], [2.8, -16], [-2.8, -22],
  ];
  const lanterns = [];
  for (const [x, z] of lanternSpots) {
    const l = makeLantern();
    place(l, x, z, 0.35);
    lanterns.push(l);
  }
  return lanterns;
}
