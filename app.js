/* ============================================================
 * app.js — ゲーム進行・UI層
 * ============================================================ */

const MAX_STAGE = 5;

const ITEMS = {
  peek:     { name: '透視メガネ', uses: 2, risk: 0.10 },
  rigged:   { name: '積み込み',   uses: 2, risk: 0.15 },
  sabotage: { name: '山崩し',     uses: 2, risk: 0.15 },
  swap:     { name: '燕返し',     uses: 1, risk: 0.30 },
};

const PLAYER_CLOTHES = ['上着', 'シャツ', 'ズボン', '靴下', '最後の砦'];

const LINES = {
  start: 'ふふっ、麻雀で私に挑むなんていい度胸ね。泣いても知らないわよ？',
  roundStart: ['さあ、次の局よ。', '今度こそ本気を見せてあげる。', '配牌…まずまずね。', 'あなたの顔、余裕なさそうよ？'],
  cpuWin: ['ロン！ 私の勝ちね。さあ、一枚どうぞ？', 'ツモ！ ふふっ、弱いのね。', '甘い、甘いわ♪ はい、一枚脱いで？'],
  cpuStrip: {
    4: 'うそっ…！？ ま、まあ上着くらい、暑かったところだし…！',
    3: 'くっ……スカートまで…！ ねえ、あなた何か仕込んでない？',
    2: 'ちょっと！ 絶対イカサマしてるでしょ！？ …証拠はないけど…！',
    1: 'うぅ……次で本気出すんだから……！ 見ないでよね！',
    0: 'きゃあっ！ も、もう降参よぉ……！',
  },
  draw: '流局ね。仕切り直しよ。',
  busted: '見ーちゃった！ イカサマの現行犯！ 罰として一枚脱ぎなさい！',
  playerStrip: 'あら、いい眺め♪ その調子でどんどん負けてちょうだい？',
  matchWin: '完敗よ……あなたの勝ち。……あんまりジロジロ見ないでよね、ばか。',
  matchLose: 'ふふっ、私の完全勝利ね♪ 身ぐるみ置いて出直してらっしゃい！',
};

const S = {
  screen: 'title',
  phase: 'idle', // idle | player-discard | cpu | ron-prompt | round-end | match-end
  round: 0,
  wall: [],
  playerHand: [],   // 13枚（ツモ牌は別枠）
  drawnTile: null,
  cpuHand: [],      // 常に13枚、ツモは即結合して捨てる
  playerDiscards: [],
  cpuDiscards: [],
  playerStage: MAX_STAGE,
  cpuStage: MAX_STAGE,
  items: {},
  peekActive: false,
  riggedNext: false,
  sabotageNext: false,
  timers: [],
};

/* ---------- ユーティリティ ---------- */

const $ = id => document.getElementById(id);

function later(fn, ms) {
  S.timers.push(setTimeout(fn, ms));
}

function clearTimers() {
  S.timers.forEach(clearTimeout);
  S.timers = [];
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function say(text) {
  $('speech').textContent = text;
}

function log(text) {
  $('log-line').textContent = text;
}

/* ---------- 牌レンダリング ---------- */

function tileEl(t, opts = {}) {
  const div = document.createElement('div');
  div.className = 'tile';
  if (opts.small) div.classList.add('small');
  if (opts.back) {
    div.classList.add('back');
    return div;
  }
  const suit = tileSuit(t);
  div.classList.add(suit);
  if (suit === 'honor') {
    const span = document.createElement('span');
    span.className = 'honor';
    const label = tileLabel(t);
    if (label === '發') span.classList.add('green');
    if (label === '中') span.classList.add('red');
    span.textContent = label;
    div.appendChild(span);
  } else {
    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = tileNumber(t);
    const s = document.createElement('span');
    s.className = 'suit';
    s.textContent = { man: '萬', pin: '筒', sou: '索' }[suit];
    div.appendChild(num);
    div.appendChild(s);
  }
  return div;
}

/* ---------- 描画 ---------- */

function render() {
  // 相手手牌
  const cpuHandEl = $('cpu-hand');
  cpuHandEl.innerHTML = '';
  const cpuSorted = [...S.cpuHand].sort((a, b) => a - b);
  for (const t of cpuSorted) {
    cpuHandEl.appendChild(tileEl(t, { small: true, back: !S.peekActive }));
  }
  $('peek-badge').classList.toggle('hidden', !S.peekActive);

  // 捨て牌
  renderDiscards('cpu-discards', S.cpuDiscards);
  renderDiscards('player-discards', S.playerDiscards);

  // 自分手牌
  const handEl = $('player-hand');
  handEl.innerHTML = '';
  const sorted = [...S.playerHand].sort((a, b) => a - b);
  sorted.forEach(t => {
    const el = tileEl(t);
    if (S.phase === 'player-discard') {
      el.classList.add('clickable');
      el.addEventListener('click', () => discardPlayerTile(t, false));
    }
    handEl.appendChild(el);
  });
  const drawnEl = $('drawn-tile');
  drawnEl.innerHTML = '';
  if (S.drawnTile !== null) {
    const el = tileEl(S.drawnTile);
    if (S.phase === 'player-discard') {
      el.classList.add('clickable');
      el.addEventListener('click', () => discardPlayerTile(S.drawnTile, true));
    }
    drawnEl.appendChild(el);
  }

  // ツモボタン
  const canTsumo = S.phase === 'player-discard' && S.drawnTile !== null &&
    isWinningHand(tileCounts([...S.playerHand, S.drawnTile]));
  $('btn-tsumo').classList.toggle('hidden', !canTsumo);

  // テンパイ表示
  $('tenpai-badge').classList.toggle('hidden', shanten(tileCounts(S.playerHand)) !== 0);

  // 情報
  $('round-info').textContent = `第${S.round}局`;
  $('wall-count').textContent = `残り山：${S.wall.length}枚`;
  $('turn-indicator').textContent =
    S.phase === 'player-discard' ? '▼ あなたの番' :
    S.phase === 'cpu' ? '▲ 綾音の番' : '';

  // アイテム
  for (const key of Object.keys(ITEMS)) {
    const btn = $('item-' + key);
    btn.querySelector('.count').textContent = `×${S.items[key]}`;
    btn.disabled = S.phase !== 'player-discard' || S.items[key] <= 0 ||
      (key === 'peek' && S.peekActive) ||
      (key === 'rigged' && S.riggedNext) ||
      (key === 'sabotage' && S.sabotageNext) ||
      (key === 'swap' && S.wall.length < 16);
  }

  // 衣装表示
  $('player-stage-icons').textContent = '🟩'.repeat(S.playerStage) + '⬜'.repeat(MAX_STAGE - S.playerStage);
  $('cpu-stage-icons').textContent = '💗'.repeat(S.cpuStage) + '🤍'.repeat(MAX_STAGE - S.cpuStage);

  renderCharacter();
}

function renderDiscards(id, tiles) {
  const el = $(id);
  el.innerHTML = '';
  tiles.forEach((t, i) => {
    const tile = tileEl(t, { small: true });
    if (i === tiles.length - 1) tile.classList.add('just-discarded');
    el.appendChild(tile);
  });
}

function renderCharacter() {
  const st = S.cpuStage;
  const show = (id, visible) =>
    document.getElementById(id).classList.toggle('hidden-layer', !visible);
  show('layer-jacket', st >= 5);
  show('layer-skirt', st >= 4);
  show('layer-blouse', st >= 3);
  show('layer-socks', st >= 2);
  show('layer-under', st >= 1);
  show('layer-towel', st === 0);
  show('face-normal', st >= 3);
  show('face-flustered', st === 1 || st === 2);
  show('face-defeat', st === 0);
  $('blush').setAttribute('opacity', String((MAX_STAGE - st) * 0.18));
}

/* ---------- ゲーム進行 ---------- */

function newMatch() {
  S.playerStage = MAX_STAGE;
  S.cpuStage = MAX_STAGE;
  S.round = 0;
  for (const key of Object.keys(ITEMS)) S.items[key] = ITEMS[key].uses;
  say(LINES.start);
  newRound();
}

function newRound() {
  clearTimers();
  S.round++;
  S.wall = buildWall(Math.random);
  S.playerHand = S.wall.splice(0, 13);
  S.cpuHand = S.wall.splice(0, 13);
  S.drawnTile = null;
  S.playerDiscards = [];
  S.cpuDiscards = [];
  S.peekActive = false;
  S.riggedNext = false;
  S.sabotageNext = false;
  if (S.round > 1) say(pick(LINES.roundStart));
  log(`第${S.round}局 開始。${S.round % 2 === 1 ? 'あなた' : '綾音'}の親番です。`);
  if (S.round % 2 === 1) {
    startPlayerTurn();
  } else {
    S.phase = 'cpu';
    render();
    later(cpuTurn, 900);
  }
}

function startPlayerTurn() {
  if (S.wall.length === 0) return endRound('draw');
  let tile;
  if (S.riggedNext) {
    S.riggedNext = false;
    const best = findBestTileInWall(S.playerHand, S.wall);
    tile = best !== null ? takeTileFromWall(S.wall, best) : S.wall.pop();
    log('（仕込んだ牌が山から流れてきた……）');
  } else {
    tile = S.wall.pop();
  }
  S.drawnTile = tile;
  S.phase = 'player-discard';
  render();
}

function discardPlayerTile(tile, fromDrawn) {
  if (S.phase !== 'player-discard') return;
  if (fromDrawn) {
    S.drawnTile = null;
  } else {
    const idx = S.playerHand.indexOf(tile);
    S.playerHand.splice(idx, 1);
    S.playerHand.push(S.drawnTile);
    S.drawnTile = null;
  }
  S.playerDiscards.push(tile);
  log(`あなたの捨て牌：${tileLabel(tile)}`);

  // 相手のロンチェック
  if (isWinningHand(tileCounts([...S.cpuHand, tile]))) {
    S.phase = 'round-end';
    render();
    later(() => endRound('cpu-ron', tile), 600);
    return;
  }
  S.phase = 'cpu';
  render();
  later(cpuTurn, 800);
}

function cpuTurn() {
  if (S.wall.length === 0) return endRound('draw');
  let tile;
  if (S.sabotageNext) {
    S.sabotageNext = false;
    const worst = findWorstTileInWall(S.cpuHand, S.wall);
    tile = worst !== null ? takeTileFromWall(S.wall, worst) : S.wall.pop();
    log('（崩した山から、綾音にクズ牌が流れていく……）');
  } else {
    tile = S.wall.pop();
  }

  // ツモ和了チェック
  if (isWinningHand(tileCounts([...S.cpuHand, tile]))) {
    S.cpuHand.push(tile);
    return endRound('cpu-tsumo');
  }

  // 打牌
  const hand14 = [...S.cpuHand, tile];
  const d = chooseDiscard(hand14);
  const idx = hand14.indexOf(d);
  hand14.splice(idx, 1);
  S.cpuHand = hand14;
  S.cpuDiscards.push(d);
  log(`綾音の捨て牌：${tileLabel(d)}`);

  // 自分のロンチェック
  if (isWinningHand(tileCounts([...S.playerHand, d]))) {
    S.phase = 'ron-prompt';
    render();
    showOverlay({
      title: 'ロンできます！',
      bodyHTML: `綾音の捨てた <b>${tileLabel(d)}</b> で和了できます。`,
      handTiles: [...S.playerHand, d].sort((a, b) => a - b),
      buttons: [
        { label: 'ロン！', win: true, onClick: () => endRound('player-ron', d) },
        { label: '見逃す', onClick: () => { hideOverlay(); S.phase = 'cpu'; render(); later(startPlayerTurn, 400); } },
      ],
    });
    return;
  }

  render();
  later(startPlayerTurn, 600);
}

function playerTsumo() {
  if (S.phase !== 'player-discard' || S.drawnTile === null) return;
  if (!isWinningHand(tileCounts([...S.playerHand, S.drawnTile]))) return;
  endRound('player-tsumo');
}

/* ---------- 局の終了 ---------- */

function endRound(result, ronTile) {
  clearTimers();
  hideOverlay();
  S.phase = 'round-end';

  let title, body, handTiles = null, quote = '';
  if (result === 'player-tsumo' || result === 'player-ron') {
    S.cpuStage--;
    title = result === 'player-tsumo' ? 'ツモ和了！' : 'ロン和了！';
    body = 'あなたの勝ち！ 綾音が衣装を一枚失った……';
    handTiles = [...S.playerHand, result === 'player-tsumo' ? S.drawnTile : ronTile].sort((a, b) => a - b);
    quote = LINES.cpuStrip[S.cpuStage] || '';
  } else if (result === 'cpu-tsumo' || result === 'cpu-ron') {
    S.playerStage--;
    title = result === 'cpu-tsumo' ? '綾音のツモ和了' : '綾音のロン和了';
    const lost = PLAYER_CLOTHES[S.playerStage] || '';
    body = `あなたの負け……「${lost}」を失った。`;
    handTiles = [...S.cpuHand].sort((a, b) => a - b);
    if (result === 'cpu-ron') handTiles = [...S.cpuHand, ronTile].sort((a, b) => a - b);
    quote = pick(LINES.cpuWin);
    if (S.playerStage > 0) quote += ' ' + LINES.playerStrip;
  } else {
    title = '流局';
    body = '山が尽きました。ノーカウントで次の局へ。';
    quote = LINES.draw;
  }

  say(quote);
  render();

  // 決着判定
  if (S.cpuStage <= 0 || S.playerStage <= 0) {
    const playerWon = S.cpuStage <= 0;
    showOverlay({
      title, bodyHTML: body, handTiles, quote,
      buttons: [{ label: '結果へ', onClick: () => showMatchEnd(playerWon) }],
    });
    return;
  }

  showOverlay({
    title, bodyHTML: body, handTiles, quote,
    buttons: [{ label: '次の局へ', onClick: () => { hideOverlay(); newRound(); } }],
  });
}

function showMatchEnd(playerWon) {
  S.phase = 'match-end';
  const quote = playerWon ? LINES.matchWin : LINES.matchLose;
  say(quote);
  render();
  showOverlay({
    title: playerWon ? '完全勝利！' : '敗北……',
    bodyHTML: playerWon
      ? '綾音を打ち負かした！ 彼女は顔を真っ赤にしてタオルにくるまっている。<br>イカサマ雀士としての完全勝利だ。'
      : 'あなたは身ぐるみを剥がされてしまった……。<br>次はもっとイカサマ……もとい、実力を磨いて挑もう。',
    quote,
    buttons: [
      { label: 'もう一度対局', onClick: () => { hideOverlay(); newMatch(); } },
      { label: 'タイトルへ', onClick: () => { hideOverlay(); showTitle(); } },
    ],
  });
}

/* ---------- イカサマアイテム ---------- */

function useItem(key) {
  if (S.phase !== 'player-discard' || S.items[key] <= 0) return;
  const item = ITEMS[key];
  S.items[key]--;

  // 発覚判定
  if (Math.random() < item.risk) {
    busted(item.name);
    return;
  }

  if (key === 'peek') {
    S.peekActive = true;
    log(`「${item.name}」発動！ この局の間、綾音の手牌が見える！`);
  } else if (key === 'rigged') {
    S.riggedNext = true;
    log(`「${item.name}」発動！ 次の自分のツモに最高の牌を仕込んだ。`);
  } else if (key === 'sabotage') {
    S.sabotageNext = true;
    log(`「${item.name}」発動！ 綾音の次のツモはクズ牌になる。`);
  } else if (key === 'swap') {
    // 手牌13枚を山と丸ごと交換（ツモ牌は保持）
    const old = S.playerHand;
    S.playerHand = S.wall.splice(0, 13);
    // 古い手牌は王牌行き（ゲームから除外）
    log(`「${item.name}」発動！ 手牌を丸ごと山とすり替えた！`);
    void old;
  }
  render();
}

function busted(itemName) {
  S.playerStage--;
  say(LINES.busted);
  log(`「${itemName}」の使用がバレた！ 罰として衣装を一枚失った……`);
  document.body.classList.add('busted-flash');
  setTimeout(() => document.body.classList.remove('busted-flash'), 1600);
  render();
  if (S.playerStage <= 0) {
    S.phase = 'match-end';
    later(() => showMatchEnd(false), 900);
  }
}

/* ---------- オーバーレイ ---------- */

function showOverlay({ title, bodyHTML, handTiles, quote, buttons }) {
  $('overlay-title').textContent = title;
  const body = $('overlay-body');
  body.innerHTML = '';
  const p = document.createElement('p');
  p.innerHTML = bodyHTML;
  body.appendChild(p);
  if (quote) {
    const q = document.createElement('p');
    q.className = 'speech-quote';
    q.textContent = `綾音「${quote}」`;
    body.appendChild(q);
  }
  if (handTiles) {
    const hand = document.createElement('div');
    hand.className = 'hand';
    handTiles.forEach(t => hand.appendChild(tileEl(t, { small: true })));
    body.appendChild(hand);
  }
  const btns = $('overlay-buttons');
  btns.innerHTML = '';
  for (const b of buttons) {
    const btn = document.createElement('button');
    btn.className = 'btn' + (b.win ? ' btn-win' : '');
    btn.textContent = b.label;
    btn.addEventListener('click', b.onClick);
    btns.appendChild(btn);
  }
  $('overlay').classList.remove('hidden');
}

function hideOverlay() {
  $('overlay').classList.add('hidden');
}

/* ---------- 画面遷移 ---------- */

function showTitle() {
  S.screen = 'title';
  S.phase = 'idle';
  clearTimers();
  $('title-screen').classList.remove('hidden');
  $('game-screen').classList.add('hidden');
}

function startGame() {
  S.screen = 'game';
  $('title-screen').classList.add('hidden');
  $('game-screen').classList.remove('hidden');
  newMatch();
}

/* ---------- イベント登録 ---------- */

$('btn-start').addEventListener('click', startGame);
$('btn-help').addEventListener('click', () => $('help-overlay').classList.remove('hidden'));
$('btn-help-close').addEventListener('click', () => $('help-overlay').classList.add('hidden'));
$('btn-tsumo').addEventListener('click', playerTsumo);
for (const key of Object.keys(ITEMS)) {
  $('item-' + key).addEventListener('click', () => useItem(key));
}
