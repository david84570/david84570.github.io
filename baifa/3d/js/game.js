// 流程膠水：任務鏈（村長→降猴→供燈→小考）、互動、供燈儀式、掉落拾取、經驗升級、敗退
import * as THREE from 'three';
import { CHIEF, LAMP, MONKEY } from './data/dialogue-data.js';
import { QUIZ } from './data/quiz-data.js';
import { writeSave } from './core/save.js';
import { floatText, haptic, sfxBell, sfxPickup, sfxHurt, initAudio } from './combat/feel.js';

const XP_NEED = (lv) => Math.round(100 * Math.pow(lv, 1.6));

export function createGame(ctx) {
  const { save, player, cam, camera, input, hud, dialogue, quiz, fx, combat, city, npcs, monkeys } = ctx;

  let ceremonyT = 0;
  let busy = false; // 對話/儀式進行中
  const drops = []; // {x, z, items, beam}

  // 大字橫幅
  const banner = document.createElement('div');
  banner.style.cssText = `
    position: fixed; left: 0; right: 0; top: 30%; z-index: 60;
    text-align: center; pointer-events: none; opacity: 0;
    transition: opacity 600ms var(--ease-out);
  `;
  document.body.appendChild(banner);
  function showBanner(title, sub, ms = 2600) {
    banner.innerHTML = `
      <div style="font: 600 46px var(--font-ui); letter-spacing: 0.5em; text-indent: 0.5em;
        color: var(--gold-bright); text-shadow: 0 0 30px rgba(232,182,76,0.6), 0 2px 4px rgba(0,0,0,0.6);">${title}</div>
      <div style="margin-top: 10px; font: 400 18px var(--font-ui); letter-spacing: 0.3em;
        color: var(--paper); text-shadow: 0 1px 3px rgba(0,0,0,0.7);">${sub}</div>
    `;
    banner.style.opacity = '1';
    setTimeout(() => { banner.style.opacity = '0'; }, ms);
  }

  // ── 任務追蹤 ──
  function refreshQuest() {
    const f = save.flags;
    if (!f.chiefDone) hud.quest('蓮池村・初到和平區', '去北邊村長宅前，找村長德生（跟著小地圖金點）');
    else if (f.monkeySubdued < 1) hud.quest('村外的心猿', '出南門，降伏一隻掉舉猿猴（降伏非殺）');
    else if (!f.lampLit) hud.quest('一燈之約', '回村，到蓮池東邊的供燈台供燈');
    else if (!f.quizDone) hud.quest('名相小考', '到藏經閣前，答一題名相小考');
    else hud.quest('切片圓滿', '自由探索蓮池村——按「宗」鍵試試換宗派的手感');
  }

  function autosave() {
    const p = player.pos();
    save.pos = [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10];
    save.hero.hp = Math.round(player.hp);
    save.hero.mp = Math.round(player.mp);
    writeSave(save);
  }

  function gainXp(n) {
    save.hero.xp += n;
    floatText(camera, player.pos().clone().setY(player.pos().y + 2.2), `+${n} 經驗`, 'xp');
    let need = XP_NEED(save.hero.lv);
    while (save.hero.xp >= need) {
      save.hero.xp -= need;
      save.hero.lv += 1;
      player.hpMax += 12; player.hp = player.hpMax;
      player.mpMax += 6; player.mp = player.mpMax;
      save.hero.hpMax = player.hpMax; save.hero.mpMax = player.mpMax;
      fx.burst(player.pos().clone().setY(player.pos().y + 1.2), '#ffd97a', 36, 6, -4, 0.8, 0.34);
      showBanner('境 界 提 升', `Lv.${save.hero.lv}　身心輕安`, 2000);
      sfxBell();
      need = XP_NEED(save.hero.lv);
    }
  }

  // ── 村長對話 ──
  async function talkChief() {
    busy = true;
    if (!save.flags.chiefDone) {
      await dialogue.show({ name: `${CHIEF.title}・${CHIEF.name}`, lines: CHIEF.meet, options: [{ label: CHIEF.meetChoice.label, value: 'ok' }] });
      await dialogue.show({ name: CHIEF.meetChoice.reply.name, lines: [CHIEF.meetChoice.reply.text] });
      save.flags.chiefMet = true;
      save.flags.chiefDone = true;
      save.points = (save.points || 0) + 2;
      save.bag.push('定力丹', '定力丹');
      npcs.chief.setDone(true);
      hud.feed(CHIEF.chatLine, true);
      hud.feed('習得：金剛掌（F）', true);
      showBanner('習 得 武 學', '金剛掌——應無所住而生其心', 2400);
      sfxBell();
      gainXp(Math.round(XP_NEED(save.hero.lv) * 0.4));
      hud.refreshLocks();
      refreshQuest();
      autosave();
    } else {
      await dialogue.show({ name: `${CHIEF.title}・${CHIEF.name}`, lines: CHIEF.after });
    }
    busy = false;
  }

  // ── 供燈儀式 ──
  function startCeremony() {
    busy = true;
    ceremonyT = 3.4;
    const lamps = city.altar.userData.lamps;
    lamps.forEach((flame, i) => {
      setTimeout(() => {
        flame.material.opacity = 1;
        fx.burst(flame.getWorldPosition(new THREE.Vector3()), '#ffd97a', 6, 1.2, 0.5, 0.6, 0.2);
      }, 250 + i * 240);
    });
    sfxBell();
    setTimeout(() => sfxBell(true), 1400);
    showBanner(LAMP.lines[0].replace(/ /g, '　'), `${LAMP.sutra}（出處待核）`, 3000);
    const altarPos = city.altar.position.clone();
    setTimeout(() => {
      fx.petals(altarPos.clone().setY(altarPos.y + 1.5), 26);
      fx.ascend(altarPos, '#ffe3a0', 36);
    }, 1200);
    setTimeout(() => {
      save.flags.lampLit = true;
      save.points = (save.points || 0) + 2;
      save.bag.push('《金剛經》碎片');
      hud.feed(LAMP.lines[4], true);
      hud.feed('武學點 +2・《金剛經》碎片 ×1', true);
      hud.feed('習得：蓮花彈（1）——換宗鈕出現了', true);
      showBanner(LAMP.lines[2].replace(/ /g, '　'), '習得淨土武學・可切換宗派', 2800);
      gainXp(Math.round(XP_NEED(save.hero.lv) * 0.4));
      hud.refreshLocks();
      refreshQuest();
      autosave();
      busy = false;
    }, 3400);
  }

  // ── 名相小考 ──
  async function doQuiz() {
    busy = true;
    const { correct } = await quiz.show(QUIZ[0]); // 掉舉題，正好對切片的猴
    if (correct) {
      save.points = (save.points || 0) + 1;
      hud.feed('名相小考答對，武學點 +1', true);
    } else {
      hud.feed('答錯不扣分——解析讀過就是收穫', false);
    }
    save.flags.quizDone = true;
    refreshQuest();
    autosave();
    if (save.flags.monkeySubdued > 0 && save.flags.lampLit) {
      setTimeout(() => showBanner('切 片 圓 滿', '蓮池村 3D 試作流程走完——自由探索', 3200), 600);
    }
    busy = false;
  }

  // ── 降伏猿猴（combat 回呼） ──
  function onSubdue(enemy, hitPos) {
    haptic(60);
    sfxBell(true);
    fx.ascend(enemy.pos().clone(), '#ffe3a0', 34);
    floatText(camera, hitPos.clone().setY(hitPos.y + 0.8), `掉舉 → ${MONKEY.orb}`, 'xp', 1.5);
    hud.feed(`降伏掉舉猿猴——牠化作「${MONKEY.orb}」散去`, true);
    save.flags.monkeySubdued += 1;
    gainXp(34);

    // 掉落：首次保底一件白裝＋草藥，之後照原型機率
    const items = [];
    if (save.flags.monkeySubdued === 1) {
      items.push(`${MONKEY.dropTable.weapon[0]}（白）`, '草藥');
    } else {
      if (Math.random() < MONKEY.dropRates.equipment) {
        const slots = Object.keys(MONKEY.dropTable);
        const slot = slots[Math.floor(Math.random() * slots.length)];
        const r = Math.random();
        const tier = r < MONKEY.rarity.blue ? 2 : r < MONKEY.rarity.blue + MONKEY.rarity.green ? 1 : 0;
        items.push(`${MONKEY.dropTable[slot][tier]}（${['白', '綠', '藍'][tier]}）`);
      }
      if (Math.random() < MONKEY.dropRates.herb) items.push('草藥');
    }
    if (items.length) {
      const pos = enemy.pos().clone();
      const beam = fx.beam(pos);
      drops.push({ x: pos.x, z: pos.z, items, beam });
      hud.feed('掉落了東西——走過去拾取', false);
    }
    refreshQuest();
    autosave();
  }

  // ── 玩家受擊／敗退 ──
  function onPlayerHurt(dmg) {
    player.hp = Math.max(0, player.hp - dmg);
    sfxHurt();
    haptic(25);
    cam.shake(0.1, 0.15);
    floatText(camera, player.pos().clone().setY(player.pos().y + 1.9), `-${dmg}`, 'hurt');
    if (player.hp <= 0) {
      player.hp = Math.round(player.hpMax * 0.5);
      player.mp = player.mpMax;
      const sp = [0, 35];
      player.group.position.set(sp[0], 0, sp[1]);
      hud.feed('敗退——回蓮池村調息（不是死亡，歇口氣再來）', false);
      autosave();
    }
  }

  // ── 互動偵測 ──
  let currentHint = null;
  let interactLock = 0; // 對話剛關閉時吞掉殘留的 E，避免立刻重開
  function update(dt) {
    if (ceremonyT > 0) ceremonyT -= dt;

    // 拾取（走近自動撿）
    const pp = player.pos();
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (Math.hypot(d.x - pp.x, d.z - pp.z) < 1.3) {
        for (const it of d.items) {
          save.bag.push(it.replace(/（.*）/, ''));
          hud.feed(`獲得 ${it}`, true);
        }
        sfxPickup();
        d.beam.remove();
        drops.splice(i, 1);
        autosave();
      }
    }

    if (busy) {
      hud.hint(null);
      input.state.actions = {};
      interactLock = 0.35;
      return;
    }
    if (interactLock > 0) {
      interactLock -= dt;
      input.state.actions.interact = false;
    }

    // 最近互動點
    let best = null, bestD = Infinity;
    const candidates = [
      { x: npcs.chief.x, z: npcs.chief.z, r: npcs.chief.r, label: `與村長德生交談`, act: talkChief },
      ...city.interactables.map((it) => ({
        x: it.x, z: it.z, r: it.r,
        label: it.type === 'altar' ? (save.flags.lampLit ? '供燈台（燈已長明）' : '供燈') : it.label,
        act: it.type === 'altar'
          ? (save.flags.lampLit ? () => hud.feed('燈已長明，照著村子', false) : startCeremony)
          : it.type === 'flavor'
            ? () => hud.feed(it.text, false)
            : it.id === 'library' && save.flags.lampLit && !save.flags.quizDone
              ? doQuiz
              : () => hud.feed(it.label, false),
        labelOverride: it.id === 'library' && save.flags.lampLit && !save.flags.quizDone ? '名相小考' : null,
      })),
    ];
    for (const c of candidates) {
      const d = Math.hypot(c.x - pp.x, c.z - pp.z);
      if (d < c.r && d < bestD) { bestD = d; best = c; }
    }
    if (best) {
      hud.hint(best.labelOverride || best.label, 'E');
      currentHint = best;
      if (input.take('interact')) {
        initAudio();
        best.act();
      }
    } else {
      hud.hint(null);
      currentHint = null;
      input.state.actions.interact = false;
    }
  }

  refreshQuest();
  hud.refreshLocks();
  hud.setMapTargets({ monsters: monkeys, chief: { x: npcs.chief.x, z: npcs.chief.z } });

  // 換宗示範：禪 ⇄ 淨土，整套技能表現跟著換
  hud.onSectSwitch = () => {
    const next = combat.sect === '禪' ? '淨土' : '禪';
    combat.setSect(next);
    hud.rebuildSkills();
    hud.feed(`改修${next}——同一鍵位，招式全換（${next === '淨土' ? '蓮花掌／蓮花彈' : '金剛掌／無相波'}）`, true);
    showBanner(next === '淨土' ? '淨 土 宗' : '禪 宗', next === '淨土' ? '一心念佛・蓮華化生' : '直指人心・見性成佛', 1800);
    autosave();
  };

  window.addEventListener('beforeunload', autosave);

  return {
    update,
    onSubdue,
    onPlayerHurt,
    get busy() { return busy; },
    autosave,
  };
}
