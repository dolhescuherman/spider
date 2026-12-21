// Gépi ellenfél: előre számol néhány lépést, és azt választja, ami a legjobb állást adja.
// Saját kód, külső sakkmotor nélkül. A három szint a számolás mélységében és pontosságában különbözik.

import { WHITE, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, F_EP } from './engine.js';

const INF = 32000;
const MATE = 30000;
const VALUE = [0, 100, 320, 330, 500, 900, 0];

// A szintek. depth: hány féllépést számol előre; timeMs: legfeljebb mennyit gondolkodik;
// noise: ekkora véletlen hibával ítéli meg a lépéseket (gyalogszázadban), ettől lesz a könnyű szint verhető.
export const AI_LEVELS = {
  easy: { depth: 1, timeMs: 400, noise: 180 },
  medium: { depth: 3, timeMs: 1200, noise: 30 },
  hard: { depth: 12, timeMs: 2500, noise: 0 },
  hint: { depth: 5, timeMs: 700, noise: 0 },
};

// ---------- Állásértékelés ----------

// Mezőértékek: melyik bábu hol áll jól. Világos szemszögéből készülnek, sötétnél a tábla tükrözve.
const PST_MG = [];
const PST_EG = [];
for (let type = 0; type <= 6; type++) { PST_MG.push(new Int16Array(128)); PST_EG.push(new Int16Array(128)); }
for (let r = 0; r < 8; r++) {
  for (let f = 0; f < 8; f++) {
    const sq = r * 16 + f;
    const fd = Math.min(f, 7 - f);       // távolság a szélső oszloptól (0–3)
    const rd = Math.min(r, 7 - r);
    const centre = fd + rd;              // 0 a sarokban, 6 a középen
    const mid = f === 3 || f === 4;

    let pawn = [0, 0, 4, 10, 18, 32, 55, 0][r];
    if (mid) pawn += [0, -14, 4, 18, 10, 0, 0, 0][r];
    else if (f === 2 || f === 5) pawn += r === 3 ? 6 : 0;
    PST_MG[PAWN][sq] = pawn;
    PST_EG[PAWN][sq] = [0, 0, 6, 14, 26, 46, 80, 0][r];

    PST_MG[KNIGHT][sq] = PST_EG[KNIGHT][sq] = centre * 10 - 30;
    PST_MG[BISHOP][sq] = centre * 5 - 10 - (r === 0 ? 8 : 0);
    PST_EG[BISHOP][sq] = centre * 4 - 8;
    PST_MG[ROOK][sq] = (r === 6 ? 18 : 0) + (mid ? 6 : 0);
    PST_EG[ROOK][sq] = r === 6 ? 10 : 0;
    PST_MG[QUEEN][sq] = centre * 2 - 4;
    PST_EG[QUEEN][sq] = centre * 4 - 8;

    // Király: a játék elején a sarokban van biztonságban, a végjátékban a középen erős.
    let king;
    if (r === 0) king = f === 6 || f === 1 || f === 2 ? 28 : f === 0 || f === 7 ? 14 : f === 4 ? 0 : -12;
    else if (r === 1) king = -26;
    else king = -44 - r * 4;
    PST_MG[KING][sq] = king;
    PST_EG[KING][sq] = centre * 12 - 30;
  }
}

const wMin = new Int8Array(10);   // oszloponként a leghátsó világos gyalog sora (9, ha nincs)
const wMax = new Int8Array(10);   // a legelső világos gyalog sora (-1, ha nincs)
const bMin = new Int8Array(10);
const bMax = new Int8Array(10);
const PASSED = [0, 6, 12, 24, 44, 76, 120, 0];

// Az állás értéke annak a szemszögéből, aki éppen lép (pozitív = neki jobb).
export function evaluate(game) {
  const b = game.b;
  let mg = 0;
  let eg = 0;
  let phase = 0;          // mennyi tiszt van még a táblán (ettől függ, játék eleje vagy végjáték)
  let wBishops = 0;
  let bBishops = 0;
  wMin.fill(9); wMax.fill(-1); bMin.fill(9); bMax.fill(-1);

  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = b[sq];
    if (!p) continue;
    const type = p & 7;
    if (p < 8) {
      mg += VALUE[type] + PST_MG[type][sq];
      eg += VALUE[type] + PST_EG[type][sq];
      if (type === PAWN) { const f = (sq & 7) + 1; const r = sq >> 4; if (r < wMin[f]) wMin[f] = r; if (r > wMax[f]) wMax[f] = r; }
      else if (type === BISHOP) wBishops++;
    } else {
      const mirror = sq ^ 0x70;
      mg -= VALUE[type] + PST_MG[type][mirror];
      eg -= VALUE[type] + PST_EG[type][mirror];
      if (type === PAWN) { const f = (sq & 7) + 1; const r = sq >> 4; if (r < bMin[f]) bMin[f] = r; if (r > bMax[f]) bMax[f] = r; }
      else if (type === BISHOP) bBishops++;
    }
    if (type !== PAWN && type !== KING) phase += VALUE[type];
  }

  if (wBishops >= 2) { mg += 30; eg += 40; }
  if (bBishops >= 2) { mg -= 30; eg -= 40; }

  // Gyalogszerkezet és bástyák: szabad gyalog, magányos gyalog, nyílt vonalon álló bástya.
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = b[sq];
    if (!p) continue;
    const type = p & 7;
    if (type !== PAWN && type !== ROOK) continue;
    const f = (sq & 7) + 1;
    const r = sq >> 4;
    if (p === 1) {
      if (bMax[f] <= r && bMax[f - 1] <= r && bMax[f + 1] <= r) { mg += PASSED[r] >> 1; eg += PASSED[r]; }
      if (wMax[f - 1] < 0 && wMax[f + 1] < 0) { mg -= 10; eg -= 12; }
      if (wMin[f] !== r) { mg -= 8; eg -= 12; }          // dupla gyalog (van mögötte másik)
    } else if (p === 9) {
      if (wMin[f] >= r && wMin[f - 1] >= r && wMin[f + 1] >= r) { mg -= PASSED[7 - r] >> 1; eg -= PASSED[7 - r]; }
      if (bMax[f - 1] < 0 && bMax[f + 1] < 0) { mg += 10; eg += 12; }
      if (bMax[f] !== r) { mg += 8; eg += 12; }
    } else if (p === 4) {
      if (wMax[f] < 0) mg += bMax[f] < 0 ? 16 : 8;
    } else if (p === 12) {
      if (bMax[f] < 0) mg -= wMax[f] < 0 ? 16 : 8;
    }
  }

  // A király előtti gyalogpajzs (csak amíg sok tiszt van a táblán).
  const wk = game.king[0];
  const bk = game.king[1];
  if ((wk >> 4) === 0) {
    for (let d = -1; d <= 1; d++) {
      const t = wk + 16 + d;
      if (!(t & 0x88) && (b[t] === 1 || b[t + 16] === 1)) mg += 9;
    }
  }
  if ((bk >> 4) === 7) {
    for (let d = -1; d <= 1; d++) {
      const t = bk - 16 + d;
      if (!(t & 0x88) && (b[t] === 9 || b[t - 16] === 9)) mg -= 9;
    }
  }

  const w = Math.min(1, phase / 5200);
  const score = Math.round(mg * w + eg * (1 - w));
  return (game.turn === WHITE ? score : -score) + 8;
}

// ---------- Keresés ----------

// A gép emlékezete: a már kiszámolt állások eredménye (hogy ne számolja újra).
const TT_BITS = 18;
const TT_MASK = (1 << TT_BITS) - 1;
const ttLo = new Int32Array(1 << TT_BITS);
const ttHi = new Int32Array(1 << TT_BITS);
const ttMove = new Int32Array(1 << TT_BITS);
const ttScore = new Int16Array(1 << TT_BITS);
const ttDepth = new Int8Array(1 << TT_BITS);
const ttFlag = new Int8Array(1 << TT_BITS);   // 1 pontos, 2 legalább ennyi, 3 legfeljebb ennyi

const history = new Int32Array(16 * 128);
const killers = new Int32Array(128);
const scores = new Int32Array(256);

let nodes = 0;
let deadline = 0;
let stopped = false;

function isQuiet(game, m) {
  return !game.b[(m >> 7) & 127] && !((m >> 14) & 7) && (m >> 17) !== F_EP;
}

// A lépések sorrendje: előbb a legígéretesebbek, mert így a keresés sok ágat hamar kizárhat.
function scoreMoves(game, moves, ttBest, ply) {
  const b = game.b;
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const victim = b[(m >> 7) & 127] & 7;
    const promo = (m >> 14) & 7;
    let s;
    if (m === ttBest) s = 1000000;
    else if (victim || promo) s = 100000 + VALUE[victim] * 10 - VALUE[b[m & 127] & 7] + VALUE[promo];
    else if ((m >> 17) === F_EP) s = 100000 + 900;
    else if (m === killers[ply * 2]) s = 90000;
    else if (m === killers[ply * 2 + 1]) s = 89000;
    else s = history[b[m & 127] * 128 + ((m >> 7) & 127)];
    scores[i] = s;
  }
}

// A cserék végigszámolása: csak ütéseket néz, hogy ne ítéljen meg állást egy csere közepén.
function quiesce(game, alpha, beta, ply) {
  nodes++;
  const stand = evaluate(game);
  if (stand >= beta || ply >= 60) return stand;
  if (stand > alpha) alpha = stand;
  const us = game.turn;
  const them = us ^ 8;
  const moves = game.gen(true);
  const local = new Int32Array(moves.length);
  scoreMoves(game, moves, 0, 0);
  local.set(scores.subarray(0, moves.length));
  for (let i = 0; i < moves.length; i++) {
    let best = i;
    for (let k = i + 1; k < moves.length; k++) if (local[k] > local[best]) best = k;
    const m = moves[best]; moves[best] = moves[i]; moves[i] = m;
    const s = local[best]; local[best] = local[i]; local[i] = s;
    // Ha még a leütött bábu értékével sem érné el az eddigi legjobbat, nem érdemes megnézni.
    const victim = game.b[(m >> 7) & 127] & 7;
    if (stand + VALUE[victim] + 200 < alpha && !((m >> 14) & 7)) continue;
    game.make(m);
    if (game.attacked(game.king[us >> 3], them)) { game.unmake(); continue; }
    const score = -quiesce(game, -beta, -alpha, ply + 1);
    game.unmake();
    if (score > alpha) {
      alpha = score;
      if (alpha >= beta) break;
    }
  }
  return alpha;
}

function hasPieces(game, color) {
  const b = game.b;
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = b[sq];
    if (p && (p & 8) === color && (p & 7) !== PAWN && (p & 7) !== KING) return true;
  }
  return false;
}

function search(game, depth, alpha, beta, ply, allowNull) {
  if ((++nodes & 2047) === 0 && Date.now() > deadline) stopped = true;
  if (stopped) return 0;
  if (ply > 0 && (game.half >= 100 || game.repetitions() >= 2)) return 0;

  const us = game.turn;
  const them = us ^ 8;
  const inCheck = game.attacked(game.king[us >> 3], them);
  if (inCheck && ply < 40) depth++;                 // sakkban mindig tovább számol
  if (depth <= 0) return quiesce(game, alpha, beta, ply);

  const slot = game.lo & TT_MASK;
  let ttBest = 0;
  if (ttLo[slot] === game.lo && ttHi[slot] === game.hi) {
    ttBest = ttMove[slot];
    if (ply > 0 && ttDepth[slot] >= depth) {
      let score = ttScore[slot];
      if (score > MATE - 1000) score -= ply; else if (score < -MATE + 1000) score += ply;
      const flag = ttFlag[slot];
      if (flag === 1 || (flag === 2 && score >= beta) || (flag === 3 && score <= alpha)) return score;
    }
  }

  // Ha az állás akkor is elég jó, ha a gép „passzolna”, az ág részletes kiszámolása kihagyható.
  if (allowNull && !inCheck && depth >= 3 && ply > 0 && beta < MATE - 1000 && hasPieces(game, us)
    && evaluate(game) >= beta) {
    game.makeNull();
    const score = -search(game, depth - 3, -beta, -beta + 1, ply + 1, false);
    game.unmakeNull();
    if (stopped) return 0;
    if (score >= beta) return beta;
  }

  const moves = game.gen(false);
  scoreMoves(game, moves, ttBest, ply);
  const local = new Int32Array(moves.length);
  local.set(scores.subarray(0, moves.length));

  const alpha0 = alpha;
  let best = -INF;
  let bestMove = 0;
  let count = 0;
  for (let i = 0; i < moves.length; i++) {
    let pick = i;
    for (let k = i + 1; k < moves.length; k++) if (local[k] > local[pick]) pick = k;
    const m = moves[pick]; moves[pick] = moves[i]; moves[i] = m;
    const s = local[pick]; local[pick] = local[i]; local[i] = s;

    const quiet = isQuiet(game, m);
    const mover = game.b[m & 127];
    game.make(m);
    if (game.attacked(game.king[us >> 3], them)) { game.unmake(); continue; }
    count++;

    let score;
    if (count === 1) {
      score = -search(game, depth - 1, -beta, -alpha, ply + 1, true);
    } else {
      // A hátrébb sorolt, csendes lépéseket először rövidebben nézi; ha mégis jónak tűnik, újraszámolja.
      const reduce = depth >= 3 && count > 4 && quiet && !inCheck ? 1 : 0;
      score = -search(game, depth - 1 - reduce, -alpha - 1, -alpha, ply + 1, true);
      if (score > alpha && (reduce || score < beta)) score = -search(game, depth - 1, -beta, -alpha, ply + 1, true);
    }
    game.unmake();
    if (stopped) return 0;

    if (score > best) {
      best = score;
      bestMove = m;
      if (score > alpha) {
        alpha = score;
        if (alpha >= beta) {
          if (quiet) {
            if (killers[ply * 2] !== m) { killers[ply * 2 + 1] = killers[ply * 2]; killers[ply * 2] = m; }
            const at = mover * 128 + ((m >> 7) & 127);
            history[at] = Math.min(80000, history[at] + depth * depth);
          }
          break;
        }
      }
    }
  }

  if (!count) return inCheck ? -MATE + ply : 0;      // matt vagy patt

  let stored = best;
  if (stored > MATE - 1000) stored += ply; else if (stored < -MATE + 1000) stored -= ply;
  ttLo[slot] = game.lo; ttHi[slot] = game.hi; ttMove[slot] = bestMove;
  ttScore[slot] = stored; ttDepth[slot] = Math.min(depth, 127);
  ttFlag[slot] = best >= beta ? 2 : best > alpha0 ? 1 : 3;
  return best;
}

function prepare(timeMs) {
  nodes = 0;
  stopped = false;
  deadline = Date.now() + timeMs;
  killers.fill(0);
  for (let i = 0; i < history.length; i++) history[i] >>= 3;
}

// Minden lépést külön, pontosan értékel, majd szándékos pontatlansággal (noise) választ közülük.
function pickWithNoise(game, moves, depth, noise, timeMs) {
  prepare(timeMs);
  let bestMove = moves[0];
  let bestScore = -Infinity;
  let top = -INF;           // az eddigi legjobb pontos érték
  for (const m of moves) {
    // Ami ennél a határnál rosszabb, az a véletlen hibával sem lehetne a legjobb, ezért nem kell pontosan kiszámolni.
    const floor = top === -INF ? -INF : top - 2 * noise - 1;
    game.make(m);
    const exact = -search(game, depth - 1, -INF, -floor, 1, true);
    game.unmake();
    if (stopped) break;
    if (exact <= floor) continue;
    if (exact > top) top = exact;
    const score = Math.abs(exact) > MATE - 1000 ? exact : exact + (Math.random() * 2 - 1) * noise;
    if (score > bestScore) { bestScore = score; bestMove = m; }
  }
  return bestMove;
}

// Egyre mélyebben számol, amíg az ideje engedi; mindig az utolsó befejezett kör legjobb lépését adja.
function pickDeepening(game, moves, maxDepth, timeMs) {
  prepare(timeMs);
  let bestMove = moves[0];
  const started = Date.now();
  for (let depth = 1; depth <= maxDepth; depth++) {
    let alpha = -INF;
    let roundBest = 0;
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      game.make(m);
      let score;
      if (i === 0) score = -search(game, depth - 1, -INF, -alpha, 1, true);
      else {
        score = -search(game, depth - 1, -alpha - 1, -alpha, 1, true);
        if (score > alpha && !stopped) score = -search(game, depth - 1, -INF, -alpha, 1, true);
      }
      game.unmake();
      if (stopped) break;
      if (score > alpha) { alpha = score; roundBest = m; }
    }
    if (stopped) {
      // A félbemaradt körből csak akkor vesz át lépést, ha az jobbnak bizonyult az eddigi legjobbnál.
      if (roundBest && roundBest !== bestMove) bestMove = roundBest;
      break;
    }
    bestMove = roundBest;
    // A legjobb lépés kerül előre, hogy a következő kör ezzel kezdjen.
    const at = moves.indexOf(bestMove);
    moves.splice(at, 1);
    moves.unshift(bestMove);
    if (Math.abs(alpha) > MATE - 1000) break;                   // kényszerített matt: nincs mit tovább számolni
    if (Date.now() - started > timeMs * 0.55) break;            // a következő kör már nem férne bele
  }
  return bestMove;
}

// A gép lépése a megadott szinten. A partit (game) a végén változatlanul hagyja.
export function think(game, level) {
  const cfg = AI_LEVELS[level] || AI_LEVELS.medium;
  const moves = game.legalMoves();
  if (!moves.length) return 0;
  if (moves.length === 1) return moves[0];

  // Keverés: egyformán jó lépések közül ne mindig ugyanazt válassza.
  for (let i = moves.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    const m = moves[i]; moves[i] = moves[k]; moves[k] = m;
  }

  if (cfg.noise > 0) return pickWithNoise(game, moves, cfg.depth, cfg.noise, cfg.timeMs * 4);
  // A parti elején a nehéz szint is változatosan nyit: a közel egyformán jó lépések közül választ.
  if (level === 'hard' && game.full <= 4) return pickWithNoise(game, moves, 4, 14, cfg.timeMs);
  return pickDeepening(game, moves, cfg.depth, cfg.timeMs);
}
