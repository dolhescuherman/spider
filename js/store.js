// Adattárolás. Minden a telefonon marad (localStorage), az app semmit nem küld el.

const KEY = 'pasziansz.v1';

export const GAMES = ['klondike', 'spider', 'freecell', 'pyramid', 'tripeaks'];
// A főmenü csempéi: mind kedvencnek jelölhető.
export const MENU = [...GAMES, 'chess', 'gems', 'cats'];
export const LEVEL_IDS = ['easy', 'medium', 'hard'];

function defaults() {
  return {
    v: 1,
    settings: {
      name: '',
      lang: 'hu',         // hu | en
      table: 'green',     // green | blue | red | dark
      back: 'blue',       // blue | red | green | gold
      bigCards: false,
      leftHanded: false,
      anim: 'normal',     // off | fast | normal
      sound: true,
      silentToo: false,   // iPhone: némított telefonon is szóljon
      vibrate: true,
      showTimer: true,
      showScore: true,
      // Játékonként a választott nehézségi fokozat: easy | medium | hard
      games: {
        klondike: { level: 'easy' },
        spider: { level: 'easy' },
        freecell: { level: 'easy' },
        pyramid: { level: 'easy' },
        tripeaks: { level: 'easy' },
      },
    },
    favorites: [],
    lastGame: null,
    hints: {},
    saves: {},
    stats: {},
    // Sakk: a legutóbbi választások, a félbehagyott parti, és szintenként a győzelem / döntetlen / vereség.
    chess: {
      opts: { mode: 'ai', level: 'easy', color: 'w', autoFlip: false },
      save: null,
      stats: {},
    },
    // Race for the Cats: a legutóbbi választások, a félbehagyott parti és szintenként az eredmények.
    cats: { opts: { level: 'medium', picks: 2, goals: true }, save: null, stats: {} },
    // Ékkövek: pályánként a legjobb eredmény (csillagok, pontszám) és a félbehagyott pálya.
    gems: {
      levels: {}, save: null, saveDaily: null, gen: {}, adj: 0, fails: { n: 0, count: 0 },
      tries: {}, open: 0, streak: { now: 0, best: 0 },
      daily: { days: {}, now: 0, best: 0, last: 0, gen: null },
      boost: { hammer: 1, shuffle: 1, moves: 1 }, chest: 0, comet: false,
    },
  };
}

export function emptyChessStats() {
  return { won: 0, drawn: 0, lost: 0 };
}

export function emptyStats() {
  return {
    played: 0, won: 0,
    streak: 0, bestStreak: 0,
    bestTime: null, bestTimeDate: null,
    bestMoves: null, bestMovesDate: null,
    bestScore: null, bestScoreDate: null,
  };
}

function isObj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }

const MAX_LEVEL = 99999;   // az Ékkövek pályaszámának felső határa (a végtelen mód miatt bőven mérve)
const DAILY_N = 1000000;    // ettől a számtól a pálya napi pálya (ugyanaz, mint az endless.js DAILY_BASE értéke)
const GEN_KEEP = 240;      // ennyi legyártott pálya adata marad eltárolva
const DAYS_KEEP = 120;     // ennyi nap napi eredménye marad meg

// A betöltött adatot ráolvasztja az alapértékekre, így egy régebbi mentésből hiányzó mező sem okoz hibát.
function merge(base, extra) {
  if (!isObj(extra)) return base;
  for (const k of Object.keys(extra)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    if (isObj(base[k])) merge(base[k], extra[k]);   // ha itt nem objektum jön (sérült mentés), marad az alapérték
    else if (extra[k] !== undefined) base[k] = extra[k];
  }
  return base;
}

function clean(data) {
  const d = merge(defaults(), data);
  d.v = 1;
  d.favorites = Array.isArray(d.favorites) ? [...new Set(d.favorites)].filter((g) => MENU.includes(g)) : [];
  if (!GAMES.includes(d.lastGame)) d.lastGame = null;
  d.settings.name = String(d.settings.name || '').slice(0, 24);
  d.settings.lang = d.settings.lang === 'en' ? 'en' : 'hu';
  for (const g of GAMES) {
    const level = d.settings.games[g] && d.settings.games[g].level;
    d.settings.games[g] = { level: LEVEL_IDS.includes(level) ? level : 'easy' };
  }
  // A statisztika játékonként és fokozatonként külön van. A fokozatok előtti (régi) adat a Könnyűhöz kerül.
  for (const g of Object.keys(d.stats)) {
    if (!GAMES.includes(g) || !isObj(d.stats[g])) { delete d.stats[g]; continue; }
    const old = d.stats[g];
    const byLevel = typeof old.played === 'number' ? { easy: old } : old;
    d.stats[g] = {};
    for (const level of LEVEL_IDS) {
      if (!isObj(byLevel[level])) continue;
      const st = merge(emptyStats(), byLevel[level]);
      // A 0.14.1 előtti hibából maradt hamis rekordok: 0 lépéses vagy 0:00-s győzelem, és feladott Spider pontja.
      if (st.bestMoves === 0) { st.bestMoves = null; st.bestMovesDate = null; }
      if (st.bestTime === 0) { st.bestTime = null; st.bestTimeDate = null; }
      if (g === 'spider' && !st.won) { st.bestScore = null; st.bestScoreDate = null; }
      d.stats[g][level] = st;
    }
  }
  for (const g of Object.keys(d.saves)) if (!GAMES.includes(g)) delete d.saves[g];

  const c = isObj(d.chess) ? d.chess : {};
  const o = isObj(c.opts) ? c.opts : {};
  const chessStats = {};
  for (const level of LEVEL_IDS) {
    const x = isObj(c.stats) && isObj(c.stats[level]) ? c.stats[level] : null;
    if (x) chessStats[level] = { won: Number(x.won) || 0, drawn: Number(x.drawn) || 0, lost: Number(x.lost) || 0 };
  }
  d.chess = {
    opts: {
      mode: o.mode === 'two' ? 'two' : 'ai',
      level: LEVEL_IDS.includes(o.level) ? o.level : 'easy',
      color: ['w', 'b', 'random'].includes(o.color) ? o.color : 'w',
      autoFlip: Boolean(o.autoFlip),
    },
    save: isObj(c.save) && Array.isArray(c.save.moves) ? c.save : null,
    stats: chessStats,
  };

  const ct = isObj(d.cats) ? d.cats : {};
  const cto = isObj(ct.opts) ? ct.opts : {};
  const catsStats = {};
  for (const level of LEVEL_IDS) {
    const x = isObj(ct.stats) && isObj(ct.stats[level]) ? ct.stats[level] : null;
    if (x) catsStats[level] = { won: Number(x.won) || 0, drawn: Number(x.drawn) || 0, lost: Number(x.lost) || 0 };
  }
  d.cats = {
    opts: { level: LEVEL_IDS.includes(cto.level) ? cto.level : 'medium', picks: cto.picks === 1 ? 1 : 2, goals: cto.goals !== false },
    save: isObj(ct.save) && isObj(ct.save.st) ? ct.save : null,
    stats: catsStats,
  };

  const gm = isObj(d.gems) ? d.gems : {};
  const gemLevels = {};
  for (const key of Object.keys(isObj(gm.levels) ? gm.levels : {})) {
    const n = Number(key);
    const x = gm.levels[key];
    if (!Number.isInteger(n) || n < 1 || n > MAX_LEVEL || !isObj(x)) continue;
    gemLevels[n] = {
      stars: Math.min(3, Math.max(1, Math.round(Number(x.stars)) || 1)),
      best: Math.max(0, Math.round(Number(x.best)) || 0),
    };
  }
  // A végtelen mód legyártott pályái (lépéskeret, csillaghatárok, kezdőállások) és a nehézség igazítása.
  const gen = {};
  for (const key of Object.keys(isObj(gm.gen) ? gm.gen : {}).slice(-GEN_KEEP)) {
    const n = Number(key);
    if (Number.isInteger(n) && n >= 1 && n <= MAX_LEVEL && isObj(gm.gen[key])) gen[n] = gm.gen[key];
  }
  const fails = isObj(gm.fails) ? gm.fails : {};
  const whole = (x) => Math.min(9999999, Math.max(0, Math.round(Number(x)) || 0));
  // Próbálkozások pályánként: [összes, ebből nyert].
  const tries = {};
  for (const key of Object.keys(isObj(gm.tries) ? gm.tries : {})) {
    const n = Number(key);
    const x = gm.tries[key];
    if (Number.isInteger(n) && n >= 1 && n <= MAX_LEVEL && Array.isArray(x)) tries[n] = [whole(x[0]), Math.min(whole(x[0]), whole(x[1]))];
  }
  // Napi pálya: naponként az eredmény (a nap sorszáma szerint), a napi sorozat és a mai pálya adatai.
  const dl = isObj(gm.daily) ? gm.daily : {};
  const days = {};
  for (const key of Object.keys(isObj(dl.days) ? dl.days : {}).slice(-DAYS_KEEP)) {
    const day = Number(key);
    const x = dl.days[key];
    if (!Number.isInteger(day) || day < 1 || !isObj(x)) continue;
    days[day] = { stars: Math.min(3, Math.max(1, Math.round(Number(x.stars)) || 1)), best: whole(x.best) };
  }
  // Külön helye van a félbehagyott rendes és a napi pályának (a 0.14.1-ig közös volt), hogy ne írják felül egymást.
  const kept = [gm.saveDaily, gm.save].filter((x) => isObj(x) && Number.isInteger(x.n) && isObj(x.st));
  d.gems = {
    levels: gemLevels,
    save: kept.find((x) => x.n < DAILY_N) || null,
    saveDaily: kept.find((x) => x.n >= DAILY_N) || null,
    gen,
    adj: Math.min(0.25, Math.max(-0.25, Number(gm.adj) || 0)),
    fails: { n: Number.isInteger(fails.n) ? fails.n : 0, count: Math.min(99, Math.max(0, Math.round(Number(fails.count)) || 0)) },
    tries,
    open: Number.isInteger(gm.open) && gm.open > 0 ? gm.open : 0,
    streak: { now: whole(isObj(gm.streak) && gm.streak.now), best: whole(isObj(gm.streak) && gm.streak.best) },
    daily: {
      days,
      now: whole(dl.now),
      best: whole(dl.best),
      last: whole(dl.last),
      gen: isObj(dl.gen) && Number.isInteger(dl.gen.day) && isObj(dl.gen.data) ? { day: dl.gen.day, data: dl.gen.data } : null,
    },
    // Segítségek készlete (aki még nem kapott, mindegyikből eggyel indul), és a már kinyitott csillagládák száma.
    boost: isObj(gm.boost)
      ? { hammer: Math.min(99, whole(gm.boost.hammer)), shuffle: Math.min(99, whole(gm.boost.shuffle)), moves: Math.min(99, whole(gm.boost.moves)) }
      : { hammer: 1, shuffle: 1, moves: 1 },
    chest: whole(gm.chest),
    comet: gm.comet === true,   // csinált-e már üstököst (addig a pálya elején szól róla)
  };
  return d;
}

let state = defaults();
let storageOk = true;
const listeners = new Set();

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? clean(JSON.parse(raw)) : defaults();
  } catch {
    state = defaults();
  }
  return state;
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    storageOk = true;
  } catch {
    storageOk = false;
  }
  for (const fn of listeners) fn(state);
}

// Ha az app két lapon is nyitva van, a másik lap mentését átvesszük, hogy ne írják felül egymást.
window.addEventListener('storage', (event) => {
  if (event.key !== KEY || !event.newValue) return;
  try { state = clean(JSON.parse(event.newValue)); } catch { return; }
  for (const fn of listeners) fn(state);
});

export function get() { return state; }
export function canStore() { return storageOk; }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// ---------- Beállítások ----------

export function setSetting(key, value) {
  state.settings[key] = value;
  persist();
}

export function gameLevel(game) {
  const level = state.settings.games[game] && state.settings.games[game].level;
  return LEVEL_IDS.includes(level) ? level : 'easy';
}

export function setGameLevel(game, level) {
  if (!LEVEL_IDS.includes(level)) return;
  state.settings.games[game] = { level };
  persist();
}

export function dismissHint(id) {
  state.hints[id] = true;
  persist();
}

// ---------- Kedvencek ----------

export function isFavorite(game) { return state.favorites.includes(game); }

export function toggleFavorite(game) {
  state.favorites = isFavorite(game)
    ? state.favorites.filter((g) => g !== game)
    : [...state.favorites, game];
  persist();
}

// ---------- Félbehagyott partik ----------

export function getSave(game) { return state.saves[game] || null; }

export function putSave(game, data) {
  state.saves[game] = data;
  state.lastGame = game;
  persist();
}

export function clearSave(game) {
  delete state.saves[game];
  persist();
}

// ---------- Pontok, rekordok, statisztika ----------

export function statsFor(game, level) {
  return (state.stats[game] && state.stats[game][level]) || emptyStats();
}

// A mai nap a telefon saját ideje szerint, ÉÉÉÉ-HH-NN alakban.
export function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Egy befejezett parti rögzítése a saját fokozatán. Visszaadja, mely rekordok dőltek meg.
export function recordResult(game, level, { won, time, moves, score }) {
  if (!LEVEL_IDS.includes(level)) level = 'easy';
  const s = { ...statsFor(game, level) };
  const records = [];
  s.played += 1;
  if (won) {
    s.won += 1;
    s.streak += 1;
    if (s.streak > s.bestStreak) s.bestStreak = s.streak;
    if (Number.isFinite(time) && (s.bestTime === null || time < s.bestTime)) {
      s.bestTime = time; s.bestTimeDate = today(); records.push('time');
    }
    if (Number.isFinite(moves) && (s.bestMoves === null || moves < s.bestMoves)) {
      s.bestMoves = moves; s.bestMovesDate = today(); records.push('moves');
    }
  } else {
    s.streak = 0;
  }
  if (Number.isFinite(score) && (s.bestScore === null || score > s.bestScore)) {
    s.bestScore = score; s.bestScoreDate = today(); records.push('score');
  }
  state.stats[game] = { ...state.stats[game], [level]: s };
  persist();
  return records;
}

export function resetStats() {
  state.stats = {};
  state.chess.stats = {};
  state.cats.stats = {};
  persist();
}

// ---------- Sakk ----------

export function chessOpts() { return state.chess.opts; }

export function setChessOpts(opts) {
  state.chess.opts = { ...state.chess.opts, ...opts };
  persist();
}

export function getChessSave() { return state.chess.save; }

export function putChessSave(data) {
  state.chess.save = data;
  persist();
}

export function clearChessSave() {
  if (!state.chess.save) return;
  state.chess.save = null;
  persist();
}

export function chessStats(level) { return state.chess.stats[level] || emptyChessStats(); }

// outcome: won | drawn | lost (a játékos szemszögéből, csak gép elleni partinál)
export function recordChess(level, outcome) {
  if (!LEVEL_IDS.includes(level) || !['won', 'drawn', 'lost'].includes(outcome)) return;
  const s = { ...chessStats(level) };
  s[outcome] += 1;
  state.chess.stats = { ...state.chess.stats, [level]: s };
  persist();
}

// ---------- Race for the Cats ----------

export function catsOpts() { return state.cats.opts; }

export function setCatsOpts(opts) {
  state.cats.opts = { level: opts.level, picks: opts.picks, goals: opts.goals };
  persist();
}

export function getCatsSave() { return state.cats.save; }

export function putCatsSave(data) {
  state.cats.save = data;
  persist();
}

export function clearCatsSave() {
  if (!state.cats.save) return;
  state.cats.save = null;
  persist();
}

export function catsStats(level) { return state.cats.stats[level] || emptyChessStats(); }

// outcome: won | drawn | lost
export function recordCats(level, outcome) {
  const s = { ...catsStats(level) };
  s[outcome] += 1;
  state.cats.stats = { ...state.cats.stats, [level]: s };
  persist();
}

// ---------- Ékkövek ----------

export function gemsLevel(n) { return state.gems.levels[n] || null; }

// A legmagasabb játszható pálya: mindig az utolsó teljesített utáni.
export function gemsUnlocked(count) {
  let n = 1;
  while (n < count && state.gems.levels[n]) n++;
  return n;
}

export function recordGems(n, stars, score) {
  const old = gemsLevel(n);
  state.gems.levels = {
    ...state.gems.levels,
    [n]: { stars: Math.max(stars, old ? old.stars : 0), best: Math.max(score, old ? old.best : 0) },
  };
  persist();
}

// A félbehagyott pálya. `n` a pálya száma: a napi pályának külön helye van.
const gemsSlot = (n) => (n >= DAILY_N ? 'saveDaily' : 'save');

export function getGemsSave(n = 1) { return state.gems[gemsSlot(n)]; }

export function putGemsSave(data) {
  state.gems[gemsSlot(data.n)] = data;
  persist();
}

export function clearGemsSave(n) {
  const slot = gemsSlot(n);
  if (!state.gems[slot]) return;
  state.gems[slot] = null;
  persist();
}

// Összes megszerzett csillag, és a legmagasabb teljesített pálya száma.
export function gemsTotals() {
  let stars = 0;
  let top = 0;
  for (const key of Object.keys(state.gems.levels)) {
    stars += state.gems.levels[key].stars;
    top = Math.max(top, Number(key));
  }
  return { stars, top };
}

// A végtelen mód egy legyártott pályájának adatai (vagy null, ha még nem készült el).
export function gemsGen(n) { return state.gems.gen[n] || null; }

export function putGemsGen(n, data) {
  const gen = { ...state.gems.gen, [n]: data };
  // Csak a legutóbbi pályák maradnak eltárolva; egy régebbit újrajátszáskor a gép újra elkészít.
  const keys = Object.keys(gen).map(Number).sort((a, b) => a - b);
  for (const key of keys.slice(0, Math.max(0, keys.length - GEN_KEEP))) delete gen[key];
  state.gems.gen = gen;
  persist();
}

// Próbálkozások egy pályán: [összes, ebből nyert].
export function gemsTries(n) { return state.gems.tries[n] || [0, 0]; }

export function addGemsTry(n, won) {
  const [all, wins] = gemsTries(n);
  state.gems.tries = { ...state.gems.tries, [n]: [all + 1, wins + (won ? 1 : 0)] };
  persist();
}

// Az a pálya, amelyen éppen folyamatban van egy próbálkozás (0, ha nincs ilyen).
export function gemsOpen() { return state.gems.open; }

export function setGemsOpen(n) {
  if (state.gems.open === n) return;
  state.gems.open = n;
  persist();
}

// Győzelmi sorozat: egymás után megnyert új pályák száma, és az eddigi legjobb.
export function gemsStreak() { return state.gems.streak; }

export function putGemsStreak(now) {
  state.gems.streak = { now, best: Math.max(now, state.gems.streak.best) };
  persist();
}

// Napi pálya: { days, now, best, last, gen }.
export function gemsDaily() { return state.gems.daily; }

// A napi pálya megnyerése: beírja az eredményt, és lépteti a napi sorozatot.
export function recordDaily(day, stars, score) {
  const daily = state.gems.daily;
  const old = daily.days[day];
  const days = { ...daily.days, [day]: { stars: Math.max(stars, old ? old.stars : 0), best: Math.max(score, old ? old.best : 0) } };
  const keys = Object.keys(days).map(Number).sort((a, b) => a - b);
  for (const key of keys.slice(0, Math.max(0, keys.length - DAYS_KEEP))) delete days[key];
  // Ha a telefon dátuma visszalépett (utazás, óraállítás), egy korábbi nap nem ronthatja el a sorozatot.
  const now = daily.last >= day ? daily.now : daily.last === day - 1 ? daily.now + 1 : 1;
  state.gems.daily = { ...daily, days, now, best: Math.max(now, daily.best), last: Math.max(day, daily.last) };
  persist();
}

export function putDailyGen(day, data) {
  state.gems.daily = { ...state.gems.daily, gen: { day, data } };
  persist();
}

// Segítségek készlete: { hammer, shuffle, moves }.
export function gemsBoost() { return state.gems.boost; }

export function addGemsBoost(kind, count) {
  if (!(kind in state.gems.boost) || !(count > 0)) return;
  state.gems.boost = { ...state.gems.boost, [kind]: Math.min(99, state.gems.boost[kind] + count) };
  persist();
}

// Elhasznál egyet; false, ha nincs belőle.
export function takeGemsBoost(kind) {
  if (!(state.gems.boost[kind] > 0)) return false;
  state.gems.boost = { ...state.gems.boost, [kind]: state.gems.boost[kind] - 1 };
  persist();
  return true;
}

// Csinált-e már a játékos üstököst.
export function gemsComet() { return state.gems.comet; }

export function setGemsComet() {
  if (state.gems.comet) return;
  state.gems.comet = true;
  persist();
}

// Hány csillagláda lett már kinyitva.
export function gemsChest() { return state.gems.chest; }

export function putGemsChest(count) {
  state.gems.chest = count;
  persist();
}

// A végtelen mód nehézségének igazítása: `adj` az eltolás, `fails` az éppen próbált pálya bukásai.
export function gemsTune() { return { adj: state.gems.adj, fails: state.gems.fails }; }

export function putGemsTune(adj, fails) {
  state.gems.adj = adj;
  state.gems.fails = fails;
  persist();
}

// ---------- Mentés fájlba és visszatöltés ----------

export function exportData() {
  return JSON.stringify({ app: 'pasziansz', exported: new Date().toISOString(), data: state }, null, 2);
}

export function importData(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error('Ez nem érvényes mentésfájl.'); }
  if (!isObj(parsed) || parsed.app !== 'pasziansz' || !isObj(parsed.data)) {
    throw new Error('Ez a fájl nem ebből az alkalmazásból származik.');
  }
  state = clean(parsed.data);
  persist();
}

// Megkéri a telefont, hogy helyhiány esetén se törölje az adatokat.
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist();
  } catch { /* nem támogatott, nem baj */ }
  return false;
}
