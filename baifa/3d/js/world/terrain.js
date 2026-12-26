// 地形：解析高度場（村中平地、外圈丘陵）、金磚路頂點上色、碰撞、草叢
import * as THREE from 'three';
import { toonRamp } from '../core/engine.js';
import { clamp, seeded } from '../core/util.js';

export const POND = { x: 0, z: 0, r: 9.5 };
export const BRIDGE = { halfW: 2.3, halfL: 11.5 }; // 東西向拱橋

const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** 拱橋面高度；不在橋上回 null */
export function bridgeDeck(x, z) {
  if (Math.abs(z - POND.z) > BRIDGE.halfW || Math.abs(x - POND.x) > BRIDGE.halfL) return null;
  const t = (x - POND.x) / BRIDGE.halfL;
  return 0.15 + 1.05 * Math.cos(t * Math.PI / 2);
}

/** 地表高度（不含橋） */
export function groundHeight(x, z) {
  const d = Math.hypot(x, z);
  // 丘陵起伏，村中心壓平
  const hill =
    2.0 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05 - 0.7) +
    1.4 * Math.sin((x + z) * 0.03 + 0.5) +
    0.7 * Math.sin(x * 0.11) * Math.sin(z * 0.09);
  const flat = smooth(34, 68, d);
  let h = hill * flat;
  // 外圈往上揚（圍出山谷感）
  h += smooth(62, 120, d) * 9;
  // 北方初光塔的山丘
  const dTower = Math.hypot(x - 0, z + 100);
  h += (1 - smooth(0, 46, dTower)) * 7;
  // 蓮池凹陷
  const dp = Math.hypot(x - POND.x, z - POND.z);
  h -= (1 - smooth(POND.r - 2, POND.r + 3.5, dp)) * 1.7;
  return h;
}

/** 行走高度（含橋面） */
export function walkHeight(x, z) {
  const deck = bridgeDeck(x, z);
  if (deck !== null) {
    const dp = Math.hypot(x - POND.x, z - POND.z);
    if (dp < POND.r + 2) return deck;
  }
  return groundHeight(x, z);
}

// ── 金磚路 ────────────────────────────────────────
// 路網：南門→池南、繞池環道、池北→村長家、東西支路
const PATH_SEGS = [
  [[0, 46], [0, 13.5]],
  [[0, -13.5], [0, -27]],
  [[9, 9], [21, 11.5]],
  [[-9, 9], [-21, 11.5]],
  [[-9.5, -8.5], [-19, -14.5]],
  [[9.5, -8.5], [17, -12.5]],
];
const RING_R = 12.2;

function segDist(x, z, [a, b]) {
  const [ax, az] = a, [bx, bz] = b;
  const dx = bx - ax, dz = bz - az;
  const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - (ax + dx * t), z - (az + dz * t));
}

export function pathDist(x, z) {
  let m = Math.abs(Math.hypot(x - POND.x, z - POND.z) - RING_R); // 環道
  for (const s of PATH_SEGS) m = Math.min(m, segDist(x, z, s));
  return m;
}

// ── 碰撞 ────────────────────────────────────────
const solids = []; // {x, z, r}
export function addSolid(x, z, r) { solids.push({ x, z, r }); }

/** 把目標點推出障礙與蓮池（橋上除外），並限制活動範圍 */
export function resolveMove(x, z) {
  let nx = x, nz = z;
  // 蓮池擋水（橋上可走）
  if (bridgeDeck(nx, nz) === null) {
    const dp = Math.hypot(nx - POND.x, nz - POND.z);
    const rim = POND.r - 0.4;
    if (dp < rim) {
      const k = rim / (dp || 0.001);
      nx = POND.x + (nx - POND.x) * k;
      nz = POND.z + (nz - POND.z) * k;
    }
  }
  for (const s of solids) {
    const dx = nx - s.x, dz = nz - s.z;
    const d = Math.hypot(dx, dz);
    if (d < s.r) {
      const k = s.r / (d || 0.001);
      nx = s.x + dx * k;
      nz = s.z + dz * k;
    }
  }
  // 遊玩邊界
  const d = Math.hypot(nx, nz);
  if (d > 72) { const k = 72 / d; nx *= k; nz *= k; }
  return [nx, nz];
}

// ── 地面網格 ────────────────────────────────────
const C_GRASS = new THREE.Color('#79a858');
const C_GRASS2 = new THREE.Color('#5f9150');
const C_DRY = new THREE.Color('#a8b269');
const C_PATH = new THREE.Color('#d9b36a');
const C_PATH2 = new THREE.Color('#c49a4e');
const C_SAND = new THREE.Color('#cbb98a');
const C_ROCK = new THREE.Color('#8e9a8a');

export function createGround(scene) {
  const size = 300, seg = 150;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const rnd = seeded(7);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = groundHeight(x, z);
    pos.setY(i, h);
    // 底色：兩種草綠斑駁＋高處偏岩
    const n = Math.sin(x * 0.23 + z * 0.31) * 0.5 + 0.5;
    c.copy(C_GRASS).lerp(C_GRASS2, n * 0.9 + rnd() * 0.1);
    if (h > 5) c.lerp(C_ROCK, smooth(5, 12, h) * 0.8);
    else if (h > 2.2) c.lerp(C_DRY, smooth(2.2, 5, h) * 0.5);
    // 池岸沙色
    const dp = Math.hypot(x - POND.x, z - POND.z);
    if (dp < POND.r + 3) c.lerp(C_SAND, 1 - smooth(POND.r - 1, POND.r + 3, dp));
    // 金磚路
    const pd = pathDist(x, z);
    if (pd < 2.4) {
      const brick = (Math.floor(x * 1.4) + Math.floor(z * 1.4)) % 2 === 0 ? C_PATH : C_PATH2;
      c.lerp(brick, 1 - smooth(1.5, 2.4, pd));
    }
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp() });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'ground';
  scene.add(mesh);
  return mesh;
}

// ── 草叢（instanced 交叉面片，頂點風搖） ─────────────
export function createGrass(scene) {
  const blade = new THREE.PlaneGeometry(0.16, 0.55);
  // 收尖成草葉形
  {
    const pos = blade.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0.2) pos.setX(i, pos.getX(i) * 0.1);
    }
  }
  blade.translate(0, 0.26, 0);

  const mat = new THREE.MeshToonMaterial({
    color: '#86b45e',
    gradientMap: toonRamp(),
    side: THREE.DoubleSide,
    transparent: false,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = { value: 0 };
    mat.userData.sh = sh;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float sway = sin(uTime * 1.6 + float(gl_InstanceID) * 1.7) * 0.09 * position.y;
       transformed.x += sway; transformed.z += sway * 0.6;`
    );
  };

  const COUNT = 900;
  const mesh = new THREE.InstancedMesh(blade, mat, COUNT * 2);
  mesh.castShadow = false; mesh.receiveShadow = false;
  const rnd = seeded(42);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let idx = 0;
  let guard = 0;
  for (let i = 0; i < COUNT && guard < COUNT * 20; ) {
    guard++;
    const a = rnd() * Math.PI * 2;
    const r = 14 + rnd() * rnd() * 52;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = groundHeight(x, z);
    if (h > 3.5 || pathDist(x, z) < 2.8) continue;
    const dp = Math.hypot(x - POND.x, z - POND.z);
    if (dp < POND.r + 2.5) continue;
    const sc = 0.8 + rnd() * 0.8;
    for (let k = 0; k < 2; k++) {
      p.set(x + (rnd() - 0.5) * 0.3, h - 0.02, z + (rnd() - 0.5) * 0.3);
      q.setFromAxisAngle(up, rnd() * Math.PI);
      s.set(sc, sc * (0.8 + rnd() * 0.6), sc);
      m.compose(p, q, s);
      mesh.setMatrixAt(idx++, m);
    }
    i++;
  }
  mesh.count = idx;
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  return {
    update(t) { if (mat.userData.sh) mat.userData.sh.uniforms.uTime.value = t; },
  };
}
