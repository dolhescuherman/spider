// TriPeaks: három csúcs, 28 lap. A szabad lapok közül az vehető le, ami eggyel kisebb vagy nagyobb
// a lerakott lapnál (az Ász és a Király is szomszédok). Akkor nyertél, ha mindhárom csúcs elfogyott.

import { top } from '../cards.js';

const CELLS = Array.from({ length: 28 }, (_, k) => 't' + k);

// Helyek: 0–2 a csúcsok, 3–8 a második sor, 9–17 a harmadik, 18–27 az alsó (nyitott) sor.
// covers(k): az a két lap, ami a k. helyet takarja.
function covers(k) {
  if (k < 3) return [3 + 2 * k, 4 + 2 * k];
  if (k < 9) { const m = k - 3; const at = 9 + 3 * (m >> 1) + (m & 1); return [at, at + 1]; }
  if (k < 18) return [k + 9, k + 10];
  return [];
}

// A hely sora és vízszintes helye (lapszélességnyi lépésekben, az alsó sor bal szélétől).
function place(k) {
  if (k < 3) return { row: 0, col: 3 * k + 1.5 };
  if (k < 9) { const m = k - 3; return { row: 1, col: 3 * (m >> 1) + (m & 1) + 1 }; }
  if (k < 18) return { row: 2, col: k - 9 + 0.5 };
  return { row: 3, col: k - 18 };
}

const isCell = (name) => name[0] === 't';
const free = (P, k) => P['t' + k].length > 0 && covers(k).every((c) => !P['t' + c].length);
// Szomszédos-e két lap. Könnyű fokozaton az Ász és a Király is az (options.wrap), a többin nem.
function near(a, b, options) {
  const d = Math.abs(a.r - b.r);
  return d === 1 || (d === 12 && (!options || options.wrap !== false));
}
const fits = (P, card, options) => Boolean(P.waste.length && near(card, top(P.waste), options));

function playable(P, options) {
  return CELLS.filter((name, k) => free(P, k) && fits(P, top(P[name]), options));
}

// Hány lefordított lapot szabadít fel a lap levétele (a tipp ezt részesíti előnyben).
function opens(P, k) {
  let n = 0;
  for (let up = 0; up < 18; up++) {
    if (!P['t' + up].length) continue;
    const c = covers(up);
    if (c.includes(k) && c.every((x) => x === k || !P['t' + x].length)) n++;
  }
  return n;
}

export default {
  id: 'tripeaks',

  spec() { return { suits: ['s', 'h', 'd', 'c'] }; },

  deal(cards, options) {
    // Nehéz fokozaton néhány lap kimarad a talonból (a „gone” pakli nem látszik az asztalon).
    const piles = { stock: [], waste: [], gone: [] };
    CELLS.forEach((name, k) => {
      const card = cards.shift();
      card.up = k >= 18;
      piles[name] = [card];
    });
    const first = cards.pop();
    first.up = true;
    piles.waste = [first];
    piles.gone = cards.splice(0, Math.max(0, Math.min(10, Number(options && options.short) || 0)));
    piles.stock = cards;
    return { piles, x: { streak: 0 } };
  },

  layout({ W, H }, state, options, settings) {
    const margin = Math.max(3, Math.round(W * 0.01));
    // Keskeny (álló) képernyőn a lapok kicsit egymásra csúsznak, így nagyobbak lehetnek.
    const stepRatio = W < 520 ? 0.93 : 1.07;
    const rowStep = 0.5;
    const tall = 1 + 3 * rowStep + 0.35 + 1;    // csúcsok + hézag + talon sora, lapmagasságban
    const fitW = (W - 2 * margin) / (1 + 9 * stepRatio);
    const fitH = (H - 2 * margin) / (tall * 1.4);
    const cw = Math.floor(Math.min(fitW, fitH, 120));
    const ch = Math.round(cw * 1.4);
    const stepX = cw * stepRatio;
    const x0 = Math.round((W - (cw + 9 * stepX)) / 2);
    const y0 = margin + 2;
    const left = Boolean(settings.leftHanded);

    const piles = {};
    CELLS.forEach((name, k) => {
      const { row, col } = place(k);
      piles[name] = { x: Math.round(x0 + col * stepX), y: Math.round(y0 + row * ch * rowStep), z: row * 40 + Math.round(col * 2) };
    });

    // Alul középen a lerakott lap, mellette a talon (négyesével kötegelve, hogy látsszon, mennyi van még).
    const y = Math.round(y0 + (1 + 3 * rowStep + 0.35) * ch);
    const mid = Math.round(W / 2);
    const fan = Math.max(2, Math.round(cw * 0.13));
    piles.waste = { x: left ? mid + Math.round(cw * 0.15) : mid - cw - Math.round(cw * 0.15), y, slot: 'empty' };
    piles.stock = {
      x: left ? mid - cw - Math.round(cw * 0.15) : mid + Math.round(cw * 0.15),
      y, fan: 'stacks', size: 4, dx: left ? -fan : fan, slot: 'empty',
    };
    return { cw, ch, margin, piles };
  },

  canDrag(state, pile) {
    return isCell(pile) && free(state.piles, Number(pile.slice(1)));
  },

  canDrop(state, from, i, to, options) {
    return to === 'waste' && isCell(from) && fits(state.piles, top(state.piles[from]), options);
  },

  // Pont: minden egymás utáni levett lap eggyel többet ér (10, 20, 30…), a húzás megszakítja a sort.
  move(state, from) {
    const P = state.piles;
    const card = P[from].pop();
    card.up = true;
    P.waste.push(card);
    if (from === 'stock') { state.x.streak = 0; return 0; }
    state.x.streak = (state.x.streak || 0) + 1;
    let score = 10 * state.x.streak;
    CELLS.forEach((name, k) => { const c = top(P[name]); if (c && !c.up && free(P, k)) c.up = true; });
    if (CELLS.every((name) => !P[name].length)) score += 100;
    return score;
  },

  tap(state, pile, i, options) {
    const P = state.piles;
    if (pile === 'stock') return P.stock.length ? { to: 'waste' } : null;
    if (i < 0 || !isCell(pile)) return null;
    return free(P, Number(pile.slice(1))) && fits(P, top(P[pile]), options) ? { to: 'waste' } : null;
  },

  hint(state, options) {
    const P = state.piles;
    const names = playable(P, options);
    if (names.length) {
      const best = names.reduce((a, b) => (opens(P, Number(b.slice(1))) > opens(P, Number(a.slice(1))) ? b : a));
      return { from: best, i: 0, to: 'waste' };
    }
    return P.stock.length ? { pile: 'stock' } : null;
  },

  stuck(state, options) { return !this.hint(state, options); },

  won(state) {
    return CELLS.every((name) => !state.piles[name].length);
  },
};
