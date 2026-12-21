// Ékkövek képernyői: a pályaválasztó és maga a játék (tábla, húzás, animációk, mentés).

import * as store from '../store.js';
import { h, s, confirmDialog } from '../dom.js';
import { t } from '../i18n.js';
import { feedback } from '../sound.js';
import { LEVELS } from './levels.js';
import { createGame, restoreGame, applyMove, finale, result, starsFor, bestMove, levelMap, iceLeft } from './engine.js';
import { gemSprite, gemEl, dressGem, gemIcon, starSvg, GEM_COLORS } from './art.js';

const sleep = (ms) => (ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve());
const overlay = () => document.getElementById('overlay');
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 0;
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');

const PRAISE = ['', '', 'Szép!', 'Szuper!', 'Remek!', 'Fantasztikus!'];

function goalText(level) {
  const goal = level.goal;
  if (goal.type === 'score') return t('Érj el {0} pontot', fmt(goal.target));
  if (goal.type === 'ice') return t('Törd fel az összes jeget');
  return t('Gyűjtsd össze a köveket');
}

// A cél jelzői: mindegyik egy kis ábra és a még hátralévő mennyiség (ha megvan, pipa).
function goalChips(level) {
  const goal = level.goal;
  const items = [];
  if (goal.type === 'score') items.push({ icon: starSvg('g-target'), left: (v) => goal.target - v.score });
  else if (goal.type === 'ice') items.push({ icon: h('i', { class: 'g-iceicon' }), left: (v) => v.ice });
  else for (const [c, need] of goal.want) items.push({ icon: gemIcon(c), left: (v) => need - v.collected[c] });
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

function mapScreen(ctx) {
  const unlocked = store.gemsUnlocked(LEVELS.length);
  const save = store.getGemsSave();
  let stars = 0;
  const nodes = LEVELS.map((level, k) => {
    const n = k + 1;
    const record = store.gemsLevel(n);
    if (record) stars += record.stars;
    const open = n <= unlocked;
    return h('button', {
      class: 'g-node' + (open ? (record ? ' done' : ' next') : ' locked'),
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
  });

  return h('div', { class: 'screen gems' },
    gemSprite(),
    h('header', { class: 'topbar' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Vissza', onclick: () => ctx.back() }, '‹'),
      h('h1', null, 'Ékkövek'),
      h('span', { class: 'g-total' }, starSvg('on'), stars + ' / ' + LEVELS.length * 3),
      h('button', { class: 'icon-btn help', type: 'button', 'aria-label': 'Szabályok', onclick: () => ctx.go('rules/gems') }, '?')),
    h('main', { class: 'scroll' }, h('div', { class: 'wrap' },
      h('p', { class: 'g-lead' }, 'Cserélj meg két szomszédos követ, hogy legalább három egyforma kerüljön egy sorba.'),
      h('div', { class: 'g-map' }, nodes))));
}

// ---------- Játék ----------

function playLevel(ctx, n) {
  const level = LEVELS[n - 1];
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
  let view = { moves: 0, score: 0, collected: [0, 0, 0, 0, 0, 0], ice: 0 };   // amit a fejléc éppen mutat
  let busy = false;
  let over = false;
  let token = 0;          // új pályakezdéskor nő: a régi animációk ebből tudják, hogy már nem érvényesek
  let selected = -1;
  let cell = 40;
  let ptr = null;
  let hintTimer = 0;
  let hintEls = [];
  let sparks = 0;
  let openModal = null;
  const els = new Map();  // kő azonosítója → eleme
  const tiles = [];       // mező → háttércsempe (lyuknál null)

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

  const screen = h('div', { class: 'screen gems play' },
    gemSprite(),
    h('header', { class: 'hud' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Pályák', onclick: () => toMap() }, '‹'),
      h('div', { class: 'title' }, h('b', null, t('{0}. pálya', n)), h('small', null, goalText(level))),
      h('button', { class: 'icon-btn help', type: 'button', 'aria-label': 'Szabályok', onclick: () => ctx.go('rules/gems') }, '?')),
    h('div', { class: 'g-info' },
      movesBox,
      h('div', { class: 'g-mid' },
        h('div', { class: 'g-goals' }, goals.chips),
        h('div', { class: 'g-bar' }, fillEl, markEls)),
      h('div', { class: 'g-score' }, scoreEl, h('span', null, 'pont'))),
    areaEl,
    h('footer', { class: 'toolbar' },
      h('button', { class: 'btn', type: 'button', onclick: () => toMap() }, 'Pályák'),
      h('button', { class: 'btn', type: 'button', onclick: () => again() }, 'Újra'),
      h('button', { class: 'btn', type: 'button', onclick: () => showHint() }, 'Tipp')));

  const alive = (my) => my === token && screen.isConnected;
  const rowOf = (i) => Math.floor(i / cols);
  const colOf = (i) => i % cols;
  const putAt = (el, c, r) => { el.style.transform = 'translate3d(' + c * cell + 'px,' + r * cell + 'px,0)'; };
  const put = (el, i) => putAt(el, colOf(i), rowOf(i));
  const elAt = (i) => els.get(st.gems[i].id);

  // ---------- Fejléc ----------

  function hud() {
    movesEl.textContent = String(view.moves);
    movesBox.classList.toggle('low', view.moves <= 3 && !over);
    scoreEl.textContent = fmt(view.score);
    fillEl.style.width = Math.min(100, (view.score / barMax) * 100).toFixed(1) + '%';
    markEls.forEach((el, k) => el.classList.toggle('on', view.score >= level.stars[k]));
    goals.update(view);
  }

  function syncView() {
    view = { moves: st.movesLeft, score: st.score, collected: st.collected.slice(), ice: iceLeft(st) };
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

  function layout() {
    frameEl.style.width = cols * cell + 'px';
    frameEl.style.height = rows * cell + 'px';
    frameEl.style.setProperty('--cell', cell + 'px');
    boardEl.classList.add('no-anim');
    tiles.forEach((tile, i) => { if (tile) put(tile, i); });
    if (st) st.gems.forEach((g, i) => { if (g && els.has(g.id)) put(els.get(g.id), i); });
    void boardEl.offsetWidth;
    boardEl.classList.remove('no-anim');
  }

  function build() {
    boardEl.replaceChildren();
    fxEl.replaceChildren();
    els.clear();
    tiles.length = 0;
    for (let i = 0; i < st.gems.length; i++) {
      if (!st.mask[i]) { tiles.push(null); continue; }
      const tile = h('div', { class: 'g-tile' + ((rowOf(i) + colOf(i)) % 2 ? ' alt' : '') });
      setIce(tile, st.ice[i]);
      tiles.push(tile);
      boardEl.append(tile);
    }
    st.gems.forEach((g, i) => { if (g) addGem(g, i); });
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
  }

  function banner(text, cls) {
    for (const old of areaEl.querySelectorAll('.g-banner')) old.remove();
    const el = h('div', { class: 'g-banner' + (cls ? ' ' + cls : '') }, text);
    areaEl.append(el);
    setTimeout(() => el.remove(), 1400);
  }

  // ---------- A motor lépéseinek lejátszása ----------

  function showClear(step) {
    for (const e of step.effects) effect(e);
    for (const x of step.cells) {
      const el = els.get(x.id);
      if (!el) continue;
      els.delete(x.id);
      el.classList.add('pop');
      const pal = GEM_COLORS[Number(el.dataset.c)];
      burst(x.i, pal ? pal.light : '#ffffff', 5);
      setTimeout(() => el.remove(), 250 * speed + 20);
    }
    for (const x of step.ice) {
      setIce(tiles[x.i], x.left);
      burst(x.i, '#e4f5ff', 4);
      view.ice--;
    }
    for (const p of step.pops) {
      const el = fx('fx-pts', (colOf(p.i) + 0.5) * cell, (rowOf(p.i) + 0.5) * cell, 0, 0, 820);
      if (!el) continue;
      el.textContent = '+' + p.pts;
      el.style.color = GEM_COLORS[p.c] ? GEM_COLORS[p.c].light : '#ffffff';
    }
    for (const m of step.made) born(addGem(m, m.i));
    view.score += step.gain;
    step.got.forEach((count, c) => { view.collected[c] += count; });
    if (step.combo >= 2) banner(t(PRAISE[Math.min(step.combo, PRAISE.length - 1)]), 'praise');
    feedback(step.effects.length ? 'blast' : 'pop', settings, step.combo);
    hud();
  }

  async function showFall(step) {
    let longest = 0;
    const duration = (dist) => {
      const ms = Math.round(Math.min(520, 110 + 62 * dist) * speed);
      if (ms > longest) longest = ms;
      return ms + 'ms';
    };
    for (const m of step.moves) {
      const el = els.get(m.id);
      if (!el) continue;
      el.style.transitionDuration = duration(rowOf(m.to) - rowOf(m.from));
      put(el, m.to);
    }
    // Az új kövek az oszlop teteje fölött sorakoznak fel, és onnan esnek a helyükre.
    const fresh = [];
    for (const sp of step.spawns) {
      const el = gemEl(sp);
      els.set(sp.id, el);
      const c = colOf(sp.to);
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
    await sleep(longest + 40 * speed);
  }

  async function showShuffle(step) {
    banner(t('Nincs több lépés – keverés'));
    await pause(500);
    for (const g of step.gems) {
      const el = els.get(g.id);
      if (!el) continue;
      if (el.dataset.c !== String(g.c) || el.dataset.k !== String(g.k)) dressGem(el, g);
      el.style.transitionDuration = Math.round(420 * speed) + 'ms';
      put(el, g.to);
    }
    await pause(480);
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
      if (step.type === 'clear') { showClear(step); await pause(step.effects.length ? 340 : 250); }
      else if (step.type === 'fall') await showFall(step);
      else if (step.type === 'shuffle') await showShuffle(step);
      else if (step.type === 'convert') await showConvert(step, my);
    }
  }

  // ---------- Lépés ----------

  function select(i) {
    if (selected >= 0 && st.gems[selected]) elAt(selected).classList.remove('sel');
    selected = i;
    if (i >= 0) elAt(i).classList.add('sel');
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
    const move = bestMove(st);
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
    store.clearGemsSave();
    if (outcome === 'lost') return { outcome };
    const steps = finale(st);
    const stars = starsFor(level, st.score);
    const old = store.gemsLevel(n);
    store.recordGems(n, stars, st.score);
    return { outcome, steps, stars, score: st.score, record: Boolean(old) && st.score > old.best, best: Math.max(st.score, old ? old.best : 0) };
  }

  async function trySwap(a, b) {
    if (busy || over) return;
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
    if (alive(my)) busy = false;
  }

  async function finish(ending, my) {
    if (ending.outcome === 'lost') {
      await pause(350);
      if (!alive(my)) return;
      feedback('no', settings);
      act(await loseDialog());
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
    const i = cellAt(event.clientX, event.clientY);
    if (i < 0) { select(-1); return; }
    event.preventDefault();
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
    return dialog(t('{0}. pálya', n), (close) => [
      h('h2', null, t('{0}. pálya', n)),
      h('p', null, goalText(level)),
      h('div', { class: 'g-goals big' }, chips.chips),
      h('p', { class: 'g-count' }, t('{0} lépésed van', level.moves)),
      level.tip ? h('p', { class: 'g-tip' }, level.tip) : null,
      h('div', { class: 'actions single' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => close(null) }, 'Kezdés'))]);
  }

  function winDialog({ stars, score, record, best }) {
    const last = n === LEVELS.length;
    [1, 2, 3].filter((k) => k <= stars).forEach((k) => setTimeout(() => feedback('star', settings, k), 220 * k));
    return dialog(t('Pálya teljesítve!'), (close) => [
      h('h2', null, last ? 'Minden pálya kész!' : 'Pálya teljesítve!'),
      h('div', { class: 'g-bigstars' }, [1, 2, 3].map((k) => {
        const el = starSvg(k <= stars ? 'on' : null);
        el.style.animationDelay = k * 0.22 + 's';
        return el;
      })),
      h('div', { class: 'result g-two' },
        h('div', null, h('b', null, fmt(score)), h('span', null, 'Pontszám')),
        h('div', null, h('b', null, fmt(best)), h('span', null, 'Legjobb'))),
      record ? h('div', { class: 'records' }, 'Új rekord!') : null,
      h('div', { class: 'stack' },
        last ? null : h('button', { class: 'btn primary wide', type: 'button', onclick: () => close('next') }, 'Következő pálya'),
        h('button', { class: 'btn wide' + (last ? ' primary' : ''), type: 'button', onclick: () => close('again') }, 'Újra'),
        h('button', { class: 'btn wide', type: 'button', onclick: () => close('map') }, 'Pályák'))]);
  }

  function loseDialog() {
    const chips = goalChips(level);
    chips.update(view);
    return dialog(t('Elfogytak a lépések'), (close) => [
      h('h2', null, 'Elfogytak a lépések'),
      h('p', null, 'Ennyi hiányzott a célhoz:'),
      h('div', { class: 'g-goals big' }, chips.chips),
      h('div', { class: 'stack' },
        h('button', { class: 'btn primary wide', type: 'button', onclick: () => close('again') }, 'Újra'),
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
    const save = store.getGemsSave();
    if (save && save.n === n) store.clearGemsSave();
    st = createGame(level, newSeed());
    syncView();
    build();
    hud();
  }

  async function again() {
    if (busy) return;
    if (!over && st.used > 0) {
      const yes = await confirmDialog({ title: 'Újrakezded a pályát?', text: 'A mostani állás elvész.', ok: 'Újra' });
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
  const save = store.getGemsSave();
  const restored = save && save.n === n ? restoreGame(level, save.st) : null;
  if (restored) {
    st = restored;
    syncView();
    build();
    hud();
  } else {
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
  const n = Number(arg);
  if (Number.isInteger(n) && n >= 1 && n <= store.gemsUnlocked(LEVELS.length)) return playLevel(ctx, n);
  return mapScreen(ctx);
}

// A főmenü csempéjéhez: hány csillag van meg, és van-e félbehagyott pálya.
export function gemsProgress() {
  let stars = 0;
  for (let n = 1; n <= LEVELS.length; n++) {
    const record = store.gemsLevel(n);
    if (record) stars += record.stars;
  }
  return { stars, max: LEVELS.length * 3, saved: Boolean(store.getGemsSave()) };
}
