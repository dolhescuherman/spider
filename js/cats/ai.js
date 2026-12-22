// Race for the Cats – a gépi ellenfél. Saját kód.
//
// Két réteg: a gyors ítélet (policy) minden kérdésre azonnal ad egy épkézláb választ; a gondolkodás (think)
// a fontos döntéseknél sok próbajátszmát futtat gyors ítélettel, és azt választja, ami átlagosan a legjobb.
// A gép nem csal: az ellenfél kezét, a paklit és a most választott akcióit nem ismeri, véletlen lapokkal helyettesíti.

import { CARDS, DECK, KINDS, PRICE, SIX } from './cards.js';
import { FIRST_POINTS, GOALS, MOST_POINTS, goalCount, goalRaw, goalStep } from './goals.js';
import {
  TABLE_END, answer, chose, claws, cloneState, devCost, devOptions, eatOptions, goodSlots, owns, salePrice,
  score, setOptions, shuffle, sum, wakeSlots,
} from './engine.js';

// worlds: legfeljebb ennyi próbavilág; timeMs: gondolkodási idő; rounds: meddig játszik előre; noise: tévedés mértéke
export const AI_LEVELS = {
  easy: { worlds: 0, timeMs: 0, rounds: 0, noise: 2.2 },
  medium: { worlds: 8, timeMs: 500, rounds: 1, noise: 2.5 },
  hard: { worlds: 400, timeMs: 1600, rounds: 1, noise: 0 },
};

const CARD = 0.75;                      // ennyi pontot ér egy átlagos lap a kézben
const other = (p) => 1 - p;

// A tippelős képességhez: a saját szemmel még rejtett lapok közt a leggyakoribb ár.
function likelyCost(st, p) {
  const count = Array(8).fill(0);
  for (const c of DECK) count[CARDS[c].cost]++;
  for (const c of st.p[p].hand) count[CARDS[c].cost]--;
  for (const m of st.p) for (const x of m.tab) count[CARDS[x.c].cost]--;
  return count.indexOf(Math.max(...count));
}

// Becsült hátralévő körök száma: az asztal betelése vagy a zsetonok elfogyása felől.
function left(st) {
  const tab = Math.max(st.p[0].tab.length, st.p[1].tab.length);
  const speed = Math.max(1.1, tab / Math.max(2, st.round));
  const byTab = (TABLE_END - tab) / speed;
  const used = 24 - st.chips;
  const byChips = st.chips / Math.max(1.5, (used / Math.max(1, st.round)) * 1.6);
  return Math.max(0, Math.min(byTab, byChips));
}

// A még elérhető célok, a lapok értékeléséhez: a hiányzó lépés és egy lépés értéke pontban.
function aims(st, p, L) {
  const out = [];
  const { first, most, got } = st.goals;
  const add = (id, raw, gap, points) => out.push({ goal: GOALS[id], raw, gap, points });
  first.forEach((id, i) => {
    if (got[i] || GOALS[id].count) return;
    add(id, goalRaw(GOALS[id], st.p[p]), GOALS[id].need - goalCount(id, st.p[p]), FIRST_POINTS);
  });
  for (const id of most) {
    if (GOALS[id].count) continue;
    const mine = goalCount(id, st.p[p]);
    const gap = Math.max(GOALS[id].need, goalCount(id, st.p[other(p)]) + 1) - mine;
    if (gap > -2) add(id, goalRaw(GOALS[id], st.p[p]), Math.max(1, gap), gap > 0 ? MOST_POINTS * 0.8 : MOST_POINTS * 0.25 * Math.min(1, L));
  }
  return out;
}

// Az asztal összegzése, hogy a lapok értékét gyorsan lehessen számolni.
function profile(st, p) {
  const me = { left: left(st), make: { b: 0, r: 0, g: 0, y: 0 }, makers: 0, eats: 0, nappers: 0, claws: claws(st, p), six: [], hand: st.p[p].hand.length };
  for (const x of st.p[p].tab) {
    const c = CARDS[x.c];
    if (c.good) { if (c.wind) me.nappers++; else { me.make[c.good]++; me.makers++; } }
    if (c.six) me.six.push(c.six);
    for (const w of c.p) if (w.eat) me.eats += w.n * w.times;
  }
  if (st.goals) me.aims = aims(st, p, me.left);
  return me;
}

// Egy képesség értéke pontban, a parti hátralévő részére.
function powerWorth(w, me, c) {
  const L = me.left;
  if (w.f === 1) return L * ((w.draw || 0) * 0.12 + (w.keep || 0) * 0.35);
  if (w.f === 2) return L * ((w.less || 0) * 0.42 + (w.first || 0) * 0.35 + (w.after || 0) * 0.35);
  if (w.f === 3) {
    if (w.toss) return L > 1 ? 1.4 : 0;
    return L * ((w.less || 0) * (w.g ? 0.12 : 0.38) + (w.claws || 0) * (w.g ? 0.12 : me.claws ? 0.42 : 0.34) + (w.after || 0) * 0.45 + (w.charm ? 0.25 : 0));
  }
  if (w.f === 4) {
    if (w.trade) return L * 0.22 * w.trade * (w.g ? (me.make[w.g] || c.good === w.g ? 1.2 : 0.3) : 1);
    if (w.draw) return L * 0.4 * w.draw;
    if (w.hand) return L * 0.5;
    if (w.luck) return L * 0.2;
    if (w.sell) return L * (me.makers ? 0.9 : 0.4);
    if (w.eat) {
      const supply = me.makers + (c.good && !c.wind ? 1 : 0) + me.nappers * 0.25;
      const spare = Math.max(0.15, Math.min(1, (supply - me.eats * 0.6) / (w.n * w.times)));
      const fits = w.eat === '*' || w.eat === 'd' || me.make[w.eat] || c.good === w.eat ? 1 : 0.4;
      return L * 0.55 * w.times * ((w.vp || 0) * 1.3 + (w.cards || 0) * CARD) * spare * fits;
    }
  }
  if (w.f === 5) {
    if (w.draw) return L * 0.4 * w.draw;
    if (w.own) return L * 0.4 * w.own;
    if (w.wake) return L * (me.nappers ? 0.6 : 0.2);
    if (w.per) return L * 0.4 * me.make[w.per];
    if (w.kinds) return L * 0.4 * KINDS.filter((k) => me.make[k]).length;
    if (w.most) return L * 0.35 * w.most * (me.makers > 1 ? 0.7 : me.makers ? 0.45 : 0.15);
  }
  return 0;
}

// Mennyit ér egy lap, ha most az asztalra kerül (a kifizetett lapok nélkül).
function worth(st, p, id, me) {
  const c = CARDS[id];
  let n = c.vp;
  for (const w of c.p) n += powerWorth(w, me, c);
  if (c.good) {
    const starved = me.eats > me.makers ? 1.25 : 1;
    n += c.wind ? PRICE[c.good] * 0.5 : me.left * 0.42 * starved * (0.8 + PRICE[c.good] * 0.12);
  }
  for (const k of me.six) {
    n += SIX[k].card(c);
    if (SIX[k].kinds && c.good && !me.make[c.good]) n += 2;
  }
  if (c.six) {
    const rule = SIX[c.six];
    for (const x of st.p[p].tab) n += rule.card(CARDS[x.c]);
    n += rule.card(c);
    if (rule.kinds) n += rule.kinds[KINDS.filter((k) => c.good === k || st.p[p].tab.some((x) => CARDS[x.c].good === k)).length];
    if (rule.chips) n += (st.p[p].vp + me.left * me.eats * 0.8) / rule.chips;
    if (rule.claws) n += me.claws;
    n += Math.min(3, me.left * 0.5);     // a hátralévő körökben még gyűlik hozzá
  }
  if (me.aims) for (const x of me.aims) {
    const step = goalStep(x.goal, x.raw, c);
    if (step > 0) n += step >= x.gap ? x.points : x.points * 0.6 * step / (x.gap + 0.5);
  }
  return n;
}

// Mennyit ér egy lap a kézben: ami hamar és olcsón lerakható, az többet.
function handWorth(st, p, id, me) {
  const c = CARDS[id];
  if (c.t === 'T' && owns(st, p, id)) return 0;
  let cost;
  if (c.t === 'T') cost = devCost(st, p, id, false);
  else if (c.def) {
    const gap = c.cost - claws(st, p, c.good);
    cost = gap <= 0 ? 0 : gap * 1.6;
  } else cost = Math.max(0, c.cost - sum(st, p, 3, 'less', c.good));
  const n = worth(st, p, id, me) - cost * CARD;
  const far = Math.max(0, cost - me.hand) * 0.5;
  if (me.left < 1 && cost > me.hand) return 0;
  return Math.max(0.05, n - far + 0.5);
}

// Egy véletlen szám a próbajátszmákhoz; nem az állás saját véletlene.
const jitter = (noise) => (noise ? (Math.random() - 0.5) * 2 * noise : 0);

// A kéz legkevésbé hasznos `n` lapja (skip: ez nem dobható el).
function cheapest(st, p, n, me, skip = -1) {
  const { hand } = st.p[p];
  const list = hand.map((c, i) => [i === skip ? 99 : handWorth(st, p, c, me), i]);
  list.sort((a, b) => a[0] - b[0]);
  const idx = list.slice(0, n);
  return { idx: idx.map((x) => x[1]), lost: idx.reduce((a, x) => a + Math.max(0.35, Math.min(1.6, x[0] * 0.5)), 0) };
}

// Egy lerakás haszna.
function gain(st, p, o, me) {
  const { idx, lost } = cheapest(st, p, o.cost, me, o.i);
  let n = worth(st, p, o.c, me) - lost - 0.4;
  if (o.use) for (const k of o.use) n -= 1.5 + CARDS[st.p[p].tab[k].c].vp;
  return { n, a: { i: o.i, how: o.how, pay: idx } };
}

function placements(st, p, me) {
  const list = (st.q[p].k === 'dev' ? devOptions(st, p) : setOptions(st, p)).map((o) => gain(st, p, o, me));
  return list.sort((a, b) => b.n - a.n);
}

// A legjobb lerakások a kézből, még az akcióválasztáskor.
function best(st, p, k, me, bonus) {
  const old = st.q[p];
  st.q[p] = { k, bonus };
  const list = placements(st, p, me);
  st.q[p] = old;
  return list;
}

// Akciók értéke külön-külön, majd párban.
function actionValues(st, p, me) {
  const { tab, hand } = st.p[p];
  const dev = best(st, p, 'dev', me, true);
  const set = best(st, p, 'set', me, true);
  const goods = goodSlots(st, p);
  const v = {};
  const poor = Math.max(0, 5 - hand.length) * 0.25;
  const need = me.left < 1.2 ? 0.15 : 1;
  const none = (dev[0] && dev[0].n > 1) || (set[0] && set[0].n > 1) ? 0 : 0.9;
  v.e5 = (0.9 + none) * need;
  v.e1 = (1.1 + poor + none * 0.6) * need;
  v.d = dev[0] ? Math.max(0, dev[0].n) * 0.8 + CARD : 0;
  v.s = set[0] ? Math.max(0, set[0].n) * 0.8 + CARD : 0;
  v.d2 = dev[1] && dev[0].a.pay.length + dev[1].a.pay.length + 2 <= hand.length ? Math.max(0, dev[1].n) * 0.7 : 0;
  v.s2 = set[1] && set[0].a.pay.length + set[1].a.pay.length + 2 <= hand.length + 1 ? Math.max(0, set[1].n) * 0.7 : 0;
  let price = 0;
  for (const k of goods) price = Math.max(price, salePrice(st, p, k, true));
  v.t = price * CARD * need;
  // Lakoma: a mostani árukból kijövő pontok (közelítés: ahány árut meg lehet enni).
  let points = 0;
  let room = goods.length;
  for (const x of tab) for (const w of CARDS[x.c].p) if (w.f === 4 && w.eat) {
    const times = Math.min(w.times, Math.floor(room / w.n));
    room -= times * w.n;
    points += times * w.vp;
  }
  v.x = points * 1.05;
  let empty = 0;
  for (const x of tab) { const c = CARDS[x.c]; if (c.good && !c.wind && x.g < 0) empty++; }
  const nap = wakeSlots(st, p, '*').length ? 1 : 0;
  v.p = (Math.min(empty, me.eats + 1) * 0.95 + nap * 1.1 + (sum(st, p, 5, 'draw')) * CARD * 0.6) * (me.left < 0.8 ? 0.1 : 1);
  v.sellNew = set[0] && !goods.length && CARDS[hand[set[0].a.i]].wind ? PRICE[CARDS[hand[set[0].a.i]].good] * CARD * need : 0;
  v.empty = empty;
  v.full = goods.length;
  return v;
}

const PAIRS = [];
{
  const base = ['e5', 'e1', 'd', 's', 't', 'x', 'p'];
  for (let i = 0; i < base.length; i++) for (let j = i + 1; j < base.length; j++) PAIRS.push([base[i], base[j]]);
  PAIRS.push(['d', 'd2'], ['s', 's2']);
}
const SINGLES = ['e5', 'e1', 'd', 's', 't', 'x', 'p'].map((a) => [a]);

function rankActions(st, p, me, noise) {
  const v = actionValues(st, p, me);
  const list = (st.picks === 2 ? PAIRS : SINGLES).map((a) => {
    let n = 0;
    for (const x of a) n += v[x];
    if (a.includes('s') && a.includes('t')) n += v.sellNew;
    if (a.includes('t') && a.includes('x') && v.full < 2) n -= v.x;
    if (a.includes('p') && (a.includes('x') || a.includes('t')) && v.full) n += v.full * 0.4;
    return { a, n: n + jitter(noise) };
  });
  return list.sort((x, y) => y.n - x.n);
}

// A lakoma következő lépése: a legtöbbet érő képesség, a másra nem kellő áruval.
function eatMove(st, p, me) {
  const { list, must } = eatOptions(st, p);
  const { tab, hand } = st.p[p];
  const twice = chose(st, p, 'x') ? 2 : 1;
  const goods = goodSlots(st, p);
  const wanted = {};
  for (const o of list) if (o.w.eat && KINDS.includes(o.w.eat)) wanted[o.w.eat] = 1;
  goods.sort((a, b) => (wanted[CARDS[tab[a].c].good] || 0) - (wanted[CARDS[tab[b].c].good] || 0) || PRICE[CARDS[tab[a].c].good] - PRICE[CARDS[tab[b].c].good]);
  let top = null;
  for (const o of list) {
    const { w } = o;
    let n;
    let extra;
    if (w.hand) {
      const { idx } = cheapest(st, p, Math.min(w.hand, hand.length), me);
      const cards = idx.filter((i) => handWorth(st, p, hand[i], me) * 0.6 < twice * (me.left < 1 ? 5 : 0.8));
      if (!cards.length) continue;
      n = 0.01;                                   // utoljára: addig még jöhet lap
      extra = { cards };
    } else if (w.luck) {
      n = 0.02;
      extra = { num: likelyCost(st, p) };
    } else if (w.sell) {
      const slot = goods.slice().sort((a, b) => PRICE[CARDS[tab[b].c].good] - PRICE[CARDS[tab[a].c].good])[0];
      n = PRICE[CARDS[tab[slot].c].good] * CARD * (me.left < 1 ? 0.1 : 1);
      extra = { goods: [slot] };
    } else {
      n = ((w.vp || 0) * twice + (w.cards || 0) * CARD) / w.n + (KINDS.includes(w.eat) ? 0.5 : 0);
      let pick;
      if (w.eat === 'd') {
        pick = [];
        const seen = new Set();
        for (const k of goods) { const g = CARDS[tab[k].c].good; if (!seen.has(g) && pick.length < w.n) { seen.add(g); pick.push(k); } }
        n += 0.6;
      } else pick = goods.filter((k) => w.eat === '*' || CARDS[tab[k].c].good === w.eat).slice(0, w.n);
      extra = { goods: pick };
    }
    if (!top || n > top.n) top = { n, a: { i: o.i, j: o.j, ...extra } };
  }
  return top ? top.a : must ? null : null;
}

// A gyors ítélet: egy válasz a játékosra váró kérdésre.
export function policy(st, p, noise = 0) {
  const q = st.q[p];
  const me = profile(st, p);
  if (q.k === 'act') return rankActions(st, p, me, noise)[0].a.slice();
  if (q.k === 'drop') return cheapest(st, p, q.n, me).idx;
  if (q.k === 'keep') {
    return q.cards.map((c, i) => [handWorth(st, p, c, me) + jitter(noise * 0.5), i]).sort((a, b) => b[0] - a[0]).slice(0, q.n).map((x) => x[1]);
  }
  if (q.k === 'dev' || q.k === 'set') {
    const list = placements(st, p, me);
    if (noise) { for (const x of list) x.n += jitter(noise * 0.6); list.sort((a, b) => b.n - a.n); }
    return list.length && list[0].n > 0 ? list[0].a : null;
  }
  if (q.k === 'sell') {
    return goodSlots(st, p).sort((a, b) => salePrice(st, p, b, true) - salePrice(st, p, a, true))[0];
  }
  if (q.k === 'eat') return eatMove(st, p, me);
  if (q.k === 'wake') {
    const { tab } = st.p[p];
    return wakeSlots(st, p, q.g).sort((a, b) => PRICE[CARDS[tab[b].c].good] - PRICE[CARDS[tab[a].c].good])[0];
  }
  return null;
}

// Az állás becsült végső pontja egy játékosnak.
export function estimate(st, p) {
  const s = score(st, p);
  if (st.over) return s.total;
  const me = profile(st, p);
  const L = me.left;
  let n = s.total;
  for (const x of st.p[p].tab) {
    const c = CARDS[x.c];
    for (const w of c.p) n += powerWorth(w, me, c) * 0.8;
    if (c.good && !c.wind) n += L * 0.42 * (0.8 + PRICE[c.good] * 0.12);
    if (x.g >= 0) n += L < 0.5 ? 0.2 : 0.6 + PRICE[c.good] * 0.32;
  }
  // Célok: a vezetés még elveszhet, a félig kész cél pedig ér valamit.
  if (st.goals) {
    for (const x of s.aims) if (GOALS[x.id].most) n -= x.n * 0.3 * Math.min(1, L);
    st.goals.first.forEach((id, i) => { if (!st.goals.got[i]) n += 0.9 * Math.min(1, L) * Math.min(1, goalCount(id, st.p[p]) / GOALS[id].need); });
  }
  const { hand } = st.p[p];
  let cards = 0;
  for (const c of hand) cards += Math.min(3, handWorth(st, p, c, me));
  n += (hand.length * CARD * 0.7 + cards * 0.22) * Math.min(1, L * 0.7);
  return n;
}

// Az állás a gép szemével: minden rejtett lap véletlenre cserélve, az ellenfél titkos választása elfelejtve.
function imagine(st, p) {
  const w = cloneState(st);
  const o = other(p);
  w.rng = (Math.random() * 4294967296) | 0;
  if (w.q[p] && w.q[p].k === 'act') { w.p[o].act = []; w.q[o] = { k: 'act' }; }
  const hidden = w.q[o] && w.q[o].cards ? w.q[o].cards.length : 0;
  const pool = [...w.deck, ...w.disc, ...w.p[o].hand, ...(hidden ? w.q[o].cards : [])];
  for (const m of w.p) for (const x of m.tab) if (x.g >= 0) pool.push(x.g);
  shuffle(w, pool);
  const take = (n) => pool.splice(pool.length - n, n);
  w.p[o].hand = take(w.p[o].hand.length);
  if (hidden) w.q[o].cards = take(hidden);
  for (const m of w.p) for (const x of m.tab) if (x.g >= 0) x.g = pool.pop();
  w.disc = take(w.disc.length);
  w.deck = pool;
  return w;
}

const SLIP = 0.7;       // a próbajátszmák szereplői ennyire bizonytalanok, hogy ne mindig ugyanaz történjen

function playOut(w, p, rounds) {
  const stop = w.round + rounds;
  while (!w.over) {
    if (w.step === 'act' && w.round > stop && w.q[0] && w.q[1]) break;
    const who = w.q[0] ? 0 : 1;
    const a = policy(w, who, SLIP);
    if (!answer(w, who, a) && !answer(w, who, null)) throw new Error('A gép szabálytalan választ adott: ' + w.q[who].k);
  }
  const d = estimate(w, p) - estimate(w, other(p));
  return w.over ? d + Math.sign(d) * 3 : d;
}

// Egy döntés. Visszaadja a választ az engine answer() függvényének.
export function think(st, p, level = 'hard', limits = AI_LEVELS[level]) {
  const q = st.q[p];
  const me = profile(st, p);
  const quick = policy(st, p, limits.noise);
  if (!limits.worlds || !['act', 'dev', 'set'].includes(q.k)) return quick;

  let options;
  if (q.k === 'act') options = rankActions(st, p, me, 0).slice(0, 12).map((x) => ({ a: x.a, n: 0 }));
  else options = [{ a: null, n: 0 }, ...placements(st, p, me).slice(0, 7).map((x) => ({ a: x.a, n: 0 }))];
  if (options.length < 2) return quick;

  // Minden próbavilágban minden még versenyben lévő választás lejátszódik; a gyengébb fele közben kiesik.
  const until = Date.now() + limits.timeMs;
  let tried = 0;
  let next = Math.max(4, Math.ceil(limits.worlds / 8));
  while (tried < limits.worlds && options.length > 1) {
    const world = imagine(st, p);
    for (const o of options) {
      const w = cloneState(world);
      if (!answer(w, p, o.a)) { o.n = -1e9; continue; }
      o.n += playOut(w, p, limits.rounds);
    }
    tried++;
    if (tried >= next) {
      options.sort((a, b) => b.n - a.n);
      options.length = Math.max(2, Math.ceil(options.length / 2));
      next *= 2;
    }
    if (Date.now() > until) break;
  }
  if (limits.noise) for (const o of options) o.n = o.n / Math.max(1, tried) + jitter(limits.noise);
  options.sort((a, b) => b.n - a.n);
  return options[0].a;
}
