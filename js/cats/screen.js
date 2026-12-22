// Race for the Cats – a játék képernyője. Két asztal egymás fölött, köztük az akciók, alul a kéz.
// A játékos mindig a 0. helyen ül, a gép az 1. helyen. A gép válasza csak a játékosé után jelenik meg.

import * as store from '../store.js';
import { h, confirmDialog, toast } from '../dom.js';
import { seg } from '../screens.js';
import { feedback } from '../sound.js';
import { CARDS, GOOD_NAMES } from './cards.js';
import { GOAL_HU, cardName, goodHu, isHu, tr } from './text.js';
import {
  answer, claws, cloneState, devOptions, eatOptions, goodSlots, newGame, okActions, salePrice, score, setOptions, sixPoints, validState, wakeSlots, winner,
} from './engine.js';
import { FIRST_POINTS, GOALS, MOST_POINTS, TIE_POINTS, goalCount } from './goals.js';
import { policy } from './ai.js';
import { bigCard, cardText, goalMark, goodMark, label, PHASES, powerIcons, smallCard, tinyCard } from './view.js';
import { cardIcon, clawIcon, eyeIcon, goodIcon, tagIcon, tossIcon, vpIcon } from './art.js';

const ME = 0;
const AI = 1;
const LONG_PRESS = 380;
const overlay = () => document.getElementById('overlay');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const LEVELS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
const RIVAL = 'Alley cats';
const nameOf = (id) => cardName(CARDS[id]);
const goodName = (g) => (isHu() ? goodHu(g).toLowerCase() : GOOD_NAMES[g]);
const goalName = (id) => (isHu() ? GOAL_HU[id][0] : GOALS[id].name);
const goalText = (id) => (isHu() ? GOAL_HU[id][1] : GOALS[id].text);
// Ugyanaz a mondat a játékosról vagy a gépről; mindkét alak benne van a szótárban.
const say = (p, text, ...args) => tr((p === ME ? 'You ' : RIVAL + ' ') + text, ...args);

const ACTS = [
  ['e5', 1, 'Prowl', () => '+5'], ['e1', 1, 'Prowl', () => '+1 +1'], ['d', 2, 'Learn', () => '−1'],
  ['s', 3, 'Claim', () => ['+1', cardIcon()]], ['t', 4, 'Barter', () => '$'], ['x', 4, 'Feast', () => '×2'], ['p', 5, 'Nap', () => ['+', goodIcon('*')]],
];
const ACT_NAME = { e5: 'Prowl +5', e1: 'Prowl +1 +1', d: 'Learn', d2: 'Learn again', s: 'Claim', s2: 'Claim again', t: 'Barter', x: 'Feast', p: 'Nap' };
const ACT_PHASE = { e5: 1, e1: 1, d: 2, d2: 2, s: 3, s2: 3, t: 4, x: 4, p: 5 };
const ACT_MARK = { e5: '+5', e1: '+1', d: '', d2: '', s: '', s2: '', t: '$', x: '×2', p: '' };

// A gép megkérdezése külön szálon; ha az nem indítható, a fő szálon számol.
function createThinker() {
  let worker = null;
  let broken = false;
  let nextId = 1;
  const pending = new Map();
  const local = (job) => setTimeout(async () => { const { think } = await import('./ai.js'); job.resolve(think(job.st, job.p, job.level)); }, 20);
  const giveUp = () => { broken = true; worker = null; for (const job of pending.values()) local(job); pending.clear(); };
  return {
    ask(st, p, level) {
      return new Promise((resolve) => {
        const job = { st, p, level, resolve };
        if (broken) { local(job); return; }
        try {
          if (!worker) {
            worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
            worker.onmessage = (event) => { const x = pending.get(event.data.id); pending.delete(event.data.id); if (x) x.resolve(event.data.answer); };
            worker.onerror = giveUp;
          }
          const id = nextId++;
          pending.set(id, job);
          worker.postMessage({ id, st, p, level });
        } catch { pending.set(0, job); giveUp(); }
      });
    },
    stop() { if (worker) worker.terminate(); worker = null; pending.clear(); },
  };
}

// ---------- Ablakok ----------

function modal(heading, body, buttons, cls) {
  const title = tr(heading);
  return new Promise((resolve) => {
    const opened = performance.now();
    const close = (value) => { if (performance.now() - opened < 250) return; back.remove(); resolve(value); };
    const back = h('div', { class: 'modal-back', onclick: (event) => { if (event.target === back) close(null); } },
      h('div', { class: 'modal rc-modal' + (cls ? ' ' + cls : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        cls === 'rc-zoom' ? null : h('h2', null, title), body,
        h('div', { class: 'actions' + (buttons.length === 1 ? ' single' : '') },
          buttons.map(([value, text, main]) => h('button', { class: 'btn' + (main ? ' primary' : ''), type: 'button', onclick: () => close(value) }, tr(text))))));
    overlay().append(back);
  });
}

const zoom = (id, now, stock) => modal(nameOf(id), h('div', { class: 'rc-zoombox' }, bigCard(id), cardText(id, now, stock)), [[null, 'Close', true]], 'rc-zoom');

async function newGameDialog(opts) {
  let { level, picks, goals } = opts;
  const ok = await modal('Race for the Cats', h('div', { class: 'opt-box' },
    h('span', { class: 'cap' }, tr('Opponent')), seg(level, LEVELS.map(([v, text]) => [v, tr(text)]), (v) => { level = v; }),
    h('span', { class: 'cap' }, tr('Actions each round')), seg(picks, [[1, tr('One')], [2, tr('Two')]], (v) => { picks = v; }),
    h('span', { class: 'cap' }, tr('Goals')), seg(goals, [[true, tr('On')], [false, tr('Off')]], (v) => { goals = v; })),
  [[false, 'Cancel'], [true, 'Start', true]]);
  return ok ? { level, picks, goals } : null;
}

async function helpDialog(ctx) {
  const line = (icons, text) => h('li', null, h('span', { class: 'rc-key' }, icons), h('span', null, tr(text)));
  const choice = await modal('Symbols', h('div', { class: 'rc-help' },
    h('ul', null,
      line([h('span', { class: 'rc-shape ci' }, '2'), h('span', { class: 'rc-shape de' }, '4')], 'Territory: pay the cost. Red ring: needs that many Claws, costs nothing.'),
      line([h('span', { class: 'rc-shape di' }, '3')], 'Trick: pay the cost.'),
      line([goodIcon('b'), goodIcon('r'), goodIcon('g'), goodIcon('y')], 'Fish 2, Boxes 3, Catnip 4, Sunbeams 5 cards when sold with Barter.'),
      line([h('span', { class: 'rc-good gg' }, goodIcon('g')), h('span', { class: 'rc-good gg none' })], 'In the corner of a territory on the table: it holds a good, or it is empty.'),
      line(goodIcon('g'), 'Producer (solid colour edge): makes this good at every Nap if it is empty.'),
      line(goodIcon('g', true), 'Napping territory (striped edge): comes with one good, later only refilled by the Nap bonus or a waking power.'),
      line(h('span', { class: 'rc-shape ci' }, '2'), 'No colour edge and no V good: this territory never gets goods.'),
      line(goodIcon('*'), 'Any good.'),
      line(vpIcon('?'), '6-cost Tricks score at the end of the game. The rule is printed on the card; on the table you see what it is worth now.'),
      line(goalMark('show'), 'Goals: three go to whoever is first (3 points), two to whoever has the most at the end (5 points). Tap the row at the top to read them.'),
      line(vpIcon('paw'), 'Purrs: victory points. 12 for each player in the pool.'),
      line(clawIcon(true), 'Claws: your strength against defended territories.'),
      line([h('i', null, '◇'), h('i', null, '○')], 'On a power: a Trick, a territory.'),
      line([eyeIcon(), cardIcon()], 'Look at more cards, draw or keep a card.'),
      line([h('i', null, '$'), goodIcon('*')], 'Sell a good for cards.'),
      line(h('span', { class: 'rc-gm' }, tossIcon()), 'Toss this card from your table to use it.'),
      line([tagIcon('alley'), tagIcon('palace'), tagIcon('temple')], 'Alley, Palace and Temple cards: some 6-cost Tricks and goals count them.')),
    h('p', null, tr('I Prowl: look at 2, keep 1. II Learn: play a Trick. III Claim: take a territory. IV Barter sells one good, Feast doubles the Purrs you eat; both of you eat. V Nap: empty producers make goods.')),
    h('p', null, tr('The game ends after the round in which someone has 12 cards on the table or the Purrs run out. Hand limit: 10.')),
    h('p', null, tr('Hold any card to read it. With two actions, tap Learn or Claim twice to do it twice.'))), [['rules', 'Full rules'], [null, 'Close', true]], 'rc-wide');
  if (choice === 'rules') ctx.go('rules/cats');
}

// ---------- Képernyő ----------

export function catsScreen(ctx) {
  const settings = store.get().settings;
  const thinker = createThinker();
  let opts = { ...store.catsOpts() };
  let st = null;
  let token = 0;             // új partinál nő; a régi kérdésekre érkező válasz így eldobható
  let waiting = null;        // a gép készülő válasza
  let busy = false;
  let picked = [];           // akciók, vagy kijelölt lapok a kézben / a húzottak közt
  let main = null;           // a lerakni kívánt lap: { i, how }
  let power = null;          // a választott fogyasztó képesség: { i, j }
  let goods = [];            // a kijelölt áruk helye
  let guess = 0;             // a tippelős képességhez választott ár
  let fresh = new Set();     // a körben lerakott lapok (kiemelve)
  const popped = new Set();  // amelyik új lap belépő mozgása már lement
  let history = [];          // a körök eseményei

  const el = (cls, tag = 'div') => h(tag, { class: cls });
  const subEl = h('small', { role: 'status' }, '');
  const poolEl = el('rc-pool');
  const goalsEl = h('button', { class: 'rc-goals', type: 'button', onclick: () => showGoals() });
  const oppWho = el('rc-who');
  const oppTab = el('rc-tab rc-opp');
  const midEl = el('rc-mid');
  const myWho = el('rc-who');
  const myTab = el('rc-tab rc-mine');
  const handEl = el('rc-hand');
  const goEl = el('rc-go');
  const offerEl = el('rc-offer');
  offerEl.hidden = true;

  const screen = h('div', { class: 'screen rc' },
    h('div', { class: 'rc-a' },
      h('header', { class: 'hud' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Főmenü', onclick: () => ctx.back() }, '‹'),
        h('button', { class: 'title rc-titlebtn', type: 'button', onclick: () => showMenu() }, h('b', null, 'Race for the Cats'), subEl),
        poolEl,
        h('button', { class: 'icon-btn help', type: 'button', 'aria-label': 'Szabályok', onclick: () => helpDialog(ctx) }, '?')),
      goalsEl, oppWho, oppTab, midEl),
    h('div', { class: 'rc-b' }, myWho, myTab, handEl),
    goEl, offerEl);
  screen.dataset.anim = settings.anim;

  // Egy hatos trükk mostani pontja annál, akié; kézben lévő lapnál: mennyit érne, ha most lerakná.
  function sixNow(id, p) {
    const { six } = CARDS[id];
    if (!six) return null;
    const { tab, vp } = st.p[p];
    const placed = tab.some((x) => x.c === id);
    return { n: sixPoints(placed ? tab : [...tab, { c: id }], vp, six), placed };
  }
  const sixValue = (id, p) => (CARDS[id].six ? sixNow(id, p).n : undefined);

  // Koppintás: választás; hosszan nyomva: a lap nagyban.
  function press(node, id, onTap, p) {
    let timer = 0;
    let held = false;
    let x = 0;
    let y = 0;
    const stop = () => { clearTimeout(timer); };
    node.addEventListener('pointerdown', (event) => {
      held = false; x = event.clientX; y = event.clientY;
      stop();
      timer = setTimeout(() => { held = true; zoom(id, sixNow(id, p), stockOf(id, p)); }, LONG_PRESS);
    });
    node.addEventListener('pointermove', (event) => { if (Math.hypot(event.clientX - x, event.clientY - y) > 9) stop(); });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) node.addEventListener(type, stop);
    node.addEventListener('contextmenu', (event) => event.preventDefault());
    node.addEventListener('click', () => { stop(); if (held) { held = false; return; } if (onTap) onTap(); else zoom(id, sixNow(id, p), stockOf(id, p)); });
    return node;
  }

  // Van-e áru egy asztalon lévő területen; undefined, ha a lap nincs lerakva, vagy sosem kap árut.
  function stockOf(id, p) {
    const y = CARDS[id].good && st.p[p].tab.find((x) => x.c === id);
    return y ? y.g >= 0 : undefined;
  }

  function cardButton(face, id, cls, onTap, pressed, p = ME) {
    const stock = stockOf(id, p);
    const b = h('button', { type: 'button', class: 'rc-slot' + (cls ? ' ' + cls : ''), 'aria-label': label(CARDS[id]) + (stock === undefined ? '' : ', ' + tr(stock ? 'holds a good' : 'empty')), 'aria-pressed': pressed === undefined ? null : String(pressed) }, face);
    return press(b, id, onTap, p);
  }

  const q = () => (st && !st.over && !busy ? st.q[ME] : null);
  const kindOf = () => { const x = q(); return x ? x.k : ''; };
  const reset = () => { picked = []; main = null; power = null; goods = []; guess = 0; };
  const toggle = (list, x, max) => {
    const at = list.indexOf(x);
    if (at >= 0) { list.splice(at, 1); return; }
    list.push(x);
    if (list.length > max) list.shift();
  };

  // ---------- Kirajzolás ----------

  function marks(p) {
    if (st.step === 'act') return null;
    return st.p[p].act.slice().sort((a, b) => ACT_PHASE[a] - ACT_PHASE[b]).map((a) => {
      const now = Number(st.step[0]) === ACT_PHASE[a];
      return h('span', { class: 'rc-mark' + (now ? ' now' : '') }, PHASES[ACT_PHASE[a]], ACT_MARK[a] ? h('small', null, ACT_MARK[a]) : null);
    });
  }

  function whoRow(node, p, name) {
    const s = score(st, p);
    node.replaceChildren(h('b', null, name), h('span', { class: 'rc-marks' }, marks(p)),
      h('span', { 'aria-label': tr('{0} points', s.total) }, vpIcon('paw'), s.total),
      h('span', { 'aria-label': tr('{0} cards in hand', st.p[p].hand.length) }, cardIcon(), st.p[p].hand.length),
      h('span', { class: 'rc-claws', 'aria-label': tr('{0} claws', claws(st, p)) }, clawIcon(true), claws(st, p)));
  }

  const INSTRUCTION = {
    act: () => tr(st.picks === 2 ? 'Choose two actions' : 'Choose an action'),
    drop: (x) => tr(x.why === 'start' ? 'Discard {0} to start' : 'Hand limit: discard {0}', x.n),
    keep: (x) => tr('I Prowl: keep {0}', x.n),
    dev: (x) => tr('II Learn a Trick') + (x.bonus ? ' (−1)' : ''),
    set: (x) => tr('III Claim a territory') + (x.bonus ? tr(' (+1 card)') : ''),
    sell: () => tr('IV Barter: sell a good'),
    eat: () => tr('IV Eat goods') + (st.p[ME].act.includes('x') ? tr(' (Purrs ×2)') : ''),
    wake: () => tr('V Nap: wake a territory'),
  };

  function render() {
    const x = q();
    screen.classList.toggle('acting', kindOf() === 'act');
    subEl.textContent = st.over ? tr('Game over') : tr('Round {0}', Math.max(1, st.round)) + (!x ? '. ' + tr(RIVAL + ' are thinking…') : x.k === 'act' || x.k === 'keep' ? '. ' + INSTRUCTION[x.k](x) : '');
    poolEl.replaceChildren(vpIcon('paw'), h('b', null, String(Math.max(0, st.chips))));
    renderGoals();
    whoRow(oppWho, AI, tr(RIVAL));
    whoRow(myWho, ME, tr('You'));
    renderTables();
    renderMid();
    renderHand();
    renderOffer();
    renderGo();
  }

  // A célsáv: „elsőként” célnál a saját állás, vagy hogy kié lett; „legtöbb” célnál a két állás egymás mellett.
  function goalState(id) {
    const { goals } = st;
    const goal = GOALS[id];
    const mine = goalCount(id, st.p[ME]);
    const theirs = goalCount(id, st.p[AI]);
    if (goal.most) {
      const lead = Math.max(mine, theirs) < goal.need ? '' : mine === theirs ? 'both' : mine > theirs ? 'me' : 'ai';
      return { mine, theirs, lead, text: mine + ':' + theirs };
    }
    const got = goals.got[goals.first.indexOf(id)];
    return { mine, theirs, lead: ['', 'me', 'ai', 'both'][got], text: got ? '+' + FIRST_POINTS : Math.min(mine, goal.need) + '/' + goal.need };
  }

  function renderGoals() {
    goalsEl.hidden = !st.goals;
    if (!st.goals) return;
    const ids = [...st.goals.first, ...st.goals.most];
    goalsEl.setAttribute('aria-label', tr('Goals: {0}', ids.map(goalName).join(', ')));
    goalsEl.replaceChildren(...ids.map((id) => {
      const x = goalState(id);
      return h('span', { class: 'rc-goal' + (GOALS[id].most ? ' most' : '') + (x.lead ? ' ' + x.lead : '') }, goalMark(id), h('b', null, x.text));
    }));
  }

  function showGoals() {
    const who = { me: 'You got it', ai: RIVAL + ' got it', both: 'Both got it' };
    const item = (id) => {
      const x = goalState(id);
      const goal = GOALS[id];
      const status = goal.most || !x.lead ? tr('You {0} · ' + RIVAL + ' {1}', x.mine, x.theirs) + (x.lead && goal.most ? tr(x.lead === 'both' ? ' (tied)' : x.lead === 'me' ? ' (you lead)' : ' (they lead)') : '') : tr(who[x.lead]);
      return h('li', { class: x.lead }, goalMark(id), h('span', null, h('b', null, goalName(id)), h('span', null, goalText(id) + (goal.most ? tr(', at least {0}', goal.need) : '')), h('small', null, status)));
    };
    modal('Goals', h('div', { class: 'rc-help rc-goallist' },
      h('h3', null, tr('First to have it: {0} points', FIRST_POINTS)), h('ul', null, st.goals.first.map(item)),
      h('h3', null, tr('Most at the end: {0} points, {1} each if tied', MOST_POINTS, TIE_POINTS)), h('ul', null, st.goals.most.map(item))), [[null, 'Close', true]], 'rc-wide');
  }

  // Az új lap a kör végéig keretes; a belépő mozgás csak az első kirajzoláskor látszik.
  function newMark(key) {
    if (!fresh.has(key)) return '';
    if (popped.has(key)) return 'new';
    popped.add(key);
    return 'new pop';
  }

  function renderTables() {
    const kind = kindOf();
    const sellable = kind === 'sell' ? goodSlots(st, ME) : [];
    const wakeable = kind === 'wake' ? wakeSlots(st, ME, st.q[ME].g) : [];
    const edible = kind === 'eat' && power ? goodSlots(st, ME).filter((k) => fitsPower(k)) : [];
    const used = kind === 'set' && main ? (chosenOption() || {}).use || [] : [];
    const free = (n) => Array.from({ length: Math.max(0, n) }, () => h('div', { class: 'rc-free' }));
    oppTab.replaceChildren(...st.p[AI].tab.map((y) => cardButton([tinyCard(y.c, sixValue(y.c, AI)), goodMark(y.c, y.g >= 0)], y.c, newMark('1.' + y.c), null, undefined, AI)), ...free(12 - st.p[AI].tab.length));
    myTab.replaceChildren(...st.p[ME].tab.map((y, k) => {
      const can = sellable.includes(k) || wakeable.includes(k) || edible.includes(k);
      const on = goods.includes(k);
      const cls = [can ? 'can' : '', on ? 'on' : '', used.includes(k) ? 'gone' : '', newMark('0.' + y.c), kind === 'eat' && power && power.i === k ? 'src' : ''].filter(Boolean).join(' ');
      return cardButton([smallCard(y.c, sixValue(y.c, ME)), goodMark(y.c, y.g >= 0)], y.c, cls, can ? () => tapGood(k) : null, can ? on : undefined);
    }), ...free(12 - st.p[ME].tab.length));
  }

  function renderMid() {
    const kind = kindOf();
    midEl.className = 'rc-mid' + (kind === 'act' || !kind ? '' : ' rc-ask');
    if (kind === 'act' || !kind) {
      const act = kind ? picked : st.p[ME].act;
      midEl.replaceChildren(...ACTS.map(([a, phase, name, bonus]) => {
        const on = act.includes(a);
        const twice = act.includes(a + '2');
        return h('button', { class: 'rc-act' + (on ? ' on' : ''), type: 'button', disabled: !kind, 'aria-pressed': String(on), 'aria-label': tr(ACT_NAME[a]) + (twice ? ', ' + tr('twice') : ''), onclick: () => tapAction(a) },
          h('b', null, PHASES[phase]), h('small', null, twice ? tr('twice') : bonus()), h('em', null, tr(name)));
      }));
      return;
    }
    const x = st.q[ME];
    if (kind === 'keep') { midEl.replaceChildren(); return; }      // a húzott lapok tálcája takarja
    let chips = [];
    if (kind === 'eat') {
      const { list } = eatOptions(st, ME);
      const lucky = currentPower() && currentPower().w.luck;
      // Tippeléskor a számok jönnek előre, utánuk a többi képesség.
      const others = list.filter((o) => !(lucky && power.i === o.i && power.j === o.j)).map((o) => chip([powerIcons({ ...o.w, times: o.left })], power && power.i === o.i && power.j === o.j, () => { power = { i: o.i, j: o.j }; guess = 0; suggestGoods(); render(); }, nameOf(st.p[ME].tab[o.i].c)));
      if (lucky) {
        for (let n = 1; n <= 7; n++) chips.push(h('button', { class: 'rc-chip rc-num' + (guess === n ? ' on' : ''), type: 'button', 'aria-pressed': String(guess === n), 'aria-label': tr('Cost {0}', n), onclick: () => { guess = n; render(); } }, h('i', null, String(n))));
      }
      chips.push(...others);
    } else if ((kind === 'dev' || kind === 'set') && main) {
      const ways = options().filter((o) => o.i === main.i);
      if (ways.length > 1 || ways[0].how !== 'pay') {
        chips = ways.map((o) => chip(WAY[o.how](o), o.how === main.how, () => { main.how = o.how; suggestPay(); render(); }));
      }
    }
    const lucky = kind === 'eat' && currentPower() && currentPower().w.luck;
    midEl.replaceChildren(h('p', null, lucky ? tr('IV Guess the cost of the top card') : INSTRUCTION[x.k](x)), chips.length ? h('div', { class: 'rc-chips' }, chips) : h('p', { class: 'dim' }, HINT[kind] ? tr(HINT[kind](x)) : ''));
  }

  const WAY = {
    pay: (o) => [tr('Pay {0}', o.cost)],
    claws: (o) => (o.use.length ? [tr('Pounce '), clawIcon()] : [clawIcon(), tr(' Free')]),
    charm: (o) => [tr('Charm: pay {0}', o.cost)],
    free: () => [tr('Disguise: free')],
  };
  const HINT = {
    dev: () => (main ? payHint() : 'Tap a raised card, or pass.'),
    set: () => (main ? payHint() : 'Tap a raised card, or pass.'),
    drop: () => 'Tap the cards you do not need.',
    keep: () => '',
    sell: () => 'Tap one of your goods.',
    wake: () => 'Tap a napping territory.',
    eat: () => '',
  };
  const payHint = () => { const o = chosenOption(); return o && o.cost ? 'Paying with the crossed cards. Tap to change.' : 'No payment needed.'; };
  const chip = (text, on, onclick, name) => h('button', { class: 'rc-chip' + (on ? ' on' : ''), type: 'button', 'aria-pressed': String(Boolean(on)), onclick }, h('span', null, text), name ? h('small', null, name) : null);

  function renderHand() {
    const kind = kindOf();
    const { hand } = st.p[ME];
    const placing = kind === 'dev' || kind === 'set';
    const can = placing ? new Set(options().map((o) => o.i)) : null;
    const nodes = hand.map((c, i) => {
      let cls = '';
      let tap = null;
      let pressed;
      if (kind === 'drop') { cls = picked.includes(i) ? 'pay' : ''; tap = () => { toggle(picked, i, st.q[ME].n); render(); }; pressed = picked.includes(i); }
      else if (placing) {
        cls = main && main.i === i ? 'on' : picked.includes(i) ? 'pay' : can.has(i) ? 'can' : 'off';
        tap = () => tapHand(i, can);
        pressed = Boolean(main && main.i === i) || picked.includes(i);
      } else if (kind === 'eat' && power && currentPower() && currentPower().w.hand) {
        cls = picked.includes(i) ? 'pay' : ''; tap = () => { toggle(picked, i, currentPower().w.hand); render(); }; pressed = picked.includes(i);
      }
      return cardButton(smallCard(c), c, cls, tap, pressed);
    });
    const at = handEl.scrollLeft;
    handEl.replaceChildren(...nodes);
    fanHand();
    handEl.scrollLeft = at;
  }

  // A kéz lapjai annyira csúsznak egymásra, hogy kiférjenek; sok lapnál oldalra görgethető.
  function fanHand() {
    const nodes = [...handEl.children];
    if (!nodes.length) return;
    const w = nodes[0].offsetWidth || 82;
    const room = handEl.clientWidth - 16;
    const step = nodes.length > 1 ? Math.max(38, Math.min(w + 6, (room - w) / (nodes.length - 1))) : 0;
    nodes.forEach((n, i) => { n.style.marginLeft = i ? (step - w) + 'px' : '0'; });
  }

  function renderOffer() {
    const x = kindOf() === 'keep' ? q() : null;
    offerEl.hidden = !x;
    if (!x) return;
    const top = (offerEl.lastElementChild || {}).scrollTop || 0;
    offerEl.replaceChildren(h('p', null, tr('Prowl: keep {0} of {1}', x.n, x.cards.length)),
      h('div', { class: 'rc-cards' }, x.cards.map((c, i) => cardButton(smallCard(c), c, picked.includes(i) ? 'on' : '', () => { toggle(picked, i, x.n); render(); }, picked.includes(i)))));
    offerEl.lastElementChild.scrollTop = top;
  }

  function renderGo() {
    const kind = kindOf();
    const go = (text, ready, run) => h('button', { class: 'btn primary', type: 'button', disabled: !ready, onclick: run }, tr(text));
    const side = (text, run) => h('button', { class: 'btn', type: 'button', onclick: run }, tr(text));
    let list = [];
    if (st.over) list = [side('Final score', () => showEnd()), go('New game', true, () => askNew())];
    else if (kind === 'act') list = [go(picked.length ? tr('Play {0}', actText(picked)) : INSTRUCTION.act(), okActions(st, picked), () => reply(picked.slice()))];
    else if (kind === 'drop') list = [go(tr('Discard {0} of {1}', picked.length, st.q[ME].n), picked.length === st.q[ME].n, () => reply(picked.slice()))];
    else if (kind === 'keep') list = [go(tr('Keep {0} of {1}', picked.length, st.q[ME].n), picked.length === st.q[ME].n, () => reply(picked.slice()))];
    else if (kind === 'dev' || kind === 'set') {
      const o = chosenOption();
      const verb = kind === 'dev' ? 'Learn' : 'Claim';
      list = [side('Pass', () => reply(null)),
        go(!o ? verb + '…' : picked.length === o.cost ? tr(verb + ' {0}', nameOf(o.c)) : tr('Pay {0} of {1}', picked.length, o.cost), Boolean(o) && picked.length === o.cost, () => reply({ i: o.i, how: o.how, pay: picked.slice() }))];
    } else if (kind === 'sell') {
      const n = goods.length ? salePrice(st, ME, goods[0], true) : 0;
      list = [go(goods.length ? tr('Sell {0} for {1} cards', goodName(CARDS[st.p[ME].tab[goods[0]].c].good), n) : 'Sell…', goods.length === 1, () => reply(goods[0]))];
    } else if (kind === 'wake') list = [go(goods.length ? tr('Wake {0}', nameOf(st.p[ME].tab[goods[0]].c)) : 'Wake…', goods.length === 1, () => reply(goods[0]))];
    else if (kind === 'eat') {
      const { must } = eatOptions(st, ME);
      const o = currentPower();
      const ready = o && (o.w.luck ? guess > 0 : o.w.hand ? picked.length > 0 : goods.length === (o.w.sell ? 1 : o.w.n));
      list = [must ? side('Eat all', () => eatAll()) : side('Done', () => reply(null)),
        go(!o ? 'Choose a power' : o.w.luck ? (guess ? tr('Guess {0}', guess) : 'Guess…') : o.w.hand ? tr('Turn {0} into Purrs', picked.length) : o.w.sell ? 'Sell' : 'Eat', Boolean(ready), () => reply(o.w.luck ? { ...power, num: guess } : o.w.hand ? { ...power, cards: picked.slice() } : { ...power, goods: goods.slice() }))];
    } else list = [go(RIVAL + ' are thinking…', false, null)];
    goEl.replaceChildren(...list);
  }

  const actText = (list) => list.filter((a) => !a.endsWith('2') || a === 'd2' || a === 's2')
    .slice().sort((a, b) => ACT_PHASE[a] - ACT_PHASE[b]).map((a) => tr(a === 'd2' || a === 's2' ? 'again' : ACT_NAME[a])).join(' + ');

  // ---------- Választás ----------

  function tapAction(a) {
    const twice = a + '2';
    if (st.picks === 2 && (a === 'd' || a === 's') && picked.includes(a) && !picked.includes(twice)) picked = [a, twice];
    else if (picked.includes(a)) picked = picked.filter((x) => x !== a && x !== twice);
    else {
      picked = picked.filter((x) => !x.endsWith('2'));
      toggle(picked, a, st.picks);
    }
    render();
  }

  const options = () => (st.q[ME].k === 'dev' ? devOptions(st, ME) : setOptions(st, ME));
  const chosenOption = () => (main ? options().find((o) => o.i === main.i && o.how === main.how) : null);

  // Fizetésre a gép gyors ítélete ajánl lapokat; a játékos bármelyiket átcserélheti.
  function suggestPay() {
    const o = chosenOption();
    picked = [];
    if (!o || !o.cost) return;
    const w = cloneState(st);
    w.q[ME] = { k: 'drop', n: Math.min(o.cost + 1, st.p[ME].hand.length) };
    picked = policy(w, ME).filter((i) => i !== o.i).slice(0, o.cost);
    for (let i = 0; picked.length < o.cost && i < st.p[ME].hand.length; i++) if (i !== o.i && !picked.includes(i)) picked.push(i);
  }

  function tapHand(i, can) {
    if (main && main.i === i) { main = null; picked = []; } else if (main) {
      const o = chosenOption();
      // Már van lerakandó lap: a többi a fizetés. Ha nincs mit fizetni, a koppintás másik lapot választ.
      if (o.cost) toggle(picked, i, o.cost); else if (can.has(i)) choose(i);
    } else if (can.has(i)) choose(i);
    else { feedback('no', settings); return; }
    render();
  }

  function choose(i) {
    const ways = options().filter((o) => o.i === i).sort((a, b) => (a.use || []).length - (b.use || []).length || a.cost - b.cost);
    main = { i, how: ways[0].how };
    suggestPay();
  }

  const currentPower = () => (power ? eatOptions(st, ME).list.find((o) => o.i === power.i && o.j === power.j) : null);

  function fitsPower(k) {
    const o = currentPower();
    if (!o || o.w.hand || o.w.luck) return false;
    const good = CARDS[st.p[ME].tab[k].c].good;
    return o.w.sell || o.w.eat === '*' || o.w.eat === 'd' || o.w.eat === good;
  }

  function suggestGoods() {
    goods = [];
    picked = [];
    const o = currentPower();
    if (!o || o.w.hand || o.w.luck) return;
    const seen = new Set();
    for (const k of goodSlots(st, ME)) {
      const good = CARDS[st.p[ME].tab[k].c].good;
      if (goods.length >= (o.w.sell ? 1 : o.w.n) || !fitsPower(k) || (o.w.eat === 'd' && seen.has(good))) continue;
      seen.add(good);
      goods.push(k);
    }
  }

  function tapGood(k) {
    const kind = kindOf();
    if (kind === 'eat') {
      const o = currentPower();
      if (o.w.eat === 'd') {                         // csupa különböző: az azonos fajtát cseréli
        const good = CARDS[st.p[ME].tab[k].c].good;
        goods = goods.filter((g) => g === k || CARDS[st.p[ME].tab[g].c].good !== good);
      }
      toggle(goods, k, o.w.sell ? 1 : o.w.n);
    } else goods = goods.includes(k) ? [] : [k];
    render();
  }

  // ---------- A parti menete ----------

  // Rövid értesítés, ami magától eltűnik.
  let closeToast = () => {};
  function tell(text) {
    closeToast();
    const close = toast(text);
    closeToast = close;
    setTimeout(close, 2600);
  }

  // Az utolsó lépés eseményei: új lapok kiemelése és a napló.
  function drain() {
    const events = st.log ? st.log.splice(0) : [];
    for (const x of events) {
      let round = history[history.length - 1];
      if (!round || round.n !== x.r) { round = { n: x.r, list: [] }; history.push(round); fresh = new Set(); popped.clear(); if (history.length > 40) history.shift(); }
      round.list.push(x);
      if (x.k === 'place') { fresh.add(x.p + '.' + x.c); feedback('deal', settings); }
      if (x.k === 'eat' || x.k === 'sell') feedback('move', settings);
      if (x.k === 'goal') { feedback('deal', settings); tell(say(x.p, 'reached {0}: +{1}', goalName(x.id), x.n)); }
      if (x.k === 'luck') { feedback(x.hit ? 'deal' : 'no', settings); if (x.p === ME) tell(tr(x.hit ? '{0} costs {1}: it is yours!' : '{0} costs {1}. You guessed {2}.', nameOf(x.c), CARDS[x.c].cost, x.num)); }
    }
  }

  // Megkérdezi a gépet, amint rá is vár kérdés; a válasz a játékosé után kerül az asztalra.
  function consult() {
    if (st.over || waiting || !st.q[AI]) return;
    const k = st.q[AI].k;
    waiting = opts.level === 'easy' || !['act', 'dev', 'set'].includes(k)
      ? Promise.resolve(policy(st, AI, opts.level === 'easy' ? 2.2 : 0)) : thinker.ask(cloneState(st), AI, opts.level);
  }

  async function pump() {
    const my = token;
    for (;;) {
      if (st.over) { busy = false; save(); render(); finish(); return; }
      consult();
      if (st.q[ME]) {
        const auto = forced();
        if (auto === undefined) { busy = false; save(); render(); return; }
        answer(st, ME, auto);
        drain();
        continue;
      }
      if (!busy) { busy = true; render(); }
      const a = await waiting;
      if (my !== token) return;
      waiting = null;
      const before = st.step;
      if (!answer(st, AI, a) && !answer(st, AI, policy(st, AI))) answer(st, AI, null);
      drain();
      if (before === 'act' || st.step !== before) {      // fázisváltás: egy pillanat, hogy látszódjon, mi történt
        render();
        await sleep(settings.anim === 'off' ? 60 : before === 'act' ? 650 : 380);
        if (my !== token) return;
      }
    }
  }

  // Ha csak egyféle válasz lehetséges, nem kérdezzük meg a játékost. (undefined: van miben dönteni.)
  function forced() {
    const x = st.q[ME];
    if (x.k === 'sell') { const list = goodSlots(st, ME); return list.length === 1 ? list[0] : undefined; }
    if (x.k === 'wake') { const list = wakeSlots(st, ME, x.g); return list.length === 1 ? list[0] : undefined; }
    if (x.k === 'eat') {
      const { list } = eatOptions(st, ME);
      const all = goodSlots(st, ME);
      if (list.length === 1 && list[0].w.eat && all.length === list[0].w.n) return { i: list[0].i, j: list[0].j, goods: all };
      if (!power || !list.some((o) => o.i === power.i && o.j === power.j)) { power = { i: list[0].i, j: list[0].j }; suggestGoods(); }
    }
    return undefined;
  }

  function reply(a) {
    if (!q()) return;
    if (!answer(st, ME, a)) { feedback('no', settings); return; }
    reset();
    feedback('move', settings);
    drain();
    pump();
  }

  function eatAll() {
    reset();
    while (st.q[ME] && st.q[ME].k === 'eat' && eatOptions(st, ME).must) {
      const a = policy(st, ME);
      if (!a || !answer(st, ME, a)) break;
      drain();
    }
    pump();
  }

  function save() {
    if (!st || st.over) store.clearCatsSave();
    else store.putCatsSave({ v: 1, opts, st: cloneState(st, false) });
  }

  function start(next) {
    thinker.stop();
    token++;
    waiting = null;
    opts = { ...next };
    store.setCatsOpts(opts);
    st = newGame({ seed: crypto.getRandomValues(new Uint32Array(1))[0], picks: opts.picks, goals: opts.goals });
    history = [];
    fresh = new Set();
    popped.clear();
    busy = false;
    reset();
    pump();
  }

  async function askNew() {
    const next = await newGameDialog(opts);
    if (!next || !screen.isConnected) return;
    if (!st.over && st.round > 1 && !await confirmDialog({ title: tr('New game'), text: tr('The current game will be lost.'), ok: tr('Start'), cancel: tr('Cancel') })) return;
    if (screen.isConnected) start(next);
  }

  // ---------- Napló és a parti vége ----------

  function eventText(x) {
    const who = x.p === ME ? 'You' : RIVAL;
    const hu = isHu();
    if (x.k === 'place') return say(x.p, 'placed {0}', nameOf(x.c)) + tr(x.how === 'claws' ? ' with Claws' : x.how === 'charm' ? ' with a charming purr' : x.how === 'free' ? ' in disguise' : '');
    if (x.k === 'toss') return say(x.p, 'tossed {0}', nameOf(x.c));
    if (x.k === 'draw') return say(x.p, 'drew {0}', x.n);
    if (x.k === 'keep') return say(x.p, 'kept {0}', x.n);
    if (x.k === 'sell' && hu) return (x.p === ME ? 'Eladtál ' : 'A gép eladott ') + goodHu(x.g, 1) + ' ' + x.n + ' lapért';
    if (x.k === 'sell') return who + ' sold ' + GOOD_NAMES[x.g] + ' for ' + x.n;
    if (x.k === 'eat' && hu) return (x.p === ME ? 'Evésért kaptál: ' : 'A gép evésért kapott: ') + [x.vp ? x.vp + ' dorombolást' : '', x.cards ? x.cards + ' lapot' : ''].filter(Boolean).join(' és ');
    if (x.k === 'eat') return who + ' ate for ' + [x.vp ? x.vp + (x.vp > 1 ? ' Purrs' : ' Purr') : '', x.cards ? x.cards + (x.cards > 1 ? ' cards' : ' card') : ''].filter(Boolean).join(' and ');
    if (x.k === 'wake') return say(x.p, 'woke {0}', nameOf(x.c));
    if (x.k === 'goal') return say(x.p, 'reached {0}: +{1}', goalName(x.id), x.n);
    if (x.k === 'luck') return say(x.p, 'guessed {0}: {1} costs {2}', x.num, nameOf(x.c), CARDS[x.c].cost) + (x.hit ? tr(', taken') : '');
    if (x.k === 'make') { const n = Object.values(x.made).reduce((a, b) => a + b, 0); if (n && hu) return (x.p === ME ? 'Termeltél ' : 'A gép termelt ') + n + ' árut'; return n ? who + ' made ' + n + (n > 1 ? ' goods' : ' good') : null; }
    return null;
  }

  async function showMenu() {
    const rounds = history.slice(-3).reverse().map((r) => [h('h3', null, r.n ? tr('Round {0}', r.n) : tr('Setup')), h('ul', null, r.list.map(eventText).filter(Boolean).map((text) => h('li', null, text)))]);
    const choice = await modal('What happened', h('div', { class: 'rc-help rc-log' }, rounds.length ? rounds : h('p', null, tr('Nothing yet.'))), [['new', 'New game'], [null, 'Close', true]], 'rc-wide');
    if (choice === 'new' && screen.isConnected) askNew();
  }

  async function finish() {
    const w = winner(st);
    store.recordCats(opts.level, w > 0 ? 'won' : w < 0 ? 'lost' : 'drawn');
    if (w > 0) feedback('win', settings);
    const my = token;
    await sleep(500);
    if (my === token && screen.isConnected) showEnd();
  }

  async function showEnd() {
    const a = score(st, ME);
    const b = score(st, AI);
    const w = winner(st);
    const line = (name, x, y, cls) => h('tr', { class: cls }, h('th', null, tr(name)), h('td', null, tr(String(x))), h('td', null, tr(String(y))));
    const six = [...a.detail.map((x) => line(nameOf(x.c), x.n, '', 'sub')), ...b.detail.map((x) => line(nameOf(x.c), '', x.n, 'sub'))];
    const choice = await modal(w > 0 ? 'You win' : w < 0 ? RIVAL + ' win' : 'A draw',
      h('table', { class: 'rc-score' }, h('thead', null, line('', 'You', RIVAL)), h('tbody', null,
        line('Cards', a.cards, b.cards), line('Purrs', a.chips, b.chips), line('6-cost Tricks', a.six, b.six), six,
        st.goals ? [line('Goals', a.goals, b.goals), ...a.aims.map((x) => line(goalName(x.id), x.n, '', 'sub')), ...b.aims.map((x) => line(goalName(x.id), '', x.n, 'sub'))] : null,
        line('Total', a.total, b.total, 'total'), a.total === b.total ? line('Tie-break: hand and goods', a.tie, b.tie) : null)),
      [['view', 'View tables'], ['new', 'New game', true]]);
    if (choice === 'new' && screen.isConnected) askNew();
  }

  // ---------- Indulás ----------

  const saved = store.getCatsSave();
  if (saved && saved.v === 1 && validState(saved.st)) {
    opts = { ...store.catsOpts(), ...saved.opts };
    st = cloneState(saved.st, false);
    drain();
  } else st = newGame({ seed: crypto.getRandomValues(new Uint32Array(1))[0], picks: opts.picks, goals: opts.goals });

  const resizer = new ResizeObserver(() => fanHand());
  resizer.observe(handEl);
  const onHide = () => { if (document.visibilityState === 'hidden') save(); };
  document.addEventListener('visibilitychange', onHide);
  pump();

  screen.cleanup = () => {
    closeToast();
    document.removeEventListener('visibilitychange', onHide);
    resizer.disconnect();
    token++;
    thinker.stop();
    save();
  };
  return screen;
}
