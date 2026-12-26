// NPC：村長德生（任務「！」）＋市街行人（路點遊走，讓大城活起來）
import * as THREE from 'three';
import { toon } from '../core/engine.js';
import { walkHeight, POND } from '../world/terrain.js';
import { lerpAngle, damp, seeded } from '../core/util.js';

const SKIN_TONES = ['#e8c49a', '#d9a97c', '#c99468'];
const ROBE_COLORS = ['#cf5a3a', '#3a5a8c', '#e8a33c', '#5f9150', '#8c5a8a', '#c2b49a'];

function buildPerson({ robe = '#c2b49a', skin = '#e8c49a', turban = null, elder = false }) {
  const g = new THREE.Group();
  const robeM = toon(robe);
  const skinM = toon(skin);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.46, 0.8, 9), robeM);
  skirt.position.y = 0.43;
  skirt.castShadow = true;
  g.add(skirt);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.46, 9), robeM);
  chest.position.y = 1.02;
  g.add(chest);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), skinM);
  head.position.y = 1.52;
  head.castShadow = true;
  g.add(head);
  if (turban) {
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), toon(turban));
    t.position.y = 1.58;
    t.scale.y = 0.75;
    g.add(t);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), toon(turban));
    knot.position.set(0.12, 1.74, 0);
    g.add(knot);
  }
  if (elder) {
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 7), toon('#e8e2d5'));
    beard.position.set(0, 1.36, 0.16);
    beard.rotation.x = 0.35;
    g.add(beard);
  }
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.55, 7), robeM);
    limb.position.y = -0.27;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 5), skinM);
    hand.position.y = -0.55;
    arm.add(limb, hand);
    arm.position.set(sx * 0.33, 1.2, 0);
    g.add(arm);
    arms.push(arm);
  }
  g.userData.arms = arms;
  return g;
}

/** 頭頂金色「！」 */
function makeQuestMark() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffd97a';
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 6;
  g.font = '900 52px "Avenir Next", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.strokeText('!', 32, 34);
  g.fillText('!', 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(0.6, 0.6, 1);
  return sp;
}

// 行人路點：沿商街與環道
const ROUTES = [
  [[0, 42], [0, 20], [-9, 9.5], [-12, -4], [-2, -12.5], [0, -24]],
  [[4.5, 40], [4.5, 22], [11, 8], [12.5, -3], [4, -12]],
  [[-4.5, 36], [-4.5, 18], [-11, 7]],
  [[20, 9], [12, 11], [4, 16], [-4, 20], [-12, 16]],
  [[-19, -14], [-11, -9], [-2, -13], [8, -13], [16, -12.5]],
  [[2, 30], [-3, 34], [2, 39]],
  [[11, 6], [14, 0], [10, -7], [16, -1]],
  [[-8, 26], [-12, 20], [-7, 15]],
];

export function createNPCs(scene) {
  const rnd = seeded(888);

  // 村長德生：村長宅前
  const chiefGroup = buildPerson({ robe: '#efe6d2', skin: '#d9a97c', elder: true, turban: '#e8b64c' });
  const cx = 0, cz = -25.5;
  chiefGroup.position.set(cx, walkHeight(cx, cz), cz);
  chiefGroup.rotation.y = 0; // 面向南（朝村中）
  chiefGroup.scale.setScalar(1.05);
  scene.add(chiefGroup);
  const mark = makeQuestMark();
  mark.position.set(0, 2.2, 0);
  chiefGroup.add(mark);

  const chief = {
    group: chiefGroup, x: cx, z: cz, r: 2.6,
    mark,
    setDone(done) { mark.visible = !done; },
  };

  // 行人
  const walkers = ROUTES.map((route, i) => {
    const g = buildPerson({
      robe: ROBE_COLORS[i % ROBE_COLORS.length],
      skin: SKIN_TONES[Math.floor(rnd() * 3)],
      turban: rnd() < 0.6 ? ROBE_COLORS[Math.floor(rnd() * ROBE_COLORS.length)] : null,
    });
    const start = Math.floor(rnd() * route.length);
    const [sx, sz] = route[start];
    g.position.set(sx, walkHeight(sx, sz), sz);
    scene.add(g);
    return {
      g, route,
      target: (start + 1) % route.length,
      speed: 1.3 + rnd() * 0.6,
      pause: rnd() * 2,
      heading: rnd() * Math.PI * 2,
      animT: rnd() * 10,
    };
  });

  function update(dt, t) {
    mark.position.y = 2.2 + Math.sin(t * 2.5) * 0.08;
    const { arms } = chiefGroup.userData;
    arms[0].rotation.x = Math.sin(t * 1.6) * 0.05;
    arms[1].rotation.x = -Math.sin(t * 1.6) * 0.05;

    for (const w of walkers) {
      w.animT += dt;
      if (w.pause > 0) {
        w.pause -= dt;
        idleArms(w);
        continue;
      }
      const [tx, tz] = w.route[w.target];
      const dx = tx - w.g.position.x, dz = tz - w.g.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.4) {
        w.target = (w.target + 1) % w.route.length;
        w.pause = 0.5 + Math.random() * 2.5;
        continue;
      }
      const dir = Math.atan2(dx, dz);
      w.heading = lerpAngle(w.heading, dir, damp(8, dt));
      w.g.rotation.y = w.heading;
      w.g.position.x += Math.sin(w.heading) * w.speed * dt;
      w.g.position.z += Math.cos(w.heading) * w.speed * dt;
      // 池緣阻擋：行人不下水，被推回岸邊
      {
        const pdx = w.g.position.x - POND.x;
        const pdz = w.g.position.z - POND.z;
        const pd = Math.hypot(pdx, pdz);
        const rim = POND.r + 0.7;
        if (pd < rim && pd > 0.001) {
          w.g.position.x = POND.x + (pdx / pd) * rim;
          w.g.position.z = POND.z + (pdz / pd) * rim;
        }
      }
      w.g.position.y = walkHeight(w.g.position.x, w.g.position.z);
      const sw = Math.sin(w.animT * 6.5);
      w.g.userData.arms[0].rotation.x = sw * 0.55;
      w.g.userData.arms[1].rotation.x = -sw * 0.55;
      w.g.position.y += Math.abs(Math.sin(w.animT * 6.5)) * 0.04;
    }
  }

  function idleArms(w) {
    const br = Math.sin(w.animT * 1.7);
    w.g.userData.arms[0].rotation.x = br * 0.05;
    w.g.userData.arms[1].rotation.x = -br * 0.05;
  }

  return { chief, walkers, update };
}
