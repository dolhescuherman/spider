// A játékok listája: név, rövid leírás, választható változatok és a főmenü kis ábrái.

import { s } from './dom.js';

// Feltöltés előtt ezt és az sw.js VERSION értékét együtt kell növelni.
export const APP_VERSION = '0.10.0';

// Nehézségi fokozatok. Minden játékban ugyanaz a három név, de mást jelent:
// `rules` a játék szabályainak szóló beállítás, `about` a rövid magyarázat a játékosnak.
export const LEVELS = [['easy', 'Könnyű'], ['medium', 'Közepes'], ['hard', 'Nehéz']];
export const LEVEL_NAMES = Object.fromEntries(LEVELS);

export const GAME_INFO = {
  klondike: {
    name: 'Klondike',
    tag: 'A klasszikus pasziánsz',
    levels: {
      easy: { rules: { draw: 1 }, about: '1 lapos húzás' },
      medium: { rules: { draw: 3 }, about: '3 lapos húzás' },
      hard: { rules: { draw: 3, passes: 3 }, about: '3 lapos húzás, a talon csak 3-szor megy végig' },
    },
  },
  spider: {
    name: 'Spider',
    tag: 'Két pakli, nyolc sorozat',
    levels: {
      easy: { rules: { suits: 1 }, about: '1 szín' },
      medium: { rules: { suits: 2 }, about: '2 szín' },
      hard: { rules: { suits: 4 }, about: '4 szín' },
    },
  },
  freecell: {
    name: 'FreeCell',
    tag: 'Minden lap látszik',
    noScore: true,   // itt nincs pontozás: az idő és a lépésszám a rekord
    levels: {
      easy: { rules: { cells: 4 }, about: '4 szabad cella' },
      medium: { rules: { cells: 3 }, about: '3 szabad cella' },
      hard: { rules: { cells: 2 }, about: '2 szabad cella' },
    },
  },
  pyramid: {
    name: 'Piramis',
    tag: 'Párok, amik 13-at adnak',
    levels: {
      easy: { rules: { passes: 3 }, about: 'a talon 3-szor megy végig' },
      medium: { rules: { passes: 2 }, about: 'a talon 2-szer megy végig' },
      hard: { rules: { passes: 1 }, about: 'a talon 1-szer megy végig' },
    },
  },
  tripeaks: {
    name: 'TriPeaks',
    tag: 'Három csúcs, gyors parti',
    levels: {
      easy: { rules: { wrap: true }, about: 'az Ász és a Király szomszédok' },
      medium: { rules: { wrap: false }, about: 'az Ász és a Király nem szomszédok' },
      hard: { rules: { wrap: false, short: 5 }, about: 'nem szomszédok, és a talon 5 lappal rövidebb' },
    },
  },
};

// Egy új parti beállításai a választott fokozat szerint.
export function levelOptions(game, level) {
  const levels = GAME_INFO[game].levels;
  const id = levels[level] ? level : 'easy';
  return { level: id, ...levels[id].rules };
}

// ---------- Kis ábrák: minden játék a saját jellegzetes elrendezését mutatja ----------

function card(x, y, w, hgt, cls) {
  return s('rect', { x, y, width: w, height: hgt, rx: 1.1, class: cls });
}

// Oszlopok egymásra csúsztatott lapokkal; a legfelső lap felfordítva.
function columns(counts, x0, y0, w, hgt, gap, step) {
  const out = [];
  counts.forEach((n, i) => {
    for (let j = 0; j < n; j++) {
      out.push(card(x0 + i * (w + gap), y0 + j * step, w, hgt, j === n - 1 ? 'c-face' : 'c-back'));
    }
  });
  return out;
}

const ART = {
  klondike: () => [
    card(4, 4, 9, 12, 'c-back'),
    card(15, 4, 9, 12, 'c-face'),
    ...[0, 1, 2, 3].map((i) => card(37 + i * 11, 4, 9, 12, 'c-slot')),
    ...columns([1, 2, 3, 4, 5, 6, 7], 4, 20, 9, 12, 2, 3.6),
  ],
  spider: () => columns([6, 6, 6, 6, 5, 5, 5, 5, 5, 5], 3.5, 5, 6.5, 9.5, 1.7, 6.5),
  freecell: () => [
    ...[0, 1, 2, 3].map((i) => card(3 + i * 10, 4, 8, 11, 'c-slot')),
    ...[0, 1, 2, 3].map((i) => card(47 + i * 10, 4, 8, 11, 'c-slot')),
    ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) =>
      [0, 1, 2, 3, 4].slice(0, i < 4 ? 5 : 4).map((j) => card(3.5 + i * 10.4, 19 + j * 5.2, 8, 11, 'c-face'))),
  ],
  pyramid: () => {
    const out = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c <= r; c++) {
        out.push(card(44 - 4.5 - r * 5.5 + c * 11, 4 + r * 9, 9, 12, 'c-face'));
      }
    }
    return out;
  },
  tripeaks: () => {
    const out = [];
    const w = 7.4, hgt = 10, dx = 8.2;
    [0, 3, 6].forEach((p) => out.push(card(3 + dx * (p + 1.5), 5, w, hgt, 'c-back')));
    [0, 1, 3, 4, 6, 7].forEach((p) => out.push(card(3 + dx * (p + 1), 13, w, hgt, 'c-back')));
    for (let p = 0; p < 9; p++) out.push(card(3 + dx * (p + 0.5), 21, w, hgt, 'c-back'));
    for (let p = 0; p < 10; p++) out.push(card(3 + dx * p, 29, w, hgt, 'c-face'));
    out.push(card(34, 46, w, hgt, 'c-face'), card(44, 46, w, hgt, 'c-back'));
    return out;
  },
};

export function gameArt(game) {
  return s('svg', { class: 'art', viewBox: '0 0 88 66', 'aria-hidden': 'true' }, ART[game]());
}

export function starIcon() {
  return s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    s('path', { d: 'M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17.1 6.6 20l1.1-6.1L3.2 9.6l6.1-.8z' }));
}
