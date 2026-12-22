// Spider: két pakli, tíz oszlop. Királytól Ászig tartó, egyszínű sorozatokat kell összerakni;
// a kész sorozat lekerül az asztalról. Nyolc sorozat után nyert a parti.

import { top } from '../cards.js';

const TABLEAU = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => 't' + k);
const DONE = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => 'd' + k);

const isTableau = (name) => name[0] === 't';
const follows = (lower, upper) => upper.up && lower.s === upper.s && upper.r === lower.r + 1;

// Felvehető-e a lap a rajta lévőkkel együtt: csak egyszínű, egyesével csökkenő sor mozdítható.
function movable(cards, i) {
  if (!cards[i] || !cards[i].up) return false;
  for (let k = i; k < cards.length - 1; k++) if (!follows(cards[k + 1], cards[k])) return false;
  return true;
}

// A legfelső lapra végződő leghosszabb mozdítható sor kezdete.
function runStart(cards) {
  let i = cards.length - 1;
  while (i > 0 && follows(cards[i], cards[i - 1])) i--;
  return i;
}

// Letehető-e: üres oszlopra bármi, egyébként eggyel nagyobb lapra (a szín itt nem számít).
function fits(pile, card) {
  const t = top(pile);
  return !t || (t.up && t.r === card.r + 1);
}

// Ha az oszlop tetején kész a Király–Ász sorozat, leveszi az asztalról. Igaz, ha levett egyet.
function collect(P, name) {
  const cards = P[name];
  if (cards.length < 13) return false;
  const start = cards.length - 13;
  if (cards[start].r !== 13 || !movable(cards, start)) return false;
  const free = DONE.find((d) => !P[d].length);
  P[free].push(...cards.splice(start).reverse());
  return true;
}

function flipTop(P, name) {
  const t = top(P[name]);
  if (t && !t.up) t.up = true;
}

// Tipp: csak olyan lépést javasol, ami biztosan előrevisz, így sosem vezet körbe.
//  1. egyszínű sor összekapcsolása, 2. lefordított lap felszabadítása másik lapra téve,
//  3. lefordított lap felszabadítása üres oszlopra téve.
function findMove(P) {
  const sameSuit = [];
  const reveal = [];
  const revealToEmpty = [];
  for (const from of TABLEAU) {
    const cards = P[from];
    if (!cards.length) continue;
    const i = runStart(cards);
    const card = cards[i];
    const below = cards[i - 1];
    const reveals = Boolean(below && !below.up);
    for (const to of TABLEAU) {
      if (to === from) continue;
      const t = top(P[to]);
      if (!t) { if (reveals) revealToEmpty.push({ from, i, to }); continue; }
      if (!t.up || t.r !== card.r + 1) continue;
      // Amíg van talon, a magányos lapot nem viszi el az oszlopából: az csak újra kiürítené az oszlopot,
      // amit osztás előtt megint fel kellene tölteni.
      const lonely = cards.length === 1 && P.stock.length > 0;
      if (t.s === card.s) { if (!lonely) sameSuit.push({ from, i, to }); }
      else if (reveals) reveal.push({ from, i, to });
    }
  }
  return sameSuit[0] || reveal[0] || revealToEmpty[0] || null;
}

// Van-e egyáltalán szabályos lépés (az elakadás jelzéséhez).
function anyLegal(P) {
  if (P.stock.length) return true;
  return TABLEAU.some((from) => P[from].length && TABLEAU.some((to) => {
    if (to === from) return false;
    const t = top(P[to]);
    if (!t) return P[from].length > 1;
    // Nemcsak a legfelső lap vihető, hanem a mozdítható sor bármelyik lapja a rajta lévőkkel együtt.
    return t.up && P[from].slice(runStart(P[from])).some((card) => t.r === card.r + 1);
  }));
}

export default {
  id: 'spider',

  // 1 szín: nyolcszor a pikk; 2 szín: pikk és kőr; 4 szín: két teljes pakli.
  spec(options) {
    const kinds = { 1: ['s'], 2: ['s', 'h'], 4: ['s', 'h', 'd', 'c'] }[options.suits] || ['s'];
    return { suits: Array.from({ length: 8 }, (_, k) => kinds[k % kinds.length]) };
  },

  deal(cards) {
    const piles = {};
    for (const d of DONE) piles[d] = [];
    TABLEAU.forEach((t, k) => {
      piles[t] = cards.splice(0, k < 4 ? 6 : 5);
      top(piles[t]).up = true;
    });
    piles.stock = cards;
    return { piles, x: { startScore: 500 } };
  },

  layout({ W, H }, state, options, settings) {
    const margin = Math.max(3, Math.round(W * 0.01));
    const gapRatio = 0.07;
    const left = Boolean(settings.leftHanded);
    const piles = {};

    // Fektetett telefon: a talon és a kész sorozatok oldalra kerülnek, az oszlopok a teljes magasságot megkapják.
    if (W > H * 1.6) {
      const sideRatio = 1.6;      // az oldalsó sáv szélessége lapszélességben
      const sideGapRatio = 0.35;
      const cw = Math.floor(Math.min((W - 2 * margin) / (10 + 9 * gapRatio + sideGapRatio + sideRatio), H / 3.6, 110));
      const ch = Math.round(cw * 1.4);
      const gap = Math.max(1, Math.round(cw * gapRatio));
      const tabW = 10 * cw + 9 * gap;
      const sideW = Math.round(cw * sideRatio);
      const sideGap = Math.round(cw * sideGapRatio);
      const x0 = Math.round((W - (tabW + sideGap + sideW)) / 2) + (left ? sideW + sideGap : 0);
      const sx = left ? x0 - sideGap - sideW : x0 + tabW + sideGap;
      const y1 = margin + 2;
      const stackDx = Math.round(cw * 0.15);
      const step = Math.round(cw * 0.085);
      DONE.forEach((d, k) => { piles[d] = { x: sx + k * step, y: y1 + ch + Math.round(cw * 0.3), z: k * 20 }; });
      piles.stock = { x: left ? sx : sx + sideW - cw, y: y1, fan: 'stacks', size: 10, dx: left ? stackDx : -stackDx };
      TABLEAU.forEach((t, k) => { piles[t] = { x: x0 + k * (cw + gap), y: y1, fan: 'down', slot: 'empty' }; });
      return { cw, ch, margin, piles };
    }

    const cw = Math.floor(Math.min((W - 2 * margin) / (10 + 9 * gapRatio), H / 5, 110));
    const ch = Math.round(cw * 1.4);
    const gap = Math.max(1, Math.round(cw * gapRatio));
    const x0 = Math.round((W - (10 * cw + 9 * gap)) / 2);
    const col = (k) => x0 + k * (cw + gap);
    const y1 = margin + 2;
    const y2 = y1 + ch + Math.round(cw * 0.24);
    const step = Math.round(cw * 0.42);
    const stackDx = Math.round(cw * 0.24);

    // A kész sorozatok az egyik sarokban gyűlnek, a talon (osztásonként egy köteg) a másikban.
    DONE.forEach((d, k) => { piles[d] = { x: left ? col(9) - k * step : col(0) + k * step, y: y1, z: k * 20 }; });
    piles.stock = { x: left ? col(0) : col(9), y: y1, fan: 'stacks', size: 10, dx: left ? stackDx : -stackDx };
    TABLEAU.forEach((t, k) => { piles[t] = { x: col(k), y: y2, fan: 'down', slot: 'empty' }; });
    return { cw, ch, margin, piles };
  },

  canDrag(state, pile, i) {
    return isTableau(pile) && movable(state.piles[pile], i);
  },

  canDrop(state, from, i, to) {
    return from !== to && isTableau(to) && fits(state.piles[to], state.piles[from][i]);
  },

  // Pont: minden lépés -1, minden kész sorozat +100 (500-ról indul).
  move(state, from, i, to) {
    const P = state.piles;
    P[to].push(...P[from].splice(i));
    let score = -1;
    if (collect(P, to)) { score += 100; flipTop(P, to); }
    flipTop(P, from);
    return score;
  },

  tap(state, pile, i) {
    const P = state.piles;
    if (pile === 'stock') {
      if (!P.stock.length) return null;
      if (TABLEAU.some((t) => !P[t].length)) return { msg: 'Osztás előtt minden oszlopban kell lennie lapnak.' };
      return {
        act: () => {
          let score = -1;
          for (const t of TABLEAU) {
            const card = P.stock.pop();
            if (!card) break;
            card.up = true;
            P[t].push(card);
          }
          for (const t of TABLEAU) if (collect(P, t)) { score += 100; flipTop(P, t); }
          return score;
        },
      };
    }
    if (i < 0 || !this.canDrag(state, pile, i)) return null;
    const card = P[pile][i];
    const others = TABLEAU.filter((t) => t !== pile);
    const filled = others.filter((t) => P[t].length && fits(P[t], card));
    const to = filled.find((t) => top(P[t]).s === card.s)   // elsőként azonos színre
      || filled[0]                                           // aztán bármilyen eggyel nagyobb lapra
      || (i > 0 ? others.find((t) => !P[t].length) : null);  // végül üres oszlopra, ha van értelme
    return to ? { to } : null;
  },

  hint(state) {
    const P = state.piles;
    const move = findMove(P);
    if (move) return move;
    if (!P.stock.length) return null;
    const empty = TABLEAU.find((t) => !P[t].length);
    if (!empty) return { pile: 'stock' };
    // Osztani csak akkor lehet, ha nincs üres oszlop: előbb azt kell feltölteni, lehetőleg sor megbontása nélkül.
    const whole = TABLEAU.find((t) => P[t].length > 1 && runStart(P[t]) > 0);
    if (whole) return { from: whole, i: runStart(P[whole]), to: empty };
    const any = TABLEAU.find((t) => P[t].length > 1);
    return any ? { from: any, i: P[any].length - 1, to: empty } : null;
  },

  stuck(state) { return !anyLegal(state.piles); },

  won(state) {
    return DONE.every((d) => state.piles[d].length === 13);
  },
};
