// A sakk képernyője: tábla, bábuk mozgatása koppintással vagy húzással, gépi ellenfél, mentés.

import * as store from '../store.js';
import { h } from '../dom.js';
import { t } from '../i18n.js';
import { LEVELS, LEVEL_NAMES } from '../catalog.js';
import { seg } from '../screens.js';
import { feedback } from '../sound.js';
import {
  Chess, WHITE, BLACK, KNIGHT, BISHOP, ROOK, QUEEN, KING,
  mFrom, mTo, mPromo, mFlag, F_EP, F_CASTLE_K, F_CASTLE_Q,
} from './engine.js';
import { pieceSvg } from './pieces.js';

const DRAG_START = 7;     // ennyi képpont elmozdulás után számít húzásnak a koppintás
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const overlay = () => document.getElementById('overlay');

// A bábuk betűi a lépéslistában (magyarul K V B F H, angolul K Q R B N).
function letters() {
  const s = t('KVBFH');
  return { [KING]: s[0], [QUEEN]: s[1], [ROOK]: s[2], [BISHOP]: s[3], [KNIGHT]: s[4] };
}

// A gép megkérdezése. Külön szálon (Web Worker) gondolkodik; ha az nem indítható, a fő szálon számol.
function createThinker() {
  let worker = null;
  let broken = false;
  let nextId = 1;
  const pending = new Map();

  const local = (moves, level) => new Promise((resolve) => {
    setTimeout(async () => {
      const { think } = await import('./ai.js');
      const game = new Chess();
      for (const m of moves) game.make(m);
      resolve(think(game, level));
    }, 30);
  });

  function ask(moves, level) {
    if (broken) return local(moves, level);
    try {
      if (!worker) {
        worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
        worker.onmessage = (event) => {
          const job = pending.get(event.data.id);
          if (!job) return;
          pending.delete(event.data.id);
          job.resolve(event.data.move);
        };
        worker.onerror = () => {
          broken = true;
          worker = null;
          for (const job of pending.values()) local(job.moves, job.level).then(job.resolve);
          pending.clear();
        };
      }
      return new Promise((resolve) => {
        const id = nextId++;
        pending.set(id, { resolve, moves, level });
        worker.postMessage({ id, moves, level });
      });
    } catch {
      broken = true;
      return local(moves, level);
    }
  }

  function stop() {
    if (worker) worker.terminate();
    worker = null;
    pending.clear();
  }

  return { ask, stop };
}

// ---------- Ablakok ----------

function newChessDialog({ warn, opts }) {
  return new Promise((resolve) => {
    let { mode, level, color, autoFlip } = opts;
    const close = (answer) => { back.remove(); resolve(answer); };

    const aiBox = h('div', { class: 'opt-box' },
      h('span', { class: 'cap' }, 'Szint'),
      seg(level, LEVELS, (v) => { level = v; }),
      h('span', { class: 'cap' }, 'Melyik színnel játszol?'),
      seg(color, [['w', 'Világossal'], ['b', 'Sötéttel'], ['random', 'Véletlen']], (v) => { color = v; }));
    const twoBox = h('div', { class: 'opt-box' },
      h('div', { class: 'opt-row' },
        h('span', null, 'A tábla forduljon a soron lévő felé'),
        h('label', { class: 'switch' },
          h('input', {
            type: 'checkbox', checked: autoFlip, 'aria-label': 'A tábla forduljon a soron lévő felé',
            onchange: (e) => { autoFlip = e.target.checked; },
          }),
          h('span'))));
    const sync = () => { aiBox.hidden = mode !== 'ai'; twoBox.hidden = mode !== 'two'; };
    sync();

    const back = h('div', { class: 'modal-back', onclick: (e) => { if (e.target === back) close(null); } },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Új parti' },
        h('h2', null, 'Új parti'),
        warn ? h('p', null, 'A mostani parti vereségnek számít a statisztikában.') : null,
        seg(mode, [['ai', 'Gép ellen'], ['two', 'Két játékos']], (v) => { mode = v; sync(); }),
        aiBox,
        twoBox,
        h('div', { class: 'actions' },
          h('button', { class: 'btn quiet', type: 'button', onclick: () => close(null) }, 'Mégse'),
          h('button', { class: 'btn primary', type: 'button', onclick: () => close({ mode, level, color, autoFlip }) }, 'Indítás'))));
    overlay().append(back);
  });
}

// Gyalogátváltozás: melyik bábu legyen. Az ablak mellé koppintva a lépés elmarad (null).
function promotionDialog(white) {
  return new Promise((resolve) => {
    // Telefonon a mezőre koppintás „click” jelzése már erre az ablakra érkezne, és rögtön bezárná vagy választana.
    const opened = performance.now();
    const close = (answer) => {
      if (performance.now() - opened < 350) return;
      back.remove();
      resolve(answer);
    };
    const names = { [QUEEN]: 'Vezér', [ROOK]: 'Bástya', [BISHOP]: 'Futó', [KNIGHT]: 'Huszár' };
    const back = h('div', { class: 'modal-back', onclick: (e) => { if (e.target === back) close(null); } },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Melyik bábu legyen?' },
        h('h2', null, 'Melyik bábu legyen?'),
        h('div', { class: 'promo ' + (white ? 'pw' : 'pb') },
          [QUEEN, ROOK, BISHOP, KNIGHT].map((type) =>
            h('button', { type: 'button', 'aria-label': names[type], onclick: () => close(type) }, pieceSvg(type))))));
    overlay().append(back);
  });
}

function endDialog({ title, text }) {
  return new Promise((resolve) => {
    const close = (answer) => { back.remove(); resolve(answer); };
    const back = h('div', { class: 'modal-back' },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        h('h2', null, title),
        h('p', null, text),
        h('div', { class: 'stack' },
          h('button', { class: 'btn primary wide', type: 'button', onclick: () => close('new') }, 'Új parti'),
          h('button', { class: 'btn wide', type: 'button', onclick: () => close('view') }, 'Tábla megnézése'),
          h('button', { class: 'btn wide', type: 'button', onclick: () => close('menu') }, 'Főmenü'))));
    overlay().append(back);
  });
}

const END_TEXT = {
  mate: 'Matt.',
  stalemate: 'Patt: nincs szabályos lépés, de sakk sincs.',
  repetition: 'Háromszor állt elő ugyanaz az állás.',
  fifty: '50 lépés telt el ütés és gyaloglépés nélkül.',
  material: 'Nincs elég bábu a matthoz.',
};

// ---------- Képernyő ----------

export function chessScreen(ctx) {
  const settings = store.get().settings;
  const game = new Chess();
  const thinker = createThinker();

  let opts = { ...store.chessOpts() };
  let human = WHITE;        // gép elleni partiban a játékos színe
  let flipped = false;      // igaz, ha sötét van alul
  let moves = [];
  let sans = [];
  let legal = [];
  let selected = -1;
  let targets = [];
  let over = null;
  let thinking = false;
  let hinting = false;
  let token = 0;            // minden új állásnál nő: a régi kérdésekre érkező válasz így felismerhető és eldobható
  let hintMove = 0;
  let hintTimer = 0;
  let ptr = null;
  const pieces = new Map(); // mező -> a rajta álló bábu eleme

  const titleEl = h('b', null, 'Sakk');
  const subEl = h('small', null, '');
  const statusEl = h('span', { role: 'status' }, '');
  const boardEl = h('div', { class: 'chess-board', role: 'img', 'aria-label': 'Sakktábla' });
  boardEl.dataset.anim = settings.anim;
  const movesEl = h('div', { class: 'chess-moves' });
  const areaEl = h('div', { class: 'chess-area' }, boardEl);
  const newBtn = h('button', { class: 'btn', type: 'button', onclick: () => askNew() }, 'Új játék');
  const undoBtn = h('button', { class: 'btn', type: 'button', onclick: () => undo() }, 'Visszavonás');
  const hintBtn = h('button', { class: 'btn', type: 'button', onclick: () => showHint() }, 'Tipp');
  const flipBtn = h('button', { class: 'btn', type: 'button', onclick: () => { if (!ptr) { flipped = !flipped; layoutBoard(false); } } }, 'Fordít');

  const screen = h('div', { class: 'screen game chess' },
    h('header', { class: 'hud' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Főmenü', onclick: () => ctx.back() }, '‹'),
      h('div', { class: 'title' }, titleEl, subEl),
      h('button', { class: 'icon-btn help', type: 'button', 'aria-label': 'Szabályok', onclick: () => ctx.go('rules/chess') }, '?'),
      h('div', { class: 'stats chess-status' }, statusEl)),
    areaEl,
    movesEl,
    h('footer', { class: 'toolbar' }, newBtn, undoBtn, hintBtn, flipBtn));

  // A 64 mező. A helyüket (és a bábukét) a tábla állása adja: fordított táblánál minden tükröződik.
  const squares = new Map();
  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const el = h('div', { class: 'sq ' + ((rank + file) % 2 ? 'light' : 'dark') },
        h('i', { class: 'cf' }, 'abcdefgh'[file]),
        h('i', { class: 'cr' }, String(rank + 1)));
      squares.set(rank * 16 + file, el);
      boardEl.append(el);
    }
  }

  const colOf = (sq) => (flipped ? 7 - (sq & 7) : sq & 7);
  const rowOf = (sq) => (flipped ? sq >> 4 : 7 - (sq >> 4));
  const put = (el, sq) => { el.style.transform = 'translate(' + colOf(sq) * 100 + '%,' + rowOf(sq) * 100 + '%)'; };

  function layoutBoard(animate) {
    if (!animate) boardEl.classList.add('no-anim');
    for (const [sq, el] of squares) {
      put(el, sq);
      el.classList.toggle('edge-b', rowOf(sq) === 7);
      el.classList.toggle('edge-l', colOf(sq) === 0);
    }
    for (const [sq, el] of pieces) put(el, sq);
    if (!animate) { void boardEl.offsetWidth; boardEl.classList.remove('no-anim'); }
  }

  function rebuildPieces() {
    for (const el of pieces.values()) el.remove();
    pieces.clear();
    for (const sq of squares.keys()) {
      const p = game.b[sq];
      if (!p) continue;
      const el = h('div', { class: 'pc ' + (p < 8 ? 'pw' : 'pb') }, pieceSvg(p & 7));
      pieces.set(sq, el);
      boardEl.append(el);
    }
  }

  // A mezők jelölései: utolsó lépés, kijelölt bábu és lehetséges lépései, sakk, tipp.
  function marks() {
    for (const el of squares.values()) el.classList.remove('last', 'sel', 'dot', 'ring', 'check', 'glow');
    const last = moves.length ? moves[moves.length - 1] : 0;
    if (last) { squares.get(mFrom(last)).classList.add('last'); squares.get(mTo(last)).classList.add('last'); }
    if (selected >= 0) squares.get(selected).classList.add('sel');
    for (const m of targets) {
      const capture = game.b[mTo(m)] !== 0 || mFlag(m) === F_EP;
      squares.get(mTo(m)).classList.add(capture ? 'ring' : 'dot');
      // Sáncnál a bástya is meg van jelölve: arra koppintva is lehet sáncolni.
      const flag = mFlag(m);
      if (flag === F_CASTLE_K) squares.get(mTo(m) + 1).classList.add('ring');
      else if (flag === F_CASTLE_Q) squares.get(mTo(m) - 2).classList.add('ring');
    }
    if (game.inCheck()) squares.get(game.king[game.turn >> 3]).classList.add('check');
    if (hintMove) { squares.get(mFrom(hintMove)).classList.add('glow'); squares.get(mTo(hintMove)).classList.add('glow'); }
  }

  function status() {
    subEl.textContent = opts.mode === 'ai' ? t('Gép ellen') + ' · ' + t(LEVEL_NAMES[opts.level]) : t('Két játékos');
    let text;
    if (over) text = over.winner === null ? 'Döntetlen' : over.winner === WHITE ? 'Világos nyert' : 'Sötét nyert';
    else if (thinking) text = 'A gép gondolkodik…';
    else if (game.inCheck()) text = game.turn === WHITE ? 'Világos lép – sakk!' : 'Sötét lép – sakk!';
    else text = game.turn === WHITE ? 'Világos lép' : 'Sötét lép';
    statusEl.textContent = t(text);
    undoBtn.disabled = Boolean(over) || !canUndo();
    hintBtn.disabled = !canAct();
  }

  function movesLine() {
    const parts = [];
    sans.forEach((san, i) => {
      if (i % 2 === 0) parts.push(h('i', null, (i / 2 + 1) + '.'));
      parts.push(h('b', null, san));
    });
    movesEl.replaceChildren(...parts);
    movesEl.scrollLeft = movesEl.scrollWidth;
    movesEl.scrollTop = movesEl.scrollHeight;
  }

  function refreshAll() {
    legal = game.legalMoves();
    selected = -1;
    targets = [];
    clearHint();
    rebuildPieces();
    layoutBoard(false);
    marks();
    status();
    movesLine();
  }

  function clearHint() {
    clearTimeout(hintTimer);
    hintMove = 0;
  }

  const canAct = () => !over && !thinking && (opts.mode === 'two' || game.turn === human);
  // Az első pár lépés után még büntetlenül újra lehet kezdeni; onnantól a feladott parti vereség.
  const inProgress = () => !over && moves.length >= 6;

  function canUndo() {
    if (!moves.length) return false;
    // Gép ellen a saját lépésünket vesszük vissza: ha a gép már válaszolt, azzal együtt.
    if (opts.mode === 'ai' && game.turn === human && moves.length < 2) return false;
    return true;
  }

  function save() {
    if (over || !moves.length) { store.clearChessSave(); return; }
    store.putChessSave({ v: 1, opts, human, flipped, moves: moves.slice() });
  }

  // ---------- Lépés ----------

  // Végrehajt egy lépést a táblán és a képernyőn (a bábu odacsúszik).
  function play(m) {
    const from = mFrom(m);
    const to = mTo(m);
    const flag = mFlag(m);
    const us = game.turn;
    const capSq = flag === F_EP ? (us === WHITE ? to - 16 : to + 16) : to;

    sans.push(game.san(m, letters()));
    game.make(m);
    moves.push(m);

    const taken = pieces.get(capSq);
    if (taken) { taken.remove(); pieces.delete(capSq); }
    const el = pieces.get(from);
    pieces.delete(from);
    pieces.set(to, el);
    if (mPromo(m)) el.replaceChildren(pieceSvg(mPromo(m)));
    el.classList.add('moving');
    setTimeout(() => el.classList.remove('moving'), 260);
    put(el, to);
    if (flag === F_CASTLE_K || flag === F_CASTLE_Q) {
      const rookFrom = flag === F_CASTLE_K ? to + 1 : to - 2;
      const rookTo = flag === F_CASTLE_K ? to - 1 : to + 1;
      const rook = pieces.get(rookFrom);
      pieces.delete(rookFrom);
      pieces.set(rookTo, rook);
      put(rook, rookTo);
    }
    feedback(taken ? 'deal' : 'move', settings);
  }

  function commit(m) {
    token++;
    play(m);
    legal = game.legalMoves();
    selected = -1;
    targets = [];
    clearHint();
    over = game.result();
    marks();
    status();
    movesLine();
    save();
    if (over) { finish(); return; }
    if (opts.mode === 'two' && opts.autoFlip && flipped !== (game.turn === BLACK)) {
      const my = token;
      const turnBoard = () => {
        if (my !== token || !screen.isConnected) return;
        if (ptr) { setTimeout(turnBoard, 150); return; }   // húzás közben nem fordul el a tábla az ujj alatt
        flipped = game.turn === BLACK;
        layoutBoard(true);
      };
      setTimeout(turnBoard, 450);
    }
    if (opts.mode === 'ai' && game.turn !== human) askAi();
  }

  // Sánc a bástya felől: ha a `from` mezőn álló király a `to` mezőn álló saját bástyával sáncolhat,
  // visszaadja a sánc lépését (különben 0).
  function castleWith(from, to) {
    if (from < 0 || to < 0 || from === to) return 0;
    const want = to > from ? F_CASTLE_K : F_CASTLE_Q;
    for (const m of legal) {
      if (mFrom(m) !== from || mFlag(m) !== want) continue;
      const rookSq = want === F_CASTLE_K ? mTo(m) + 1 : mTo(m) - 2;
      if (rookSq === to) return m;
    }
    return 0;
  }

  async function tryMove(from, to, draggedEl) {
    const options = legal.filter((m) => mFrom(m) === from && mTo(m) === to);
    if (!options.length) {
      // A királyt a saját bástyájára húzták: sánc.
      const castle = castleWith(from, to);
      if (!castle) return false;
      commit(castle);
      return true;
    }
    let move = options[0];
    if (options.length > 1) {
      // Gyalogátváltozás: a játékos választ bábut.
      const my = token;
      const type = await promotionDialog(game.turn === WHITE);
      if (my !== token || !screen.isConnected) return true;
      if (!type) { if (draggedEl) put(draggedEl, from); return true; }
      move = options.find((m) => mPromo(m) === type);
    }
    commit(move);
    return true;
  }

  function select(sq) {
    selected = sq;
    targets = sq < 0 ? [] : legal.filter((m) => mFrom(m) === sq);
    marks();
  }

  async function askAi() {
    thinking = true;
    const my = token;
    status();
    const started = Date.now();
    const move = await thinker.ask(moves.slice(), opts.level);
    const wait = 450 - (Date.now() - started);       // a gép ne lépjen villámgyorsan, az zavaró
    if (wait > 0) await sleep(wait);
    if (my !== token || !screen.isConnected) return;
    thinking = false;
    if (!legal.includes(move)) { status(); return; }
    commit(move);
  }

  async function showHint() {
    if (!canAct() || hinting) return;
    hinting = true;
    const my = token;
    const move = await thinker.ask(moves.slice(), 'hint');
    hinting = false;
    if (my !== token || !screen.isConnected || !legal.includes(move)) return;
    clearHint();
    hintMove = move;
    marks();
    hintTimer = setTimeout(() => { hintMove = 0; marks(); }, 2200);
  }

  function undo() {
    if (over || !canUndo()) return;
    const count = opts.mode === 'ai' && game.turn === human ? 2 : 1;
    if (thinking || hinting) { thinker.stop(); thinking = false; hinting = false; }
    token++;
    for (let i = 0; i < count && moves.length; i++) { game.unmake(); moves.pop(); sans.pop(); }
    if (opts.mode === 'two' && opts.autoFlip) flipped = game.turn === BLACK;
    refreshAll();
    save();
    if (opts.mode === 'ai' && game.turn !== human) askAi();
  }

  // ---------- Parti eleje és vége ----------

  function start(next) {
    thinker.stop();
    token++;
    thinking = false;
    hinting = false;
    opts = { ...next };
    store.setChessOpts(opts);
    game.reset();
    moves = [];
    sans = [];
    over = null;
    human = opts.color === 'b' ? BLACK : opts.color === 'random' ? (Math.random() < 0.5 ? WHITE : BLACK) : WHITE;
    flipped = opts.mode === 'ai' && human === BLACK;
    store.clearChessSave();
    refreshAll();
    if (opts.mode === 'ai' && game.turn !== human) askAi();
  }

  async function askNew() {
    const lossAtStake = opts.mode === 'ai' && inProgress();
    const choice = await newChessDialog({ warn: lossAtStake, opts });
    if (!choice || !screen.isConnected) return;
    if (lossAtStake && inProgress()) store.recordChess(opts.level, 'lost');
    start(choice);
  }

  async function finish() {
    store.clearChessSave();
    let title;
    if (opts.mode === 'ai') {
      const outcome = over.winner === null ? 'drawn' : over.winner === human ? 'won' : 'lost';
      store.recordChess(opts.level, outcome);
      title = { won: 'Nyertél!', drawn: 'Döntetlen', lost: 'Vesztettél' }[outcome];
      if (outcome === 'won') feedback('win', settings);
    } else {
      title = over.winner === null ? 'Döntetlen' : over.winner === WHITE ? 'Világos nyert' : 'Sötét nyert';
      if (over.winner !== null) feedback('win', settings);
    }
    const my = token;
    await sleep(650);
    if (my !== token || !screen.isConnected) return;
    for (const open of overlay().querySelectorAll('.modal-back')) open.remove();   // pl. a közben megnyitott Új parti ablak
    const answer = await endDialog({ title, text: END_TEXT[over.type] });
    if (!screen.isConnected) return;
    if (answer === 'new') askNew();
    else if (answer === 'menu') ctx.back();
  }

  // Félbehagyott parti visszatöltése: a mentett lépéseket újrajátssza, és közben ellenőrzi őket.
  function restore(saved) {
    try {
      if (!saved || saved.v !== 1 || !Array.isArray(saved.moves) || !saved.moves.length) return false;
      game.reset();
      const list = [];
      const names = [];
      for (const m of saved.moves) {
        if (!Number.isInteger(m) || !game.legalMoves().includes(m)) { game.reset(); return false; }
        names.push(game.san(m, letters()));
        game.make(m);
        list.push(m);
      }
      if (game.result()) { game.reset(); return false; }
      const o = saved.opts || {};
      opts = { ...store.chessOpts(), ...o };
      human = saved.human === BLACK ? BLACK : WHITE;
      flipped = opts.mode === 'two' && opts.autoFlip ? game.turn === BLACK : Boolean(saved.flipped);
      moves = list;
      sans = names;
      over = null;
      return true;
    } catch {
      game.reset();
      return false;
    }
  }

  // ---------- Érintés ----------

  function squareAt(x, y) {
    const rect = boardEl.getBoundingClientRect();
    const col = Math.floor(((x - rect.left) / rect.width) * 8);
    const row = Math.floor(((y - rect.top) / rect.height) * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return -1;
    return (flipped ? row : 7 - row) * 16 + (flipped ? 7 - col : col);
  }

  boardEl.addEventListener('pointerdown', (event) => {
    if (ptr || !canAct() || event.button > 0) return;
    const sq = squareAt(event.clientX, event.clientY);
    if (sq < 0) return;
    event.preventDefault();
    if (hintMove) { clearHint(); marks(); }
    const piece = game.b[sq];
    const own = piece !== 0 && (piece & 8) === game.turn;
    // Kijelölt király után a saját bástyára koppintás sánc (ha szabályos); húzásnál a bástya lép.
    const castle = own ? castleWith(selected, sq) : 0;
    ptr = { id: event.pointerId, x: event.clientX, y: event.clientY, sq, own, wasSelected: selected === sq, drag: false, castle };
    if (own && !castle) select(sq);
    try { boardEl.setPointerCapture(event.pointerId); } catch { /* nem minden böngésző engedi */ }
  });

  boardEl.addEventListener('pointermove', (event) => {
    if (!ptr || event.pointerId !== ptr.id || !ptr.own) return;
    const dx = event.clientX - ptr.x;
    const dy = event.clientY - ptr.y;
    if (!ptr.drag && Math.hypot(dx, dy) < DRAG_START) return;
    const el = pieces.get(ptr.sq);
    if (!el) return;
    if (!ptr.drag) {
      if (ptr.castle) { ptr.castle = 0; select(ptr.sq); }
      ptr.drag = true;
      el.classList.add('drag');
    }
    const size = boardEl.clientWidth / 8;
    el.style.transform = 'translate(' + (colOf(ptr.sq) * size + dx) + 'px,' + (rowOf(ptr.sq) * size + dy) + 'px)';
  });

  const release = (event, cancelled) => {
    if (!ptr || event.pointerId !== ptr.id) return;
    const p = ptr;
    ptr = null;
    try { boardEl.releasePointerCapture(event.pointerId); } catch { /* már elengedte */ }
    const sq = cancelled ? -1 : squareAt(event.clientX, event.clientY);
    if (p.drag) {
      const el = pieces.get(p.sq);
      if (el) el.classList.remove('drag');
      const back = () => { if (el && pieces.get(p.sq) === el) put(el, p.sq); };
      if (sq < 0 || sq === p.sq) { back(); return; }
      tryMove(p.sq, sq, el).then((done) => { if (!done) { back(); feedback('no', settings); } });
      return;
    }
    if (cancelled) return;
    if (p.castle) { if (sq === p.sq && canAct()) commit(p.castle); return; }
    if (p.own) { if (p.wasSelected) select(-1); return; }
    // Üres vagy ellenséges mezőre koppintás: ha van kijelölt bábu, oda próbál lépni.
    if (selected >= 0 && sq === p.sq) {
      tryMove(selected, sq, null).then((done) => { if (!done) select(-1); });
    }
  };
  boardEl.addEventListener('pointerup', (event) => release(event, false));
  boardEl.addEventListener('pointercancel', (event) => release(event, true));

  // A tábla mindig akkora négyzet, amekkora kifér (álló és fekvő nézetben is).
  const resizer = new ResizeObserver(() => {
    const w = areaEl.clientWidth - 8;
    const hgt = areaEl.clientHeight - 8;
    const size = Math.max(160, Math.min(720, Math.floor(Math.min(w, hgt) / 8) * 8));
    boardEl.style.width = size + 'px';
    boardEl.style.height = size + 'px';
    // Megnyitáskor és elforgatás után a lépéslista vége látszódjon.
    movesEl.scrollLeft = movesEl.scrollWidth;
    movesEl.scrollTop = movesEl.scrollHeight;
  });
  resizer.observe(areaEl);

  // Indulás: félbehagyott parti folytatása, vagy új parti a legutóbbi beállításokkal.
  if (restore(store.getChessSave())) {
    refreshAll();
    if (opts.mode === 'ai' && game.turn !== human) askAi();
  } else {
    start(opts);
  }

  const onHide = () => { if (document.visibilityState === 'hidden') save(); };
  document.addEventListener('visibilitychange', onHide);

  screen.cleanup = () => {
    document.removeEventListener('visibilitychange', onHide);
    resizer.disconnect();
    clearTimeout(hintTimer);
    token++;
    thinker.stop();
    save();
  };

  return screen;
}
