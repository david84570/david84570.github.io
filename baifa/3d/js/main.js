// 入口：載入 → 主選單 → 遊戲循環（命中停頓只凍角色、鏡頭照常）
import * as THREE from 'three';
import { createEngine } from './core/engine.js';
import { createInput } from './core/input.js';
import { loadSave, defaultSave, writeSave } from './core/save.js';
import { createGround, createGrass } from './world/terrain.js';
import { createSky } from './world/sky.js';
import { createPond } from './world/water.js';
import { createCity } from './world/city.js';
import { createPlayer } from './actors/player.js';
import { createFollowCamera } from './actors/camera.js';
import { createNPCs } from './actors/npcs.js';
import { createMonkey } from './combat/monkey.js';
import { createSettings } from './ui/settings.js';
import { createFx } from './combat/fx.js';
import { createProjectiles } from './combat/projectiles.js';
import { createCombat } from './combat/combat.js';
import { consumeFreeze, initAudio } from './combat/feel.js';
import { SECTS } from './combat/skills-data.js';
import { createHud } from './ui/hud.js';
import { createDialogue } from './ui/dialogue.js';
import { createQuiz } from './ui/quiz.js';
import { createJoystick } from './ui/joystick.js';
import { createGame } from './game.js';

const $ = (id) => document.getElementById(id);

function setLoading(p, tip) {
  $('loading-fill').style.width = `${Math.round(p * 100)}%`;
  if (tip) $('loading-tip').textContent = tip;
}

async function boot() {
  setLoading(0.1, '生起道場……');
  const engine = createEngine();
  const input = createInput(engine.renderer.domElement);

  setLoading(0.3, '鋪展大地……');
  createGround(engine.scene);
  const grass = createGrass(engine.scene);

  setLoading(0.5, '蓮池注水……');
  const pond = createPond(engine.scene);
  const sky = createSky(engine.scene, engine.sun.position.clone());

  setLoading(0.7, '築起大城……');
  const city = createCity(engine.scene);

  setLoading(0.85, '眾人入場……');
  const existing = loadSave();
  const save = existing ?? defaultSave();
  const player = createPlayer(engine.scene, save);
  player.setSectColor(SECTS[save.skills.sect || '禪'].robe);
  const cam = createFollowCamera(engine.camera, player);
  const npcs = createNPCs(engine.scene);
  // 村外心猿三隻（南野散開，各有家、各自歸巢）
  const monkeys = [
    createMonkey(engine.scene),
    createMonkey(engine.scene, { x: -10, z: 67 }),
    createMonkey(engine.scene, { x: 16, z: 72 }),
  ];
  const fx = createFx(engine.scene);
  const projectiles = createProjectiles(engine.scene);

  const dialogue = createDialogue();
  const quiz = createQuiz();
  createJoystick(input);

  // combat 與 hud/game 相互引用：先建 combat（回呼稍後補）
  let game = null;
  const combat = createCombat({
    player, cam, camera: engine.camera, input, fx, projectiles,
    enemies: () => monkeys,
    save,
    onSubdue: (e, pos) => game?.onSubdue(e, pos),
    feed: (msg, gold) => hud.feed(msg, gold),
  });
  const hud = createHud({ save, player, combat, landmarks: city.landmarks, input });
  game = createGame({ save, player, cam, camera: engine.camera, input, hud, dialogue, quiz, fx, combat, city, npcs, monkeys });

  setLoading(1, '一切就緒');

  // 主選單
  await new Promise((resolve) => {
    $('loading').classList.add('fade');
    const menu = $('menu');
    menu.classList.remove('hidden');
    if (existing) $('btn-continue').classList.remove('hidden');
    const start = (fresh) => {
      initAudio();
      if (fresh && existing) {
        const d = defaultSave();
        Object.assign(save, d);
        writeSave(save);
        player.hp = save.hero.hp; player.hpMax = save.hero.hpMax;
        player.mp = save.hero.mp; player.mpMax = save.hero.mpMax;
        player.group.position.set(0, 0, 35);
        combat.setSect(save.skills.sect);
        hud.rebuildSkills();
        npcs.chief.setDone(save.flags.chiefDone);
      } else {
        npcs.chief.setDone(save.flags.chiefDone);
      }
      menu.classList.add('hidden');
      hud.show();
      hud.refreshLocks();
      resolve();
    };
    $('btn-new').addEventListener('click', () => start(true));
    $('btn-continue').addEventListener('click', () => start(false));
  });

  hud.feed('歡迎來到蓮池村（3D 試作）', true);

  createSettings({ fx });

  // 除錯把手（僅本機 QA 用）
  window.G = { player, save, cam, monkey: monkeys[0], monkeys, combat };

  // ── 遊戲循環 ──
  const clock = new THREE.Clock();
  let t = 0;
  let fpsFrames = 0, fpsTime = 0, lastMs = 0;
  let autosaveT = 0;

  function loop() {
    requestAnimationFrame(loop);
    const frameStart = performance.now();
    const rawDt = Math.min(clock.getDelta(), 0.05);
    t += rawDt;

    const frozen = consumeFreeze(rawDt);   // 命中停頓：只凍世界角色
    const blocked = game.busy || dialogue.open || quiz.open;
    const dt = frozen ? 0 : rawDt;

    combat.update(rawDt, blocked || frozen);
    player.update(dt, input, cam.yaw, blocked);
    if (!frozen) {
      for (const mo of monkeys) mo.update(dt, player.pos(), (dmg) => game.onPlayerHurt(dmg), t);
      npcs.update(blocked ? 0 : dt, t);
      projectiles.update(dt, fx);
    }
    city.update(t);
    sky.update(t, rawDt);
    pond.update(t);
    grass.update(t);
    fx.update(rawDt);
    game.update(rawDt);

    cam.update(rawDt, input);
    engine.followShadow(player.pos());
    hud.update(cam.yaw);
    engine.render();
    input.endFrame();

    // FPS（右上）
    fpsFrames++;
    fpsTime += rawDt;
    lastMs = performance.now() - frameStart;
    if (fpsTime >= 0.5) {
      hud.fps(Math.round(fpsFrames / fpsTime), lastMs);
      fpsFrames = 0; fpsTime = 0;
    }
    autosaveT += rawDt;
    if (autosaveT > 12) { autosaveT = 0; game.autosave(); }
  }
  loop();
}

boot();
