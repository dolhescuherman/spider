// Az ékkövek rajzai. Minden kő saját rajz: egy körvonalból a kód számolja ki a csiszolt lapokat
// (a bal felső sarokból jövő fény felé világosabbak, az ellenkező oldalon sötétebbek).
// A hat kő alakja is más, nem csak a színe, így színtévesztő szemmel is megkülönböztethetők.

import { h, s } from '../dom.js';
import { LINE_H, LINE_V, BOMB, PRISM, KEY, COMET } from './engine.js';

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
  const two = (id, a, b) => s('linearGradient', { id: prefix + id, x1: '10%', y1: '0%', x2: '90%', y2: '100%' },
    s('stop', { offset: 0, 'stop-color': a }), s('stop', { offset: 1, 'stop-color': b }));
  list.push(two('k', '#fff3b0', '#e59a12'), two('w', '#e2ab68', '#93602a'), two('m', '#dfe6f2', '#8792a8'), two('s', '#8fe36b', '#2c8a35'));
  return list;
}

// A kulcs: arany fej, szár és két fog.
function keyBody(prefix) {
  const gold = 'url(#' + prefix + 'k)';
  const edge = { stroke: '#7a4d00', 'stroke-width': 4.5, 'stroke-linejoin': 'round' };
  return s('g', { transform: 'translate(50 48) rotate(-18)' },
    s('ellipse', { cx: 0, cy: 44, rx: 22, ry: 4, fill: '#000', opacity: 0.3, transform: 'rotate(18)' }),
    s('path', { d: 'M-6-8h12v50h-12z M6 18h16v9H6z M6 31h12v9H6z', fill: gold, ...edge }),
    s('circle', { cx: 0, cy: -22, r: 21, fill: gold, ...edge }),
    s('circle', { cx: 0, cy: -24, r: 8.5, fill: '#2a1d63', stroke: '#7a4d00', 'stroke-width': 3 }),
    s('path', { d: 'M-14-33a17 17 0 0 1 16-8', fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.8 }));
}

// A láda: egy réteg sima deszka, kettő keresztmerevítővel, három vasalással.
function crateBody(layers, prefix) {
  const wood = 'url(#' + prefix + 'w)';
  const iron = 'url(#' + prefix + 'm)';
  const parts = [
    s('rect', { x: 6, y: 8, width: 88, height: 86, rx: 12, fill: '#000', opacity: 0.28 }),
    s('rect', { x: 6, y: 5, width: 88, height: 86, rx: 12, fill: wood, stroke: '#4f2d0e', 'stroke-width': 5 }),
    s('path', { d: 'M9 33h82M9 62h82', stroke: '#4f2d0e', 'stroke-width': 3, opacity: 0.55 }),
    s('path', { d: 'M13 12h74', stroke: '#fff', 'stroke-width': 3.5, 'stroke-linecap': 'round', opacity: 0.35 }),
    s('rect', { x: 15, y: 14, width: 70, height: 68, rx: 7, fill: 'none', stroke: '#f6d29b', 'stroke-width': 2, opacity: 0.4 }),
  ];
  if (layers === 2) {
    parts.push(
      s('path', { d: 'M17 16 83 80M83 16 17 80', stroke: '#4f2d0e', 'stroke-width': 15, 'stroke-linecap': 'round' }),
      s('path', { d: 'M17 16 83 80M83 16 17 80', stroke: '#c98d4b', 'stroke-width': 9, 'stroke-linecap': 'round' }));
  }
  if (layers >= 3) {
    parts.push(
      s('path', { d: 'M17 16 83 80M83 16 17 80', stroke: '#2b3142', 'stroke-width': 15, 'stroke-linecap': 'round' }),
      s('path', { d: 'M17 16 83 80M83 16 17 80', stroke: iron, 'stroke-width': 9, 'stroke-linecap': 'round' }),
      s('rect', { x: 9, y: 8, width: 82, height: 80, rx: 10, fill: 'none', stroke: '#2b3142', 'stroke-width': 11 }),
      s('rect', { x: 9, y: 8, width: 82, height: 80, rx: 10, fill: 'none', stroke: iron, 'stroke-width': 6 }),
      [[12, 11], [88, 11], [12, 85], [88, 85], [50, 48]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 4.2, fill: '#f2f5fb', stroke: '#2b3142', 'stroke-width': 2 })));
  }
  return s('g', null, parts);
}

// A lánc: két keresztben futó lánc, középen lakattal. A kő fölé kerül.
function chainBody(prefix) {
  const links = 'M8 12 92 84M92 12 8 84';
  return s('g', null,
    s('path', { d: links, stroke: '#1d2130', 'stroke-width': 10.5, 'stroke-linecap': 'round' }),
    s('path', { d: links, stroke: 'url(#' + prefix + 'm)', 'stroke-width': 5.5, 'stroke-linecap': 'round', 'stroke-dasharray': '9 6' }),
    s('path', { d: 'M42 50v-7a8 8 0 0 1 16 0v7', fill: 'none', stroke: '#1d2130', 'stroke-width': 8, 'stroke-linecap': 'round' }),
    s('path', { d: 'M42 50v-7a8 8 0 0 1 16 0v7', fill: 'none', stroke: 'url(#' + prefix + 'm)', 'stroke-width': 4, 'stroke-linecap': 'round' }),
    s('rect', { x: 36, y: 48, width: 28, height: 22, rx: 5, fill: 'url(#' + prefix + 'k)', stroke: '#5c3b00', 'stroke-width': 3 }),
    s('path', { d: 'M50 56v6', stroke: '#5c3b00', 'stroke-width': 4.5, 'stroke-linecap': 'round' }));
}

// A moha: puha zöld párna, apró levelekkel.
function mossBody(prefix) {
  const bumps = [[26, 28, 20], [52, 22, 19], [76, 30, 18], [24, 54, 19], [50, 50, 24], [78, 56, 18], [30, 76, 18], [56, 78, 19], [76, 76, 16]];
  return s('g', null,
    s('rect', { x: 7, y: 9, width: 86, height: 86, rx: 26, fill: '#000', opacity: 0.28 }),
    bumps.map(([x, y, r]) => s('circle', { cx: x, cy: y, r: r + 3.5, fill: '#14501f' })),
    bumps.map(([x, y, r]) => s('circle', { cx: x, cy: y, r, fill: 'url(#' + prefix + 's)' })),
    bumps.map(([x, y, r]) => s('ellipse', { cx: x - r * 0.3, cy: y - r * 0.38, rx: r * 0.36, ry: r * 0.2, fill: '#eaffd6', opacity: 0.55, transform: 'rotate(-30 ' + (x - r * 0.3).toFixed(1) + ' ' + (y - r * 0.38).toFixed(1) + ')' })),
    [[40, 38], [64, 40], [40, 64], [66, 66], [52, 30]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 2.6, fill: '#14501f', opacity: 0.6 })));
}

// A rajzok egyszer kerülnek az oldalra (láthatatlanul), a táblán lévő kövek csak hivatkoznak rájuk.
export function gemSprite() {
  const box = { viewBox: '0 0 100 100' };
  return s('svg', { class: 'sprite', 'aria-hidden': 'true' },
    s('defs', null, gradients('gg')),
    GEM_COLORS.map((_, c) => s('symbol', { id: 'gem-' + c, ...box }, gemBody(c, 'gg'))),
    s('symbol', { id: 'gem-p', ...box }, prismBody('gg')),
    s('symbol', { id: 'gem-key', ...box }, keyBody('gg')),
    [1, 2, 3].map((n) => s('symbol', { id: 'ob-crate-' + n, ...box }, crateBody(n, 'gg'))),
    s('symbol', { id: 'ob-chain', ...box }, chainBody('gg')),
    s('symbol', { id: 'ob-moss', ...box }, mossBody('gg')),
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
    // üstökös: fehér, négyágú csillag, mögötte három kisebbedő pötty a csóva
    s('symbol', { id: 'ov-comet', ...box },
      s('g', { transform: 'translate(50 48)' },
        [[-21, 23, 7], [-32, 33, 5], [-40, 41, 3.4]].map(([x, y, r]) =>
          s('circle', { cx: x, cy: y, r, fill: '#fff', 'fill-opacity': 0.92, stroke: '#1b1340', 'stroke-opacity': 0.55, 'stroke-width': 2 })),
        s('path', { d: 'M4-34 11-11 34-4 11 3 4 26-3 3-26-4-3-11z', fill: '#fff', stroke: '#1b1340', 'stroke-opacity': 0.6, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
        s('circle', { cx: 4, cy: -4, r: 4.2, fill: '#2a1d63', 'fill-opacity': 0.45 }))),
    s('symbol', { id: 'g-star', viewBox: '0 0 24 24' },
      s('path', { d: 'M12 2.4l2.9 6.1 6.7.9-4.9 4.7 1.2 6.7L12 17.6l-5.9 3.2 1.2-6.7L2.4 9.4l6.7-.9z' })));
}

const useSvg = (cls, id) => s('svg', { class: cls, viewBox: '0 0 100 100', 'aria-hidden': 'true' }, s('use', { href: '#' + id }));

// Egy kő kinézetének beállítása (fajtaváltáskor és keverés utáni átszínezéskor is ez fut).
export function dressGem(el, gem) {
  el.dataset.c = String(gem.c);
  el.dataset.k = String(gem.k);
  const parts = [useSvg('gbody', gem.k === PRISM ? 'gem-p' : gem.k === KEY ? 'gem-key' : 'gem-' + gem.c)];
  if (gem.k === LINE_H || gem.k === LINE_V) parts.push(useSvg('gov line', gem.k === LINE_V ? 'ov-line-v' : 'ov-line'));
  if (gem.k === BOMB) parts.push(useSvg('gov bomb', 'ov-bomb'));
  if (gem.k === COMET) parts.push(useSvg('gov comet', 'ov-comet'));
  el.replaceChildren(...parts);
  setTimer(el, gem.t);
}

// Az időzített kő számlálója (0 vagy semmi: nincs számláló).
export function setTimer(el, count) {
  let badge = el.querySelector('.g-timer');
  if (!(count > 0)) { if (badge) badge.remove(); delete el.dataset.hot; return; }
  if (!badge) { badge = h('b', { class: 'g-timer' }); el.append(badge); }
  badge.textContent = String(count);
  if (count <= 3) el.dataset.hot = '1'; else delete el.dataset.hot;
}

// Akadály a táblán: 'crate' (láda, rétegszámmal), 'moss' (moha), 'chain' (lánc a kő fölött).
export function obEl(kind, layers) {
  const el = h('div', { class: 'g-ob ' + kind });
  setOb(el, kind, layers);
  return el;
}

export function setOb(el, kind, layers) {
  el.dataset.n = String(layers || 1);
  el.replaceChildren(useSvg('obody', kind === 'crate' ? 'ob-crate-' + Math.max(1, Math.min(3, layers || 1)) : kind === 'moss' ? 'ob-moss' : 'ob-chain'));
}

// Kis ábra a célok mellé: 'crate', 'moss' vagy 'key'.
export function obIcon(kind) {
  return h('span', { class: 'gicon' }, useSvg('obody', kind === 'crate' ? 'ob-crate-1' : kind === 'moss' ? 'ob-moss' : 'gem-key'));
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

// A segítségek ábrái: kalapács, keverés, +3 lépés.
export function boostIcon(kind) {
  const svg = (...kids) => s('svg', { class: 'g-bicon', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, kids);
  if (kind === 'hammer') {
    return svg(
      s('rect', { x: 10.4, y: 8, width: 3.2, height: 14.5, rx: 1.6, fill: '#c98b4a', transform: 'rotate(42 12 12)' }),
      s('rect', { x: 4.5, y: 2.5, width: 15, height: 7.5, rx: 2.2, fill: '#e8eef8', stroke: '#8793ad', 'stroke-width': 1, transform: 'rotate(42 12 12)' }));
  }
  if (kind === 'shuffle') {
    const line = { fill: 'none', stroke: '#8fd3ff', 'stroke-width': 2.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    return svg(
      s('path', { ...line, d: 'M3 7.5h3.5c5 0 5 9 10 9H20' }),
      s('path', { ...line, d: 'M3 16.5h3.5c5 0 5-9 10-9H20' }),
      s('path', { ...line, d: 'M17.5 4.5l3 3-3 3' }),
      s('path', { ...line, d: 'M17.5 13.5l3 3-3 3' }));
  }
  return svg(
    s('circle', { cx: 12, cy: 12, r: 10.5, fill: '#ffd35a', stroke: '#b98a1a', 'stroke-width': 1 }),
    s('text', { x: 12, y: 16.2, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 800, fill: '#3a2500' }, '+3'));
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
