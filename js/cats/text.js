// Race for the Cats – a játék szövegei két nyelven. A kód angol szövegei a kulcsok, a magyar megfelelőjük itt van.
// Az app beállított nyelvét követi. A lapok angol neve a rajzok kulcsa is, ezért a lapok listájában az marad.
// A hosszú magyar szavakban feltételes elválasztójel (\u00AD) van, hogy a kis lapon két sorba férjenek.

import { getLang } from '../i18n.js';

export const isHu = () => getLang() === 'hu';

export const CARD_HU = {
  'Harbour Wall': 'Kikötőfal',
  'Back Yard Gang': 'Udvari banda',
  'Old Barn': 'Öreg pajta',
  'Royal Cushion': 'Királyi párna',
  "Grandma's House": 'Nagyi háza',

  'Fish Market': 'Halpiac',
  'Goldfish Pond': 'Aranyhalas tó',
  'Fishing Pier': 'Horgász\u00ADstég',
  'Sushi Bar': 'Szusibár',
  'Aquarium': 'Akvárium',
  'Duck Lake': 'Kacsás tó',
  'Canning Factory': 'Konzerv\u00ADgyár',
  'Lighthouse': 'Világító\u00ADtorony',
  'Lunch Box': 'Uzsonnás\u00ADdoboz',
  'Paddling Pool': 'Pancsoló',
  "Fishmonger's Van": 'Halas furgon',
  'Rain Barrel': 'Esővizes hordó',
  'Royal Fishpond': 'Királyi halastó',

  'Box Mountain': 'Dobozhegy',
  'Attic': 'Padlás',
  'Parcel Depot': 'Csomag\u00ADraktár',
  'Recycling Yard': 'Hulladék\u00ADudvar',
  'Bookshelf': 'Könyves\u00ADpolc',
  'Moving Day': 'Költözés',
  'Workshop': 'Műhely',
  "Postman's Van": 'Postásautó',
  'Shoe Box': 'Cipős\u00ADdoboz',
  'Laundry Basket': 'Szennyes\u00ADkosár',
  'Piano Crate': 'Zongora\u00ADláda',
  'Toolshed': 'Szerszámos\u00ADkamra',

  'Catnip Field': 'Mentamező',
  'Herb Garden': 'Fűszerkert',
  'Greenhouse': 'Üvegház',
  "Vet's Garden": 'Állatorvos kertje',
  "The Dog's Garden": 'A kutya kertje',
  'Flower Bed': 'Virágágyás',
  'Rose Arbour': 'Rózsalugas',
  'Window Box': 'Virágláda',
  'Vegetable Patch': 'Veteményes',
  'Wild Meadow': 'Vadvirágos rét',

  'Sunny Conservatory': 'Napos télikert',
  'Temple of Bastet': 'Básztet temploma',
  'Sunny Sill': 'Napos párkány',
  "Pharaoh's Steps": 'Fáraó lépcsője',
  'The Sphinx': 'A szfinx',
  'Golden Bowl': 'Aranytál',
  'Obelisk': 'Obeliszk',

  'Garden Fence': 'Kerítés',
  'Rooftops': 'Háztetők',
  'Dark Alley': 'Sötét sikátor',
  'Bell Tower': 'Harang\u00ADtorony',
  'Cat Café': 'Macska\u00ADkávézó',
  'Library': 'Könyvtár',
  'Palace Gate': 'Palotakapu',
  'Throne Room': 'Trónterem',
  'Royal Kitchen': 'Királyi konyha',
  'Night Train': 'Éjszakai vonat',
  'Junkyard': 'Roncstelep',
  'Fire Escape': 'Tűzlétra',
  "Butcher's Back Door": 'A hentes ajtaja',
  'Flea Market': 'Bolhapiac',
  'Temple Steps': 'Templom\u00ADlépcső',
  'The Kennel': 'A kutyaól',

  'Treat Jar': 'Falatkás üveg',
  'Cat Flap': 'Macskaajtó',
  'Tall Ladder': 'Magas létra',
  'Laser Pointer': 'Lézerpont',
  'Sharp Claws': 'Éles karmok',
  'Charming Purr': 'Bájos dorombolás',
  'Surprise Pounce': 'Hirtelen ugrás',
  'Cardboard Disguise': 'Dobozálca',
  'Scratching Post': 'Kaparófa',
  'Fishing Rod': 'Horgászbot',
  'Herb Pots': 'Menta\u00ADcserepek',
  'Nosy Neighbour': 'Kíváncsi szomszéd',
  'Picnic': 'Piknik',
  'Sun Map': 'Naptérkép',
  'Soft Paws': 'Puha mancsok',
  'Long Nap': 'Hosszú szundi',
  'Night Hunter': 'Éjszakai vadász',
  'Food Bowl': 'Etetőtál',
  'Fish Counter': 'Halaspult',
  'Midnight Choir': 'Éjféli kórus',
  'Secret Tunnel': 'Titkos alagút',
  'Rooftop Gang': 'Háztetős banda',
  'Moving Boxes': 'Költöző\u00ADdobozok',
  'Big Basket': 'Nagy kosár',
  'Nine Lives': 'Kilenc élet',
  'Automatic Feeder': 'Etető\u00ADautomata',
  'Warm Laundry': 'Meleg ruhák',

  'Cat Lady': 'Macskás néni',
  'Alley Council': 'Sikátor\u00ADtanács',
  'Royal Court': 'Királyi udvar',
  'Fish Guild': 'Halas céh',
  'Box Guild': 'Dobozos céh',
  'Garden Club': 'Kertbarátok',
  'Sun Worshippers': 'Napimádók',
  'Grand Tour': 'Nagy utazás',
  'Happy Home': 'Boldog otthon',
  "Explorers' Club": 'Felfedezők klubja',
  'Siesta Society': 'Sziesztakör',
  'Night Market': 'Éjszakai piac',

  'Fortune Teller': 'Jósnő',
  'Champion Nappers': 'Szundi\u00ADbajnokok',
};

// A hatos trükkök pontozása: a mondat, és a lapra írt sorok (a pontok a lapok listájából jönnek).
export const SIX_HU = {
  lady: ['2 pont hatos trükkönként, 1 minden más trükkért', ['hatos trükk', 'más trükk']],
  alley: ['2 pont sikátori területenként, 1 minden más védett területért', ['sikátori terület', 'más védett terület']],
  palace: ['2 pont palotai laponként, 1 a lapjaid minden karmáért', ['palotai lap', 'karom a lapjaidon']],
  fish: ['2 pont halas területenként', ['halas terület']],
  boxes: ['2 pont dobozos területenként', ['dobozos terület']],
  garden: ['3 pont macskamenta-termelőnként, 2 szunyókáló macskamentás területenként', ['macskamenta-termelő', 'szunyókáló mentás terület']],
  sun: ['3 pont napsugaras területenként, 1 minden más templomi lapért', ['napsugaras terület', 'más templomi lap']],
  tour: ['1 / 3 / 6 / 10 pont 1 / 2 / 3 / 4 féle áruért', ['egyféle áru', 'kétféle', 'háromféle', 'négyféle']],
  home: ['1 pont minden 3 dorombolásért', ['3 dorombolás']],
  explore: ['1 pont területenként, és még 1 minden I. fázisú képességgel bíró lapért', ['terület', 'I. fázisú képességű lap']],
  siesta: ['1 pont termelőnként, 1 minden más V. fázisú képességű lapért', ['termelő', 'más V. fázisú lap']],
  market: ['1 pont minden árut evő lapért, 1 minden eladást segítő lapért', ['árut evő lap', 'eladást segítő lap']],
};

export const GOAL_HU = {
  pantry: ['Teli kamra', '3 különböző áru területe'],
  plans: ['Nagy tervek', 'egy hatos trükk az asztalon'],
  armed: ['Csupa karom', '6 karom'],
  loud: ['Hangos dorombolás', '5 összegyűjtött dorombolás'],
  stock: ['Készletező', 'egyszerre 3 áru az asztalodon'],
  clever: ['Okos macska', 'képesség mind az öt fázisban'],
  show: ['Mutatványos', '4 trükk'],
  fine: ['Úri élet', '2 olyan lap, aminek az ára legalább 5'],
  nap: ['Szundiklub', '2 szunyókáló terület'],
  local: ['Helyi hősök', '3 sikátori, palotai vagy templomi lap'],
  house: ['Telt ház', '8 lap az asztalon'],
  fierce: ['Legvadabb banda', 'a legtöbb karom'],
  tricky: ['Trükkmester', 'a legtöbb trükk'],
  worker: ['Legszorgosabb', 'a legtöbb termelő terület'],
  land: ['Legnagyobb birtok', 'a legtöbb terület'],
  loudest: ['Leghangosabb', 'a legtöbb dorombolás'],
  famous: ['Leghíresebb', 'a legtöbb sikátori, palotai és templomi lap'],
};

// [alanyeset, tárgyeset, jelző]
const GOOD_HU = { b: ['Hal', 'halat', 'halas'], r: ['Doboz', 'dobozt', 'dobozos'], g: ['Macskamenta', 'macskamentát', 'macskamentás'], y: ['Napsugár', 'napsugarat', 'napsugaras'] };

const UI_HU = {
  'Alley cats': 'A gép',
  'You': 'Te',
  'Easy': 'Könnyű',
  'Medium': 'Közepes',
  'Hard': 'Nehéz',
  'Prowl': 'Portya',
  'Learn': 'Tanulás',
  'Claim': 'Foglalás',
  'Barter': 'Vásár',
  'Feast': 'Lakoma',
  'Nap': 'Szundi',
  'Prowl +5': 'Portya +5',
  'Prowl +1 +1': 'Portya +1 +1',
  'Learn again': 'Tanulás újra',
  'Claim again': 'Foglalás újra',
  'again': 'újra',
  'twice': 'kétszer',

  // Ablakok
  'Close': 'Bezárás',
  'Cancel': 'Mégse',
  'Start': 'Indítás',
  'Opponent': 'Ellenfél',
  'Actions each round': 'Akciók körönként',
  'One': 'Egy',
  'Two': 'Kettő',
  'Goals': 'Célok',
  'On': 'Be',
  'Off': 'Ki',
  'New game': 'Új parti',
  'The current game will be lost.': 'A mostani parti elveszik.',
  'What happened': 'Mi történt?',
  'Nothing yet.': 'Még semmi.',
  'Setup': 'Kezdés',
  'Full rules': 'Teljes szabályok',
  'Symbols': 'Jelek',

  // A jelek magyarázata
  'Territory: pay the cost. Red ring: needs that many Claws, costs nothing.': 'Terület: kifizeted az árát. Piros gyűrűs: ennyi karom kell hozzá, fizetni nem kell.',
  'Trick: pay the cost.': 'Trükk: kifizeted az árát.',
  'Fish 2, Boxes 3, Catnip 4, Sunbeams 5 cards when sold with Barter.': 'Hal 2, doboz 3, macskamenta 4, napsugár 5 lapot ér, ha a Vásárban eladod.',
  'In the corner of a territory on the table: it holds a good, or it is empty.': 'Az asztalon lévő terület sarkában: van rajta áru, illetve most üres.',
  'It holds a good now.': 'Most van rajta áru.',
  'It is empty now.': 'Most üres, nincs rajta áru.',
  'holds a good': 'van rajta áru',
  'empty': 'üres',
  'Producer (solid colour edge): makes this good at every Nap if it is empty.': 'Termelő (folytonos színes csík): minden Szundinál ilyen árut kap, ha üres.',
  'Napping territory (striped edge): comes with one good, later only refilled by the Nap bonus or a waking power.': 'Szunyókáló terület (szaggatott csík): egy áruval érkezik, később csak a Szundi bónusza vagy egy ébresztő képesség tölti fel.',
  'No colour edge and no V good: this territory never gets goods.': 'Nincs színes csík és nincs áru az V-nél: ez a terület soha nem kap árut.',
  'Any good.': 'Bármilyen áru.',
  '6-cost Tricks score at the end of the game. The rule is printed on the card; on the table you see what it is worth now.': 'A hatos trükkök a parti végén adnak pontot. A szabály a lapra van írva; az asztalon azt látod, mennyit ér most.',
  'Goals: three go to whoever is first (3 points), two to whoever has the most at the end (5 points). Tap the row at the top to read them.': 'Célok: hármat az kap meg, aki előbb eléri (3 pont), kettőt az, akinek a végén a legtöbb van (5 pont). A felső sávra koppintva elolvashatod őket.',
  'Purrs: victory points. 12 for each player in the pool.': 'Dorombolás: pont. A közös készletben játékosonként 12 van.',
  'Claws: your strength against defended territories.': 'Karom: ezzel foglalod el a védett területeket.',
  'On a power: a Trick, a territory.': 'Képességnél: trükk, terület.',
  'Look at more cards, draw or keep a card.': 'Több lapot nézel meg; lapot húzol vagy tartasz meg.',
  'Sell a good for cards.': 'Áru eladása lapokért.',
  'Toss this card from your table to use it.': 'A használatához el kell dobnod ezt a lapot az asztalodról.',
  'Alley, Palace and Temple cards: some 6-cost Tricks and goals count them.': 'Sikátori, palotai és templomi lapok: egyes hatos trükkök és célok számolják őket.',
  'I Prowl: look at 2, keep 1. II Learn: play a Trick. III Claim: take a territory. IV Barter sells one good, Feast doubles the Purrs you eat; both of you eat. V Nap: empty producers make goods.':
    'I Portya: 2 lapot nézel, 1-et megtartasz. II Tanulás: lerakhatsz egy trükköt. III Foglalás: lerakhatsz egy területet. IV A Vásár elad egy árut, a Lakoma duplázza az evés pontjait; enni mindketten esztek. V Szundi: az üres termelők árut kapnak.',
  'The game ends after the round in which someone has 12 cards on the table or the Purrs run out. Hand limit: 10.': 'A parti annak a körnek a végén ér véget, amelyikben valakinek 12 lapja lesz az asztalon, vagy elfogynak a dorombolások. A kézben legfeljebb 10 lap maradhat.',
  'Hold any card to read it. With two actions, tap Learn or Claim twice to do it twice.': 'Bármelyik lapot hosszan nyomva elolvashatod. Két akciónál a Tanulásra vagy a Foglalásra kétszer koppintva kétszer csinálod.',

  // Kérdések
  'Choose two actions': 'Válassz két akciót',
  'Choose an action': 'Válassz egy akciót',
  'Discard {0} to start': 'Kezdés: dobj el {0} lapot',
  'Hand limit: discard {0}': 'Túl sok lap: dobj el {0} lapot',
  'I Prowl: keep {0}': 'I Portya: tarts meg {0} lapot',
  'II Learn a Trick': 'II Tanulás: rakj le egy trükköt',
  'III Claim a territory': 'III Foglalás: rakj le egy területet',
  ' (+1 card)': ' (+1 lap)',
  'IV Barter: sell a good': 'IV Vásár: adj el egy árut',
  'IV Eat goods': 'IV Etesd meg a macskákat',
  ' (Purrs ×2)': ' (pont ×2)',
  'V Nap: wake a territory': 'V Szundi: ébressz fel egy területet',
  'IV Guess the cost of the top card': 'IV Mennyi a felső lap ára?',
  'Game over': 'Vége a partinak',
  'Round {0}': '{0}. kör',
  'Alley cats are thinking…': 'A gép gondolkodik…',
  'Pay {0}': '{0} lap',
  'Pounce ': 'Ugrás ',
  ' Free': ' Ingyen',
  'Charm: pay {0}': 'Bájolva: {0} lap',
  'Disguise: free': 'Álcával: ingyen',
  'Tap a raised card, or pass.': 'Koppints egy kiemelt lapra, vagy passzolj.',
  'Tap the cards you do not need.': 'Koppints azokra, amik nem kellenek.',
  'Tap one of your goods.': 'Koppints az egyik árudra.',
  'Tap a napping territory.': 'Koppints egy szunyókáló területre.',
  'Paying with the crossed cards. Tap to change.': 'Az áthúzott lapokkal fizetsz. Koppintással cserélheted.',
  'No payment needed.': 'Nem kell fizetni érte.',
  'Prowl: keep {0} of {1}': 'Portya: {1} lapból ennyit tarts meg: {0}',

  // Gombok
  'Final score': 'Végeredmény',
  'Play {0}': 'Mehet: {0}',
  'Discard {0} of {1}': 'Eldobás: {0} / {1}',
  'Keep {0} of {1}': 'Megtartás: {0} / {1}',
  'Pass': 'Passz',
  'Learn…': 'Tanulás…',
  'Claim…': 'Foglalás…',
  'Learn {0}': 'Lerakás: {0}',
  'Claim {0}': 'Lerakás: {0}',
  'Pay {0} of {1}': 'Fizetés: {0} / {1}',
  'Sell {0} for {1} cards': 'Eladás: {0}, {1} lapért',
  'Sell…': 'Eladás…',
  'Wake {0}': 'Ébresztés: {0}',
  'Wake…': 'Ébresztés…',
  'Eat all': 'Mindet',
  'Done': 'Kész',
  'Choose a power': 'Válassz képességet',
  'Guess {0}': 'Tipp: {0}',
  'Guess…': 'Tipp…',
  'Turn {0} into Purrs': '{0} lap pontra váltása',
  'Sell': 'Eladás',
  'Eat': 'Etetés',

  // Képernyőolvasónak
  '{0} points': '{0} pont',
  '{0} cards in hand': '{0} lap a kézben',
  '{0} claws': '{0} karom',
  'Goals: {0}': 'Célok: {0}',
  'Cost {0}': 'Ár: {0}',
  'cost {0}': 'ára {0}',
  'variable points': 'változó pont',

  // Célok
  'First to have it: {0} points': 'Aki előbb eléri: {0} pont',
  'Most at the end: {0} points, {1} each if tied': 'Akinek a végén a legtöbb van: {0} pont, egyenlőnél {1}-{1}',
  ', at least {0}': ', legalább {0}',
  'You {0} · Alley cats {1}': 'Te: {0} · A gép: {1}',
  ' (tied)': ' (egyenlő)',
  ' (you lead)': ' (te vezetsz)',
  ' (they lead)': ' (a gép vezet)',
  'You got it': 'Te érted el',
  'Alley cats got it': 'A gép érte el',
  'Both got it': 'Mindketten elértétek',
  'You reached {0}: +{1}': 'Elérted: {0}, +{1} pont',
  'Alley cats reached {0}: +{1}': 'A gép elérte: {0}, +{1} pont',
  '{0} costs {1}: it is yours!': '{0}: {1} az ára, a tiéd!',
  '{0} costs {1}. You guessed {2}.': '{0}: {1} az ára. A tipped {2} volt.',

  // Napló
  'You placed {0}': 'Leraktad: {0}',
  'Alley cats placed {0}': 'A gép lerakta: {0}',
  ' with Claws': ' (karommal)',
  ' with a charming purr': ' (bájolva)',
  ' in disguise': ' (álcával)',
  'You tossed {0}': 'Eldobtad: {0}',
  'Alley cats tossed {0}': 'A gép eldobta: {0}',
  'You drew {0}': 'Húztál {0} lapot',
  'Alley cats drew {0}': 'A gép húzott {0} lapot',
  'You kept {0}': 'Megtartottál {0} lapot',
  'Alley cats kept {0}': 'A gép megtartott {0} lapot',
  'You woke {0}': 'Felébresztetted: {0}',
  'Alley cats woke {0}': 'A gép felébresztette: {0}',
  'You guessed {0}: {1} costs {2}': 'A tipped {0} volt: {1}, ára {2}',
  'Alley cats guessed {0}: {1} costs {2}': 'A gép tippje {0} volt: {1}, ára {2}',
  ', taken': ', talált',

  // A parti vége
  'You win': 'Győztél!',
  'Alley cats win': 'A gép nyert',
  'A draw': 'Döntetlen',
  'Cards': 'Lapok',
  'Purrs': 'Dorombolás',
  '6-cost Tricks': 'Hatos trükkök',
  'Total': 'Összesen',
  'Tie-break: hand and goods': 'Döntő: kéz és áruk',
  'View tables': 'Asztalok',
};

// A szöveg a beállított nyelven; a {0}, {1}… helyére a további paraméterek kerülnek.
export function tr(text, ...args) {
  let out = isHu() && Object.hasOwn(UI_HU, text) ? UI_HU[text] : text;
  args.forEach((value, k) => { out = out.replaceAll('{' + k + '}', () => String(value)); });
  return out;
}

export const cardName = (c) => (isHu() ? CARD_HU[c.name] : c.name);
export const goodHu = (g, form = 0) => GOOD_HU[g][form];

export function typeHu(c) {
  const tag = c.tag ? { alley: 'sikátori ', palace: 'palotai ', temple: 'templomi ' }[c.tag] : '';
  const text = tag + (c.t === 'T' ? 'trükk' : (c.def ? 'védett ' : '') + 'terület');
  return text[0].toUpperCase() + text.slice(1);
}

// Egy képesség szövege magyarul (w: a képesség, c: a lapja).
export function powerHu(w, c) {
  const kind = w.g ? goodHu(w.g, 2) + ' ' : '';
  if (w.f === 1) return [w.draw ? w.draw + ' lappal többet nézel meg' : '', w.keep ? w.keep + ' lappal többet tartasz meg' : ''].filter(Boolean).join(', ');
  if (w.f === 2) return w.less ? 'a trükkök ' + w.less + ' lappal olcsóbbak' : w.first ? 'trükk lerakása előtt húzol ' + w.first + ' lapot' : 'trükk lerakása után húzol ' + w.after + ' lapot';
  if (w.f === 3) {
    if (w.less) return 'a ' + kind + 'területek ' + w.less + ' lappal olcsóbbak';
    if (w.claws) return '+' + w.claws + ' karom' + (w.g ? ' a ' + kind + 'területek ellen' : '');
    if (w.after) return 'terület lerakása után húzol ' + w.after + ' lapot';
    if (w.charm) return 'védett területért karom helyett fizethetsz: 1 lappal kevesebbet, mint a védelme (templomira nem jó)';
    return w.toss === 'claws' ? 'eldobod ezt a lapot: +3 karom egyetlen területhez' : 'eldobod ezt a lapot: ingyen lerakhatsz egy nem védett területet (napsugarasat nem)';
  }
  if (w.f === 4) {
    if (w.trade) return 'Vásár: +' + w.trade + ' lap ' + (w.g ? { b: 'halért', r: 'dobozért', g: 'macskamentáért', y: 'napsugárért' }[w.g] : 'bármelyik áruért');
    if (w.draw) return 'húzol ' + w.draw + ' lapot';
    if (w.hand) return 'legfeljebb ' + w.hand + ' lapot eldobhatsz a kezedből, darabonként 1 dorombolásért';
    if (w.sell) return 'eladsz egy árut az alapáron';
    if (w.luck) return 'tippelsz egy árat 1 és 7 között, és felfordul a pakli felső lapja: ha eltaláltad, a tiéd';
    const what = w.eat === 'd' ? w.n + ' különböző árut' : w.n + ' ' + (w.eat === '*' ? 'árut' : goodHu(w.eat, 1));
    return 'megeszik ' + what + ': ' + [w.vp ? w.vp + ' dorombolás' : '', w.cards ? w.cards + ' lap' : ''].filter(Boolean).join(' és ') + (w.times > 1 ? ', legfeljebb ' + w.times + '-szer' : '');
  }
  if (w.wake) return 'felébreszt egy szunyókáló ' + (w.wake === '*' ? '' : goodHu(w.wake, 2) + ' ') + 'területet';
  if (w.per) return 'húzol 1 lapot minden most termelt ' + { b: 'halért', r: 'dobozért', g: 'macskamentáért', y: 'napsugárért' }[w.per];
  if (w.kinds) return 'húzol 1 lapot minden most termelt árufajtáért';
  if (w.most) return 'húzol ' + w.most + ' lapot, ha most több árut termeltél, mint az ellenfeled';
  if (w.own) return 'húzol ' + w.own + ' lapot, ha ez a terület ' + goodHu(c.good, 1) + ' termel';
  return 'húzol ' + w.draw + ' lapot';
}
