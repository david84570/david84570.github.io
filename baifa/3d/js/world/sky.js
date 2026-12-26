// 天空：漸層天穹＋太陽光暈、飄雲、蓮瓣——原神式氛圍，佛教色調（天青→暖金）
import * as THREE from 'three';
import { seeded } from '../core/util.js';
import { POND } from './terrain.js';

export function createSky(scene, sunDir) {
  const group = new THREE.Group();

  // 天穹：垂直漸層＋太陽暈
  const domeGeo = new THREE.SphereGeometry(330, 24, 12);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSun: { value: sunDir.clone().normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uSun;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 zenith = vec3(0.42, 0.70, 0.84);
        vec3 horizon = vec3(0.98, 0.90, 0.74);
        vec3 col = mix(horizon, zenith, pow(h, 0.55));
        float s = clamp(dot(vDir, uSun), 0.0, 1.0);
        col += vec3(1.0, 0.85, 0.55) * pow(s, 220.0) * 1.2;  // 日輪
        col += vec3(1.0, 0.80, 0.45) * pow(s, 10.0) * 0.22;  // 大範圍暖暈
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  group.add(new THREE.Mesh(domeGeo, domeMat));

  // 雲：柔邊圓斑 canvas 貼圖的 billboard
  const cloudTex = makeCloudTexture();
  const clouds = [];
  const rnd = seeded(99);
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.SpriteMaterial({
      map: cloudTex, transparent: true, depthWrite: false, fog: false,
      opacity: 0.55 + rnd() * 0.3,
    });
    const sp = new THREE.Sprite(mat);
    const a = rnd() * Math.PI * 2, r = 120 + rnd() * 130;
    sp.position.set(Math.cos(a) * r, 46 + rnd() * 42, Math.sin(a) * r);
    const s = 55 + rnd() * 70;
    sp.scale.set(s, s * (0.32 + rnd() * 0.12), 1);
    sp.userData.speed = 0.6 + rnd() * 0.8;
    group.add(sp);
    clouds.push(sp);
  }

  // 蓮瓣：池邊飄落的粒子
  const PETALS = 110;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(PETALS * 3);
  const pPhase = new Float32Array(PETALS);
  const rnd2 = seeded(31);
  for (let i = 0; i < PETALS; i++) {
    respawnPetal(pPos, i, rnd2);
    pPhase[i] = rnd2() * Math.PI * 2;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.26, map: makePetalTexture(), transparent: true,
    depthWrite: false, color: 0xf3b9c6, sizeAttenuation: true,
  });
  const petals = new THREE.Points(pGeo, pMat);
  group.add(petals);

  scene.add(group);

  function update(t, dt) {
    for (const c of clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 260) c.position.x = -260;
    }
    const arr = pGeo.attributes.position.array;
    for (let i = 0; i < PETALS; i++) {
      const j = i * 3;
      arr[j] += Math.sin(t * 0.9 + pPhase[i]) * dt * 0.7;
      arr[j + 1] -= dt * (0.45 + 0.2 * Math.sin(pPhase[i]));
      arr[j + 2] += Math.cos(t * 0.7 + pPhase[i]) * dt * 0.5;
      if (arr[j + 1] < 0.1) respawnPetalAt(arr, j, pPhase, i);
    }
    pGeo.attributes.position.needsUpdate = true;
  }

  return { update };
}

function respawnPetal(arr, i, rnd) {
  const a = rnd() * Math.PI * 2, r = rnd() * 22;
  arr[i * 3] = POND.x + Math.cos(a) * r;
  arr[i * 3 + 1] = 2 + rnd() * 7;
  arr[i * 3 + 2] = POND.z + Math.sin(a) * r;
}
function respawnPetalAt(arr, j, phase, i) {
  const a = Math.random() * Math.PI * 2, r = Math.random() * 22;
  arr[j] = POND.x + Math.cos(a) * r;
  arr[j + 1] = 5 + Math.random() * 5;
  arr[j + 2] = POND.z + Math.sin(a) * r;
  phase[i] = Math.random() * Math.PI * 2;
}

function makeCloudTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const blob = (x, y, r) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,252,246,0.9)');
    gr.addColorStop(0.7, 'rgba(255,250,240,0.35)');
    gr.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  blob(90, 70, 55); blob(140, 60, 48); blob(180, 75, 38); blob(60, 80, 35);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePetalTexture() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,214,224,0.95)';
  g.beginPath();
  g.ellipse(16, 16, 6, 11, 0.6, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
