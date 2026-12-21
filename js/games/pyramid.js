// Piramis: 28 lap hét sorban. Két szabad lap levehető, ha együtt 13-at adnak (a Király egyedül is).
// Szabad az a lap, amit alulról már semmi nem takar. Akkor nyertél, ha a piramis elfogyott.

import { top } from '../cards.js';

const ROWS = 7;
const CELLS = Array.from({ length: 28 }, (_, k) => 'p' + k);

// A k. hely sora és a soron belüli helye, illetve a két lap, ami takarja (a következő sorban).
const ROW_OF = [];
const COL_OF = [];
for (let r = 0, k = 0; r < ROWS; r++) for (let c = 0; c <= r; c++, k++) { ROW_OF[k] = r; COL_OF[k] = c; }
const firstOfRow = (r) => (r * (r + 1)) / 2;
const coveredBy = (k) => {
  const r = ROW_OF[k];
  if (r === ROWS - 1) return [];
  const below = firstOfRow(r + 1) + COL_OF[k];
  return [below, below + 1];
};

const isCell = (name) => name[0] === 'p';
const free = (P, k) => P['p' + k].length > 0 && coveredBy(k).every((b) => !P['p' + b].length);
const passesLeft = (state, options) => (options.passes || 3) - (state.x.pass || 1);

// A levehető lapok helyei: a piramis szabad lapjai és a talon mellé kirakott felső lap.
function playable(P) {
  const names = CELLS.filter((_, k) => free(P, k));
  if (P.waste.length) names.push('waste');
  return names;
}

function isPlayable(P, name) {
  if (name === 'waste') return P.waste.length > 0;
  return isCell(name) && free(P, Number(name.slice(1)));
}

const pairs = (a, b) => Boolean(a && b && a.r + b.r === 13);

// Levesz egy vagy két lapot. Pont: piramisból levett lap 5, az utolsó lapnál 100 jutalom.
function remove(P, names) {
  let score = 0;
  for (const name of names) {
    P.out.push(P[name].pop());
    if (isCell(name)) score += 5;
  }
  if (CELLS.every((c) => !P[c].length)) score += 100;
  return score;
}

function findPair(P) {
  const names = playable(P);
  const king = names.find((n) => top(P[n]).r === 13);
  if (king) return { pile: king };
  // Előbb két piramislap, utána piramislap a talon lapjával.
  for (let a = 0; a < names.length; a++) {
    for (let b = a + 1; b < names.length; b++) {
      if (pairs(top(P[names[a]]), top(P[names[b]]))) {
        return { from: names[b], i: P[names[b]].length - 1, to: names[a] };
      }
    }
  }
  return null;
}

export default {
  id: 'pyramid',

  spec() { return { suits: ['s', 'h', 'd', 'c'] }; },

  deal(cards) {
    const piles = { stock: [], waste: [], out: [] };
    CELLS.forEach((name) => {
      const card = cards.shift();
      card.up = true;
      piles[name] = [card];
    });
    piles.stock = cards;
    return { piles, x: { pass: 1 } };
  },

  layout({ W, H }, state, options, settings) {
    const margin = Math.max(4, Math.round(W * 0.012));
    const gapRatio = 0.08;
    const rowStep = 0.52;                       // a sorok ennyivel csúsznak egymás alá (a lapmagasság arányában)
    const tall = 1 + (ROWS - 1) * rowStep;      // a piramis magassága lapmagasságban
    const wide = W > H * 1.25;                  // fekvő nézet: a talon a piramis mellé kerül
    const left = Boolean(settings.leftHanded);

    const fitW = (W - 2 * margin) / (wide ? 9.6 + 6 * gapRatio : 7 + 6 * gapRatio);
    const fitH = (H - 2 * margin) / ((wide ? tall : tall + 1.3) * 1.4);
    const cw = Math.floor(Math.min(fitW, fitH, 120));
    const ch = Math.round(cw * 1.4);
    const gap = Math.max(1, Math.round(cw * gapRatio));
    const stepX = cw + gap;
    const pyramidW = 7 * cw + 6 * gap;
    const side = Math.round(cw * 2.4);          // fekvőben ennyi hely kell oldalt a talonnak

    const y0 = margin + 2;
    let x0 = Math.round((W - pyramidW) / 2);
    if (wide) x0 = Math.round((W - pyramidW - side) / 2) + (left ? side : 0);

    const piles = {};
    CELLS.forEach((name, k) => {
      const r = ROW_OF[k];
      piles[name] = {
        x: Math.round(x0 + (pyramidW - cw) / 2 + (COL_OF[k] - r / 2) * stepX),
        y: Math.round(y0 + r * ch * rowStep),
        z: r * 10,
      };
    });

    const stockSlot = state.piles.stock.length || passesLeft(state, options) > 0 ? 'stock' : 'empty';
    if (wide) {
      const sx = left ? x0 - side + Math.round(cw * 0.2) : x0 + pyramidW + Math.round(cw * 0.6);
      piles.stock = { x: sx, y: y0, slot: stockSlot };
      piles.waste = { x: sx, y: y0 + ch + gap * 3, slot: 'empty' };
      piles.out = { x: sx, y: y0 + 2 * (ch + gap * 3), slot: 'empty' };
    } else {
      const y = Math.round(y0 + tall * ch + ch * 0.3);
      const a = x0;
      const b = x0 + pyramidW - cw;
      piles.stock = { x: left ? a : b, y, slot: stockSlot };
      piles.waste = { x: left ? a + stepX : b - stepX, y, slot: 'empty' };
      piles.out = { x: left ? b : a, y, slot: 'empty' };
    }
    return { cw, ch, margin, piles };
  },

  // Húzással is párosítható: a lapot a párjára kell ejteni.
  canDrag(state, pile, i) {
    const P = state.piles;
    return pile !== 'stock' && pile !== 'out' && i === P[pile].length - 1 && isPlayable(P, pile);
  },

  canDrop(state, from, i, to) {
    const P = state.piles;
    return from !== to && isPlayable(P, to) && pairs(top(P[from]), top(P[to]));
  },

  move(state, from, i, to) {
    return remove(state.piles, [to, from]);
  },

  tap(state, pile, i, options, ctx) {
    const P = state.piles;
    if (pile === 'stock') {
      if (P.stock.length) {
        return { act: () => { const card = P.stock.pop(); card.up = true; P.waste.push(card); return 0; } };
      }
      if (!P.waste.length) return null;
      if (passesLeft(state, options) <= 0) return { msg: 'Nincs több átforgatás.' };
      return {
        act: () => {
          while (P.waste.length) { const card = P.waste.pop(); card.up = false; P.stock.push(card); }
          state.x.pass = (state.x.pass || 1) + 1;
          return 0;
        },
      };
    }
    if (i < 0 || !isPlayable(P, pile)) return null;
    const card = top(P[pile]);
    if (card.r === 13) return { act: () => remove(P, [pile]), sound: 'move' };
    const chosen = ctx && ctx.selected;
    if (chosen === pile) return { select: null };
    if (chosen && isPlayable(P, chosen) && pairs(card, top(P[chosen]))) {
      return { act: () => remove(P, [chosen, pile]), sound: 'move' };
    }
    return { select: pile };
  },

  hint(state, options) {
    const P = state.piles;
    const pair = findPair(P);
    if (pair) return pair;
    if (P.stock.length) return { pile: 'stock' };
    if (P.waste.length && passesLeft(state, options) > 0) return { pile: 'stock' };
    return null;
  },

  stuck(state, options) { return !this.hint(state, options); },

  won(state) {
    return CELLS.every((c) => !state.piles[c].length);
  },
};
