// 蓮池水面：淺碧漸深、波光帶、岸邊微波——配蓮葉蓮花
import * as THREE from 'three';
import { toon } from '../core/engine.js';
import { POND } from './terrain.js';
import { seeded } from '../core/util.js';

export function createPond(scene) {
  const group = new THREE.Group();

  const geo = new THREE.CircleGeometry(POND.r + 1.2, 48);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      fogColor: { value: new THREE.Color(0xa8cbd4) },
      fogNear: { value: 55 },
      fogFar: { value: 170 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying float vFogDepth;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r = length(uv - 0.5) * 2.0;
        p.y += sin(uTime * 1.4 + r * 14.0) * 0.025 * (1.0 - r);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying float vFogDepth;
      uniform float uTime;
      uniform vec3 fogColor;
      uniform float fogNear;
      uniform float fogFar;
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c) * 2.0;
        vec3 shallow = vec3(0.55, 0.82, 0.78);
        vec3 deep = vec3(0.13, 0.42, 0.47);
        vec3 col = mix(deep, shallow, pow(clamp(r, 0.0, 1.0), 1.6));
        // 波光帶
        float band = sin(c.x * 40.0 + uTime * 1.3) * sin(c.y * 34.0 - uTime * 1.1);
        float sparkle = smoothstep(0.86, 1.0, band);
        col += vec3(1.0, 0.95, 0.75) * sparkle * 0.5 * (1.0 - r * 0.6);
        // 岸邊亮環
        col += vec3(0.9, 0.95, 0.9) * smoothstep(0.94, 1.0, r) * 0.12;
        float fogF = smoothstep(fogNear, fogFar, vFogDepth);
        col = mix(col, fogColor, fogF);
        gl_FragColor = vec4(col, 0.92);
      }`,
  });
  const water = new THREE.Mesh(geo, mat);
  water.position.set(POND.x, -0.42, POND.z);
  group.add(water);

  // 蓮葉與蓮花
  const rnd = seeded(12);
  const padMat = toon('#3f7d4e');
  const padGeo = new THREE.CircleGeometry(0.55, 10, 0.4, Math.PI * 1.85);
  padGeo.rotateX(-Math.PI / 2);
  const lotusMat = toon('#f0b7c8');
  const coreMat = toon('#f4d458');
  const pads = [];
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 1.5 + rnd() * (POND.r - 2.5);
    const pad = new THREE.Mesh(padGeo, padMat);
    const s = 0.7 + rnd() * 0.9;
    pad.scale.set(s, 1, s);
    pad.position.set(POND.x + Math.cos(a) * r, -0.36, POND.z + Math.sin(a) * r);
    pad.rotation.y = rnd() * Math.PI * 2;
    pad.userData.phase = rnd() * Math.PI * 2;
    group.add(pad);
    pads.push(pad);
    // 約三分之一的葉旁開花
    if (rnd() < 0.38) {
      const flower = new THREE.Group();
      for (let k = 0; k < 6; k++) {
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 5), lotusMat);
        const pa = (k / 6) * Math.PI * 2;
        petal.position.set(Math.cos(pa) * 0.1, 0.12, Math.sin(pa) * 0.1);
        petal.rotation.set(Math.cos(pa) * 0.6, 0, Math.sin(pa) * -0.6);
        flower.add(petal);
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), coreMat);
      core.position.y = 0.14;
      flower.add(core);
      flower.position.copy(pad.position);
      flower.position.y = -0.3;
      flower.position.x += 0.4;
      group.add(flower);
    }
  }

  scene.add(group);
  return {
    update(t) {
      mat.uniforms.uTime.value = t;
      for (const p of pads) p.position.y = -0.36 + Math.sin(t * 0.8 + p.userData.phase) * 0.02;
    },
  };
}
