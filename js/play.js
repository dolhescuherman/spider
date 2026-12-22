// Játékképernyő: fejléc (idő, lépés, pont), asztal, gombsor, mentés és a parti vége.

import * as store from './store.js';
import { h, toast, formatTime } from './dom.js';
import { t } from './i18n.js';
import { GAME_INFO, LEVELS, LEVEL_NAMES, levelOptions } from './catalog.js';
import { seg } from './screens.js';
import { GAME_MODULES } from './games/index.js';
import { Board } from './board.js';
import { installSuitSprite, newSeed } from './cards.js';
import { feedback } from './sound.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const RECORD_NAMES = { time: 'legjobb idő', moves: 'legkevesebb lépés', score: 'legjobb pontszám' };

function resultDialog({ time, moves, score, records, level }) {
  return new Promise((resolve) => {
    const close = (answer) => { back.remove(); resolve(answer); };
    const cell = (value, label) => h('div', null, h('b', null, value), h('span', null, label));
    const back = h('div', { class: 'modal-back' },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Nyertél' },
        h('h2', null, 'Nyertél!'),
        h('p', { class: 'level-about' }, t('{0} fokozat', t(level))),
        h('div', { class: 'result' },
          cell(formatTime(time), 'idő'), cell(String(moves), 'lépés'),
          score === undefined ? null : cell(String(score), 'pont')),
        records.length
          ? h('div', { class: 'records' }, t('Új rekord: {0}', records.map((r) => t(RECORD_NAMES[r])).join(', ')))
          : null,
        h('div', { class: 'actions' },
          h('button', { class: 'btn', type: 'button', onclick: () => close('menu') }, 'Főmenü'),
          h('button', { class: 'btn primary', type: 'button', onclick: () => close('new') }, 'Új játék'))));
    document.getElementById('overlay').append(back);
  });
}

// Új játék ablak: fokozat, új leosztás, ugyanaz újra, vagy (számozott játéknál) egy megadott számú leosztás.
function newGameDialog({ gameId, warn, range }) {
  return new Promise((resolve) => {
    // A választott fokozat csak akkor lép életbe, ha tényleg új parti indul (Mégse esetén nem).
    let level = store.gameLevel(gameId);
    const close = (answer) => {
      back.remove();
      if (answer) store.setGameLevel(gameId, level);
      resolve(answer);
    };
    const levels = GAME_INFO[gameId].levels;
    const about = h('p', { class: 'level-about' }, levels[level].about);
    const levelPick = seg(level, LEVELS, (v) => { level = v; about.textContent = t(levels[v].about); });
    const number = range
      ? h('input', {
        class: 'text-input', type: 'number', inputmode: 'numeric', min: range[0], max: range[1],
        placeholder: range[0] + '–' + range[1], 'aria-label': 'Leosztás száma',
      })
      : null;
    const pick = () => {
      const n = Math.floor(Number(number.value));
      if (n >= range[0] && n <= range[1]) close({ seed: n });
      else number.focus();
    };
    const back = h('div', { class: 'modal-back', onclick: (e) => { if (e.target === back) close(null); } },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Új játék' },
        h('h2', null, 'Új játék'),
        warn ? h('p', null, 'A mostani parti vereségnek számít a statisztikában.') : null,
        h('div', { class: 'level-pick' }, levelPick, about),
        h('div', { class: 'stack' },
          h('button', { class: 'btn primary wide', type: 'button', onclick: () => close({ seed: null }) }, 'Új leosztás'),
          h('button', { class: 'btn wide', type: 'button', onclick: () => close({ same: true }) }, 'Ugyanez a leosztás újra'),
          number
            ? h('div', { class: 'pick' }, number, h('button', { class: 'btn', type: 'button', onclick: pick }, 'Ez a szám'))
            : null,
          h('button', { class: 'btn quiet wide', type: 'button', onclick: () => close(null) }, 'Mégse'))));
    document.getElementById('overlay').append(back);
  });
}

export function playScreen(ctx, gameId) {
  const game = GAME_MODULES[gameId];

  installSuitSprite();
  const settings = store.get().settings;
  const saved = store.getSave(gameId);

  let elapsed = 0;        // másodperc
  let closeToast = null;
  let keepDeal = false;   // igaz, amíg a játékos a Szabályok képernyőn jár
  let board = null;

  const timeEl = h('b', null, '0:00');
  const movesEl = h('b', null, '0');
  const scoreEl = h('b', null, '0');
  const undoBtn = h('button', { class: 'btn', type: 'button', onclick: () => board.undo() }, 'Visszavonás');
  const hintBtn = h('button', { class: 'btn', type: 'button', onclick: () => showHint() }, 'Tipp');
  const newBtn = h('button', { class: 'btn', type: 'button', onclick: () => askNewGame() }, 'Új játék');
  const boardEl = h('div', { class: 'board' });
  const titleEl = h('b', null, GAME_INFO[gameId].name);
  const levelEl = h('small', null, '');

  const screen = h('div', { class: 'screen game' },
    h('header', { class: 'hud' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Főmenü', onclick: () => ctx.back() }, '‹'),
      h('div', { class: 'title' }, titleEl, levelEl),
      h('div', { class: 'stats' },
        settings.showTimer ? h('span', null, timeEl) : null,
        h('span', null, movesEl, ' lépés'),
        settings.showScore && !GAME_INFO[gameId].noScore ? h('span', null, scoreEl, ' pont') : null),
      h('button', { class: 'icon-btn help', type: 'button', 'aria-label': 'Szabályok', onclick: () => { keepDeal = true; ctx.go('rules/' + gameId); } }, '?')),
    boardEl,
    h('footer', { class: 'toolbar' }, newBtn, undoBtn, hintBtn));

  const hideToast = () => { if (closeToast) { closeToast(); closeToast = null; } };
  const inProgress = () => board.moves > 0 && !board.won;

  function refresh() {
    titleEl.textContent = t(GAME_INFO[gameId].name) + (game.title ? ' ' + game.title(board.seed) : '');
    levelEl.textContent = t(LEVEL_NAMES[levelOf()]);
    timeEl.textContent = formatTime(elapsed);
    movesEl.textContent = String(board.moves);
    scoreEl.textContent = String(board.score);
    undoBtn.disabled = !board.canUndo;
  }

  function persist() {
    if (!board || !board.state) return;
    // Érintetlen leosztást nem ment el, így a főmenüben csak valódi félbehagyott partinál van „Folytatás”.
    // Kivétel: ha a játékos csak a szabályokat nézi meg, visszatérve ugyanazt a leosztást kapja.
    if (board.won || (board.moves === 0 && !keepDeal)) { if (store.getSave(gameId)) store.clearSave(gameId); }
    else store.putSave(gameId, { ...board.toSave(), time: Math.floor(elapsed) });
  }

  function start(options) {
    hideToast();
    if (board) board.destroy();
    boardEl.replaceChildren();
    board = new Board(boardEl, game, options, settings, {
      onChange: () => { hideToast(); refresh(); persist(); },
      onFeedback: (kind) => feedback(kind, settings),
      onStuck: () => {
        closeToast = toast('Úgy tűnik, nincs több lépés.', 'Új játék', () => { closeToast = null; askNewGame(); }, 'Később');
      },
      onMessage: (text) => {
        hideToast();
        const close = toast(text);
        closeToast = close;
        setTimeout(() => { if (closeToast === close) hideToast(); }, 2600);
      },
      onWin: (delay) => finish(delay),
    });
  }

  // A parti fokozata (a régebbi, fokozat nélküli mentés Könnyűnek számít).
  const levelOf = () => (board && board.options.level) || 'easy';

  // Ahol nincs pontozás (FreeCell), ott pontszámot és pontrekordot sem jegyzünk fel.
  const scoreOf = () => (GAME_INFO[gameId].noScore ? undefined : board.score);

  // seed: a leosztás száma; ha nincs megadva, véletlen. A fokozat mindig a most beállított.
  function newGame(countLoss, seed = null) {
    if (countLoss && inProgress()) {
      // Ahol a parti kezdőponttal indul (Spider), ott a feladott parti pontja nem lehet rekord.
      const score = board.state.x.startScore ? undefined : scoreOf();
      store.recordResult(gameId, levelOf(), { won: false, time: elapsed, moves: board.moves, score });
    }
    elapsed = 0;
    start(levelOptions(gameId, store.gameLevel(gameId)));
    board.newGame(seed ?? (game.randomSeed ? game.randomSeed() : newSeed()));
  }

  async function askNewGame() {
    if (board.busy) return;     // automatikus felrakás közben még nem dőlt el a parti
    const choice = await newGameDialog({ gameId, warn: inProgress(), range: game.seedRange });
    if (!choice || !screen.isConnected) return;
    newGame(true, choice.same ? board.seed : choice.seed);
  }

  // A tipp csak biztosan hasznos lépést mutat; ha ilyet nem talál, az még nem jelenti, hogy vége a partinak.
  function showHint() {
    if (board.busy || board.won) return;     // éppen magától rakja fel a lapokat
    if (!board.showHint()) board.hooks.onMessage('Most nem találok biztosan jó lépést.');
  }

  // A győzelem azonnal bekerül a statisztikába; az ablak megvárja, míg az utolsó lap is a helyére ér.
  async function finish(delay) {
    const wonBoard = board;
    const result = { won: true, time: Math.floor(elapsed), moves: board.moves, score: scoreOf() };
    const records = store.recordResult(gameId, levelOf(), result);
    store.clearSave(gameId);
    const level = LEVEL_NAMES[levelOf()];
    refresh();
    await sleep(delay);
    if (board !== wonBoard || !screen.isConnected) return;
    for (const open of document.querySelectorAll('#overlay .modal-back')) open.remove();
    feedback('win', settings);
    const answer = await resultDialog({ ...result, records, level });
    if (!screen.isConnected) return;
    if (answer === 'new') newGame(false);
    else ctx.back();
  }

  // Félbehagyott parti folytatása, vagy új leosztás.
  if (saved && saved.options) {
    start({ ...saved.options });
    elapsed = Number(saved.time) || 0;
    if (!board.loadSave(saved)) newGame(false);
  } else {
    newGame(false);
  }

  // Az óra csak akkor jár, ha a parti elindult, és az app látszik.
  const clock = setInterval(() => {
    if (document.visibilityState !== 'visible' || !inProgress() || board.busy) return;
    elapsed += 1;
    timeEl.textContent = formatTime(elapsed);
  }, 1000);

  // Ha az app háttérbe kerül vagy bezárják, az állás az eltelt idővel együtt elmentődik.
  const onHide = () => { if (document.visibilityState === 'hidden') persist(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', persist);

  screen.cleanup = () => {
    clearInterval(clock);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', persist);
    hideToast();
    persist();
    board.destroy();
  };

  return screen;
}
