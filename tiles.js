/* ============================================================
 * tiles.js — 麻雀牌のSVG描画
 * 実物の牌（一般的な日本式リーチ麻雀牌）のデザインを参考に
 * ベクターで再現する。viewBox は 90x120。
 * ============================================================ */

const TILE_VB_W = 90;
const TILE_VB_H = 120;

/* 伝統的な牌の配色 */
const C = {
  blue:  '#1a4f9c',
  green: '#0e7a3c',
  red:   '#b3131a',
  navy:  '#16305c',
  black: '#1b1b1b',
  gold:  '#d9a02b',
};

const DARK = {
  '#1a4f9c': '#123a75',
  '#0e7a3c': '#0a5426',
  '#b3131a': '#7d0d12',
};

const MINCHO = "'Yu Mincho','YuMincho','Hiragino Mincho ProN','Hiragino Mincho Pro','MS Mincho','Songti SC','SimSun',serif";

/* ---------- 共有グラデーション定義 ---------- */

const TILE_DEFS_SVG = `
<svg id="tile-defs" aria-hidden="true" width="0" height="0" style="position:absolute;pointer-events:none">
  <defs>
    <linearGradient id="tfFace" x1="0.15" y1="0" x2="0.7" y2="1">
      <stop offset="0" stop-color="#fffef9"/>
      <stop offset="0.45" stop-color="#faf5e8"/>
      <stop offset="1" stop-color="#e6dcc2"/>
    </linearGradient>
    <linearGradient id="tfBody" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="#f2d885"/>
      <stop offset="0.45" stop-color="#dcae48"/>
      <stop offset="1" stop-color="#a9761f"/>
    </linearGradient>
    <linearGradient id="tfBack" x1="0.1" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#3f9b64"/>
      <stop offset="0.5" stop-color="#2a7a4b"/>
      <stop offset="1" stop-color="#175231"/>
    </linearGradient>
    <linearGradient id="tfGloss" x1="0" y1="0" x2="0.55" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/>
      <stop offset="0.42" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.10"/>
    </linearGradient>
  </defs>
</svg>`;

function injectTileDefs() {
  if (document.getElementById('tile-defs')) return;
  const holder = document.createElement('div');
  holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  holder.innerHTML = TILE_DEFS_SVG;
  document.body.appendChild(holder);
}

/* ---------- 牌の外形（象牙色の面＋黄色い胴体） ---------- */

function tileFrame(innerSVG) {
  return `<svg class="tile-svg" viewBox="0 0 ${TILE_VB_W} ${TILE_VB_H}" xmlns="http://www.w3.org/2000/svg">
  <rect x="1" y="8" width="88" height="111" rx="12" fill="url(#tfBody)"/>
  <rect x="1.5" y="8.5" width="87" height="110" rx="11.5" fill="none" stroke="rgba(90,55,10,.55)" stroke-width="1"/>
  <rect x="3" y="1.5" width="84" height="105" rx="10" fill="url(#tfFace)" stroke="#c3b795" stroke-width="1"/>
  <rect x="5.5" y="4" width="79" height="100" rx="8" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="1.4"/>
  <g class="tile-art">${innerSVG}</g>
  <rect x="3" y="1.5" width="84" height="105" rx="10" fill="url(#tfGloss)" pointer-events="none"/>
</svg>`;
}

function tileBackSVG() {
  return `<svg class="tile-svg" viewBox="0 0 ${TILE_VB_W} ${TILE_VB_H}" xmlns="http://www.w3.org/2000/svg">
  <rect x="1" y="8" width="88" height="111" rx="12" fill="url(#tfBody)"/>
  <rect x="3" y="1.5" width="84" height="105" rx="10" fill="url(#tfBack)" stroke="#0f3d24" stroke-width="1"/>
  <rect x="8" y="6.5" width="74" height="95" rx="7" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.6"/>
  <rect x="3" y="1.5" width="84" height="105" rx="10" fill="url(#tfGloss)" opacity="0.7" pointer-events="none"/>
</svg>`;
}

/* ---------- 筒子（同心円の点） ---------- */

function pinDot(cx, cy, r, color) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>
  <circle cx="${cx}" cy="${cy}" r="${(r * 0.62).toFixed(2)}" fill="#fffdf4"/>
  <circle cx="${cx}" cy="${cy}" r="${(r * 0.33).toFixed(2)}" fill="${color}"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="${(r * 0.08).toFixed(2)}"/>`;
}

// 一筒：大きな装飾円（花弁つき）
function pin1Art() {
  let petals = '';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = (45 + Math.cos(a) * 19.5).toFixed(1);
    const y = (55 + Math.sin(a) * 19.5).toFixed(1);
    petals += `<circle cx="${x}" cy="${y}" r="6" fill="${C.green}"/>`;
  }
  return `<circle cx="45" cy="55" r="31" fill="${C.blue}"/>
  <circle cx="45" cy="55" r="26.5" fill="#fffdf4"/>
  ${petals}
  <circle cx="45" cy="55" r="14" fill="${C.red}"/>
  <circle cx="45" cy="55" r="9" fill="#fffdf4"/>
  <circle cx="45" cy="55" r="5" fill="${C.blue}"/>
  <circle cx="45" cy="55" r="31" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/>`;
}

// 各筒子の点配置 [cx, cy, r, color]
const PIN_LAYOUT = {
  2: [[45, 31, 16, C.green], [45, 80, 16, C.blue]],
  3: [[22, 26, 14, C.green], [45, 55, 14, C.red], [68, 84, 14, C.blue]],
  4: [[25, 32, 15, C.green], [65, 32, 15, C.blue], [25, 80, 15, C.blue], [65, 80, 15, C.green]],
  5: [[24, 30, 13, C.green], [66, 30, 13, C.blue], [45, 56, 13, C.red],
      [24, 82, 13, C.blue], [66, 82, 13, C.green]],
  6: [[27, 22, 12, C.green], [63, 22, 12, C.green],
      [27, 55, 12, C.red], [63, 55, 12, C.red],
      [27, 88, 12, C.red], [63, 88, 12, C.red]],
  7: [[22, 20, 11, C.green], [45, 29, 11, C.green], [68, 38, 11, C.green],
      [26, 64, 11, C.red], [64, 64, 11, C.red],
      [26, 89, 11, C.red], [64, 89, 11, C.red]],
  8: [[28, 18, 10, C.blue], [62, 18, 10, C.blue],
      [28, 42, 10, C.blue], [62, 42, 10, C.blue],
      [28, 66, 10, C.blue], [62, 66, 10, C.blue],
      [28, 90, 10, C.blue], [62, 90, 10, C.blue]],
  9: [[22, 22, 11, C.green], [45, 22, 11, C.green], [68, 22, 11, C.green],
      [22, 55, 11, C.red], [45, 55, 11, C.red], [68, 55, 11, C.red],
      [22, 88, 11, C.blue], [45, 88, 11, C.blue], [68, 88, 11, C.blue]],
};

function pinArt(n) {
  if (n === 1) return pin1Art();
  return PIN_LAYOUT[n].map(d => pinDot(d[0], d[1], d[2], d[3])).join('');
}

/* ---------- 索子（竹） ---------- */

function bamboo(cx, cy, h, color, w) {
  w = w || 13;
  const top = cy - h / 2;
  const bot = cy + h / 2;
  const dark = DARK[color] || color;
  return `<rect x="${cx - w / 2}" y="${top}" width="${w}" height="${h}" rx="${w / 2}" fill="${color}"/>
  <rect x="${cx - w / 2 + 2.2}" y="${top + 4}" width="3" height="${h - 8}" rx="1.5" fill="rgba(255,255,255,.4)"/>
  <rect x="${cx - w / 2 - 1.2}" y="${cy - 2.4}" width="${w + 2.4}" height="4.8" rx="1.8" fill="${dark}"/>
  <ellipse cx="${cx}" cy="${top + 2.2}" rx="${w / 2 + 1.8}" ry="3.4" fill="${dark}"/>
  <ellipse cx="${cx}" cy="${bot - 2.2}" rx="${w / 2 + 1.8}" ry="3.4" fill="${dark}"/>
  <rect x="${cx - w / 2}" y="${top}" width="${w}" height="${h}" rx="${w / 2}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="0.8"/>`;
}

// 一索：竹に止まる鳥（孔雀／雀）
function sou1Art() {
  return `
  <!-- 止まり木 -->
  <path d="M24 95 Q45 100 70 92" stroke="${DARK[C.green]}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  <!-- 尾羽 -->
  <path d="M57 60 Q78 70 80 93" stroke="${C.green}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M57 60 Q73 76 70 95" stroke="${DARK[C.green]}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  <path d="M57 60 Q65 79 60 96" stroke="${C.green}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  <!-- 胴体 -->
  <path d="M33 40 Q21 53 25 68 Q29 85 45 86 Q59 85 61 67 Q62 50 51 40 Z" fill="${C.green}"/>
  <!-- 翼 -->
  <path d="M34 51 Q46 60 44 78 Q33 74 29 62 Z" fill="${DARK[C.green]}"/>
  <path d="M36 56 Q44 63 43 74" stroke="rgba(255,255,255,.35)" stroke-width="1.6" fill="none"/>
  <!-- 頭 -->
  <circle cx="38" cy="34" r="11.5" fill="${C.green}"/>
  <!-- 冠羽 -->
  <path d="M36 24 Q32 18 33 15" stroke="${C.red}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
  <path d="M40 23 Q41 17 43 15" stroke="${C.red}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
  <!-- くちばし -->
  <path d="M28.5 32 L18 36.5 L28.5 40 Z" fill="${C.gold}" stroke="rgba(0,0,0,.3)" stroke-width="0.8" stroke-linejoin="round"/>
  <path d="M18 36.5 L28.5 37.5" stroke="rgba(0,0,0,.3)" stroke-width="0.7"/>
  <!-- 目 -->
  <circle cx="35" cy="31" r="3" fill="#fffdf4"/>
  <circle cx="34.6" cy="31" r="1.9" fill="#111"/>
  <!-- 足 -->
  <path d="M40 86 L38 95 M50 85 L53 94" stroke="${C.gold}" stroke-width="2.6" stroke-linecap="round" fill="none"/>`;
}

// 各索子の竹配置 [cx, cy, h, color]
const SOU_LAYOUT = {
  2: [[45, 32, 40, C.green], [45, 79, 40, C.blue]],
  3: [[45, 28, 38, C.green], [28, 80, 38, C.green], [62, 80, 38, C.green]],
  4: [[28, 32, 40, C.green], [62, 32, 40, C.blue], [28, 80, 40, C.blue], [62, 80, 40, C.green]],
  5: [[24, 30, 36, C.green], [66, 30, 36, C.blue], [45, 56, 36, C.red],
      [24, 82, 36, C.blue], [66, 82, 36, C.green]],
  6: [[22, 32, 40, C.green], [45, 32, 40, C.green], [68, 32, 40, C.green],
      [22, 80, 40, C.blue], [45, 80, 40, C.blue], [68, 80, 40, C.blue]],
  7: [[45, 22, 30, C.red],
      [22, 57, 26, C.green], [45, 57, 26, C.green], [68, 57, 26, C.green],
      [22, 86, 26, C.green], [45, 86, 26, C.green], [68, 86, 26, C.green]],
  8: [[18, 32, 40, C.green, 11], [36, 32, 40, C.green, 11], [54, 32, 40, C.green, 11], [72, 32, 40, C.green, 11],
      [18, 80, 40, C.green, 11], [36, 80, 40, C.green, 11], [54, 80, 40, C.green, 11], [72, 80, 40, C.green, 11]],
  9: [[22, 24, 26, C.green], [45, 24, 26, C.green], [68, 24, 26, C.green],
      [22, 55, 26, C.red], [45, 55, 26, C.red], [68, 55, 26, C.red],
      [22, 86, 26, C.green], [45, 86, 26, C.green], [68, 86, 26, C.green]],
};

function souArt(n) {
  if (n === 1) return sou1Art();
  return SOU_LAYOUT[n].map(b => bamboo(b[0], b[1], b[2], b[3], b[4])).join('');
}

/* ---------- 萬子（漢数字＋萬） ---------- */

const MAN_NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];

function manArt(n) {
  return `<text x="45" y="36" text-anchor="middle" dominant-baseline="central"
    font-family="${MINCHO}" font-size="40" font-weight="600" fill="${C.black}">${MAN_NUMERALS[n - 1]}</text>
  <text x="45" y="78" text-anchor="middle" dominant-baseline="central"
    font-family="${MINCHO}" font-size="42" font-weight="600" fill="${C.red}">萬</text>`;
}

/* ---------- 字牌 ---------- */

function honorKanji(ch, color) {
  return `<text x="45" y="55" text-anchor="middle" dominant-baseline="central"
    font-family="${MINCHO}" font-size="62" font-weight="600" fill="${color}">${ch}</text>`;
}

// 白：実物と同じく漢字ではなく枠模様
function hakuArt() {
  return `<rect x="17" y="15" width="56" height="80" rx="3" fill="none" stroke="${C.navy}" stroke-width="5"/>
  <rect x="24.5" y="22.5" width="41" height="65" rx="2" fill="none" stroke="${C.navy}" stroke-width="1.8"/>
  <path d="M17 15 L26 24 M73 15 L64 24 M17 95 L26 86 M73 95 L64 86" stroke="${C.navy}" stroke-width="2.4" stroke-linecap="round"/>`;
}

const HONOR_ART = {
  27: () => honorKanji('東', C.navy),
  28: () => honorKanji('南', C.navy),
  29: () => honorKanji('西', C.navy),
  30: () => honorKanji('北', C.navy),
  31: hakuArt,
  32: () => honorKanji('發', C.green),
  33: () => honorKanji('中', C.red),
};

/* ---------- エントリポイント ---------- */

function tileSVG(t) {
  const suit = tileSuit(t);
  const n = tileNumber(t);
  let art;
  if (suit === 'man') art = manArt(n);
  else if (suit === 'pin') art = pinArt(n);
  else if (suit === 'sou') art = souArt(n);
  else art = HONOR_ART[t]();
  return tileFrame(art);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { tileSVG, tileBackSVG, injectTileDefs, TILE_DEFS_SVG };
}
