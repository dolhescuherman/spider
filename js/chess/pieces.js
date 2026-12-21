// A sakkbábuk saját rajzai (SVG). Minden bábu egy 45×45-ös mezőre készül.
// Osztályok: pf = a bábu teste, pl = vonalas részlet, pe = kis kitöltött részlet (pl. szem).

import { s } from '../dom.js';
import { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING } from './engine.js';

const base = () => s('rect', { class: 'pf', x: 10.5, y: 35.5, width: 24, height: 4.5, rx: 1.2 });
const body = (d) => s('path', { class: 'pf', d });
const line = (d) => s('path', { class: 'pl', d });
const dot = (cx, cy, r, cls = 'pf') => s('circle', { class: cls, cx, cy, r });

const SHAPES = {
  [PAWN]: () => [
    body('M16 35.500c0-7 3-9 4-14.500h5c1 5.500 4 7.500 4 14.500z'),
    s('rect', { class: 'pf', x: 17.5, y: 19.3, width: 10, height: 2.6, rx: 1.3 }),
    dot(22.5, 13.5, 5.6),
    base(),
  ],
  [ROOK]: () => [
    body('M14.500 16h16l-1.500 4v11l2.500 4.500h-18L16 31V20z'),
    body('M12 7.500h4.500V11h4V7.500h4V11h4V7.500H33V16H12z'),
    line('M16 20h13M16 31h13'),
    base(),
  ],
  [KNIGHT]: () => [
    body('M14 35.500c.500-7 3.500-10.500 6.500-13.500-2.500.800-4.500 2.500-6.500 3.500l-3.500-3 6-9.500 2-5 3 3.500c7.500 1.500 11.500 8.500 11.500 17v7z'),
    line('M24.500 14.500c3.500 3 5 7.500 5 13'),
    dot(17.6, 17, 1.2, 'pe'),
    base(),
  ],
  [BISHOP]: () => [
    body('M19 26.500h7l2.500 9h-12z'),
    body('M22.500 9c-4 3.500-6.500 7.500-6.500 11.500 0 3 1.500 5 3.500 6.200h6c2-1.200 3.500-3.200 3.500-6.200 0-4-2.500-8-6.500-11.500z'),
    line('M22.500 14.500v7M19.500 18h6'),
    dot(22.5, 6.6, 2.3),
    base(),
  ],
  [QUEEN]: () => [
    body('M9 15l4.500 17h18L36 15l-4 7.500-2.750-11-3.500 10.500L22.500 10l-3.250 12-3.500-10.500-2.750 11z'),
    s('rect', { class: 'pf', x: 13, y: 31.5, width: 19, height: 4, rx: 1 }),
    dot(9, 13.4, 2), dot(15.75, 9.9, 2), dot(22.5, 8.2, 2), dot(29.25, 9.9, 2), dot(36, 13.4, 2),
    base(),
  ],
  [KING]: () => [
    body('M22.500 13c-2.500 0-4 2-4 4.500 0 1.200.400 2.300 1 3.200C15 19 10.500 21 10.500 26c0 3 1.500 6 3.500 9.500h17c2-3.500 3.500-6.500 3.500-9.500 0-5-4.500-7-9-5.300.600-.900 1-2 1-3.200 0-2.500-1.500-4.500-4-4.500z'),
    body('M21.200 2.500h2.600v3h3v2.600h-3V13h-2.600V8.100h-3V5.500h3z'),
    line('M14.500 30.500h16'),
    base(),
  ],
};

// A bábu rajza. A színt a szülő elem osztálya adja (pw = világos, pb = sötét).
export function pieceSvg(type) {
  return s('svg', { viewBox: '0 0 45 45', 'aria-hidden': 'true' }, SHAPES[type]());
}

// Kis ábra a főmenü csempéjére: egy darab sakktábla két bábuval.
export function chessArt() {
  const cells = [];
  for (let r = 0; r < 6; r++) {
    for (let f = 0; f < 8; f++) {
      cells.push(s('rect', { x: f * 11, y: r * 11, width: 11, height: 11, class: (r + f) % 2 ? 'a-dark' : 'a-light' }));
    }
  }
  return s('svg', { class: 'art chess-art', viewBox: '0 0 88 66', 'aria-hidden': 'true' }, cells,
    s('g', { class: 'pw', transform: 'translate(2 11) scale(0.98)' }, SHAPES[KING]()),
    s('g', { class: 'pb', transform: 'translate(42 11) scale(0.98)' }, SHAPES[QUEEN]()));
}
