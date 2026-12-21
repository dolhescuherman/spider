// Kártyák: pakli, keverés és egy lap kirajzolása. A lapok képfájl nélkül, kódból készülnek.

import { h, s } from './dom.js';
import { t } from './i18n.js';

export const SUIT_NAMES = { s: 'pikk', h: 'kőr', d: 'káró', c: 'treff' };
export const RANK_LABELS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const isRed = (card) => card.s === 'h' || card.s === 'd';
export const top = (pile) => pile[pile.length - 1];

// ---------- Színjelek: egyszer kerülnek az oldalra, a lapok csak hivatkoznak rájuk ----------

const SUIT_SHAPES = {
  h: () => [s('path', { d: 'M12 21.2C5.4 16.4 2 12.9 2 8.9 2 6 4.2 3.8 7 3.8c1.9 0 3.7 1 5 2.9 1.3-1.9 3.1-2.9 5-2.9 2.8 0 5 2.2 5 5.1 0 4-3.4 7.5-10 12.3z' })],
  d: () => [s('path', { d: 'M12 2 20.4 12 12 22 3.600 12z' })],
  s: () => [s('path', { d: 'M12 2.200c-3 4.300-9 7.400-9 12.100 0 2.500 1.900 4.300 4.300 4.300 1.500 0 2.700-.600 3.600-1.700-.200 2-1 3.600-2.400 4.900h7c-1.400-1.300-2.200-2.900-2.400-4.900.900 1.100 2.100 1.700 3.600 1.700 2.400 0 4.300-1.800 4.300-4.300 0-4.700-6-7.800-9-12.100z' })],
  c: () => [
    s('circle', { cx: 12, cy: 6.9, r: 4.3 }),
    s('circle', { cx: 6.8, cy: 13.6, r: 4.3 }),
    s('circle', { cx: 17.2, cy: 13.6, r: 4.3 }),
    s('circle', { cx: 12, cy: 12, r: 2.6 }),
    s('path', { d: 'M12 12c0 4.600-1 7.200-3.100 9.800h6.200C13 19.200 12 16.600 12 12z' }),
  ],
};

export function installSuitSprite() {
  if (document.getElementById('suit-sprite')) return;
  document.body.append(s('svg', { id: 'suit-sprite', class: 'sprite', 'aria-hidden': 'true' },
    Object.keys(SUIT_SHAPES).map((suit) =>
      s('symbol', { id: 'suit-' + suit, viewBox: '0 0 24 24' }, SUIT_SHAPES[suit]()))));
}

function suitIcon(suit, cls) {
  return s('svg', { class: cls, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('use', { href: '#suit-' + suit }));
}

export function cardEl(card) {
  return h('div', {
    class: 'card ' + (isRed(card) ? 'red' : 'black'),
    'data-id': card.id,
    'aria-label': t(SUIT_NAMES[card.s]) + ' ' + RANK_LABELS[card.r],
  },
  h('span', { class: 'rank' + (card.r === 10 ? ' ten' : '') }, RANK_LABELS[card.r]),
  suitIcon(card.s, 'pip'),
  suitIcon(card.s, 'big'));
}

// ---------- Pakli ----------

// A leírás (spec) 13 lapos tömbökből áll: suits = ['s','h','d','c'] egy teljes pakli.
// A lap azonosítója a sorszáma, ebből a színe és az értéke mindig visszaszámolható.
export function cardInfo(spec, id) {
  return { s: spec.suits[Math.floor(id / 13)], r: (id % 13) + 1 };
}

export function makeCards(spec) {
  return spec.suits.flatMap((suit, block) =>
    Array.from({ length: 13 }, (_, k) => ({ id: block * 13 + k, s: suit, r: k + 1, up: false })));
}

// Ismételhető véletlen: ugyanabból a számból (seed) mindig ugyanaz a leosztás lesz.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0] >>> 0;
}

export function shuffle(cards, random) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
