// 蓮池村＝古印度大城風：砂岩城門與城牆、市集布棚商街、白灰圓頂建築、窣堵波佛塔、大象、油燈供燈台
import * as THREE from 'three';
import { toon } from '../core/engine.js';
import { groundHeight, bridgeDeck, addSolid, POND, BRIDGE } from './terrain.js';
import { scatterNature } from './props.js';
import { seeded } from '../core/util.js';

const M = {
  sand: toon('#d9b98a'),
  sandDark: toon('#c2a070'),
  plaster: toon('#efe6d2'),
  terra: toon('#c07a52'),
  wood: toon('#7a5436'),
  stone: toon('#a8a894'),
  gold: toon('#e8b64c'),
  domeWhite: toon('#f2ead6'),
  clothA: toon('#e8a33c'),
  clothB: toon('#cf5a3a'),
  clothC: toon('#3a5a8c'),
  clothD: toon('#5f9150'),
  grey: toon('#8e8e82'),
};
const CLOTHS = [M.clothA, M.clothB, M.clothC, M.clothD];

/** 條紋布 canvas 貼圖（市集棚頂） */
function stripeTexture(colorA, colorB) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? colorA : colorB;
    g.fillRect(i * 8, 0, 8, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 直書布幡招牌（中文字） */
function makeBanner(text, w = 0.55, h = 1.8, bg = '#b8452f') {
  const c = document.createElement('canvas');
  c.width = 80; c.height = Math.round(80 * (h / w));
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(232,182,76,0.9)';
  g.lineWidth = 5;
  g.strokeRect(5, 5, c.width - 10, c.height - 10);
  g.fillStyle = '#f5ead3';
  const size = Math.min(52, (c.height - 36) / text.length - 6);
  g.font = `600 ${size}px "Songti TC", "Noto Serif TC", serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const step = (c.height - 30) / text.length;
  for (let i = 0; i < text.length; i++) {
    g.fillText(text[i], c.width / 2, 15 + step * (i + 0.5));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  // 正反兩面各一片，字不鏡像
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  front.position.z = 0.012;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  back.rotation.y = Math.PI;
  back.position.z = -0.012;
  // 掛桿
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, w + 0.3, 5), M.wood);
  rod.rotation.z = Math.PI / 2;
  rod.position.y = h / 2 + 0.05;
  const g2 = new THREE.Group();
  g2.add(front, back, rod);
  return g2;
}

/** 印度白灰建築：台基＋方身＋女兒牆＋拱門＋遮陽布棚＋圓頂小亭（部分） */
function makeHouse({ w = 5, d = 4.5, h = 3.1, dome = false, sign = '', cloth = M.clothA }) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.5, d + 0.8), M.sandDark);
  base.position.y = 0.25;
  base.receiveShadow = true;
  g.add(base);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), Math.random() < 0.5 ? M.plaster : M.sand);
  body.position.y = 0.5 + h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  // 女兒牆垛口
  const PAR = Math.max(3, Math.round(w / 1.1));
  for (let i = 0; i < PAR; i++) {
    const t = -w / 2 + (i + 0.5) * (w / PAR);
    const crenel = new THREE.Mesh(new THREE.BoxGeometry(w / PAR * 0.55, 0.32, 0.25), M.sandDark);
    crenel.position.set(t, 0.5 + h + 0.16, d / 2 - 0.05);
    g.add(crenel);
    const crenelBack = crenel.clone();
    crenelBack.position.z = -d / 2 + 0.05;
    g.add(crenelBack);
  }
  // 拱門（方框＋半圓楣）
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.0, 0.15), M.terra);
  doorFrame.position.set(0, 0.5 + 1.0, d / 2 + 0.06);
  g.add(doorFrame);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 12, 1, false, 0, Math.PI), M.terra);
  arch.rotation.set(0, 0, 0);
  arch.rotation.x = Math.PI / 2;
  arch.rotation.z = Math.PI / 2;
  arch.position.set(0, 0.5 + 2.0, d / 2 + 0.06);
  g.add(arch);
  const doorDark = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.7, 0.1), M.wood);
  doorDark.position.set(0, 0.5 + 0.85, d / 2 + 0.09);
  g.add(doorDark);
  // 窗
  for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.08), M.terra);
    win.position.set(sx * (w / 4 + 0.4), 0.5 + h * 0.6, d / 2 + 0.05);
    g.add(win);
  }
  // 門前遮陽布棚
  const awn = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.3), new THREE.MeshToonMaterial({
    map: stripeTexture('#efe6d2', '#cf5a3a'), side: THREE.DoubleSide,
  }));
  awn.position.set(0, 0.5 + h * 0.78, d / 2 + 0.7);
  awn.rotation.x = -0.5;
  g.add(awn);
  for (const sx of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.9, 5), M.wood);
    pole.position.set(sx * 1.1, 0.5 + 0.95, d / 2 + 1.2);
    g.add(pole);
  }
  // 圓頂小亭（chhatri）
  if (dome) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.5, 10), M.plaster);
    drum.position.y = 0.5 + h + 0.55;
    g.add(drum);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.domeWhite);
    cup.position.y = 0.5 + h + 0.8;
    cup.castShadow = true;
    g.add(cup);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 6), M.gold);
    tip.position.y = 0.5 + h + 1.95;
    g.add(tip);
  }
  if (sign) {
    const b = makeBanner(sign);
    b.position.set(w / 2 + 0.05, 0.5 + h * 0.55, d / 2 + 0.45);
    g.add(b);
  }
  return g;
}

/** 市集攤：四柱＋斜布棚＋貨台（果堆、布捲、陶罐） */
function makeStall(rnd, sign = '') {
  const g = new THREE.Group();
  const clothTop = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 2.2),
    new THREE.MeshToonMaterial({
      map: stripeTexture('#f0e3c8', ['#cf5a3a', '#3a5a8c', '#e8a33c', '#5f9150'][Math.floor(rnd() * 4)]),
      side: THREE.DoubleSide,
    })
  );
  clothTop.position.y = 2.15;
  clothTop.rotation.x = -0.35;
  g.add(clothTop);
  for (const [sx, sz, h] of [[-1.2, -0.9, 2.3], [1.2, -0.9, 2.3], [-1.2, 0.9, 1.7], [1.2, 0.9, 1.7]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, h, 5), M.wood);
    pole.position.set(sx, h / 2, sz);
    g.add(pole);
  }
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.75, 1.1), M.wood);
  counter.position.set(0, 0.38, 0.1);
  counter.castShadow = true;
  g.add(counter);
  // 貨：果堆／布捲／陶罐 隨機
  const kind = Math.floor(rnd() * 3);
  if (kind === 0) {
    const fruit = [toon('#e2903a'), toon('#c9543e'), toon('#d8c24e')][Math.floor(rnd() * 3)];
    for (let i = 0; i < 7; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 6), fruit);
      f.position.set((rnd() - 0.5) * 1.6, 0.84, (rnd() - 0.5) * 0.7);
      g.add(f);
    }
  } else if (kind === 1) {
    for (let i = 0; i < 4; i++) {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.9, 8), CLOTHS[Math.floor(rnd() * 4)]);
      roll.rotation.z = Math.PI / 2;
      roll.position.set((rnd() - 0.5) * 1.2, 0.86 + i * 0.04, (rnd() - 0.5) * 0.5);
      g.add(roll);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 7), M.terra);
      pot.scale.y = 1.25;
      pot.position.set(-0.7 + i * 0.7, 0.92, 0.1);
      g.add(pot);
    }
  }
  if (sign) {
    const b = makeBanner(sign, 0.45, 1.2, '#3a5a8c');
    b.position.set(1.45, 1.35, -0.6);
    g.add(b);
  }
  return g;
}

/** 城門：雙垛塔＋拱門＋門樓＋布幡 */
function makeGate() {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 9, 10), M.sand);
    tower.position.set(sx * 5.2, 4.5, 0);
    tower.castShadow = true;
    g.add(tower);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const crenel = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.5), M.sandDark);
      crenel.position.set(sx * 5.2 + Math.cos(a) * 2.1, 9.3, Math.sin(a) * 2.1);
      crenel.rotation.y = -a;
      g.add(crenel);
    }
    const domeTop = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.domeWhite);
    domeTop.position.set(sx * 5.2, 9.6, 0);
    g.add(domeTop);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.7, 6), M.gold);
    tip.position.set(sx * 5.2, 11, 0);
    g.add(tip);
  }
  // 門樓橫跨
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.4, 2.6), M.sand);
  lintel.position.y = 6.6;
  lintel.castShadow = true;
  g.add(lintel);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 2.7, 14, 1, false, Math.PI, Math.PI), M.sandDark);
  arch.rotation.x = Math.PI / 2;
  arch.rotation.z = Math.PI / 2;
  arch.position.y = 5.4;
  g.add(arch);
  for (let i = 0; i < 6; i++) {
    const crenel = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.5), M.sandDark);
    crenel.position.set(-3 + i * 1.2, 8.1, 1.0);
    g.add(crenel);
  }
  const nameBanner = makeBanner('蓮池村', 0.8, 2.3, '#8c3a2c');
  nameBanner.position.set(0, 4.4, 1.45);
  g.add(nameBanner);
  return g;
}

/** 城牆段（弧形排一排垛牆） */
function makeWalls(scene) {
  const R = 50;
  const spans = [
    [Math.PI * 0.32, Math.PI * 0.46],  // 門西側
    [Math.PI * 0.54, Math.PI * 0.68],  // 門東側
  ];
  for (const [a0, a1] of spans) {
    const steps = Math.round((a1 - a0) * R / 4);
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      const x = Math.cos(a) * R;
      const z = Math.sin(a) * R;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.5, 1.2), M.sand);
      seg.position.set(x, groundHeight(x, z) + 2.25, z);
      seg.rotation.y = -a + Math.PI / 2;
      seg.castShadow = true;
      scene.add(seg);
      const top = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 1.6), M.sandDark);
      top.position.set(x, groundHeight(x, z) + 4.6, z);
      top.rotation.y = -a + Math.PI / 2;
      scene.add(top);
      addSolid(x, z, 2.4);
    }
  }
}

/** 窣堵波佛塔（初光塔）：基壇＋覆缽＋平頭＋相輪傘蓋 */
function makeStupa() {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(9, 10.5, 2.4, 20), M.sand);
  plinth.position.y = 1.2;
  g.add(plinth);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.6, 2.2, 20), M.sandDark);
  drum.position.y = 3.5;
  g.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6.6, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.domeWhite);
  dome.position.y = 4.6;
  dome.castShadow = true;
  g.add(dome);
  const harmika = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 2.2), M.gold);
  harmika.position.y = 11.6;
  g.add(harmika);
  let y = 12.4;
  for (let i = 0; i < 7; i++) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.6 - i * 0.18, 1.6 - i * 0.18, 0.18, 12), M.gold);
    disc.position.y = y;
    g.add(disc);
    y += 0.5;
  }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), M.gold);
  tip.position.y = y + 0.2;
  g.add(tip);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe3a0, transparent: true, opacity: 0.75 }));
  glow.position.y = y + 0.3;
  g.add(glow);
  return g;
}

/** 供燈台：石台＋一圈油燈盞（diya，未點） */
function makeAltar() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 10), M.stone);
  base.position.y = 0.25;
  base.receiveShadow = true;
  g.add(base);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 1.1, 8), M.sandDark);
  pillar.position.y = 1.05;
  g.add(pillar);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.5, 0.4, 12), M.gold);
  bowl.position.y = 1.75;
  g.add(bowl);
  const lamps = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.terra);
    cup.position.set(Math.cos(a) * 1.2, 0.56, Math.sin(a) * 1.2);
    g.add(cup);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.18, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd269, transparent: true, opacity: 0 })
    );
    flame.position.set(cup.position.x, 0.7, cup.position.z);
    g.add(flame);
    lamps.push(flame);
  }
  const main = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.4, 8),
    new THREE.MeshBasicMaterial({ color: 0xffdf8a, transparent: true, opacity: 0 })
  );
  main.position.y = 2.1;
  g.add(main);
  lamps.push(main);
  g.userData.lamps = lamps;
  return g;
}

/** 大象：低模身軀＋鼻（分節）＋耳＋鞍布；idle 搖擺 */
function makeElephant() {
  const g = new THREE.Group();
  const grey = M.grey;
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 10), grey);
  body.scale.set(1.35, 1.05, 1);
  body.position.y = 2.0;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), grey);
  head.position.set(2.0, 2.45, 0);
  head.castShadow = true;
  g.add(head);
  // 鼻：四節下彎
  const trunkSegs = [];
  let tx = 2.75, ty = 2.1;
  for (let i = 0; i < 4; i++) {
    const r0 = 0.3 - i * 0.055;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r0 - 0.05, r0, 0.65, 8), grey);
    seg.position.set(tx, ty, 0);
    seg.rotation.z = 0.5 + i * 0.35;
    g.add(seg);
    trunkSegs.push(seg);
    tx += 0.28 - i * 0.05;
    ty -= 0.52;
  }
  // 耳
  const ears = [];
  for (const sz of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CircleGeometry(0.72, 10), toon('#7e7e74'));
    ear.position.set(1.75, 2.75, sz * 0.85);
    ear.rotation.y = sz * 1.15;
    ears.push(ear);
    g.add(ear);
  }
  // 牙
  for (const sz of [-1, 1]) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.75, 6), toon('#f2ead6'));
    tusk.position.set(2.6, 1.85, sz * 0.4);
    tusk.rotation.z = -1.9;
    g.add(tusk);
  }
  // 腿
  for (const [sx, sz] of [[-0.9, -0.55], [-0.9, 0.55], [0.9, -0.55], [0.9, 0.55]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 1.5, 8), grey);
    leg.position.set(sx, 0.75, sz);
    leg.castShadow = true;
    g.add(leg);
  }
  // 鞍布
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 2.3), M.clothB);
  cloth.position.y = 3.15;
  g.add(cloth);
  const clothTrim = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 2.4), M.gold);
  clothTrim.position.y = 3.08;
  g.add(clothTrim);
  g.userData.anim = { trunkSegs, ears };
  return g;
}

/** 拱橋（石造） */
function makeBridge() {
  const g = new THREE.Group();
  const SEG = 14;
  for (let i = 0; i < SEG; i++) {
    const t0 = -BRIDGE.halfL + (i / SEG) * BRIDGE.halfL * 2;
    const t1 = -BRIDGE.halfL + ((i + 1) / SEG) * BRIDGE.halfL * 2;
    const xm = (t0 + t1) / 2;
    const y = bridgeDeck(POND.x + xm, POND.z) ?? 0.1;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(t1 - t0 + 0.05, 0.18, BRIDGE.halfW * 2), M.stone);
    plank.position.set(POND.x + xm, y - 0.09, POND.z);
    const slope = ((bridgeDeck(POND.x + t1, POND.z) ?? 0) - (bridgeDeck(POND.x + t0, POND.z) ?? 0)) / (t1 - t0);
    plank.rotation.z = -Math.atan(slope);
    plank.receiveShadow = true;
    plank.castShadow = true;
    g.add(plank);
    if (i % 2 === 0) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.16), M.sandDark);
        post.position.set(POND.x + xm, y + 0.3, POND.z + sz * (BRIDGE.halfW - 0.12));
        g.add(post);
      }
    }
  }
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE.halfL * 2, 0.12, 0.14), M.sand);
    rail.position.set(POND.x, 1.05, POND.z + sz * (BRIDGE.halfW - 0.12));
    g.add(rail);
  }
  return g;
}

/** 棕櫚樹 */
function makePalm(rnd = Math.random) {
  const g = new THREE.Group();
  const h = 3.4 + rnd() * 1.6;
  const lean = (rnd() - 0.5) * 0.3;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, h, 7), toon('#9a7a52'));
  trunk.position.y = h / 2;
  trunk.rotation.z = lean;
  trunk.castShadow = true;
  g.add(trunk);
  const topX = Math.sin(lean) * -h * 0.5;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.2, 4), toon(i % 2 ? '#5c9c4e' : '#4a8a52'));
    frond.position.set(topX + Math.cos(a) * 0.8, h + 0.1, Math.sin(a) * 0.8);
    frond.rotation.set(Math.sin(a) * 1.25, 0, Math.cos(a) * -1.25);
    g.add(frond);
  }
  return g;
}

export function createCity(scene) {
  const rnd = seeded(108);
  const put = (obj, x, z, solidR = 0, rotY = 0) => {
    obj.position.set(x, groundHeight(x, z), z);
    if (rotY) obj.rotation.y = rotY;
    scene.add(obj);
    if (solidR) addSolid(x, z, solidR);
    return obj;
  };

  // 城門與城牆（南，出村即野地）
  const gate = put(makeGate(), 0, 46, 0, 0);
  addSolid(-5.2, 46, 3.0);
  addSolid(5.2, 46, 3.0);
  makeWalls(scene);

  // 商街：南路兩側市集攤
  const stallSigns = ['果', '布', '陶', '香', '糧', ''];
  const stallSpots = [
    [-4.6, 38, 0.35], [4.6, 35.5, -0.3], [-4.8, 31, 0.15],
    [4.8, 27.5, -0.2], [-4.6, 23.5, 0.3], [4.6, 19.5, -0.25],
  ];
  stallSpots.forEach(([x, z, r], i) => {
    put(makeStall(rnd, stallSigns[i]), x, z, 1.9, r + Math.PI);
  });

  // 五處定案鋪子（印度式建築＋布幡中文招牌）
  put(makeHouse({ sign: '鐵鋪', dome: false }), -22, 10, 3.6, 0.5 + Math.PI);
  put(makeHouse({ sign: '藥鋪', dome: true }), 22, 10, 3.6, -0.5 + Math.PI);
  put(makeHouse({ w: 6.5, h: 3.8, sign: '藏經閣', dome: true }), -20, -17, 4.0, 1.1 + Math.PI);
  put(makeStall(rnd, '茶'), 18, -14, 2.4, -0.9 + Math.PI);
  put(makeHouse({ w: 6.5, d: 5.5, h: 3.4, dome: true, sign: '村長宅' }), 0, -30, 4.4, Math.PI);

  // 民居幾棟（充場面）
  put(makeHouse({ w: 4, d: 3.6, h: 2.6 }), -13, 24, 3.0, 1.0 + Math.PI);
  put(makeHouse({ w: 4.2, d: 3.8, h: 2.7, dome: true }), 13, 24, 3.0, -1.0 + Math.PI);
  put(makeHouse({ w: 4, d: 3.6, h: 2.5 }), -26, -2, 3.0, 0.9 + Math.PI);
  put(makeHouse({ w: 4.4, d: 4, h: 2.8 }), 27, -3, 3.2, -1.0 + Math.PI);

  scene.add(makeBridge()); // 橋面高度是絕對值，不跟地形下陷
  put(makeStupa(), 0, -100, 9);
  const altar = put(makeAltar(), 12, 2, 1.7);

  // 大象：市集旁
  const elephant = put(makeElephant(), 9.5, 31, 2.6, -0.5);

  // 棕櫚：池邊與街口
  const palmSpots = [[-7, 13], [7.5, 12.5], [-12, -6], [11, -7.5], [-6, 42], [8, 44], [14, 6], [-13.5, 4]];
  for (const [x, z] of palmSpots) put(makePalm(rnd), x, z, 0.5);

  const lanterns = scatterNature(scene);

  const interactables = [
    { id: 'smith', x: -22, z: 7, r: 2.6, label: '鐵匠鋪（試作未開放）', type: 'shop' },
    { id: 'herb', x: 22, z: 7, r: 2.6, label: '藥鋪（試作未開放）', type: 'shop' },
    { id: 'library', x: -17.8, z: -14.8, r: 2.8, label: '藏經閣（試作未開放）', type: 'shop' },
    { id: 'tea', x: 18, z: -11.8, r: 2.8, label: '茶棚（試作未開放）', type: 'shop' },
    { id: 'elephant', x: 9.5, z: 31, r: 3.4, label: '大象「香雲」', type: 'flavor', text: '香雲慢悠悠地搧著耳朵，鼻尖捲起一撮乾草。' },
    { id: 'altar', x: 12, z: 2, r: 2.9, label: '供燈', type: 'altar' },
  ];

  const landmarks = {
    pond: POND,
    gate: { x: 0, z: 46 },
    buildings: [
      { x: -22, z: 10, label: '鐵' }, { x: 22, z: 10, label: '藥' },
      { x: -20, z: -17, label: '經' }, { x: 18, z: -14, label: '茶' },
      { x: 0, z: -30, label: '宅' },
    ],
    altar: { x: 12, z: 2 },
    stupa: { x: 0, z: -100 },
  };

  function update(t) {
    const { trunkSegs, ears } = elephant.userData.anim;
    elephant.rotation.y = -0.5 + Math.sin(t * 0.4) * 0.04;
    trunkSegs.forEach((seg, i) => {
      seg.rotation.y = Math.sin(t * 0.8 + i * 0.6) * 0.18;
    });
    ears.forEach((ear, i) => {
      ear.rotation.y = (i === 0 ? -1.15 : 1.15) + Math.sin(t * 1.3 + i) * 0.14;
    });
  }

  return { interactables, landmarks, altar, lanterns, elephant, update };
}
