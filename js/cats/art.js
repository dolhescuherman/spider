// Race for the Cats – saját rajzok: macskák, helyszínek, tárgyak és jelek. Minden kép 100×130-as mezőben készül.
// A lényeg a 35–95. sor közé kerül: az asztalon lévő kis lapokon csak az látszik.

import { s } from '../dom.js';

// ---------- Rajzeszközök ----------

const p = (d, fill, line, w, o) => s('path', { d, fill: fill || 'none', stroke: line, 'stroke-width': line ? w || 2 : null, 'stroke-linecap': line ? 'round' : null, 'stroke-linejoin': line ? 'round' : null, opacity: o });
const r = (x, y, w, hh, fill, rx, line, lw, o) => s('rect', { x, y, width: w, height: hh, fill, rx, stroke: line, 'stroke-width': line ? lw || 1.5 : null, opacity: o });
const c = (cx, cy, rad, fill, line, w, o) => s('circle', { cx, cy, r: rad, fill, stroke: line, 'stroke-width': line ? w || 1.5 : null, opacity: o });
const e = (cx, cy, rx, ry, fill, line, w, o) => s('ellipse', { cx, cy, rx, ry, fill, stroke: line, 'stroke-width': line ? w || 1.5 : null, opacity: o });
const g = (x, y, k, ...kids) => s('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + k + ')' }, kids);
const turn = (x, y, deg, k, ...kids) => s('g', { transform: 'translate(' + x + ' ' + y + ') rotate(' + deg + ') scale(' + k + ')' }, kids);
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// ---------- Macskák ----------

// Bundák: szín, sötét csík, világos folt.
const FUR = {
  ginger: ['#e58f3f', '#b8641f', '#fbe3c0'], black: ['#34323d', '#17161d', '#5b5868'], white: ['#f6eee2', '#cbbba2', '#ffffff'],
  grey: ['#93a0b0', '#64707f', '#e3e9ef'], sand: ['#d9b27a', '#a77c42', '#f8ead0'],
};

function face(x, y, q, fur, mood) {
  const dark = fur === 'black';
  const ink = dark ? '#0c0b10' : '#2b1a10';
  const dx = q * 0.42;
  const ey = y + q * 0.02;
  const out = [];
  for (const side of [-1, 1]) {
    const ex = x + side * dx;
    if (mood === 'nap') out.push(p('M' + (ex - q * 0.2) + ' ' + ey + 'q' + q * 0.2 + ' ' + q * 0.22 + ' ' + q * 0.4 + ' 0', null, dark ? '#f3d489' : ink, q * 0.11));
    else {
      out.push(e(ex, ey, q * 0.21, q * 0.24, fur === 'grey' ? '#9fe08a' : '#ffd964', ink, q * 0.05),
        e(ex + (mood === 'left' ? -q * 0.05 : mood === 'right' ? q * 0.05 : 0), ey, q * 0.075, q * 0.19, ink));
    }
    if (mood === 'angry') out.push(p('M' + (ex + side * q * 0.24) + ' ' + (ey - q * 0.36) + 'l' + -side * q * 0.44 + ' ' + q * 0.17, null, ink, q * 0.1));
  }
  out.push(e(x, y + q * 0.5, q * 0.34, q * 0.24, FUR[fur][2], null, 0, dark ? 0.45 : 0.95),
    p('M' + (x - q * 0.1) + ' ' + (y + q * 0.33) + 'h' + q * 0.2 + 'l' + -q * 0.1 + ' ' + q * 0.13 + 'z', '#d96f6f'),
    p('M' + x + ' ' + (y + q * 0.45) + 'v' + q * 0.1 + 'm0 0q' + -q * 0.12 + ' ' + q * 0.12 + ' ' + -q * 0.22 + ' 0m' + q * 0.22 + ' 0q' + q * 0.12 + ' ' + q * 0.12 + ' ' + q * 0.22 + ' 0', null, ink, q * 0.05));
  for (const side of [-1, 1]) {
    out.push(p('M' + (x + side * q * 0.42) + ' ' + (y + q * 0.45) + 'l' + side * q * 0.62 + ' ' + -q * 0.1 + 'M' + (x + side * q * 0.42) + ' ' + (y + q * 0.55) + 'l' + side * q * 0.6 + ' ' + q * 0.08,
      null, dark ? '#d8d2c4' : '#fff', q * 0.045, 0.85));
  }
  return out;
}

function head(x, y, q, fur, mood) {
  const [f, d] = FUR[fur];
  const out = [];
  for (const k of [-1, 1]) {
    out.push(p('M' + (x + k * q * 0.93) + ' ' + (y - q * 0.2) + 'L' + (x + k * q * 0.88) + ' ' + (y - q * 1.45) + 'Q' + (x + k * q * 0.5) + ' ' + (y - q * 1.2) + ' ' + (x + k * q * 0.12) + ' ' + (y - q * 0.85) + 'Z', f),
      p('M' + (x + k * q * 0.76) + ' ' + (y - q * 0.6) + 'L' + (x + k * q * 0.74) + ' ' + (y - q * 1.14) + 'L' + (x + k * q * 0.36) + ' ' + (y - q * 0.8) + 'Z', fur === 'black' ? '#7a5a66' : '#eba79a'));
  }
  out.push(e(x, y, q * 1.04, q * 0.94, f));
  if (fur === 'white') out.push(p('M' + (x + q * 0.06) + ' ' + (y - q * 0.93) + 'Q' + (x + q * 1.05) + ' ' + (y - q * 0.9) + ' ' + (x + q * 1.03) + ' ' + (y + q * 0.05) + 'Q' + (x + q * 0.45) + ' ' + (y - q * 0.05) + ' ' + (x + q * 0.06) + ' ' + (y - q * 0.93) + 'Z', '#e58f3f'));
  else if (fur !== 'black') {
    out.push(p('M' + x + ' ' + (y - q * 0.9) + 'v' + q * 0.42 + 'M' + (x - q * 0.3) + ' ' + (y - q * 0.84) + 'l' + q * 0.07 + ' ' + q * 0.36 + 'M' + (x + q * 0.3) + ' ' + (y - q * 0.84) + 'l' + -q * 0.07 + ' ' + q * 0.36
      + 'M' + (x - q) + ' ' + (y + q * 0.05) + 'l' + q * 0.26 + ' ' + q * 0.04 + 'M' + (x + q) + ' ' + (y + q * 0.05) + 'l' + -q * 0.26 + ' ' + q * 0.04, null, d, q * 0.12));
  }
  out.push(face(x, y, q, fur, mood));
  return out;
}

const POSE = {
  sit: ([f, d, l], fur, mood) => [
    p('M66 90C92 92 94 66 82 56', null, d, 8), p('M30 94C22 70 34 52 42 46H60C70 54 80 72 72 94Z', f),
    p('M43 60C41 74 43 84 45 94H57C59 84 61 74 59 60Q51 66 43 60Z', l, null, 0, fur === 'black' ? 0.35 : 0.9),
    p('M34 74l8 2M32 82l8 1M70 74l-8 2M72 82l-8 1', null, d, 3), e(43, 93, 8, 4.5, l), e(59, 93, 8, 4.5, l), head(51, 34, 19, fur, mood)],
  loaf: ([f, d], fur, mood) => [
    p('M14 94C6 62 34 50 58 52C86 54 98 72 92 94Z', f), p('M56 53l3 10M68 55l2 10M79 61l-1 9', null, d, 4),
    p('M90 90C80 98 62 97 52 93', null, d, 8), head(34, 56, 19, fur, mood)],
  curl: ([f, d], fur) => [
    e(53, 72, 42, 23, f), p('M52 50l1 10M65 51l0 10M77 56l-3 9', null, d, 4), p('M92 74C92 98 52 99 34 92', null, d, 10), head(32, 70, 18, fur, 'nap')],
  stalk: ([f, d, l], fur, mood) => [
    p('M20 62C4 54 4 36 14 26', null, d, 7), p('M12 92C10 66 26 48 44 58C58 66 66 62 76 66L78 92H66L62 82H34L28 92Z', f),
    p('M26 58l3 9M37 57l2 9M49 62l0 8', null, d, 4), e(22, 92, 9, 4, l), e(72, 92, 9, 4, l), head(73, 58, 18, fur, mood)],
  peek: (_, fur, mood) => head(50, 58, 25, fur, mood),
};

const cat = (pose, fur, mood, x = 18, y = 34, k = 0.62) => g(x, y, k, POSE[pose](FUR[fur], fur, mood));
const paws = (fur, x = 18, y = 28, k = 0.66) => g(x, y, k, [34, 66].map((q) => e(q, 86, 9, 7, FUR[fur][2], FUR[fur][1], 1)));

// ---------- Ismétlődő elemek ----------

const WOOD = '#7a4a2b';
const sky = (f) => r(0, 0, 100, 130, f);
const floor = (y, f, line) => [r(0, y, 100, 132 - y, f), line ? p('M0 ' + y + 'h100', null, line, 2.5) : null];
const stars = () => [[12, 14], [30, 40], [52, 18], [90, 48], [70, 38], [8, 56], [92, 36]].map(([x, y]) => c(x, y, 0.9, '#fff', null, 0, 0.8));
const moon = (x = 80, y = 44) => c(x, y, 10, '#fbeec4');
const sun = (x = 80, y = 44, q = 11) => [c(x, y, q, '#ffc83d'), row(8, (i) => turn(x, y, i * 45, 1, p('M0 ' + -(q + 3) + 'v-5', null, '#ffc83d', 2.4)))];
const fish = (x, y, k, f = '#bfe3f5') => g(x, y, k, p('M0 0Q9 -8 20 0L27 -6V6L20 0Q9 8 0 0Z', f, '#1d3f5c', 1.2), c(5, -1, 1.2, '#1d3f5c'));
const crate = (x, y, w, hh) => [r(x, y, w, hh, '#c08a52', 0, '#7d5127', 1.4), r(x + w * 0.4, y, w * 0.2, hh, '#dcae78'), p('M' + x + ' ' + y + 'h' + w, null, '#7d5127', 2)];
const wave = (y, f) => p('M-5 ' + y + 'q8 -5 16 0t16 0 16 0 16 0 16 0 16 0 16 0V135H-5Z', f);
const brick = (f, line) => [sky(f), row(11, (i) => p('M0 ' + (i * 12 + 4) + 'h100' + row(4, (k) => 'M' + (k * 28 + (i % 2 ? 14 : 2)) + ' ' + (i * 12 + 4) + 'v12').join(''), null, line, 1.2))];
const leaf = (x, y, deg = 0, k = 1, f = '#6cc06a') => turn(x, y, deg, k, p('M0 0C-9 -8 -8 -20 0 -28C8 -20 9 -8 0 0Z', f, '#2c6b34', 1.3), p('M0 0V-22', null, '#2c6b34', 1));
const flower = (x, y, k, f) => g(x, y, k, p('M0 0v16', null, '#2c6b34', 2), row(5, (i) => turn(0, 0, i * 72, 1, e(0, -4.5, 3, 4, f, '#5b2a3a', 0.6))), c(0, 0, 2.6, '#ffe08a'));
const grass = (y, f = '#5aa552') => [r(0, y, 100, 132 - y, f), row(9, (i) => p('M' + (i * 12 + 3) + ' ' + (y + 1) + 'l2 -5 2 5 2 -4 1 4', f))];
const crown = (x, y, k) => g(x, y, k, p('M-12 8V-6L-5 1L0 -9L5 1L12 -6V8Z', '#f2c14e', '#8a5f10', 1.6), c(0, 4, 1.8, '#b9322b'));
const stripes = (n, a, b, y = 0, hh = 24) => row(n, (i) => p('M' + i * 100 / n + ' ' + y + 'h' + 100 / n + 'v' + hh + 'q' + -50 / n + ' 9 ' + -100 / n + ' 0Z', i % 2 ? a : b));
const fence = (f = '#8f6b4a', line = '#5a3f28', y = 84) => row(6, (i) => p('M' + i * 17 + ' 132V' + y + 'l8 -9 8 9V132Z', f, line, 1.2));
const van = (f) => [sky('#c9d3da'), r(0, 100, 100, 32, '#6b6f75'), r(6, 34, 84, 60, f, 6), r(14, 42, 46, 40, '#3a2415')];
const vanFront = (f) => [r(14, 80, 46, 14, f), r(66, 44, 18, 20, '#bfe3f5', 3), c(26, 98, 9, '#222'), c(74, 98, 9, '#222')];
const pyramid = (x, y, w, a = '#dca33a', b = '#b87f22') => [p('M' + (x - w) + ' ' + y + 'L' + x + ' ' + (y - w * 1.3) + 'L' + (x + w) + ' ' + y + 'Z', a), p('M' + x + ' ' + (y - w * 1.3) + 'L' + (x + w) + ' ' + y + 'H' + (x + w * 0.35) + 'Z', b)];
const sand = () => [sky('#f4c95d'), c(76, 46, 11, '#fff0b8'), r(0, 90, 100, 42, '#c98f34'), p('M0 98h100M0 108h100', null, '#8f601a', 1.6)];
const column = (x, y = 34, hh = 60, f = '#f0dfb4', line = '#a9853d') => [r(x, y, 12, hh, f, 0, line), r(x - 3, y - 5, 18, 6, f, 1, line), r(x - 3, y + hh - 2, 18, 6, f, 1, line), p('M' + (x + 4) + ' ' + (y + 4) + 'v' + (hh - 9) + 'm4 0v' + -(hh - 9), null, line, 1)];
const room = (f, ground = '#a8693a') => [sky(f), floor(94, ground, '#6f4120')];
const palace = () => [sky('#8d3143'), row(5, (i) => row(6, (k) => c(i * 24 + (k % 2 ? 12 : 0), k * 16 + 10, 1.8, '#c9803f'))), floor(94, '#d9b27a', '#8a5f10')];
const books = (x, y, n, tones) => row(n, (i) => r(x + i * 7, y + (i % 3) * 2, 6, 20 - (i % 3) * 2, tones[i % tones.length], 1, '#3a2415', 0.8));
const TONES = ['#b9322b', '#3f8fd6', '#4fa552', '#e3b72c', '#8a4a78', '#c66a3a'];
const shelf = (y) => r(0, y, 100, 5, '#6f4120');
const pane = (x, y, w, hh, f = '#d8eef2', line = '#fff8e8') => [r(x, y, w, hh, f, 1, line, 3), p('M' + (x + w / 2) + ' ' + y + 'v' + hh + 'M' + x + ' ' + (y + hh / 2) + 'h' + w, null, line, 2)];
const pot = (x, y, k = 1) => g(x, y, k, p('M-10 -10h20l-3 18h-14z', '#c66a3a', '#7d3b1a', 1.5));
const bin = (x, y, f = '#8b97a3', line = '#59646f') => [r(x, y, 26, 36, f, 3), p('M' + (x - 2) + ' ' + y + 'h30M' + (x + 6) + ' ' + (y + 6) + 'v26m7 0v-26m7 0v26', null, line, 2.6)];
const heart = (x, y, k, f, line) => g(x, y, k, p('M0 6C-10 -2 -5 -8 0 -3C5 -8 10 -2 0 6Z', f || 'none', line || '#8a231d', 1.6));
const zzz = (x, y, f = '#5d351d') => p('M' + x + ' ' + y + 'h6l-6 7h6M' + (x + 9) + ' ' + (y - 9) + 'h8l-8 9h8', null, f, 2);

// ---------- Területek ----------

const PLACES = {
  'Harbour Wall': () => [sky('#23426f'), stars(), moon(), wave(66, '#2f6ca3'), wave(76, '#3f8fd6'), r(0, 92, 100, 40, '#8d8578'), p('M0 104h100M22 92v12M58 92v12M84 92v12M40 104v26M74 104v26', null, '#5d574d', 1.5), cat('sit', 'ginger', 'left')],
  'Back Yard Gang': () => [brick('#7b5a52', '#5f423c'), bin(74, 60), r(0, 94, 100, 38, '#4a3f3c'), cat('sit', 'black', 'angry', 30, 30, 0.66), cat('loaf', 'grey', '', -2, 50, 0.48), cat('sit', 'ginger', 'left', 62, 52, 0.46)],
  'Old Barn': () => [sky('#f0c987'), p('M4 60L50 28L96 60V96H4Z', '#a5322c', '#6d1c18', 2), p('M4 60L50 28L96 60', null, '#fff5e0', 4), r(30, 56, 40, 40, '#3a1f10'), grass(94, '#c9a24a'), cat('peek', 'sand', '', 22, 38, 0.56), crate(74, 80, 22, 18), crate(8, 82, 18, 16)],
  'Royal Cushion': () => [palace(), p('M12 84Q50 74 88 84Q98 96 86 102Q50 96 14 102Q2 96 12 84Z', '#6b3fa0', '#3f2166', 2), c(14, 86, 3, '#f2c14e'), c(86, 86, 3, '#f2c14e'), cat('loaf', 'white', '', 18, 28, 0.62), crown(38, 46, 0.8)],
  "Grandma's House": () => [room('#e9d2c0', '#9b5d38'), pane(66, 38, 26, 30), r(8, 50, 44, 40, '#8a4a78', 8), r(2, 66, 12, 28, '#73396a', 5), r(48, 66, 12, 28, '#73396a', 5), cat('curl', 'grey', '', 8, 26, 0.52), c(80, 92, 8, '#b9322b'), p('M74 90q6 -5 12 0M74 94q6 4 12 0M86 97q10 6 -8 9', null, '#7d1f1c', 1.4)],

  'Fish Market': () => [sky('#d9e6ea'), stripes(5, '#fff8e8', '#3f8fd6', 10), cat('loaf', 'white', 'right', 16, 37, 0.66), floor(92, '#a8693a', '#6f4120'), fish(6, 97, 1), fish(38, 98, 1), fish(68, 97, 1), fish(74, 85, 0.8)],
  'Goldfish Pond': () => [sky('#cfe7c6'), e(66, 104, 58, 22, '#3f8fd6', '#8b8f86', 5), fish(56, 102, 1, '#ff9a4d'), fish(80, 112, 0.8, '#ffb36b'), cat('stalk', 'sand', 'left', 8, 34), leaf(92, 64, 14, 1.1), leaf(84, 62, -16, 0.9)],
  'Fishing Pier': () => [sky('#f5c79a'), c(24, 54, 10, '#ffe9b0'), wave(70, '#3f8fd6'), wave(82, '#2f6ca3'), r(30, 88, 72, 7, '#8f6b4a', 0, '#5a3f28'), r(44, 95, 6, 36, '#6b4a30'), r(80, 95, 6, 36, '#6b4a30'), cat('sit', 'grey', 'left', 34, 32, 0.58), p('M50 74L18 44v36', null, '#4a2b17', 1.6), fish(6, 86, 0.8, '#ff9a4d')],
  'Sushi Bar': () => [room('#33222e', '#5d351d'), stripes(4, '#b9322b', '#fff8e8', 26, 14), cat('peek', 'black', '', 18, 28, 0.66), r(0, 82, 100, 14, '#c58b55'), [14, 40, 66].map((x) => [e(x + 9, 92, 13, 4, '#fff8e8', '#8b8f86', 1), r(x, 80, 18, 10, '#fff', 4, '#cbbba2', 1), r(x, 77, 18, 6, '#ff8a5c', 3), r(x + 7, 77, 4, 13, '#1f3d2c')])],
  'Aquarium': () => [room('#dfe5ea'), r(8, 42, 84, 50, '#7cc4ea', 4, '#3a4a55', 3), r(8, 82, 84, 10, '#e6d3a8'), fish(16, 56, 1, '#ff9a4d'), fish(60, 52, 1, '#ffd964'), fish(64, 72, 0.8, '#d96f6f'), p('M22 84q-4 -8 0 -14t0 -12', null, '#4fa552', 3), cat('peek', 'ginger', 'right', 24, 48, 0.5), c(50, 50, 1.6, '#fff'), c(54, 45, 1.2, '#fff')],
  'Duck Lake': () => [sky('#cdeaf3'), p('M0 70Q25 50 52 68T100 60V90H0Z', '#7fb96a'), wave(78, '#5aa9dd'), g(58, 74, 1, e(12, 10, 15, 8, '#fff', '#8b8f86', 1), c(0, -2, 6, '#fff', '#8b8f86', 1), p('M-6 -2l-6 2 6 2z', '#e58f3f'), c(-2, -3, 1, '#222')), cat('stalk', 'ginger', '', -4, 44, 0.54), leaf(6, 96, -10, 0.8), leaf(96, 100, 12, 1)],
  'Canning Factory': () => [sky('#cfd6cf'), p('M4 60V40l16 10V40l16 10V40l16 10H60V92H4Z', '#7b5a52', '#4a342e', 1.6), r(66, 34, 8, 40, '#7b5a52'), c(72, 30, 6, '#fff', null, 0, 0.8), c(80, 26, 4, '#fff', null, 0, 0.8), floor(92, '#6b6f75', '#3a3d42'), [6, 28, 50].map((x) => [r(x, 84, 18, 13, '#d5dbe0', 2, '#6b757d', 1.4), fish(x + 3, 91, 0.45, '#3f8fd6')]), cat('sit', 'black', 'left', 56, 42, 0.54)],
  'Lighthouse': () => [sky('#23426f'), stars(), p('M70 46L-6 32V62Z', '#ffe9a3', null, 0, 0.5), p('M64 96L69 50H81L86 96Z', '#fff8e8', '#3a2415', 1.5), p('M67 66h16l1 10H66Z', '#b9322b'), r(68, 40, 14, 10, '#ffc83d', 0, '#3a2415'), p('M66 40l9 -8 9 8Z', '#b9322b'), wave(84, '#2f6ca3'), p('M20 132Q26 90 58 92T104 96V132Z', '#6b6f75'), cat('sit', 'white', 'left', 16, 42, 0.54)],
  'Lunch Box': () => [room('#f0e2b8', '#c58b55'), r(12, 72, 60, 26, '#3f8fd6', 5, '#1d3f5c', 2), r(12, 48, 60, 24, '#5aa9dd', 5, '#1d3f5c', 2), fish(18, 76, 1.2, '#ff9a4d'), r(52, 66, 16, 12, '#fff', 3, '#cbbba2', 1), cat('peek', 'grey', 'left', 52, 48, 0.44)],
  'Paddling Pool': () => [sky('#bfe6f2'), sun(18, 48, 8), grass(80), e(54, 98, 46, 14, '#5aa9dd', '#e3576a', 6), fish(20, 98, 0.9, '#ff9a4d'), cat('loaf', 'white', 'nap', 30, 38, 0.6), c(88, 88, 6, '#ffd964', '#b9322b', 2)],
  "Fishmonger's Van": () => [van('#3f8fd6'), cat('peek', 'black', 'angry', 8, 30, 0.6), vanFront('#3f8fd6'), paws('black', 8, 30, 0.6), fish(64, 78, 0.9, '#fff')],
  'Rain Barrel': () => [sky('#8ea6b8'), row(8, (i) => p('M' + (i * 13 + 5) + ' ' + (36 + (i % 3) * 9) + 'l-3 9', null, '#d8eef2', 1.6)), grass(94, '#4b8a4a'), p('M24 60Q18 80 26 102H70Q78 80 72 60Z', '#8f6b4a', '#4a2b17', 2), p('M21 74h54M23 90h50', null, '#59646f', 3), e(48, 60, 24, 6, '#3f8fd6', '#4a2b17', 2), cat('peek', 'ginger', 'left', 22, 26, 0.5), fish(66, 54, 0.7)],
  'Royal Fishpond': () => [palace(), column(4), column(84), e(52, 100, 46, 14, '#3f8fd6', '#f2c14e', 4), fish(20, 100, 0.9, '#ffd964'), fish(62, 104, 0.9, '#ff9a4d'), cat('sit', 'white', '', 22, 32, 0.6), crown(53, 34, 0.7)],

  'Box Mountain': () => [sky('#efd9b2'), crate(4, 36, 34, 24), crate(62, 38, 34, 24), crate(0, 58, 30, 40), crate(74, 58, 30, 40), cat('peek', 'grey', 'right', 18, 28, 0.66), crate(24, 84, 54, 44), paws('grey')],
  'Attic': () => [sky('#c79a68'), p('M-4 70L50 24L104 70', null, '#6f4120', 6), p('M50 24V96', null, '#8a5a34', 5), c(50, 50, 9, '#ffe9a3', '#6f4120', 3), floor(94, '#8a5a34', '#5a3520'), crate(4, 72, 28, 24), crate(10, 56, 18, 16), cat('stalk', 'black', '', 36, 42, 0.58)],
  'Parcel Depot': () => [room('#c9d3da', '#6b6f75'), shelf(62), shelf(94), crate(4, 42, 22, 20), crate(30, 48, 18, 14), crate(74, 40, 22, 22), crate(2, 74, 26, 20), crate(76, 72, 22, 22), cat('sit', 'ginger', '', 26, 38, 0.56), p('M42 58h0', null, '#fff')],
  'Recycling Yard': () => [brick('#8b97a3', '#737f8b'), r(0, 94, 100, 38, '#565b60'), bin(4, 60, '#4fa552', '#2c6b34'), bin(70, 60, '#3f8fd6', '#1d3f5c'), crate(34, 78, 32, 20), cat('sit', 'black', 'angry', 22, 22, 0.58)],
  'Bookshelf': () => [sky('#8a5a34'), books(2, 40, 14, TONES), shelf(62), books(2, 74, 4, TONES), books(76, 74, 4, TONES.slice(2)), shelf(96), cat('loaf', 'sand', 'nap', 24, 38, 0.56)],
  'Moving Day': () => [van('#e9a23b'), crate(16, 60, 20, 22), cat('peek', 'white', '', 20, 30, 0.54), vanFront('#e9a23b'), crate(52, 78, 24, 22), paws('white', 20, 30, 0.54)],
  'Workshop': () => [room('#d9b98a'), p('M12 38v20M9 38h6M30 38v16M26 54h8', null, '#59646f', 3), p('M80 38l-10 10M84 42l-10 10', null, '#b9322b', 4), r(0, 82, 100, 8, '#8a5a34'), r(8, 90, 8, 40, '#6f4120'), r(84, 90, 8, 40, '#6f4120'), crate(4, 66, 22, 16), cat('sit', 'ginger', 'right', 26, 26, 0.6), p('M76 82l8 -8 8 8Z', '#d5dbe0', '#59646f', 1)],
  "Postman's Van": () => [van('#b9322b'), cat('peek', 'ginger', 'right', 8, 30, 0.6), vanFront('#b9322b'), paws('ginger', 8, 30, 0.6), r(68, 72, 15, 10, '#fff8e8', 1), p('M68 72l7.500 6 7.500 -6', null, '#7d1f1c', 1.2)],
  'Shoe Box': () => [room('#e6cfd8', '#b98aa0'), cat('loaf', 'black', '', 16, 34, 0.66), r(10, 74, 80, 28, '#e3576a', 2, '#8a231d', 2), r(10, 74, 80, 6, '#f08a98'), p('M34 92q6 -8 12 0q8 0 18 3', null, '#fff8e8', 3)],
  'Laundry Basket': () => [room('#d8e4ea', '#9fb3bd'), p('M14 40q36 12 72 0', null, '#59646f', 1.4), p('M24 43h16v14h-16ZM60 43h12v16h-12Z', '#fff', '#8b97a3', 1), p('M18 74H82L76 102H24Z', '#d9b27a', '#8a5f34', 2), p('M22 82h56M24 90h52M36 74l2 28M50 74v28M64 74l-2 28', null, '#a77c42', 1.6), e(50, 74, 32, 7, '#fff', '#8b97a3', 1), cat('curl', 'ginger', '', 20, 28, 0.6)],
  'Piano Crate': () => [room('#4a5a78', '#33261f'), r(8, 60, 84, 38, '#2b1a14', 3, '#0c0b10', 2), r(8, 78, 84, 8, '#fff'), row(12, (i) => r(12 + i * 6.7, 78, 3, 5, '#111')), cat('stalk', 'white', '', 20, 8, 0.6), crate(0, 88, 20, 14)],
  'Toolshed': () => [sky('#cfe7c6'), p('M12 56L50 30L88 56V98H12Z', '#8f6b4a', '#4a2b17', 2), p('M8 58L50 28L92 58', null, '#4a2b17', 5), r(34, 58, 34, 40, '#3a2415'), cat('peek', 'black', 'angry', 28, 44, 0.46), grass(96), p('M78 98V66M72 66h12v-8M78 66v-8M72 66v-8', null, '#59646f', 2.6)],

  'Catnip Field': () => [sky('#dff0cf'), c(82, 44, 9, '#ffe08a'), grass(88), leaf(8, 96, -14, 1.4), leaf(22, 92, 6, 1.1), leaf(84, 94, 12, 1.5), leaf(95, 92, -8, 1.2), cat('curl', 'grey', '', 18, 34, 0.64), leaf(38, 106, -20, 0.9), leaf(56, 108, 14, 1)],
  'Herb Garden': () => [sky('#e8f0d0'), fence('#c9a56e', '#8a6a3a', 58), r(0, 92, 100, 40, '#7a4a2b'), leaf(8, 94, -20, 0.9), leaf(12, 94, 14, 0.9), leaf(86, 94, -14, 1), leaf(92, 94, 16, 1), cat('sit', 'sand', 'right', 20, 34, 0.6), leaf(70, 98, 0, 0.7)],
  'Greenhouse': () => [sky('#cfe3ea'), p('M4 96V58L50 28L96 58V96Z', '#d9f0e4', '#5d7f74', 3), p('M27 96V43M50 96V28M73 96V43M4 74h92', null, '#5d7f74', 1.8), floor(94, '#a8693a', '#6f4120'), pot(16, 92, 0.9), leaf(16, 84, -16, 0.9), leaf(16, 84, 16, 1), pot(84, 92, 0.9), leaf(84, 84, -14, 1), leaf(84, 84, 18, 0.8), cat('loaf', 'ginger', 'nap', 24, 36, 0.58)],
  "Vet's Garden": () => [sky('#d9edf2'), r(54, 36, 42, 54, '#fff8e8', 1, '#8b97a3', 1.6), p('M75 42v16M67 50h16', null, '#4fa552', 5), grass(88), leaf(10, 96, -16, 1.2), leaf(20, 94, 8, 1.3), cat('stalk', 'black', 'angry', 14, 36, 0.62), leaf(90, 100, 10, 1.1)],
  "The Dog's Garden": () => [sky('#cfe7f2'), p('M56 60L76 40L96 60V92H56Z', '#b9322b', '#6d1c18', 2), p('M66 92V74a10 10 0 0 1 20 0V92Z', '#2c190d'), c(76, 54, 3.5, '#fff8e8'), grass(90), g(80, 98, 0.8, p('M-12 0h20', null, '#fff8e8', 5), c(-13, -3, 3.500, '#fff8e8'), c(-13, 3, 3.500, '#fff8e8'), c(10, -3, 3.500, '#fff8e8'), c(10, 3, 3.500, '#fff8e8')), leaf(6, 98, -12, 1.2), cat('stalk', 'ginger', 'angry', 0, 38, 0.6)],
  'Flower Bed': () => [sky('#e3f2e8'), grass(84), cat('loaf', 'white', '', 18, 32, 0.64), r(0, 96, 100, 36, '#7a4a2b'), flower(10, 84, 1, '#e3576a'), flower(28, 88, 0.9, '#8a6ad0'), flower(46, 90, 0.9, '#e9a23b'), flower(64, 88, 0.9, '#e3576a'), flower(84, 82, 1, '#5aa9dd')],
  'Rose Arbour': () => [sky('#d9e8f5'), grass(90), p('M12 100V58a38 34 0 0 1 76 0V100', null, '#fff8e8', 7), row(9, (i) => { const a = Math.PI * (1 + i / 8); return [c(50 + 38 * Math.cos(a), 60 + 34 * Math.sin(a), 5, i % 2 ? '#e3576a' : '#5aa552', '#7d1f3a', 0.8)]; }), c(12, 74, 5, '#5aa552'), c(88, 78, 5, '#e3576a'), cat('sit', 'white', '', 20, 38, 0.58), crown(50, 40, 0.65)],
  'Window Box': () => [brick('#d9a07a', '#b8805a'), pane(18, 26, 64, 54, '#bfe3f5'), cat('peek', 'black', '', 22, 28, 0.56), r(10, 82, 80, 16, '#3f7a4a', 2, '#1f4a2a', 1.6), leaf(18, 84, -16, 0.7), leaf(28, 84, 10, 0.8), leaf(72, 84, -10, 0.8), leaf(83, 84, 14, 0.7)],
  'Vegetable Patch': () => [sky('#e6efc8'), fence('#d9c08a', '#8a6a3a', 62), r(0, 90, 100, 42, '#6b4226'), p('M0 100h100M0 112h100', null, '#4a2b17', 2), [12, 84].map((x) => [e(x, 94, 9, 6, '#e58f3f', '#a5521c', 1.4), leaf(x - 2, 90, -24, 0.5), leaf(x + 2, 90, 20, 0.5)]), cat('stalk', 'sand', 'right', 16, 32, 0.62)],
  'Wild Meadow': () => [sky('#bfe3f5'), p('M0 72Q30 52 60 70T100 64V132H0Z', '#8ccb74'), c(80, 48, 8, '#ffe08a'), grass(90, '#6db85e'), leaf(6, 98, -10, 1.2), flower(90, 84, 0.9, '#fff'), flower(78, 92, 0.8, '#8a6ad0'), leaf(97, 100, 8, 1.1), cat('sit', 'ginger', 'nap', 18, 34, 0.62), flower(16, 92, 0.8, '#e3576a')],

  'Sunny Conservatory': () => [sky('#ffe9a3'), sun(76, 50, 10), [10, 36, 62, 88].map((x) => p('M' + x + ' 24V94', null, '#fff8e8', 3)), p('M0 58h100', null, '#fff8e8', 3), floor(94, '#e0b478', '#a77c42'), pot(8, 92, 1), leaf(8, 82, -18, 1.1), leaf(8, 82, 16, 1), cat('curl', 'white', '', 22, 34, 0.64)],
  'Temple of Bastet': () => [sand(), p('M6 46L50 28L94 46Z', '#e8c06a', '#a9853d', 2), column(10, 50, 42), column(78, 50, 42), g(50, 0, 1, p('M-14 92C-18 70 -8 62 -6 56H6C8 62 18 70 14 92Z', '#2b2430'), p('M-9 58L-9 40L-4 46H4L9 40L9 58Q0 66 -9 58Z', '#2b2430'), c(-3.500, 52, 1.500, '#ffd964'), c(3.500, 52, 1.500, '#ffd964'), p('M-7 66Q0 71 7 66', null, '#f2c14e', 3))],
  'Sunny Sill': () => [sky('#8a5a34'), r(12, 26, 76, 64, '#ffe9a3'), c(70, 46, 11, '#ffc83d'), p('M50 26v64M12 54h76', null, '#fff6dc', 4), p('M12 90L36 26H66L88 90Z', '#fff', null, 0, 0.28), r(4, 90, 92, 10, '#c58b55'), cat('curl', 'ginger', '', 16, 33, 0.63)],
  "Pharaoh's Steps": () => [sand(), pyramid(26, 90, 36), pyramid(88, 90, 26), cat('sit', 'sand', '')],
  'The Sphinx': () => [sand(), pyramid(88, 90, 26), p('M4 96V80H40Q44 66 60 68Q92 70 94 96Z', '#dca33a', '#8f601a', 2), p('M18 44Q14 66 12 78H52Q50 66 46 44Q32 34 18 44Z', '#3f6fb0', '#1d3f5c', 1.6), p('M14 60h9M13 68h9M41 60h8M42 68h8', null, '#f2c14e', 2.4), head(32, 62, 12, 'sand', '')],
  'Golden Bowl': () => [sky('#8f601a'), row(12, (i) => turn(50, 74, i * 30, 1, p('M-5 0L0 -80L5 0Z', '#dca33a', null, 0, 0.55))), cat('peek', 'black', '', 24, 22, 0.52), p('M16 66H84Q80 98 50 98Q20 98 16 66Z', '#f2c14e', '#8a5f10', 2.4), e(50, 66, 34, 7, '#ffe9a3', '#8a5f10', 2), p('M26 78h48', null, '#b87f22', 3), r(38, 97, 24, 6, '#dca33a', 1, '#8a5f10')],
  'Obelisk': () => [sand(), p('M62 96L66 40L72 32L78 40L82 96Z', '#e8c06a', '#8f601a', 2), p('M69 50h6M69 58l6 4M70 70h5M69 78l3 5 3 -5', null, '#8f601a', 1.6), r(58, 92, 28, 7, '#dca33a', 1, '#8f601a'), cat('sit', 'black', 'right', 2, 34, 0.62)],

  'Garden Fence': () => [sky('#2b3563'), stars(), moon(), fence(), cat('loaf', 'grey', 'left', 20, 22)],
  'Rooftops': () => [sky('#3b3a6b'), stars(), moon(18, 46), p('M-4 100L26 66L56 100Z', '#8a3d32', '#4a1f18', 2), p('M36 104L72 60L108 104Z', '#a5503f', '#4a1f18', 2), r(80, 54, 10, 20, '#6b4a3f'), r(-4, 98, 110, 36, '#5b4a63'), cat('stalk', 'black', '', 30, 14, 0.56)],
  'Dark Alley': () => [brick('#5b4a63', '#483951'), moon(), bin(4, 64), r(0, 94, 100, 40, '#3d3345'), cat('sit', 'black', '', 26, 36)],
  'Bell Tower': () => [sky('#a9c4dd'), p('M22 40L50 18L78 40Z', '#8a3d32', '#4a1f18', 2), r(26, 40, 48, 92, '#d8cdb8', 0, '#8b7f68', 2), p('M34 90V60a16 14 0 0 1 32 0V90Z', '#3a2415'), p('M42 70Q42 52 50 52Q58 52 58 70L61 74H39Z', '#e3b72c', '#8a5f10', 1.6), c(50, 77, 2.500, '#8a5f10'), r(26, 90, 48, 6, '#b3a78f'), cat('peek', 'ginger', 'left', 4, 48, 0.5)],
  'Cat Café': () => [room('#c98f6a', '#7a4a2b'), stripes(5, '#fff8e8', '#4fa552', 24, 12), r(6, 74, 88, 6, '#6f4120'), r(46, 80, 8, 24, '#6f4120'), cat('sit', 'grey', '', -4, 34, 0.5), cat('sit', 'ginger', '', 54, 34, 0.5), p('M44 64h12v8q-6 4 -12 0Z', '#fff', '#8b97a3', 1.2), p('M47 60q2 -3 0 -6M52 60q2 -3 0 -6', null, '#fff', 1.4)],
  'Library': () => [sky('#5a3520'), books(2, 40, 14, TONES), shelf(62), books(2, 70, 14, TONES.slice(3)), shelf(94), p('M86 96L70 30M98 96L82 30', null, '#c58b55', 3), p('M73 44h12M77 60h12M80 76h12', null, '#c58b55', 2.500), cat('sit', 'white', '', 14, 38, 0.58), r(28, 90, 34, 6, '#3f8fd6', 1, '#1d3f5c', 1.4)],
  'Palace Gate': () => [sky('#d9b0b8'), r(0, 44, 100, 54, '#c9a0a8', 0, '#7d4a58', 2), p('M0 44v-7h12v7M22 44v-7h12v7M66 44v-7h12v7M88 44v-7h12v7', '#c9a0a8', '#7d4a58', 2), p('M28 98V68a22 20 0 0 1 44 0V98Z', '#4a1f2a', '#7d4a58', 3), floor(96, '#a88a6a', '#6f5a40'), cat('sit', 'grey', 'angry', 22, 40, 0.56), crown(50, 40, 0.6)],
  'Throne Room': () => [palace(), p('M26 96V44Q50 24 74 44V96Z', '#f2c14e', '#8a5f10', 2.4), p('M33 94V50Q50 36 67 50V94Z', '#8a2a48'), r(18, 74, 12, 24, '#f2c14e', 2, '#8a5f10'), r(70, 74, 12, 24, '#f2c14e', 2, '#8a5f10'), cat('sit', 'white', '', 21, 36, 0.58), crown(51, 38, 0.75)],
  'Royal Kitchen': () => [room('#e9dcc0', '#8a5a34'), r(4, 72, 92, 26, '#8b97a3', 2, '#4a5560', 2), r(12, 80, 30, 14, '#3a2415', 2), p('M20 92q3 -8 6 0q4 -10 8 0Z', '#ff9a4d'), p('M54 56h32v16h-32Z', '#c9803f', '#7d3b1a', 2), p('M50 60h4M86 60h4', null, '#7d3b1a', 3), p('M64 50q3 -4 0 -8M74 50q3 -4 0 -8', null, '#8b97a3', 2), cat('sit', 'sand', 'right', 0, 28, 0.5), p('M14 38q-6 -10 6 -10q6 -6 11 0q10 0 5 10Z', '#fff', '#8b97a3', 1.2)],
  'Night Train': () => [sky('#1f2a4d'), stars(), moon(16, 44), r(2, 50, 96, 42, '#3f7a4a', 5, '#1f3d2c', 2), [10, 40, 70].map((x) => r(x, 56, 22, 20, '#ffe9a3', 2, '#1f3d2c', 1.6)), cat('peek', 'black', '', 36, 46, 0.32), cat('peek', 'ginger', 'left', 66, 46, 0.32), c(20, 94, 6, '#222'), c(50, 94, 6, '#222'), c(80, 94, 6, '#222'), floor(100, '#4a4038', '#8b8f86')],
  'Junkyard': () => [sky('#c9b79a'), r(0, 92, 100, 40, '#6b5a48'), c(16, 84, 14, '#222'), c(16, 84, 6, '#8b97a3'), c(24, 64, 11, '#2b2b2b'), c(24, 64, 5, '#8b97a3'), p('M60 92V74l10 -12h20l8 12v18Z', '#7a8fa0', '#3a4a55', 2), r(72, 65, 16, 9, '#d8eef2'), cat('sit', 'black', 'angry', 24, 34, 0.6)],
  'Fire Escape': () => [brick('#a5604a', '#874a38'), pane(8, 34, 22, 30, '#ffe9a3'), p('M30 66H100M30 98H100M34 66V44H100M56 66V44M78 66V44M40 98L64 66M50 98L74 66', null, '#2b2b30', 2.6), cat('loaf', 'ginger', 'left', 42, 20, 0.5), cat('stalk', 'grey', '', -4, 54, 0.44)],
  "Butcher's Back Door": () => [brick('#e9dcd0', '#cbb9a8'), r(50, 34, 36, 62, '#7a2a24', 1, '#4a1512', 2), c(80, 66, 2, '#f2c14e'), r(0, 94, 100, 38, '#6b6f75'), [14, 24, 34].map((x) => p('M' + x + ' 38q-5 8 0 16q5 -8 0 -16', '#c4513f', '#7d1f1c', 1.4)), p('M4 36h40', null, '#3a2415', 2.500), cat('stalk', 'black', 'left', 6, 36, 0.62)],
  'Fortune Teller': () => [sky('#3a2a63'), stars(), stripes(6, '#8a4a78', '#5b2f6b', 0, 26), floor(92, '#6b3fa0', '#3f2166'), cat('sit', 'black', '', 22, 32, 0.6), p('M40 92h24l-4 7h-16Z', '#f2c14e', '#8a5f10', 1.4), c(52, 82, 12, '#bfe3f5', '#5aa9dd', 1.6, 0.92), p('M46 78q2 -5 7 -5', null, '#ffffff', 2), r(12, 78, 12, 17, '#fff8e8', 2, '#8a4a78', 1.4), r(78, 78, 12, 17, '#fff8e8', 2, '#8a4a78', 1.4), c(18, 86, 2.6, '#e3b72c'), heart(84, 86, 0.6, '#e3576a')],
  'Flea Market': () => [sky('#e8e0c4'), stripes(6, '#fff8e8', '#c66a3a', 14), floor(80, '#a8693a', '#6f4120'), r(6, 68, 14, 12, '#8a4a78', 1), p('M78 80v-14l6 -6 6 6v14Z', '#3f8fd6', '#1d3f5c', 1.4), c(26, 74, 6, '#ffd964', '#8a5f10', 1.6), cat('loaf', 'sand', '', 26, 26, 0.56), fish(12, 94, 0.8), r(62, 90, 24, 14, '#b9322b', 1, '#6d1c18')],
  'Temple Steps': () => [sand(), column(4, 40, 54), column(84, 40, 54), p('M22 96h56v-8h-10v-8h-36v8h-10Z', '#e8c06a', '#8f601a', 1.8), cat('sit', 'black', '', 21, 22, 0.58)],
  'The Kennel': () => [sky('#6a5a7a'), p('M12 62L50 32L88 62V98H12Z', '#8a5a34', '#3a2415', 2.400), p('M6 64L50 28L94 64', null, '#b9322b', 7), p('M28 98V72a22 18 0 0 1 44 0V98Z', '#1a1012'), g(50, 78, 1, e(0, 2, 16, 13, '#a9713f'), p('M-15 -8q-8 6 -4 18q6 -2 7 -12ZM15 -8q8 6 4 18q-6 -2 -7 -12Z', '#6b4226'), c(-6, -2, 2.400, '#fff'), c(6, -2, 2.400, '#fff'), c(-6, -2, 1.200, '#111'), c(6, -2, 1.200, '#111'), e(0, 7, 8, 6, '#e6c49a'), e(0, 4, 3, 2.200, '#222'), p('M-10 -8l6 3M10 -8l-6 3', null, '#2b1a10', 2)), grass(98, '#4b6a4a')],
};

// ---------- Trükkök ----------

const plate = (f = '#e6d3a8', in_ = '#f5e8c8') => [sky(f), c(50, 66, 35, in_), s('circle', { cx: 50, cy: 66, r: 39, fill: 'none', stroke: '#c49a4d', 'stroke-width': 1.6, 'stroke-dasharray': '2 4' })];
const arm = (fur = 'ginger') => [p('M50 100V72', null, FUR[fur][0], 16), e(50, 66, 13, 10, FUR[fur][2], FUR[fur][1], 1.5)];

const TRICKS = {
  'Treat Jar': () => [r(33, 52, 34, 42, '#d8eef2', 7, '#59717a', 2), r(31, 42, 38, 11, '#b9322b', 3), fish(37, 66, 0.9, '#e58f3f'), fish(38, 78, 0.9, '#a8693a'), fish(36, 88, 0.85, '#e58f3f')],
  'Cat Flap': () => [r(29, 34, 42, 60, WOOD, 4), r(35, 52, 30, 34, '#d8eef2', 5, '#4a2b17', 2.4), p('M45 86v-9a5 5 0 0 1 10 0v9', '#34323d'), p('M45 74l1 -7 4 4 4 -4 1 7z', '#34323d'), c(50, 43, 3, '#f3d489')],
  'Tall Ladder': () => [p('M38 96L47 34M62 96L53 34', null, WOOD, 5), p('M46 44h8M44 56h12M43 68h15M41 80h18M39 91h22', null, '#a8693a', 4)],
  'Laser Pointer': () => [p('M22 92L40 80', null, '#59646f', 9), p('M40 80L72 50', null, '#e3353a', 1.6), c(74, 48, 5, '#ff4a4a'), c(74, 48, 9, '#ff4a4a', null, 0, 0.3), cat('stalk', 'black', 'right', 22, 58, 0.4)],
  'Sharp Claws': () => p('M34 42Q38 66 32 92M50 38Q54 66 48 96M66 42Q70 66 64 92', null, '#b9322b', 6),
  'Charming Purr': () => [cat('peek', 'ginger', 'nap', 18, 34, 0.64), heart(24, 50, 1.2, '#e3576a'), heart(76, 46, 1.5, '#e3576a'), heart(80, 70, 0.9, '#e3576a')],
  'Surprise Pounce': () => [turn(16, 58, -22, 0.68, POSE.stalk(FUR.ginger, 'ginger', 'angry')), p('M22 98h12M42 100h12M62 98h12', null, '#c49a4d', 2.4)],
  'Cardboard Disguise': () => [crate(24, 54, 52, 42), r(32, 66, 36, 14, '#2c190d', 3), c(42, 73, 4, '#ffd964'), c(58, 73, 4, '#ffd964'), e(42, 73, 1.300, 3.500, '#111'), e(58, 73, 1.300, 3.500, '#111'), p('M30 54l4 -14 10 12M70 54l-4 -14 -10 12', '#c08a52', '#7d5127', 1.6)],
  'Scratching Post': () => [r(28, 88, 44, 8, WOOD, 3), r(43, 42, 14, 48, '#d9b27a'), row(7, (i) => p('M43 ' + (47 + i * 6) + 'h14', null, '#a77c42', 2.2)), r(34, 35, 32, 9, '#3f8fd6', 4), p('M66 54l7 13M71 52l7 13M76 50l7 13', null, '#b9322b', 2.6)],
  'Fishing Rod': () => [p('M26 96L66 38', null, WOOD, 4), p('M66 38q10 6 8 34', null, '#59646f', 1.4), c(33, 86, 5, '#59646f', '#2c190d', 1.6), turn(74, 74, 90, 0.9, fish(0, 0, 1, '#5aa9dd'))],
  'Herb Pots': () => [pot(34, 86), pot(62, 86), leaf(34, 77, -22, 0.9), leaf(34, 77, 18, 1), leaf(62, 77, -14, 1.1), leaf(62, 77, 24, 0.85)],
  'Nosy Neighbour': () => [r(26, 38, 48, 56, '#8a5a34', 2, '#4a2b17', 2), r(31, 43, 38, 46, '#ffe9a3'), cat('peek', 'grey', 'left', 28, 44, 0.46), p('M31 43q14 20 4 46h-4ZM69 43q-14 20 -4 46h4Z', '#b9322b', '#7d1f1c', 1), r(24, 90, 52, 6, '#c58b55')],
  'Picnic': () => [p('M18 84L50 68L82 84L50 102Z', '#b9322b', '#7d1f1c', 1.6), p('M34 76l32 18M66 76L34 94', null, '#fff8e8', 3), p('M36 64h28l-4 18h-20Z', '#d9b27a', '#8a5f34', 1.8), p('M38 64a12 14 0 0 1 24 0', null, '#8a5f34', 3), fish(44, 62, 0.8, '#5aa9dd')],
  'Sun Map': () => [p('M24 46l17 6 18 -6 17 6v42l-17 -6 -18 6 -17 -6Z', '#f0d9a0', '#8a6a3a', 2), p('M41 52v42M59 46v42', null, '#c9a56e', 1.6), sun(68, 62, 4.500), p('M30 84q8 -16 18 -8t14 -8', null, '#b9322b', 2.4), p('M28 80l5 6M33 80l-5 6', null, '#b9322b', 2)],
  'Soft Paws': () => [[[38, 82], [60, 58]].map(([x, y]) => [e(x, y, 9, 7.500, '#8a5a34'), [[-9, -9], [-3, -13], [4, -13], [10, -9]].map(([a, b]) => e(x + a, y + b, 3, 4, '#8a5a34'))])],
  'Champion Nappers': () => [r(36, 72, 28, 26, '#f2c14e', 1, '#8a5f10', 1.6), r(10, 82, 26, 16, '#d5dbe0', 1, '#59646f', 1.6), r(64, 86, 26, 12, '#c08a52', 1, '#7d5127', 1.6), head(50, 60, 12, 'ginger', 'nap'), crown(50, 44, 0.8), head(23, 73, 9, 'grey', 'nap'), head(77, 77, 9, 'black', 'nap'), zzz(66, 50)],
  'Long Nap': () => [cat('curl', 'sand', '', 18, 42, 0.64), zzz(60, 58), p('M18 98h64', null, '#8a5f34', 3)],
  'Night Hunter': () => [c(50, 66, 35, '#2b3563'), moon(66, 48), [[30, 52], [44, 42], [76, 66]].map(([x, y]) => c(x, y, 1.200, '#fff')), cat('stalk', 'black', 'angry', 18, 40, 0.6)],
  'Food Bowl': () => [p('M22 72H78L72 94H28Z', '#3f8fd6', '#1d3f5c', 2.4), e(50, 72, 28, 7, '#8a5a34', '#1d3f5c', 2), [[38, 68], [46, 65], [55, 67], [63, 69], [50, 70]].map(([x, y]) => c(x, y, 4, '#c58b55', '#7a4a2b', 1)), g(50, 84, 0.8, e(0, 2, 5, 4, '#fff'), c(-6, -2, 2, '#fff'), c(-2, -5, 2, '#fff'), c(2, -5, 2, '#fff'), c(6, -2, 2, '#fff'))],
  'Fish Counter': () => [r(20, 72, 60, 24, '#fff8e8', 2, '#59717a', 2), p('M20 72q7 8 15 0q7 8 15 0q7 8 15 0q7 8 15 0', '#3f8fd6', '#1d3f5c', 1.400), fish(24, 62, 1), fish(50, 60, 1, '#ff9a4d'), p('M50 34v8M36 46h28M36 46l-5 9h10ZM64 46l-5 9h10Z', '#d5dbe0', '#59646f', 1.600)],
  'Midnight Choir': () => [[34, 66].map((x, i) => head(x, 74, 11, ['grey', 'black'][i], 'nap')), head(50, 62, 11, 'ginger', 'nap'), p('M28 50v-9l9 -3v9M70 48v-9l9 -3v9', null, '#5d351d', 2.4), c(26, 50, 2.400, '#5d351d'), c(68, 48, 2.400, '#5d351d')],
  'Secret Tunnel': () => [p('M18 92Q20 48 50 48Q80 48 82 92Z', '#7fb96a', '#3f7a4a', 2), p('M32 92Q32 62 50 62Q68 62 68 92Z', '#1a1012'), c(44, 78, 3.500, '#ffd964'), c(57, 78, 3.500, '#ffd964'), e(44, 78, 1, 3, '#111'), e(57, 78, 1, 3, '#111'), leaf(24, 92, -14, 0.7), leaf(78, 92, 14, 0.7)],
  'Rooftop Gang': () => [c(66, 50, 12, '#fbeec4'), cat('sit', 'black', 'angry', 28, 36, 0.52), cat('sit', 'ginger', '', 8, 48, 0.42), cat('sit', 'grey', '', 54, 48, 0.42), p('M12 98L50 84L88 98Z', '#a5503f', '#4a1f18', 2)],
  'Moving Boxes': () => [crate(24, 70, 26, 26), crate(52, 74, 24, 22), crate(34, 46, 28, 24), p('M44 58l4 -5 4 5M48 53v11', null, '#fff8e8', 2)],
  'Big Basket': () => [p('M26 68a24 30 0 0 1 48 0', null, '#8a5f34', 4), leaf(62, 72, 16, 0.9), fish(28, 66, 0.9), sun(50, 62, 5), p('M20 70H80L73 96H27Z', '#d9b27a', '#8a5f34', 2), p('M23 79h54M25 88h50M38 70l2 26M50 70v26M62 70l-2 26', null, '#a77c42', 1.600)],
  'Nine Lives': () => row(9, (i) => heart(34 + (i % 3) * 16, 50 + Math.floor(i / 3) * 16, 1, i < 7 ? '#c4413a' : '#fff8e8')),
  'Automatic Feeder': () => [p('M34 36H66L62 66H38Z', '#d8eef2', '#59717a', 2), row(6, (i) => c(42 + (i % 3) * 8, 48 + Math.floor(i / 3) * 8, 3, '#a8693a')), r(36, 66, 28, 18, '#59646f', 3), c(50, 75, 5, '#fff8e8', '#2c190d', 1.200), p('M50 75v-3.500M50 75l3 1', null, '#2c190d', 1.200), p('M26 86H74L70 96H30Z', '#b9322b', '#7d1f1c', 1.800), [40, 50, 60].map((x) => c(x, 85, 3, '#a8693a'))],
  'Warm Laundry': () => [r(26, 38, 48, 58, '#fff8e8', 4, '#59717a', 2), c(50, 70, 18, '#59717a'), c(50, 70, 14, '#bfe3f5'), cat('peek', 'ginger', 'nap', 34, 52, 0.32), c(34, 45, 2.200, '#b9322b'), r(56, 42, 13, 5, '#59717a', 1)],
  'Cat Lady': () => [c(50, 52, 12, '#f0c9a4'), p('M37 52Q36 36 50 36Q64 36 63 52Q58 44 50 44Q42 44 37 52Z', '#d8d8dc'), c(50, 34, 6, '#d8d8dc'), p('M30 98Q32 66 50 66Q68 66 70 98Z', '#8a4a78'), c(46, 53, 1.200, '#2b1a10'), c(54, 53, 1.200, '#2b1a10'), p('M46 58q4 3 8 0', null, '#8a4a38', 1.300), head(33, 86, 9, 'ginger', ''), head(67, 86, 9, 'grey', ''), head(50, 90, 9, 'black', '')],
  'Alley Council': () => [r(18, 84, 64, 14, '#59646f', 3), head(28, 74, 9, 'grey', 'angry'), head(72, 74, 9, 'ginger', 'angry'), head(50, 62, 13, 'black', 'angry'), p('M26 91h48', null, '#8b97a3', 2)],
  'Royal Court': () => [cat('peek', 'white', '', 18, 40, 0.64), crown(50, 48, 1.300)],
  'Fish Guild': () => [p('M26 40H74V70Q74 90 50 98Q26 90 26 70Z', '#3f8fd6', '#1d3f5c', 2.6), fish(33, 58, 1.300, '#fff8e8'), fish(39, 76, 0.9, '#fff8e8')],
  'Box Guild': () => [p('M26 40H74V70Q74 90 50 98Q26 90 26 70Z', '#a8693a', '#5a3520', 2.6), crate(36, 54, 28, 26)],
  'Garden Club': () => [p('M26 40H74V70Q74 90 50 98Q26 90 26 70Z', '#4fa552', '#1f4a2a', 2.6), leaf(50, 86, 0, 1.300, '#dff0cf'), leaf(46, 84, -34, 0.9, '#dff0cf'), leaf(54, 84, 34, 0.9, '#dff0cf')],
  'Sun Worshippers': () => [sun(50, 54, 11), head(34, 88, 10, 'sand', 'nap'), head(66, 88, 10, 'black', 'nap')],
  'Grand Tour': () => [r(24, 56, 52, 38, '#a8693a', 5, '#4a2b17', 2.400), p('M42 56v-6h16v6', null, '#4a2b17', 3.500), p('M34 56v38M66 56v38', null, '#4a2b17', 2), r(38, 62, 12, 10, '#3f8fd6', 1), r(52, 70, 11, 11, '#4fa552', 1), c(44, 84, 5, '#e3b72c')],
  'Happy Home': () => [p('M22 66L50 38L78 66', null, '#b9322b', 7), p('M29 64V96H71V64L50 43Z', '#fff8e8', '#8a6a3a', 1.600), heart(50, 62, 1.400, '#e3576a'), p('M43 96V82a7 7 0 0 1 14 0v14Z', WOOD)],
  "Explorers' Club": () => [c(50, 66, 28, '#fff8e8', '#8a5f10', 4), p('M50 44L57 66L50 88L43 66Z', '#d5dbe0', '#59646f', 1.200), p('M50 44L57 66H43Z', '#b9322b'), c(50, 66, 3, '#f2c14e', '#8a5f10', 1), p('M50 40v3M50 89v3M24 66h3M73 66h3', null, '#8a5f10', 2.400)],
  'Siesta Society': () => [p('M16 50Q50 104 84 50', null, WOOD, 3), p('M20 56Q50 116 80 56Q50 90 20 56Z', '#5aa9dd', '#1d3f5c', 1.600), cat('curl', 'ginger', '', 25, 42, 0.5), p('M14 98V44M86 98V44', null, WOOD, 4), zzz(66, 44)],
  'Night Market': () => [c(50, 66, 35, '#2b3563'), row(4, (i) => [c(28 + i * 15, 50 + (i % 2) * 5, 5, ['#e3576a', '#ffd964', '#5aa9dd', '#ff9a4d'][i]), c(28 + i * 15, 50 + (i % 2) * 5, 8, '#ffe9a3', null, 0, 0.25)]), p('M20 42q30 12 60 0', null, '#fff8e8', 1), r(26, 78, 48, 16, '#a8693a', 2, '#4a2b17', 1.600), fish(32, 76, 0.7), leaf(58, 80, 10, 0.5), crate(62, 70, 9, 8)],
};

export const hasArt = (name) => Boolean(PLACES[name] || TRICKS[name]);

const built = new Map();

// Egy lap képe. Egyszer rajzolja meg, utána másolja. box: a kép kivágása.
export function cardArt(name, box = '0 0 100 130') {
  if (!built.has(name)) {
    const kids = PLACES[name] ? PLACES[name]() : [plate(), TRICKS[name] ? TRICKS[name]() : arm()];
    built.set(name, s('svg', { 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid slice' }, kids));
  }
  const el = built.get(name).cloneNode(true);
  el.setAttribute('viewBox', box);
  return el;
}

// ---------- Jelek ----------

const icon = (box, ...kids) => s('svg', { class: 'rc-k', viewBox: box, 'aria-hidden': 'true' }, kids);
const GOOD = { b: '#3f8fd6', r: '#a8693a', g: '#4fa552', y: '#e3b72c' };

const sign = {
  b: () => p('M2 8Q6 3.6 11 8L14 5.4V10.6L11 8Q6 12.4 2 8Z', '#fff'),
  r: () => p('M3 5h10v8H3zM3 5l2 -2h6l2 2M8 3v5', null, '#fff', 1.5),
  g: () => p('M8 14C3 10 4 5 8 2C12 5 13 10 8 14ZM8 14V6', '#fff', '#2c6b34', 0.9),
  y: () => [c(8, 8, 3, '#fff'), p('M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4', null, '#fff', 1.5)],
  '*': () => p('M3 13L13 3', null, '#2c190d', 1.6),
  d: () => [c(5, 5, 2.2, GOOD.b), c(11, 5, 2.2, GOOD.r), c(5, 11, 2.2, GOOD.g), c(11, 11, 2.2, GOOD.y)],
};

// Áru: b, r, g, y; * bármelyik; d csupa különböző. nap: szunyókáló (csak lerakáskor kap árut).
export const goodIcon = (k, nap) => icon('0 0 16 16',
  s('rect', { x: 0.9, y: 0.9, width: 14.2, height: 14.2, rx: 3, fill: nap ? '#fff' : GOOD[k] || '#fff', stroke: nap ? GOOD[k] : '#2c190d', 'stroke-width': nap ? 1.8 : 1.1 }),
  nap ? s('g', null, p({ b: 'M3 8Q6.500 4.500 10.500 8L13 6V10L10.500 8Q6.500 11.500 3 8Z', r: 'M4 5.500h8v6.500H4zM8 5.500v3', g: 'M8 13C4 10 5 6 8 3C11 6 12 10 8 13Z', y: 'M8 5a3 3 0 1 0 .01 0M8 2.500v1M8 12.500v1M2.500 8h1M12.500 8h1' }[k], null, GOOD[k], 1.500)) : sign[k]());

export const vpIcon = (n) => icon('0 0 22 20', p('M6 1h10l5.5 9L16 19H6L.5 10z', '#2c190d', '#f3d489', 1.4),
  n === 'paw' ? [e(11, 12.4, 3.4, 2.8, '#fff5e0'), c(6.8, 9.4, 1.4, '#fff5e0'), c(9.5, 6.9, 1.4, '#fff5e0'), c(12.5, 6.9, 1.4, '#fff5e0'), c(15.2, 9.4, 1.4, '#fff5e0')]
    : s('text', { x: 11, y: 14.6, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#fff5e0' }, String(n)));

export const cardIcon = () => icon('0 0 10 14', s('rect', { x: 0.8, y: 0.8, width: 8.4, height: 12.4, rx: 1.6, fill: '#fff', stroke: '#2c190d', 'stroke-width': 1.5 }));
export const clawIcon = (light) => icon('0 0 14 14', p('M3 1.5Q5 7 2.6 12.5M7.4 1Q9 7 6.8 13M11.6 1.5Q13 7 11 12.5', null, light ? '#ff9d90' : '#b9322b', 2));
export const eyeIcon = () => icon('0 0 18 14', p('M1 7Q9 -2.500 17 7Q9 16.500 1 7Z', '#ffd964', '#2c190d', 1.4), e(9, 7, 1.8, 4.200, '#2c190d'));
export const heartIcon = () => icon('0 0 16 14', p('M8 13C-3 5 3 -1.500 8 3.500C13 -1.500 19 5 8 13Z', '#e3576a', '#7d1f3a', 1.2));
export const tossIcon = () => icon('0 0 14 14', p('M2.500 2.500L11.500 11.500M11.500 2.500L2.500 11.500', null, '#2c190d', 2.4));
export const TAG_COLOUR = { alley: '#5b4a8a', palace: '#a3275a', temple: '#b87f22' };
export const tagIcon = (tag) => icon('0 0 16 16', c(8, 8, 7.2, TAG_COLOUR[tag], '#fff5e0', 1.2),
  tag === 'palace' ? p('M3.500 11V5.500L6 8L8 4L10 8L12.500 5.500V11Z', '#fff5e0') : tag === 'temple' ? p('M2.800 11.500L8 3.500L13.200 11.500Z', '#fff5e0') : p('M4 12V4.500L6.300 6.500H9.700L12 4.500V12Z', '#fff5e0'));

// A főmenü csempéje: két lap, rajtuk egy-egy macskával.
export function catsArt() {
  return s('svg', { class: 'art', viewBox: '0 0 88 66', 'aria-hidden': 'true' },
    turn(8, 8, -6, 1, r(0, 0, 36, 50, '#23426f', 3, '#fff8e8', 2), moon(27, 11), r(1, 37, 34, 12, '#8d8578'), cat('sit', 'ginger', 'right', 1, 7, 0.36)),
    turn(45, 5, 6, 1, r(0, 0, 36, 50, '#dff0cf', 3, '#fff8e8', 2), r(1, 38, 34, 11, '#5aa552'), cat('loaf', 'black', 'left', 1, 11, 0.34)));
}
