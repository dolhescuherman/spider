// Race for the Cats – a lapok. Saját laplista, saját nevekkel és számokkal.
//
// Típus: W = Territory (terület), T = Trick (trükk). `def`: ellenálló terület, ezt karommal kell elfoglalni.
// good: b Fish, r Boxes, g Catnip, y Sunbeams. wind: csak lerakáskor kap árut (utána csak külön képességgel).
// tag: alley (sikátor), palace (palota), temple (templom).
//
// Képességek (f = fázis):
//  1: draw, keep           – ennyivel több lapot néz / tart meg
//  2: less                 – olcsóbb trükk;   first – húzás lerakás előtt;   after – húzás lerakás után
//  3: less (g)             – olcsóbb terület; claws (g) – karom; after – húzás elfoglalás után;
//     charm                – ellenálló terület megvehető (ár: védelem − 1, templom nem);
//     toss: claws / free   – eldobva: +3 karom / ingyen terület (nem Sunbeams, nem ellenálló)
//  4: trade (g)            – ennyivel több lap eladáskor; draw – húzás; hand – legfeljebb ennyi lap pontra váltása;
//     sell                 – egy áru eladása bónusz nélkül;
//     luck                 – egy ár megtippelése (1–7): ha a pakli felső lapja annyiba kerül, a játékosé;
//     eat, n, vp, cards, times – n áru (eat: '*' bármi, 'd' csupa különböző, vagy fajta) pontra és lapra váltása
//  5: draw; own – húzás, ha ez a terület most termelt; wake (g) – áru egy szunyókáló területre;
//     per (g) – húzás a most termelt ilyen árukért; kinds – húzás a most termelt fajtákért;
//     most – ennyi lap húzása, ha a játékos több árut termelt most, mint az ellenfele

export const KINDS = ['b', 'r', 'g', 'y'];
export const PRICE = { b: 2, r: 3, g: 4, y: 5 };
export const GOOD_NAMES = { b: 'Fish', r: 'Boxes', g: 'Catnip', y: 'Sunbeams' };

const eat = (e, vp, cards = 0, times = 1, n = 1) => ({ f: 4, eat: e, n, vp, cards, times });
const W = (name, cost, vp, o = {}, ...p) => ({ t: 'W', name, cost, vp, n: 1, good: null, wind: false, def: false, tag: null, ...o, p });
const T = (name, cost, vp, n, ...p) => ({ t: 'T', name, cost, vp, n, good: null, wind: false, def: false, tag: null, p });
const X = (name, six, ...p) => ({ ...T(name, 6, 0, 1, ...p), six });

const prod = (good, o) => ({ good, ...o });
const wind = (good, o) => ({ good, wind: true, ...o });
const def = (o) => ({ def: true, ...o });

const LIST = [
  // ---------- Kezdő területek ----------
  W('Harbour Wall', 2, 2, { start: true, ...prod('b') }, eat('*', 1)),
  W('Back Yard Gang', 1, 2, { start: true, tag: 'alley' }, { f: 3, claws: 2 }),
  W('Old Barn', 2, 0, { start: true, ...wind('r') }),
  W('Royal Cushion', 1, 1, { start: true, tag: 'palace' }, { f: 3, claws: 1 }, eat('*', 1, 1)),
  W("Grandma's House", 2, 3, { start: true }, { f: 1, draw: 2 }, eat('*', 1)),

  // ---------- Hal (Fish) ----------
  W('Fish Market', 2, 1, prod('b'), { f: 4, trade: 2, g: 'b' }),
  W('Goldfish Pond', 2, 1, prod('b'), { f: 5, own: 1 }),
  W('Fishing Pier', 3, 2, prod('b'), eat('b', 1)),
  W('Sushi Bar', 4, 2, prod('b'), eat('b', 1, 1)),
  W('Aquarium', 5, 4, prod('b'), { f: 5, draw: 1 }),
  W('Duck Lake', 1, 0, prod('b')),
  W('Canning Factory', 4, 2, prod('b'), eat('*', 1, 0, 2)),
  W('Lighthouse', 3, 1, prod('b'), { f: 1, keep: 1 }),
  W('Lunch Box', 1, 0, wind('b'), { f: 4, trade: 1 }),
  W('Paddling Pool', 2, 1, wind('b', { n: 2 })),
  W("Fishmonger's Van", 2, 1, def(wind('b', { tag: 'alley' }))),
  W('Rain Barrel', 1, 1, def(wind('b'))),
  W('Royal Fishpond', 4, 3, def(prod('b', { tag: 'palace' }))),

  // ---------- Doboz (Boxes) ----------
  W('Box Mountain', 3, 2, prod('r'), { f: 5, own: 1 }),
  W('Attic', 4, 2, prod('r'), { f: 3, less: 1 }),
  W('Parcel Depot', 5, 3, prod('r'), { f: 5, own: 2 }),
  W('Recycling Yard', 3, 2, def(prod('r', { tag: 'alley' }))),
  W('Bookshelf', 3, 1, prod('r'), eat('r', 1, 1)),
  W('Moving Day', 3, 2, prod('r', { n: 2 })),
  W('Workshop', 4, 2, prod('r'), { f: 2, less: 1 }),
  W("Postman's Van", 1, 1, def(wind('r', { tag: 'alley' }))),
  W('Shoe Box', 2, 1, wind('r', { n: 2 })),
  W('Laundry Basket', 3, 2, wind('r'), { f: 4, trade: 1, g: 'r' }),
  W('Piano Crate', 4, 3, def(wind('r'))),
  W('Toolshed', 2, 1, def(wind('r')), { f: 3, claws: 1 }),

  // ---------- Macskamenta (Catnip) ----------
  W('Catnip Field', 5, 3, prod('g'), { f: 5, own: 2 }),
  W('Herb Garden', 4, 2, prod('g'), eat('g', 1, 1)),
  W('Greenhouse', 6, 4, prod('g'), { f: 5, draw: 1 }),
  W("Vet's Garden", 5, 4, def(prod('g'))),
  W("The Dog's Garden", 2, 2, def(wind('g', { tag: 'alley' }))),
  W('Flower Bed', 3, 1, wind('g'), { f: 4, trade: 1, g: 'g' }),
  W('Rose Arbour', 3, 2, def(wind('g', { tag: 'palace' }))),
  W('Window Box', 3, 1, wind('g'), { f: 5, wake: 'g' }),
  W('Vegetable Patch', 4, 3, def(wind('g'))),
  W('Wild Meadow', 5, 3, wind('g'), { f: 5, draw: 1 }),

  // ---------- Napfény (Sunbeams) ----------
  W('Sunny Conservatory', 6, 4, prod('y')),
  W('Temple of Bastet', 6, 5, def(prod('y', { tag: 'temple' }))),
  W('Sunny Sill', 4, 1, wind('y'), eat('*', 1)),
  W("Pharaoh's Steps", 5, 4, def(wind('y', { tag: 'temple' }))),
  W('The Sphinx', 7, 6, def(wind('y', { tag: 'temple' }))),
  W('Golden Bowl', 4, 3, wind('y', { tag: 'temple' })),
  W('Obelisk', 4, 2, def(wind('y', { tag: 'temple' })), { f: 2, first: 1 }),

  // ---------- Áru nélküli területek ----------
  W('Garden Fence', 2, 1, def({ tag: 'alley' }), { f: 3, claws: 1 }),
  W('Rooftops', 1, 1, {}, { f: 1, draw: 1 }),
  W('Dark Alley', 1, 1, def({ tag: 'alley' }), { f: 3, claws: 1 }),
  W('Bell Tower', 3, 2, {}, { f: 1, keep: 1 }),
  W('Cat Café', 5, 3, {}, eat('*', 1, 0, 2), { f: 5, draw: 1 }),
  W('Library', 4, 3, {}, { f: 2, less: 1 }),
  W('Palace Gate', 3, 2, def({ tag: 'palace' }), { f: 3, claws: 1 }),
  W('Throne Room', 6, 5, def({ tag: 'palace' }), { f: 1, draw: 2 }),
  W('Royal Kitchen', 3, 2, { tag: 'palace' }, eat('*', 1, 1)),
  W('Night Train', 2, 1, {}, { f: 3, after: 1 }),
  W('Junkyard', 3, 2, def({ tag: 'alley' }), { f: 3, after: 1 }),
  W('Fire Escape', 2, 1, {}, { f: 3, claws: 1 }),
  W("Butcher's Back Door", 4, 3, def({ tag: 'alley' }), { f: 4, draw: 1 }),
  W('Flea Market', 3, 2, {}, { f: 4, sell: 1 }),
  W('Temple Steps', 3, 2, def({ tag: 'temple' }), { f: 2, less: 1 }),
  W('The Kennel', 7, 7, def({})),

  // ---------- Trükkök ----------
  T('Treat Jar', 1, 1, 2, { f: 2, less: 1 }),
  T('Cat Flap', 2, 1, 2, { f: 2, first: 1 }),
  T('Tall Ladder', 1, 1, 2, { f: 2, after: 1 }, eat('*', 1)),
  T('Laser Pointer', 1, 1, 1, { f: 1, draw: 2 }),
  T('Sharp Claws', 2, 1, 2, { f: 3, claws: 2 }),
  T('Charming Purr', 1, 1, 2, { f: 3, charm: 1 }),
  T('Surprise Pounce', 1, 1, 2, { f: 3, toss: 'claws' }),
  T('Cardboard Disguise', 1, 1, 2, { f: 3, toss: 'free' }),
  T('Scratching Post', 2, 1, 2, { f: 3, less: 1, g: 'r' }, { f: 4, trade: 1, g: 'r' }),
  T('Fishing Rod', 2, 1, 1, { f: 3, less: 1, g: 'b' }, { f: 4, trade: 1, g: 'b' }),
  T('Herb Pots', 2, 1, 1, { f: 4, trade: 1, g: 'g' }, { f: 5, wake: 'g' }),
  T('Nosy Neighbour', 2, 1, 1, { f: 1, keep: 1 }),
  T('Picnic', 2, 1, 2, { f: 4, hand: 2 }),
  T('Sun Map', 2, 1, 1, { f: 3, less: 2, g: 'y' }, { f: 3, claws: 2, g: 'y' }),
  T('Soft Paws', 3, 2, 1, { f: 1, draw: 1, keep: 1 }),
  T('Long Nap', 3, 2, 1, { f: 5, wake: '*' }, { f: 5, draw: 1 }),
  T('Night Hunter', 3, 2, 1, { f: 3, claws: 1 }, { f: 3, after: 1 }),
  T('Food Bowl', 3, 2, 2, eat('*', 1, 0, 2)),
  T('Fish Counter', 3, 1, 1, { f: 4, trade: 1 }, { f: 4, draw: 1 }),
  T('Midnight Choir', 3, 2, 1, { f: 3, claws: 1 }, { f: 4, draw: 1 }),
  T('Secret Tunnel', 3, 2, 1, { f: 3, after: 1 }, { f: 3, less: 1 }),
  T('Rooftop Gang', 4, 2, 2, { f: 3, claws: 3 }),
  T('Moving Boxes', 4, 2, 2, { f: 3, less: 2 }),
  T('Big Basket', 4, 2, 1, eat('d', 3, 0, 1, 3), { f: 5, draw: 1 }),
  T('Nine Lives', 5, 3, 1, { f: 2, less: 1 }, { f: 2, after: 1 }),
  T('Automatic Feeder', 5, 3, 1, { f: 5, kinds: 1 }),
  T('Warm Laundry', 5, 3, 1, { f: 5, draw: 2 }),

  // ---------- Hatos trükkök: pontjuk a parti végén dől el ----------
  X('Cat Lady', 'lady', { f: 2, less: 2 }),
  X('Alley Council', 'alley', { f: 3, claws: 1 }),
  X('Royal Court', 'palace', { f: 3, claws: 2 }),
  X('Fish Guild', 'fish', { f: 5, per: 'b' }),
  X('Box Guild', 'boxes', { f: 5, per: 'r' }),
  X('Garden Club', 'garden', { f: 5, wake: 'g' }),
  X('Sun Worshippers', 'sun', { f: 4, trade: 2, g: 'y' }),
  X('Grand Tour', 'tour', { f: 4, trade: 1 }),
  X('Happy Home', 'home', eat('*', 1, 0, 2)),
  X("Explorers' Club", 'explore', { f: 1, draw: 2, keep: 1 }),
  X('Siesta Society', 'siesta', { f: 5, draw: 1 }),
  X('Night Market', 'market', { f: 4, draw: 1 }),

  // ---------- Később hozzáadott lapok (mindig a lista végére, hogy a mentett partik lapszámai ne csússzanak el) ----------
  { ...W('Fortune Teller', 2, 1, {}, eat('*', 1), { f: 4, luck: 1 }), late: true },
  { ...T('Champion Nappers', 3, 2, 1, { f: 5, most: 2 }), late: true },
];

export const CARDS = LIST.map((c, id) => ({ id, ...c }));
export const STARTS = CARDS.filter((c) => c.start).map((c) => c.id);
// A pakli: minden lap annyiszor, ahány példány van belőle (a kezdő területek közül a kimaradók is belekerülnek).
export const DECK = CARDS.filter((c) => !c.start).flatMap((c) => Array(c.n).fill(c.id));

const has = (c, f, test = () => true) => c.p.some((x) => x.f === f && test(x));

// A hatos trükkök pontozása. text: a szabály szövege, rows: ugyanez a lapra írva [pont, miért],
// card: pont egy lapért az asztalon (a lap maga is számít), chips / kinds / claws: pont a zsetonokért, árufajtákért, karmokért.
export const SIX = {
  lady: { text: '2 per 6-cost Trick, 1 per other Trick', rows: [[2, '6-cost Trick'], [1, 'other Trick']], card: (c) => (c.t !== 'T' ? 0 : c.six ? 2 : 1) },
  alley: { text: '2 per Alley Territory, 1 per other defended Territory', rows: [[2, 'Alley Territory'], [1, 'other defended Territory']], card: (c) => (c.t !== 'W' ? 0 : c.tag === 'alley' ? 2 : c.def ? 1 : 0) },
  palace: { text: '2 per Palace card, 1 per Claw on your cards', rows: [[2, 'Palace card'], [1, 'Claw on your cards']], card: (c) => (c.tag === 'palace' ? 2 : 0), claws: 1 },
  fish: { text: '2 per Fish Territory', rows: [[2, 'Fish Territory']], card: (c) => (c.good === 'b' ? 2 : 0) },
  boxes: { text: '2 per Boxes Territory', rows: [[2, 'Boxes Territory']], card: (c) => (c.good === 'r' ? 2 : 0) },
  garden: { text: '3 per Catnip producer, 2 per napping Catnip Territory', rows: [[3, 'Catnip producer'], [2, 'napping Catnip Territory']], card: (c) => (c.good === 'g' ? (c.wind ? 2 : 3) : 0) },
  sun: { text: '3 per Sunbeams Territory, 1 per other Temple card', rows: [[3, 'Sunbeams Territory'], [1, 'other Temple card']], card: (c) => (c.good === 'y' ? 3 : c.tag === 'temple' ? 1 : 0) },
  tour: { text: '1 / 3 / 6 / 10 for 1 / 2 / 3 / 4 kinds of goods', rows: [[1, 'one kind of good'], [3, 'two kinds'], [6, 'three kinds'], [10, 'four kinds']], card: () => 0, kinds: [0, 1, 3, 6, 10] },
  home: { text: '1 per 3 Purrs in tokens', rows: [[1, '3 Purrs in tokens']], card: () => 0, chips: 3 },
  explore: { text: '1 per Territory, 1 more per card with a phase I power', rows: [[1, 'Territory'], [1, 'card with a phase I power']], card: (c) => (c.t === 'W' ? 1 : 0) + (has(c, 1) ? 1 : 0) },
  siesta: { text: '1 per producer, 1 per other card with a phase V power', rows: [[1, 'producer'], [1, 'other phase V card']], card: (c) => ((c.good && !c.wind) || has(c, 5) ? 1 : 0) },
  market: { text: '1 per card that can eat goods, 1 per card that sells better', rows: [[1, 'card that eats goods'], [1, 'card that sells better']], card: (c) => (has(c, 4, (x) => x.eat || x.hand) ? 1 : 0) + (has(c, 4, (x) => x.trade || x.sell) ? 1 : 0) },
};
