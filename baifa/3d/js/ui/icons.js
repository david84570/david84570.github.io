// 技能圖示：SVG 手繪，換宗派整套跟著換（含配色）
// 設計原則：線形白圖徽＋宗派色光暈，深底上清楚可讀

function wrap(inner, accent, glowId) {
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="${glowId}" cx="50%" cy="45%" r="55%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="24" cy="24" r="21" fill="url(#${glowId})"/>
    ${inner}
  </svg>`;
}

const W = '#f5ead3';

export function skillIcon(id, accent = '#e8b64c') {
  const g = `g${id}`;
  switch (id) {
    case 'chan_palm': // 金剛掌：掌印＋剛勁放射
      return wrap(`
        <g stroke="${W}" stroke-width="2.1" fill="none" stroke-linecap="round">
          <path d="M17 34 V20 M21.5 33 V15 M26 33 V13.5 M30.5 33 V16 M34.5 34 V21"/>
          <path d="M15 34 q9 7 19 0 l0 -4 q-9 5 -19 0 z" fill="${W}" stroke="none"/>
          <path d="M8 12 L13 17 M40 12 L35 17 M24 5 V11" stroke="${accent}" stroke-width="2.4"/>
        </g>`, accent, g);
    case 'jingtu_palm': // 蓮花掌：掌心蓮
      return wrap(`
        <g stroke="${W}" stroke-width="2" fill="none" stroke-linecap="round">
          <path d="M18 35 V22 M22.5 34 V17 M27 34 V16 M31 35 V20"/>
          <path d="M16 35 q8 6 17 0 l0 -3.5 q-8 4.5 -17 0 z" fill="${W}" stroke="none"/>
        </g>
        <g fill="${accent}">
          <path d="M24 6 q3 4 0 8 q-3 -4 0 -8z"/>
          <path d="M18 9 q4 2 3 7 q-5 -1 -3 -7z"/>
          <path d="M30 9 q-4 2 -3 7 q5 -1 3 -7z"/>
        </g>`, accent, g);
    case 'chan_wave': // 無相波：一筆圓相（enso）
      return wrap(`
        <path d="M36 16 A14 14 0 1 0 38 27" stroke="${W}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <path d="M36 16 A14 14 0 1 0 38 27" stroke="${accent}" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0.7"/>
        <circle cx="24" cy="24" r="3" fill="${W}"/>`, accent, g);
    case 'jingtu_bullet': // 蓮花彈：盛開蓮
      return wrap(`
        <g fill="${W}">
          <path d="M24 10 q4.5 6 0 13 q-4.5 -7 0 -13z"/>
          <path d="M14 15 q6 2.5 6 10 q-7 -1.5 -6 -10z"/>
          <path d="M34 15 q-6 2.5 -6 10 q7 -1.5 6 -10z"/>
          <path d="M10 26 q6 -1 9 4 q-6 3 -9 -4z" opacity="0.85"/>
          <path d="M38 26 q-6 -1 -9 4 q6 3 9 -4z" opacity="0.85"/>
        </g>
        <path d="M15 33 q9 7 18 0" stroke="${accent}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <circle cx="24" cy="26" r="2.6" fill="${accent}"/>`, accent, g);
    case 'dash': // 神足通：疾風足
      return wrap(`
        <g stroke="${W}" stroke-width="2.6" fill="none" stroke-linecap="round">
          <path d="M10 20 H26 M7 27 H20 M12 34 H23"/>
          <path d="M28 14 q10 4 8 13 q-2 8 -11 8 q5 -4 5 -9 q0 -6 -7 -8 z" fill="${W}" stroke="none"/>
        </g>
        <circle cx="36" cy="14" r="3" fill="${accent}"/>`, accent, g);
    case 'potion': // 定力丹：丹珠
      return wrap(`
        <circle cx="24" cy="26" r="11" fill="none" stroke="${W}" stroke-width="2.6"/>
        <circle cx="24" cy="26" r="6" fill="${accent}" opacity="0.9"/>
        <path d="M20 22 q2 -3 7 -2" stroke="${W}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <path d="M24 9 q4 2 0 6 q-4 -4 0 -6z" fill="${W}"/>`, accent, g);
    case 'sect': // 換宗：法輪
      return wrap(`
        <g stroke="${W}" stroke-width="2.2" fill="none">
          <circle cx="24" cy="24" r="13"/>
          <circle cx="24" cy="24" r="4.5" fill="${accent}" stroke="none"/>
          <path d="M24 11 V37 M11 24 H37 M15 15 L33 33 M33 15 L15 33"/>
        </g>`, accent, g);
    case 'interact': // 互動：合掌
      return wrap(`
        <path d="M24 8 q-7 10 -4 26 l4 4 l4 -4 q3 -16 -4 -26z" fill="${W}"/>
        <path d="M24 12 V34" stroke="${accent}" stroke-width="1.6"/>`, accent, g);
    default:
      return wrap(`<circle cx="24" cy="24" r="10" fill="${W}"/>`, accent, g);
  }
}
