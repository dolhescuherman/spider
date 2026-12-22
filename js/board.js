// Közös kártyamotor. Egy játék szabályait (game) kapja meg, és elvégzi a közös munkát:
// lapok elhelyezése, húzás ujjal, koppintás, visszavonás, tipp, automatikus befejezés.
//
// A játék állása tiszta adat (state.piles = lapok tömbjei). Minden változás után a motor
// újraszámolja, melyik lap hova kerül, a mozgást pedig a böngésző animálja.

import { h } from './dom.js';
import { cardEl, cardInfo, makeCards, shuffle, rng } from './cards.js';

const UP_GAP = 0.44;     // felfordított lapok távolsága egy oszlopban (a lapszélesség arányában)
const UP_GAP_BIG = 0.53; // ugyanez „Nagy számok” mellett, hogy a szám ne lógjon a következő lap alá
const DOWN_GAP = 0.17;   // lefordított lapok távolsága
const DRAG_START = 7;    // ennyi képpont elmozdulás után számít húzásnak a koppintás
const UNDO_LIMIT = 300;
const DOUBLE_TAP = 260;  // ennyi ideig (ms) ugyanott a második koppintás még az elsőhöz tartozik
const SLOT_MARK = { found: 'A', stock: '↻', king: 'K' };

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class Board {
  constructor(root, game, options, settings, hooks) {
    this.root = root;
    this.game = game;
    this.options = options;
    this.settings = settings;
    this.hooks = hooks;

    this.els = new Map();     // lap azonosító -> elem
    this.slots = new Map();   // pakli neve -> üres hely eleme
    this.where = new Map();   // lap azonosító -> { pile, i }
    this.pos = new Map();     // lap azonosító -> { x, y }
    this.geo = new Map();     // pakli neve -> elhelyezkedés (a ledobáshoz)

    this.state = null;
    this.undoStack = [];
    this.moves = 0;
    this.score = 0;
    this.won = false;
    this.busy = false;
    this.ptr = null;
    this.dead = false;        // igaz, ha a helyét már másik parti vagy képernyő vette át
    this.lastTap = null;      // az utolsó koppintás, ami lapot mozgatott
    this.zTimer = 0;
    this.hintTimer = 0;
    this.selected = null;     // kijelölt pakli neve (pl. a Piramisban a pár első lapja)

    root.dataset.anim = settings.anim;
    root.classList.toggle('big', Boolean(settings.bigCards));

    this.onDown = this.onDown.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onUp = this.onUp.bind(this);
    this.onCancel = this.onCancel.bind(this);
    root.addEventListener('pointerdown', this.onDown);
    root.addEventListener('pointermove', this.onMove);
    root.addEventListener('pointerup', this.onUp);
    root.addEventListener('pointercancel', this.onCancel);

    this.resizer = new ResizeObserver(() => this.layout(false));
    this.resizer.observe(root);
  }

  destroy() {
    this.dead = true;
    this.resizer.disconnect();
    clearTimeout(this.zTimer);
    clearTimeout(this.hintTimer);
    this.root.removeEventListener('pointerdown', this.onDown);
    this.root.removeEventListener('pointermove', this.onMove);
    this.root.removeEventListener('pointerup', this.onUp);
    this.root.removeEventListener('pointercancel', this.onCancel);
    this.busy = true;
  }

  get animMs() { return { off: 0, fast: 110 }[this.settings.anim] ?? 220; }
  get canUndo() { return this.undoStack.length > 0 && !this.won && !this.busy; }

  // ---------- Új játék, mentés, betöltés ----------

  newGame(seed) {
    this.seed = seed;
    this.spec = this.game.spec(this.options);
    // A legtöbb játék a közös keverést használja; a FreeCell saját, számozott leosztást ad (order).
    const cards = makeCards(this.spec);
    const ordered = this.game.order ? this.game.order(cards, seed, this.options) : shuffle(cards, rng(seed));
    this.state = this.game.deal(ordered, this.options);
    this.undoStack = [];
    this.moves = 0;
    this.score = this.state.x.startScore || 0;
    this.won = false;
    this.busy = false;
    this.buildCards();
    this.layout(false);
    this.hooks.onChange();
  }

  buildCards() {
    for (const el of this.els.values()) el.remove();
    this.els.clear();
    this.selected = null;
    for (const card of makeCards(this.spec)) {
      const el = cardEl(card);
      this.els.set(card.id, el);
      this.root.append(el);
    }
  }

  // Az állás tömör szövegként: minden lap egy szám (azonosító * 2 + felfordítva-e).
  serialize() {
    const p = {};
    for (const [name, cards] of Object.entries(this.state.piles)) {
      p[name] = cards.map((c) => c.id * 2 + (c.up ? 1 : 0));
    }
    return JSON.stringify({ p, x: this.state.x, s: this.score, m: this.moves });
  }

  restore(text) {
    const data = JSON.parse(text);
    const total = this.spec.suits.length * 13;
    const seen = new Set();
    const piles = {};
    for (const [name, list] of Object.entries(data.p)) {
      piles[name] = list.map((n) => {
        const id = n >> 1;
        if (!Number.isInteger(n) || id < 0 || id >= total || seen.has(id)) throw new Error('hibás mentés');
        seen.add(id);
        return { id, ...cardInfo(this.spec, id), up: (n & 1) === 1 };
      });
    }
    if (seen.size !== total) throw new Error('hibás mentés');
    this.state = { piles, x: data.x || {} };
    this.score = Number(data.s) || 0;
    this.moves = Number(data.m) || 0;
  }

  toSave() {
    return { v: 1, seed: this.seed, options: this.options, cur: this.serialize(), undo: this.undoStack };
  }

  // Igaz, ha a mentett parti betölthető volt.
  loadSave(save) {
    try {
      if (!save || save.v !== 1 || typeof save.cur !== 'string') return false;
      this.seed = save.seed;
      this.spec = this.game.spec(this.options);
      this.restore(save.cur);
      this.undoStack = Array.isArray(save.undo) ? save.undo.filter((x) => typeof x === 'string') : [];
      this.won = false;
      this.busy = false;
      this.buildCards();
      this.layout(false);
      this.hooks.onChange();
      // Ha a parti automatikus befejezés közben szakadt meg, innen folytatja.
      setTimeout(() => { if (!this.dead && !this.busy && !this.won && this.root.isConnected) this.afterChange(); }, 400);
      return true;
    } catch {
      return false;
    }
  }

  // ---------- Elhelyezés ----------

  // flying: azok a lapok, amik éppen repülnek, ezért a mozgás idejére a többi fölé kerülnek.
  layout(animate = true, flying = null) {
    const root = this.root;
    const W = root.clientWidth;
    const H = root.clientHeight;
    if (!W || !H || !this.state) return;

    const L = this.game.layout({ W, H }, this.state, this.options, this.settings);
    this.L = L;
    root.style.setProperty('--cw', L.cw + 'px');
    root.style.setProperty('--ch', L.ch + 'px');
    if (!animate) root.classList.add('no-anim');

    const dragged = this.ptr && this.ptr.drag && this.ptr.drag.active ? new Set(this.ptr.drag.ids) : null;
    const fly = flying ? new Set(flying) : null;
    this.where.clear();
    this.geo.clear();

    for (const [name, spec] of Object.entries(L.piles)) {
      const cards = this.state.piles[name] || [];
      this.placeSlot(name, spec);
      const spots = this.spots(spec, cards, L, H);
      cards.forEach((card, i) => {
        const el = this.els.get(card.id);
        const spot = spots[i];
        this.where.set(card.id, { pile: name, i });
        this.pos.set(card.id, spot);
        el.classList.toggle('down', !card.up);
        if (dragged && dragged.has(card.id)) return;
        el.style.transform = 'translate3d(' + spot.x + 'px,' + spot.y + 'px,0)';
        el.style.zIndex = String((fly && fly.has(card.id) ? 3000 : spec.z || 0) + i + 1);
      });
      const last = spots[spots.length - 1] || { x: spec.x, y: spec.y };
      this.geo.set(name, { x: spec.x, y: spec.y, topX: last.x, topY: last.y, fan: spec.fan });
    }

    // Ami olyan pakliban van, amit a játék nem tesz ki az asztalra (pl. félretett lapok), az nem látszik.
    for (const [name, cards] of Object.entries(this.state.piles)) {
      const hidden = !(name in L.piles);
      for (const card of cards) this.els.get(card.id).classList.toggle('gone', hidden);
    }

    if (!animate) { void root.offsetWidth; root.classList.remove('no-anim'); }

    clearTimeout(this.zTimer);
    if (fly) this.zTimer = setTimeout(() => this.layout(true), this.animMs + 40);
  }

  placeSlot(name, spec) {
    let slot = this.slots.get(name);
    if (!spec.slot) { if (slot) { slot.remove(); this.slots.delete(name); } return; }
    if (!slot) {
      slot = h('div', { class: 'slot', 'data-pile': name });
      this.slots.set(name, slot);
      this.root.prepend(slot);
    }
    const mark = SLOT_MARK[spec.slot] || '';
    if (slot.textContent !== mark) slot.textContent = mark;
    slot.style.transform = 'translate3d(' + spec.x + 'px,' + spec.y + 'px,0)';
  }

  // Egy pakli lapjainak helye. Ha az oszlop nem fér ki, a lapok közelebb csúsznak egymáshoz.
  spots(spec, cards, L, H) {
    if (spec.fan === 'down') {
      let up = L.cw * (this.settings.bigCards ? UP_GAP_BIG : UP_GAP);
      let down = L.cw * DOWN_GAP;
      let total = 0;
      for (let i = 0; i < cards.length - 1; i++) total += cards[i].up ? up : down;
      const room = Math.max(0, H - (L.margin || 0) - spec.y - L.ch);
      if (total > room && total > 0) { const k = room / total; up *= k; down *= k; }
      let y = spec.y;
      return cards.map((card) => { const spot = { x: spec.x, y }; y += card.up ? up : down; return spot; });
    }
    if (spec.fan === 'h') {
      const first = Math.max(0, cards.length - (spec.show || 1));
      return cards.map((_, i) => ({ x: spec.x + Math.max(0, i - first) * spec.dx, y: spec.y }));
    }
    // Kötegek egymás mellett (pl. a Spider talonja: minden köteg egy osztás).
    if (spec.fan === 'stacks') {
      return cards.map((_, i) => ({ x: spec.x + Math.floor(i / spec.size) * spec.dx, y: spec.y }));
    }
    return cards.map(() => ({ x: spec.x, y: spec.y }));
  }

  // ---------- Érintés és húzás ----------

  locate(target) {
    if (!target || !target.closest) return null;
    const card = target.closest('.card');
    if (card) return this.where.get(Number(card.dataset.id)) || null;
    const slot = target.closest('.slot');
    return slot ? { pile: slot.dataset.pile, i: -1 } : null;
  }

  onDown(event) {
    if (this.busy || this.won || this.ptr || event.button > 0) return;
    const hit = this.locate(event.target);
    if (!hit) return;
    event.preventDefault();
    // Dupla koppintás: a második már az alatta felbukkanó lapot érné, ezért nem számít (a talon lapozható gyorsan).
    const tap = this.lastTap;
    if (tap && hit.pile !== 'stock' && performance.now() - tap.time < DOUBLE_TAP
      && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < 24) return;
    this.clearHint();
    this.ptr = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, hit, drag: null };
    try { this.root.setPointerCapture(event.pointerId); } catch { /* nem minden böngésző engedi */ }
    if (hit.i >= 0 && this.game.canDrag(this.state, hit.pile, hit.i, this.options)) {
      const ids = this.state.piles[hit.pile].slice(hit.i).map((c) => c.id);
      this.ptr.drag = { ids, base: ids.map((id) => ({ ...this.pos.get(id) })), active: false };
    }
  }

  onMove(event) {
    const p = this.ptr;
    if (!p || event.pointerId !== p.id || !p.drag) return;
    p.dx = event.clientX - p.x;
    p.dy = event.clientY - p.y;
    const drag = p.drag;
    if (!drag.active) {
      if (Math.hypot(p.dx, p.dy) < DRAG_START) return;
      drag.active = true;
      drag.ids.forEach((id, k) => {
        const el = this.els.get(id);
        el.classList.add('drag');
        el.style.zIndex = String(5000 + k);
      });
    }
    drag.ids.forEach((id, k) => {
      this.els.get(id).style.transform =
        'translate3d(' + (drag.base[k].x + p.dx) + 'px,' + (drag.base[k].y + p.dy) + 'px,0)';
    });
  }

  endPointer(event) {
    const p = this.ptr;
    if (!p || event.pointerId !== p.id) return null;
    this.ptr = null;
    try { this.root.releasePointerCapture(event.pointerId); } catch { /* már elengedte */ }
    if (p.drag) for (const id of p.drag.ids) this.els.get(id).classList.remove('drag');
    return p;
  }

  onUp(event) {
    const p = this.endPointer(event);
    if (!p) return;
    // Az érintés közben elindult az automatikus felrakás: az elengedés már nem lépés, a húzott lap a helyére kerül.
    if (this.busy || this.won) {
      if (p.drag && p.drag.active) this.layout(true, p.drag.ids);
      return;
    }
    if (p.drag && p.drag.active) {
      const to = this.findDrop(p);
      if (to) this.doMove(p.hit.pile, p.hit.i, to);
      else this.layout(true, p.drag.ids);
    } else {
      const moves = this.moves;
      this.tap(p.hit);
      this.lastTap = this.moves > moves ? { time: performance.now(), x: p.x, y: p.y } : null;
    }
  }

  onCancel(event) {
    const p = this.endPointer(event);
    if (p && p.drag && p.drag.active) this.layout(true, p.drag.ids);
  }

  // A húzott lap alatt melyik szabályos célpakli van a legnagyobb átfedésben.
  findDrop(p) {
    const { cw, ch } = this.L;
    const H = this.root.clientHeight;
    const pad = cw * 0.25;
    const ax = p.drag.base[0].x + p.dx;
    const ay = p.drag.base[0].y + p.dy;
    let best = null;
    // Ha a lap még inkább a saját helye fölött van, akkor oda tették vissza: az nem lépés.
    let bestArea = Math.max(0, cw - Math.abs(p.dx)) * Math.max(0, ch - Math.abs(p.dy));
    for (const [name, g] of this.geo) {
      if (name === p.hit.pile) continue;
      if (!this.game.canDrop(this.state, p.hit.pile, p.hit.i, name, this.options)) continue;
      const column = g.fan === 'down';
      const bx = (column ? g.x : g.topX) - pad;
      const by = (column ? g.y : g.topY) - pad;
      const bw = cw + 2 * pad;
      const bh = (column ? H - g.y : ch) + 2 * pad;
      const ox = Math.min(ax + cw, bx + bw) - Math.max(ax, bx);
      const oy = Math.min(ay + ch, by + bh) - Math.max(ay, by);
      if (ox > 0 && oy > 0 && ox * oy > bestArea) { bestArea = ox * oy; best = name; }
    }
    return best;
  }

  tap(hit) {
    const action = this.game.tap(this.state, hit.pile, hit.i, this.options, { selected: this.selected });
    if (!action) { this.setSelected(null); this.reject(hit); return; }
    // Kijelölés (vagy a kijelölés törlése): ez még nem lépés, nem számít bele a lépésszámba.
    if ('select' in action) { this.setSelected(action.select); return; }
    if (action.msg) { this.hooks.onMessage(action.msg); this.hooks.onFeedback('no'); return; }
    if (action.act) this.commit(action.act, null, action.sound || 'deal');
    else this.doMove(hit.pile, hit.i, action.to);
  }

  setSelected(name) {
    for (const el of this.root.querySelectorAll('.sel')) el.classList.remove('sel');
    this.selected = name || null;
    const cards = name ? this.state.piles[name] : null;
    if (cards && cards.length) this.els.get(cards[cards.length - 1].id).classList.add('sel');
  }

  reject(hit) {
    if (hit.i < 0) return;
    const card = this.state.piles[hit.pile][hit.i];
    if (!card || !card.up) return;
    const el = this.els.get(card.id);
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 320);
    this.hooks.onFeedback('no');
  }

  // ---------- Lépések ----------

  doMove(from, i, to) {
    const ids = this.state.piles[from].slice(i).map((c) => c.id);
    this.commit(() => this.game.move(this.state, from, i, to, this.options), ids, 'move');
  }

  // Minden lépés előtt elmenti az állást a visszavonáshoz.
  commit(change, flying, sound) {
    this.setSelected(null);
    const before = this.serialize();
    const homes = new Map(this.where);
    const gained = change() || 0;
    this.undoStack.push(before);
    if (this.undoStack.length > UNDO_LIMIT) this.undoStack.shift();
    this.moves += 1;
    this.score = Math.max(0, this.score + gained);
    this.layout(true, flying || this.movedSince(homes));
    this.hooks.onFeedback(sound);
    this.afterChange();
  }

  // Azok a lapok, amik a lépés során másik pakliba kerültek (ezek repülnek a többi fölött).
  movedSince(homes) {
    const ids = [];
    for (const [name, cards] of Object.entries(this.state.piles)) {
      for (const card of cards) {
        const home = homes.get(card.id);
        if (!home || home.pile !== name) ids.push(card.id);
      }
    }
    return ids;
  }

  afterChange() {
    this.hooks.onChange();
    if (this.game.won(this.state)) { this.finish(); return; }
    if (this.game.auto && this.game.auto(this.state, this.options)) { this.runAuto(); return; }
    if (this.game.stuck && this.game.stuck(this.state, this.options)) this.hooks.onStuck();
  }

  finish() {
    if (this.won) return;        // egy parti csak egyszer nyerhető meg
    this.won = true;
    this.hooks.onWin(this.animMs + 150);   // ennyi idő kell, míg az utolsó lap is a helyére ér
  }

  // Ha már csak felrakni kell a lapokat, a motor magától befejezi a partit.
  async runAuto() {
    this.busy = true;
    let step = this.game.auto(this.state, this.options);
    while (step && !this.dead && this.root.isConnected) {
      const ids = this.state.piles[step.from].slice(step.i).map((c) => c.id);
      this.score = Math.max(0, this.score + (this.game.move(this.state, step.from, step.i, step.to, this.options) || 0));
      this.moves += 1;
      this.layout(true, ids);
      this.hooks.onChange();
      await sleep(Math.max(60, this.animMs * 0.45));
      step = this.game.auto(this.state, this.options);
    }
    if (this.dead) return;
    this.busy = false;
    if (this.game.won(this.state)) { this.finish(); return; }
    this.hooks.onChange();       // a Visszavonás gomb újra használható
    if (this.game.stuck && this.game.stuck(this.state, this.options)) this.hooks.onStuck();
  }

  undo() {
    if (!this.canUndo) return false;
    this.clearHint();
    this.setSelected(null);
    this.restore(this.undoStack.pop());
    this.layout(true);
    this.hooks.onChange();
    return true;
  }

  // ---------- Tipp ----------

  clearHint() {
    clearTimeout(this.hintTimer);
    for (const el of this.root.querySelectorAll('.glow')) el.classList.remove('glow');
  }

  markPile(name, from) {
    const cards = this.state.piles[name] || [];
    if (!cards.length) { const slot = this.slots.get(name); if (slot) slot.classList.add('glow'); return; }
    const start = from === undefined ? cards.length - 1 : from;
    for (const card of cards.slice(start)) this.els.get(card.id).classList.add('glow');
  }

  // Megmutat egy lehetséges lépést. Hamis, ha a játék nem talál ilyet.
  showHint() {
    if (this.busy || this.won) return false;
    this.clearHint();
    const hint = this.game.hint(this.state, this.options);
    if (!hint) return false;
    if (hint.pile) this.markPile(hint.pile);
    else { this.markPile(hint.from, hint.i); this.markPile(hint.to); }
    this.hintTimer = setTimeout(() => this.clearHint(), 1600);
    return true;
  }
}
