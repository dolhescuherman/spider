// Race for the Cats – a szabályok. Két játékos; minden döntés egy kérdés (st.q[p]), amire az answer() válaszol.
//
// A kör: akcióválasztás, majd csak a választott fázisok, sorban:
//  I Prowl (felderítés), II Learn (trükk), III Claim (terület), IV Barter / Feast (eladás / lakoma), V Nap (termelés).
// A képernyő és a gépi ellenfél is csak ezt a fájlt használja; a véletlen a mentett állás része, így a parti folytatható.

import { CARDS, STARTS, DECK, KINDS, PRICE, SIX } from './cards.js';
import { FIRST_POINTS, GOALS, goalCount, goalPoints, okGoals, pickGoals } from './goals.js';

export const HAND_LIMIT = 10;
export const TABLE_END = 12;
export const CHIPS = 12;         // ennyi pontzseton kerül játékosonként a készletbe

// Az akciók: kód, fázis. A d2 és s2 a második Learn / Claim (csak két akciós partiban).
export const ACTIONS = ['e5', 'e1', 'd', 'd2', 's', 's2', 't', 'x', 'p'];

// ---------- Véletlen és pakli ----------

function rand(st) {
  st.rng = (st.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(st.rng ^ (st.rng >>> 15), 1 | st.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function shuffle(st, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand(st) * (i + 1));
    const x = list[i]; list[i] = list[j]; list[j] = x;
  }
  return list;
}

function draw(st) {
  if (!st.deck.length) {
    if (!st.disc.length) return -1;
    st.deck = shuffle(st, st.disc);
    st.disc = [];
  }
  return st.deck.pop();
}

function give(st, p, n, why) {
  let got = 0;
  for (let k = 0; k < n; k++) {
    const c = draw(st);
    if (c < 0) break;
    st.p[p].hand.push(c);
    got++;
  }
  if (got) note(st, p, 'draw', { n: got, why });
}

// Események a képernyőnek; a gép belső próbajátszmáiban ki van kapcsolva (st.log = null).
function note(st, p, k, data) { if (st.log) st.log.push({ p, k, r: st.round, ...data }); }

// ---------- Kezdés ----------

export function newGame({ seed, picks = 2, goals = false }) {
  const st = {
    v: 1, rng: seed | 0, picks, round: 0, step: 'start', todo: [], deck: [], disc: [], chips: CHIPS * 2,
    p: [0, 1].map(() => ({ hand: [], tab: [], vp: 0, act: [] })),
    q: [null, null], over: false, log: [],
  };
  const starts = shuffle(st, STARTS.slice());
  st.deck = shuffle(st, [...DECK, ...starts.slice(2)]);
  for (let p = 0; p < 2; p++) {
    st.p[p].tab.push({ c: starts[p], g: -1 });
    if (CARDS[starts[p]].wind) st.p[p].tab[0].g = draw(st);
    for (let k = 0; k < 6; k++) st.p[p].hand.push(draw(st));
    st.q[p] = { k: 'drop', n: 2, why: 'start' };
  }
  if (goals) st.goals = pickGoals((list) => shuffle(st, list));
  return st;
}

export function cloneState(st, quiet = true) {
  return {
    v: 1, rng: st.rng, picks: st.picks, round: st.round, step: st.step, todo: st.todo.slice(), deck: st.deck.slice(), disc: st.disc.slice(), chips: st.chips,
    p: st.p.map((x) => ({ hand: x.hand.slice(), tab: x.tab.map((y) => ({ c: y.c, g: y.g })), vp: x.vp, act: x.act.slice(), ...(x.made ? { made: { ...x.made }, own: x.own } : null) })),
    q: st.q.map((x) => (x ? { ...x } : null)), over: st.over, log: quiet ? null : (st.log || []).slice(),
    ...(st.goals ? { goals: { first: st.goals.first, most: st.goals.most, got: st.goals.got.slice() } } : null),
  };
}

// ---------- Lekérdezések ----------

export const chose = (st, p, a) => st.p[p].act.includes(a);

// Egy fázis képességeinek összege az asztalon.
export function sum(st, p, f, key, good) {
  let n = 0;
  for (const x of st.p[p].tab) for (const w of CARDS[x.c].p) if (w.f === f && w[key] && (!w.g || w.g === good)) n += w[key];
  return n;
}

export const claws = (st, p, good) => sum(st, p, 3, 'claws', good);

export function devCost(st, p, c, bonus) {
  return Math.max(0, CARDS[c].cost - sum(st, p, 2, 'less') - (bonus ? 1 : 0));
}

export const owns = (st, p, c) => st.p[p].tab.some((x) => x.c === c);

export function devOptions(st, p) {
  const { hand } = st.p[p];
  const bonus = st.q[p].bonus;
  const out = [];
  for (let i = 0; i < hand.length; i++) {
    const c = hand[i];
    if (CARDS[c].t !== 'T' || owns(st, p, c)) continue;     // ugyanabból a trükkből csak egy lehet az asztalon
    const cost = devCost(st, p, c, bonus);
    if (cost <= hand.length - 1) out.push({ i, c, cost, how: 'pay' });
  }
  return out;
}

// Hogyan rakható le egy terület. use: az asztalról eldobandó lapok helye (tab index).
export function setOptions(st, p) {
  const { hand, tab } = st.p[p];
  const out = [];
  let charm = false;
  const pounce = [];
  let free = -1;
  tab.forEach((x, k) => {
    for (const w of CARDS[x.c].p) {
      if (w.charm) charm = true;
      if (w.toss === 'claws') pounce.push(k);
      if (w.toss === 'free' && free < 0) free = k;
    }
  });
  for (let i = 0; i < hand.length; i++) {
    const c = CARDS[hand[i]];
    if (c.t !== 'W') continue;
    if (c.def) {
      const have = claws(st, p, c.good);
      if (have >= c.cost) out.push({ i, c: c.id, cost: 0, how: 'claws', use: [] });
      else {
        for (let n = 1; n <= pounce.length; n++) {
          if (have + 3 * n >= c.cost) { out.push({ i, c: c.id, cost: 0, how: 'claws', use: pounce.slice(0, n) }); break; }
        }
        if (charm && c.tag !== 'temple') {
          const cost = Math.max(0, c.cost - 1 - sum(st, p, 3, 'less', c.good));
          if (cost <= hand.length - 1) out.push({ i, c: c.id, cost, how: 'charm', use: [] });
        }
      }
    } else {
      const cost = Math.max(0, c.cost - sum(st, p, 3, 'less', c.good));
      if (cost <= hand.length - 1) out.push({ i, c: c.id, cost, how: 'pay', use: [] });
      if (free >= 0 && cost > 0 && c.good !== 'y') out.push({ i, c: c.id, cost: 0, how: 'free', use: [free] });
    }
  }
  return out;
}

export function salePrice(st, p, slot, bonus) {
  const good = CARDS[st.p[p].tab[slot].c].good;
  return PRICE[good] + (bonus ? sum(st, p, 4, 'trade', good) : 0);
}

export const goodSlots = (st, p) => {
  const out = [];
  st.p[p].tab.forEach((x, k) => { if (x.g >= 0) out.push(k); });
  return out;
};

// A még használható fogyasztó képességek: [{ i, j, w, left }]. `must`: kötelező-e még valamelyik.
export function eatOptions(st, p) {
  const { tab, hand } = st.p[p];
  const used = st.q[p] && st.q[p].used ? st.q[p].used : {};
  const count = { b: 0, r: 0, g: 0, y: 0 };
  let all = 0;
  for (const x of tab) if (x.g >= 0) { count[CARDS[x.c].good]++; all++; }
  const kinds = KINDS.filter((k) => count[k]).length;
  const list = [];
  let must = false;
  tab.forEach((x, i) => CARDS[x.c].p.forEach((w, j) => {
    if (w.f !== 4) return;
    const left = (w.times || 1) - (used[i + '.' + j] || 0);
    if (left <= 0) return;
    if (w.hand) { if (hand.length) list.push({ i, j, w, left }); return; }
    if (w.luck) { if (st.deck.length + st.disc.length) list.push({ i, j, w, left }); return; }
    if (w.sell) { if (all) { list.push({ i, j, w, left }); must = true; } return; }
    if (!w.eat) return;
    const fits = w.eat === '*' ? all >= w.n : w.eat === 'd' ? kinds >= w.n : count[w.eat] >= w.n;
    if (fits) { list.push({ i, j, w, left }); must = true; }
  }));
  return { list, must };
}

export function wakeSlots(st, p, good) {
  const out = [];
  st.p[p].tab.forEach((x, k) => { const c = CARDS[x.c]; if (c.wind && x.g < 0 && (good === '*' || c.good === good)) out.push(k); });
  return out;
}

// Egy hatos trükk pontja ezzel az asztallal (vp: a játékos zsetonjai).
export function sixPoints(tab, vp, six) {
  const rule = SIX[six];
  let n = 0;
  for (const y of tab) n += rule.card(CARDS[y.c]);
  if (rule.claws) for (const y of tab) for (const w of CARDS[y.c].p) if (w.claws && !w.g) n += w.claws * rule.claws;
  if (rule.kinds) n += rule.kinds[KINDS.filter((k) => tab.some((y) => CARDS[y.c].good === k)).length];
  if (rule.chips) n += Math.floor(vp / rule.chips);
  return n;
}

// Végső pont, részletezve.
export function score(st, p) {
  const { tab, vp } = st.p[p];
  let cards = 0;
  let six = 0;
  const detail = [];
  for (const x of tab) {
    const c = CARDS[x.c];
    cards += c.vp;
    if (!c.six) continue;
    const n = sixPoints(tab, vp, c.six);
    six += n;
    detail.push({ c: c.id, n });
  }
  const aims = st.goals ? goalPoints(st.goals, st.p, p) : [];
  const goals = aims.reduce((n, x) => n + x.n, 0);
  return { chips: vp, cards, six, detail, aims, goals, total: vp + cards + six + goals, tie: st.p[p].hand.length + tab.filter((x) => x.g >= 0).length };
}

// 1: az első játékos nyert, -1: a második, 0: döntetlen.
export function winner(st) {
  const a = score(st, 0);
  const b = score(st, 1);
  return Math.sign(a.total - b.total || a.tie - b.tie);
}

// ---------- A kör menete ----------

function earn(st, p, n) {
  st.p[p].vp += n;
  st.chips -= n;
}

function place(st, p, c) {
  const card = CARDS[c];
  const slot = { c, g: -1 };
  st.p[p].tab.push(slot);
  if (card.wind) slot.g = draw(st);
}

function startRound(st) {
  st.round++;
  st.step = 'act';
  for (let p = 0; p < 2; p++) { st.p[p].act = []; st.q[p] = { k: 'act' }; }
}

function plan(st) {
  const any = (a) => chose(st, 0, a) || chose(st, 1, a);
  const todo = [];
  if (any('e5') || any('e1')) todo.push('1');
  if (any('d') || any('d2')) todo.push('2');
  if (any('d2')) todo.push('2b');
  if (any('s') || any('s2')) todo.push('3');
  if (any('s2')) todo.push('3b');
  if (any('t') || any('x')) todo.push('4', '4b');
  if (any('p')) todo.push('5', '5b');
  todo.push('6');
  st.todo = todo;
}

// Egy lépés előkészítése: kérdések a két játékosnak. A második Learn / Claim bónusza csak annak jár, aki kettőt választott.
function open(st, step) {
  st.step = step;
  // Ki mennyi árut termelt ebben a fázisban (a két játékos összevetéséhez).
  const totals = step === '5b' ? st.p.map((m) => KINDS.reduce((n, k) => n + m.made[k], 0)) : null;
  for (let p = 0; p < 2; p++) {
    const me = st.p[p];
    if (step === '1') {
      const n = 2 + (chose(st, p, 'e5') ? 5 : 0) + (chose(st, p, 'e1') ? 1 : 0) + sum(st, p, 1, 'draw');
      const keep = 1 + (chose(st, p, 'e1') ? 1 : 0) + sum(st, p, 1, 'keep');
      const cards = [];
      for (let k = 0; k < n; k++) { const c = draw(st); if (c >= 0) cards.push(c); }
      if (cards.length > keep) st.q[p] = { k: 'keep', cards, n: keep };
      else me.hand.push(...cards);
    } else if (step === '2' || step === '2b') {
      const bonus = step === '2' ? chose(st, p, 'd') || chose(st, p, 'd2') : chose(st, p, 'd2');
      give(st, p, sum(st, p, 2, 'first'), 2);
      st.q[p] = { k: 'dev', bonus };
      if (!devOptions(st, p).length) st.q[p] = null;
    } else if (step === '3' || step === '3b') {
      const bonus = step === '3' ? chose(st, p, 's') || chose(st, p, 's2') : chose(st, p, 's2');
      st.q[p] = { k: 'set', bonus };
      if (!setOptions(st, p).length) st.q[p] = null;
    } else if (step === '4') {
      give(st, p, sum(st, p, 4, 'draw'), 4);
      if (chose(st, p, 't') && goodSlots(st, p).length) st.q[p] = { k: 'sell' };
    } else if (step === '4b') {
      st.q[p] = { k: 'eat', used: {} };
      if (!eatOptions(st, p).list.length) st.q[p] = null;
    } else if (step === '5') {
      const made = { b: 0, r: 0, g: 0, y: 0 };
      let own = 0;
      for (const x of me.tab) {
        const c = CARDS[x.c];
        if (!c.good || c.wind || x.g >= 0) continue;
        x.g = draw(st);
        if (x.g < 0) continue;
        made[c.good]++;
        for (const w of c.p) if (w.own) own += w.own;
      }
      note(st, p, 'make', { made: { ...made } });
      me.made = made;
      me.own = own;
      const wakes = [];
      for (const x of me.tab) for (const w of CARDS[x.c].p) if (w.f === 5 && w.wake) wakes.push(w.wake);
      wakes.sort((a, b) => (a === '*') - (b === '*'));       // előbb a kötött fajtájú, utána a szabadon választható
      if (chose(st, p, 'p')) wakes.push('*');
      nextWake(st, p, wakes);
    } else if (step === '5b') {
      let n = sum(st, p, 5, 'draw') + (me.own || 0);
      for (const x of me.tab) for (const w of CARDS[x.c].p) {
        if (w.per) n += me.made[w.per];
        if (w.kinds) n += KINDS.filter((k) => me.made[k]).length;
        if (w.most && totals[p] > totals[1 - p]) n += w.most;
      }
      delete me.made;
      delete me.own;
      give(st, p, n, 5);
    } else if (step === '6') {
      if (me.hand.length > HAND_LIMIT) st.q[p] = { k: 'drop', n: me.hand.length - HAND_LIMIT, why: 'limit' };
    }
  }
}

function nextWake(st, p, wakes) {
  while (wakes.length) {
    const g = wakes[0];
    const slots = wakeSlots(st, p, g);
    if (slots.length) { st.q[p] = { k: 'wake', g, rest: wakes.slice(1) }; return; }
    wakes = wakes.slice(1);
  }
  st.q[p] = null;
}

// Minden fázis végén: ki teljesített elsőként egy célt.
function checkGoals(st) {
  st.goals.first.forEach((id, i) => {
    if (st.goals.got[i]) return;
    for (let p = 0; p < 2; p++) {
      if (goalCount(id, st.p[p]) < GOALS[id].need) continue;
      st.goals.got[i] |= 1 << p;
      note(st, p, 'goal', { id, n: FIRST_POINTS });
    }
  });
}

// Addig halad, amíg valamelyik játékosnak nincs döntenivalója, vagy vége a partinak.
export function advance(st) {
  while (!st.over && !st.q[0] && !st.q[1]) {
    if (st.step === 'start') { startRound(st); continue; }
    if (st.goals) checkGoals(st);
    if (st.step === 'act') plan(st);
    if (st.step === '6') {
      if (st.chips <= 0 || st.p[0].tab.length >= TABLE_END || st.p[1].tab.length >= TABLE_END) { st.over = true; st.step = 'end'; return st; }
      startRound(st);
      continue;
    }
    open(st, st.todo.shift());
  }
  return st;
}

// ---------- Válaszok ----------

// `cards`: a kézben lévő lapok helye (index). Eldobja őket.
function discard(st, p, idx) {
  const { hand } = st.p[p];
  for (const i of [...idx].sort((a, b) => b - a)) st.disc.push(hand.splice(i, 1)[0]);
}

const okIdx = (list, n, len) => Array.isArray(list) && list.length === n && new Set(list).size === n && list.every((i) => Number.isInteger(i) && i >= 0 && i < len);

// Az akcióválasztás szabályos-e: d2 csak d-vel, s2 csak s-sel, és annyi akció, amennyit a parti kér.
export function okActions(st, list) {
  if (!Array.isArray(list) || list.length !== st.picks || new Set(list).size !== list.length) return false;
  if (!list.every((a) => ACTIONS.includes(a))) return false;
  return (!list.includes('d2') || list.includes('d')) && (!list.includes('s2') || list.includes('s'));
}

// Egy játékos válasza a rá váró kérdésre. Szabálytalan válaszra hamisat ad, és nem változtat semmit.
export function answer(st, p, a) {
  const q = st.q[p];
  if (!q || st.over) return false;
  const me = st.p[p];
  if (q.k === 'drop') {
    if (!okIdx(a, q.n, me.hand.length)) return false;
    discard(st, p, a);
    st.q[p] = null;
  } else if (q.k === 'act') {
    if (!okActions(st, a)) return false;
    me.act = a.slice();
    st.q[p] = null;
  } else if (q.k === 'keep') {
    if (!okIdx(a, q.n, q.cards.length)) return false;
    q.cards.forEach((c, i) => (a.includes(i) ? me.hand : st.disc).push(c));
    note(st, p, 'keep', { n: q.n });
    st.q[p] = null;
  } else if (q.k === 'dev' || q.k === 'set') {
    if (a) {
      const opt = (q.k === 'dev' ? devOptions(st, p) : setOptions(st, p)).find((o) => o.i === a.i && o.how === (a.how || 'pay'));
      if (!opt || !okIdx(a.pay, opt.cost, me.hand.length) || a.pay.includes(a.i)) return false;
      discardWith(st, p, a.i, a.pay);
      // Az asztalról eldobott lapok (egyszeri képességek), az esetleges árujukkal együtt.
      for (const k of (opt.use || []).slice().sort((x, y) => y - x)) {
        const [gone] = me.tab.splice(k, 1);
        st.disc.push(gone.c);
        if (gone.g >= 0) st.disc.push(gone.g);
        note(st, p, 'toss', { c: gone.c });
      }
      const f = q.k === 'dev' ? 2 : 3;
      const after = sum(st, p, f, 'after') + (f === 3 && q.bonus ? 1 : 0);   // az új lap saját húzása még nem számít
      place(st, p, opt.c);
      note(st, p, 'place', { c: opt.c, how: opt.how });
      give(st, p, after, f);
    } else note(st, p, 'pass', { f: q.k });
    st.q[p] = null;
  } else if (q.k === 'sell') {
    if (!goodSlots(st, p).includes(a)) return false;
    sell(st, p, a, true);
    st.q[p] = null;
  } else if (q.k === 'eat') {
    const { list, must } = eatOptions(st, p);
    if (!a) {
      if (must) return false;
      st.q[p] = null;
    } else {
      const o = list.find((x) => x.i === a.i && x.j === a.j);
      if (!o || !eatOne(st, p, o, a)) return false;
      const key = a.i + '.' + a.j;
      q.used = { ...q.used, [key]: (q.used[key] || 0) + 1 };
      if (!eatOptions(st, p).list.length) st.q[p] = null;
    }
  } else if (q.k === 'wake') {
    if (!wakeSlots(st, p, q.g).includes(a)) return false;
    const x = me.tab[a];
    x.g = draw(st);
    if (x.g >= 0) me.made[CARDS[x.c].good]++;
    note(st, p, 'wake', { c: x.c });
    nextWake(st, p, q.rest);
  } else return false;
  advance(st);
  return true;
}

// A lerakott lap kikerül a kézből, a fizetésre szántak az eldobott lapok közé.
function discardWith(st, p, i, pay) {
  const { hand } = st.p[p];
  const all = [i, ...pay].sort((a, b) => b - a);
  for (const k of all) {
    const [c] = hand.splice(k, 1);
    if (k !== i) st.disc.push(c);
  }
}

function sell(st, p, slot, bonus) {
  const x = st.p[p].tab[slot];
  const n = salePrice(st, p, slot, bonus);
  st.disc.push(x.g);
  x.g = -1;
  note(st, p, 'sell', { g: CARDS[x.c].good, n });
  give(st, p, n, 4);
}

function eatOne(st, p, { w }, a) {
  const me = st.p[p];
  const twice = chose(st, p, 'x') ? 2 : 1;
  if (w.hand) {
    if (!Array.isArray(a.cards) || a.cards.length < 1 || a.cards.length > w.hand || !okIdx(a.cards, a.cards.length, me.hand.length)) return false;
    discard(st, p, a.cards);
    earn(st, p, a.cards.length * twice);
    note(st, p, 'eat', { vp: a.cards.length * twice, cards: 0 });
    return true;
  }
  if (w.luck) {
    if (!Number.isInteger(a.num) || a.num < 1 || a.num > 7) return false;
    const c = draw(st);
    if (c < 0) return true;
    const hit = CARDS[c].cost === a.num;
    (hit ? me.hand : st.disc).push(c);
    note(st, p, 'luck', { num: a.num, c, hit });
    return true;
  }
  const slots = goodSlots(st, p);
  if (w.sell) {
    if (!slots.includes(a.goods && a.goods[0])) return false;
    sell(st, p, a.goods[0], false);
    return true;
  }
  if (!okIdx(a.goods, w.n, me.tab.length) || !a.goods.every((k) => slots.includes(k))) return false;
  const kinds = a.goods.map((k) => CARDS[me.tab[k].c].good);
  if (w.eat === 'd' ? new Set(kinds).size !== w.n : w.eat !== '*' && kinds.some((k) => k !== w.eat)) return false;
  for (const k of a.goods) { st.disc.push(me.tab[k].g); me.tab[k].g = -1; }
  if (w.vp) earn(st, p, w.vp * twice);
  note(st, p, 'eat', { vp: w.vp * twice, cards: w.cards || 0 });
  give(st, p, w.cards || 0, 4);
  return true;
}

// ---------- Mentett állás ellenőrzése ----------

// Egy betöltött állás épségét nézi: ismert lapok, egyik sincs meg többször a kelleténél, és a zsetonok száma is stimmel.
export function validState(st) {
  try {
    if (!st || st.v !== 1 || st.over || !Number.isInteger(st.rng) || !okGoals(st.goals) || ![1, 2].includes(st.picks) || st.p.length !== 2 || st.q.length !== 2) return false;
    const seen = new Map();
    let ok = true;
    const add = (c) => {
      if (!CARDS[c]) { ok = false; return; }
      seen.set(c, (seen.get(c) || 0) + 1);
    };
    st.deck.forEach(add);
    st.disc.forEach(add);
    for (const q of st.q) if (q && q.cards) q.cards.forEach(add);
    for (const m of st.p) {
      m.hand.forEach(add);
      for (const x of m.tab) { add(x.c); if (x.g !== -1) add(x.g); }
      if (!m.tab.length || !Array.isArray(m.act) || !m.act.every((a) => ACTIONS.includes(a))) return false;
    }
    // Egy régebbi mentésből a később hozzáadott lapok még hiányozhatnak.
    for (const c of CARDS) { const n = seen.get(c.id) || 0; if (n !== c.n && !(c.late && n === 0)) ok = false; }
    return ok && (st.q[0] !== null || st.q[1] !== null) && st.chips + st.p[0].vp + st.p[1].vp === CHIPS * 2;
  } catch {
    return false;
  }
}
