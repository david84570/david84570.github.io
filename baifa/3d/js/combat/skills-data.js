// 技能表：資料驅動（宗派／鍵位／傷害／冷卻／彈道／特效／打擊感／進化段）
// 依家維 2026-12-26「八宗技能差異化」與「打擊感」定案；數值基準取審核報告附錄建議值。
// 切片僅實作 禪、淨土 兩宗的第一段；禪宗「無相波」為試作代位，待寫入資料庫後定案。

export const UNIVERSAL = {
  dash: { id: 'dash', name: '神足通', key: 'Space', mpCost: 18, cd: 1.1 },
  potion: { id: 'potion', name: '定力丹', key: '5', heal: 45, cd: 8 },
};

export const SECTS = {
  禪: {
    name: '禪宗',
    color: '#3a4448',          // 墨黑
    accent: '#b8c4c0',
    robe: '#3f4a4e',
    skills: {
      attack: {
        id: 'chan_palm', key: 'F', name: '金剛掌', stage: 1, stageName: '初學・單發',
        type: 'melee', dmg: 32, cd: 0.8, mpCost: 0, range: 2.3, arc: 1.3,
        windup: 0.14,
        feel: { hitStop: 70, shake: 0.16, sfx: 'woodfish', hurtDir: 'back', knock: 1.6 },
        vfx: { color: '#5a6a6e', burst: 22, print: true }, // 墨色掌印
      },
      skill1: {
        id: 'chan_wave', key: '1', name: '無相波（試作代位）', stage: 1, stageName: '初學',
        type: 'projectile', dmg: 24, cd: 1.1, mpCost: 14, range: 16,
        windup: 0.2,
        projectile: { speed: 13, radius: 0.55, color: '#4a5458', trail: '#8a9a96', kind: 'ring' },
        feel: { hitStop: 55, shake: 0.12, sfx: 'woodfish', hurtDir: 'back', knock: 1.2 },
        vfx: { color: '#6a7a76', burst: 16 },
      },
    },
  },
  淨土: {
    name: '淨土宗',
    color: '#e8b64c',          // 金黃
    accent: '#ffd97a',
    robe: '#b08a3e',
    skills: {
      attack: {
        id: 'jingtu_palm', key: 'F', name: '蓮花掌', stage: 1, stageName: '初學・單發',
        type: 'melee', dmg: 20, cd: 0.45, mpCost: 0, range: 2.1, arc: 1.4,
        windup: 0.1,
        feel: { hitStop: 45, shake: 0.1, sfx: 'lotus', hurtDir: 'back', knock: 1.0 },
        vfx: { color: '#f0b7c8', burst: 16, petals: true },
      },
      skill1: {
        id: 'jingtu_bullet', key: '1', name: '蓮花彈', stage: 1, stageName: '初學・單發',
        type: 'projectile', dmg: 16, cd: 0.65, mpCost: 10, range: 18,
        windup: 0.16,
        projectile: { speed: 16, radius: 0.4, color: '#f3b9c6', trail: '#ffd9e2', kind: 'lotus' },
        feel: { hitStop: 50, shake: 0.1, sfx: 'lotus', hurtDir: 'back', knock: 0.9 },
        vfx: { color: '#f0b7c8', burst: 20, petals: true },
      },
    },
  },
};

/** 傷害公式（照 v3 企劃書）：round(base × (1+0.08×(技能Lv-1)) × (1+0.08×(人物Lv-1)) × (1+0.005×智慧)) */
export function power(base, skillLv, heroLv, wis = 0) {
  return Math.round(base * (1 + 0.08 * (skillLv - 1)) * (1 + 0.08 * (heroLv - 1)) * (1 + 0.005 * wis));
}
