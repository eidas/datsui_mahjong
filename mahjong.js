/* ============================================================
 * mahjong.js — 純ロジック層（DOM非依存）
 * 牌表現: 0-8=萬子1-9, 9-17=筒子1-9, 18-26=索子1-9, 27-33=字牌(東南西北白發中)
 * ============================================================ */

const TILE_KINDS = 34;
const HONOR_START = 27;
const HONOR_NAMES = ['東', '南', '西', '北', '白', '發', '中'];

function tileSuit(t) {
  if (t < 9) return 'man';
  if (t < 18) return 'pin';
  if (t < 27) return 'sou';
  return 'honor';
}

function tileNumber(t) {
  return t < 27 ? (t % 9) + 1 : 0;
}

function tileLabel(t) {
  if (t >= HONOR_START) return HONOR_NAMES[t - HONOR_START];
  const n = tileNumber(t);
  const suit = { man: '萬', pin: '筒', sou: '索' }[tileSuit(t)];
  return n + suit;
}

function buildWall(rng) {
  const wall = [];
  for (let t = 0; t < TILE_KINDS; t++) {
    for (let i = 0; i < 4; i++) wall.push(t);
  }
  shuffle(wall, rng || Math.random);
  return wall;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function tileCounts(tiles) {
  const c = new Array(TILE_KINDS).fill(0);
  for (const t of tiles) c[t]++;
  return c;
}

/* ---------- 和了判定 ---------- */

function canFormMelds(c, i) {
  while (i < TILE_KINDS && c[i] === 0) i++;
  if (i >= TILE_KINDS) return true;
  if (c[i] >= 3) {
    c[i] -= 3;
    const ok = canFormMelds(c, i);
    c[i] += 3;
    if (ok) return true;
  }
  if (i < 27 && i % 9 <= 6 && c[i + 1] > 0 && c[i + 2] > 0) {
    c[i]--; c[i + 1]--; c[i + 2]--;
    const ok = canFormMelds(c, i);
    c[i]++; c[i + 1]++; c[i + 2]++;
    if (ok) return true;
  }
  return false;
}

function isStandardWin(counts) {
  const c = counts.slice();
  for (let p = 0; p < TILE_KINDS; p++) {
    if (c[p] >= 2) {
      c[p] -= 2;
      if (canFormMelds(c, 0)) { c[p] += 2; return true; }
      c[p] += 2;
    }
  }
  return false;
}

function isChiitoi(counts) {
  let pairs = 0;
  for (let t = 0; t < TILE_KINDS; t++) {
    if (counts[t] === 2) pairs++;
    else if (counts[t] !== 0) return false;
  }
  return pairs === 7;
}

const ORPHANS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];

function isKokushi(counts) {
  let hasPair = false;
  let kinds = 0;
  for (let t = 0; t < TILE_KINDS; t++) {
    if (counts[t] === 0) continue;
    if (!ORPHANS.includes(t)) return false;
    if (counts[t] === 2) hasPair = true;
    else if (counts[t] !== 1) return false;
    kinds++;
  }
  return kinds === 13 && hasPair;
}

// 14枚のカウント配列を渡す
function isWinningHand(counts) {
  return isStandardWin(counts) || isChiitoi(counts) || isKokushi(counts);
}

/* ---------- シャンテン数 ----------
 * 一般手: 8 - 2*面子 - 搭子 - 雀頭 （面子+搭子は4ブロックまで）
 * 13枚で0=テンパイ、14枚で-1=和了形
 */

function standardShanten(counts) {
  const c = counts.slice();
  let best = 8;
  function rec(i, melds, partials, hasPair) {
    while (i < TILE_KINDS && c[i] === 0) i++;
    if (i >= TILE_KINDS) {
      const p = Math.min(partials, 4 - melds);
      const s = 8 - 2 * melds - p - (hasPair ? 1 : 0);
      if (s < best) best = s;
      return;
    }
    // 刻子
    if (c[i] >= 3) {
      c[i] -= 3; rec(i, melds + 1, partials, hasPair); c[i] += 3;
    }
    // 順子
    if (i < 27 && i % 9 <= 6 && c[i + 1] > 0 && c[i + 2] > 0) {
      c[i]--; c[i + 1]--; c[i + 2]--;
      rec(i, melds + 1, partials, hasPair);
      c[i]++; c[i + 1]++; c[i + 2]++;
    }
    if (melds + partials < 4 || !hasPair) {
      // 対子（雀頭 or 搭子）
      if (c[i] >= 2) {
        c[i] -= 2;
        if (!hasPair) rec(i, melds, partials, true);
        if (melds + partials < 4) rec(i, melds, partials + 1, hasPair);
        c[i] += 2;
      }
      // 両面・ペンチャン搭子
      if (melds + partials < 4 && i < 27 && i % 9 <= 7 && c[i + 1] > 0) {
        c[i]--; c[i + 1]--;
        rec(i, melds, partials + 1, hasPair);
        c[i]++; c[i + 1]++;
      }
      // カンチャン搭子
      if (melds + partials < 4 && i < 27 && i % 9 <= 6 && c[i + 2] > 0) {
        c[i]--; c[i + 2]--;
        rec(i, melds, partials + 1, hasPair);
        c[i]++; c[i + 2]++;
      }
    }
    // この牌を使わない
    const saved = c[i];
    c[i] = 0;
    rec(i + 1, melds, partials, hasPair);
    c[i] = saved;
  }
  rec(0, 0, 0, false);
  return best;
}

function chiitoiShanten(counts) {
  let pairs = 0, kinds = 0;
  for (let t = 0; t < TILE_KINDS; t++) {
    if (counts[t] >= 1) kinds++;
    if (counts[t] >= 2) pairs++;
  }
  let s = 6 - pairs;
  if (kinds < 7) s += 7 - kinds;
  return s;
}

function kokushiShanten(counts) {
  let kinds = 0, hasPair = false;
  for (const t of ORPHANS) {
    if (counts[t] >= 1) kinds++;
    if (counts[t] >= 2) hasPair = true;
  }
  return 13 - kinds - (hasPair ? 1 : 0);
}

function shanten(counts) {
  return Math.min(
    standardShanten(counts),
    chiitoiShanten(counts),
    kokushiShanten(counts)
  );
}

/* ---------- CPU思考 ---------- */

// 周辺牌の薄さ（孤立度）: 高いほど不要牌
function isolationScore(counts, t) {
  let score = 0;
  if (t >= HONOR_START) {
    score += 3;
    if (counts[t] === 1) score += 3;
  } else {
    const n = t % 9;
    for (let d = -2; d <= 2; d++) {
      const m = n + d;
      if (d === 0 || m < 0 || m > 8) continue;
      if (counts[t + d] > 0) score -= (3 - Math.abs(d));
    }
    if (n === 0 || n === 8) score += 2;
    else if (n === 1 || n === 7) score += 1;
  }
  return score;
}

// 14枚の手牌から最良の捨て牌を選ぶ
function chooseDiscard(hand14) {
  const counts = tileCounts(hand14);
  const uniq = [...new Set(hand14)];
  let best = null, bestShanten = Infinity, bestIso = -Infinity;
  for (const d of uniq) {
    counts[d]--;
    const s = shanten(counts);
    counts[d]++;
    const iso = isolationScore(counts, d);
    if (s < bestShanten || (s === bestShanten && iso > bestIso)) {
      bestShanten = s;
      bestIso = iso;
      best = d;
    }
  }
  return best;
}

// wall内の牌で hand13 に加えると最も手が進む牌を探す（和了牌があれば最優先）
function findBestTileInWall(hand13, wall) {
  const counts = tileCounts(hand13);
  const kinds = [...new Set(wall)];
  let best = null, bestShanten = Infinity;
  for (const t of kinds) {
    counts[t]++;
    if (isWinningHand(counts)) { counts[t]--; return t; }
    const s = shanten(counts);
    counts[t]--;
    if (s < bestShanten) { bestShanten = s; best = t; }
  }
  return best;
}

// wall内の牌で hand13 にとって最も役に立たない牌を探す（妨害用）
function findWorstTileInWall(hand13, wall) {
  const counts = tileCounts(hand13);
  const kinds = [...new Set(wall)];
  let worst = null, worstShanten = -Infinity, worstIso = -Infinity;
  for (const t of kinds) {
    counts[t]++;
    if (isWinningHand(counts)) { counts[t]--; continue; }
    const s = shanten(counts);
    counts[t]--;
    const iso = isolationScore(counts, t);
    if (s > worstShanten || (s === worstShanten && iso > worstIso)) {
      worstShanten = s;
      worstIso = iso;
      worst = t;
    }
  }
  return worst;
}

// wallから指定の牌1枚を取り除いて返す（無ければnull）
function takeTileFromWall(wall, tile) {
  const idx = wall.indexOf(tile);
  if (idx === -1) return null;
  wall.splice(idx, 1);
  return tile;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TILE_KINDS, HONOR_START, HONOR_NAMES, ORPHANS,
    tileSuit, tileNumber, tileLabel,
    buildWall, shuffle, tileCounts,
    isWinningHand, isStandardWin, isChiitoi, isKokushi,
    shanten, standardShanten, chiitoiShanten, kokushiShanten,
    isolationScore, chooseDiscard,
    findBestTileInWall, findWorstTileInWall, takeTileFromWall,
  };
}
