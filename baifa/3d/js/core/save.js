// 存檔：schema_version＋鏈式遷移。網頁版 localStorage；App 版之後換 Filesystem，同一 schema。
const SAVE_KEY = 'baifa3d-save-v1';
const SCHEMA = 1;

/** @returns {object} 新開局的預設存檔 */
export function defaultSave() {
  return {
    schema_version: SCHEMA,
    hero: { name: '小居士', sect: null, lv: 1, xp: 0, hp: 100, hpMax: 100, mp: 100, mpMax: 100 },
    pos: null,              // [x, z]；null = 出生點
    flags: {
      chiefMet: false,      // 見過村長
      chiefDone: false,     // 村長任務完成（解鎖金剛掌）
      lampLit: false,       // 供過燈
      quizDone: false,      // 答過名相小考
      monkeySubdued: 0,     // 降伏猿猴次數
    },
    bag: [],                // 物品名稱列表（切片簡化）
    skills: { sect: '禪' }, // 切片示範：預設禪宗，可切淨土
    savedAt: 0,
  };
}

// 遷移鏈：v1 → v2 → …（之後版本往這裡加）
const MIGRATIONS = {};

function migrate(data) {
  let d = data;
  while (d.schema_version < SCHEMA) {
    const step = MIGRATIONS[d.schema_version];
    if (!step) return null;
    d = step(d);
  }
  return d;
}

/** @returns {object|null} 可用存檔，壞檔或版本過新回 null */
export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (typeof data.schema_version !== 'number') return null;
    if (data.schema_version > SCHEMA) return null; // 比程式新：拒載
    const d = migrate(data);
    if (!d || !d.hero || !d.flags) return null;
    // 缺欄位補預設
    return { ...defaultSave(), ...d, hero: { ...defaultSave().hero, ...d.hero }, flags: { ...defaultSave().flags, ...d.flags } };
  } catch {
    return null;
  }
}

export function writeSave(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...data, savedAt: Date.now() }));
    return true;
  } catch {
    return false;
  }
}
