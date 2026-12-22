// Végtelen mód: a kézzel tervezett pályák után a gép állítja össze a továbbiakat.
//
// Egy pálya két lépésben készül:
//  1. Terv: a pálya számából (és egy változatszámból) mindig ugyanaz a tábla, akadály- és célkészlet áll elő.
//  2. Bemérés: a gépi játékos előre lejátssza. Ebből jön a lépéskeret, a csillaghatárok és azok a
//     kezdőállások, amelyekből a gép a lépéskereten belül nyert – a játékos csak ilyet kap.
// Amelyik terv túl könnyű, túl hosszú vagy megnyerhetetlen, az kiesik, és jön a következő változat.
//
// A fájl nem nyúl a képernyőhöz: a háttérben futó gyártó (maker.js) is ezt használja.

import { LEVELS } from './levels.js';
import { autoPlay } from './engine.js';

export const GEN = 3;                       // a gyártás változata; 3: a lépéskeretet más utánpótlással is ellenőrzi
const PLAYABLE = [2, 3];                    // ezekkel a változatokkal készült, eltárolt pályák ma is játszhatók
export const FIRST = LEVELS.length + 1;     // az első gyártott pálya száma
const SKILL = 0.85;                         // a bemérő gépi játékos ügyessége (a kézi pályák végét is ez mérte)
const BOARDS = 24;                          // ennyi kezdőállást próbál ki
const STREAMS = 5;                          // és mindegyiket ennyi további utánpótlással
const CAP = 70;                             // egy próbajátszma legfeljebb ennyi lépés
const MIN_MOVES = 10;
const MAX_MOVES = 45;

// A napi pálya is gyártott pálya: a száma a nap sorszámából jön, így aznap mindenkinek ugyanaz.
export const DAILY_BASE = 1000000;
export const isDaily = (n) => n >= DAILY_BASE;

// A nap sorszáma a telefon saját dátuma szerint (1970. január 1. óta eltelt napok).
export function dayNumber(date) {
  const d = date || new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

// ---------- Véletlen és apró segédek ----------

function rng32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const chance = (rnd, p) => rnd() < p;
const quantile = (list, p) => {
  const a = list.slice().sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.max(0, Math.floor(p * a.length)))];
};
const round100 = (x) => Math.round(x / 100) * 100;

function weighted(rnd, items) {
  let total = 0;
  for (const item of items) total += item[1];
  let x = rnd() * total;
  for (const item of items) { x -= item[1]; if (x < 0) return item[0]; }
  return items[items.length - 1][0];
}

// ---------- Ritmus: tízes körökben könnyebb, rendes, nehéz és nagyon nehéz pályák váltják egymást ----------

// 'easy' (fellélegzés a nehéz után), 'normal', 'hard' (minden kör közepén), 'boss' (minden tizedik).
export function kindOf(n) {
  if (isDaily(n)) {
    // A napi pálya a hét napjától függ: vasárnap nagyon nehéz, szerdán és szombaton nehéz, hétfőn könnyű.
    const weekday = (n - DAILY_BASE + 4) % 7;   // 0 = vasárnap
    return weekday === 0 ? 'boss' : weekday === 3 || weekday === 6 ? 'hard' : weekday === 1 ? 'easy' : 'normal';
  }
  const pos = (n - FIRST) % 10;
  return pos === 9 ? 'boss' : pos === 4 ? 'hard' : pos === 0 || pos === 5 ? 'easy' : 'normal';
}

export const isHard = (n) => { const kind = kindOf(n); return kind === 'hard' || kind === 'boss'; };

// A bemérő gép ekkora eséllyel jusson át. `adj`: a játékos eddigi eredményeiből számolt eltolás
// (negatív = szűkebb lépéskeret). A cél az évek alatt is csak keveset csúszik lefelé.
export function passTarget(n, adj) {
  const base = { easy: 0.74, normal: 0.55, hard: 0.36, boss: 0.26 }[kindOf(n)];
  const drift = isDaily(n) ? 0 : Math.min(0.06, (n - FIRST) / 2500);
  return Math.min(0.9, Math.max(0.1, base - drift + (Number(adj) || 0)));
}

// ---------- Tábla és minták ----------

const key = (r, c) => r * 16 + c;

// A megadott mezőket tükrözi: mindig bal–jobb, kérésre fent–lent is.
function mirror(cells, R, C, both) {
  const seen = new Set();
  const out = [];
  const add = (r, c) => {
    if (r < 0 || c < 0 || r >= R || c >= C || seen.has(key(r, c))) return;
    seen.add(key(r, c));
    out.push([r, c]);
  };
  for (const [r, c] of cells) {
    add(r, c);
    add(r, C - 1 - c);
    if (both) { add(R - 1 - r, c); add(R - 1 - r, C - 1 - c); }
  }
  return out;
}

// A tábla alakja: a lyukak helye.
const SHAPES = [
  ['full', 6, () => []],
  ['corner', 3, (R, C) => mirror([[0, 0]], R, C, true)],
  ['octagon', 2, (R, C) => mirror([[0, 0], [0, 1], [1, 0]], R, C, true)],
  ['ring', 2, (R, C) => {
    const r = Math.floor((R - 1) / 2);
    return mirror([[r, Math.floor((C - 1) / 2)], [r + 1, Math.floor((C - 1) / 2)]], R, C, false);
  }],
  ['notch', 2, (R, C) => { const r = Math.floor((R - 1) / 2); return mirror([[r, 0], [r + 1, 0]], R, C, false); }],
  ['cross', 1, (R, C) => mirror([[0, 0], [0, 1], [1, 0], [1, 1]], R, C, true)],
  ['shoulders', 1, (R, C) => mirror([[0, 0], [0, 1], [1, 0]], R, C, false)],
  ['pillars', 1, (R, C) => { const r = Math.floor((R - 1) / 2); return mirror([[r, 2], [r + 1, 2]], R, C, false); }],
];

// Akadályminták: mind tükrös. A hívó szűri ki a lyukakat és a foglalt mezőket.
const PATTERNS = {
  bottom: (R, C, rnd) => {
    const out = [];
    const rows = chance(rnd, 0.5) ? 2 : 1;
    for (let r = R - rows; r < R; r++) for (let c = 0; c < C; c++) out.push([r, c]);
    return out;
  },
  band: (R, C, rnd) => {
    const r = int(rnd, 2, R - 3);
    const out = [];
    for (let c = 0; c < C; c++) out.push([r, c]);
    return out;
  },
  halfband: (R, C, rnd) => {
    const r = int(rnd, 2, R - 3);
    const inner = chance(rnd, 0.5);
    const out = [];
    for (let c = 0; c < C; c++) { const edge = c < 2 || c >= C - 2; if (edge !== inner) out.push([r, c]); }
    return out;
  },
  ring: (R, C, rnd) => {
    const d = int(rnd, 1, 2);
    const out = [];
    for (let r = d; r < R - d; r++) {
      for (let c = d; c < C - d; c++) if (r === d || r === R - 1 - d || c === d || c === C - 1 - d) out.push([r, c]);
    }
    return out;
  },
  block: (R, C, rnd) => {
    const w = C % 2 ? int(rnd, 1, 2) * 2 - 1 : int(rnd, 1, 2) * 2;
    const hgt = int(rnd, 2, 3);
    const r0 = int(rnd, 1, R - hgt - 1);
    const c0 = (C - w) / 2;
    const out = [];
    for (let r = r0; r < r0 + hgt; r++) for (let c = c0; c < c0 + w; c++) out.push([r, c]);
    return out;
  },
  corners: (R, C, rnd) => {
    const size = int(rnd, 2, 3);
    const cells = [];
    for (let r = 0; r < size; r++) for (let c = 0; c < size - r; c++) cells.push([r, c]);
    return mirror(cells, R, C, true);
  },
  low: (R, C, rnd) => {
    const size = int(rnd, 2, 3);
    const cells = [];
    for (let r = 0; r < size; r++) for (let c = 0; c < size - r; c++) cells.push([R - 1 - r, c]);
    return mirror(cells, R, C, false);
  },
  checker: (R, C, rnd) => {
    const r0 = int(rnd, 1, 3);
    const r1 = Math.min(R - 2, r0 + int(rnd, 2, 3));
    const odd = int(rnd, 0, 1);
    const out = [];
    for (let r = r0; r <= r1; r++) for (let c = 0; c < C; c++) if ((r + c) % 2 === odd) out.push([r, c]);
    return out;
  },
  columns: (R, C, rnd) => {
    const c = int(rnd, 0, Math.floor(C / 2) - 1);
    const r0 = int(rnd, 1, 3);
    const cells = [];
    for (let r = r0; r < R - 1; r++) cells.push([r, c]);
    return mirror(cells, R, C, false);
  },
  diag: (R, C) => {
    const cells = [];
    for (let i = 0; i < Math.floor(C / 2); i++) cells.push([i, i]);
    return mirror(cells, R, C, true);
  },
  scatter: (R, C, rnd) => {
    const pairs = int(rnd, 2, 5);
    const cells = [];
    for (let k = 0; k < pairs; k++) cells.push([int(rnd, 1, R - 2), int(rnd, 0, Math.floor((C - 1) / 2))]);
    return mirror(cells, R, C, false);
  },
  all: (R, C) => {
    const out = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) out.push([r, c]);
    return out;
  },
};

const PLACES = {
  ice: [['ring', 3], ['block', 3], ['bottom', 2], ['corners', 2], ['checker', 2], ['columns', 1], ['diag', 1], ['band', 1], ['all', 1], ['low', 1]],
  crate: [['bottom', 3], ['band', 2], ['halfband', 2], ['ring', 2], ['block', 3], ['corners', 2], ['checker', 2], ['scatter', 2], ['low', 2]],
  chain: [['band', 2], ['halfband', 2], ['diag', 2], ['checker', 2], ['scatter', 3], ['corners', 1], ['ring', 1]],
  moss: [['low', 3], ['corners', 2], ['scatter', 2], ['block', 1]],
};

const LIMIT = { ice: 64, crate: 18, chain: 12, moss: 8 };

// ---------- A terv ----------

// A pálya terve a számából: tábla, akadályok, célok – lépéskeret és csillaghatárok nélkül.
// Ugyanarra a számra és változatra mindig ugyanazt adja.
export function makeDesign(n, variant) {
  // A terv a pálya számából következik, a gyártás változatától nem: így egy szabályváltás (például a 2×2-es
  // egyezés bevezetése) után a pálya alakja ugyanaz marad, csak a lépéskeretet és a csillaghatárokat méri újra.
  const rnd = rng32(Math.imul(n, 7919) + Math.imul(variant + 1, 104729) + 31);
  const kind = kindOf(n);
  const age = isDaily(n) ? 999 : n - FIRST;
  // Aki sokadszorra sem ad jó tervet, annak egyre egyszerűbb változat jön.
  const calm = variant >= 6 ? 2 : variant >= 3 ? 1 : 0;

  const [R, C] = weighted(rnd, [[[8, 8], 6], [[9, 8], 2], [[8, 7], 1.5], [[9, 7], 1]]);
  const shape = weighted(rnd, SHAPES.map(([name, weight, make]) => [make, weight]));
  const map = Array.from({ length: R }, () => Array(C).fill('.'));
  const ice = Array.from({ length: R }, () => Array(C).fill('.'));
  for (const [r, c] of shape(R, C)) { map[r][c] = '_'; ice[r][c] = '_'; }
  let active = 0;
  for (const row of map) for (const ch of row) if (ch !== '_') active++;

  // Hány féle akadály kerül a pályára.
  let count = kind === 'easy' ? 1 : kind === 'normal' ? (age < 30 && chance(rnd, 0.4) ? 1 : chance(rnd, 0.25) ? 3 : 2)
    : kind === 'hard' ? int(rnd, 2, 3) : int(rnd, 3, 4);
  count = Math.max(1, count - calm);
  const pool = [['ice', 3], ['crate', 3], ['chain', 2], ['moss', 2], ['keys', 2], ['timers', 1]];
  const features = [];
  while (features.length < count && pool.length) {
    const name = weighted(rnd, pool);
    pool.splice(pool.findIndex((x) => x[0] === name), 1);
    features.push(name);
  }
  const has = (name) => features.includes(name);

  // Tömör akadályok (láda, lánc, moha): ezekből együtt a tábla legfeljebb harmada lehet foglalt.
  let solid = 0;
  const room = Math.floor(active * 0.34);
  function place(name, mark) {
    for (let tries = 0; tries < 6; tries++) {
      const pattern = PATTERNS[weighted(rnd, PLACES[name])];
      let cells = pattern(R, C, rnd).filter(([r, c]) => map[r][c] === '.' || (name === 'ice' && map[r][c] !== '_'));
      if (name === 'ice') cells = cells.filter(([r, c]) => ice[r][c] === '.');
      // A kulcsoknak és az új köveknek kell a felső sor: oda tömör akadály nem kerül.
      else cells = cells.filter(([r]) => r > 0);
      const max = name === 'ice' ? LIMIT.ice : Math.min(LIMIT[name], room - solid);
      if (cells.length < 2 || cells.length > max) continue;
      for (const [r, c] of cells) mark(r, c);
      if (name !== 'ice') solid += cells.length;
      return true;
    }
    return false;
  }

  const placed = new Set();
  if (has('crate')) {
    // Rétegek: többnyire egy-két réteg, a nehéz pályákon vasalt (háromrétegű) is.
    const deep = kind === 'boss' || kind === 'hard' ? 0.3 : 0.08;
    const base = chance(rnd, 0.5) ? 1 : 2;
    const mixed = chance(rnd, 0.5);
    if (place('crate', (r, c) => {
      const layers = mixed && (r + c) % 2 ? Math.min(3, base + 1) : base;
      map[r][c] = String(chance(rnd, deep) ? Math.min(3, layers + 1) : layers);
    })) placed.add('crate');
  }
  if (has('moss') && place('moss', (r, c) => { map[r][c] = 'm'; })) placed.add('moss');
  if (has('chain') && place('chain', (r, c) => { map[r][c] = 'x'; })) placed.add('chain');
  if (has('ice')) {
    const thick = chance(rnd, kind === 'easy' ? 0.15 : 0.4);
    if (place('ice', (r, c) => { ice[r][c] = thick && (r + c) % 2 === 0 ? 'I' : 'i'; })) placed.add('ice');
    // Néha egy második, kisebb jégfolt is jön.
    if (placed.has('ice') && chance(rnd, 0.3)) place('ice', (r, c) => { ice[r][c] = 'i'; });
  }

  const design = { colors: 5 };
  if (has('keys')) {
    const total = Math.min(int(rnd, 2, kind === 'easy' ? 3 : 4), Math.floor(C / 2));
    design.keys = { total, start: total };
    placed.add('keys');
  }
  if (has('timers')) {
    design.timers = { count: int(rnd, 9, 12), every: int(rnd, 3, 5), max: int(rnd, 2, kind === 'easy' ? 2 : 4) };
    const pairs = int(rnd, 0, 1);
    for (let k = 0; k < pairs; k++) {
      const r = int(rnd, 1, Math.floor(R / 2));
      const c = int(rnd, 1, Math.floor((C - 1) / 2));
      for (const cc of [c, C - 1 - c]) if (map[r][cc] === '.') map[r][cc] = 't';
    }
    placed.add('timers');
  }

  // Célok: a jég mindig cél, a láda, a moha és a kulcs többnyire. Ha így sem lenne cél, gyűjteni kell.
  const goals = [];
  if (placed.has('ice')) goals.push({ type: 'ice' });
  if (placed.has('keys')) goals.push({ type: 'keys' });
  if (placed.has('crate') && (chance(rnd, 0.8) || !goals.length)) goals.push({ type: 'crate' });
  if (placed.has('moss') && (chance(rnd, 0.75) || !goals.length)) goals.push({ type: 'moss' });
  const six = !calm && chance(rnd, kind === 'boss' ? 0.2 : kind === 'hard' ? 0.15 : kind === 'normal' ? 0.1 : 0);
  if (six) design.colors = 6;
  if (!goals.length || (goals.length < 3 && chance(rnd, kind === 'easy' ? 0.1 : 0.28))) {
    const kinds = goals.length ? int(rnd, 1, 2) : int(rnd, 2, 3);
    const each = (goals.length ? 12 : kinds === 2 ? 20 : 14) + int(rnd, 0, 3) * 2;
    const colors = [];
    while (colors.length < kinds) {
      const c = int(rnd, 0, design.colors - 1);
      if (!colors.includes(c)) colors.push(c);
    }
    goals.push({ type: 'collect', want: colors.sort((a, b) => a - b).map((c) => [c, each]) });
  }
  design.goals = goals;
  if (kind === 'hard' || kind === 'boss') design.hard = true;

  design.map = map.map((row) => row.join(''));
  if (placed.has('ice')) design.ice = ice.map((row) => row.join(''));
  return design;
}

// Ha semelyik terv nem válik be: egy sima gyűjtős pálya, ami biztosan játszható.
function plainDesign(n) {
  const rnd = rng32(Math.imul(n, 31337) + 7);
  const a = int(rnd, 0, 4);
  const b = (a + int(rnd, 1, 4)) % 5;
  const design = { colors: 5, goals: [{ type: 'collect', want: [a, b].sort((x, y) => x - y).map((c) => [c, 20]) }] };
  if (isHard(n)) design.hard = true;
  return design;
}

// ---------- Bemérés ----------

const breath = () => new Promise((resolve) => setTimeout(resolve, 0));

// Lejátssza a tervet a gépi játékossal. Vissza: { moves, stars, seeds }, vagy null, ha a terv nem jó.
// `step(x)`: minden próbajátszma után szól, hol tart (0…1), és közben levegőt hagy a képernyőnek.
//
// A játékos csak olyan kezdőállást kap, amelyből a gép már nyert. Ha a lépéskeret is ezekből a nyerésekből jönne,
// a pálya a tervezettnél könnyebb lenne (mérve: átlagosan 8 százalékponttal). Ezért a kiválasztott állásokat a gép
// más utánpótlással újra lejátssza, és a nyerési arányt csak ezek a játszmák adják.
async function tune(design, p, salt, step) {
  const trial = { ...design, moves: CAP, stars: [0, 0, 0] };
  const total = BOARDS * (STREAMS + 1);
  const boards = [];
  let failed = 0;
  for (let g = 0; g < BOARDS; g++) {
    const seed = (Math.imul(g + 1, 2654435761) ^ Math.imul(salt + 1, 40503)) >>> 0;
    const out = autoPlay(trial, seed, SKILL, false);
    boards.push({ seed, first: out.won ? out.needed : 999, others: [] });
    if (!out.won) failed++;
    // Ha az eleje alapján reménytelen, nem játssza végig az egészet.
    if (g === 7 && failed >= 5) return null;
    await step((g + 1) / total);
  }
  if (BOARDS - failed < BOARDS * Math.max(0.6, Math.min(0.9, p + 0.15))) return null;
  const rough = quantile(boards.map((b) => b.first), p);
  if (rough < MIN_MOVES - 2 || rough > MAX_MOVES) return null;

  // A pontos lépéskeret a becslés közelében van, ezért az ellenőrző játszmákat nem kell tovább játszani.
  const cap = Math.min(CAP, Math.ceil(rough * 1.3) + 3);
  const short = { ...trial, moves: cap };
  const usable = boards.filter((b) => b.first <= cap);
  let played = BOARDS;
  for (let s = 1; s <= STREAMS; s++) {
    for (const b of usable) {
      const out = autoPlay(short, b.seed, SKILL, false, s);
      b.others.push(out.won ? out.needed : 999);
      await step(++played / total);
    }
  }
  // Az a lépéskeret kell, amellyel a nyerési arány a legközelebb esik a célhoz.
  let moves = 0;
  let off = Infinity;
  for (let m = MIN_MOVES; m <= Math.min(cap, MAX_MOVES); m++) {
    const kept = usable.filter((b) => b.first <= m);
    if (kept.length < 4) continue;
    const games = kept.flatMap((b) => b.others);
    const gap = Math.abs(games.filter((x) => x <= m).length / games.length - p);
    if (gap < off) { off = gap; moves = m; }
  }
  if (!moves || off > 0.12) return null;

  // Néhány nyertes játszma újra, a valódi lépéskerettel: ebből jönnek a csillaghatárok.
  const real = { ...design, moves, stars: [0, 0, 0] };
  const kept = usable.filter((b) => b.first <= moves).slice(0, 14);
  const wins = [];
  for (let s = 0; s <= STREAMS; s++) {
    for (const b of kept) if ((s ? b.others[s - 1] : b.first) <= moves && wins.length < 24) wins.push([b.seed, s]);
  }
  const finals = [];
  for (const [seed, s] of wins) {
    finals.push(autoPlay(real, seed, SKILL, false, s).score);
    await step(1);
  }
  const one = Math.max(100, round100(quantile(finals, 0.15)));
  const two = Math.max(round100(quantile(finals, 0.5)), round100(one * 1.2));
  const three = Math.max(round100(quantile(finals, 0.85)), round100(two * 1.2));
  return { moves, stars: [one, two, three], seeds: kept.map((b) => b.seed) };
}

const TRIES = 9;

// Elkészíti az n. pályát. Vissza: az eltárolható adat { g, variant, moves, stars, seeds }.
// `onProgress(0…1)`: hol tart. `adj`: a játékos eredményeiből számolt nehézségi eltolás.
export async function buildLevel(n, adj, onProgress) {
  const p = passTarget(n, adj);
  const report = (x) => { if (onProgress) onProgress(Math.min(0.99, x)); };
  for (let variant = 0; variant < TRIES; variant++) {
    const design = makeDesign(n, variant);
    const step = async (x) => { report(1 - 0.45 ** (variant + x)); await breath(); };
    const tuned = await tune(design, p, n * 16 + variant, step);
    if (tuned) return { g: GEN, variant, ...tuned };
  }
  const plain = await tune(plainDesign(n), p, n * 16 + 15, breath);
  if (plain) return { g: GEN, variant: -1, ...plain };
  return { g: GEN, variant: -1, moves: 24, stars: [4000, 7000, 10000], seeds: [] };
}

// Az eltárolt adatból a kész, játszható pálya.
export function levelFrom(n, data) {
  const design = data.variant < 0 ? plainDesign(n) : makeDesign(n, data.variant);
  return { ...design, moves: data.moves, stars: data.stars.slice(), seeds: data.seeds.slice() };
}

// Érvényes-e az eltárolt adat ehhez a gyártóhoz.
export function validData(data) {
  return Boolean(data) && PLAYABLE.includes(data.g) && Number.isInteger(data.variant) && data.variant >= -1 && data.variant < TRIES
    && Number.isInteger(data.moves) && data.moves >= 5 && data.moves <= 60
    && Array.isArray(data.stars) && data.stars.length === 3 && data.stars.every((x) => Number.isInteger(x) && x > 0)
    && Array.isArray(data.seeds) && data.seeds.length <= 16 && data.seeds.every((x) => Number.isInteger(x) && x >= 0 && x <= 0xffffffff);
}
