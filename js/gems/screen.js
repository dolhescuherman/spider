// Ékkövek képernyői: a pályaválasztó és maga a játék (tábla, húzás, animációk, mentés).

import * as store from '../store.js';
import { h, s, confirmDialog } from '../dom.js';
import { t } from '../i18n.js';
import { feedback } from '../sound.js';
import { LEVELS } from './levels.js';
import { FIRST, DAILY_BASE, isHard, isDaily, dayNumber } from './endless.js';
import { levelFor, ensure, unwatch, prepare, beginAttempt, endAttempt, abandonAttempt, bonusTier } from './supply.js';
import { KINDS, NAMES, chestLeft, openChests, dailyGift, listText } from './boost.js';
import {
  createGame, restoreGame, applyMove, finale, result, starsFor, hintMove, levelMap, goalsOf, addBonus,
  iceLeft, cratesLeft, mossLeft, keysLeft, useHammer, useShuffle, addMoves, MAX_PLUS, COMET,
} from './engine.js';
import { gemSprite, gemEl, dressGem, gemIcon, starSvg, obEl, setOb, obIcon, setTimer, boostIcon, GEM_COLORS } from './art.js';

const sleep = (ms) => (ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve());
const overlay = () => document.getElementById('overlay');
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 0;
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');

const ENDLESS_SHOWN = 60;   // a végtelen módból ennyi legutóbbi pálya látszik a pályaválasztón
const DAILY_FROM = 40;      // a napi pálya ez után a pálya után nyílik meg (addigra minden akadály bemutatkozott)

// A győzelmi sorozat jutalma, a sorozat hossza szerint (3 felett nem nő tovább).
const STREAK_TEXT = ['Nyerj meg egy új pályát', 'Jutalom: villám', 'Jutalom: villám és bomba', 'Jutalom: villám, bomba, prizma'];
const GIFT_TEXT = ['', 'Sorozatjutalom: egy villámmal indulsz', 'Sorozatjutalom: villámmal és bombával indulsz', 'Sorozatjutalom: villámmal, bombával és prizmával indulsz'];

const PRAISE = ['', '', 'Szép!', 'Szuper!', 'Remek!', 'Fantasztikus!'];
const FLIGHT = 260;         // ennyi ideig repül az üstökös a célpontjáig (ms, teljes animációnál)

const GOAL_TEXT = {
  ice: 'Törd fel az összes jeget',
  collect: 'Gyűjtsd össze a köveket',
  crate: 'Törd fel az összes ládát',
  moss: 'Irtsd ki az összes mohát',
  keys: 'Juttasd le a kulcsokat a tábla aljára',
};

function goalText(level) {
  const goals = goalsOf(level);
  if (goals.length > 1) return t('Teljesítsd mindegyik célt');
  const goal = goals[0];
  if (goal.type === 'score') return t('Érj el {0} pontot', fmt(goal.target));
  return t(GOAL_TEXT[goal.type]);
}

// A cél jelzői: mindegyik egy kis ábra és a még hátralévő mennyiség (ha megvan, pipa).
function goalChips(level) {
  const items = [];
  for (const goal of goalsOf(level)) {
    if (goal.type === 'score') items.push({ icon: starSvg('g-target'), left: (v) => goal.target - v.score });
    else if (goal.type === 'ice') items.push({ icon: h('i', { class: 'g-iceicon' }), left: (v) => v.ice });
    else if (goal.type === 'crate') items.push({ icon: obIcon('crate'), left: (v) => v.crate });
    else if (goal.type === 'moss') items.push({ icon: obIcon('moss'), left: (v) => v.moss });
    else if (goal.type === 'keys') items.push({ icon: obIcon('key'), left: (v) => v.keys });
    else for (const [c, need] of goal.want) items.push({ icon: gemIcon(c), left: (v) => need - v.collected[c] });
  }
  for (const item of items) {
    item.num = h('b');
    item.el = h('span', { class: 'g-chip' }, item.icon, item.num);
  }
  return {
    chips: items.map((item) => item.el),
    update(view) {
      for (const item of items) {
        const left = Math.max(0, item.left(view));
        item.num.textContent = left ? fmt(left) : '✓';
        item.el.classList.toggle('done', !left);
      }
    },
  };
}

// ---------- Pályaválasztó ----------

// Van-e félbehagyott mai napi pálya (egy korábbi napé már nem folytatható).
function dailySaved() {
  const n = DAILY_BASE + dayNumber();
  const save = store.getGemsSave(n);
  return Boolean(save) && save.n === n;
}

let resumeDaily = 0;   // a Szabályokból visszatérve ez a napi pálya folytatódik, akkor is, ha közben elmúlt éjfél

function mapScreen(ctx) {
  resumeDaily = 0;
  const unlocked = store.gemsUnlocked(Infinity);
  const save = store.getGemsSave();
  const totals = store.gemsTotals();
  const endless = unlocked >= FIRST;
  if (endless) prepare(unlocked);   // a soron következő gyártott pálya készüljön, amíg a játékos nézelődik

  const node = (n, hard) => {
    const record = store.gemsLevel(n);
    const open = n <= unlocked;
    return h('button', {
      class: 'g-node' + (open ? (record ? ' done' : ' next') : ' locked') + (hard ? ' hard' : ''),
      type: 'button',
      disabled: !open,
      'aria-label': t('{0}. pálya', n),
      onclick: () => ctx.go('gems/' + n),
    },
    h('b', null, String(n)),
    open
      ? h('span', { class: 'g-stars' }, [1, 2, 3].map((x) => starSvg(record && record.stars >= x ? 'on' : null)))
      : s('svg', { class: 'g-lock', viewBox: '0 0 24 24', 'aria-hidden': 'true' },
        s('path', { d: 'M7 10V7a5 5 0 0110 0v3h1.5a1 1 0 011 1v8a1 1 0 01-1 1h-13a1 1 0 01-1-1v-8a1 1 0 011-1zm2 0h6V7a3 3 0 00-6 0z' })),
    save && save.n === n ? h('i', { class: 'g-dot' }) : null);
  };

  const byNumber = new Map();
  const nodes = LEVELS.map((level, k) => { const el = node(k + 1, level.hard); byNumber.set(k + 1, el); return el; });

  // Végtelen mód: a legutóbbi pályák látszanak, és néhány még zárt, hogy látsszon: van tovább.
  const more = [];
  if (endless) {
    for (let n = Math.max(FIRST, unlocked - ENDLESS_SHOWN + 1); n <= unlocked + 4; n++) {
      const el = node(n, isHard(n));
      byNumber.set(n, el);
      more.push(el);
    }
  }
  const divider = h('div', { class: 'g-sep' + (endless ? '' : ' locked') },
    h('b', null, 'Végtelen mód'),
    h('span', null, endless
      ? 'Ezeket a pályákat a gép állítja össze, és előre le is játssza őket. A nehézség a te eredményeidhez igazodik.'
      : t('A {0}. pálya után nyílik meg: ott már a gép állítja össze a pályákat, és sosem fogynak el.', LEVELS.length)));

  // Felső sáv: a napi pálya és a győzelmi sorozat mindig szem előtt van, bárhol jár a lista.
  const today = dayNumber();
  const dailyOpen = unlocked > DAILY_FROM;
  const dl = store.gemsDaily();
  const todays = dl.days[today];
  const dailyRun = dl.last >= today - 1 ? dl.now : 0;   // ha tegnap kimaradt, a napi sorozat elveszett
  if (dailyOpen) prepare(DAILY_BASE + today);
  const dailyState = !dailyOpen ? t('A {0}. pálya után nyílik meg', DAILY_FROM)
    : todays ? t('Mára megvan – holnap új jön')
      : dailySaved() ? t('Folytasd a mai pályát') : t('A mai pálya vár rád');
  const streak = store.gemsStreak();
  const strip = h('div', { class: 'g-strip' },
    h('button', {
      class: 'g-card' + (dailyOpen ? (todays ? ' done' : ' go') : ' locked'),
      type: 'button',
      disabled: !dailyOpen,
      onclick: () => ctx.go('gems/daily'),
    },
    h('span', { class: 'g-cardtext' }, h('b', null, 'Napi pálya'), h('small', null, dailyState)),
    h('span', { class: 'g-pill' }, h('b', null, String(dailyRun)), h('small', null, 'nap'))),
    h('div', { class: 'g-card' + (streak.now ? ' on' : '') },
      h('span', { class: 'g-cardtext' }, h('b', null, 'Sorozat'), h('small', null, STREAK_TEXT[Math.min(3, streak.now)])),
      h('span', { class: 'g-pill' }, h('b', null, String(streak.now)), h('small', null, t('csúcs {0}', streak.best)))));

  // Segítségek: a készlet, és hány csillag kell a következő ládához. Az esedékes ládák itt nyílnak ki.
  const got = openChests();
  const stock = store.gemsBoost();
  strip.append(h('div', { class: 'g-stock' },
    KINDS.map((kind) => h('span', { class: 'g-have', title: NAMES[kind] }, boostIcon(kind), h('b', null, String(stock[kind])))),
    h('small', null, t('Csillagláda {0} csillag múlva', chestLeft()))));
  const gotNote = got ? h('p', { class: 'g-gift' }, t('Csillagláda') + ': ' + listText(got)) : null;

  // A soron következő pálya legyen szem előtt, ne kelljen odagörgetni.
  const current =byNumber.get(unlocked) || nodes[nodes.length - 1];
  requestAnimationFrame(() => { if (current.isConnected) current.scrollIntoView({ block: 'center' }); });

  const screen = h('div', { class: 'screen gems' },
    gemSprite(),
    h('header', { class: 'topbar' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Vissza', onclick: () => ctx.back() }, '‹'),
      h('h1', null, 'Ékkövek'),
      h('span', { class: 'g-total' }, starSvg('on'), totals.stars + ' / ' + Math.max(LEVELS.length, totals.top) * 3),
      h('button', { class: 'icon-btn help', type: 'button', 'aria-label': 'Szabályok', onclick: () => ctx.go('rules/gems') }, '?')),
    strip,
    h('main', { class: 'scroll' }, h('div', { class: 'wrap' },
      gotNote,
      h('p', { class: 'g-lead' }, 'Cserélj meg két szomszédos követ, hogy legalább három egyforma kerüljön egy sorba.'),
      h('div', { class: 'g-map' }, nodes, divider, more))));

  // Ha az app másnap ezen a képernyőn ébred fel, a napi pálya kártyája frissüljön.
  const onShow = () => { if (document.visibilityState === 'visible' && dayNumber() !== today) ctx.rerender(); };
  document.addEventListener('visibilitychange', onShow);
  screen.cleanup = () => document.removeEventListener('visibilitychange', onShow);
  return screen;
}

// ---------- Várakozás egy gyártott pályára ----------

// Csak akkor látszik, ha a pálya még nem készült el a háttérben (például az első megnyitáskor).
function makingScreen(ctx, n) {
  const fill = h('i', { class: 'g-fill' });
  const onProgress = (x) => { fill.style.width = Math.round(x * 100) + '%'; };
  const toMap = () => {
    if (history.state && history.state.inside) { history.back(); return; }
    history.replaceState(null, '', '#/gems');
    ctx.rerender();
  };
  const screen = h('div', { class: 'screen gems' },
    gemSprite(),
    h('header', { class: 'topbar' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Pályák', onclick: toMap }, '‹'),
      h('h1', null, isDaily(n) ? 'Napi pálya' : t('{0}. pálya', n))),
    h('main', { class: 'g-making' },
      h('div', { class: 'g-spin' }, gemIcon(n % 5)),
      h('h2', null, 'Készül a pálya…'),
      h('p', null, 'A gép most állítja össze, és előre le is játssza, hogy biztosan megnyerhető legyen.'),
      h('div', { class: 'g-bar wait' }, fill)));
  ensure(n, onProgress).then(() => { if (screen.isConnected) ctx.rerender(); });
  screen.cleanup = () => unwatch(n, onProgress);
  return screen;
}

// ---------- Játék ----------

function playLevel(ctx, n, level) {
  const daily = isDaily(n);
  const day = n - DAILY_BASE;
  const name = daily ? t('Napi pálya') : t('{0}. pálya', n);
  if (!daily) prepare(n + 1);   // a következő gyártott pálya a háttérben készül, amíg ez tart
  const settings = store.get().settings;
  const speed = settings.anim === 'off' ? 0 : settings.anim === 'fast' ? 0.55 : 1;
  const pause = (ms) => sleep(ms * speed);
  const map = levelMap(level);
  const rows = map.length;
  const cols = map[0].length;
  // Oszloponként a legfelső mező sora: az új kövek efölül érkeznek.
  const topRow = Array.from({ length: cols }, (_, c) => { let r = 0; while (r < rows - 1 && map[r][c] === '_') r++; return r; });
  const barMax = level.stars[2] * 1.12;

  let st = null;
  let bonus = 0;          // hány különleges kővel indult a pálya a győzelmi sorozat jutalmaként
  let view = { moves: 0, score: 0, collected: [0, 0, 0, 0, 0, 0], ice: 0, crate: 0, moss: 0, keys: 0 };   // amit a fejléc éppen mutat
  let busy = false;
  let over = false;
  let token = 0;          // új pályakezdéskor nő: a régi animációk ebből tudják, hogy már nem érvényesek
  let selected = -1;
  let cell = 40;
  let ptr = null;
  let hintTimer = 0;
  let nice = 0;              // hányadik legkisebb láncreakciónál tartunk (a dicséret ritkításához)
  let hintEls = [];
  let sparks = 0;
  let openModal = null;
  const els = new Map();  // kő azonosítója → eleme
  const tiles = [];       // mező → háttércsempe (lyuknál null)
  const obs = { crate: new Map(), moss: new Map(), chain: new Map() };   // mező → az akadály eleme

  const movesEl = h('b', null, '0');
  const movesBox = h('div', { class: 'g-moves' }, movesEl, h('span', null, 'lépés'));
  const scoreEl = h('b', null, '0');
  const goals = goalChips(level);
  const fillEl = h('i', { class: 'g-fill' });
  const markEls = level.stars.map(() => starSvg('g-mark'));
  markEls.forEach((el, k) => { el.style.left = ((level.stars[k] / barMax) * 100).toFixed(1) + '%'; });
  const boardEl = h('div', { class: 'g-board', role: 'img', 'aria-label': 'Ékkövek táblája' });
  const fxEl = h('div', { class: 'g-fx' });
  const frameEl = h('div', { class: 'g-frame' }, boardEl, fxEl);
  frameEl.dataset.anim = settings.anim;
  const areaEl = h('div', { class: 'g-area' }, frameEl);

  // Segítségek sora a tábla alatt: ábra, név, darabszám. A kalapács után a táblán kell célt választani.
  let aiming = false;
  const boostEls = {};
  const boostBar = h('div', { class: 'g-boosts' }, KINDS.map((kind) => {
    const num = h('b', null, '0');
    const btn = h('button', { class: 'g-boost', type: 'button', 'aria-label': NAMES[kind], onclick: () => useBoost(kind) },
      boostIcon(kind), h('span', null, NAMES[kind]), num);
    boostEls[kind] = { btn, num };
    return btn;
  }));

  const screen = h('div', { class: 'screen gems play' },
    gemSprite(),
    h('header', { class: 'hud' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Pályák', onclick: () => toMap() }, '‹'),
      h('div', { class: 'title' }, h('b', null, name), h('small', null, goalText(level))),
      h('button', { class: 'icon-btn help', type: 'button', 'aria-label': 'Szabályok', onclick: () => { resumeDaily = daily ? n : 0; ctx.go('rules/gems'); } }, '?')),
    h('div', { class: 'g-info' },
      movesBox,
      h('div', { class: 'g-mid' },
        h('div', { class: 'g-goals' }, goals.chips),
        h('div', { class: 'g-bar' }, fillEl, markEls)),
      h('div', { class: 'g-score' }, scoreEl, h('span', null, 'pont'))),
    areaEl,
    boostBar,
    h('footer', { class: 'toolbar' },
      h('button', { class: 'btn', type: 'button', onclick: () => toMap() }, 'Pályák'),
      h('button', { class: 'btn', type: 'button', onclick: () => again() }, 'Újra'),
      h('button', { class: 'btn', type: 'button', onclick: () => showHint() }, 'Tipp')));

  const alive = (my) => my === token && screen.isConnected;
  const rowOf = (i) => Math.floor(i / cols);
  const colOf = (i) => i % cols;
  const putAt = (el, c, r) => { el.style.transform = 'translate3d(' + c * cell + 'px,' + r * cell + 'px,0)'; };
  const put = (el, i) => putAt(el, colOf(i), rowOf(i));
  const elAt = (i) => (st.gems[i] ? els.get(st.gems[i].id) : null);

  // ---------- Fejléc ----------

  function hud() {
    movesEl.textContent = String(view.moves);
    movesBox.classList.toggle('low', view.moves <= 3 && !over);
    scoreEl.textContent = fmt(view.score);
    fillEl.style.width = Math.min(100, (view.score / barMax) * 100).toFixed(1) + '%';
    markEls.forEach((el, k) => el.classList.toggle('on', view.score >= level.stars[k]));
    goals.update(view);
  }

  function stockHud() {
    const stock = store.gemsBoost();
    for (const kind of KINDS) {
      boostEls[kind].num.textContent = String(stock[kind]);
      boostEls[kind].btn.classList.toggle('none', !stock[kind]);
    }
    boostEls.hammer.btn.classList.toggle('on', aiming);
    frameEl.classList.toggle('aim', aiming);
  }

  function aim(on) {
    aiming = on;
    stockHud();
  }

  function syncView() {
    view = {
      moves: st.movesLeft, score: st.score, collected: st.collected.slice(),
      ice: iceLeft(st), crate: cratesLeft(st), moss: mossLeft(st), keys: keysLeft(st),
    };
  }

  // ---------- Tábla ----------

  function setIce(tile, layers) {
    tile.classList.toggle('ice1', layers === 1);
    tile.classList.toggle('ice2', layers >= 2);
  }

  function addGem(gem, i) {
    const el = gemEl(gem);
    els.set(gem.id, el);
    put(el, i);
    boardEl.append(el);
    return el;
  }

  function born(el) {
    el.classList.add('born');
    setTimeout(() => el.classList.remove('born'), 420);
  }

  function addOb(kind, i, layers) {
    const el = obEl(kind, layers);
    put(el, i);
    boardEl.append(el);
    obs[kind].set(i, el);
    return el;
  }

  function dropOb(kind, i) {
    const el = obs[kind].get(i);
    if (!el) return;
    obs[kind].delete(i);
    el.classList.add('gone');
    setTimeout(() => el.remove(), 260 * speed + 20);
  }

  // Rövid rázkódás: találatot kapott láda, vagy lánc, amihez hozzáértek.
  function shake(el) {
    if (!el) return;
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
    setTimeout(() => el.classList.remove('hit'), 320);
  }

  function layout() {
    frameEl.style.width = cols * cell + 'px';
    frameEl.style.height = rows * cell + 'px';
    frameEl.style.setProperty('--cell', cell + 'px');
    boardEl.classList.add('no-anim');
    tiles.forEach((tile, i) => { if (tile) put(tile, i); });
    for (const kind of Object.values(obs)) for (const [i, el] of kind) put(el, i);
    if (st) st.gems.forEach((g, i) => { if (g && els.has(g.id)) put(els.get(g.id), i); });
    void boardEl.offsetWidth;
    boardEl.classList.remove('no-anim');
  }

  function build() {
    boardEl.replaceChildren();
    fxEl.replaceChildren();
    els.clear();
    tiles.length = 0;
    for (const kind of Object.values(obs)) kind.clear();
    for (let i = 0; i < st.gems.length; i++) {
      if (!st.mask[i]) { tiles.push(null); continue; }
      const tile = h('div', { class: 'g-tile' + ((rowOf(i) + colOf(i)) % 2 ? ' alt' : '') });
      setIce(tile, st.ice[i]);
      tiles.push(tile);
      boardEl.append(tile);
    }
    st.gems.forEach((g, i) => { if (g) addGem(g, i); });
    st.block.forEach((layers, i) => { if (layers) addOb('crate', i, layers); });
    st.moss.forEach((on, i) => { if (on) addOb('moss', i); });
    st.lock.forEach((on, i) => { if (on) addOb('chain', i); });
    layout();
  }

  // ---------- Látványelemek ----------

  // Rövid életű elem a tábla fölötti rétegen (fénycsík, gyűrű, szikra, pontszám).
  function fx(cls, x, y, w, hgt, life) {
    if (!speed) return null;
    const el = h('div', { class: cls });
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    if (w) el.style.width = w + 'px';
    if (hgt) el.style.height = hgt + 'px';
    fxEl.append(el);
    setTimeout(() => el.remove(), life || 560);
    return el;
  }

  function burst(i, color, count) {
    if (!speed || sparks > 90) return;
    const x = (colOf(i) + 0.5) * cell;
    const y = (rowOf(i) + 0.5) * cell;
    for (let k = 0; k < count; k++) {
      const el = fx('fx-spark', x, y, 0, 0, 480);
      const angle = Math.random() * Math.PI * 2;
      const far = cell * (0.45 + Math.random() * 0.6);
      el.style.setProperty('--dx', (Math.cos(angle) * far).toFixed(1) + 'px');
      el.style.setProperty('--dy', (Math.sin(angle) * far).toFixed(1) + 'px');
      el.style.background = color;
      sparks++;
      setTimeout(() => { sparks--; }, 480);
    }
  }

  function effect(e) {
    const r = rowOf(e.i);
    const c = colOf(e.i);
    if (e.t === 'row') fx('fx-beam h', 0, r * cell, cols * cell, cell);
    else if (e.t === 'col') fx('fx-beam v', c * cell, 0, cell, rows * cell);
    else if (e.t === 'bomb') {
      const size = (2 * e.r + 1) * cell;
      fx('fx-ring', (c + 0.5) * cell - size / 2, (r + 0.5) * cell - size / 2, size, size);
    } else if (e.t === 'prism') {
      fx('fx-ring prism', (c - 1) * cell, (r - 1) * cell, 3 * cell, 3 * cell);
      e.targets.forEach((j, k) => {
        const zap = fx('fx-zap', colOf(j) * cell, rowOf(j) * cell, cell, cell, 700);
        if (zap) zap.style.animationDelay = Math.min(240, k * 12) + 'ms';
      });
    } else if (e.t === 'all') fx('fx-flash', 0, 0, cols * cell, rows * cell, 700);
    else if (e.t === 'comet' && e.to >= 0) {
      // Fénypont repül a kőtől a célpontig, ott felvillan.
      const el = fx('fx-comet', (c + 0.5) * cell, (r + 0.5) * cell, 0, 0, FLIGHT * speed + 80);
      if (el) {
        el.style.setProperty('--dx', ((colOf(e.to) - c) * cell).toFixed(1) + 'px');
        el.style.setProperty('--dy', ((rowOf(e.to) - r) * cell).toFixed(1) + 'px');
        el.style.animationDuration = Math.round(FLIGHT * speed) + 'ms';
      }
      const tk = token;
      setTimeout(() => { if (tk === token) fx('fx-zap', colOf(e.to) * cell, rowOf(e.to) * cell, cell, cell, 500); }, FLIGHT * speed);
    }
  }

  function banner(text, cls) {
    for (const old of areaEl.querySelectorAll('.g-banner')) old.remove();
    const el = h('div', { class: 'g-banner' + (cls ? ' ' + cls : '') }, text);
    areaEl.append(el);
    setTimeout(() => el.remove(), cls === 'small' ? 2300 : 1400);   // a magyarázó szöveget tovább kell olvasni
  }

  // ---------- A motor lépéseinek lejátszása ----------

  // Nem minden láncreakció kap dicséretet: a legkisebb (Szép!) csak minden második, a legnagyobb egy láncban egyszer.
  function praise(combo) {
    if (!PRAISE[combo] || (combo === 2 && nice++ % 2)) return;
    banner(t(PRAISE[combo]), 'praise');
  }

  function showClear(step) {
    // Amit egy üstökös talál el, az csak a becsapódáskor tűnik el (addig repül a fénypont).
    const flights = step.effects.filter((e) => e.t === 'comet' && e.to >= 0);
    const wait = flights.length ? Math.round(FLIGHT * speed) : 0;
    const carried = step.effects.some((e) => e.late);          // az üstökös villámot vagy bombát vitt magával
    const hitAt = new Set(flights.map((e) => e.to));
    const fromAt = new Set(flights.map((e) => e.i));
    const tk = token;
    const at = (i, fn) => {
      if (!wait || !(carried ? !fromAt.has(i) : hitAt.has(i))) { fn(); return; }
      setTimeout(() => { if (tk === token && screen.isConnected) { fn(); hud(); } }, wait);
    };
    for (const e of step.effects) {
      if (e.late && wait) setTimeout(() => { if (tk === token && screen.isConnected) effect(e); }, wait);
      else effect(e);
    }
    for (const x of step.cells) {
      at(x.i, () => {
        const el = els.get(x.id);
        if (!el) return;
        els.delete(x.id);
        el.classList.add('pop');
        const pal = GEM_COLORS[Number(el.dataset.c)];
        burst(x.i, pal ? pal.light : '#ffffff', 5);
        setTimeout(() => el.remove(), 250 * speed + 20);
      });
    }
    for (const x of step.ice) {
      at(x.i, () => {
        setIce(tiles[x.i], x.left);
        burst(x.i, '#e4f5ff', 4);
        view.ice--;
      });
    }
    for (const x of step.locks) {
      at(x.i, () => {
        if (x.left === 0) dropOb('chain', x.i);
        burst(x.i, '#dfe6f2', 6);
      });
    }
    for (const x of step.blocks) {
      at(x.i, () => {
        const el = obs.crate.get(x.i);
        if (el) view.crate -= Number(el.dataset.n) - x.left;
        if (x.left === 0) dropOb('crate', x.i);
        else if (el) { setOb(el, 'crate', x.left); shake(el); }
        burst(x.i, '#e2ab68', 6);
      });
    }
    for (const i of step.moss) {
      at(i, () => {
        dropOb('moss', i);
        view.moss--;
        burst(i, '#8fe36b', 6);
      });
    }
    if (step.made.some((m) => m.k === COMET)) store.setGemsComet();
    for (const p of step.pops) {
      const el = fx('fx-pts', (colOf(p.i) + 0.5) * cell, (rowOf(p.i) + 0.5) * cell, 0, 0, 820);
      if (!el) continue;
      el.textContent = '+' + p.pts;
      el.style.color = GEM_COLORS[p.c] ? GEM_COLORS[p.c].light : '#ffffff';
    }
    for (const m of step.made) born(addGem(m, m.i));
    view.score += step.gain;
    step.got.forEach((count, c) => { view.collected[c] += count; });
    praise(step.combo);
    feedback(step.effects.length ? 'blast' : 'pop', settings, step.combo);
    hud();
  }

  async function showFall(step) {
    let longest = 0;
    const duration = (dist) => {
      const ms = Math.round(Math.min(340, 80 + 40 * dist) * speed);
      if (ms > longest) longest = ms;
      return ms + 'ms';
    };
    for (const m of step.moves) {
      const el = els.get(m.id);
      if (!el) continue;
      el.style.transitionDuration = duration(Math.max(1, rowOf(m.to) - rowOf(m.from)));
      put(el, m.to);
    }
    // Az új kövek az oszlop teteje fölött sorakoznak fel, és onnan esnek a helyükre.
    const fresh = [];
    for (const sp of step.spawns) {
      const el = gemEl(sp);
      els.set(sp.id, el);
      const c = sp.col === undefined ? colOf(sp.to) : sp.col;
      const from = topRow[c] - 1 - sp.n;
      el.classList.add('fresh');
      el.style.transitionDuration = '0ms';
      putAt(el, c, from);
      boardEl.append(el);
      fresh.push([el, sp.to, rowOf(sp.to) - from]);
    }
    if (fresh.length) {
      void boardEl.offsetWidth;
      for (const [el, to, dist] of fresh) {
        el.style.transitionDuration = duration(dist);
        el.classList.remove('fresh');
        put(el, to);
      }
    }
    await sleep(longest + 20 * speed);
  }

  async function showShuffle(step) {
    banner(step.asked ? t('Keverés') : t('Nincs több lépés – keverés'));
    await pause(500);
    for (const g of step.gems) {
      const el = els.get(g.id);
      if (!el) continue;
      if (el.dataset.c !== String(g.c) || el.dataset.k !== String(g.k)) dressGem(el, { ...g, t: st.gems[g.to] ? st.gems[g.to].t : undefined });
      el.style.transitionDuration = Math.round(420 * speed) + 'ms';
      put(el, g.to);
    }
    await pause(480);
  }

  // A leért kulcs kicsúszik a tábla alján.
  async function showExit(step) {
    for (const x of step.cells) {
      const el = els.get(x.id);
      if (!el) continue;
      els.delete(x.id);
      el.classList.add('out');
      putAt(el, colOf(x.i), rowOf(x.i) + 0.9);
      setTimeout(() => el.remove(), 420 * speed + 20);
      burst(x.i, '#ffe08a', 8);
      view.keys--;
    }
    view.score += step.gain;
    feedback('star', settings, 2);
    hud();
    await pause(360);
  }

  // A moha benő egy szomszédos követ.
  async function showSpread(step) {
    const el = els.get(step.id);
    if (el) {
      els.delete(step.id);
      el.classList.add('pop');
      setTimeout(() => el.remove(), 250 * speed + 20);
    }
    const moss = addOb('moss', step.to);
    moss.classList.add('grow');
    setTimeout(() => moss.classList.remove('grow'), 420);
    view.moss++;
    hud();
    await pause(300);
  }

  // Az időzített kövek eggyel kevesebbet mutatnak.
  async function showTick(step) {
    let low = false;
    for (const x of step.cells) {
      const el = els.get(x.id);
      if (!el) continue;
      setTimer(el, Math.max(x.t, 0.5));
      const badge = el.querySelector('.g-timer');
      if (badge) { badge.textContent = String(x.t); shake(badge); }
      if (x.t <= 3) low = true;
    }
    if (low) feedback('no', settings);
    await pause(low ? 260 : 120);
  }

  // A pálya végén a megmaradt lépésekből sorban villám lesz.
  async function showConvert(step, my) {
    const gap = step.cells.length > 10 ? 45 : 80;
    for (const [k, x] of step.cells.entries()) {
      const el = els.get(x.id);
      if (el) { dressGem(el, { c: Number(el.dataset.c), k: x.k }); born(el); }
      view.moves = Math.max(0, view.moves - 1);
      hud();
      feedback('pop', settings, k);
      await pause(gap);
      if (!alive(my)) return;
    }
    view.moves = 0;
    hud();
    await pause(260);
  }

  async function run(steps, my) {
    for (const step of steps) {
      if (!alive(my)) return;
      if (step.type === 'clear') {
        showClear(step);
        await pause((step.effects.length ? 340 : 250) + (step.effects.some((e) => e.t === 'comet' && e.to >= 0) ? FLIGHT : 0));
      }
      else if (step.type === 'fall') await showFall(step);
      else if (step.type === 'shuffle') await showShuffle(step);
      else if (step.type === 'convert') await showConvert(step, my);
      else if (step.type === 'exit') await showExit(step);
      else if (step.type === 'spread') await showSpread(step);
      else if (step.type === 'tick') await showTick(step);
    }
  }

  // ---------- Lépés ----------

  function select(i) {
    const old = selected >= 0 ? elAt(selected) : null;
    if (old) old.classList.remove('sel');
    selected = i >= 0 && elAt(i) ? i : -1;
    if (selected >= 0) elAt(selected).classList.add('sel');
  }

  function clearHint() {
    clearTimeout(hintTimer);
    for (const el of hintEls) el.classList.remove('hint', 'to-r', 'to-l', 'to-d', 'to-u');
    hintEls = [];
  }

  function showHint() {
    if (busy || over) return;
    clearHint();
    select(-1);
    const move = hintMove(st);
    if (!move) return;
    const side = Math.abs(move.a - move.b) === 1;
    const first = elAt(Math.min(move.a, move.b));
    const second = elAt(Math.max(move.a, move.b));
    first.classList.add('hint', side ? 'to-r' : 'to-d');
    second.classList.add('hint', side ? 'to-l' : 'to-u');
    hintEls = [first, second];
    hintTimer = setTimeout(clearHint, 2600);
  }

  // A lépés utáni könyvelés rögtön megtörténik (mentés, vagy a pálya vége), az animáció csak ezután megy:
  // így akkor sem vész el semmi, ha a játékos közben kilép.
  function settle() {
    const outcome = result(st);
    if (!outcome) {
      store.putGemsSave({ v: 1, n, st: JSON.parse(JSON.stringify(st)) });
      return null;
    }
    over = true;
    store.clearGemsSave(n);
    if (outcome === 'lost') {
      // Ha csak a lépések fogytak el, és van +3 lépés a készletben, előbb azt ajánlja fel:
      // a vesztés akkor számít, ha a játékos nem kéri (vagy közben kilép).
      if (!st.boom && !st.stuck && st.plus + 3 <= MAX_PLUS && store.gemsBoost().moves > 0) return { outcome: 'offer' };
      return { outcome, info: endAttempt(n, false) };
    }
    const steps = finale(st);
    const stars = starsFor(level, st.score);
    const old = daily ? store.gemsDaily().days[day] || null : store.gemsLevel(n);
    const info = endAttempt(n, true);   // még a csillagok beírása előtt: ebből tudja, hogy új pálya volt-e
    if (daily) store.recordDaily(day, stars, st.score);
    else store.recordGems(n, stars, st.score);
    // Segítségek: a napi pálya aznapi első megnyeréséért egy jár, a csillagokért csillagláda.
    let prize = '';
    if (daily) { if (!old) prize = t('Napi jutalom: {0}', t(NAMES[dailyGift(day)])); }
    else { const got = openChests(); if (got) prize = t('Csillagláda') + ': ' + listText(got); }
    return { outcome, steps, stars, score: st.score, info, prize, record: Boolean(old) && st.score > old.best, best: Math.max(st.score, old ? old.best : 0) };
  }

  // ---------- Segítségek ----------

  // Egy segítség hatásának lejátszása. Nem fogyaszt lépést, de a próbálkozás ezzel is elkezdődik.
  async function playBoost(kind, steps) {
    const my = token;
    busy = true;
    select(-1);
    clearHint();
    store.takeGemsBoost(kind);
    beginAttempt(n);
    aim(false);
    const movesLeft = st.movesLeft;
    const ending = settle();
    view.moves = movesLeft;
    hud();
    await run(steps, my);
    if (!alive(my)) return;
    if (ending) await finish(ending, my);
    else { syncView(); hud(); }
    if (alive(my)) busy = false;
  }

  function useBoost(kind) {
    if (busy || over) return;
    if (!store.gemsBoost()[kind]) {
      aim(false);
      banner(t('Ebből most nincs. Csillagokért és a napi pályáért kapsz.'), 'small');
      feedback('no', settings);
      return;
    }
    if (kind === 'hammer') {
      // Célzás be / ki: a következő koppintás a táblán üt.
      select(-1);
      clearHint();
      aim(!aiming);
      if (aiming) banner(t('Koppints egy kőre vagy akadályra'), 'small');
      return;
    }
    aim(false);
    select(-1);   // még a keverés előtt: utána már másik kő állna a kijelölt helyen
    const steps = kind === 'moves' ? addMoves(st, 3) : useShuffle(st);
    if (!steps) {
      banner(t(kind === 'moves' ? 'Ezen a pályán több lépés már nem kérhető' : 'Most nem lehet keverni'), 'small');
      feedback('no', settings);
      return;
    }
    if (kind === 'moves') { banner(t('+3 lépés')); feedback('star', settings, 2); }
    playBoost(kind, steps);
  }

  function hammerAt(i) {
    const steps = i >= 0 ? useHammer(st, i) : null;
    if (!steps) {
      if (i < 0) { aim(false); return; }
      banner(t('Erre nem használható'), 'small');
      feedback('no', settings);
      return;
    }
    fx('fx-ring', colOf(i) * cell, rowOf(i) * cell, cell, cell);
    feedback('blast', settings, 1);
    playBoost('hammer', steps);
  }

  async function trySwap(a, b) {
    if (busy || over || !st.gems[a] || !st.gems[b]) return;
    if (st.lock[a] || st.lock[b]) {
      // Láncolt követ nem lehet elmozdítani.
      select(-1);
      shake(obs.chain.get(st.lock[a] ? a : b));
      feedback('no', settings);
      return;
    }
    const my = token;
    busy = true;
    select(-1);
    clearHint();
    const first = elAt(a);
    const second = elAt(b);
    const ms = Math.round(170 * speed) + 'ms';
    first.style.transitionDuration = ms;
    second.style.transitionDuration = ms;
    first.classList.add('lift');
    put(first, b);
    put(second, a);
    feedback('move', settings);

    const steps = applyMove(st, a, b);
    if (!steps) {
      // Nem lett belőle egyezés: a két kő visszacsúszik.
      await pause(190);
      if (!alive(my)) return;
      put(first, a);
      put(second, b);
      feedback('no', settings);
      await pause(190);
      first.classList.remove('lift');
      if (alive(my)) busy = false;
      return;
    }
    if (st.used === 1) beginAttempt(n);   // a próbálkozás az első lépéssel kezdődik
    const movesLeft = st.movesLeft;
    const ending = settle();
    await pause(180);
    if (!alive(my)) return;
    first.classList.remove('lift');
    view.moves = movesLeft;
    hud();
    await run(steps, my);
    if (!alive(my)) return;
    if (ending) await finish(ending, my);
    else { syncView(); hud(); }
    if (alive(my)) busy = false;
  }

  async function finish(ending, my) {
    if (ending.outcome === 'offer') {
      await pause(350);
      if (!alive(my)) return;
      feedback('no', settings);
      const answer = await loseDialog(null, true);
      if (!alive(my)) return;
      const steps = answer === 'more' && store.gemsBoost().moves > 0 ? addMoves(st, 3) : null;
      if (steps) {
        over = false;
        banner(t('+3 lépés'));
        feedback('star', settings, 2);
        await playBoost('moves', steps);
        return;
      }
      endAttempt(n, false);
      act(answer === 'more' ? 'again' : answer);
      return;
    }
    if (ending.outcome === 'lost') {
      await pause(350);
      if (!alive(my)) return;
      feedback('no', settings);
      act(await loseDialog(ending.info));
      return;
    }
    banner(t('Pálya teljesítve!'));
    feedback('win', settings);
    await pause(950);
    await run(ending.steps, my);
    if (!alive(my)) return;
    await pause(450);
    if (!alive(my)) return;
    act(await winDialog(ending));
  }

  function act(answer) {
    if (!screen.isConnected) return;
    if (answer === 'next') goLevel(n + 1);
    else if (answer === 'again') start();
    else if (answer === 'map') toMap();
  }

  // ---------- Érintés: húzás a szomszéd felé, vagy két koppintás ----------

  function cellAt(x, y) {
    const rect = boardEl.getBoundingClientRect();
    const c = Math.floor((x - rect.left) / cell);
    const r = Math.floor((y - rect.top) / cell);
    if (c < 0 || c >= cols || r < 0 || r >= rows) return -1;
    const i = r * cols + c;
    return st.mask[i] ? i : -1;
  }

  function neighbour(i, dc, dr) {
    const c = colOf(i) + dc;
    const r = rowOf(i) + dr;
    if (c < 0 || c >= cols || r < 0 || r >= rows) return -1;
    const j = r * cols + c;
    return st.mask[j] ? j : -1;
  }

  boardEl.addEventListener('pointerdown', (event) => {
    if (ptr || busy || over || event.button > 0) return;
    if (aiming) {
      event.preventDefault();
      hammerAt(cellAt(event.clientX, event.clientY));
      return;
    }
    const i = cellAt(event.clientX, event.clientY);
    if (i < 0 || !st.gems[i]) { select(-1); return; }
    event.preventDefault();
    if (st.lock[i]) {
      if (selected >= 0) return void trySwap(selected, i);
      shake(obs.chain.get(i));
      feedback('no', settings);
      return;
    }
    clearHint();
    ptr = { id: event.pointerId, x: event.clientX, y: event.clientY, i };
    try { boardEl.setPointerCapture(event.pointerId); } catch { /* nem minden böngésző engedi */ }
  });

  boardEl.addEventListener('pointermove', (event) => {
    if (!ptr || event.pointerId !== ptr.id) return;
    const dx = event.clientX - ptr.x;
    const dy = event.clientY - ptr.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * 0.32) return;
    const from = ptr.i;
    ptr = null;
    try { boardEl.releasePointerCapture(event.pointerId); } catch { /* már elengedte */ }
    const to = Math.abs(dx) > Math.abs(dy) ? neighbour(from, Math.sign(dx), 0) : neighbour(from, 0, Math.sign(dy));
    if (to >= 0) trySwap(from, to);
  });

  boardEl.addEventListener('pointerup', (event) => {
    if (!ptr || event.pointerId !== ptr.id) return;
    const i = ptr.i;
    ptr = null;
    if (busy || over) return;
    const apart = selected >= 0 ? Math.abs(rowOf(selected) - rowOf(i)) + Math.abs(colOf(selected) - colOf(i)) : 0;
    if (selected >= 0 && apart === 1) trySwap(selected, i);
    else select(selected === i ? -1 : i);
  });

  boardEl.addEventListener('pointercancel', () => { ptr = null; });

  // ---------- Ablakok ----------

  function dialog(label, content) {
    return new Promise((resolve) => {
      const close = (answer) => {
        back.remove();
        if (openModal === back) openModal = null;
        resolve(answer);
      };
      const back = h('div', { class: 'modal-back g-modal' },
        h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, content(close)));
      openModal = back;
      overlay().append(back);
    });
  }

  function intro() {
    const chips = goalChips(level);
    chips.update(view);
    const tried = daily ? [0, 0] : store.gemsTries(n);
    return dialog(name, (close) => [
      h('h2', null, name),
      h('p', null, goalText(level)),
      h('div', { class: 'g-goals big' }, chips.chips),
      level.hard ? h('p', { class: 'g-hard' }, 'Nehéz pálya') : null,
      h('p', { class: 'g-count' }, t('{0} lépésed van', level.moves)),
      bonus ? h('p', { class: 'g-gift' }, GIFT_TEXT[bonus]) : null,
      tried[0] ? h('p', { class: 'g-tries' }, t('Eddig {0} próbálkozás, ebből {1} nyert', tried[0], tried[1])) : null,
      level.tip ? h('p', { class: 'g-tip' }, level.tip) : null,
      // Amíg a játékos nem csinált üstököst, a tipp nélküli pályák elején szól róla.
      !level.tip && n >= 4 && level.square !== false && !store.gemsComet()
        ? h('p', { class: 'g-tip' }, 'Új: négy egyforma kő négyzetben üstököst ad. Az üstökös oda repül, ahol a célhoz a legtöbbet segít.') : null,
      h('div', { class: 'actions single' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => close(null) }, 'Kezdés'))]);
  }

  function winDialog({ stars, score, record, best, info, prize }) {
    const opened = n === LEVELS.length && info && info.fresh;   // az utolsó kézzel tervezett pálya: innen a végtelen mód jön
    let note = '';
    if (daily) note = t('Napi sorozat: {0} nap', store.gemsDaily().now);
    else if (info && info.fresh) {
      note = (info.attempts === 1 ? t('Elsőre sikerült!') : t('{0}. próbálkozásra sikerült.', info.attempts))
        + ' ' + t('Győzelmi sorozat: {0}', info.streak);
    }
    [1, 2, 3].filter((k) => k <= stars).forEach((k) => setTimeout(() => feedback('star', settings, k), 220 * k));
    return dialog(t('Pálya teljesítve!'), (close) => [
      h('h2', null, 'Pálya teljesítve!'),
      h('div', { class: 'g-bigstars' }, [1, 2, 3].map((k) => {
        const el = starSvg(k <= stars ? 'on' : null);
        el.style.animationDelay = k * 0.22 + 's';
        return el;
      })),
      h('div', { class: 'result g-two' },
        h('div', null, h('b', null, fmt(score)), h('span', null, 'Pontszám')),
        h('div', null, h('b', null, fmt(best)), h('span', null, 'Legjobb'))),
      record ? h('div', { class: 'records' }, 'Új rekord!') : null,
      note ? h('p', { class: 'g-gift' }, note) : null,
      prize ? h('p', { class: 'g-gift prize' }, prize) : null,
      opened ? h('p', { class: 'g-tip' }, 'Megnyílt a végtelen mód: innen a gép állítja össze a pályákat, és sosem fogynak el.') : null,
      h('div', { class: 'stack' },
        daily ? null : h('button', { class: 'btn primary wide', type: 'button', onclick: () => close('next') }, 'Következő pálya'),
        h('button', { class: 'btn wide' + (daily ? ' primary' : ''), type: 'button', onclick: () => close('again') }, 'Újra'),
        h('button', { class: 'btn wide', type: 'button', onclick: () => close('map') }, 'Pályák'))]);
  }

  // `offer`: a lépések fogytak el, és van +3 lépés a készletben – a vesztés még nincs elkönyvelve.
  function loseDialog(info, offer) {
    const chips = goalChips(level);
    chips.update(view);
    const risk = offer && !daily && !store.gemsLevel(n) ? store.gemsStreak().now : 0;
    const title = st.boom ? 'Lejárt egy időzített kő' : st.stuck ? 'Nincs több lehetséges lépés' : 'Elfogytak a lépések';
    return dialog(t(title), (close) => [
      h('h2', null, title),
      info && info.broke ? h('p', { class: 'g-gift lost' }, t('A győzelmi sorozatod megszakadt ({0}).', info.broke)) : null,
      risk ? h('p', { class: 'g-gift lost' }, t('Ha most feladod, a győzelmi sorozatod megszakad ({0}).', risk)) : null,
      h('p', null, 'Ennyi hiányzott a célhoz:'),
      h('div', { class: 'g-goals big' }, chips.chips),
      h('div', { class: 'stack' },
        offer ? h('button', { class: 'btn primary wide g-more', type: 'button', onclick: () => close('more') },
          boostIcon('moves'), t('+3 lépés (van {0})', store.gemsBoost().moves)) : null,
        h('button', { class: 'btn wide' + (offer ? '' : ' primary'), type: 'button', onclick: () => close('again') }, 'Újra'),
        h('button', { class: 'btn wide', type: 'button', onclick: () => close('map') }, 'Pályák'))]);
  }

  // ---------- Indítás, újrakezdés, kilépés ----------

  function start() {
    token++;
    busy = false;
    over = false;
    selected = -1;
    ptr = null;
    clearHint();
    aim(false);
    abandonAttempt(n);   // ha itt félbemaradt egy próbálkozás (kilépés, újrakezdés), az vesztésnek számít
    const save = store.getGemsSave(n);
    if (save && save.n === n) store.clearGemsSave(n);
    // A gyártott pályán a kezdőállás azok közül kerül ki, amelyekből a gép a lépéskereten belül nyert.
    const seeds = level.seeds || [];
    const seed = seeds.length ? seeds[newSeed() % seeds.length] : newSeed();
    st = createGame(level, seed);
    // Győzelmi sorozat jutalma: néhány különleges kővel indul a pálya.
    bonus = bonusTier(n);
    const gifts = bonus ? addBonus(st, bonus, seed) : [];
    syncView();
    build();
    hud();
    for (const i of gifts) { const el = elAt(i); if (el) born(el); }
  }

  async function again() {
    if (busy) return;
    // Mentés akkor van, ha a próbálkozás már elkezdődött (lépéssel vagy segítséggel).
    const begun = store.getGemsSave(n);
    if (!over && begun && begun.n === n) {
      // Új pályán a feladás vesztésnek számít: erről előre szól.
      const costly = !daily && !store.gemsLevel(n) && store.gemsStreak().now > 0;
      const text = costly ? 'A mostani állás elvész, és a győzelmi sorozatod megszakad.' : 'A mostani állás elvész.';
      const yes = await confirmDialog({ title: 'Újrakezded a pályát?', text, ok: 'Újra' });
      if (!yes || !screen.isConnected) return;
    }
    start();
  }

  function toMap() {
    if (history.state && history.state.inside) { history.back(); return; }
    history.replaceState(null, '', '#/gems');
    ctx.rerender();
  }

  function goLevel(k) {
    history.replaceState(history.state, '', '#/gems/' + k);
    ctx.rerender();
  }

  // A tábla akkora, amekkora kifér: a mezők négyzetek, álló és fekvő nézetben is.
  const resizer = new ResizeObserver(() => {
    const w = areaEl.clientWidth - 12;
    const hgt = areaEl.clientHeight - 12;
    const size = Math.max(22, Math.min(76, Math.floor(Math.min(w / cols, hgt / rows))));
    if (size === cell) return;
    cell = size;
    layout();
  });
  resizer.observe(areaEl);

  // Félbehagyott pálya folytatása, különben új kezdés a cél bemutatásával.
  const save = store.getGemsSave(n);
  const restored = save && save.n === n ? restoreGame(level, save.st) : null;
  if (restored) {
    st = restored;
    syncView();
    build();
    hud();
    stockHud();
  } else {
    // Ha volt itt mentés, de nem tölthető vissza (régebbi változatból maradt), az nem számít feladásnak.
    if (save && save.n === n && store.gemsOpen() === n) store.setGemsOpen(0);
    start();
    intro();
  }

  screen.cleanup = () => {
    token++;
    resizer.disconnect();
    clearTimeout(hintTimer);
    if (openModal) openModal.remove();
  };

  return screen;
}

export function gemsScreen(ctx, arg) {
  const unlocked = store.gemsUnlocked(Infinity);
  // A napi pálya csak a saját címén érhető el, és mindig a mai.
  const daily = arg === 'daily';
  const kept = daily && resumeDaily ? store.getGemsSave(resumeDaily) : null;
  const again = kept && kept.n === resumeDaily && levelFor(resumeDaily) ? resumeDaily : 0;
  resumeDaily = 0;
  const n = daily ? (unlocked > DAILY_FROM ? again || DAILY_BASE + dayNumber() : NaN) : Number(arg);
  if (Number.isInteger(n) && n >= 1 && (daily || n <= unlocked)) {
    const level = levelFor(n);
    return level ? playLevel(ctx, n, level) : makingScreen(ctx, n);
  }
  return mapScreen(ctx);
}

// A főmenü csempéjéhez: hány csillag van meg, és van-e félbehagyott pálya.
export function gemsProgress() {
  const totals = store.gemsTotals();
  return { stars: totals.stars, max: Math.max(LEVELS.length, totals.top) * 3, saved: Boolean(store.getGemsSave()) || dailySaved() };
}
