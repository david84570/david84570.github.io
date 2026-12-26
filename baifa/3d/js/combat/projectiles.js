// 彈道：蓮花彈／無相波——飛行拖尾收斂，命中幀才爆
import * as THREE from 'three';
import { toon } from '../core/engine.js';

function makeBullet(kind, color) {
  const g = new THREE.Group();
  if (kind === 'lotus') {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 7),
      new THREE.MeshBasicMaterial({ color: '#fff0f5' })
    );
    g.add(core);
    const petalM = toon(color);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 5), petalM);
      petal.position.set(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17);
      petal.rotation.set(Math.sin(a) * 1.2, 0, Math.cos(a) * -1.2);
      g.add(petal);
    }
  } else { // ring：墨色氣環
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.09, 8, 16),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
    );
    g.add(ring);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 7, 6),
      new THREE.MeshBasicMaterial({ color: '#c8d4d0' })
    );
    g.add(core);
  }
  return g;
}

export function createProjectiles(scene) {
  const live = [];

  /** 發射：from(Vector3) 朝 heading 方向 */
  function fire(from, heading, skill, enemies, onHit) {
    const p = skill.projectile;
    const mesh = makeBullet(p.kind, p.color);
    mesh.position.copy(from);
    mesh.position.y += 1.25;
    scene.add(mesh);
    live.push({
      mesh,
      dx: Math.sin(heading), dz: Math.cos(heading),
      speed: p.speed, radius: p.radius,
      traveled: 0, range: skill.range,
      skill, enemies, onHit,
      trailT: 0,
      spin: p.kind === 'ring',
    });
  }

  function update(dt, fx) {
    for (let i = live.length - 1; i >= 0; i--) {
      const b = live[i];
      const step = b.speed * dt;
      b.mesh.position.x += b.dx * step;
      b.mesh.position.z += b.dz * step;
      b.traveled += step;
      if (b.spin) {
        b.mesh.rotation.y += dt * 9;
        b.mesh.lookAt(b.mesh.position.x + b.dx, b.mesh.position.y, b.mesh.position.z + b.dz);
      } else {
        b.mesh.rotation.y += dt * 12;
      }
      // 淡淡拖尾（低頻小爆）
      b.trailT -= dt;
      if (b.trailT <= 0 && fx) {
        fx.burst(b.mesh.position, b.skill.projectile.trail, 2, 0.4, 0, 0.3, 0.16);
        b.trailT = 0.05;
      }
      let hit = false;
      for (const e of b.enemies()) {
        if (!e.alive) continue;
        const ep = e.pos();
        const d = Math.hypot(ep.x - b.mesh.position.x, ep.z - b.mesh.position.z);
        if (d < b.radius + e.radius && Math.abs(ep.y + 0.8 - b.mesh.position.y) < 1.6) {
          b.onHit(e, b.mesh.position.clone());
          hit = true;
          break;
        }
      }
      if (hit || b.traveled >= b.range) {
        scene.remove(b.mesh);
        live.splice(i, 1);
      }
    }
  }

  return { fire, update };
}
