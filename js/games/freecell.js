// FreeCell: minden lap látszik. Négy szabad cella segít a rendezésben, a cél a négy gyűjtő
// megtöltése Ásztól Királyig. A leosztások számozottak (1–32000), bármelyik újrajátszható.

import { isRed, top } from '../cards.js';

const CELLS = [0, 1, 2, 3].map((k) => 'c' + k);
const FOUND = [0, 1, 2, 3].map((k) => 'f' + k);
const TABLEAU = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => 't' + k);

const isCell = (name) => name[0] === 'c';
const isFound = (name) => name[0] === 'f';
const isTableau = (name) => name[0] === 't';

// A partiban lévő szabad cellák: a fokozattól függően 4, 3 vagy 2 van belőlük.
const cellsOf = (P) => CELLS.filter((c) => P[c]);

// Egymásra tehető-e két lap az oszlopban: ellentétes szín, eggyel kisebb érték.
const stacks = (lower, upper) => isRed(lower) !== isRed(upper) && upper.r === lower.r + 1;

function validRun(cards, i) {
  for (let k = i; k < cards.length - 1; k++) if (!stacks(cards[k + 1], cards[k])) return false;
  return true;
}

function runStart(cards) {
  let i = cards.length - 1;
  while (i > 0 && stacks(cards[i], cards[i - 1])) i--;
  return i;
}

function fitsFound(pile, card) {
  const t = top(pile);
  return t ? t.s === card.s && card.r === t.r + 1 : card.r === 1;
}

function fitsTableau(pile, card) {
  const t = top(pile);
  return !t || stacks(card, t);
}

// Egyszerre ennyi lap vihető át: (szabad cellák + 1), és minden üres oszlop megduplázza.
function limit(P, to) {
  const free = cellsOf(P).filter((c) => !P[c].length).length;
  const empty = TABLEAU.filter((t) => !P[t].length && t !== to).length;
  return (free + 1) * 2 ** empty;
}

function foundFor(P, card) {
  return FOUND.find((f) => fitsFound(P[f], card)) || null;
}

// Biztonságos-e felrakni: nem lesz rá szükség az oszlopokban, ha a nála kisebb
// ellentétes színű lapok már mind fent vannak.
function safeToFound(P, card) {
  if (card.r <= 2) return true;
  const height = { s: 0, h: 0, d: 0, c: 0 };
  for (const f of FOUND) { const t = top(P[f]); if (t) height[t.s] = t.r; }
  const others = isRed(card) ? ['s', 'c'] : ['h', 'd'];
  return others.every((suit) => height[suit] >= card.r - 1);
}

function findMove(P) {
  // 1. Felső lap vagy cellában lévő lap a gyűjtőbe.
  for (const name of [...TABLEAU, ...cellsOf(P)]) {
    const card = top(P[name]);
    if (card && foundFor(P, card)) return { from: name, i: P[name].length - 1, to: foundFor(P, card) };
  }
  // 2. Egész sor áthelyezése másik oszlop lapjára.
  for (const from of TABLEAU) {
    const cards = P[from];
    if (!cards.length) continue;
    const i = runStart(cards);
    const n = cards.length - i;
    const to = TABLEAU.find((t) => t !== from && P[t].length && fitsTableau(P[t], cards[i]) && n <= limit(P, t));
    if (to) return { from, i, to };
  }
  // 3. Cellából oszlopra.
  for (const from of cellsOf(P)) {
    const card = top(P[from]);
    if (!card) continue;
    const to = TABLEAU.find((t) => P[t].length && fitsTableau(P[t], card));
    if (to) return { from, i: 0, to };
  }
  // A további lépések helyet foglalnak (cellát vagy üres oszlopot), ezért csak olyan lapot
  // mozdítanak, ami nem áll jó helyen: így a tipp sosem bont meg kész sort, és nem vezet körbe.
  const cell = cellsOf(P).find((c) => !P[c].length);
  const loose = TABLEAU.filter((t) => P[t].length > 1 && runStart(P[t]) === P[t].length - 1);
  // 4. Felső lap cellába, ha az alatta lévő lap ezután rögtön felmehet vagy átrakható.
  if (cell) {
    for (const from of loose) {
      const under = P[from][P[from].length - 2];
      const useful = foundFor(P, under)
        || TABLEAU.some((t) => t !== from && P[t].length && fitsTableau(P[t], under));
      if (useful) return { from, i: P[from].length - 1, to: cell };
    }
  }
  // 5. Sor üres oszlopra (csak ha nem az egész oszlop költözne).
  const empty = TABLEAU.find((t) => !P[t].length);
  if (empty) {
    for (const from of TABLEAU) {
      const cards = P[from];
      const i = cards.length ? runStart(cards) : 0;
      if (i > 0 && cards.length - i <= limit(P, empty)) return { from, i, to: empty };
    }
  }
  // 6. Végső esetben egy rossz helyen álló felső lap szabad cellába.
  if (cell && loose.length) return { from: loose[0], i: P[loose[0]].length - 1, to: cell };
  return null;
}

// Van-e egyáltalán szabályos lépés (az elakadás jelzéséhez).
function anyLegal(P) {
  const tops = [...TABLEAU, ...cellsOf(P)].map((name) => top(P[name])).filter(Boolean);
  if (!tops.length) return false;
  if (cellsOf(P).some((c) => !P[c].length) && TABLEAU.some((t) => P[t].length)) return true;
  if (TABLEAU.some((t) => !P[t].length)) return true;
  return tops.some((card) => foundFor(P, card) || TABLEAU.some((t) => {
    const target = top(P[t]);
    return target && target !== card && stacks(card, target);
  }));
}

export default {
  id: 'freecell',

  spec() { return { suits: ['s', 'h', 'd', 'c'] }; },

  randomSeed() { return 1 + Math.floor(Math.random() * 32000); },
  title(seed) { return '#' + seed; },
  seedRange: [1, 32000],

  // A klasszikus (Microsoft-féle) számozott leosztás: ugyanaz a szám mindig ugyanazt a partit adja.
  order(cards, seed) {
    const block = { s: 0, h: 1, d: 2, c: 3 };
    const deck = [];
    for (let d = 0; d < 52; d++) deck.push(cards[block['cdhs'[d % 4]] * 13 + Math.floor(d / 4)]);
    const out = [];
    let state = seed;
    for (let left = 52; left > 0; left--) {
      state = (state * 214013 + 2531011) % 2147483648;
      const j = Math.floor(state / 65536) % left;
      out.push(deck[j]);
      deck[j] = deck[left - 1];
    }
    return out;
  },

  deal(cards, options) {
    const count = [2, 3].includes(options && options.cells) ? options.cells : 4;
    const piles = {};
    for (const name of [...CELLS.slice(0, count), ...FOUND, ...TABLEAU]) piles[name] = [];
    cards.forEach((card, k) => { card.up = true; piles['t' + (k % 8)].push(card); });
    return { piles, x: {} };
  },

  layout({ W, H }, state, options, settings) {
    const margin = Math.max(4, Math.round(W * 0.012));
    const gapRatio = 0.08;
    const left = Boolean(settings.leftHanded);
    const piles = {};
    const cells = cellsOf(state.piles);

    // Fektetett telefon: a szabad cellák az egyik, az alappaklik a másik oldalra kerülnek (kettesével egymás alatt).
    if (W > H * 1.6) {
      const sideGapRatio = 0.35;
      const units = 8 + 7 * gapRatio + 2 * (2 + gapRatio) + 2 * sideGapRatio;
      const cw = Math.floor(Math.min((W - 2 * margin) / units, H / 3.6, 120));
      const ch = Math.round(cw * 1.4);
      const gap = Math.max(1, Math.round(cw * gapRatio));
      const tabW = 8 * cw + 7 * gap;
      const sideW = 2 * cw + gap;
      const sideGap = Math.round(cw * sideGapRatio);
      const start = Math.round((W - (tabW + 2 * sideW + 2 * sideGap)) / 2);
      const x0 = start + sideW + sideGap;
      const farX = x0 + tabW + sideGap;
      const y1 = margin + 2;
      const grid = (x, k) => ({ x: x + (k % 2) * (cw + gap), y: y1 + Math.floor(k / 2) * (ch + gap) });
      cells.forEach((c, k) => { piles[c] = { ...grid(left ? farX : start, k), slot: 'cell' }; });
      FOUND.forEach((f, k) => { piles[f] = { ...grid(left ? start : farX, k), slot: 'found' }; });
      TABLEAU.forEach((t, k) => { piles[t] = { x: x0 + k * (cw + gap), y: y1, fan: 'down', slot: 'empty' }; });
      return { cw, ch, margin, piles };
    }

    const cw = Math.floor(Math.min((W - 2 * margin) / (8 + 7 * gapRatio), H / 5.2, 120));
    const ch = Math.round(cw * 1.4);
    const gap = Math.max(1, Math.round(cw * gapRatio));
    const x0 = Math.round((W - (8 * cw + 7 * gap)) / 2);
    const col = (k) => x0 + k * (cw + gap);
    const y1 = margin + 2;
    const y2 = y1 + ch + Math.round(cw * 0.24);

    cells.forEach((c, k) => { piles[c] = { x: col(left ? 8 - cells.length + k : k), y: y1, slot: 'cell' }; });
    FOUND.forEach((f, k) => { piles[f] = { x: col(left ? k : 4 + k), y: y1, slot: 'found' }; });
    TABLEAU.forEach((t, k) => { piles[t] = { x: col(k), y: y2, fan: 'down', slot: 'empty' }; });
    return { cw, ch, margin, piles };
  },

  canDrag(state, pile, i) {
    const P = state.piles;
    if (isFound(pile)) return false;
    if (isCell(pile)) return true;
    const cards = P[pile];
    return validRun(cards, i) && cards.length - i <= limit(P, null);
  },

  canDrop(state, from, i, to) {
    if (from === to) return false;
    const P = state.piles;
    const card = P[from][i];
    const n = P[from].length - i;
    if (isCell(to)) return n === 1 && !P[to].length;
    if (isFound(to)) return n === 1 && fitsFound(P[to], card);
    return fitsTableau(P[to], card) && n <= limit(P, to);
  },

  move(state, from, i, to) {
    const P = state.piles;
    P[to].push(...P[from].splice(i));
    return isFound(to) ? 10 : 0;
  },

  // Koppintás: gyűjtő, ha lehet; különben másik oszlop; egy lapnál szabad cella; végül üres oszlop.
  tap(state, pile, i) {
    const P = state.piles;
    if (i < 0 || !this.canDrag(state, pile, i)) return null;
    const cards = P[pile];
    const card = cards[i];
    const n = cards.length - i;
    if (n === 1) {
      const f = foundFor(P, card);
      if (f) return { to: f };
    }
    const others = TABLEAU.filter((t) => t !== pile);
    const filled = others.find((t) => P[t].length && fitsTableau(P[t], card) && n <= limit(P, t));
    if (filled) return { to: filled };
    if (n === 1 && isTableau(pile)) {
      const cell = cellsOf(P).find((c) => !P[c].length);
      if (cell) return { to: cell };
    }
    if (isCell(pile) || i > 0) {
      const empty = others.find((t) => !P[t].length && n <= limit(P, t));
      if (empty) return { to: empty };
    }
    return null;
  },

  hint(state) { return findMove(state.piles); },

  stuck(state) { return !anyLegal(state.piles); },

  won(state) {
    return FOUND.every((f) => state.piles[f].length === 13);
  },

  // A biztonságosan felrakható lapok maguktól felmennek a gyűjtőbe.
  auto(state) {
    const P = state.piles;
    for (const name of [...TABLEAU, ...cellsOf(P)]) {
      const card = top(P[name]);
      if (!card || !safeToFound(P, card)) continue;
      const to = foundFor(P, card);
      if (to) return { from: name, i: P[name].length - 1, to };
    }
    return null;
  },
};
