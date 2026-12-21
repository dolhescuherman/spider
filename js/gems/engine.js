// Ékkövek – a hármas-egyezős játék szabálymotorja. Nem nyúl a képernyőhöz: csak az állást számolja,
// és minden lépésről leírást ad (mi tűnt el, mi esett le), amit a képernyő lejátszik.
//
// Az állás sima adat (számok és tömbök), így egy az egyben menthető. A mezők sorfolytonosan számozódnak.
// Egy kő: { id, c, k } – c a szín (0–5, a prizmánál -1), k a fajta.

export const NORMAL = 0;
export const LINE_H = 1;   // egy egész sort töröl
export const LINE_V = 2;   // egy egész oszlopot töröl
export const BOMB = 3;     // a körülötte lévő 3×3 mezőt törli
export const PRISM = 4;    // egy szín összes kövét törli

export const POINTS = 20;  // egy eltüntetett kő alapértéke; láncreakcióban szorzódik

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

// A pálya térképe soronként egy szöveg: '.' mező, '_' lyuk, 'i' egy réteg jég, 'I' két réteg jég.
export function levelMap(level) {
  return level.map || Array.from({ length: level.rows || 8 }, () => '.'.repeat(level.cols || 8));
}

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
    gems: [],
    score: 0,
    movesLeft: level.moves,
    used: 0,
    collected: [0, 0, 0, 0, 0, 0],
    goal: level.goal,
  };
  for (const line of map) {
    for (const ch of line) {
      st.mask.push(ch === '_' ? 0 : 1);
      st.ice.push(ch === 'i' ? 1 : ch === 'I' ? 2 : 0);
      st.gems.push(null);
    }
  }
  // Induláskor nincs kész egyezés, de van legalább egy lehetséges lépés.
  do { paint(st, false); } while (findRuns(st).length || !findMoves(st).length);
  return st;
}

// Színt ad a mezőknek úgy, hogy sehol ne jöjjön létre hármas. `keep`: a különleges kövek maradnak, ahol vannak.
function paint(st, keep) {
  const { cols, gems } = st;
  const colorAt = (i) => (i >= 0 && gems[i] ? gems[i].c : -2);
  for (let i = 0; i < gems.length; i++) {
    if (!st.mask[i]) continue;
    if (keep && gems[i] && gems[i].k !== NORMAL) continue;
    const col = i % cols;
    let c;
    for (let tries = 0; tries < 40; tries++) {
      c = pick(st, st.colors);
      const left = col >= 2 && colorAt(i - 1) === c && colorAt(i - 2) === c;
      const up = colorAt(i - cols) === c && colorAt(i - 2 * cols) === c;
      if (!left && !up) break;
    }
    if (keep && gems[i]) gems[i].c = c;
    else gems[i] = { id: st.nextId++, c, k: NORMAL };
  }
}

// ---------- Egyezések ----------

// Minden legalább három hosszú, azonos színű sor és oszlop.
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

const longestRun = (group) => group.runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));

// Az egyezés alakja dönti el, marad-e utána különleges kő:
// 5 egy sorban → prizma, L vagy T alak → bomba, 4 egy sorban → villám.
function planSpecial(group, swap) {
  const longest = longestRun(group);
  const hasH = group.runs.some((r) => r.dir === 'h');
  const hasV = group.runs.some((r) => r.dir === 'v');
  let kind = NORMAL;
  if (longest.cells.length >= 5) kind = PRISM;
  else if (hasH && hasV) kind = BOMB;
  else if (longest.cells.length === 4) kind = LINE_H;
  if (kind === NORMAL) return null;

  // A különleges kő oda kerül, ahová a játékos húzta a követ; láncreakciónál a sor közepére.
  let at = -1;
  if (swap) for (const p of swap.cells) if (group.cells.has(p)) { at = p; break; }
  const byPlayer = at >= 0;
  if (at < 0 && kind === BOMB) {
    const h = group.runs.find((r) => r.dir === 'h');
    const v = group.runs.find((r) => r.dir === 'v' && r.cells.some((i) => h.cells.includes(i)));
    if (v) at = v.cells.find((i) => h.cells.includes(i));
  }
  if (at < 0) at = longest.cells[Math.floor(longest.cells.length / 2)];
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

// Végrehajt egy törlést: a kijelölt mezőkön lévő különleges kövek is elsülnek, és amit elérnek, az is törlődik.
// `done`: azok a mezők, amelyek különleges kövét már máshol elszámoltuk.
function resolve(st, cleared, done, pops, effects, makes, combo) {
  const { rows, cols, gems, mask } = st;
  const queue = [];
  for (const i of cleared) if (gems[i].k !== NORMAL && !done.has(i)) queue.push(i);

  let hits;
  const add = (i) => {
    if (!mask[i] || !gems[i] || cleared.has(i)) return;
    cleared.add(i);
    hits++;
    if (gems[i].k !== NORMAL) queue.push(i);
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
    }
    if (hits) pops.push({ i, n: hits, c: -1 });
  }

  const per = POINTS * combo;
  const step = { type: 'clear', cells: [], made: [], effects, pops: [], ice: [], got: [0, 0, 0, 0, 0, 0], combo, gain: cleared.size * per };
  for (const i of cleared) {
    const g = gems[i];
    step.cells.push({ i, id: g.id });
    if (g.c >= 0) { st.collected[g.c]++; step.got[g.c]++; }
    gems[i] = null;
    if (st.ice[i] > 0) { st.ice[i]--; step.ice.push({ i, left: st.ice[i] }); }
  }
  st.score += step.gain;
  step.pops = pops.map((p) => ({ i: p.i, pts: p.n * per, c: p.c }));
  for (const m of makes) {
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
    const make = planSpecial(group, swap);
    if (make) makes.push(make);
  }
  return resolve(st, cleared, new Set(), pops, [], makes, combo);
}

const isLine = (g) => g.k === LINE_H || g.k === LINE_V;

// Két különleges kő (vagy egy prizma és bármi) cseréje: egyezés nélkül is lépés, és nagyobbat szól.
// A csere már megtörtént: `b` az a mező, ahová a játékos a követ húzta.
function clearCombo(st, a, b) {
  const { rows, cols, gems, mask } = st;
  const moved = gems[b];
  const other = gems[a];
  const cleared = new Set([a, b]);
  const done = new Set([a, b]);
  const effects = [];
  const r = Math.floor(b / cols);
  const c = b % cols;
  const take = (i) => { if (mask[i] && gems[i]) cleared.add(i); };
  const row = (y) => { if (y < 0 || y >= rows) return; for (let x = 0; x < cols; x++) take(y * cols + x); effects.push({ t: 'row', i: y * cols + c }); };
  const col = (x) => { if (x < 0 || x >= cols) return; for (let y = 0; y < rows; y++) take(y * cols + x); effects.push({ t: 'col', i: r * cols + x }); };

  if (moved.k === PRISM && other.k === PRISM) {
    // Két prizma: az egész tábla.
    gems.forEach((g, i) => { if (g) { cleared.add(i); done.add(i); } });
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
      if (partner.k !== NORMAL && g.k === NORMAL) g.k = isLine(partner) ? (random(st) < 0.5 ? LINE_H : LINE_V) : BOMB;
    });
    effects.push({ t: 'prism', i: prismCell, targets });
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
  return resolve(st, cleared, done, [{ i: b, n: cleared.size, c: -1 }], effects, [], 1);
}

// ---------- Leesés és feltöltés ----------

// Oszloponként a kövek lecsúsznak az üres mezőkre (a lyukakon átesnek), felülről újak érkeznek.
function fall(st) {
  const { rows, cols, gems, mask } = st;
  const step = { type: 'fall', moves: [], spawns: [] };
  for (let c = 0; c < cols; c++) {
    const cells = [];
    for (let r = rows - 1; r >= 0; r--) if (mask[r * cols + c]) cells.push(r * cols + c);
    let write = 0;
    for (let read = 0; read < cells.length; read++) {
      const g = gems[cells[read]];
      if (!g) continue;
      if (read !== write) {
        gems[cells[write]] = g;
        gems[cells[read]] = null;
        step.moves.push({ id: g.id, from: cells[read], to: cells[write] });
      }
      write++;
    }
    for (let k = write; k < cells.length; k++) {
      const g = { id: st.nextId++, c: pick(st, st.colors), k: NORMAL };
      gems[cells[k]] = g;
      step.spawns.push({ id: g.id, c: g.c, k: g.k, to: cells[k], n: k - write });
    }
  }
  return step;
}

// Láncreakció: amíg a leesés után új egyezés áll elő, újra törlünk, egyre nagyobb szorzóval.
function cascade(st, steps, combo, swap) {
  for (;;) {
    const runs = findRuns(st);
    if (!runs.length) return;
    steps.push(clearRuns(st, runs, combo, swap), fall(st));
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

const isCombo = (x, y) => x.k === PRISM || y.k === PRISM || (x.k !== NORMAL && y.k !== NORMAL);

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
  return n >= 3;
}

function legal(st, a, b) {
  const { gems } = st;
  if (!gems[a] || !gems[b]) return false;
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
  if (st.movesLeft <= 0 || !neighbours(st, a, b) || !legal(st, a, b)) return null;
  const { gems } = st;
  const combo = isCombo(gems[a], gems[b]);
  [gems[a], gems[b]] = [gems[b], gems[a]];
  const steps = [];
  if (combo) {
    steps.push(clearCombo(st, a, b), fall(st));
    cascade(st, steps, 2, null);
  } else {
    cascade(st, steps, 1, { cells: [b, a], dir: Math.abs(a - b) === 1 ? 'h' : 'v' });
  }
  st.movesLeft--;
  st.used++;
  if (!result(st)) reshuffle(st, steps);
  return steps;
}

// Ha nem maradt lehetséges lépés, a kövek összekeverednek.
function reshuffle(st, steps) {
  if (findMoves(st).length) return;
  const cells = [];
  st.gems.forEach((g, i) => { if (g) cells.push(i); });
  let ok = false;
  for (let tries = 0; tries < 60 && !ok; tries++) {
    const list = cells.map((i) => st.gems[i]);
    for (let i = list.length - 1; i > 0; i--) {
      const j = pick(st, i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    cells.forEach((i, k) => { st.gems[i] = list[k]; });
    ok = !findRuns(st).length && findMoves(st).length > 0;
  }
  // Ha keveréssel nem megy (túl kevés a megfelelő szín), a sima kövek új színt kapnak.
  for (let tries = 0; tries < 200 && !ok; tries++) {
    paint(st, true);
    ok = !findRuns(st).length && findMoves(st).length > 0;
  }
  steps.push({ type: 'shuffle', gems: cells.map((i) => ({ id: st.gems[i].id, to: i, c: st.gems[i].c, k: st.gems[i].k })) });
}

// ---------- Cél és eredmény ----------

export function iceLeft(st) {
  let n = 0;
  for (const layers of st.ice) n += layers;
  return n;
}

// Mennyi van még hátra a célból (0 = kész). Gyűjtésnél színenként is megadja.
export function goalLeft(st) {
  const goal = st.goal;
  if (goal.type === 'score') return { total: Math.max(0, goal.target - st.score) };
  if (goal.type === 'ice') return { total: iceLeft(st) };
  const each = goal.want.map(([c, n]) => Math.max(0, n - st.collected[c]));
  return { total: each.reduce((a, b) => a + b, 0), each };
}

// 'won', 'lost', vagy null, ha még tart a pálya.
export function result(st) {
  if (goalLeft(st).total === 0) return 'won';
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
  st.gems.forEach((g, i) => { if (g && g.k === NORMAL) plain.push(i); });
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
    st.gems.forEach((g, i) => { if (g && g.k !== NORMAL) cleared.add(i); });
    if (!cleared.size) break;
    steps.push(resolve(st, cleared, new Set(), [], [], [], 1), fall(st));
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
    if (!Array.isArray(data.gems) || data.gems.length !== n || !Array.isArray(data.ice) || data.ice.length !== n) return null;
    const ids = new Set();
    const gems = [];
    const ice = [];
    for (let i = 0; i < n; i++) {
      const g = data.gems[i];
      if (!fresh.mask[i]) { if (g !== null) return null; gems.push(null); ice.push(0); continue; }
      if (!g || !Number.isInteger(g.id) || g.id < 1 || ids.has(g.id)) return null;
      if (![NORMAL, LINE_H, LINE_V, BOMB, PRISM].includes(g.k)) return null;
      if (g.k === PRISM ? g.c !== -1 : !(Number.isInteger(g.c) && g.c >= 0 && g.c < level.colors)) return null;
      ids.add(g.id);
      gems.push({ id: g.id, c: g.c, k: g.k });
      const layers = data.ice[i];
      if (!Number.isInteger(layers) || layers < 0 || layers > fresh.ice[i]) return null;
      ice.push(layers);
    }
    const whole = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
    if (!whole(data.score, 1e9) || !whole(data.movesLeft, level.moves) || !whole(data.used, 1e6)) return null;
    if (!whole(data.nextId, 1e9) || !whole(data.seed, 0xffffffff)) return null;
    if (!Array.isArray(data.collected) || data.collected.length !== 6 || !data.collected.every((x) => whole(x, 1e7))) return null;
    const st = { ...fresh, gems, ice, score: data.score, movesLeft: data.movesLeft, used: data.used, seed: data.seed, collected: data.collected.slice() };
    st.nextId = Math.max(data.nextId, ...ids) + 1;
    if (findRuns(st).length || result(st)) return null;
    return st;
  } catch {
    return null;
  }
}

// ---------- Tipp és gépi játékos ----------

function clone(st) {
  return { ...st, ice: st.ice.slice(), collected: st.collected.slice(), gems: st.gems.map((g) => (g ? { ...g } : null)) };
}

// Mennyit ér egy lépés: kipróbálja egy másolaton. A cél felé haladás többet nyom, mint a pont.
// A másolat más véletlennel pótol, így a „jövőbe látás” nem segít.
function rate(st, move) {
  const copy = clone(st);
  copy.seed = (copy.seed ^ 0x5bd1e995) >>> 0;
  const before = goalLeft(copy).total;
  applyMove(copy, move.a, move.b);
  const progress = st.goal.type === 'score' ? 0 : before - goalLeft(copy).total;
  return progress * 150 + (copy.score - st.score);
}

export function bestMove(st) {
  let best = null;
  let bestValue = -1;
  for (const move of findMoves(st)) {
    const value = rate(st, move);
    if (value > bestValue) { bestValue = value; best = move; }
  }
  return best;
}

// Gépi játékos a pályák nehézségének beméréséhez. `skill`: a lépések ekkora részénél választja a legjobbat,
// különben találomra lép (egy figyelmes, de nem tökéletes embert utánoz). `free`: a cél elérése után is játszik tovább.
export function autoPlay(level, seed, skill, free) {
  const st = createGame(level, seed);
  const dice = { seed: (seed ^ 0x2545f491) >>> 0 };
  let done = null;
  let needed = null;      // hány lépésből lett meg a cél
  while (st.movesLeft > 0) {
    const move = random(dice) < skill ? bestMove(st) : (() => { const all = findMoves(st); return all[pick(dice, all.length)]; })();
    if (!move) break;
    applyMove(st, move.a, move.b);
    done = result(st);
    if (done === 'won' && needed === null) needed = st.used;
    if (done && !free) break;
  }
  const scoreAtEnd = st.score;
  if (done === 'won' && !free) finale(st);
  return { won: needed !== null, needed, used: st.used, score: st.score, raw: scoreAtEnd };
}
