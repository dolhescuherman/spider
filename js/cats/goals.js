// Race for the Cats – célok. Saját lista, saját nevekkel. Partinként három „elsőként” és két „legtöbb” cél kerül elő.
//
// Elsőként: aki egy fázis végén először teljesíti, 3 pontot kap (ha ugyanabban a fázisban mindketten, mindketten).
// Legtöbb: a parti végén a vezető 5 pontot kap, holtversenynél mindketten 3-at; `need` a legkisebb szám, amivel már jár.
//
// Egy cél állása: `card` – ennyit ad egy lap az asztalon; `bits` – a lapok jegyeinek uniója számít (fajták, fázisok);
// `count` – az asztaltól függetlenül számolható érték. A `theme` miatt két hasonló cél nem kerül elő együtt.

import { CARDS, KINDS } from './cards.js';

export const FIRST_POINTS = 3;
export const MOST_POINTS = 5;
export const TIE_POINTS = 3;

const isTrick = (c) => (c.t === 'T' ? 1 : 0);
const maker = (c) => (c.good && !c.wind ? 1 : 0);
const claws = (c) => c.p.reduce((n, w) => n + (w.claws && !w.g ? w.claws : 0), 0);
const phases = (c) => c.p.reduce((n, w) => n | (1 << w.f), maker(c) ? 1 << 5 : 0);
const purrs = (m) => m.vp;

export const GOALS = {
  pantry: { name: 'Full Pantry', text: 'territories of 3 kinds of goods', need: 3, bits: (c) => (c.good ? 1 << KINDS.indexOf(c.good) : 0) },
  plans: { name: 'Big Plans', text: 'a 6-cost Trick on the table', need: 1, card: (c) => (c.six ? 1 : 0) },
  armed: { name: 'Fully Armed', text: '6 Claws', need: 6, card: claws, theme: 'claws' },
  loud: { name: 'Loud Purring', text: '5 Purrs in tokens', need: 5, count: purrs, theme: 'purrs' },
  stock: { name: 'Stocked Up', text: '3 goods on your table at once', need: 3, count: (m) => m.tab.reduce((n, x) => n + (x.g >= 0 ? 1 : 0), 0) },
  clever: { name: 'Clever Cat', text: 'a power in all five phases', need: 5, bits: phases },
  show: { name: 'Show-off', text: '4 Tricks', need: 4, card: isTrick, theme: 'tricks' },
  fine: { name: 'Fine Living', text: '2 cards that cost 5 or more', need: 2, card: (c) => (c.cost >= 5 ? 1 : 0) },
  nap: { name: 'Nap Club', text: '2 napping territories', need: 2, card: (c) => (c.wind ? 1 : 0) },
  local: { name: 'Local Heroes', text: '3 Alley, Palace or Temple cards', need: 3, card: (c) => (c.tag ? 1 : 0), theme: 'tags' },
  house: { name: 'Full House', text: '8 cards on the table', need: 8, card: () => 1 },

  fierce: { most: true, name: 'Fiercest Gang', text: 'most Claws', need: 4, card: claws, theme: 'claws' },
  tricky: { most: true, name: 'Best Trickster', text: 'most Tricks', need: 3, card: isTrick, theme: 'tricks' },
  worker: { most: true, name: 'Hardest Worker', text: 'most producing territories', need: 3, card: maker },
  land: { most: true, name: 'Largest Territory', text: 'most territories', need: 5, card: (c) => 1 - isTrick(c) },
  loudest: { most: true, name: 'Loudest Purr', text: 'most Purrs in tokens', need: 6, count: purrs, theme: 'purrs' },
  famous: { most: true, name: 'Most Famous', text: 'most Alley, Palace and Temple cards', need: 3, card: (c) => (c.tag ? 1 : 0), theme: 'tags' },
};

export const FIRST_IDS = Object.keys(GOALS).filter((id) => !GOALS[id].most);
export const MOST_IDS = Object.keys(GOALS).filter((id) => GOALS[id].most);

const ones = (n) => { let k = 0; for (; n; n &= n - 1) k++; return k; };

// A cél jegyei vagy összege az asztalon, még nem megszámolva.
export function goalRaw(goal, m) {
  if (goal.count) return goal.count(m);
  let n = 0;
  if (goal.bits) for (const x of m.tab) n |= goal.bits(CARDS[x.c]);
  else for (const x of m.tab) n += goal.card(CARDS[x.c]);
  return n;
}

// Hol tart egy játékos (m: { tab, vp }) egy célban.
export const goalCount = (id, m) => { const n = goalRaw(GOALS[id], m); return GOALS[id].bits ? ones(n) : n; };

// Mennyivel vinne közelebb a célhoz egy lap (raw: a goalRaw eredménye).
export const goalStep = (goal, raw, c) => (goal.count ? 0 : goal.bits ? ones(raw | goal.bits(c)) - ones(raw) : goal.card(c));

// Három „elsőként” és két „legtöbb” cél, hasonlók nélkül. mix: a parti saját keverője.
export function pickGoals(mix) {
  const used = new Set();
  const take = (ids, n) => {
    const out = [];
    for (const id of mix(ids.slice())) {
      const { theme } = GOALS[id];
      if (out.length >= n || (theme && used.has(theme))) continue;
      if (theme) used.add(theme);
      out.push(id);
    }
    return out;
  };
  const most = take(MOST_IDS, 2);
  return { most, first: take(FIRST_IDS, 3), got: [0, 0, 0] };
}

// A célokért járó pontok: [{ id, n }]. got: bitenként, ki teljesítette az „elsőként” célt.
export function goalPoints(goals, players, p) {
  const out = [];
  goals.first.forEach((id, i) => { if (goals.got[i] & (1 << p)) out.push({ id, n: FIRST_POINTS }); });
  for (const id of goals.most) {
    const mine = goalCount(id, players[p]);
    const other = goalCount(id, players[1 - p]);
    if (mine >= GOALS[id].need && mine >= other) out.push({ id, n: mine === other ? TIE_POINTS : MOST_POINTS });
  }
  return out;
}

export const okGoals = (g) => g === undefined || g === null || (Array.isArray(g.first) && Array.isArray(g.most) && Array.isArray(g.got)
  && g.first.length === g.got.length && g.first.every((id) => FIRST_IDS.includes(id)) && g.most.every((id) => MOST_IDS.includes(id))
  && g.got.every((x) => [0, 1, 2, 3].includes(x)));
