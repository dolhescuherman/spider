// A pályák forrása: a kézzel tervezettek a listából jönnek, a végtelen mód pályái gyártva.
// A gyártott pálya adatait a telefon eltárolja, így egy pályát csak egyszer kell elkészíteni.
// Itt van az is, hogyan igazodik a végtelen mód nehézsége a játékos eredményeihez.

import * as store from '../store.js';
import { LEVELS } from './levels.js';
import { FIRST, DAILY_BASE, isDaily, buildLevel, levelFrom, validData, kindOf } from './endless.js';

const jobs = new Map();   // pálya száma → a folyamatban lévő gyártás
let worker = null;
let noWorker = false;

// A gyártott pálya eltárolt adatai: a végtelen módé szám szerint, a napi pályáé a nap szerint.
function dataFor(n) {
  if (!isDaily(n)) return store.gemsGen(n);
  const gen = store.gemsDaily().gen;
  return gen && gen.day === n - DAILY_BASE ? gen.data : null;
}

export function levelFor(n) {
  if (n < FIRST) return LEVELS[n - 1] || null;
  const data = dataFor(n);
  return validData(data) ? levelFrom(n, data) : null;
}

export const ready = (n) => n < FIRST || validData(dataFor(n));

function tell(job, progress) {
  job.progress = Math.max(job.progress, progress);
  for (const watcher of job.watchers) watcher(job.progress);
}

// Gyártás a fő szálon, apró szünetekkel: akkor kell, ha a háttérszál nem érhető el.
function runHere(job) {
  job.here = true;
  buildLevel(job.n, job.adj, (x) => tell(job, x)).then(job.finish, () => job.finish(null));
}

function getWorker() {
  if (noWorker) return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL('./maker.js', import.meta.url), { type: 'module' });
  } catch {
    noWorker = true;
    return null;
  }
  worker.onmessage = (event) => {
    const msg = event.data || {};
    const job = jobs.get(msg.n);
    if (!job || job.here) return;
    if (msg.data) job.finish(msg.data);
    else if (msg.failed) runHere(job);
    else if (typeof msg.progress === 'number') tell(job, msg.progress);
  };
  // Régebbi böngészőben a háttérszál el sem indul: ilyenkor minden várakozó pálya a fő szálon készül el.
  worker.onerror = (event) => {
    if (event && event.preventDefault) event.preventDefault();
    noWorker = true;
    try { worker.terminate(); } catch { /* már leállt */ }
    worker = null;
    for (const job of jobs.values()) if (!job.here) runHere(job);
  };
  return worker;
}

// Gondoskodik róla, hogy az n. pálya elkészüljön. Az ígéret a kész pályával teljesül.
// `onProgress(0…1)`: a gyártás állása; ugyanarra a pályára többen is figyelhetnek.
export function ensure(n, onProgress) {
  if (ready(n)) return Promise.resolve(levelFor(n));
  let job = jobs.get(n);
  if (!job) {
    // A napi pálya mindenkinek ugyanaz, ezért arra a saját eredményekből számolt igazítás nem hat.
    job = { n, adj: isDaily(n) ? 0 : store.gemsTune().adj, watchers: new Set(), progress: 0, here: false };
    job.promise = new Promise((resolve) => {
      job.finish = (data) => {
        jobs.delete(n);
        if (validData(data)) { if (isDaily(n)) store.putDailyGen(n - DAILY_BASE, data); else store.putGemsGen(n, data); }
        resolve(levelFor(n));
      };
    });
    jobs.set(n, job);
    const w = getWorker();
    if (w) w.postMessage({ n, adj: job.adj });
    else runHere(job);
  }
  if (onProgress) {
    job.watchers.add(onProgress);
    onProgress(job.progress);
  }
  return job.promise;
}

export function unwatch(n, onProgress) {
  const job = jobs.get(n);
  if (job) job.watchers.delete(onProgress);
}

// Előre elkészíti a pályát a háttérben, hogy ne kelljen rá várni.
export function prepare(n) {
  if (n >= FIRST && !ready(n)) ensure(n);
}

// ---------- A nehézség igazodása ----------
// A végtelen módban a lépéskeret attól is függ, hogyan megy a játékosnak: aki sorra elsőre nyer,
// annak a következő pályák szűkebbek; aki egy pályán sokszor elakad, annak engednek.
// A már elkészült pályán ez nem változtat – a győzelmet senki nem kapja ajándékba.

const EXPECTED = { easy: 1.5, normal: 2, hard: 3, boss: 4 };   // ennyi próbálkozás számít rendesnek

// Vesztés (vagy feladott próbálkozás) egy még meg nem nyert gyártott pályán. Az endAttempt hívja.
function noteLoss(n) {
  if (n < FIRST || store.gemsLevel(n)) return;
  const tune = store.gemsTune();
  store.putGemsTune(tune.adj, { n, count: tune.fails.n === n ? tune.fails.count + 1 : 1 });
}

// Egy gyártott pálya első megnyerése. Az endAttempt hívja, még a csillagok beírása előtt.
function noteWin(n) {
  if (n < FIRST || store.gemsLevel(n)) return;
  const tune = store.gemsTune();
  const attempts = (tune.fails.n === n ? tune.fails.count : 0) + 1;
  const usual = EXPECTED[kindOf(n)];
  const delta = attempts === 1 ? -0.03 : attempts < usual ? -0.01 : attempts <= usual + 1 ? 0 : 0.02 * Math.min(4, attempts - usual - 1);
  store.putGemsTune(Math.min(0.25, Math.max(-0.25, tune.adj + delta)), { n: 0, count: 0 });
}

// ---------- Próbálkozások és győzelmi sorozat ----------
// Egy próbálkozás az első lépéssel kezdődik, és nyeréssel, vesztéssel vagy feladással ér véget.
// A sorozat az új (még meg nem nyert) pályákon számít: minden megnyert új pálya növeli, egy elvesztett nullázza.
// A napi pálya ebbe nem számít bele, annak saját, napokban mért sorozata van.

export function beginAttempt(n) {
  if (isDaily(n)) return;
  // Ha egy másik pályán maradt félbe próbálkozás, az ezzel lezárul (vesztésként): két pályát nem lehet egyszerre nyitva tartani.
  const open = store.gemsOpen();
  if (open && open !== n) endAttempt(open, false);
  store.setGemsOpen(n);
}

// A próbálkozás vége. Nyerésnél a csillagok beírása ELŐTT kell hívni.
// Vissza: { fresh, attempts, streak, broke } – új pálya volt-e, hányadik próbálkozás, a sorozat, és mekkora szakadt meg.
export function endAttempt(n, won) {
  if (isDaily(n)) return null;
  store.setGemsOpen(0);
  const fresh = !store.gemsLevel(n);
  store.addGemsTry(n, won);
  let streak = store.gemsStreak().now;
  let broke = 0;
  if (fresh) {
    if (won) { noteWin(n); streak++; } else { noteLoss(n); broke = streak; streak = 0; }
    store.putGemsStreak(streak);
  }
  return { fresh, attempts: store.gemsTries(n)[0], streak, broke };
}

// Új kezdés előtt: ha a pályán félbemaradt egy próbálkozás (kilépés, újrakezdés), az vesztésnek számít.
export function abandonAttempt(n) {
  return store.gemsOpen() === n ? endAttempt(n, false) : null;
}

// Hány különleges kővel indul a pálya a sorozat jutalmaként (0–3). Csak új pályán jár.
export function bonusTier(n) {
  return isDaily(n) || store.gemsLevel(n) ? 0 : Math.min(3, store.gemsStreak().now);
}
