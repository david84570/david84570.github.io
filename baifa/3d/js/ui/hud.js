// HUD：狀態條、小地圖、技能列（扇形冷卻＋秒數）、任務追蹤、江湖訊息、互動提示
import { skillIcon } from './icons.js';
import { SECTS } from '../combat/skills-data.js';

const $ = (id) => document.getElementById(id);

export function createHud({ save, player, combat, landmarks, input }) {
  const hud = $('hud');
  const feedBox = $('feed');
  const mm = $('minimap');
  const mmCtx = mm.getContext('2d');
  const hint = $('interact-hint');
  // 手機沒有 E 鍵：點提示本身＝互動
  hint.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    input.state.actions.interact = true;
  });
  const skillbar = $('skillbar');

  // 頭像：畫一個簡筆小居士
  drawAvatar($('avatar'));

  // ── 技能列 ──
  const SLOTS = [
    { slot: 'potion', key: '5', cls: '' },
    { slot: 'skill1', key: '1', cls: '' },
    { slot: 'dash', key: '␣', cls: '' },
    { slot: 'attack', key: 'F', cls: 'main' },
  ];
  const btns = {};
  function buildSkillbar() {
    skillbar.innerHTML = '';
    const sect = SECTS[combat.sect];
    for (const def of SLOTS) {
      const b = document.createElement('div');
      b.className = `skill-btn ${def.cls}`;
      let iconId;
      if (def.slot === 'dash') iconId = 'dash';
      else if (def.slot === 'potion') iconId = 'potion';
      else iconId = sect.skills[def.slot]?.id;
      b.innerHTML = `${skillIcon(iconId, sect.accent)}<span class="key">${def.key}</span><span class="cd"></span>`;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        input.fire(def.slot === 'attack' ? 'attack' : def.slot === 'skill1' ? 'skill1' : def.slot);
      });
      skillbar.appendChild(b);
      btns[def.slot] = b;
    }
    // 換宗鈕（供燈後出現）
    const sw = document.createElement('div');
    sw.className = 'skill-btn';
    sw.style.width = '44px';
    sw.style.height = '44px';
    sw.id = 'btn-sect';
    sw.innerHTML = `${skillIcon('sect', sect.accent)}<span class="key">宗</span>`;
    sw.title = '切換宗派';
    sw.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      api.onSectSwitch?.();
    });
    skillbar.insertBefore(sw, skillbar.firstChild);
    btns.sect = sw;
  }
  buildSkillbar();

  const api = {
    onSectSwitch: null,
    show() { hud.classList.remove('hidden'); },
    hide() { hud.classList.add('hidden'); },

    rebuildSkills() { buildSkillbar(); api.refreshLocks(); },

    refreshLocks() {
      for (const def of SLOTS) {
        const b = btns[def.slot];
        if (!b) continue;
        const locked = def.slot === 'dash' ? false : !combat.unlocked(def.slot);
        b.classList.toggle('locked', locked);
      }
      btns.sect.style.display = save.flags.lampLit ? '' : 'none';
    },

    feed(msg, gold = false) {
      const line = document.createElement('div');
      line.className = 'feed-line' + (gold ? ' gold' : '');
      line.textContent = msg;
      feedBox.appendChild(line);
      while (feedBox.children.length > 6) feedBox.firstChild.remove();
      setTimeout(() => { line.style.opacity = '0.4'; }, 5000);
    },

    quest(title, body) {
      $('quest-title').textContent = title;
      $('quest-body').textContent = body;
    },

    hint(text, key = 'E') {
      if (!text) { hint.classList.add('hidden'); return; }
      hint.innerHTML = `<b>${key}</b>　${text}`;
      hint.classList.remove('hidden');
    },

    fps(v, ms) {
      $('fps').textContent = `${v} fps · ${ms.toFixed(1)} ms`;
    },

    update(camYaw) {
      // 條
      const h = save.hero;
      $('hero-name').textContent = h.name;
      $('hero-lv').textContent = `Lv.${h.lv}`;
      $('bar-hp').style.width = `${(player.hp / player.hpMax) * 100}%`;
      $('bar-mp').style.width = `${(player.mp / player.mpMax) * 100}%`;
      const need = Math.round(100 * Math.pow(h.lv, 1.6));
      $('bar-xp').style.width = `${Math.min(100, (h.xp / need) * 100)}%`;

      // 冷卻：扇形掃過＋秒數
      for (const def of SLOTS) {
        const b = btns[def.slot];
        if (!b) continue;
        const total = def.slot === 'potion' ? 8 : def.slot === 'dash' ? 1.1 : (SECTS[combat.sect].skills[def.slot]?.cd ?? 1);
        const left = def.slot === 'dash' ? player.dashCd : combat.cooldown(def.slot);
        const cdEl = b.querySelector('.cd');
        if (left > 0.03) {
          b.classList.add('cooling');
          const frac = 1 - left / total;
          cdEl.style.background = `conic-gradient(transparent ${frac * 360}deg, rgba(10,18,20,0.72) ${frac * 360}deg)`;
          cdEl.textContent = left >= 1 ? left.toFixed(1) : left.toFixed(1);
        } else {
          b.classList.remove('cooling');
        }
      }
      drawMinimap(camYaw);
    },
  };

  // ── 小地圖 ──
  let mmTargets = { monsters: [], chief: null };
  api.setMapTargets = (t) => { mmTargets = { ...mmTargets, ...t }; };

  function drawMinimap(camYaw) {
    const W2 = mm.width, C = W2 / 2;
    const k = C / 80; // 世界 80m → 半徑
    mmCtx.clearRect(0, 0, W2, W2);
    mmCtx.save();
    mmCtx.beginPath();
    mmCtx.arc(C, C, C - 3, 0, Math.PI * 2);
    mmCtx.clip();
    mmCtx.fillStyle = 'rgba(14,35,40,0.6)';
    mmCtx.fillRect(0, 0, W2, W2);

    const p = player.pos();
    const toMap = (x, z) => [C + (x - p.x) * k, C + (z - p.z) * k];

    // 蓮池
    const [px, pz] = toMap(landmarks.pond.x, landmarks.pond.z);
    mmCtx.fillStyle = 'rgba(105,198,168,0.55)';
    mmCtx.beginPath(); mmCtx.arc(px, pz, landmarks.pond.r * k, 0, Math.PI * 2); mmCtx.fill();
    // 建物
    mmCtx.font = '9px "Songti TC", serif';
    mmCtx.textAlign = 'center';
    for (const b of landmarks.buildings) {
      const [bx, bz] = toMap(b.x, b.z);
      mmCtx.fillStyle = 'rgba(232,182,76,0.9)';
      mmCtx.fillRect(bx - 3, bz - 3, 6, 6);
      mmCtx.fillStyle = '#f5ead3';
      mmCtx.fillText(b.label, bx, bz - 5);
    }
    // 城門、供燈台
    const [gx, gz] = toMap(landmarks.gate.x, landmarks.gate.z);
    mmCtx.fillStyle = '#d9b36a';
    mmCtx.fillRect(gx - 4, gz - 2, 8, 4);
    const [ax, az] = toMap(landmarks.altar.x, landmarks.altar.z);
    mmCtx.fillStyle = save.flags.lampLit ? '#ffd97a' : '#f5ead3';
    mmCtx.beginPath(); mmCtx.arc(ax, az, 3, 0, Math.PI * 2); mmCtx.fill();
    // 村長（金點＋!）
    if (mmTargets.chief) {
      const [cx2, cz2] = toMap(mmTargets.chief.x, mmTargets.chief.z);
      mmCtx.fillStyle = '#ffd97a';
      mmCtx.beginPath(); mmCtx.arc(cx2, cz2, 3.4, 0, Math.PI * 2); mmCtx.fill();
      if (!save.flags.chiefDone) {
        mmCtx.fillStyle = '#ffd97a';
        mmCtx.font = 'bold 12px sans-serif';
        mmCtx.fillText('!', cx2, cz2 - 5);
        mmCtx.font = '9px "Songti TC", serif';
      }
    }
    // 怪（紅點）
    mmCtx.fillStyle = '#e05a4a';
    for (const mo of mmTargets.monsters) {
      if (!mo.alive) continue;
      const mp = mo.pos();
      const [mx2, mz2] = toMap(mp.x, mp.z);
      mmCtx.beginPath(); mmCtx.arc(mx2, mz2, 3, 0, Math.PI * 2); mmCtx.fill();
    }
    // 玩家箭頭＋視野錐（中心）——光錐跟主角面向走，走哪邊照哪邊
    mmCtx.save();
    mmCtx.translate(C, C);
    mmCtx.rotate(Math.PI - player.heading);
    const cone = mmCtx.createRadialGradient(0, 0, 2, 0, 0, 26);
    cone.addColorStop(0, 'rgba(255,255,255,0.3)');
    cone.addColorStop(1, 'rgba(255,255,255,0)');
    mmCtx.fillStyle = cone;
    mmCtx.beginPath();
    mmCtx.moveTo(0, 0);
    mmCtx.arc(0, 0, 26, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
    mmCtx.fill();
    mmCtx.fillStyle = '#ffffff';
    mmCtx.beginPath();
    mmCtx.moveTo(0, -6); mmCtx.lineTo(4.4, 5); mmCtx.lineTo(0, 2.6); mmCtx.lineTo(-4.4, 5);
    mmCtx.closePath(); mmCtx.fill();
    mmCtx.restore();
    mmCtx.restore();
    // 指北
    mmCtx.fillStyle = '#f5ead3';
    mmCtx.font = 'bold 10px sans-serif';
    mmCtx.textAlign = 'center';
    mmCtx.fillText('N', C, 12);
  }

  return api;
}

function drawAvatar(el) {
  const c = document.createElement('canvas');
  c.width = 112; c.height = 112;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(56, 46, 6, 56, 56, 60);
  bg.addColorStop(0, '#2a4a52');
  bg.addColorStop(1, '#13282d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 112, 112);
  // 小居士簡筆：臉＋短髮＋衣領
  g.fillStyle = '#e8c49a';
  g.beginPath(); g.arc(56, 56, 26, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4a3d33';
  g.beginPath(); g.arc(56, 48, 27, Math.PI, Math.PI * 2); g.fill();
  g.fillStyle = '#20242a';
  g.beginPath(); g.arc(46, 60, 2.6, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(66, 60, 2.6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#b98a62';
  g.lineWidth = 2;
  g.beginPath(); g.arc(56, 68, 6, 0.2, Math.PI - 0.2); g.stroke();
  g.fillStyle = '#8a8378';
  g.beginPath();
  g.moveTo(26, 112); g.quadraticCurveTo(56, 78, 86, 112);
  g.fill();
  g.strokeStyle = '#e8b64c';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(40, 104); g.quadraticCurveTo(56, 88, 72, 104);
  g.stroke();
  el.style.backgroundImage = `url(${c.toDataURL()})`;
}
