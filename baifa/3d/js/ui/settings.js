// 設定：音效／震動／特效 三開關（打擊感定案：驗收要能分開關；手機震動可關）
import { setSfx, setHaptics } from '../combat/feel.js';

const KEY = 'baifa3d-settings';

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { sfx: s.sfx !== false, haptics: s.haptics !== false, vfx: s.vfx !== false };
  } catch {
    return { sfx: true, haptics: true, vfx: true };
  }
}

export function createSettings({ fx }) {
  const st = load();
  const apply = () => {
    setSfx(st.sfx);
    setHaptics(st.haptics);
    fx.setEnabled(st.vfx);
    localStorage.setItem(KEY, JSON.stringify(st));
  };
  apply();

  const hud = document.getElementById('hud');

  // ⚙ 鈕（小地圖下方）
  const btn = document.createElement('button');
  btn.id = 'btn-settings';
  btn.textContent = '⚙';
  btn.setAttribute('aria-label', '設定');
  hud.appendChild(btn);

  // 面板
  const panel = document.createElement('div');
  panel.id = 'settings-panel';
  panel.className = 'hidden';
  panel.innerHTML = `
    <div class="st-title">設 定</div>
    <label class="st-row"><span>音效</span><input type="checkbox" data-k="sfx"></label>
    <label class="st-row"><span>震動（手機）</span><input type="checkbox" data-k="haptics"></label>
    <label class="st-row"><span>打擊特效</span><input type="checkbox" data-k="vfx"></label>
  `;
  hud.appendChild(panel);

  const sync = () => {
    panel.querySelectorAll('input[data-k]').forEach((el) => { el.checked = st[el.dataset.k]; });
  };
  sync();

  btn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    panel.classList.toggle('hidden');
    sync();
  });
  panel.addEventListener('pointerdown', (e) => e.stopPropagation());
  panel.addEventListener('change', (e) => {
    const k = e.target.dataset?.k;
    if (!k) return;
    st[k] = e.target.checked;
    apply();
  });

  return { get state() { return { ...st }; } };
}
