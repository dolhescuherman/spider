// Sakkszabályok: állás, szabályos lépések, lépés végrehajtása és visszavétele, sakk, matt, döntetlenek.
// A felület és a gépi ellenfél is ezt használja.
//
// A tábla 128 elemű tömb („0x88” elrendezés): mező = sor * 16 + oszlop, a sor 0 az első sor (világos oldala).
// Így egyetlen művelettel eldönthető, hogy egy mező a táblán van-e: (mező & 0x88) === 0.

export const WHITE = 0;
export const BLACK = 8;
export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

// Egy lépés egyetlen szám: honnan | hova << 7 | átváltozás << 14 | jelző << 17
export const F_EP = 1;        // menet közbeni ütés
export const F_CASTLE_K = 2;  // rövid sánc
export const F_CASTLE_Q = 3;  // hosszú sánc
export const F_DOUBLE = 4;    // gyalog kettőt lép

export const mFrom = (m) => m & 127;
export const mTo = (m) => (m >> 7) & 127;
export const mPromo = (m) => (m >> 14) & 7;
export const mFlag = (m) => m >> 17;

export const fileOf = (sq) => sq & 7;
export const rankOf = (sq) => sq >> 4;
export const squareName = (sq) => 'abcdefgh'[sq & 7] + ((sq >> 4) + 1);

const KNIGHT_OFF = [33, 31, 18, 14, -33, -31, -18, -14];
const KING_OFF = [1, -1, 16, -16, 15, 17, -15, -17];
const BISHOP_OFF = [15, 17, -15, -17];
const ROOK_OFF = [1, -1, 16, -16];
const BACK_RANK = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];

// Sáncjogok: 1 világos rövid, 2 világos hosszú, 4 sötét rövid, 8 sötét hosszú.
// Ha a király vagy a bástya elmozdul (vagy a bástyát leütik), a megfelelő jog elvész.
const CASTLE_KEEP = new Int8Array(128).fill(15);
CASTLE_KEEP[4] = 12; CASTLE_KEEP[0] = 13; CASTLE_KEEP[7] = 14;
CASTLE_KEEP[116] = 3; CASTLE_KEEP[112] = 7; CASTLE_KEEP[119] = 11;

// Véletlen számok az állások ujjlenyomatához (ismétlés felismerése, a gép emlékezete). Mindig ugyanazok.
function randomTable(size, seed) {
  const out = new Int32Array(size);
  let a = seed;
  for (let i = 0; i < size; i++) {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    out[i] = t ^ (t >>> 14);
  }
  return out;
}
const Z_PIECE_LO = randomTable(16 * 128, 11);
const Z_PIECE_HI = randomTable(16 * 128, 23);
const Z_CASTLE_LO = randomTable(16, 37);
const Z_CASTLE_HI = randomTable(16, 41);
const Z_EP_LO = randomTable(128, 53);
const Z_EP_HI = randomTable(128, 67);
const Z_TURN_LO = 0x5bd1e995;
const Z_TURN_HI = 0x1b873593;

export class Chess {
  constructor() {
    this.b = new Int8Array(128);
    this.king = [0, 0];     // a két király mezője: [világos, sötét]
    this.hist = [];         // visszavételhez: lépésenként 7 szám
    this.keys = [];         // a korábbi állások ujjlenyomatai (ismétléshez)
    this.reset();
  }

  reset() {
    const b = this.b;
    b.fill(0);
    for (let f = 0; f < 8; f++) {
      b[f] = WHITE | BACK_RANK[f];
      b[16 + f] = WHITE | PAWN;
      b[96 + f] = BLACK | PAWN;
      b[112 + f] = BLACK | BACK_RANK[f];
    }
    this.turn = WHITE;
    this.castle = 15;
    this.ep = -1;
    this.half = 0;          // lépések száma ütés és gyaloglépés nélkül (50 lépéses szabály)
    this.full = 1;
    this.king[0] = 4;
    this.king[1] = 116;
    this.hist.length = 0;
    this.keys.length = 0;
    this.rehash();
  }

  rehash() {
    let lo = 0;
    let hi = 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) continue;
      const p = this.b[sq];
      if (p) { lo ^= Z_PIECE_LO[p * 128 + sq]; hi ^= Z_PIECE_HI[p * 128 + sq]; }
    }
    lo ^= Z_CASTLE_LO[this.castle]; hi ^= Z_CASTLE_HI[this.castle];
    if (this.ep >= 0) { lo ^= Z_EP_LO[this.ep]; hi ^= Z_EP_HI[this.ep]; }
    if (this.turn === BLACK) { lo ^= Z_TURN_LO; hi ^= Z_TURN_HI; }
    this.lo = lo;
    this.hi = hi;
  }

  // Támadja-e a megadott szín a mezőt.
  attacked(sq, by) {
    const b = this.b;
    let t;
    if (by === WHITE) {
      t = sq - 15; if (!(t & 0x88) && b[t] === 1) return true;
      t = sq - 17; if (!(t & 0x88) && b[t] === 1) return true;
    } else {
      t = sq + 15; if (!(t & 0x88) && b[t] === 9) return true;
      t = sq + 17; if (!(t & 0x88) && b[t] === 9) return true;
    }
    const knight = by | KNIGHT;
    const king = by | KING;
    for (let i = 0; i < 8; i++) {
      t = sq + KNIGHT_OFF[i]; if (!(t & 0x88) && b[t] === knight) return true;
      t = sq + KING_OFF[i]; if (!(t & 0x88) && b[t] === king) return true;
    }
    const bishop = by | BISHOP;
    const rook = by | ROOK;
    const queen = by | QUEEN;
    for (let i = 0; i < 4; i++) {
      let off = BISHOP_OFF[i];
      t = sq + off;
      while (!(t & 0x88)) {
        const p = b[t];
        if (p) { if (p === bishop || p === queen) return true; break; }
        t += off;
      }
      off = ROOK_OFF[i];
      t = sq + off;
      while (!(t & 0x88)) {
        const p = b[t];
        if (p) { if (p === rook || p === queen) return true; break; }
        t += off;
      }
    }
    return false;
  }

  inCheck() {
    return this.attacked(this.king[this.turn >> 3], this.turn ^ 8);
  }

  // Minden lépés, ami a bábuk mozgása szerint lehetséges (azt még nem nézi, hogy a király sakkban marad-e).
  // capsOnly: csak ütések és vezérré változás (a gép ezt használja a cserék végigszámolásához).
  gen(capsOnly) {
    const b = this.b;
    const us = this.turn;
    const them = us ^ 8;
    const moves = [];
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p || (p & 8) !== us) continue;
      const type = p & 7;

      if (type === PAWN) {
        const dir = us === WHITE ? 16 : -16;
        const rank = sq >> 4;
        const promotes = rank === (us === WHITE ? 6 : 1);
        for (let k = -1; k <= 1; k += 2) {
          const to = sq + dir + k;
          if (to & 0x88) continue;
          const target = b[to];
          if (target && (target & 8) === them) {
            if (promotes) {
              moves.push(sq | (to << 7) | (QUEEN << 14));
              if (!capsOnly) {
                moves.push(sq | (to << 7) | (ROOK << 14), sq | (to << 7) | (BISHOP << 14), sq | (to << 7) | (KNIGHT << 14));
              }
            } else {
              moves.push(sq | (to << 7));
            }
          } else if (to === this.ep) {
            moves.push(sq | (to << 7) | (F_EP << 17));
          }
        }
        const to = sq + dir;
        if (!(to & 0x88) && !b[to]) {
          if (promotes) {
            moves.push(sq | (to << 7) | (QUEEN << 14));
            if (!capsOnly) {
              moves.push(sq | (to << 7) | (ROOK << 14), sq | (to << 7) | (BISHOP << 14), sq | (to << 7) | (KNIGHT << 14));
            }
          } else if (!capsOnly) {
            moves.push(sq | (to << 7));
            if (rank === (us === WHITE ? 1 : 6) && !b[to + dir]) moves.push(sq | ((to + dir) << 7) | (F_DOUBLE << 17));
          }
        }
        continue;
      }

      if (type === KNIGHT || type === KING) {
        const offs = type === KNIGHT ? KNIGHT_OFF : KING_OFF;
        for (let i = 0; i < 8; i++) {
          const to = sq + offs[i];
          if (to & 0x88) continue;
          const target = b[to];
          if (!target) { if (!capsOnly) moves.push(sq | (to << 7)); }
          else if ((target & 8) === them) moves.push(sq | (to << 7));
        }
        if (type === KING && !capsOnly) {
          // Sánc: a király és a bástya még nem lépett, köztük üres, és a király útja nincs támadva.
          const kBit = us === WHITE ? 1 : 4;
          const qBit = us === WHITE ? 2 : 8;
          if ((this.castle & kBit) && !b[sq + 1] && !b[sq + 2]
            && !this.attacked(sq, them) && !this.attacked(sq + 1, them) && !this.attacked(sq + 2, them)) {
            moves.push(sq | ((sq + 2) << 7) | (F_CASTLE_K << 17));
          }
          if ((this.castle & qBit) && !b[sq - 1] && !b[sq - 2] && !b[sq - 3]
            && !this.attacked(sq, them) && !this.attacked(sq - 1, them) && !this.attacked(sq - 2, them)) {
            moves.push(sq | ((sq - 2) << 7) | (F_CASTLE_Q << 17));
          }
        }
        continue;
      }

      // Futó, bástya, vezér: egyenes vonalban, amíg bábuba nem ütköznek.
      const from = type === BISHOP ? 4 : 0;
      const until = type === ROOK ? 4 : 8;
      for (let i = from; i < until; i++) {
        const off = KING_OFF[i];
        let to = sq + off;
        while (!(to & 0x88)) {
          const target = b[to];
          if (!target) { if (!capsOnly) moves.push(sq | (to << 7)); }
          else { if ((target & 8) === them) moves.push(sq | (to << 7)); break; }
          to += off;
        }
      }
    }
    return moves;
  }

  make(m) {
    const b = this.b;
    const from = m & 127;
    const to = (m >> 7) & 127;
    const promo = (m >> 14) & 7;
    const flag = m >> 17;
    const us = this.turn;
    const them = us ^ 8;
    const piece = b[from];
    const captured = b[to];
    let lo = this.lo;
    let hi = this.hi;

    this.hist.push(m, captured, this.castle, this.ep, this.half, lo, hi);
    this.keys.push(lo, hi);

    if (this.ep >= 0) { lo ^= Z_EP_LO[this.ep]; hi ^= Z_EP_HI[this.ep]; }
    lo ^= Z_CASTLE_LO[this.castle]; hi ^= Z_CASTLE_HI[this.castle];

    const placed = promo ? us | promo : piece;
    b[from] = 0;
    b[to] = placed;
    lo ^= Z_PIECE_LO[piece * 128 + from] ^ Z_PIECE_LO[placed * 128 + to];
    hi ^= Z_PIECE_HI[piece * 128 + from] ^ Z_PIECE_HI[placed * 128 + to];
    if (captured) { lo ^= Z_PIECE_LO[captured * 128 + to]; hi ^= Z_PIECE_HI[captured * 128 + to]; }

    if (flag === F_EP) {
      const sq = us === WHITE ? to - 16 : to + 16;
      const pawn = b[sq];
      b[sq] = 0;
      lo ^= Z_PIECE_LO[pawn * 128 + sq]; hi ^= Z_PIECE_HI[pawn * 128 + sq];
    } else if (flag === F_CASTLE_K || flag === F_CASTLE_Q) {
      const rookFrom = flag === F_CASTLE_K ? to + 1 : to - 2;
      const rookTo = flag === F_CASTLE_K ? to - 1 : to + 1;
      const rook = b[rookFrom];
      b[rookFrom] = 0;
      b[rookTo] = rook;
      lo ^= Z_PIECE_LO[rook * 128 + rookFrom] ^ Z_PIECE_LO[rook * 128 + rookTo];
      hi ^= Z_PIECE_HI[rook * 128 + rookFrom] ^ Z_PIECE_HI[rook * 128 + rookTo];
    }

    if ((piece & 7) === KING) this.king[us >> 3] = to;
    this.castle &= CASTLE_KEEP[from] & CASTLE_KEEP[to];

    // Menet közbeni ütés csak akkor marad „nyitva”, ha tényleg áll mellette ellenséges gyalog.
    this.ep = -1;
    if (flag === F_DOUBLE) {
      const enemyPawn = them | PAWN;
      if ((!((to - 1) & 0x88) && b[to - 1] === enemyPawn) || (!((to + 1) & 0x88) && b[to + 1] === enemyPawn)) {
        this.ep = (from + to) >> 1;
      }
    }

    this.half = (piece & 7) === PAWN || captured ? 0 : this.half + 1;
    if (us === BLACK) this.full += 1;
    this.turn = them;

    lo ^= Z_CASTLE_LO[this.castle] ^ Z_TURN_LO; hi ^= Z_CASTLE_HI[this.castle] ^ Z_TURN_HI;
    if (this.ep >= 0) { lo ^= Z_EP_LO[this.ep]; hi ^= Z_EP_HI[this.ep]; }
    this.lo = lo;
    this.hi = hi;
  }

  unmake() {
    const b = this.b;
    const h = this.hist;
    this.hi = h.pop();
    this.lo = h.pop();
    this.half = h.pop();
    this.ep = h.pop();
    this.castle = h.pop();
    const captured = h.pop();
    const m = h.pop();
    this.keys.length -= 2;

    const from = m & 127;
    const to = (m >> 7) & 127;
    const promo = (m >> 14) & 7;
    const flag = m >> 17;
    const them = this.turn;
    const us = them ^ 8;
    this.turn = us;
    if (us === BLACK) this.full -= 1;

    const piece = promo ? us | PAWN : b[to];
    b[from] = piece;
    b[to] = captured;
    if ((piece & 7) === KING) this.king[us >> 3] = from;

    if (flag === F_EP) {
      b[us === WHITE ? to - 16 : to + 16] = them | PAWN;
    } else if (flag === F_CASTLE_K || flag === F_CASTLE_Q) {
      const rookFrom = flag === F_CASTLE_K ? to + 1 : to - 2;
      const rookTo = flag === F_CASTLE_K ? to - 1 : to + 1;
      b[rookFrom] = b[rookTo];
      b[rookTo] = 0;
    }
  }

  // „Passz”: a gép keresése használja (a szabályokban ilyen nincs).
  makeNull() {
    this.hist.push(this.ep, this.lo, this.hi);
    this.keys.push(this.lo, this.hi);
    if (this.ep >= 0) { this.lo ^= Z_EP_LO[this.ep]; this.hi ^= Z_EP_HI[this.ep]; }
    this.ep = -1;
    this.turn ^= 8;
    this.lo ^= Z_TURN_LO;
    this.hi ^= Z_TURN_HI;
  }

  unmakeNull() {
    this.hi = this.hist.pop();
    this.lo = this.hist.pop();
    this.ep = this.hist.pop();
    this.keys.length -= 2;
    this.turn ^= 8;
  }

  // A szabályos lépések: amik után a saját király nincs sakkban.
  legalMoves() {
    const us = this.turn;
    const them = us ^ 8;
    const out = [];
    for (const m of this.gen(false)) {
      this.make(m);
      if (!this.attacked(this.king[us >> 3], them)) out.push(m);
      this.unmake();
    }
    return out;
  }

  // Hányszor fordult már elő a mostani állás (a mostanit is beleszámolva).
  repetitions() {
    const keys = this.keys;
    let count = 1;
    const stop = Math.max(0, keys.length - 2 * this.half);
    for (let i = keys.length - 4; i >= stop; i -= 4) {
      if (keys[i] === this.lo && keys[i + 1] === this.hi) count++;
    }
    return count;
  }

  // Nincs elég bábu a matthoz: király király ellen, egyetlen könnyűtiszt, vagy csak egyszínű mezőn álló futók.
  insufficient() {
    const b = this.b;
    let minors = 0;
    let knights = 0;
    let bishopColors = 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) continue;
      const type = b[sq] & 7;
      if (type === PAWN || type === ROOK || type === QUEEN) return false;
      if (type === KNIGHT) { minors++; knights++; }
      if (type === BISHOP) { minors++; bishopColors |= ((sq >> 4) + (sq & 7)) & 1 ? 1 : 2; }
    }
    return minors <= 1 || (knights === 0 && bishopColors !== 3);
  }

  // A parti vége: null, ha még tart; különben { type, winner }.
  // type: mate | stalemate | repetition | fifty | material
  result() {
    if (!this.legalMoves().length) {
      return this.inCheck() ? { type: 'mate', winner: this.turn ^ 8 } : { type: 'stalemate', winner: null };
    }
    if (this.insufficient()) return { type: 'material', winner: null };
    if (this.half >= 100) return { type: 'fifty', winner: null };
    if (this.repetitions() >= 3) return { type: 'repetition', winner: null };
    return null;
  }

  // A lépés rövid jelölése (pl. Hf3, exd5, O-O, e8=V+). letters: a bábuk betűi típus szerint.
  // A lépés MEGTÉTELE ELŐTT kell hívni.
  san(m, letters) {
    const from = m & 127;
    const to = (m >> 7) & 127;
    const promo = (m >> 14) & 7;
    const flag = m >> 17;
    const type = this.b[from] & 7;
    let text;
    if (flag === F_CASTLE_K) text = 'O-O';
    else if (flag === F_CASTLE_Q) text = 'O-O-O';
    else {
      const capture = this.b[to] !== 0 || flag === F_EP;
      if (type === PAWN) {
        text = (capture ? 'abcdefgh'[from & 7] + 'x' : '') + squareName(to);
        if (promo) text += '=' + letters[promo];
      } else {
        // Ha ugyanarra a mezőre több azonos bábu is léphet, az oszlop vagy a sor különbözteti meg.
        const rivals = this.legalMoves().filter((o) => o !== m && ((o >> 7) & 127) === to && (this.b[o & 127] & 7) === type);
        let extra = '';
        if (rivals.length) {
          const sameFile = rivals.some((o) => (o & 7) === (from & 7));
          const sameRank = rivals.some((o) => ((o & 127) >> 4) === (from >> 4));
          if (!sameFile) extra = 'abcdefgh'[from & 7];
          else if (!sameRank) extra = String((from >> 4) + 1);
          else extra = squareName(from);
        }
        text = letters[type] + extra + (capture ? 'x' : '') + squareName(to);
      }
    }
    this.make(m);
    if (this.inCheck()) text += this.legalMoves().length ? '+' : '#';
    this.unmake();
    return text;
  }

  // Az állás szabványos leírása (FEN) – ellenőrzéshez.
  fen() {
    const names = ' PNBRQK  pnbrqk';
    let out = '';
    for (let r = 7; r >= 0; r--) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.b[r * 16 + f];
        if (!p) { empty++; continue; }
        if (empty) { out += empty; empty = 0; }
        out += names[p];
      }
      if (empty) out += empty;
      if (r) out += '/';
    }
    const c = this.castle;
    const rights = (c & 1 ? 'K' : '') + (c & 2 ? 'Q' : '') + (c & 4 ? 'k' : '') + (c & 8 ? 'q' : '');
    return out + (this.turn === WHITE ? ' w ' : ' b ') + (rights || '-') + ' '
      + (this.ep >= 0 ? squareName(this.ep) : '-') + ' ' + this.half + ' ' + this.full;
  }

  // Állás betöltése FEN-ből (ellenőrzéshez és próbaállásokhoz).
  load(fen) {
    const [rows, turn, rights, ep, half, full] = fen.trim().split(/\s+/);
    const codes = { P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6, p: 9, n: 10, b: 11, r: 12, q: 13, k: 14 };
    this.b.fill(0);
    rows.split('/').forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (codes[ch]) {
          const sq = (7 - i) * 16 + f;
          this.b[sq] = codes[ch];
          if (ch === 'K') this.king[0] = sq;
          if (ch === 'k') this.king[1] = sq;
          f++;
        } else f += Number(ch);
      }
    });
    this.turn = turn === 'b' ? BLACK : WHITE;
    this.castle = (rights.includes('K') ? 1 : 0) | (rights.includes('Q') ? 2 : 0)
      | (rights.includes('k') ? 4 : 0) | (rights.includes('q') ? 8 : 0);
    this.ep = ep && ep !== '-' ? (Number(ep[1]) - 1) * 16 + 'abcdefgh'.indexOf(ep[0]) : -1;
    this.half = Number(half) || 0;
    this.full = Number(full) || 1;
    this.hist.length = 0;
    this.keys.length = 0;
    this.rehash();
  }
}
