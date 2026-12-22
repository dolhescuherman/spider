// Ékkövek – a hármas-egyezős játék szabálymotorja. Nem nyúl a képernyőhöz: csak az állást számolja,
// és minden lépésről leírást ad (mi tűnt el, mi esett le), amit a képernyő lejátszik.
//
// Az állás sima adat (számok és tömbök), így egy az egyben menthető. A mezők sorfolytonosan számozódnak.
// Egy kő: { id, c, k, t? } – c a szín (0–5, a prizmánál és a kulcsnál -1), k a fajta,
// t az időzített kő hátralévő lépésszáma.
//
// Akadályok (mezőnként egy-egy szám):
//   block – láda, 1–3 réteg. A mezőn nincs kő; a mellette létrejövő egyezés vagy egy különleges kő töri.
//   moss  – moha. Mint egy egyrétegű láda, de minden lépés után terjed, ha abban a lépésben nem irtottak belőle.
//   lock  – lánc a mezőn álló kövön: a kő nem mozdul és nem esik; ha egyezésbe kerül, a lánc szakad le róla.
// A láda, a moha és a láncolt kő alá felülről nem jut kő: oda a szomszéd oszlopból csúszik át.

export const NORMAL = 0;
export const LINE_H = 1;   // egy egész sort töröl
export const LINE_V = 2;   // egy egész oszlopot töröl
export const BOMB = 3;     // a körülötte lévő 3×3 mezőt törli
export const PRISM = 4;    // egy szín összes kövét törli
export const KEY = 5;      // kulcs: semmivel nem egyezik, a tábla aljára kell juttatni
export const COMET = 6;    // üstökös: 2×2-es négyzetből lesz; oda repül, ahol a célhoz a legtöbbet segít

export const POINTS = 20;       // egy eltüntetett kő alapértéke; láncreakcióban szorzódik
export const KEY_POINTS = 300;  // egy lejuttatott kulcs

const isSpecial = (g) => (g.k >= LINE_H && g.k <= PRISM) || g.k === COMET;
const isLine = (g) => g.k === LINE_H || g.k === LINE_V;
const fixed = (st, i) => st.block[i] > 0 || st.moss[i] > 0 || st.lock[i] > 0;

// ---------- Véletlen: az állásban tárolt számból megy, így a parti mentés után ugyanúgy folytatódik ----------

function random(st) {
  st.seed = (st.seed + 0x6d2b79f5) >>> 0;
  let t = st.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const pick = (st, n) => Math.floor(random(st) * n);

// ---------- Pálya felépítése ----------

// A pálya térképe soronként egy szöveg: '.' mező, '_' lyuk, 'i' / 'I' egy / két réteg jég,
// '1' '2' '3' láda ennyi réteggel, 'x' láncolt kő, 'm' moha, 't' időzített kő.
// A pálya `ice` térképe (ha van) jeget tesz bármi alá: ugyanakkora, 'i' / 'I' jelekkel.
export function levelMap(level) {
  return level.map || Array.from({ length: level.rows || 8 }, () => '.'.repeat(level.cols || 8));
}

export const goalsOf = (level) => level.goals || [level.goal];

export function createGame(level, seed) {
  const map = levelMap(level);
  const st = {
    rows: map.length,
    cols: map[0].length,
    colors: level.colors,
    seed: seed >>> 0,
    nextId: 1,
    mask: [],
    ice: [],
    block: [],
    moss: [],
    lock: [],
    gems: [],
    score: 0,
    movesLeft: level.moves,
    used: 0,
    collected: [0, 0, 0, 0, 0, 0],
    goals: goalsOf(level),
    keys: level.keys || null,       // { total, start, every }
    timers: level.timers || null,   // { count, every, max }
    keysOut: 0,      // eddig ennyi kulcs került a táblára
    keysDone: 0,     // ennyi ért le
    keyDue: 0,       // lépések az utolsó kulcs óta
    timerDue: 0,
    pendKey: 0,      // a következő feltöltéskor ennyi új kőből lesz kulcs
    pendTimer: 0,
    mossHit: false,  // ebben a lépésben irtottak-e mohát
    boom: false,     // lejárt egy időzített kő
    stuck: false,    // keverés után sincs lehetséges lépés
    plus: 0,         // ennyi lépést kapott a pályán segítségből
    square: level.square !== false,   // a 2×2-es négyzet is egyezés
  };
  const timed = [];
  map.forEach((line, r) => {
    [...line].forEach((ch, c) => {
      const under = level.ice ? level.ice[r][c] : '';
      st.mask.push(ch === '_' ? 0 : 1);
      st.ice.push(ch === 'I' || under === 'I' ? 2 : ch === 'i' || under === 'i' ? 1 : 0);
      st.block.push(ch >= '1' && ch <= '3' ? Number(ch) : 0);
      st.moss.push(ch === 'm' ? 1 : 0);
      st.lock.push(ch === 'x' ? 1 : 0);
      if (ch === 't') timed.push(r * st.cols + c);
      st.gems.push(null);
    });
  });
  // Induláskor nincs kész egyezés, de van legalább egy lehetséges lépés.
  let tries = 0;
  do {
    paint(st, false);
    for (const i of timed) st.gems[i].t = st.timers ? st.timers.count : 9;
    placeKeys(st);
    tries++;
  } while ((findRuns(st).length || !findMoves(st).length) && tries < 400);
  return st;
}

// Sorozatjutalom: a kezdőállás néhány sima kövéből különleges lesz (1: villám, 2: és bomba, 3: és prizma).
// Saját véletlent használ, így a pálya további köveinek sorsolása ugyanaz marad. Vissza: az érintett mezők.
export function addBonus(st, tier, seed) {
  const dice = { seed: (seed ^ 0x9e3779b9) >>> 0 };
  const plain = [];
  st.gems.forEach((g, i) => { if (g && g.k === NORMAL && !g.t && !st.lock[i]) plain.push(i); });
  const kinds = [random(dice) < 0.5 ? LINE_H : LINE_V, BOMB, PRISM].slice(0, Math.max(0, Math.min(3, tier)));
  const out = [];
  for (const k of kinds) {
    if (!plain.length) break;
    const i = plain.splice(pick(dice, plain.length), 1)[0];
    st.gems[i].k = k;
    if (k === PRISM) st.gems[i].c = -1;
    out.push(i);
  }
  return out;
}

// Az induló kulcsok az oszlopok tetejére kerülnek.
function placeKeys(st) {
  st.keysOut = 0;
  if (!st.keys) return;
  const tops = [];
  for (let c = 0; c < st.cols; c++) {
    for (let r = 0; r < st.rows; r++) {
      const i = r * st.cols + c;
      if (!st.mask[i]) continue;
      if (st.gems[i] && !fixed(st, i) && !st.gems[i].t) tops.push(i);
      break;
    }
  }
  const want = Math.min(st.keys.start === undefined ? 1 : st.keys.start, st.keys.total, tops.length);
  for (let k = 0; k < want; k++) {
    const i = tops.splice(pick(st, tops.length), 1)[0];
    st.gems[i] = { id: st.gems[i].id, c: -1, k: KEY };
    st.keysOut++;
  }
}

// Színt ad a mezőknek úgy, hogy sehol ne jöjjön létre hármas. `keep`: csak a meglévő sima köveket színezi át.
function paint(st, keep) {
  const { cols, gems } = st;
  const colorAt = (i) => (i >= 0 && gems[i] ? gems[i].c : -2);
  for (let i = 0; i < gems.length; i++) {
    if (!st.mask[i] || st.block[i] || st.moss[i]) continue;
    if (keep && (!gems[i] || gems[i].k !== NORMAL)) continue;
    const col = i % cols;
    let c;
    for (let tries = 0; tries < 40; tries++) {
      c = pick(st, st.colors);
      const left = col >= 2 && colorAt(i - 1) === c && colorAt(i - 2) === c;
      const up = colorAt(i - cols) === c && colorAt(i - 2 * cols) === c;
      const box = st.square && col >= 1 && colorAt(i - 1) === c && colorAt(i - cols) === c && colorAt(i - cols - 1) === c;
      if (!left && !up && !box) break;
    }
    if (keep) gems[i].c = c;
    else gems[i] = { id: st.nextId++, c, k: NORMAL };
  }
}

// ---------- Egyezések ----------

// Minden legalább három hosszú, azonos színű sor és oszlop, és minden egyszínű 2×2-es négyzet (dir: 's').
function findRuns(st) {
  const { rows, cols, gems } = st;
  const runs = [];
  const scan = (lines, len, at, dir) => {
    for (let line = 0; line < lines; line++) {
      let start = 0;
      while (start < len) {
        const g = gems[at(line, start)];
        if (!g || g.c < 0) { start++; continue; }
        let end = start + 1;
        while (end < len) {
          const o = gems[at(line, end)];
          if (!o || o.c !== g.c) break;
          end++;
        }
        if (end - start >= 3) {
          const cells = [];
          for (let k = start; k < end; k++) cells.push(at(line, k));
          runs.push({ cells, c: g.c, dir });
        }
        start = end;
      }
    }
  };
  scan(rows, cols, (r, c) => r * cols + c, 'h');
  scan(cols, rows, (c, r) => r * cols + c, 'v');
  if (st.square) {
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const i = r * cols + c;
        const g = gems[i];
        if (!g || g.c < 0) continue;
        const same = (j) => gems[j] !== null && gems[j].c === g.c;
        if (same(i + 1) && same(i + cols) && same(i + cols + 1)) runs.push({ cells: [i, i + 1, i + cols, i + cols + 1], c: g.c, dir: 's' });
      }
    }
  }
  return runs;
}

// Az egymást metsző sorok egy csoportot alkotnak (L és T alak).
function groupRuns(runs) {
  const owner = new Map();
  const groups = [];
  for (const run of runs) {
    let group = null;
    for (const i of run.cells) {
      const other = owner.get(i);
      if (!other || other === group) continue;
      if (!group) { group = other; continue; }
      for (const j of other.cells) { group.cells.add(j); owner.set(j, group); }
      group.runs.push(...other.runs);
      other.dead = true;
    }
    if (!group) { group = { cells: new Set(), runs: [], c: run.c }; groups.push(group); }
    group.runs.push(run);
    for (const i of run.cells) { group.cells.add(i); owner.set(i, group); }
  }
  return groups.filter((g) => !g.dead);
}

// A csoport leghosszabb sora vagy oszlopa; ha csak négyzetből áll, akkor a négyzet.
function longestRun(group) {
  const lines = group.runs.filter((r) => r.dir !== 's');
  return lines.length ? lines.reduce((a, b) => (b.cells.length > a.cells.length ? b : a)) : group.runs[0];
}

// Az egyezés alakja dönti el, marad-e utána különleges kő:
// 5 egy sorban → prizma, L vagy T alak → bomba, 4 egy sorban → villám, 2×2-es négyzet → üstökös.
function planSpecial(st, group, swap) {
  const longest = longestRun(group);
  const len = longest.dir === 's' ? 0 : longest.cells.length;
  const hasH = group.runs.some((r) => r.dir === 'h');
  const hasV = group.runs.some((r) => r.dir === 'v');
  let kind = NORMAL;
  if (len >= 5) kind = PRISM;
  else if (hasH && hasV) kind = BOMB;
  else if (len === 4) kind = LINE_H;
  else if (group.runs.some((r) => r.dir === 's')) kind = COMET;
  if (kind === NORMAL) return null;

  // A különleges kő oda kerül, ahová a játékos húzta a követ; láncreakciónál a sor közepére.
  // Láncolt kő helyére nem kerülhet (az a helyén marad).
  const free = (i) => i !== undefined && i >= 0 && !st.lock[i];
  let at = -1;
  if (swap) for (const p of swap.cells) if (group.cells.has(p) && free(p)) { at = p; break; }
  const byPlayer = at >= 0;
  if (at < 0 && kind === BOMB) {
    const h = group.runs.find((r) => r.dir === 'h');
    const v = group.runs.find((r) => r.dir === 'v' && r.cells.some((i) => h.cells.includes(i)));
    const cross = v ? v.cells.find((i) => h.cells.includes(i)) : -1;
    if (free(cross)) at = cross;
  }
  if (at < 0) {
    const mid = longest.cells[Math.floor(longest.cells.length / 2)];
    at = free(mid) ? mid : [...group.cells].find(free);
    if (at === undefined) return null;
  }
  // A villám arra töröl, amerre a játékos húzott (láncreakciónál amerre a sor állt).
  if (kind === LINE_H && (byPlayer ? swap.dir : longest.dir) === 'v') kind = LINE_V;
  return { i: at, c: kind === PRISM ? -1 : group.c, k: kind };
}

// A táblán a leggyakoribb szín (a már törlésre jelölt mezőket nem számolva).
function commonColor(st, skip) {
  const count = [0, 0, 0, 0, 0, 0];
  st.gems.forEach((g, i) => { if (g && g.c >= 0 && !skip.has(i)) count[g.c]++; });
  return count.indexOf(Math.max(...count));
}

// Az üstökös célpontja. Sorrend: lejáróban lévő időzített kő; ami a pálya céljához kell; más akadály;
// különleges kő; végül bármelyik kő. `taken`: a már törlésre jelölt mezők, `damage`: a ládák eddigi találatai.
// Vissza: a mező, vagy -1, ha nincs hová repülnie.
function cometTarget(st, taken, damage) {
  const { cols, gems, mask } = st;
  const open = (i) => mask[i] === 1 && !taken.has(i);
  const solid = (i) => open(i) && (st.block[i] > 0 || st.moss[i] > 0) && (damage.get(i) || 0) < (st.block[i] || 1);
  const stone = (i) => open(i) && gems[i] !== null && gems[i].k !== KEY;
  const all = gems.map((_, i) => i);
  const pools = [];

  pools.push(all.filter((i) => stone(i) && gems[i].t > 0 && gems[i].t <= 3));

  const want = new Set();
  const parts = goalLeft(st).parts;
  st.goals.forEach((goal, k) => {
    const part = parts[k];
    if (!part.left) return;
    if (goal.type === 'crate') all.forEach((i) => { if (st.block[i] && solid(i)) want.add(i); });
    else if (goal.type === 'moss') all.forEach((i) => { if (st.moss[i] && solid(i)) want.add(i); });
    else if (goal.type === 'ice') all.forEach((i) => { if (st.ice[i] && (stone(i) || solid(i))) want.add(i); });
    else if (goal.type === 'keys') {
      // A kulcs alatti első mező: ha az eltűnik, a kulcs lejjebb jut.
      all.forEach((i) => {
        if (!gems[i] || gems[i].k !== KEY) return;
        let j = i + cols;
        while (j < gems.length && !mask[j]) j += cols;
        if (j < gems.length && (stone(j) || solid(j))) want.add(j);
      });
    } else if (goal.want) {
      goal.want.forEach(([c], m) => {
        if (part.each[m] > 0) all.forEach((i) => { if (stone(i) && gems[i].c === c) want.add(i); });
      });
    }
  });
  pools.push([...want]);

  pools.push(all.filter((i) => solid(i) || (stone(i) && (gems[i].t > 0 || st.lock[i] > 0))));
  pools.push(all.filter((i) => stone(i) && isSpecial(gems[i])));
  pools.push(all.filter(stone));

  for (const pool of pools) if (pool.length) return pool[pick(st, pool.length)];
  return -1;
}

function around(st, i) {
  const { rows, cols } = st;
  const r = Math.floor(i / cols);
  const c = i % cols;
  const out = [];
  if (r > 0) out.push(i - cols);
  if (r < rows - 1) out.push(i + cols);
  if (c > 0) out.push(i - 1);
  if (c < cols - 1) out.push(i + 1);
  return out;
}

// Végrehajt egy törlést: a kijelölt mezőkön lévő különleges kövek is elsülnek, és amit elérnek, az is törlődik.
//   cleared – a találatot kapó kövek mezői (a láncolt kőről csak a lánc szakad le)
//   done    – azok a mezők, amelyek különleges kövét már máshol elszámoltuk
//   matched – az egyezésben álló mezők: a szomszédjukban lévő láda és moha sérül
//   damage  – láda / moha mezője → találatok száma (a hívó előre is tehet bele)
function resolve(st, cleared, done, { pops = [], effects = [], makes = [], combo = 1, matched = null, damage = new Map() }) {
  const { rows, cols, gems, mask } = st;
  const hurt = (i) => damage.set(i, (damage.get(i) || 0) + 1);
  const queue = [];
  for (const i of cleared) if (isSpecial(gems[i]) && !done.has(i)) queue.push(i);

  let hits;
  const add = (i) => {
    if (!mask[i]) return;
    if (st.block[i] || st.moss[i]) { hurt(i); return; }
    const g = gems[i];
    if (!g || g.k === KEY || cleared.has(i)) return;
    cleared.add(i);
    hits++;
    if (isSpecial(g)) queue.push(i);
  };

  while (queue.length) {
    const i = queue.shift();
    if (done.has(i)) continue;
    done.add(i);
    const kind = gems[i].k;
    const r = Math.floor(i / cols);
    const c = i % cols;
    hits = 0;
    if (kind === LINE_H) {
      for (let x = 0; x < cols; x++) add(r * cols + x);
      effects.push({ t: 'row', i });
    } else if (kind === LINE_V) {
      for (let y = 0; y < rows; y++) add(y * cols + c);
      effects.push({ t: 'col', i });
    } else if (kind === BOMB) {
      for (let y = Math.max(0, r - 1); y <= Math.min(rows - 1, r + 1); y++) {
        for (let x = Math.max(0, c - 1); x <= Math.min(cols - 1, c + 1); x++) add(y * cols + x);
      }
      effects.push({ t: 'bomb', i, r: 1 });
    } else if (kind === PRISM) {
      // Robbanás érte: a táblán leggyakoribb színt viszi el.
      const color = commonColor(st, cleared);
      const targets = [];
      gems.forEach((g, j) => { if (g && g.c === color && !cleared.has(j)) { targets.push(j); add(j); } });
      effects.push({ t: 'prism', i, targets });
    } else if (kind === COMET) {
      const to = cometTarget(st, cleared, damage);
      if (to >= 0) add(to);
      effects.push({ t: 'comet', i, to });
    }
    if (hits) pops.push({ i, n: hits, c: -1 });
  }

  // Az egyezés melletti ládák és moha egy-egy találatot kapnak.
  if (matched) {
    const near = new Set();
    for (const i of matched) for (const j of around(st, i)) if (st.block[j] || st.moss[j]) near.add(j);
    for (const j of near) hurt(j);
  }

  const per = POINTS * combo;
  const step = {
    type: 'clear', cells: [], made: [], effects, pops: [], ice: [], locks: [], blocks: [], moss: [],
    got: [0, 0, 0, 0, 0, 0], combo, gain: 0,
  };
  let units = 0;
  for (const i of cleared) {
    const g = gems[i];
    units++;
    if (st.lock[i] > 0) {
      st.lock[i]--;
      step.locks.push({ i, id: g.id, left: st.lock[i] });
      continue;
    }
    step.cells.push({ i, id: g.id });
    if (g.c >= 0) { st.collected[g.c]++; step.got[g.c]++; }
    gems[i] = null;
    if (st.ice[i] > 0) { st.ice[i]--; step.ice.push({ i, left: st.ice[i] }); }
  }
  for (const [i, n] of damage) {
    if (st.moss[i]) {
      st.moss[i] = 0;
      st.mossHit = true;
      step.moss.push(i);
      units++;
      pops.push({ i, n: 1, c: -1 });
    } else if (st.block[i]) {
      const take = Math.min(n, st.block[i]);
      st.block[i] -= take;
      step.blocks.push({ i, left: st.block[i] });
      units += take;
      pops.push({ i, n: take, c: -1 });
    }
  }
  step.gain = units * per;
  st.score += step.gain;
  step.pops = pops.map((p) => ({ i: p.i, pts: p.n * per, c: p.c }));
  for (const m of makes) {
    if (gems[m.i]) continue;
    const g = { id: st.nextId++, c: m.c, k: m.k };
    gems[m.i] = g;
    step.made.push({ i: m.i, id: g.id, c: g.c, k: g.k });
  }
  return step;
}

function clearRuns(st, runs, combo, swap) {
  const cleared = new Set();
  const pops = [];
  const makes = [];
  for (const group of groupRuns(runs)) {
    for (const i of group.cells) cleared.add(i);
    const longest = longestRun(group);
    pops.push({ i: longest.cells[Math.floor(longest.cells.length / 2)], n: group.cells.size, c: group.c });
    const make = planSpecial(st, group, swap);
    if (make) makes.push(make);
  }
  return resolve(st, cleared, new Set(), { pops, makes, combo, matched: new Set(cleared) });
}

// Két különleges kő (vagy egy prizma és bármi) cseréje: egyezés nélkül is lépés, és nagyobbat szól.
// A csere már megtörtént: `b` az a mező, ahová a játékos a követ húzta.
function clearCombo(st, a, b) {
  const { rows, cols, gems, mask } = st;
  const moved = gems[b];
  const other = gems[a];
  const cleared = new Set([a, b]);
  const done = new Set([a, b]);
  const effects = [];
  const damage = new Map();
  const r = Math.floor(b / cols);
  const c = b % cols;
  const take = (i) => {
    if (!mask[i]) return;
    if (st.block[i] || st.moss[i]) { damage.set(i, (damage.get(i) || 0) + 1); return; }
    if (gems[i] && gems[i].k !== KEY) cleared.add(i);
  };
  const row = (y) => { if (y < 0 || y >= rows) return; for (let x = 0; x < cols; x++) take(y * cols + x); effects.push({ t: 'row', i: y * cols + c }); };
  const col = (x) => { if (x < 0 || x >= cols) return; for (let y = 0; y < rows; y++) take(y * cols + x); effects.push({ t: 'col', i: r * cols + x }); };

  if (moved.k === PRISM && other.k === PRISM) {
    // Két prizma: az egész tábla.
    for (let i = 0; i < gems.length; i++) { take(i); if (cleared.has(i)) done.add(i); }
    effects.push({ t: 'all', i: b });
  } else if (moved.k === PRISM || other.k === PRISM) {
    // Prizma és egy kő: a kő színéből mind eltűnik. Ha a kő különleges volt, előbb mind olyanná válik.
    const partner = moved.k === PRISM ? other : moved;
    const partnerCell = moved.k === PRISM ? a : b;
    const prismCell = moved.k === PRISM ? b : a;
    done.delete(partnerCell);
    const targets = [];
    gems.forEach((g, i) => {
      if (!g || g.c !== partner.c) return;
      targets.push(i);
      cleared.add(i);
      if (isSpecial(partner) && g.k === NORMAL && !st.lock[i]) {
        g.k = partner.k === COMET ? COMET : isLine(partner) ? (random(st) < 0.5 ? LINE_H : LINE_V) : BOMB;
      }
    });
    effects.push({ t: 'prism', i: prismCell, targets });
  } else if (moved.k === COMET && other.k === COMET) {
    // Két üstökös: három célpont.
    for (let k = 0; k < 3; k++) {
      const to = cometTarget(st, cleared, damage);
      if (to < 0) break;
      take(to);
      effects.push({ t: 'comet', i: b, to });
    }
  } else if (moved.k === COMET || other.k === COMET) {
    // Üstökös és villám vagy bomba: az üstökös magával viszi, és a célpontnál sül el.
    const partner = moved.k === COMET ? other : moved;
    const to = cometTarget(st, cleared, damage);
    effects.push({ t: 'comet', i: b, to });
    if (to >= 0) {
      const tr = Math.floor(to / cols);
      const tc = to % cols;
      take(to);
      if (partner.k === LINE_H) { for (let x = 0; x < cols; x++) take(tr * cols + x); effects.push({ t: 'row', i: to, late: true }); }
      else if (partner.k === LINE_V) { for (let y = 0; y < rows; y++) take(y * cols + tc); effects.push({ t: 'col', i: to, late: true }); }
      else {
        for (let y = Math.max(0, tr - 1); y <= Math.min(rows - 1, tr + 1); y++) {
          for (let x = Math.max(0, tc - 1); x <= Math.min(cols - 1, tc + 1); x++) take(y * cols + x);
        }
        effects.push({ t: 'bomb', i: to, r: 1, late: true });
      }
    }
  } else if (isLine(moved) && isLine(other)) {
    row(r);
    col(c);
  } else if (isLine(moved) || isLine(other)) {
    // Villám és bomba: három sor és három oszlop.
    for (let d = -1; d <= 1; d++) { row(r + d); col(c + d); }
  } else {
    // Két bomba: 5×5 mező.
    for (let y = Math.max(0, r - 2); y <= Math.min(rows - 1, r + 2); y++) {
      for (let x = Math.max(0, c - 2); x <= Math.min(cols - 1, c + 2); x++) take(y * cols + x);
    }
    effects.push({ t: 'bomb', i: b, r: 2 });
  }
  return resolve(st, cleared, done, { pops: [{ i: b, n: cleared.size, c: -1 }], effects, damage });
}

// ---------- Leesés és feltöltés ----------

// Az oszlop mezői alulról felfelé, a rögzített mezők (láda, moha, láncolt kő) mentén szakaszokra bontva.
// Az utolsó szakasz a legfelső: csak ebbe érkezik új kő (ha az oszlop teteje nem rögzített).
function segments(st, c) {
  const list = [];
  let seg = [];
  for (let r = st.rows - 1; r >= 0; r--) {
    const i = r * st.cols + c;
    if (!st.mask[i]) continue;
    if (fixed(st, i)) { list.push({ cells: seg, open: false }); seg = []; } else seg.push(i);
  }
  list.push({ cells: seg, open: true });
  return list;
}

// Szakaszonként a kövek lecsúsznak az üres mezőkre (a lyukakon átesnek); a legfelső szakaszba újak érkeznek.
function compact(st, spawned) {
  const { gems } = st;
  for (let c = 0; c < st.cols; c++) {
    for (const { cells, open } of segments(st, c)) {
      let write = 0;
      for (let read = 0; read < cells.length; read++) {
        const g = gems[cells[read]];
        if (!g) continue;
        if (read !== write) { gems[cells[write]] = g; gems[cells[read]] = null; }
        write++;
      }
      if (!open) continue;
      for (let k = write; k < cells.length; k++) {
        const g = { id: st.nextId++, c: pick(st, st.colors), k: NORMAL };
        gems[cells[k]] = g;
        spawned.push({ g, col: c, n: k - write });
      }
    }
  }
}

// Ahová felülről nem jut kő (láda, moha vagy láncolt kő alatt), oda a fölötte lévő sor szomszédos
// oszlopából csúszik át egy. Szakaszonként egyet mozdít; igaz, ha történt valami.
function slide(st) {
  const { cols, gems, mask } = st;
  let any = false;
  for (let c = 0; c < cols; c++) {
    for (const { cells } of segments(st, c)) {
      for (let k = cells.length - 1; k >= 0; k--) {
        const i = cells[k];
        if (gems[i]) break;                 // az üres mezők a szakasz tetején vannak
        const r = Math.floor(i / cols);
        if (r === 0) continue;
        const from = [];
        for (const x of [c - 1, c + 1]) {
          if (x < 0 || x >= cols) continue;
          const j = (r - 1) * cols + x;
          if (mask[j] && gems[j] && !fixed(st, j)) from.push(j);
        }
        if (!from.length) continue;
        const j = from.length === 1 ? from[0] : from[pick(st, 2)];
        gems[i] = gems[j];
        gems[j] = null;
        any = true;
        break;
      }
    }
  }
  return any;
}

// Egy kör leesés. Null, ha már semmi nem mozdul.
function fallOnce(st) {
  const { gems } = st;
  const before = new Map();
  gems.forEach((g, i) => { if (g) before.set(g.id, i); });
  const spawned = [];
  compact(st, spawned);
  if (slide(st)) compact(st, spawned);

  // Az esedékes kulcs és időzített kő az újonnan érkezők közül kerül ki.
  if (spawned.length && st.pendKey > 0) {
    const g = spawned[pick(st, spawned.length)].g;
    g.c = -1;
    g.k = KEY;
    st.pendKey--;
    st.keysOut++;
    st.keyDue = 0;
  }
  if (st.pendTimer > 0 && st.timers) {
    const plain = spawned.filter((x) => x.g.k === NORMAL);
    if (plain.length) {
      plain[pick(st, plain.length)].g.t = st.timers.count;
      st.pendTimer--;
    }
  }

  const now = new Map();
  gems.forEach((g, i) => { if (g) now.set(g.id, i); });
  const step = { type: 'fall', moves: [], spawns: [] };
  for (const [id, from] of before) {
    const to = now.get(id);
    if (to !== undefined && to !== from) step.moves.push({ id, from, to });
  }
  for (const { g, col, n } of spawned) {
    const spawn = { id: g.id, c: g.c, k: g.k, to: now.get(g.id), n, col };
    if (g.t) spawn.t = g.t;
    step.spawns.push(spawn);
  }
  return step.moves.length || step.spawns.length ? step : null;
}

// Az oszlopa aljára ért kulcsok mezői.
function keysAtExit(st) {
  const out = [];
  for (let c = 0; c < st.cols; c++) {
    for (let r = st.rows - 1; r >= 0; r--) {
      const i = r * st.cols + c;
      if (!st.mask[i]) continue;
      if (st.gems[i] && st.gems[i].k === KEY) out.push(i);
      break;
    }
  }
  return out;
}

// Addig esnek a kövek, amíg van hová; a leért kulcsok közben kikerülnek a tábláról.
function drop(st, steps) {
  for (let round = 0; round < 40; round++) {
    for (let guard = 0; guard < 400; guard++) {
      const step = fallOnce(st);
      if (!step) break;
      steps.push(step);
    }
    const out = keysAtExit(st);
    if (!out.length) return;
    const step = { type: 'exit', cells: out.map((i) => ({ i, id: st.gems[i].id })), gain: out.length * KEY_POINTS };
    for (const i of out) st.gems[i] = null;
    st.keysDone += out.length;
    st.score += step.gain;
    steps.push(step);
  }
}

// Láncreakció: amíg a leesés után új egyezés áll elő, újra törlünk, egyre nagyobb szorzóval.
function cascade(st, steps, combo, swap) {
  for (let guard = 0; guard < 200; guard++) {
    const runs = findRuns(st);
    if (!runs.length) return;
    steps.push(clearRuns(st, runs, combo, swap));
    drop(st, steps);
    swap = null;
    combo++;
  }
}

// ---------- Lépések ----------

function neighbours(st, a, b) {
  if (a < 0 || b < 0 || a >= st.gems.length || b >= st.gems.length) return false;
  const d = Math.abs(a - b);
  if (d === st.cols) return true;
  return d === 1 && Math.floor(a / st.cols) === Math.floor(b / st.cols);
}

const isCombo = (x, y) => x.k !== KEY && y.k !== KEY && (x.k === PRISM || y.k === PRISM || (isSpecial(x) && isSpecial(y)));

// Van-e az adott mezőn át legalább hármas sor vagy oszlop?
function runAt(st, i) {
  const { rows, cols, gems } = st;
  const g = gems[i];
  if (!g || g.c < 0) return false;
  const r = Math.floor(i / cols);
  const c = i % cols;
  const same = (y, x) => y >= 0 && y < rows && x >= 0 && x < cols && gems[y * cols + x] !== null && gems[y * cols + x].c === g.c;
  let n = 1;
  for (let x = c - 1; same(r, x); x--) n++;
  for (let x = c + 1; same(r, x); x++) n++;
  if (n >= 3) return true;
  n = 1;
  for (let y = r - 1; same(y, c); y--) n++;
  for (let y = r + 1; same(y, c); y++) n++;
  if (n >= 3) return true;
  if (!st.square) return false;
  // A mezőt tartalmazó négy 2×2-es négyzet valamelyike egyszínű-e.
  for (let y = r - 1; y <= r; y++) {
    for (let x = c - 1; x <= c; x++) {
      if (same(y, x) && same(y, x + 1) && same(y + 1, x) && same(y + 1, x + 1)) return true;
    }
  }
  return false;
}

function legal(st, a, b) {
  const { gems } = st;
  if (!gems[a] || !gems[b] || st.lock[a] || st.lock[b]) return false;
  if (isCombo(gems[a], gems[b])) return true;
  [gems[a], gems[b]] = [gems[b], gems[a]];
  const ok = runAt(st, a) || runAt(st, b);
  [gems[a], gems[b]] = [gems[b], gems[a]];
  return ok;
}

// Minden szabályos csere.
export function findMoves(st) {
  const { rows, cols } = st;
  const moves = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols && legal(st, i, i + 1)) moves.push({ a: i, b: i + 1 });
      if (r + 1 < rows && legal(st, i, i + cols)) moves.push({ a: i, b: i + cols });
    }
  }
  return moves;
}

// Megcseréli az `a` és `b` mezőn álló követ (`a`-ról húzva `b`-re). Ha ebből nem lesz egyezés, a lépés
// szabálytalan: az állás nem változik, az eredmény null. Különben a lejátszandó lépések listája.
export function applyMove(st, a, b) {
  if (st.movesLeft <= 0 || st.boom || st.stuck || !neighbours(st, a, b) || !legal(st, a, b)) return null;
  const { gems } = st;
  const firstNew = st.nextId;
  const combo = isCombo(gems[a], gems[b]);
  st.mossHit = false;
  [gems[a], gems[b]] = [gems[b], gems[a]];
  const steps = [];
  if (combo) {
    steps.push(clearCombo(st, a, b));
    drop(st, steps);
    cascade(st, steps, 2, null);
  } else {
    cascade(st, steps, 1, { cells: [b, a], dir: Math.abs(a - b) === 1 ? 'h' : 'v' });
  }
  st.movesLeft--;
  st.used++;
  if (goalLeft(st).total > 0) {
    tick(st, steps, firstNew);
    if (!st.boom) spread(st, steps);
    schedule(st);
  }
  if (!result(st)) reshuffle(st, steps);
  return steps;
}

// Az időzített kövek eggyel kevesebbet mutatnak (az ebben a lépésben érkezettek még nem).
function tick(st, steps, firstNew) {
  const cells = [];
  st.gems.forEach((g, i) => {
    if (!g || !(g.t > 0) || g.id >= firstNew) return;
    g.t--;
    cells.push({ i, id: g.id, t: g.t });
    if (g.t <= 0) st.boom = true;
  });
  if (cells.length) steps.push({ type: 'tick', cells });
}

// Ha ebben a lépésben nem irtottak mohát, az egy szomszédos sima követ benő.
function spread(st, steps) {
  if (st.mossHit) return;
  const options = [];
  st.moss.forEach((m, i) => {
    if (!m) return;
    for (const j of around(st, i)) {
      const g = st.gems[j];
      if (st.mask[j] && g && g.k === NORMAL && !g.t && !st.lock[j]) options.push([i, j]);
    }
  });
  if (!options.length) return;
  const [from, to] = options[pick(st, options.length)];
  const id = st.gems[to].id;
  st.gems[to] = null;
  st.moss[to] = 1;
  steps.push({ type: 'spread', from, to, id });
}

// Mikor jön a következő kulcs és időzített kő.
function schedule(st) {
  if (st.keys) {
    st.keyDue++;
    const onBoard = st.gems.some((g) => g && g.k === KEY);
    const every = st.keys.every || 99;
    if (!st.pendKey && st.keysOut < st.keys.total && (!onBoard || st.keyDue >= every)) { st.pendKey++; st.keyDue = 0; }
  }
  if (st.timers && st.timers.every) {
    st.timerDue++;
    const count = st.gems.filter((g) => g && g.t > 0).length;
    if (st.timerDue >= st.timers.every && count + st.pendTimer < (st.timers.max || 3)) { st.pendTimer++; st.timerDue = 0; }
  }
}

// Ha nem maradt lehetséges lépés, a szabadon álló kövek összekeverednek.
// `asked`: a játékos kérte (segítség) – ilyenkor akkor is kever, ha volna lépés.
function reshuffle(st, steps, asked) {
  if (!asked && findMoves(st).length) return false;
  const cells = [];
  st.gems.forEach((g, i) => { if (g && g.k !== KEY && !st.lock[i]) cells.push(i); });
  if (asked && cells.length < 2) return false;
  const before = st.gems.slice();
  let ok = false;
  for (let tries = 0; tries < (asked ? 400 : 60) && !ok; tries++) {
    const list = cells.map((i) => st.gems[i]);
    for (let i = list.length - 1; i > 0; i--) {
      const j = pick(st, i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    cells.forEach((i, k) => { st.gems[i] = list[k]; });
    ok = !findRuns(st).length && findMoves(st).length > 0;
  }
  if (asked && !ok) {
    // Kért keverésnél nincs átszínezés: ha nem sikerült, minden marad a helyén.
    before.forEach((g, i) => { st.gems[i] = g; });
    return false;
  }
  // Ha keveréssel nem megy (túl kevés a megfelelő szín), a sima kövek új színt kapnak.
  for (let tries = 0; tries < 200 && !ok; tries++) {
    paint(st, true);
    ok = !findRuns(st).length && findMoves(st).length > 0;
  }
  if (!ok && !findMoves(st).length) st.stuck = true;
  const list = [];
  st.gems.forEach((g, i) => { if (g) list.push({ id: g.id, to: i, c: g.c, k: g.k }); });
  steps.push({ type: 'shuffle', gems: list, asked: Boolean(asked) });
  return true;
}

// ---------- Segítségek ----------
// Egyik sem fogyaszt lépést: közben nem telik az időzített kövek ideje, és a moha sem terjed.

export const MAX_PLUS = 9;   // egy pályán legfeljebb ennyi lépés kérhető segítségből

const live = (st) => !st.boom && !st.stuck && st.movesLeft > 0 && goalLeft(st).total > 0;

// Kalapács: egy találat a kiválasztott mezőre. A követ eltünteti (a különleges elsül, a láncolt kőről a lánc
// szakad le), a ládáról egy réteget vesz le, a mohát kiirtja. Kulcsra és üres mezőre nem használható.
export function useHammer(st, i) {
  if (!live(st) || !Number.isInteger(i) || !st.mask[i]) return null;
  const solid = st.block[i] || st.moss[i];
  const g = st.gems[i];
  if (!solid && (!g || g.k === KEY)) return null;
  const cleared = new Set();
  const damage = new Map();
  if (solid) damage.set(i, 1);
  else cleared.add(i);
  const steps = [resolve(st, cleared, new Set(), { damage })];
  drop(st, steps);
  cascade(st, steps, 1, null);
  if (!result(st)) reshuffle(st, steps);
  return steps;
}

// Keverés: a szabadon álló kövek új helyre kerülnek (a láncolt kövek és a kulcsok maradnak).
export function useShuffle(st) {
  if (!live(st)) return null;
  const steps = [];
  return reshuffle(st, steps, true) ? steps : null;
}

// Plusz lépések. Akkor is kérhető, ha épp elfogytak a lépések – lejárt időzített kő után már nem.
// Vissza: a lejátszandó lépések (többnyire üres lista), vagy null, ha nem adható.
export function addMoves(st, count) {
  if (st.boom || st.stuck || goalLeft(st).total === 0 || st.plus + count > MAX_PLUS) return null;
  st.movesLeft += count;
  st.plus += count;
  // Az utolsó lépés után a motor már nem nézte meg, maradt-e lehetséges lépés: itt pótolja.
  const steps = [];
  reshuffle(st, steps);
  return steps;
}

// ---------- Cél és eredmény ----------

const sum = (list) => list.reduce((a, b) => a + b, 0);

export const iceLeft = (st) => sum(st.ice);
export const cratesLeft = (st) => sum(st.block);
export const mossLeft = (st) => sum(st.moss);
export const keysLeft = (st) => (st.keys ? st.keys.total - st.keysDone : 0);

// Mennyi van még hátra a célokból (0 = kész), célonként is. Gyűjtésnél színenként is megadja.
export function goalLeft(st) {
  const parts = st.goals.map((goal) => {
    if (goal.type === 'score') return { type: 'score', left: Math.max(0, goal.target - st.score) };
    if (goal.type === 'ice') return { type: 'ice', left: iceLeft(st) };
    if (goal.type === 'crate') return { type: 'crate', left: cratesLeft(st) };
    if (goal.type === 'moss') return { type: 'moss', left: mossLeft(st) };
    if (goal.type === 'keys') return { type: 'keys', left: keysLeft(st) };
    const each = goal.want.map(([c, n]) => Math.max(0, n - st.collected[c]));
    return { type: 'collect', left: sum(each), each };
  });
  return { total: sum(parts.map((p) => p.left)), parts };
}

// 'won', 'lost', vagy null, ha még tart a pálya.
export function result(st) {
  if (goalLeft(st).total === 0) return 'won';
  if (st.boom || st.stuck) return 'lost';
  return st.movesLeft <= 0 ? 'lost' : null;
}

export function starsFor(level, score) {
  return Math.max(1, level.stars.filter((s) => score >= s).length);
}

// A pálya megnyerése után: minden megmaradt lépésből villám lesz, aztán a táblán lévő összes
// különleges kő elsül. Ez adja a jutalompontokat – aki kevesebb lépésből végez, többet kap.
export function finale(st) {
  const steps = [];
  const plain = [];
  st.gems.forEach((g, i) => { if (g && g.k === NORMAL && !st.lock[i]) plain.push(i); });
  const converted = [];
  while (st.movesLeft > 0 && plain.length) {
    const i = plain.splice(pick(st, plain.length), 1)[0];
    st.gems[i].k = random(st) < 0.5 ? LINE_H : LINE_V;
    converted.push({ i, id: st.gems[i].id, k: st.gems[i].k });
    st.movesLeft--;
  }
  st.movesLeft = 0;
  if (converted.length) steps.push({ type: 'convert', cells: converted });
  // Amíg van különleges kő a táblán, mind elsül (a láncreakciók újakat is létrehozhatnak).
  for (let round = 0; round < 12; round++) {
    const cleared = new Set();
    st.gems.forEach((g, i) => { if (g && isSpecial(g)) cleared.add(i); });
    if (!cleared.size) break;
    steps.push(resolve(st, cleared, new Set(), {}));
    drop(st, steps);
    cascade(st, steps, 2, null);
  }
  return steps;
}

// ---------- Mentés visszatöltése ----------

// Ellenőrzi a mentett állást, és csak akkor adja vissza, ha minden adata rendben van.
export function restoreGame(level, data) {
  try {
    const fresh = createGame(level, 1);
    const n = fresh.gems.length;
    if (!data || data.rows !== fresh.rows || data.cols !== fresh.cols) return null;
    const full = (x) => Array.isArray(x) && x.length === n;
    const whole = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
    if (!full(data.gems) || !full(data.ice)) return null;
    // Az akadályok előtti változat mentésében ezek a tömbök még nincsenek: az csak akadály nélküli pályán jó.
    const old = data.block === undefined;
    if (old && (fresh.block.some(Boolean) || fresh.moss.some(Boolean) || fresh.lock.some(Boolean) || fresh.keys || fresh.timers)) return null;
    if (!old && (!full(data.block) || !full(data.moss) || !full(data.lock))) return null;

    const ids = new Set();
    const gems = [];
    const ice = [];
    const block = [];
    const moss = [];
    const lock = [];
    for (let i = 0; i < n; i++) {
      const g = data.gems[i];
      const b = old ? 0 : data.block[i];
      const m = old ? 0 : data.moss[i];
      const l = old ? 0 : data.lock[i];
      if (!whole(b, fresh.block[i]) || !whole(m, fresh.mask[i]) || !whole(l, fresh.lock[i]) || (b && m)) return null;
      if (!whole(data.ice[i], fresh.ice[i])) return null;
      block.push(b); moss.push(m); lock.push(l); ice.push(data.ice[i]);
      if (!fresh.mask[i] || b || m) { if (g !== null) return null; gems.push(null); continue; }
      if (g === null) { if (l) return null; gems.push(null); continue; }
      if (!g || !Number.isInteger(g.id) || g.id < 1 || ids.has(g.id)) return null;
      if (![NORMAL, LINE_H, LINE_V, BOMB, PRISM, KEY, COMET].includes(g.k)) return null;
      if (g.k === PRISM || g.k === KEY ? g.c !== -1 : !(Number.isInteger(g.c) && g.c >= 0 && g.c < level.colors)) return null;
      if (g.k === KEY && !fresh.keys) return null;
      if (l && g.k !== NORMAL) return null;
      if (g.k === COMET && data.square !== true) return null;
      ids.add(g.id);
      const gem = { id: g.id, c: g.c, k: g.k };
      if (g.t !== undefined) {
        if (!fresh.timers || g.k === KEY || !Number.isInteger(g.t) || g.t < 1 || g.t > 99) return null;
        gem.t = g.t;
      }
      gems.push(gem);
    }
    const plus = data.plus === undefined ? 0 : data.plus;
    // A négyzetes egyezés előtti mentés a régi szabályokkal folytatódik (négyzet nélkül, a régi lépéskerettel):
    // így a frissítés miatt senki nem veszít el egy félbehagyott pályát.
    const legacy = data.square !== true;
    if (!whole(plus, MAX_PLUS) || !whole(data.score, 1e9) || !whole(data.movesLeft, legacy ? 99 : level.moves + plus) || !whole(data.used, 1e6)) return null;
    if (!whole(data.nextId, 1e9) || !whole(data.seed, 0xffffffff)) return null;
    if (!Array.isArray(data.collected) || data.collected.length !== 6 || !data.collected.every((x) => whole(x, 1e7))) return null;
    const total = fresh.keys ? fresh.keys.total : 0;
    const count = (x, max) => (x === undefined ? 0 : whole(x, max) ? x : -1);
    const extra = {
      keysOut: count(data.keysOut, total), keysDone: count(data.keysDone, total),
      keyDue: count(data.keyDue, 1e6), timerDue: count(data.timerDue, 1e6),
      pendKey: count(data.pendKey, total), pendTimer: count(data.pendTimer, 99),
    };
    if (Object.values(extra).some((x) => x < 0) || extra.keysDone > extra.keysOut) return null;
    const st = {
      ...fresh, ...extra, gems, ice, block, moss, lock,
      score: data.score, movesLeft: data.movesLeft, used: data.used, seed: data.seed, collected: data.collected.slice(),
      mossHit: false, boom: false, stuck: false, plus, square: legacy ? false : fresh.square,
    };
    st.nextId = Math.max(data.nextId, ...ids) + 1;
    if (findRuns(st).length || result(st) || !findMoves(st).length) return null;
    return st;
  } catch {
    return null;
  }
}

// ---------- Tipp és gépi játékos ----------

function clone(st) {
  return {
    ...st,
    ice: st.ice.slice(), block: st.block.slice(), moss: st.moss.slice(), lock: st.lock.slice(),
    collected: st.collected.slice(), gems: st.gems.map((g) => (g ? { ...g } : null)),
  };
}

// Mennyi munka van még hátra (kisebb = jobb): a célok, a kulcsok távolsága az aljától, a moha
// és a lejáróban lévő időzített kövek együtt.
function burden(st) {
  let x = 0;
  for (const p of goalLeft(st).parts) {
    if (p.type === 'score') continue;
    x += p.type === 'keys' ? p.left * 14 : p.type === 'moss' ? p.left * 2 : p.left;
  }
  x += mossLeft(st) * 3;
  st.gems.forEach((g, i) => {
    if (!g) return;
    if (g.k === KEY) x += st.rows - 1 - Math.floor(i / st.cols);
    else if (g.t > 0) x += g.t >= 12 ? 0.5 : ((12 - g.t) ** 2) / 4;
  });
  if (st.boom) x += 1000;
  return x;
}

// Mennyit ér egy lépés: kipróbálja egy másolaton. A cél felé haladás többet nyom, mint a pont.
// A másolat más véletlennel pótol, így a „jövőbe látás” nem segít.
function rate(st, move, before) {
  const copy = clone(st);
  copy.seed = (copy.seed ^ 0x5bd1e995) >>> 0;
  applyMove(copy, move.a, move.b);
  return (before - burden(copy)) * 150 + (copy.score - st.score);
}

export function bestMove(st) {
  const before = burden(st);
  let best = null;
  let bestValue = -Infinity;
  for (const move of findMoves(st)) {
    const value = rate(st, move, before);
    if (value > bestValue) { bestValue = value; best = move; }
  }
  return best;
}

// ---------- Tipp ----------
// A pályák bemérése a fenti, egyszerűbb bestMove-val megy (ahhoz igazodik minden lépéskeret), ezért azon nem szabad
// változtatni. A tipp ennél okosabb: számol a táblán maradó különleges kövekkel, és minden lépést többféle
// utánpótlással próbál ki. Mérve: a 46–60. pályák közül hatot a bestMove kb. 54%-ban nyer meg, ez kb. 80%-ban.
// A két lépéses előrenézés ehhez képest nem hozott mérhető javulást, viszont háromszor lassabb volt.

const HINT_TRIES = 12;

// Mennyit ér egy táblán maradó különleges kő, a célhoz hiányzó munkában mérve. Két szomszédos együtt többet ér.
const WORTH = { [LINE_H]: 3, [LINE_V]: 3, [BOMB]: 3.75, [COMET]: 3, [PRISM]: 7.5 };

function potential(st) {
  let x = 0;
  st.gems.forEach((g, i) => {
    if (!g || !WORTH[g.k]) return;
    x += WORTH[g.k];
    const right = (i + 1) % st.cols ? st.gems[i + 1] : null;
    const down = st.gems[i + st.cols];
    if (right && WORTH[right.k]) x += 2.25;
    if (down && WORTH[down.k]) x += 2.25;
  });
  return x * Math.min(1, st.movesLeft / 3);   // a végén már nincs idő elsütni őket
}

function worth(st) {
  const end = result(st);
  if (end === 'won') return 1e6 + st.movesLeft * 1000 + st.score;
  if (end === 'lost') return -1e6 - burden(st) * 150;
  return (potential(st) - burden(st)) * 150 + st.score;
}

export function hintMove(st) {
  let best = null;
  let bestValue = -Infinity;
  for (const move of findMoves(st)) {
    let value = 0;
    for (let k = 1; k <= HINT_TRIES; k++) {
      // Mindegyik próba más véletlennel pótol; a valódi folytatást egyik sem látja.
      const copy = clone(st);
      copy.seed = (copy.seed ^ Math.imul(k, 0x5bd1e995)) >>> 0;
      applyMove(copy, move.a, move.b);
      value += worth(copy);
    }
    if (value > bestValue) { bestValue = value; best = move; }
  }
  return best;
}

// Gépi játékos a pályák nehézségének beméréséhez. `skill`: a lépések ekkora részénél választja a legjobbat,
// különben találomra lép (egy figyelmes, de nem tökéletes embert utánoz). `free`: a cél elérése után is játszik tovább.
// `stream`: 0 = a kezdőálláshoz tartozó utánpótlás; más szám = ugyanaz a tábla, de más kövek esnek be.
export function autoPlay(level, seed, skill, free, stream = 0) {
  const st = createGame(level, seed);
  const dice = { seed: (seed ^ 0x2545f491) >>> 0 };
  if (stream) {
    st.seed = (st.seed ^ Math.imul(stream, 0x2c1b3c6d)) >>> 0;
    dice.seed = (dice.seed ^ Math.imul(stream, 0x297a2d39)) >>> 0;
  }
  let done = null;
  let needed = null;      // hány lépésből lett meg a cél
  while (st.movesLeft > 0) {
    const move = random(dice) < skill ? bestMove(st) : (() => { const all = findMoves(st); return all[pick(dice, all.length)]; })();
    if (!move) break;
    applyMove(st, move.a, move.b);
    done = result(st);
    if (done === 'won' && needed === null) needed = st.used;
    if (done === 'lost' || (done && !free)) break;
  }
  const scoreAtEnd = st.score;
  if (done === 'won' && !free) finale(st);
  return { won: needed !== null, needed, used: st.used, score: st.score, raw: scoreAtEnd };
}
