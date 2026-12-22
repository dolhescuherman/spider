// Race for the Cats – a lapok kinézete: kicsi (asztalon és kézben), apró (az ellenfélnél) és nagy (olvasáshoz).
// A képességek ugyanazokkal a jelekkel íródnak ki mindenhol; a nagy lap alatt szöveggel is.

import { h } from '../dom.js';
import { CARDS, GOOD_NAMES, SIX } from './cards.js';
import { GOALS } from './goals.js';
import { SIX_HU, cardName, goodHu, isHu, powerHu, tr, typeHu } from './text.js';
import { cardArt, cardIcon, clawIcon, eyeIcon, goodIcon, heartIcon, tagIcon, tossIcon, vpIcon } from './art.js';

export const PHASES = ['', 'I', 'II', 'III', 'IV', 'V'];
const num = (n) => h('i', null, n);
const plus = (n) => num('+' + n);
const arrow = () => num('→');

// Egy képesség jelei.
export function powerIcons(w) {
  const good = w.g ? goodIcon(w.g) : null;
  if (w.f === 1) return [w.draw ? [plus(w.draw), eyeIcon()] : null, w.keep ? [plus(w.keep), cardIcon()] : null];
  if (w.f === 2) {
    if (w.less) return [num('−' + w.less)];
    return w.first ? [plus(w.first), cardIcon(), num('◇')] : [num('◇'), plus(w.after), cardIcon()];
  }
  if (w.f === 3) {
    if (w.less) return [num('−' + w.less), good];
    if (w.claws) return [plus(w.claws), clawIcon(), good];
    if (w.after) return [num('○'), plus(w.after), cardIcon()];
    if (w.charm) return [clawIcon(), arrow(), heartIcon()];
    return w.toss === 'claws' ? [tossIcon(), plus(3), clawIcon()] : [tossIcon(), num('○'), num('0')];
  }
  if (w.f === 4) {
    if (w.trade) return [num('$'), good, plus(w.trade), cardIcon()];
    if (w.draw) return [plus(w.draw), cardIcon()];
    if (w.hand) return [num('1–' + w.hand), cardIcon(), arrow(), vpIcon(1)];
    if (w.sell) return [goodIcon('*'), arrow(), num('$')];
    if (w.luck) return [num('?'), arrow(), cardIcon()];
    return [w.n > 1 ? num(w.n) : null, goodIcon(w.eat), arrow(), w.vp ? vpIcon(w.vp) : null, w.cards ? [w.cards > 1 ? num(w.cards) : null, cardIcon()] : null, w.times > 1 ? num('×' + w.times) : null];
  }
  if (w.wake) return [num('+'), w.wake === '*' ? goodIcon('*') : goodIcon(w.wake, true)];
  if (w.per) return [goodIcon(w.per), arrow(), cardIcon()];
  if (w.kinds) return [goodIcon('d'), arrow(), cardIcon()];
  if (w.most) return [num('>'), goodIcon('*'), arrow(), num(w.most), cardIcon()];
  return [plus(w.draw || w.own), cardIcon()];
}

// A lap sorai fázisonként: [fázis, jelek]. A termelő terület áruja az V. fázisba kerül.
function lines(c) {
  const out = c.p.filter((w) => !w.own).map((w) => [w.f, powerIcons(w)]);
  if (c.good && !c.wind) {
    const own = c.p.find((w) => w.own);
    out.push([5, [goodIcon(c.good), own ? powerIcons(own) : null]]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

const kind = (c) => (c.t === 'T' ? ' dev' : '') + (c.def ? ' def' : '') + (c.good ? ' g' + c.good + (c.wind ? ' nap' : '') : '');
const cost = (c) => h('span', { class: 'rc-cost' }, h('i', null, String(c.cost)));
const pill = ([f, icons]) => h('span', { class: 'rc-p' }, h('u', null, PHASES[f]), icons);

// Az áru helye egy asztalon lévő terület sarkán: rajta fekvő áru, vagy üres fészek. Áru nélküli lapon nincs semmi.
export function goodMark(id, has) {
  const c = CARDS[id];
  if (!c.good) return null;
  return h('span', { class: 'rc-good g' + c.good + (has ? '' : ' none') }, has ? goodIcon(c.good) : null);
}

export function label(c) {
  return [cardName(c), typeName(c), tr('cost {0}', c.cost), c.six ? tr('variable points') : tr('{0} points', c.vp)].join(', ');
}

export function typeName(c) {
  if (isHu()) return typeHu(c);
  const tag = c.tag ? { alley: 'Alley ', palace: 'Palace ', temple: 'Temple ' }[c.tag] : '';
  if (c.t === 'T') return tag + 'Trick';
  return tag + (c.def ? (tag ? 'defended territory' : 'Defended territory') : (tag ? 'territory' : 'Territory'));
}

// Miért ad pontot egy hatos trükk: egy jel a kis lapra.
const SIX_MARK = {
  lady: () => num('◇'), alley: () => tagIcon('alley'), palace: () => tagIcon('palace'), fish: () => goodIcon('b'), boxes: () => goodIcon('r'), garden: () => goodIcon('g'),
  sun: () => goodIcon('y'), tour: () => goodIcon('d'), home: () => [num(3), vpIcon('paw')], explore: () => num('○'), siesta: () => num('V'), market: () => num('IV'),
};
const sixPill = (c) => h('span', { class: 'rc-p rc-six' }, h('u', null, c.six === 'tour' ? '1–10' : '+' + SIX[c.six].rows[0][0]), SIX_MARK[c.six]());

// now: a hatos trükk mostani pontja (az asztalon lévő lapnál); nélküle kérdőjel látszik.
export function smallCard(id, now) {
  const c = CARDS[id];
  return h('div', { class: 'rc-c' + kind(c) },
    h('span', { class: 'rc-art' }, cardArt(c.name, '-6 33 100 107')),
    cost(c),
    h('span', { class: 'rc-v' }, vpIcon(!c.six ? c.vp : now === undefined ? '?' : now)),
    c.tag ? h('span', { class: 'rc-tag' }, tagIcon(c.tag)) : null,
    h('span', { class: 'rc-low' },
      h('span', { class: 'rc-pw' }, lines(c).map(pill), c.six ? sixPill(c) : null),
      h('span', { class: 'rc-nm' }, cardName(c))));
}

export function tinyCard(id, now) {
  const c = CARDS[id];
  const all = lines(c);
  return h('div', { class: 'rc-c rc-tiny' + kind(c) },
    h('span', { class: 'rc-art' }, cardArt(c.name, '0 30 100 78')),
    cost(c),
    c.six ? h('span', { class: 'rc-v' }, vpIcon(now === undefined ? '?' : now)) : null,
    h('span', { class: 'rc-pw' }, all.slice(0, 1).map(pill)));
}

export function bigCard(id) {
  const c = CARDS[id];
  const all = lines(c);
  return h('div', { class: 'rc-big' + kind(c) },
    h('div', { class: 'rc-art' }, cardArt(c.name)),
    h('div', { class: 'rc-side' }, cost(c), vpIcon(c.six ? '?' : c.vp),
      h('div', { class: 'rc-ladder' }, [1, 2, 3, 4, 5].map((f) => {
        const own = all.filter((x) => x[0] === f);
        return h('div', { class: own.length ? 'on' : null }, h('u', null, PHASES[f]), own.map((x) => h('span', null, x[1])));
      }))),
    c.six ? h('div', { class: 'rc-sixbox' }, SIX[c.six].rows.map(([n, text], i) => h('p', null, vpIcon(n), h('span', null, isHu() ? SIX_HU[c.six][1][i] : text)))) : null,
    c.good && c.wind ? h('span', { class: 'rc-napmark' }, goodIcon(c.good, true)) : null,
    h('div', { class: 'rc-title' }, h('b', null, cardName(c)), h('em', null, c.tag ? tagIcon(c.tag) : null, typeName(c))));
}

// Egy képesség szövege.
function powerText(w, c) {
  if (isHu()) return powerHu(w, c);
  const n = (k, word) => k + ' ' + word + (k > 1 ? 's' : '');
  const good = w.g ? GOOD_NAMES[w.g] : '';
  if (w.f === 1) return [w.draw ? 'look at ' + n(w.draw, 'more card') : '', w.keep ? 'keep ' + n(w.keep, 'more card') : ''].filter(Boolean).join(', ');
  if (w.f === 2) return w.less ? 'Tricks cost ' + w.less + ' less' : w.first ? 'draw ' + n(w.first, 'card') + ' before learning' : 'draw ' + n(w.after, 'card') + ' after you learn a Trick';
  if (w.f === 3) {
    if (w.less) return (good ? good + ' territories' : 'territories') + ' cost ' + w.less + ' less';
    if (w.claws) return '+' + n(w.claws, 'Claw') + (good ? ' against ' + good + ' territories' : '');
    if (w.after) return 'draw ' + n(w.after, 'card') + ' after you claim a territory';
    if (w.charm) return 'you may pay for a defended territory: its defence minus 1 (not Temple)';
    return w.toss === 'claws' ? 'toss this card: +3 Claws for one territory' : 'toss this card: claim an undefended territory for free (not Sunbeams)';
  }
  if (w.f === 4) {
    if (w.trade) return 'Barter: +' + n(w.trade, 'card') + (good ? ' for ' + good : ' for any good');
    if (w.draw) return 'draw ' + n(w.draw, 'card');
    if (w.hand) return 'turn up to ' + w.hand + ' cards from your hand into 1 Purr each';
    if (w.sell) return 'sell one good at its base price';
    if (w.luck) return 'guess a cost from 1 to 7 and turn the top card of the deck: if you are right, it is yours';
    const what = w.eat === 'd' ? w.n + ' different goods' : w.n + ' ' + (w.eat === '*' ? 'good' : GOOD_NAMES[w.eat]);
    return 'eat ' + what + ' for ' + [w.vp ? n(w.vp, 'Purr') : '', w.cards ? n(w.cards, 'card') : ''].filter(Boolean).join(' and ') + (w.times > 1 ? ', up to ' + w.times + ' times' : '');
  }
  if (w.wake) return 'a good on one napping ' + (w.wake === '*' ? '' : GOOD_NAMES[w.wake] + ' ') + 'territory';
  if (w.per) return 'draw 1 card for each ' + GOOD_NAMES[w.per] + ' made this phase';
  if (w.kinds) return 'draw 1 card for each kind of good made this phase';
  if (w.most) return 'draw ' + n(w.most, 'card') + ' if you made more goods than your opponent this phase';
  if (w.own) return 'draw ' + n(w.own, 'card') + ' when this territory makes ' + GOOD_NAMES[c.good];
  return 'draw ' + n(w.draw, 'card');
}

// now: { n, placed } – a hatos trükk mostani pontja, illetve amennyit most lerakva érne.
// stock: van-e most áru az asztalon lévő területen (máshol undefined).
export function cardText(id, now, stock) {
  const c = CARDS[id];
  const rows = c.p.map((w) => [PHASES[w.f], powerText(w, c)]);
  if (c.good && isHu()) rows.push(c.wind ? ['', 'Szunyókáló: lerakáskor ' + goodHu(c.good, 1) + ' kap, később csak más képességgel'] : ['V', goodHu(c.good, 1) + ' termel']);
  else if (c.good) rows.push(c.wind ? ['', 'Napping: gets ' + GOOD_NAMES[c.good] + ' when placed, later only through other powers'] : ['V', 'makes ' + GOOD_NAMES[c.good]]);
  if (c.six && isHu()) rows.push(['', 'A parti végén: ' + SIX_HU[c.six][0] + (now ? '. ' + (now.placed ? 'Most ennyit ér: ' : 'Most lerakva ennyit érne: ') + now.n : '')]);
  else if (c.six) rows.push(['', 'End of the game: ' + SIX[c.six].text + (now ? '. ' + (now.placed ? 'Worth ' + now.n + ' now' : 'Placed now it would be worth ' + now.n) : '')]);
  rows.sort((a, b) => (a[0] ? PHASES.indexOf(a[0]) : 9) - (b[0] ? PHASES.indexOf(b[0]) : 9));
  if (stock !== undefined) rows.push(['', h('strong', null, tr(stock ? 'It holds a good now.' : 'It is empty now.'))]);
  return h('ul', { class: 'rc-text' }, rows.map(([f, text]) => h('li', null, h('b', null, f), h('span', null, text))));
}

// Egy cél jele a célsávon és a célok ablakában.
const GOAL_MARK = {
  pantry: () => goodIcon('d'), plans: () => num('◇6'), armed: () => clawIcon(), loud: () => vpIcon('paw'), stock: () => goodIcon('*'), clever: () => num('I–V'),
  show: () => num('◇'), fine: () => num('5+'), nap: () => num('zz'), local: () => tagIcon('alley'), house: () => cardIcon(),
  fierce: () => clawIcon(), tricky: () => num('◇'), worker: () => num('V'), land: () => num('○'), loudest: () => vpIcon('paw'), famous: () => tagIcon('palace'),
};
export const goalMark = (id) => h('span', { class: 'rc-gm' + (GOALS[id].most ? ' most' : '') }, GOAL_MARK[id]());
