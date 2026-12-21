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
// A számok gépi játékossal vannak belőve: egy figyelmes játékost utánzó program pályánként több száz
// partit játszott, és ebből áll be, hogy az eleje könnyű legyen, a vége pedig megdolgoztasson.
const TUNED = [
  [15, 3000, 7000, 12000], [15, 4500, 8500, 13500], [15, 4200, 6200, 8900], [20, 4900, 7500, 9400], [21, 5000, 7800, 10500],
  [14, 4300, 6200, 8900], [17, 4400, 6700, 9800], [22, 9700, 12500, 15600], [12, 3200, 4900, 7100], [32, 10900, 15400, 20000],
  [22, 5400, 7300, 9200], [12, 3500, 4900, 6800], [32, 9600, 14700, 18600], [25, 5100, 6400, 8000], [37, 11400, 16200, 21900],
  [16, 3300, 4500, 6200], [43, 11400, 16000, 20500], [24, 5400, 6800, 8500], [13, 3900, 5700, 7900], [38, 12900, 18800, 26000],
  [28, 7900, 9900, 12400], [20, 2300, 3000, 3800], [33, 5300, 7500, 11300], [26, 4900, 6100, 7600], [14, 3300, 4600, 6100],
  [18, 6000, 8800, 11900], [28, 4400, 5600, 7000], [15, 4300, 5600, 7600], [46, 7100, 9600, 12200], [52, 10300, 13000, 16300],
  // 31–60: az akadályos pályák. Ezeket egy ügyesebb gépi játékos mérte be (a lépések 85%-ánál a legjobbat
  // választja): az átjutása a 31. pályán kb. 90%, a 60.-on kb. 30%.
  [36, 9500, 13300, 19800], [15, 4300, 6500, 9100], [35, 11600, 14800, 20000], [22, 7600, 11500, 15400], [36, 6200, 10900, 17400],
  [14, 4900, 7700, 10600], [25, 6400, 10900, 15500], [32, 8700, 14300, 20700], [15, 5600, 7600, 10100], [16, 7400, 10600, 14700],
  [35, 12500, 19200, 26400], [41, 12700, 18100, 23300], [16, 5200, 7600, 10900], [23, 6800, 9700, 14500], [27, 9200, 12800, 19100],
  [15, 3700, 4900, 6600], [35, 13100, 18400, 24800], [22, 9900, 15100, 19600], [13, 7000, 10500, 14200], [27, 9700, 12600, 17400],
  [38, 7800, 10000, 13400], [13, 5400, 7100, 9200], [18, 6600, 8900, 14000], [15, 4500, 7600, 10200], [28, 9400, 15300, 19800],
  [22, 8800, 12700, 17000], [36, 15800, 21200, 27200], [24, 8300, 10900, 16100], [11, 5400, 7600, 10700], [33, 9800, 12000, 15800],
];

export const LEVELS = DESIGNS.map((design, k) => {
  const [moves, one, two, three] = TUNED[k];
  const withTarget = (goal) => (goal.type === 'score' ? { type: 'score', target: one } : goal);
  const level = { ...design, moves, stars: [one, two, three] };
  if (design.goals) level.goals = design.goals.map(withTarget);
  else level.goal = withTarget(design.goal);
  return level;
});
