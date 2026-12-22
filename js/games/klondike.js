// Klondike: a klasszikus pasziánsz. Hét oszlop, talon, és négy gyűjtő Ásztól Királyig.

import { isRed, top } from '../cards.js';

const TABLEAU = [0, 1, 2, 3, 4, 5, 6].map((k) => 't' + k);
const FOUND = [0, 1, 2, 3].map((k) => 'f' + k);

const isTableau = (name) => name[0] === 't';
const isFound = (name) => name[0] === 'f';

// Gyűjtő: Ásszal indul, utána ugyanaz a szín, eggyel nagyobb lap.
function fitsFound(pile, card) {
  const t = top(pile);
  return t ? t.s === card.s && card.r === t.r + 1 : card.r === 1;
}

// Oszlop: üresre csak Király, egyébként ellentétes szín és eggyel kisebb lap.
function fitsTableau(pile, card) {
  const t = top(pile);
  return t ? t.up && isRed(t) !== isRed(card) && card.r === t.r - 1 : card.r === 13;
}

function firstUp(cards) {
  const i = cards.findIndex((c) => c.up);
  return i < 0 ? cards.length : i;
}

function foundFor(P, card) {
  return FOUND.find((f) => fitsFound(P[f], card)) || null;
}

// Oszlop, ahova a lap ráfér. Előbb a nem üres oszlopokat nézi, hogy a Király ne vándoroljon feleslegesen.
function tableauFor(P, card, except, allowEmpty) {
  const filled = TABLEAU.find((t) => t !== except && P[t].length && fitsTableau(P[t], card));
  if (filled) return filled;
  if (!allowEmpty || card.r !== 13) return null;
  return TABLEAU.find((t) => t !== except && !P[t].length) || null;
}

// Átforgatható-e még a talon. A Nehéz fokozaton (options.passes) csak ennyiszer megy végig.
function canRecycle(state, options) {
  return !options.passes || (state.x.passes || 0) < options.passes - 1;
}

// Hasznos lépés keresése (a talon lapozása nélkül). A tipp és az elakadás-jelzés is ezt használja.
function findMove(P) {
  // 1. Bármi, ami felmehet a gyűjtőbe.
  for (const name of ['waste', ...TABLEAU]) {
    const card = top(P[name]);
    if (!card || !card.up) continue;
    const to = foundFor(P, card);
    if (to) return { from: name, i: P[name].length - 1, to };
  }
  // 2. Egész felfordított sor áthelyezése, ha ezzel lefordított lap vagy üres oszlop szabadul fel.
  for (const name of TABLEAU) {
    const cards = P[name];
    const i = firstUp(cards);
    if (i >= cards.length) continue;
    const to = tableauFor(P, cards[i], name, i > 0);
    if (to) return { from: name, i, to };
  }
  // 3. A talon felső lapja egy oszlopra.
  const waste = top(P.waste);
  if (waste) {
    const to = tableauFor(P, waste, null, true);
    if (to) return { from: 'waste', i: P.waste.length - 1, to };
  }
  // 4. Sor egy részének áthelyezése, ha az alatta lévő lap így felmehet a gyűjtőbe.
  for (const name of TABLEAU) {
    const cards = P[name];
    for (let i = firstUp(cards) + 1; i < cards.length; i++) {
      if (!foundFor(P, cards[i - 1])) continue;
      const to = tableauFor(P, cards[i], name, false);
      if (to) return { from: name, i, to };
    }
  }
  return null;
}

// A talonnak azok a lapjai, amik lapozással valóban felülre kerülhetnek. Hármas húzásnál ez csak minden harmadik.
function reachable(P, state, options) {
  const all = [...P.waste, ...[...P.stock].reverse()];
  const step = options.draw === 3 ? 3 : 1;
  const out = new Set();
  const walk = (from) => {
    for (let i = from + step; i < all.length; i += step) out.add(all[i]);
    if (all.length) out.add(all[all.length - 1]);
  };
  if (P.stock.length) walk(P.waste.length - 1);
  if (canRecycle(state, options)) walk(-1);
  return [...out];
}

// Kerülő lépés: önmagában nem hasznos, de utána egy másik lap letehető. Vagy egy gyűjtőből visszavett lap,
// vagy egy sor alja, ami alól így szabad lesz egy lap.
function sideStep(P, cards) {
  const others = [...cards, ...TABLEAU.map((name) => P[name][firstUp(P[name])])];
  if (P.waste.length) others.push(top(P.waste));
  const useful = (base) => others.some((c) => c && isRed(c) !== isRed(base) && c.r === base.r - 1);
  for (const name of FOUND) {
    const card = top(P[name]);
    const to = card && tableauFor(P, card, null, false);
    if (to && useful(card)) return { from: name, i: P[name].length - 1, to };
  }
  for (const name of TABLEAU) {
    const column = P[name];
    for (let i = firstUp(column) + 1; i < column.length; i++) {
      const to = tableauFor(P, column[i], name, false);
      if (to && useful(column[i - 1])) return { from: name, i, to };
    }
  }
  return null;
}

export default {
  id: 'klondike',

  spec() { return { suits: ['s', 'h', 'd', 'c'] }; },

  deal(cards) {
    const piles = { stock: [], waste: [] };
    for (const f of FOUND) piles[f] = [];
    TABLEAU.forEach((t, k) => {
      piles[t] = cards.splice(0, k + 1);
      top(piles[t]).up = true;
    });
    piles.stock = cards;
    return { piles, x: { passes: 0 } };
  },

  layout({ W, H }, state, options, settings) {
    const margin = Math.max(4, Math.round(W * 0.012));
    const gapRatio = 0.09;
    const left = Boolean(settings.leftHanded);
    const show = options.draw === 3 ? 3 : 1;
    const piles = {};

    // Fektetett telefon: az alappaklik az egyik, a talon a másik oldalra kerül, az oszlopok fentről indulnak.
    if (W > H * 1.6) {
      const sideGapRatio = 0.35;
      const stockRatio = 1 + (show - 1) * 0.32;                 // a talon és a mellé kirakott lapok szélessége
      const units = 7 + 6 * gapRatio + (2 + gapRatio) + stockRatio + 2 * sideGapRatio;
      const cw = Math.floor(Math.min((W - 2 * margin) / units, H / 3.6, 120));
      const ch = Math.round(cw * 1.4);
      const gap = Math.round(cw * gapRatio);
      const dx = Math.round(cw * 0.32);
      const tabW = 7 * cw + 6 * gap;
      const foundW = 2 * cw + gap;
      const stockW = cw + (show - 1) * dx;
      const sideGap = Math.round(cw * sideGapRatio);
      const start = Math.round((W - (foundW + stockW + tabW + 2 * sideGap)) / 2);
      // Jobbkezes elrendezés: alappaklik balra, talon jobbra; balkezesnél fordítva.
      const x0 = start + (left ? stockW : foundW) + sideGap;
      const foundX = left ? x0 + tabW + sideGap : start;
      const stockX = left ? start : x0 + tabW + sideGap;
      const y1 = margin + 2;
      FOUND.forEach((f, k) => {
        piles[f] = { x: foundX + (k % 2) * (cw + gap), y: y1 + Math.floor(k / 2) * (ch + gap), slot: 'found' };
      });
      piles.stock = { x: left ? stockX : stockX + stockW - cw, y: y1, slot: canRecycle(state, options) ? 'stock' : 'empty' };
      piles.waste = { x: stockX, y: y1 + ch + 2 * gap, fan: 'h', dx, show };
      TABLEAU.forEach((t, k) => { piles[t] = { x: x0 + k * (cw + gap), y: y1, fan: 'down', slot: 'king' }; });
      return { cw, ch, margin, piles };
    }

    const cw = Math.floor(Math.min((W - 2 * margin) / (7 + 6 * gapRatio), H / 5.4, 120));
    const ch = Math.round(cw * 1.4);
    const gap = Math.round(cw * gapRatio);
    const x0 = Math.round((W - (7 * cw + 6 * gap)) / 2);
    const col = (k) => x0 + k * (cw + gap);
    const y1 = margin + 2;
    const y2 = y1 + ch + Math.round(cw * 0.24);
    const dx = Math.round(cw * 0.32);

    // Alapból a talon jobb oldalon van (jobb hüvelykujjhoz); balkezes elrendezésben tükrözve.
    FOUND.forEach((f, k) => { piles[f] = { x: col(left ? 3 + k : k), y: y1, slot: 'found' }; });
    piles.stock = { x: col(left ? 0 : 6), y: y1, slot: canRecycle(state, options) ? 'stock' : 'empty' };
    piles.waste = { x: left ? col(1) : col(5) - (show - 1) * dx, y: y1, fan: 'h', dx, show };
    TABLEAU.forEach((t, k) => { piles[t] = { x: col(k), y: y2, fan: 'down', slot: 'king' }; });
    return { cw, ch, margin, piles };
  },

  canDrag(state, pile, i) {
    const cards = state.piles[pile];
    if (pile === 'stock') return false;
    if (isTableau(pile)) return cards[i].up;
    return i === cards.length - 1;
  },

  canDrop(state, from, i, to) {
    if (from === to) return false;
    const P = state.piles;
    const card = P[from][i];
    if (isFound(to)) return !isFound(from) && i === P[from].length - 1 && fitsFound(P[to], card);
    if (isTableau(to)) return fitsTableau(P[to], card);
    return false;
  },

  // Áthelyezi a lapokat, és visszaadja a pontváltozást.
  move(state, from, i, to) {
    const P = state.piles;
    P[to].push(...P[from].splice(i));
    let score = 0;
    if (isFound(to)) score += 10;
    else if (from === 'waste') score += 5;
    else if (isFound(from)) score -= 15;
    if (isTableau(from)) {
      const t = top(P[from]);
      if (t && !t.up) { t.up = true; score += 5; }
    }
    return score;
  },

  // Koppintás: a talon lapoz, egy lap pedig magától a legjobb helyre megy.
  tap(state, pile, i, options) {
    const P = state.piles;
    if (pile === 'stock') {
      if (P.stock.length) {
        return {
          act: () => {
            const n = Math.min(options.draw === 3 ? 3 : 1, P.stock.length);
            for (let k = 0; k < n; k++) { const c = P.stock.pop(); c.up = true; P.waste.push(c); }
            return 0;
          },
        };
      }
      if (P.waste.length) {
        if (!canRecycle(state, options)) return { msg: 'A talon többször nem forgatható át.' };
        return {
          act: () => {
            while (P.waste.length) { const c = P.waste.pop(); c.up = false; P.stock.push(c); }
            state.x.passes = (state.x.passes || 0) + 1;
            return 0;
          },
        };
      }
      return null;
    }
    if (i < 0 || !this.canDrag(state, pile, i)) return null;
    const cards = P[pile];
    const card = cards[i];
    const single = i === cards.length - 1;
    if (single && !isFound(pile)) {
      const f = foundFor(P, card);
      if (f) return { to: f };
    }
    // Királyt csak akkor visz üres oszlopra, ha ezzel történik valami (nem az oszlop alján áll).
    const to = tableauFor(P, card, pile, !isTableau(pile) || i > 0);
    return to ? { to } : null;
  },

  hint(state, options) {
    const P = state.piles;
    const cards = reachable(P, state, options);
    if (findMove(P)) return findMove(P);
    if (cards.some((card) => foundFor(P, card) || tableauFor(P, card, null, true))) return { pile: 'stock' };
    return sideStep(P, cards);
  },

  // Elakadt a játék, ha nincs hasznos lépés, a talon még elérhető lapjai közül sem tehető le egy sem,
  // és kerülő lépéssel sem lehet továbbjutni.
  stuck(state, options) { return !this.hint(state, options); },

  won(state) {
    return FOUND.every((f) => state.piles[f].length === 13);
  },

  // Automatikus befejezés: ha a talon üres és minden lap felfordítva van, a lapok maguktól felmennek.
  auto(state) {
    const P = state.piles;
    if (P.stock.length || P.waste.length) return null;
    if (TABLEAU.some((t) => P[t].some((c) => !c.up))) return null;
    for (const t of TABLEAU) {
      const card = top(P[t]);
      if (!card) continue;
      const to = foundFor(P, card);
      if (to) return { from: t, i: P[t].length - 1, to };
    }
    return null;
  },
};
