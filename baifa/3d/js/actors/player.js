// 主角「小居士」：低模僧行者＋程序動畫（待機呼吸、跑步擺動、出招、神足通殘影）
import * as THREE from 'three';
import { toon } from '../core/engine.js';
import { walkHeight, resolveMove } from '../world/terrain.js';
import { lerpAngle, damp, clamp } from '../core/util.js';

const SPEED = 5.6;
const DASH_SPEED = 13;
const DASH_TIME = 0.28;
const DASH_CD = 1.1;
const DASH_COST = 18;

/** 依宗派配色做主角模型（換宗時換袍色） */
function buildBody(sectColor = '#8a8378') {
  const g = new THREE.Group();
  const robe = toon(sectColor);
  const skin = toon('#e8c49a');
  const dark = toon('#4a3d33');

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.52, 0.85, 10), robe);
  skirt.position.y = 0.46;
  skirt.castShadow = true;
  g.add(skirt);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.5, 10), robe);
  chest.position.y = 1.1;
  chest.castShadow = true;
  g.add(chest);
  // 衣領斜襟
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.38), toon('#e8b64c'));
  collar.position.y = 1.32;
  g.add(collar);
  // 腰帶
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.12, 10), dark);
  sash.position.y = 0.88;
  g.add(sash);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skin);
  head.position.y = 1.66;
  head.castShadow = true;
  g.add(head);
  // 短髮
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), dark);
  hair.position.y = 1.7;
  g.add(hair);
  // 眼睛（正面 -z 朝鏡頭外；模型面向 +z）
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), toon('#20242a'));
    eye.position.set(sx * 0.1, 1.68, 0.23);
    g.add(eye);
  }

  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.62, 8), robe);
    limb.position.y = -0.31;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), skin);
    hand.position.y = -0.62;
    arm.add(limb, hand);
    arm.position.set(sx * 0.37, 1.3, 0);
    g.add(arm);
    arms.push(arm);
  }

  g.userData = { arms, head, skirt };
  return g;
}

export function createPlayer(scene, save) {
  const group = new THREE.Group();
  let body = buildBody();
  group.add(body);
  const spawn = save.pos ?? [0, 35];
  group.position.set(spawn[0], walkHeight(spawn[0], spawn[1]), spawn[1]);
  scene.add(group);

  // 神足通殘影
  const ghosts = [];

  const p = {
    group,
    heading: Math.PI,       // 面向
    speed: 0,
    moving: false,
    dashT: 0, dashCd: 0,
    attackT: 0,             // 出招動畫計時
    attackKind: null,
    lockT: 0,               // 出招鎖移動
    hp: save.hero.hp, hpMax: save.hero.hpMax,
    mp: save.hero.mp, mpMax: save.hero.mpMax,
    dead: false,

    setSectColor(color) {
      group.remove(body);
      body = buildBody(color);
      group.add(body);
    },

    /** 出招動畫：kind = 'melee' | 'cast'；dur 秒 */
    playAttack(kind, dur = 0.38) {
      p.attackT = dur;
      p.attackKind = kind;
      p.lockT = Math.max(p.lockT, dur * 0.7);
    },

    tryDash() {
      if (p.dashCd > 0 || p.mp < DASH_COST) return false;
      p.dashT = DASH_TIME;
      p.dashCd = DASH_CD;
      p.mp -= DASH_COST;
      return true;
    },

    update(dt, input, camYaw, frozen) {
      if (frozen) { animate(0, dt); return; }
      const [ax, ay] = input.axis();
      const wantMove = (ax !== 0 || ay !== 0) && p.lockT <= 0;

      p.dashCd = Math.max(0, p.dashCd - dt);
      p.lockT = Math.max(0, p.lockT - dt);
      p.mp = clamp(p.mp + dt * 6, 0, p.mpMax); // 定力緩回

      let speed = SPEED;
      if (p.dashT > 0) {
        p.dashT -= dt;
        speed = DASH_SPEED;
        spawnGhost();
      }

      if (wantMove || p.dashT > 0) {
        let dir;
        if (wantMove) {
          dir = Math.atan2(ax, ay) + camYaw;
          p.heading = lerpAngle(p.heading, dir, damp(14, dt));
        }
        const mv = p.dashT > 0 && !wantMove ? p.heading : p.heading;
        const nx = group.position.x + Math.sin(mv) * speed * dt;
        const nz = group.position.z + Math.cos(mv) * speed * dt;
        const [rx, rz] = resolveMove(nx, nz);
        group.position.x = rx;
        group.position.z = rz;
        p.moving = true;
        p.speed = speed;
      } else {
        p.moving = false;
        p.speed = 0;
      }

      const gy = walkHeight(group.position.x, group.position.z) + 0.06;
      group.position.y += (gy - group.position.y) * damp(18, dt);
      group.rotation.y = p.heading;

      animate(p.moving ? (p.dashT > 0 ? 2.2 : 1) : 0, dt);
      updateGhosts(dt);
    },

    pos() { return group.position; },
  };

  let animT = 0;
  function animate(moveLevel, dt) {
    animT += dt * (1 + moveLevel * 2.2);
    const { arms, head, skirt } = body.userData;
    if (p.attackT > 0) {
      p.attackT -= dt;
      const k = 1 - Math.max(0, p.attackT) / 0.38;
      if (p.attackKind === 'melee') {
        // 右掌推出
        arms[1].rotation.x = -Math.sin(Math.min(k * 1.4, 1) * Math.PI) * 1.9;
        arms[0].rotation.x = Math.sin(k * Math.PI) * 0.5;
        body.rotation.y = Math.sin(k * Math.PI) * -0.35;
      } else {
        // 雙手捧印上舉
        arms[0].rotation.x = -Math.sin(Math.min(k * 1.3, 1) * Math.PI) * 1.4;
        arms[1].rotation.x = -Math.sin(Math.min(k * 1.3, 1) * Math.PI) * 1.4;
      }
      return;
    }
    body.rotation.y = 0;
    if (moveLevel > 0) {
      const sw = Math.sin(animT * 7);
      arms[0].rotation.x = sw * 0.75 * moveLevel;
      arms[1].rotation.x = -sw * 0.75 * moveLevel;
      body.position.y = Math.abs(Math.sin(animT * 7)) * 0.07;
      skirt.rotation.x = Math.sin(animT * 7) * 0.06;
      head.rotation.x = 0.06;
    } else {
      const br = Math.sin(animT * 1.8);
      arms[0].rotation.x = br * 0.05;
      arms[1].rotation.x = -br * 0.05;
      body.position.y = br * 0.02;
      skirt.rotation.x = 0;
      head.rotation.x = Math.sin(animT * 0.9) * 0.03;
    }
  }

  function spawnGhost() {
    if (ghosts.length > 6) return;
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.5, 1.3, 8),
      new THREE.MeshBasicMaterial({ color: 0x9fd4e8, transparent: true, opacity: 0.35, depthWrite: false })
    );
    m.position.copy(group.position);
    m.position.y += 0.75;
    m.rotation.y = p.heading;
    scene.add(m);
    ghosts.push({ m, t: 0.3 });
  }
  function updateGhosts(dt) {
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const gh = ghosts[i];
      gh.t -= dt;
      gh.m.material.opacity = Math.max(0, gh.t / 0.3) * 0.35;
      if (gh.t <= 0) {
        scene.remove(gh.m);
        gh.m.geometry.dispose();
        gh.m.material.dispose();
        ghosts.splice(i, 1);
      }
    }
  }

  return p;
}
