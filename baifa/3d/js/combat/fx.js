// 特效：命中幀粒子爆發、蓮瓣散落、掉落光柱、掌印——粒子在命中幀最亮
import * as THREE from 'three';

const pool = [];

function circleTex() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.6)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
let _tex = null;

export function createFx(scene) {
  if (!_tex) _tex = circleTex();
  const items = [];

  /** 命中爆發：粒子從命中點炸開 */
  function burst(pos, color = '#ffd97a', n = 20, speed = 5, gravity = -7, life = 0.55, size = 0.3) {
    const geo = new THREE.BufferGeometry();
    const posArr = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      posArr[i * 3] = pos.x; posArr[i * 3 + 1] = pos.y; posArr[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI - Math.PI / 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      vel[i * 3] = Math.cos(a) * Math.cos(b) * s;
      vel[i * 3 + 1] = Math.sin(b) * s + speed * 0.4;
      vel[i * 3 + 2] = Math.sin(a) * Math.cos(b) * s;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const mat = new THREE.PointsMaterial({
      size, map: _tex, color, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    items.push({ pts, vel, t: 0, life, gravity, kind: 'burst' });
  }

  /** 蓮瓣散落：慢飄、停留 1–2 秒 */
  function petals(pos, n = 12) {
    const geo = new THREE.BufferGeometry();
    const posArr = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      posArr[i * 3] = pos.x; posArr[i * 3 + 1] = pos.y + 0.3; posArr[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2;
      vel[i * 3] = Math.cos(a) * 1.4;
      vel[i * 3 + 1] = 1.5 + Math.random();
      vel[i * 3 + 2] = Math.sin(a) * 1.4;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.24, map: _tex, color: '#f3b9c6', transparent: true, depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    items.push({ pts, vel, t: 0, life: 1.7, gravity: -1.6, kind: 'petal' });
  }

  /** 掉落光柱：金色光束＋微粒上升，撿走後移除 */
  function beam(pos, color = '#ffd97a') {
    const geo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 10, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos.x, pos.y + 1.6, pos.z);
    scene.add(m);
    const h = { m, t: 0, kind: 'beam', remove: () => { scene.remove(m); geo.dispose(); mat.dispose(); h.dead = true; } };
    items.push(h);
    return h;
  }

  /** 墨色掌印：命中點短暫浮現的掌形面片 */
  function palmPrint(pos, facing, color = '#3a4448') {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath(); g.ellipse(32, 40, 15, 18, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.ellipse(14 + i * 9, 18 - Math.sin((i / 4) * Math.PI) * 6, 4, 9, (i - 2) * 0.12, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, color, transparent: true, opacity: 0.9, depthWrite: false,
    }));
    sp.position.copy(pos);
    sp.scale.set(1.1, 1.1, 1);
    scene.add(sp);
    items.push({ pts: sp, t: 0, life: 0.45, kind: 'sprite' });
  }

  /** 光點飛昇：降伏時怪化作光點上升 */
  function ascend(pos, color = '#ffe3a0', n = 30) {
    const geo = new THREE.BufferGeometry();
    const posArr = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      posArr[i * 3] = pos.x + (Math.random() - 0.5) * 0.9;
      posArr[i * 3 + 1] = pos.y + Math.random() * 1.2;
      posArr[i * 3 + 2] = pos.z + (Math.random() - 0.5) * 0.9;
      vel[i * 3] = (Math.random() - 0.5) * 0.5;
      vel[i * 3 + 1] = 1.6 + Math.random() * 1.6;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.28, map: _tex, color, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    items.push({ pts, vel, t: 0, life: 1.8, gravity: 0.4, kind: 'burst' });
  }

  function update(dt) {
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (it.dead) { items.splice(i, 1); continue; }
      it.t += dt;
      if (it.kind === 'beam') {
        it.m.rotation.y += dt * 1.5;
        it.m.material.opacity = 0.32 + Math.sin(it.t * 4) * 0.1;
        continue;
      }
      const fade = 1 - it.t / it.life;
      if (it.t >= it.life) {
        scene.remove(it.pts);
        if (it.pts.geometry) it.pts.geometry.dispose();
        if (it.pts.material) it.pts.material.dispose();
        items.splice(i, 1);
        continue;
      }
      if (it.kind === 'sprite') {
        it.pts.material.opacity = fade * 0.9;
        it.pts.scale.setScalar(1.1 + it.t * 1.6);
        continue;
      }
      const arr = it.pts.geometry.attributes.position.array;
      const n = arr.length / 3;
      for (let k = 0; k < n; k++) {
        arr[k * 3] += it.vel[k * 3] * dt;
        it.vel[k * 3 + 1] += it.gravity * dt;
        arr[k * 3 + 1] += it.vel[k * 3 + 1] * dt;
        arr[k * 3 + 2] += it.vel[k * 3 + 2] * dt;
      }
      it.pts.geometry.attributes.position.needsUpdate = true;
      it.pts.material.opacity = it.kind === 'petal' ? Math.min(1, fade * 2) : fade;
    }
  }

  // 特效總開關（驗收要能關特效單測動畫；關閉時全部 no-op）
  let fxOn = true;
  const offBeam = { remove() {} };
  return {
    setEnabled(v) { fxOn = v; },
    burst: (...a) => { if (fxOn) burst(...a); },
    petals: (...a) => { if (fxOn) petals(...a); },
    beam: (...a) => (fxOn ? beam(...a) : offBeam),
    palmPrint: (...a) => { if (fxOn) palmPrint(...a); },
    ascend: (...a) => { if (fxOn) ascend(...a); },
    update,
  };
}
