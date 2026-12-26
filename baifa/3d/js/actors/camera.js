// 第三人稱鏡頭：拖曳環繞、滾輪縮放、地形避讓、命中震動／絕學運鏡
import * as THREE from 'three';
import { walkHeight } from '../world/terrain.js';
import { clamp, damp } from '../core/util.js';

export function createFollowCamera(camera, player) {
  let yaw = 0;              // 初始鏡頭在主角南側，看向村內（主角面向北）
  let pitch = 0.38;
  let dist = 7.5;
  let distTarget = 7.5;
  const look = new THREE.Vector3();
  const desired = new THREE.Vector3();

  // 震動與運鏡狀態
  let shakeAmp = 0, shakeT = 0;
  let zoomPunch = 0; // 絕學拉近

  const api = {
    get yaw() { return yaw; },

    shake(amp = 0.12, time = 0.18) {
      shakeAmp = Math.max(shakeAmp, amp);
      shakeT = Math.max(shakeT, time);
    },

    /** 絕學運鏡：短暫拉近 */
    punchZoom(amount = 1.6) { zoomPunch = amount; },

    update(dt, input) {
      yaw -= input.state.lookDX * 0.0052;
      pitch = clamp(pitch + input.state.lookDY * 0.0042, -0.12, 1.15);
      distTarget = clamp(distTarget + input.state.zoomDelta, 3.5, 13);
      dist += (distTarget - dist) * damp(8, dt);

      zoomPunch = Math.max(0, zoomPunch - dt * 6);

      const p = player.pos();
      look.set(p.x, p.y + 1.55, p.z);

      const d = dist - zoomPunch;
      desired.set(
        look.x + Math.sin(yaw) * Math.cos(pitch) * d,
        look.y + Math.sin(pitch) * d,
        look.z + Math.cos(yaw) * Math.cos(pitch) * d
      );

      // 地形避讓：沿線取樣，被地面擋住就縮
      let k = 1;
      for (let t = 0.25; t <= 1; t += 0.12) {
        const sx = look.x + (desired.x - look.x) * t;
        const sy = look.y + (desired.y - look.y) * t;
        const sz = look.z + (desired.z - look.z) * t;
        const gy = walkHeight(sx, sz) + 0.45;
        if (sy < gy) { k = Math.min(k, Math.max(0.12, t - 0.1)); break; }
      }
      camera.position.set(
        look.x + (desired.x - look.x) * k,
        Math.max(look.y + (desired.y - look.y) * k, walkHeight(desired.x, desired.z) * 0 + (look.y + (desired.y - look.y) * k)),
        look.z + (desired.z - look.z) * k
      );

      // 命中震動（位移式，不凍結）
      if (shakeT > 0) {
        shakeT -= dt;
        const s = shakeAmp * (shakeT > 0 ? shakeT / 0.18 : 0);
        camera.position.x += (Math.random() - 0.5) * s;
        camera.position.y += (Math.random() - 0.5) * s;
        camera.position.z += (Math.random() - 0.5) * s;
        if (shakeT <= 0) shakeAmp = 0;
      }

      camera.lookAt(look);
    },
  };
  return api;
}
