// 掉舉猿猴：坐立不安的小猴——巡遊/追擊/撲抓 FSM、受擊三拍反應、降伏化光浮現「行捨」
import * as THREE from 'three';
import { walkHeight, resolveMove } from '../world/terrain.js';
import { lerpAngle, damp, clamp } from '../core/util.js';

const AGGRO_R = 9;
const LEASH_R = 18; // 離家超過這距離就脫戰歸巢（不追進村）
const ATTACK_R = 1.7;
const SPEED = 3.6;
const DMG = 8;              // 原型 Lv.3 數值
const HP_MAX = 162;         // hpOf(3, mob)
const RESPAWN = 60;

function toonLocal(color) {
  // 怪物用獨立材質（閃白需要改 emissive，不能共用）
  return new THREE.MeshToonMaterial({ color });
}

function buildMonkey() {
  const g = new THREE.Group();
  const fur = toonLocal('#8a5f3e');
  const furLight = toonLocal('#c9a176');
  const mats = [fur, furLight];

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), fur);
  body.position.y = 0.55;
  body.scale.set(1, 1.15, 0.9);
  body.castShadow = true;
  g.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 7), furLight);
  belly.position.set(0, 0.52, 0.18);
  belly.scale.set(0.85, 1, 0.6);
  g.add(belly);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), fur);
  head.position.y = 1.12;
  head.castShadow = true;
  g.add(head);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 7), furLight);
  face.position.set(0, 1.1, 0.16);
  face.scale.set(0.95, 0.85, 0.7);
  g.add(face);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 6), furLight);
    ear.position.set(sx * 0.3, 1.22, 0);
    g.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), toonLocal('#1d1d22'));
    eye.position.set(sx * 0.09, 1.16, 0.3);
    g.add(eye);
  }
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 7), fur);
    limb.position.y = -0.25;
    arm.add(limb);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), furLight);
    paw.position.y = -0.5;
    arm.add(paw);
    arm.position.set(sx * 0.42, 0.85, 0.1);
    g.add(arm);
    arms.push(arm);
  }
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.4, 7), fur);
    leg.position.set(sx * 0.2, 0.2, 0);
    g.add(leg);
  }
  // 尾巴：三節上翹（掉舉＝靜不下來）
  const tail = [];
  let tx = 0, ty = 0.6, tz = -0.4;
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.05 - i * 0.01, 0.06 - i * 0.01, 0.4, 6), fur);
    seg.position.set(tx, ty, tz);
    seg.rotation.x = -1.1 + i * 0.6;
    g.add(seg);
    tail.push(seg);
    ty += 0.28; tz -= 0.18;
  }
  g.userData = { arms, tail, head, body, mats: [...mats], allMats: mats };
  return g;
}

/** 頭頂名牌＋血條（白段滯後） */
function makePlate(name, lv) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(2.2, 0.55, 1);
  const draw = (hp, lag) => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 64);
    g.font = '600 22px "Songti TC", serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillText(`${name} Lv.${lv}`, 129, 23);
    g.fillStyle = '#ffe9c8';
    g.fillText(`${name} Lv.${lv}`, 128, 22);
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.beginPath(); g.roundRect(28, 36, 200, 11, 6); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)';
    if (lag > 0) { g.beginPath(); g.roundRect(30, 38, 196 * lag, 7, 4); g.fill(); }
    g.fillStyle = '#d9604f';
    if (hp > 0) { g.beginPath(); g.roundRect(30, 38, 196 * hp, 7, 4); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.6)';
    g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(28, 36, 200, 11, 6); g.stroke();
    tex.needsUpdate = true;
  };
  draw(1, 1);
  return { sp, draw };
}

export function createMonkey(scene, home = { x: 6, z: 60 }) {
  const group = buildMonkey();
  group.position.set(home.x, walkHeight(home.x, home.z), home.z);
  scene.add(group);
  const plate = makePlate('掉舉猿猴', 3);
  plate.sp.position.y = 1.9;
  group.add(plate.sp);

  const m = {
    group,
    radius: 0.7,
    hp: HP_MAX, hpMax: HP_MAX,
    lagHp: HP_MAX,
    alive: true,
    state: 'idle',
    heading: Math.random() * Math.PI * 2,
    stateT: 0,
    attackCd: 0,
    flashT: 0,
    knock: null,            // {dx, dz, t}
    subdueT: 0,
    respawnT: 0,
    hopPhase: Math.random() * 10,

    pos() { return group.position; },

    /** 受擊：三拍反應（閃白、後仰/擊退、叫聲由 combat 配） */
    hurt(dmg, knockDir, knockPow = 1.2) {
      if (!m.alive) return false;
      m.hp = Math.max(0, m.hp - dmg);
      m.flashT = 0.1;
      m.knock = { dx: Math.sin(knockDir) * knockPow, dz: Math.cos(knockDir) * knockPow, t: 0.22 };
      m.state = 'aggro';
      if (m.hp <= 0) {
        m.alive = false;
        m.state = 'subdued';
        m.subdueT = 0;
        return true; // 本次擊打降伏
      }
      return false;
    },

    update(dt, playerPos, onAttackPlayer, t) {
      if (m.state === 'gone') {
        m.respawnT -= dt;
        if (m.respawnT <= 0) respawn();
        return;
      }
      // 血條白段滯後
      if (m.lagHp > m.hp) {
        m.lagHp = Math.max(m.hp, m.lagHp - m.hpMax * dt * 0.6);
        plate.draw(m.hp / m.hpMax, m.lagHp / m.hpMax);
      }
      // 閃白
      if (m.flashT > 0) {
        m.flashT -= dt;
        const on = m.flashT > 0;
        for (const mat of group.userData.allMats) {
          mat.emissive = mat.emissive || new THREE.Color();
          mat.emissive.setScalar(on ? 0.9 : 0);
        }
      }
      if (m.state === 'subdued') {
        m.subdueT += dt;
        // 俯身合十 → 淡出
        group.rotation.x = Math.min(0.9, m.subdueT * 2.2);
        const { arms } = group.userData;
        arms[0].rotation.x = -1.4; arms[1].rotation.x = -1.4;
        if (m.subdueT > 1.6) {
          group.visible = false;
          group.rotation.x = 0;
          m.state = 'gone';
          m.respawnT = RESPAWN;
        }
        return;
      }

      // 擊退
      if (m.knock && m.knock.t > 0) {
        m.knock.t -= dt;
        const [rx, rz] = resolveMove(
          group.position.x + m.knock.dx * dt * 8,
          group.position.z + m.knock.dz * dt * 8
        );
        group.position.x = rx; group.position.z = rz;
        group.rotation.x = -0.3 * (m.knock.t / 0.22); // 後仰
      } else {
        group.rotation.x = 0;
      }

      m.attackCd = Math.max(0, m.attackCd - dt);
      const dx = playerPos.x - group.position.x;
      const dz = playerPos.z - group.position.z;
      const dist = Math.hypot(dx, dz);

      if (m.state === 'idle') {
        // 掉舉：短跳、東張西望、抓頭
        m.stateT -= dt;
        if (m.stateT <= 0) {
          m.heading = Math.random() * Math.PI * 2;
          m.stateT = 0.6 + Math.random() * 1.6;
        }
        const hx = group.position.x + Math.sin(m.heading) * 1.2 * dt;
        const hz = group.position.z + Math.cos(m.heading) * 1.2 * dt;
        if (Math.hypot(hx - home.x, hz - home.z) < 7) {
          const [rx, rz] = resolveMove(hx, hz);
          group.position.x = rx; group.position.z = rz;
        } else {
          m.heading += Math.PI;
        }
        if (dist < AGGRO_R && dist > 0.1) m.state = 'aggro';
      } else if (m.state === 'return') {
        // 歸巢：脫戰走回家，邊走邊回血（不跟玩家進村）
        const hdx = home.x - group.position.x;
        const hdz = home.z - group.position.z;
        const hd = Math.hypot(hdx, hdz);
        m.hp = Math.min(HP_MAX, m.hp + HP_MAX * 0.25 * dt);
        m.lagHp = m.hp;
        plate.draw(m.hp / HP_MAX, m.lagHp / HP_MAX);
        if (hd < 2) { m.state = 'idle'; }
        else {
          const dir = Math.atan2(hdx, hdz);
          m.heading = lerpAngle(m.heading, dir, damp(8, dt));
          const [rx, rz] = resolveMove(
            group.position.x + Math.sin(m.heading) * SPEED * 0.8 * dt,
            group.position.z + Math.cos(m.heading) * SPEED * 0.8 * dt
          );
          group.position.x = rx; group.position.z = rz;
        }
      } else if (m.state === 'aggro') {
        const homeDist = Math.hypot(group.position.x - home.x, group.position.z - home.z);
        if (homeDist > LEASH_R || dist > AGGRO_R * 2.2) { m.state = 'return'; }
        else if (dist > ATTACK_R) {
          const dir = Math.atan2(dx, dz);
          m.heading = lerpAngle(m.heading, dir, damp(10, dt));
          const [rx, rz] = resolveMove(
            group.position.x + Math.sin(m.heading) * SPEED * dt,
            group.position.z + Math.cos(m.heading) * SPEED * dt
          );
          group.position.x = rx; group.position.z = rz;
        } else if (m.attackCd <= 0) {
          m.attackCd = 1.6;
          onAttackPlayer(DMG);
        }
      }

      group.position.y = walkHeight(group.position.x, group.position.z) +
        Math.abs(Math.sin(t * 9 + m.hopPhase)) * (m.state === 'aggro' ? 0.18 : 0.1);
      group.rotation.y = m.heading;

      // 掉舉小動作：尾巴甩、頭轉、偶爾抓頭
      const { tail, head, arms } = group.userData;
      tail.forEach((seg, i) => { seg.rotation.z = Math.sin(t * 5 + i * 0.8 + m.hopPhase) * 0.35; });
      head.rotation.y = Math.sin(t * 2.3 + m.hopPhase) * 0.5;
      if (m.state === 'idle') {
        const scratch = Math.sin(t * 1.1 + m.hopPhase) > 0.85;
        arms[1].rotation.x = scratch ? -2.6 + Math.sin(t * 18) * 0.2 : Math.sin(t * 6) * 0.2;
        arms[0].rotation.x = Math.sin(t * 6 + 1) * 0.2;
      } else {
        arms.forEach((a, i) => { a.rotation.x = Math.sin(t * 10 + i * Math.PI) * 0.5 - 0.3; });
      }
    },
  };

  function respawn() {
    m.hp = HP_MAX; m.lagHp = HP_MAX;
    m.alive = true;
    m.state = 'idle';
    group.visible = true;
    group.position.set(home.x, walkHeight(home.x, home.z), home.z);
    plate.draw(1, 1);
  }

  return m;
}
