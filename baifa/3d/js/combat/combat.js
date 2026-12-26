// 戰鬥控制：資料驅動技能施放、冷卻、命中結算（打擊感三拍在命中幀對齊）
import { SECTS, UNIVERSAL, power } from './skills-data.js';
import { hitStop, haptic, floatText, sfxSwing, sfxHit, sfxMonkey, sfxPickup } from './feel.js';
import { lerpAngle } from '../core/util.js';

export function createCombat({ player, cam, camera, input, fx, projectiles, enemies, save, onSubdue, feed }) {
  const cds = {};             // skillId → 剩餘秒
  const pending = [];         // {t, fn} 出手後等命中幀
  let combo = 0, comboT = 0;
  let potionCd = 0;

  const api = {
    sect: save.skills.sect || '禪',
    get skills() { return SECTS[api.sect].skills; },

    unlocked(slot) {
      if (slot === 'attack') return save.flags.chiefDone;
      if (slot === 'skill1') return save.flags.lampLit;
      if (slot === 'potion') return (save.bag.filter((x) => x === '定力丹').length > 0);
      return true;
    },

    cooldown(slot) {
      if (slot === 'potion') return potionCd;
      const sk = api.skills[slot];
      return sk ? (cds[sk.id] || 0) : 0;
    },

    setSect(sect) {
      api.sect = sect;
      save.skills.sect = sect;
      player.setSectColor(SECTS[sect].robe);
    },

    update(dt, blocked) {
      for (const k of Object.keys(cds)) cds[k] = Math.max(0, cds[k] - dt);
      potionCd = Math.max(0, potionCd - dt);
      comboT -= dt;
      if (comboT <= 0) combo = 0;

      for (let i = pending.length - 1; i >= 0; i--) {
        pending[i].t -= dt;
        if (pending[i].t <= 0) {
          const { fn } = pending[i];
          pending.splice(i, 1);
          fn();
        }
      }
      if (blocked) return;

      if (input.take('attack')) cast('attack');
      if (input.take('skill1')) cast('skill1');
      if (input.take('dash')) {
        if (player.tryDash()) sfxSwing();
      }
      if (input.take('potion')) usePotion();
    },
  };

  function cast(slot) {
    const sk = api.skills[slot];
    if (!sk || !api.unlocked(slot)) {
      if (sk && !api.unlocked(slot)) feed(slot === 'attack' ? '尚未習得掌法——先去見村長德生' : '尚未習得——供燈之後自會明白', false);
      return;
    }
    if ((cds[sk.id] || 0) > 0) return;
    if (sk.mpCost && player.mp < sk.mpCost) { feed('定力不足', false); return; }
    cds[sk.id] = sk.cd;
    if (sk.mpCost) player.mp -= sk.mpCost;

    // 面向最近的敵人（soft lock）
    const list = enemies().filter((e) => e.alive);
    let nearest = null, nd = Infinity;
    const pp = player.pos();
    for (const e of list) {
      const ep = e.pos();
      const d = Math.hypot(ep.x - pp.x, ep.z - pp.z);
      if (d < nd) { nd = d; nearest = e; }
    }
    if (nearest && nd < (sk.type === 'melee' ? 5 : sk.range)) {
      const ep = nearest.pos();
      player.heading = Math.atan2(ep.x - pp.x, ep.z - pp.z);
      player.group.rotation.y = player.heading;
    }

    player.playAttack(sk.type === 'melee' ? 'melee' : 'cast', Math.max(0.3, sk.windup + 0.22));
    sfxSwing();

    pending.push({
      t: sk.windup,
      fn: () => {
        if (sk.type === 'melee') {
          let hitAny = false;
          for (const e of enemies()) {
            if (!e.alive) continue;
            const ep = e.pos();
            const d = Math.hypot(ep.x - pp.x, ep.z - pp.z);
            if (d > sk.range + e.radius) continue;
            const dir = Math.atan2(ep.x - pp.x, ep.z - pp.z);
            let diff = Math.abs(dir - player.heading) % (Math.PI * 2);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff > sk.arc) continue;
            const hp = ep.clone(); hp.y += 1.0;
            hitEnemy(e, sk, hp);
            hitAny = true;
          }
          if (!hitAny) {
            // 空揮也要有去向感：面前小氣勁
            const fx0 = player.pos().clone();
            fx0.x += Math.sin(player.heading) * 1.6;
            fx0.z += Math.cos(player.heading) * 1.6;
            fx0.y += 1.1;
            fx.burst(fx0, sk.vfx.color, 5, 2, -3, 0.3, 0.18);
          }
        } else {
          projectiles.fire(player.pos(), player.heading, sk, enemies, (e, pos) => hitEnemy(e, sk, pos));
        }
      },
    });
  }

  function hitEnemy(e, sk, hitPos) {
    const heroLv = save.hero.lv;
    const crit = Math.random() < 0.1;
    let dmg = power(sk.dmg, 1, heroLv) * (0.92 + Math.random() * 0.16);
    if (crit) dmg *= 1.5;
    dmg = Math.round(dmg);

    const dirFrom = Math.atan2(e.pos().x - player.pos().x, e.pos().z - player.pos().z);
    const subdued = e.hurt(dmg, dirFrom, sk.feel.knock);

    // ── 命中幀：三拍同時 ──
    hitStop(sk.feel.hitStop * (crit ? 1.4 : 1));
    cam.shake(sk.feel.shake * (crit ? 1.6 : 1), 0.18);
    haptic(crit ? 40 : 16);
    combo = Math.min(combo + 1, 4);
    comboT = 1.2;
    sfxHit(sk.feel.sfx, combo - 1);
    sfxMonkey();
    fx.burst(hitPos, sk.vfx.color, sk.vfx.burst, 5.5, -7, 0.5);
    if (sk.vfx.petals) fx.petals(hitPos, 10);
    if (sk.vfx.print) fx.palmPrint(hitPos, player.heading, sk.vfx.color);
    floatText(camera, hitPos, String(dmg), crit ? 'dmg' : 'dmg', crit ? 1.5 : 1 + Math.min(dmg / 120, 0.4));

    if (subdued) onSubdue(e, hitPos);
  }

  function usePotion() {
    if (potionCd > 0) return;
    const idx = save.bag.indexOf('定力丹');
    if (idx < 0) { feed('沒有定力丹了', false); return; }
    save.bag.splice(idx, 1);
    potionCd = UNIVERSAL.potion.cd;
    player.hp = Math.min(player.hpMax, player.hp + UNIVERSAL.potion.heal);
    sfxPickup();
    fx.petals(player.pos().clone(), 8);
    floatText(camera, player.pos().clone().setY(player.pos().y + 2), `+${UNIVERSAL.potion.heal}`, 'xp', 1.1);
    feed('服下定力丹，心神稍定', true);
  }

  return api;
}
