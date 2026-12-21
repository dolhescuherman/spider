// Az Ékkövek pályái. Egy pálya: a tábla alakja, a színek száma, a cél és a lépéskeret.
//
// Térkép: '.' mező, '_' lyuk, 'i' / 'I' egy / két réteg jég, '1' '2' '3' láda ennyi réteggel,
// 'x' láncra vert kő, 'm' moha, 't' időzített kő. Térkép nélkül a tábla teli téglalap.
// Az `ice` térkép jeget tesz bármi alá (láda, láncolt kő alá is).
// Célok (`goal` egy, `goals` több – ilyenkor mind kell): score = pontszám, collect = megadott színű kövek,
// ice = az összes jég, crate = az összes láda, moss = az összes moha, keys = a kulcsok lejuttatása.
// keys: { total, start, every } – összesen hány kulcs, hány van kezdéskor, hány lépésenként jön új.
// timers: { count, every, max } – honnan számol vissza, hány lépésenként jön új, egyszerre legfeljebb hány.
// hard: a pályaválasztón megjelölt, szándékosan nehéz pálya.
// A kövek színei: 0 rubin, 1 borostyán, 2 topáz, 3 smaragd, 4 zafír, 5 ametiszt.

const OCTAGON = ['__....__', '_......_', '........', '........', '........', '........', '_......_', '__....__'];
const RING = ['........', '........', '........', '...__...', '...__...', '........', '........', '........'];
const CROSS = ['__....__', '__....__', '........', '........', '........', '........', '__....__', '__....__'];

const DESIGNS = [
  { rows: 7, cols: 7, colors: 4, goal: { type: 'score' },
    tip: 'Húzz egy követ a szomszédja helyére úgy, hogy legalább három egyforma kerüljön egy sorba vagy oszlopba.' },
  { rows: 7, cols: 7, colors: 4, goal: { type: 'score' },
    tip: 'Négy egy sorban: villám lesz belőle, ami egy egész sort vagy oszlopot eltüntet.' },
  { colors: 5, goal: { type: 'collect', want: [[0, 16], [4, 16]] },
    tip: 'L vagy T alakú egyezésből bomba lesz: a körülötte lévő köveket is viszi.' },
  { colors: 5, goal: { type: 'score' },
    tip: 'Öt egy sorban: prizma. Cseréld meg bármelyik kővel, és annak a színnek az összes köve eltűnik.' },
  { colors: 5, goal: { type: 'ice' },
    map: ['........', '........', '..iiii..', '..iiii..', '..iiii..', '..iiii..', '........', '........'],
    tip: 'A jeges mezőkön tüntess el köveket, hogy a jég megtörjön.' },
  { colors: 5, goal: { type: 'collect', want: [[1, 14], [2, 14], [3, 14]] } },
  { colors: 5, goal: { type: 'ice' },
    map: ['_......_', '........', '..iiii..', '..i..i..', '..i..i..', '..iiii..', '........', '_......_'] },
  { rows: 9, cols: 8, colors: 5, goal: { type: 'score' },
    tip: 'Két különleges követ egymással is megcserélhetsz – együtt sokkal nagyobbat szólnak.' },
  { colors: 5, goal: { type: 'collect', want: [[1, 14], [3, 14]] }, map: OCTAGON },
  { colors: 5, goal: { type: 'ice' },
    map: ['........', '.IIIIII.', '.I....I.', '.I....I.', '.I....I.', '.I....I.', '.IIIIII.', '........'],
    tip: 'A vastag jéghez két találat kell.' },

  { colors: 5, goal: { type: 'score' }, map: RING },
  { colors: 5, goal: { type: 'collect', want: [[2, 16], [4, 16]] }, map: CROSS },
  { colors: 5, goal: { type: 'ice' },
    map: ['........', '........', '........', '........', '........', 'iiiiiiii', 'iiiiiiii', 'iiiiiiii'] },
  { colors: 6, goal: { type: 'score' },
    tip: 'Innentől hat szín van a táblán: ritkább a véletlen egyezés, jobban meg kell nézni a lépést.' },
  { colors: 5, goal: { type: 'ice' },
    map: ['i.i.i.i.', '.i.i.i.i', 'i.i.i.i.', '.i.i.i.i', 'i.i.i.i.', '.i.i.i.i', 'i.i.i.i.', '.i.i.i.i'] },
  { colors: 6, goal: { type: 'collect', want: [[0, 14], [3, 14]] } },
  { colors: 5, goal: { type: 'ice' },
    map: ['__....__', '_I....I_', 'II....II', '........', '........', 'II....II', '_I....I_', '__....__'] },
  { colors: 5, goal: { type: 'score' },
    map: ['_..__.._', '........', '........', '........', '_......_', '__....__', '___..___'] },
  { colors: 5, goal: { type: 'collect', want: [[1, 18], [4, 18]] },
    map: ['........', '........', '........', '........', '________', '........', '........', '........', '........'] },
  { colors: 5, goal: { type: 'ice' },
    map: ['iiiiiiii', 'iiiiiiii', 'iiiiiiii', 'iiiiiiii', 'iiiiiiii', 'iiiiiiii', 'iiiiiiii', 'iiiiiiii'] },

  { rows: 9, cols: 8, colors: 6, goal: { type: 'score' } },
  { colors: 6, goal: { type: 'collect', want: [[2, 12], [4, 12], [5, 12]] },
    map: ['........', '_......_', '__....__', '___..___', '___..___', '__....__', '_......_', '........'] },
  { colors: 6, goal: { type: 'ice' },
    map: ['........', '.i....i.', '.I....I.', '.I....I.', '.I....I.', '.I....I.', '.i....i.', '........'] },
  { colors: 6, goal: { type: 'score' }, map: CROSS },
  { colors: 6, goal: { type: 'collect', want: [[0, 12], [1, 12], [3, 12], [4, 12]] } },
  { colors: 5, goal: { type: 'ice' },
    map: ['__....__', '_.iiii._', '.iIIIIi.', '.iIIIIi.', '.iIIIIi.', '.iIIIIi.', '_.iiii._', '__....__'] },
  { colors: 6, goal: { type: 'score' }, map: RING },
  { rows: 9, cols: 8, colors: 6, goal: { type: 'collect', want: [[0, 16], [2, 16], [5, 16]] } },
  { colors: 6, goal: { type: 'ice' },
    map: ['iiiiiiii', '........', '........', '...II...', '...II...', '........', '........', 'iiiiiiii'] },
  { colors: 6, goal: { type: 'ice' },
    map: ['i.i..i.i', '.i....i.', 'i..ii..i', '...II...', '..iIIi..', '...II...', 'i..ii..i', '.i....i.', 'i.i..i.i'] },

  // ---- 31–40: az akadályok bemutatása, egyesével ----
  { colors: 5, goals: [{ type: 'crate' }],
    map: ['........', '........', '........', '........', '........', '........', '11111111', '11111111'],
    tip: 'A ládát a mellette létrejövő egyezés töri fel. A villám és a bomba is eltalálja.' },
  { colors: 5, goals: [{ type: 'crate' }],
    map: ['........', '........', '........', '..2222..', '..2222..', '........', '........', '........'],
    tip: 'A megerősített ládához több találat kell. A ládák alá oldalról csúsznak be a kövek.' },
  { colors: 5, goals: [{ type: 'ice' }],
    map: ['........', '.x....x.', '..x..x..', '...xx...', '...xx...', '..x..x..', '.x....x.', '........'],
    ice: ['........', '.i....i.', '..i..i..', '...ii...', '...ii...', '..i..i..', '.i....i.', '........'],
    tip: 'A láncra vert kő nem mozdul. Ha egyezésbe kerül, a lánc leszakad róla, a kő marad.' },
  { colors: 5, goals: [{ type: 'collect', want: [[0, 18], [3, 18]] }, { type: 'crate' }],
    map: ['1......1', '11....11', '........', '........', '........', '........', '11....11', '1......1'],
    tip: 'Ezen a pályán két cél van: mindkettőt teljesítened kell.' },
  { rows: 8, cols: 7, colors: 5, goals: [{ type: 'keys' }], keys: { total: 2, start: 2 },
    tip: 'Juttasd le a kulcsot a tábla aljára: tüntesd el alóla a köveket. A kulcs semmivel nem egyezik.' },
  { colors: 5, goals: [{ type: 'crate' }, { type: 'collect', want: [[4, 16]] }],
    map: ['........', '..x..x..', '.22..22.', '........', '........', '.22..22.', '..x..x..', '........'] },
  { colors: 5, goals: [{ type: 'moss' }],
    map: ['........', '........', '........', '........', '........', 'm......m', 'mm....mm', 'mmm..mmm'],
    tip: 'A moha minden lépés után benő egy szomszédos követ – kivéve, ha abban a lépésben irtottál belőle.' },
  { colors: 5, goals: [{ type: 'keys' }], keys: { total: 3, start: 3 },
    map: ['........', '........', '........', '.22..22.', '........', '........', '........', '........'] },
  { colors: 5, goals: [{ type: 'collect', want: [[1, 20], [4, 20]] }], timers: { count: 9, every: 4, max: 3 },
    map: ['........', '........', '..t..t..', '........', '........', '........', '........', '........'],
    tip: 'Az időzített kő lépésenként eggyel kevesebbet mutat. Tüntesd el, mielőtt nullára ér!' },
  { colors: 5, hard: true, goals: [{ type: 'ice' }, { type: 'crate' }],
    map: ['x......x', '.3....3.', '........', '...22...', '...22...', '........', '.3....3.', 'x......x'],
    ice: ['........', '........', '..iiii..', '..iIIi..', '..iIIi..', '..iiii..', '........', '........'] },

  // ---- 41–50: az akadályok keverve ----
  { colors: 5, goals: [{ type: 'ice' }, { type: 'moss' }],
    map: ['........', '........', '........', '...mm...', '...mm...', '........', '........', '........'],
    ice: ['iiiiiiii', 'i......i', 'i......i', 'i......i', 'i......i', 'i......i', 'i......i', 'iiiiiiii'] },
  { colors: 5, goals: [{ type: 'keys' }], keys: { total: 4, start: 4 },
    map: ['........', '........', 'x.x..x.x', '........', '........', '.x.xx.x.', '........', '........'] },
  { colors: 5, goals: [{ type: 'crate' }],
    map: ['........', '........', '1.2.2.1.', '.1.2.2.1', '1.2.2.1.', '.1.2.2.1', '........', '........'] },
  { colors: 5, goals: [{ type: 'crate' }], timers: { count: 9, every: 3, max: 4 },
    map: ['........', '........', '.t....t.', '........', '........', '22222222', '........', '........'] },
  { colors: 5, goals: [{ type: 'keys' }], keys: { total: 3, start: 3 },
    map: ['........', '........', '........', '........', 'mm....mm', '........', '........', '........'] },
  { colors: 6, goals: [{ type: 'collect', want: [[0, 14], [2, 14], [5, 14]] }],
    map: ['........', '.x.x.x.x', '........', 'x.x.x.x.', '........', '.x.x.x.x', '........', '........'] },
  { colors: 5, goals: [{ type: 'keys' }, { type: 'crate' }], keys: { total: 3, start: 3 },
    map: ['...33...', '........', '........', '33....33', '........', '........', '.2....2.', '........'] },
  { colors: 5, goals: [{ type: 'ice' }, { type: 'moss' }],
    map: ['........', '........', '........', '...mm...', '...mm...', '........', '........', '........'],
    ice: ['........', '.IIIIII.', '.I....I.', '.I....I.', '.I....I.', '.I....I.', '.IIIIII.', '........'] },
  { rows: 9, cols: 8, colors: 5, goals: [{ type: 'collect', want: [[0, 24], [2, 24], [4, 24]] }], timers: { count: 7, every: 2, max: 4 },
    map: ['........', '........', '.t....t.', '........', '........', '........', '.t....t.', '........', '........'] },
  { colors: 5, hard: true, goals: [{ type: 'ice' }, { type: 'crate' }, { type: 'moss' }],
    map: ['__....__', '_x....x_', '..2mm2..', '........', '........', '..3..3..', '_x....x_', '__....__'],
    ice: ['__....__', '_i....i_', '........', '..iiii..', '..iiii..', '........', '_i....i_', '__....__'] },

  // ---- 51–60: haladó pályák, szűk lépéskerettel ----
  { colors: 5, goals: [{ type: 'keys' }, { type: 'crate' }], keys: { total: 3, start: 3 },
    map: ['........', '........', '..1111..', '..1__1..', '..1__1..', '..1111..', '........', '........'] },
  { colors: 5, goals: [{ type: 'collect', want: [[1, 22], [3, 22]] }], timers: { count: 9, every: 3, max: 3 },
    map: ['........', '........', 'xxxxxxxx', '........', '.t....t.', '........', '........', '........'] },
  { colors: 5, goals: [{ type: 'moss' }],
    map: ['mm....mm', 'm......m', '........', '........', '........', '........', 'm......m', 'mm....mm'] },
  { colors: 5, hard: true, goals: [{ type: 'ice' }],
    map: ['........', '.222222.', '.1....1.', '.1....1.', '.1....1.', '.1....1.', '.222222.', '........'],
    ice: ['........', '........', '..iiii..', '..iiii..', '..iiii..', '..iiii..', '........', '........'] },
  { colors: 5, goals: [{ type: 'keys' }, { type: 'moss' }], keys: { total: 4, start: 4 },
    map: ['........', '..x..x..', '........', '........', '...mm...', '........', '..x..x..', '........'] },
  { colors: 5, goals: [{ type: 'crate' }, { type: 'collect', want: [[2, 18]] }], timers: { count: 7, every: 3, max: 4 },
    map: ['22....22', '........', '........', '..t..t..', '........', '........', '11....11', '........'] },
  { colors: 5, goals: [{ type: 'ice' }],
    map: ['x......x', '.x....x.', '..x..x..', '........', '........', '..x..x..', '.x....x.', 'x......x'],
    ice: ['i......i', '.i....i.', '..i..i..', '...II...', '...II...', '..i..i..', '.i....i.', 'i......i'] },
  { colors: 5, hard: true, goals: [{ type: 'keys' }, { type: 'moss' }], keys: { total: 3, start: 3 }, timers: { count: 10, every: 4, max: 3 },
    map: ['........', '........', '.t....t.', '........', '........', '........', 'm......m', 'mm....mm'] },
  { colors: 5, goals: [{ type: 'crate' }],
    map: ['........', '.3.22.3.', '........', '2.3..3.2', '........', '.2.33.2.', '........', '........'] },
  { colors: 5, hard: true, goals: [{ type: 'ice' }, { type: 'crate' }, { type: 'moss' }, { type: 'keys' }],
    keys: { total: 2, start: 2 }, timers: { count: 12, every: 6, max: 2 },
    map: ['__....__', '_x.tt.x_', '..2222..', '..m..m..', '...__...', '..3..3..', '.x....x.', '_......_', '__....__'],
    ice: ['__....__', '_i....i_', '........', '........', '...__...', '........', '.i....i.', '_......_', '__....__'] },
];

// Pályánként: lépéskeret és a három csillag ponthatára (pontszámos pályán az első határ maga a cél).
// A számok gépi játékossal vannak belőve: egy figyelmes játékost utánzó program (a lépések 85%-ánál a legjobbat
// választja) pályánként több száz partit játszott. Az átjutása az elején közel 100%, a 31. pályán kb. 90%,
// a 60.-on kb. 30%.
// A 2×2-es egyezés bevezetésekor (0.13.0) minden sor újra lett mérve: a lépéskeret annyi, amennyivel a gép
// nyerési aránya ugyanaz maradt, mint a négyzet nélküli szabályokkal; a csillaghatárok ugyanígy igazodtak.
const TUNED = [
  [12, 3000, 7400, 14700], [15, 4500, 9100, 15800], [14, 4200, 6800, 9600], [20, 4900, 8200, 10000], [15, 4600, 6800, 9700],
  [14, 5000, 6500, 9900], [12, 4500, 6900, 9700], [20, 9700, 12800, 15500], [10, 3500, 5400, 7300], [22, 9600, 14700, 18500],
  [18, 5400, 7200, 8700], [11, 4100, 5400, 8100], [20, 7700, 11800, 14800], [23, 5100, 6300, 8100], [21, 9100, 12500, 17400],
  [15, 2900, 4700, 6300], [26, 9600, 11700, 16300], [22, 5400, 6900, 8300], [12, 4300, 6100, 8300], [28, 11700, 16600, 25000],
  [26, 7900, 9900, 11700], [19, 2300, 2900, 3500], [26, 5300, 6600, 8900], [24, 4900, 6100, 8800], [14, 3100, 4600, 6300],
  [15, 3600, 8500, 11800], [25, 4400, 5700, 8200], [14, 4500, 6400, 8900], [30, 6600, 8000, 9700], [30, 7800, 9300, 11600],
  // 31–60: az akadályos pályák.
  [24, 7700, 10400, 15100], [14, 5000, 6600, 10100], [25, 9000, 13000, 16800], [16, 7800, 10500, 14700], [24, 5300, 9500, 12200],
  [12, 4900, 7900, 9700], [22, 5700, 11100, 14800], [19, 7300, 12900, 16200], [11, 5800, 7700, 11400], [15, 7200, 10000, 14600],
  [22, 10400, 15500, 21000], [26, 10800, 14900, 19500], [15, 6300, 8500, 10400], [15, 6900, 8800, 14600], [18, 7700, 9900, 14700],
  [14, 4200, 5100, 6900], [24, 12400, 15800, 20900], [18, 9500, 13900, 18300], [11, 7600, 10700, 14900], [16, 7400, 8900, 12700],
  [24, 7500, 8300, 11200], [11, 5800, 7700, 9100], [13, 6400, 8700, 12400], [15, 4800, 7600, 9700], [19, 9300, 13300, 19600],
  [15, 8300, 11600, 16600], [23, 12900, 16000, 21500], [17, 7400, 9500, 14700], [10, 5400, 8300, 11100], [23, 7800, 11500, 15600],
];
export const LEVELS = DESIGNS.map((design, k) => {
  const [moves, one, two, three] = TUNED[k];
  const withTarget = (goal) => (goal.type === 'score' ? { type: 'score', target: one } : goal);
  const level = { ...design, moves, stars: [one, two, three] };
  if (design.goals) level.goals = design.goals.map(withTarget);
  else level.goal = withTarget(design.goal);
  return level;
});
