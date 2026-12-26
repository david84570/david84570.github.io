// 引擎核心：渲染器、場景、光照、霧
import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

export const QUALITY_KEY = 'baifa3d-quality';

export function createEngine() {
  const canvas = document.getElementById('gl');
  const lowQ = localStorage.getItem(QUALITY_KEY) === 'low';

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowQ,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowQ ? 1.2 : 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !lowQ;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd4e8);
  scene.fog = new THREE.Fog(0xa8cbd4, 55, 170);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  camera.position.set(0, 4, 8);

  // 光照：半球天光（天青→草暖）＋午後暖金主光
  const hemi = new THREE.HemisphereLight(0xcfe8f0, 0x8a9a62, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe3b0, 2.0);
  sun.position.set(-38, 52, 26);
  if (!lowQ) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 160;
    const s = 55;
    sun.shadow.camera.left = -s; sun.shadow.camera.right = s;
    sun.shadow.camera.top = s; sun.shadow.camera.bottom = -s;
    sun.shadow.bias = -0.0015;
    sun.shadow.normalBias = 0.02;
  }
  scene.add(sun);
  scene.add(sun.target);

  const outline = new OutlineEffect(renderer, {
    defaultThickness: 0.0028,
    defaultColor: [0.09, 0.15, 0.16],
    defaultAlpha: 0.9,
  });

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function render() {
    // 陰影相機跟著玩家走，影子永遠在身邊範圍內
    outline.render(scene, camera);
  }

  function followShadow(target) {
    sun.position.set(target.x - 38, 52, target.z + 26);
    sun.target.position.set(target.x, 0, target.z);
  }

  return { renderer, scene, camera, sun, outline, render, resize, followShadow, lowQ };
}

// 共用 toon 材質工廠：三階色階，全專案同一條 ramp
let _ramp = null;
export function toonRamp() {
  if (_ramp) return _ramp;
  const c = document.createElement('canvas');
  c.width = 4; c.height = 1;
  const g = c.getContext('2d');
  // 暗部帶青、亮部帶暖 —— 統一全場氛圍
  g.fillStyle = '#5e7577'; g.fillRect(0, 0, 1, 1);
  g.fillStyle = '#9fb3a6'; g.fillRect(1, 0, 1, 1);
  g.fillStyle = '#e6e3cf'; g.fillRect(2, 0, 2, 1);
  _ramp = new THREE.CanvasTexture(c);
  _ramp.minFilter = THREE.NearestFilter;
  _ramp.magFilter = THREE.NearestFilter;
  _ramp.colorSpace = THREE.NoColorSpace;
  return _ramp;
}

export function toon(color, opts = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), ...opts });
  return m;
}
