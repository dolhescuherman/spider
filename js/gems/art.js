// Az ékkövek rajzai. Minden kő saját rajz: egy körvonalból a kód számolja ki a csiszolt lapokat
// (a bal felső sarokból jövő fény felé világosabbak, az ellenkező oldalon sötétebbek).
// A hat kő alakja is más, nem csak a színe, így színtévesztő szemmel is megkülönböztethetők.

import { h, s } from '../dom.js';
import { LINE_H, LINE_V, BOMB, PRISM } from './engine.js';

export const GEM_NAMES = ['rubin', 'borostyán', 'topáz', 'smaragd', 'zafír', 'ametiszt'];

export const GEM_COLORS = [
  { light: '#ffb0bb', mid: '#ec3653', dark: '#8a0f29' },
  { light: '#ffd596', mid: '#f68b1f', dark: '#984500' },
  { light: '#fff6b0', mid: '#f6cb2c', dark: '#a37300' },
  { light: '#b0f7bd', mid: '#2ebf5c', dark: '#0a662b' },
  { light: '#b4dcff', mid: '#318ff2', dark: '#0d3a96' },
  { light: '#e6c4ff', mid: '#a44ff2', dark: '#4a1391' },
];

const ring = (n, radius, turn) => Array.from({ length: n }, (_, k) => {
  const a = ((turn + (360 / n) * k) * Math.PI) / 180;
  return [Math.cos(a) * radius, Math.sin(a) * radius];
});

// A körvonalak a (0,0) pont körül, nagyjából ±44 egységben.
const SHAPES = [
  // rubin: szív
  Array.from({ length: 18 }, (_, k) => {
    const t = (k / 18) * Math.PI * 2;
    return [40 * Math.sin(t) ** 3, -2.5 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 5];
  }),
  // borostyán: hatszög
  ring(6, 44, -90),
  // topáz: csillag
  Array.from({ length: 10 }, (_, k) => {
    const a = ((-90 + 36 * k) * Math.PI) / 180;
    const r = k % 2 ? 24 : 47;
    return [Math.cos(a) * r, Math.sin(a) * r + 3];
  }),
  // smaragd: levágott sarkú négyzet
  [[-24, -40], [24, -40], [40, -24], [40, 24], [24, 40], [-24, 40], [-40, 24], [-40, -24]],
  // zafír: rombusz
  [[0, -46], [19, -23], [38, 0], [19, 23], [0, 46], [-19, 23], [-38, 0], [-19, -23]],
  // ametiszt: háromszög
  [[0, -42], [22, -3], [44, 36], [0, 36], [-44, 36], [-22, -3]],
];

const str = (pts) => pts.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');

// Egy kő teste: árnyék, színátmenetes alap, csiszolt lapok, a középső „asztal” és a csillanás.
function gemBody(c, prefix) {
  const pts = SHAPES[c];
  const pal = GEM_COLORS[c];
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const table = pts.map(([x, y]) => [cx + (x - cx) * 0.5, cy + (y - cy) * 0.5]);
  const facets = pts.map((p, k) => {
    const q = pts[(k + 1) % pts.length];
    const mx = (p[0] + q[0]) / 2 - cx;
    const my = (p[1] + q[1]) / 2 - cy;
    const len = Math.hypot(mx, my) || 1;
    const lit = (mx / len) * -0.55 + (my / len) * -0.83;      // a fény balról fentről jön
    return s('polygon', {
      points: str([p, q, table[(k + 1) % pts.length], table[k]]),
      fill: lit > 0 ? '#fff' : '#000',
      'fill-opacity': (lit > 0 ? lit * 0.5 : -lit * 0.34).toFixed(2),
      stroke: '#fff', 'stroke-opacity': 0.16, 'stroke-width': 0.8, 'stroke-linejoin': 'round',
    });
  });
  return s('g', { transform: 'translate(50 48)' },
    s('ellipse', { cx: 0, cy: 44, rx: 28, ry: 4.5, fill: '#000', opacity: 0.3 }),
    s('polygon', { points: str(pts), fill: 'url(#' + prefix + c + ')', stroke: pal.dark, 'stroke-width': 4.5, 'stroke-linejoin': 'round' }),
    facets,
    s('polygon', { points: str(table), fill: '#fff', 'fill-opacity': 0.16, stroke: '#fff', 'stroke-opacity': 0.4, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }),
    s('ellipse', { cx: cx - 9, cy: cy - 11, rx: 8, ry: 4, fill: '#fff', opacity: 0.85, transform: 'rotate(-32 ' + (cx - 9).toFixed(1) + ' ' + (cy - 11).toFixed(1) + ')' }),
    s('circle', { cx: cx + 9, cy: cy + 9, r: 2.2, fill: '#fff', opacity: 0.55 }));
}

// A prizma: sötét gömb, benne mind a hat szín és egy csillag.
function prismBody(prefix) {
  const dots = ring(6, 23, -90).map(([x, y], k) =>
    s('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 8.5, fill: GEM_COLORS[k].mid, stroke: GEM_COLORS[k].light, 'stroke-width': 1.6 }));
  return s('g', { transform: 'translate(50 48)' },
    s('ellipse', { cx: 0, cy: 44, rx: 28, ry: 4.5, fill: '#000', opacity: 0.3 }),
    s('circle', { cx: 0, cy: 0, r: 41, fill: 'url(#' + prefix + 'p)', stroke: '#d9dcff', 'stroke-width': 2.6 }),
    dots,
    s('path', { d: 'M0-13 3-3 13 0 3 3 0 13-3 3-13 0-3-3z', fill: '#fff' }),
    s('ellipse', { cx: -14, cy: -26, rx: 13, ry: 5, fill: '#fff', opacity: 0.45, transform: 'rotate(-28 -14 -26)' }));
}

function gradients(prefix) {
  const list = GEM_COLORS.map((pal, c) =>
    s('linearGradient', { id: prefix + c, x1: '12%', y1: '4%', x2: '88%', y2: '96%' },
      s('stop', { offset: 0, 'stop-color': pal.light }),
      s('stop', { offset: 0.48, 'stop-color': pal.mid }),
      s('stop', { offset: 1, 'stop-color': pal.dark })));
  list.push(s('radialGradient', { id: prefix + 'p', cx: '34%', cy: '28%', r: '80%' },
    s('stop', { offset: 0, 'stop-color': '#7d7fb5' }),
    s('stop', { offset: 0.45, 'stop-color': '#2b2b52' }),
    s('stop', { offset: 1, 'stop-color': '#0b0b1c' })));
  return list;
}

// A rajzok egyszer kerülnek az oldalra (láthatatlanul), a táblán lévő kövek csak hivatkoznak rájuk.
export function gemSprite() {
  const box = { viewBox: '0 0 100 100' };
  return s('svg', { class: 'sprite', 'aria-hidden': 'true' },
    s('defs', null, gradients('gg')),
    GEM_COLORS.map((_, c) => s('symbol', { id: 'gem-' + c, ...box }, gemBody(c, 'gg'))),
    s('symbol', { id: 'gem-p', ...box }, prismBody('gg')),
    // villám: fehér sáv, a két végén nyíllal (vízszintes és függőleges változat)
    ['ov-line', 'ov-line-v'].map((id, k) => s('symbol', { id, ...box },
      s('g', { transform: 'translate(50 48)' + (k ? ' rotate(90)' : '') },
        s('rect', { x: -47, y: -8, width: 94, height: 16, rx: 8, fill: '#fff', 'fill-opacity': 0.95, stroke: '#1b1340', 'stroke-opacity': 0.55, 'stroke-width': 2 }),
        s('path', { d: 'M-41 0-30-5.5v11zM41 0 30-5.5v11z', fill: '#2a1d63' }),
        s('rect', { x: -20, y: -1.6, width: 40, height: 3.2, rx: 1.6, fill: '#2a1d63', 'fill-opacity': 0.5 })))),
    // bomba: szaggatott fehér gyűrű
    s('symbol', { id: 'ov-bomb', ...box },
      s('g', { transform: 'translate(50 48)' },
        s('circle', { r: 30, fill: 'none', stroke: '#1b1340', 'stroke-opacity': 0.5, 'stroke-width': 9.5 }),
        s('circle', { r: 30, fill: 'none', stroke: '#fff', 'stroke-width': 6, 'stroke-dasharray': '10.2 5.5', 'stroke-linecap': 'round' }))),
    s('symbol', { id: 'g-star', viewBox: '0 0 24 24' },
      s('path', { d: 'M12 2.4l2.9 6.1 6.7.9-4.9 4.7 1.2 6.7L12 17.6l-5.9 3.2 1.2-6.7L2.4 9.4l6.7-.9z' })));
}

const useSvg = (cls, id) => s('svg', { class: cls, viewBox: '0 0 100 100', 'aria-hidden': 'true' }, s('use', { href: '#' + id }));

// Egy kő kinézetének beállítása (fajtaváltáskor és keverés utáni átszínezéskor is ez fut).
export function dressGem(el, gem) {
  el.dataset.c = String(gem.c);
  el.dataset.k = String(gem.k);
  const parts = [useSvg('gbody', gem.k === PRISM ? 'gem-p' : 'gem-' + gem.c)];
  if (gem.k === LINE_H || gem.k === LINE_V) parts.push(useSvg('gov line', gem.k === LINE_V ? 'ov-line-v' : 'ov-line'));
  if (gem.k === BOMB) parts.push(useSvg('gov bomb', 'ov-bomb'));
  el.replaceChildren(...parts);
}

export function gemEl(gem) {
  const el = h('div', { class: 'gem' });
  dressGem(el, gem);
  return el;
}

// Kis kő a célok mellé és a magyarázatokba.
export function gemIcon(c, kind) {
  const el = h('span', { class: 'gicon' });
  dressGem(el, { c, k: kind || 0 });
  return el;
}

export function starSvg(cls) {
  return s('svg', { class: cls, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('use', { href: '#g-star' }));
}

// A főmenü csempéjének ábrája: hat kő, mint egy kis tábla.
export function gemsArt() {
  const spots = [[0, 2], [29, 2], [58, 2], [0, 34], [29, 34], [58, 34]];
  const order = [0, 4, 2, 3, 5, 1];
  return s('svg', { class: 'art gems-art', viewBox: '0 0 88 66', 'aria-hidden': 'true' },
    s('defs', null, gradients('ma')),
    spots.map(([x, y], k) => s('g', { transform: 'translate(' + x + ' ' + y + ') scale(0.3)' }, gemBody(order[k], 'ma'))));
}
