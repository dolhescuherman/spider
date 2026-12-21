// Az Ékkövek pályái. Egy pálya: a tábla alakja, a színek száma, a cél és a lépéskeret.
//
// Térkép: '.' mező, '_' lyuk, 'i' egy réteg jég, 'I' két réteg jég. Térkép nélkül a tábla teli téglalap.
// Célok: score = pontszám elérése, collect = megadott színű kövek gyűjtése, ice = az összes jég feltörése.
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
];

export const LEVELS = DESIGNS.map((design, k) => {
  const [moves, one, two, three] = TUNED[k];
  const goal = design.goal.type === 'score' ? { type: 'score', target: one } : design.goal;
  return { ...design, goal, moves, stars: [one, two, three] };
});
