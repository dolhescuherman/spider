// Nyelvek. Az app szövegei a kódban magyarul állnak; angol nyelvnél ez a szótár adja a megfelelőjüket.
// A dom.js minden kiírt szöveget átenged a t() függvényen, így a legtöbb helyen nem kell külön hívni.
// Ami nincs a szótárban, az magyarul marad (így egy kimaradt sor sosem okoz hibát).

export const LANGUAGES = [['hu', 'Magyar'], ['en', 'English']];

const EN = {
  // Főmenü
  'Pasziánsz': 'Solitaire',
  'Melyik legyen?': 'Which one shall it be?',
  'Szia, {0}! Melyik legyen?': 'Hi, {0}! Which one shall it be?',
  'Folytatás': 'Continue',
  'Statisztika': 'Statistics',
  'Beállítások': 'Settings',
  'Verzió {0}': 'Version {0}',
  '{0} kivétele a kedvencek közül': 'Remove {0} from favourites',
  '{0} a kedvencek közé': 'Add {0} to favourites',
  'Telepítsd a telefonodra': 'Install it on your phone',
  ' – saját ikont kap, és internet nélkül is működik.': ' – it gets its own icon and works without internet.',
  'Telepítés': 'Install',
  'Telepítés iPhone-ra: ': 'Install on iPhone: ',
  'koppints alul a Megosztás gombra, majd válaszd a „Főképernyőhöz adás” pontot. Utána mindig az ikonról indítsd.':
    'tap the Share button at the bottom, then choose “Add to Home Screen”. After that, always start it from the icon.',
  'Értem': 'Got it',
  'Vissza': 'Back',
  'Főmenü': 'Main menu',

  // Játékok
  'Piramis': 'Pyramid',
  'A klasszikus pasziánsz': 'The classic solitaire',
  'Két pakli, nyolc sorozat': 'Two decks, eight runs',
  'Minden lap látszik': 'Every card is visible',
  'Párok, amik 13-at adnak': 'Pairs that add up to 13',
  'Három csúcs, gyors parti': 'Three peaks, a quick game',

  // Nehézségi fokozatok
  'Nehézségi fokozat': 'Difficulty',
  'Könnyű': 'Easy',
  'Közepes': 'Medium',
  'Nehéz': 'Hard',
  '{0} fokozat': '{0} level',
  '1 lapos húzás': 'Draw 1 card',
  '3 lapos húzás': 'Draw 3 cards',
  '3 lapos húzás, a talon csak 3-szor megy végig': 'Draw 3 cards, only 3 passes through the stock',
  '1 szín': '1 suit',
  '2 szín': '2 suits',
  '4 szín': '4 suits',
  '4 szabad cella': '4 free cells',
  '3 szabad cella': '3 free cells',
  '2 szabad cella': '2 free cells',
  'a talon 3-szor megy végig': '3 passes through the stock',
  'a talon 2-szer megy végig': '2 passes through the stock',
  'a talon 1-szer megy végig': '1 pass through the stock',
  'az Ász és a Király szomszédok': 'Ace and King are neighbours',
  'az Ász és a Király nem szomszédok': 'Ace and King are not neighbours',
  'nem szomszédok, és a talon 5 lappal rövidebb': 'not neighbours, and the stock is 5 cards shorter',

  // Játék közben
  'Új játék': 'New game',
  'Visszavonás': 'Undo',
  'Tipp': 'Hint',
  ' lépés': ' moves',
  ' pont': ' pts',
  'A mostani parti vereségnek számít a statisztikában.': 'The current game will count as a loss in the statistics.',
  'Új leosztás': 'New deal',
  'Ugyanez a leosztás újra': 'Same deal again',
  'Leosztás száma': 'Deal number',
  'Ez a szám': 'This number',
  'Mégse': 'Cancel',
  'Rendben': 'OK',
  'Úgy tűnik, nincs több lépés.': 'It looks like there are no more moves.',
  'Most nem találok biztosan jó lépést.': 'I cannot find a sure move right now.',
  'Osztás előtt minden oszlopban kell lennie lapnak.': 'Every column needs a card before dealing.',
  'Nincs több átforgatás.': 'No more passes through the stock.',
  'A talon többször nem forgatható át.': 'The stock cannot be turned over again.',

  // Parti vége
  'Nyertél': 'You won',
  'Nyertél!': 'You won!',
  'idő': 'time',
  'lépés': 'moves',
  'pont': 'points',
  'Új rekord: {0}': 'New record: {0}',
  'legjobb idő': 'best time',
  'legkevesebb lépés': 'fewest moves',
  'legjobb pontszám': 'best score',

  // Beállítások
  'Nyelv': 'Language',
  'Játékos': 'Player',
  'Név': 'Name',
  'Csak ezen a telefonon látszik': 'Shown only on this phone',
  'Neved': 'Your name',
  'Játékos neve': 'Player name',
  'Megjelenés': 'Appearance',
  'Asztal színe': 'Table colour',
  'Zöld': 'Green',
  'Kék': 'Blue',
  'Bordó': 'Burgundy',
  'Sötét': 'Dark',
  'Kártyahátlap': 'Card back',
  'Piros': 'Red',
  'Arany': 'Gold',
  'Nagy számok a lapokon': 'Large numbers on the cards',
  'Könnyebben olvasható': 'Easier to read',
  'Balkezes elrendezés': 'Left-handed layout',
  'A talon a másik oldalra kerül': 'The stock moves to the other side',
  'Animáció': 'Animation',
  'Ki': 'Off',
  'Gyors': 'Fast',
  'Normál': 'Normal',
  'Játék közben': 'During play',
  'Hang': 'Sound',
  'Hang némított telefonon is': 'Sound even when the phone is muted',
  'Közben a telefonon szóló zene elhallgathat': 'Music playing on the phone may stop',
  'Rezgés': 'Vibration',
  'iPhone-on nem működik': 'Does not work on iPhone',
  'Időmérő': 'Timer',
  'Pontszám': 'Score',
  'Adatok': 'Data',
  'Mentés és visszatöltés': 'Backup and restore',
  'Telefoncseréhez, vagy biztonsági másolatnak': 'For a new phone, or as a backup',
  'Adatok mentése fájlba': 'Save data to a file',
  'Visszatöltés fájlból': 'Restore from a file',
  'Pontok, rekordok, sorozatok': 'Scores, records, streaks',
  'Statisztika törlése': 'Clear statistics',
  'Pasziánsz {0} · minden adat a telefonon marad': 'Solitaire {0} · all data stays on the phone',
  'Pasziánsz mentés': 'Solitaire backup',
  'Visszatöltöd a mentést?': 'Restore the backup?',
  'A telefonon lévő pontok, rekordok és beállítások helyére a fájlban lévők kerülnek.':
    'The scores, records and settings in the file will replace the ones on this phone.',
  'Visszatöltés': 'Restore',
  'Kész': 'Done',
  'A mentés visszatöltve.': 'The backup has been restored.',
  'Nem sikerült': 'That did not work',
  'Ez nem érvényes mentésfájl.': 'This is not a valid backup file.',
  'Ez a fájl nem ebből az alkalmazásból származik.': 'This file does not come from this app.',
  'Törlöd a statisztikát?': 'Clear the statistics?',
  'A pasziánszok, a sakk és a Race for the Cats eredményei nullázódnak. Az Ékkövek csillagai megmaradnak. Ezt nem lehet visszavonni.':
    'The results of the solitaire games, chess and Race for the Cats are reset. Your stars in Gems stay. This cannot be undone.',
  'Törlés': 'Clear',

  // Statisztika
  'Játszott': 'Played',
  'Nyert': 'Won',
  'Nyerési arány': 'Win rate',
  'Legjobb idő': 'Best time',
  'Legkevesebb lépés': 'Fewest moves',
  'Legjobb pontszám': 'Best score',
  'Mostani sorozat': 'Current streak',
  'Leghosszabb sorozat': 'Longest streak',

  // Sakk
  'Sakk': 'Chess',
  'Gép ellen, vagy ketten': 'Play the computer or a friend',
  'Kártyajáték gép ellen': 'Card game against the computer',
  'Sakktábla': 'Chessboard',
  'Gép ellen': 'Against the computer',
  'Két játékos': 'Two players',
  'Világos lép': 'White to move',
  'Sötét lép': 'Black to move',
  'Világos lép – sakk!': 'White to move – check!',
  'Sötét lép – sakk!': 'Black to move – check!',
  'A gép gondolkodik…': 'The computer is thinking…',
  'Fordít': 'Flip',
  'Új parti': 'New game',
  'Szint': 'Level',
  'Melyik színnel játszol?': 'Which colour do you play?',
  'Világossal': 'White',
  'Sötéttel': 'Black',
  'Véletlen': 'Random',
  'A tábla forduljon a soron lévő felé': 'Turn the board towards the player to move',
  'Indítás': 'Start',
  'Melyik bábu legyen?': 'Promote to which piece?',
  'Vezér': 'Queen',
  'Bástya': 'Rook',
  'Futó': 'Bishop',
  'Huszár': 'Knight',
  'Vesztettél': 'You lost',
  'Döntetlen': 'Draw',
  'Világos nyert': 'White won',
  'Sötét nyert': 'Black won',
  'Matt.': 'Checkmate.',
  'Patt: nincs szabályos lépés, de sakk sincs.': 'Stalemate: there is no legal move, and no check either.',
  'Háromszor állt elő ugyanaz az állás.': 'The same position occurred three times.',
  '50 lépés telt el ütés és gyaloglépés nélkül.': '50 moves passed without a capture or a pawn move.',
  'Nincs elég bábu a matthoz.': 'There are not enough pieces left to checkmate.',
  'Tábla megnézése': 'View the board',
  'Győzelmek': 'Wins',
  'Döntetlenek': 'Draws',
  'Vereségek': 'Losses',
  'KVBFH': 'KQRBN',

  // Szabályok
  'Szabályok': 'Rules',

  // Ékkövek
  'Ékkövek': 'Gems',
  'Hármas-egyezős · ★ {0} / {1}': 'Match-three · ★ {0} / {1}',
  'Cserélj meg két szomszédos követ, hogy legalább három egyforma kerüljön egy sorba.':
    'Swap two neighbouring gems so that at least three of a kind line up.',
  '{0}. pálya': 'Level {0}',
  'Pályák': 'Levels',
  'Újra': 'Retry',
  'Kezdés': 'Start',
  'Érj el {0} pontot': 'Reach {0} points',
  'Törd fel az összes jeget': 'Break all the ice',
  'Gyűjtsd össze a köveket': 'Collect the gems',
  'Ékkövek táblája': 'Gems board',
  '{0} lépésed van': 'You have {0} moves',
  'Pálya teljesítve!': 'Level complete!',
  'Minden pálya kész!': 'All levels complete!',
  'Legjobb': 'Best',
  'Új rekord!': 'New record!',
  'Következő pálya': 'Next level',
  'Elfogytak a lépések': 'Out of moves',
  'Ennyi hiányzott a célhoz:': 'This much was still missing:',
  'Újrakezded a pályát?': 'Restart the level?',
  'A mostani állás elvész.': 'The current position will be lost.',
  'Nincs több lépés – keverés': 'No moves left – shuffling',
  'Új: négy egyforma kő négyzetben üstököst ad. Az üstökös oda repül, ahol a célhoz a legtöbbet segít.': 'New: four gems of a kind in a square make a comet. The comet flies to where it helps the goal most.',
  'Kalapács': 'Hammer',
  'Keverés': 'Shuffle',
  '+3 lépés': '+3 moves',
  '+3 lépés (van {0})': '+3 moves ({0} left)',
  'Csillagláda': 'Star chest',
  'Csillagláda {0} csillag múlva': 'Star chest in {0} stars',
  'Napi jutalom: {0}': 'Daily reward: {0}',
  'Koppints egy kőre vagy akadályra': 'Tap a gem or an obstacle',
  'Erre nem használható': "Can't be used on this",
  'Most nem lehet keverni': "Can't shuffle right now",
  'Ezen a pályán több lépés már nem kérhető': 'No more extra moves on this level',
  'Ebből most nincs. Csillagokért és a napi pályáért kapsz.': 'None left. You earn these with stars and the daily level.',
  'Ha most feladod, a győzelmi sorozatod megszakad ({0}).': 'If you give up now, your win streak ends ({0}).',
  'Szép!': 'Nice!',
  'Szuper!': 'Super!',
  'Remek!': 'Great!',
  'Fantasztikus!': 'Fantastic!',
  'Törd fel az összes ládát': 'Break all the crates',
  'Irtsd ki az összes mohát': 'Clear all the moss',
  'Juttasd le a kulcsokat a tábla aljára': 'Bring the keys down to the bottom',
  'Teljesítsd mindegyik célt': 'Complete every goal',
  'Nehéz pálya': 'Hard level',
  'Végtelen mód': 'Endless mode',
  'Napi pálya': 'Daily level',
  'nap': 'days',
  'A {0}. pálya után nyílik meg': 'Opens after level {0}',
  'Mára megvan – holnap új jön': 'Done for today – a new one tomorrow',
  'Folytasd a mai pályát': "Continue today's level",
  'A mai pálya vár rád': "Today's level is waiting",
  'Sorozat': 'Streak',
  'A mostani állás elvész, és a győzelmi sorozatod megszakad.': 'The current position will be lost, and your win streak will end.',
  'csúcs {0}': 'best {0}',
  'Nyerj meg egy új pályát': 'Win a new level',
  'Jutalom: villám': 'Reward: lightning',
  'Jutalom: villám és bomba': 'Reward: lightning and bomb',
  'Jutalom: villám, bomba, prizma': 'Reward: lightning, bomb, prism',
  'Sorozatjutalom: egy villámmal indulsz': 'Streak reward: you start with a lightning gem',
  'Sorozatjutalom: villámmal és bombával indulsz': 'Streak reward: you start with a lightning gem and a bomb',
  'Sorozatjutalom: villámmal, bombával és prizmával indulsz': 'Streak reward: you start with a lightning gem, a bomb and a prism',
  'Eddig {0} próbálkozás, ebből {1} nyert': '{0} attempts so far, {1} won',
  'Napi sorozat: {0} nap': 'Daily streak: {0} days',
  'Elsőre sikerült!': 'First try!',
  '{0}. próbálkozásra sikerült.': 'Won on attempt {0}.',
  'Győzelmi sorozat: {0}': 'Win streak: {0}',
  'A győzelmi sorozatod megszakadt ({0}).': 'Your win streak ended ({0}).',
  'Ezeket a pályákat a gép állítja össze, és előre le is játssza őket. A nehézség a te eredményeidhez igazodik.':
    'These levels are put together by the game, which also plays them through in advance. The difficulty follows your results.',
  'A {0}. pálya után nyílik meg: ott már a gép állítja össze a pályákat, és sosem fogynak el.':
    'Opens after level {0}: from there the game puts the levels together, and they never run out.',
  'Megnyílt a végtelen mód: innen a gép állítja össze a pályákat, és sosem fogynak el.':
    'Endless mode is open: from here the game puts the levels together, and they never run out.',
  'Készül a pálya…': 'Building the level…',
  'A gép most állítja össze, és előre le is játssza, hogy biztosan megnyerhető legyen.':
    'The game is putting it together and playing it through in advance, to make sure it can be won.',
  'Lejárt egy időzített kő': 'A timed gem ran out',
  'Nincs több lehetséges lépés': 'No possible moves left',
  'A ládát a mellette létrejövő egyezés töri fel. A villám és a bomba is eltalálja.':
    'A crate breaks when you make a match next to it. Lightning and bombs hit it too.',
  'A megerősített ládához több találat kell. A ládák alá oldalról csúsznak be a kövek.':
    'A reinforced crate needs several hits. Gems slide in from the side under crates.',
  'A láncra vert kő nem mozdul. Ha egyezésbe kerül, a lánc leszakad róla, a kő marad.':
    'A chained gem cannot move. When it is part of a match, the chain breaks and the gem stays.',
  'Ezen a pályán két cél van: mindkettőt teljesítened kell.':
    'This level has two goals: you need to complete both.',
  'Juttasd le a kulcsot a tábla aljára: tüntesd el alóla a köveket. A kulcs semmivel nem egyezik.':
    'Bring the key down to the bottom of the board: clear the gems under it. The key matches nothing.',
  'A moha minden lépés után benő egy szomszédos követ – kivéve, ha abban a lépésben irtottál belőle.':
    'After every move the moss grows over a neighbouring gem – unless you cleared some of it in that move.',
  'Az időzített kő lépésenként eggyel kevesebbet mutat. Tüntesd el, mielőtt nullára ér!':
    'A timed gem counts down by one with every move. Clear it before it reaches zero!',
  'Húzz egy követ a szomszédja helyére úgy, hogy legalább három egyforma kerüljön egy sorba vagy oszlopba.':
    'Drag a gem onto its neighbour so that at least three of a kind end up in a row or a column.',
  'Négy egy sorban: villám lesz belőle, ami egy egész sort vagy oszlopot eltüntet.':
    'Four in a row make a lightning gem that clears a whole row or column.',
  'L vagy T alakú egyezésből bomba lesz: a körülötte lévő köveket is viszi.':
    'An L or T shaped match makes a bomb: it takes the gems around it too.',
  'Öt egy sorban: prizma. Cseréld meg bármelyik kővel, és annak a színnek az összes köve eltűnik.':
    'Five in a row make a prism. Swap it with any gem and every gem of that colour disappears.',
  'A jeges mezőkön tüntess el köveket, hogy a jég megtörjön.':
    'Clear gems on the icy squares to break the ice.',
  'Két különleges követ egymással is megcserélhetsz – együtt sokkal nagyobbat szólnak.':
    'You can swap two special gems with each other – together they make a much bigger bang.',
  'A vastag jéghez két találat kell.': 'Thick ice needs two hits.',
  'Innentől hat szín van a táblán: ritkább a véletlen egyezés, jobban meg kell nézni a lépést.':
    'From here on there are six colours on the board: lucky matches are rarer, so look more carefully before you move.',

  // Frissítés
  'Új verzió érhető el': 'A new version is available',
  'Frissítés': 'Update',
  'Később': 'Later',

  // Lapok (képernyőolvasónak)
  'pikk': 'spades',
  'kőr': 'hearts',
  'káró': 'diamonds',
  'treff': 'clubs',
};

let lang = 'hu';

export function getLang() { return lang; }

export function setLang(value) {
  lang = value === 'en' ? 'en' : 'hu';
  document.documentElement.lang = lang;
}

// A szöveg a választott nyelven. A {0}, {1}… helyére a további paraméterek kerülnek.
export function t(text, ...args) {
  let out = lang === 'en' && Object.hasOwn(EN, text) ? EN[text] : text;
  args.forEach((value, k) => { out = out.replace('{' + k + '}', () => String(value)); });
  return out;
}
