// Szabályok képernyő: minden játék rövid leírása magyarul és angolul.
// A két nyelv szövege itt egymás mellett áll (magyar, angol), hogy együtt lehessen javítani őket.

import { h } from './dom.js';
import { getLang, t } from './i18n.js';
import { GAMES } from './store.js';
import { GAME_INFO, LEVELS } from './catalog.js';
import { page } from './screens.js';

// A sakkban a fokozat a gép erejét jelenti.
const CHESS_LEVELS = {
  easy: ['egy lépésre lát előre, és gyakran téved', 'looks one move ahead and often slips'],
  medium: ['néhány lépésre előre számol, ritkán hibázik', 'calculates a few moves ahead and rarely blunders'],
  hard: ['lépésenként pár másodpercig gondolkodik, és mélyen számol', 'thinks for a couple of seconds per move and calculates deep'],
};

// Egy rész felépítése: ['h', cím], ['p', bekezdés], ['ul', [sorok]], ['levels'] = a fokozatok listája.
const SECTIONS = [
  {
    id: 'basics',
    title: ['Kezelés', 'How to play'],
    blocks: [
      ['ul', [
        ['Koppints egy lapra: magától a legjobb helyre megy. Húzással te döntöd el, hova kerüljön.',
          'Tap a card: it moves to the best place by itself. Drag it to choose the place yourself.'],
        ['Visszavonás: az utolsó lépés visszalép, akár többször egymás után.',
          'Undo: takes back the last move, as many times as you like.'],
        ['Tipp: megmutat egy lehetséges lépést. Ha nem talál biztosan jót, azt is megmondja.',
          'Hint: shows a possible move. If it finds no safe one, it says so.'],
        ['Új játék: itt választható a nehézségi fokozat. A fokozat csak új partitól érvényes.',
          'New game: this is where you pick the difficulty. It applies from the next game.'],
        ['A félbehagyott parti megmarad: a főmenüben „Folytatás” jelzi.',
          'An unfinished game is kept: the main menu marks it with “Continue”.'],
        ['Ha egy megkezdett parti helyett újat kérsz, a régi vereségnek számít a statisztikában.',
          'If you start a new game in place of one in progress, the old one counts as a loss in the statistics.'],
        ['A telefont elfordítva az asztal magától átrendeződik.',
          'Turn the phone and the table rearranges itself.'],
      ]],
    ],
  },
  {
    id: 'klondike',
    blocks: [
      ['h', 'Cél', 'Goal'],
      ['p', 'Mind az 52 lap kerüljön fel a négy alappaklira, színenként (pikk, kőr, káró, treff) az Ásztól a Királyig.',
        'Move all 52 cards to the four foundations, one per suit, from Ace up to King.'],
      ['h', 'Lépések', 'Moves'],
      ['ul', [
        ['Az oszlopokban lefelé építesz: a lapra eggyel kisebb, ellenkező színű (piros–fekete) lap tehető.',
          'In the columns you build downwards: a card takes the next lower card of the opposite colour (red–black).'],
        ['Egymásra épített lapok együtt is áthelyezhetők.',
          'Cards built on each other can be moved together.'],
        ['Üres oszlopba csak Király (vagy Királlyal kezdődő sor) kerülhet.',
          'Only a King (or a run starting with a King) may go to an empty column.'],
        ['A talonra koppintva új lapot húzol. Ha elfogyott, a kirakott lapok visszafordulnak.',
          'Tap the stock to draw. When it runs out, the drawn cards turn back over.'],
        ['Az alappakliról vissza is vehetsz lapot az oszlopokba.',
          'You may take a card back from a foundation to the columns.'],
        ['Ha a talon elfogyott és minden lap fel van fordítva, a játék magától befejezi a partit.',
          'When the stock is gone and every card is face up, the game finishes by itself.'],
      ]],
      ['h', 'Fokozatok', 'Levels'],
      ['levels'],
      ['h', 'Pontok', 'Points'],
      ['p', 'Alappaklira tett lap 10, talonból oszlopra tett lap 5, felfordított lap 5 pont. Alappakliról visszavett lap −15.',
        'A card to a foundation 10, a card from the stock to a column 5, a card turned face up 5 points. A card taken back from a foundation −15.'],
    ],
  },
  {
    id: 'spider',
    blocks: [
      ['h', 'Cél', 'Goal'],
      ['p', 'Két pakli, 104 lap, tíz oszlop. Rakj ki nyolc teljes sorozatot a Királytól az Ászig, egy színből. A kész sorozat magától lekerül az asztalról.',
        'Two decks, 104 cards, ten columns. Build eight complete runs from King down to Ace in one suit. A finished run leaves the table by itself.'],
      ['h', 'Lépések', 'Moves'],
      ['ul', [
        ['Bármelyik lapra tehető eggyel kisebb lap, a színétől függetlenül.',
          'Any card takes the next lower card, whatever its suit.'],
        ['Együtt mozgatni csak azonos színű, sorban csökkenő lapokat lehet.',
          'Only cards of the same suit in descending order can be moved together.'],
        ['Üres oszlopba bármelyik lap vagy sor kerülhet.',
          'Any card or run may go to an empty column.'],
        ['A talonra koppintva minden oszlop kap egy új lapot. Osztás előtt egyik oszlop sem lehet üres.',
          'Tap the stock and every column gets a new card. No column may be empty before dealing.'],
      ]],
      ['h', 'Fokozatok', 'Levels'],
      ['levels'],
      ['h', 'Pontok', 'Points'],
      ['p', 'A parti 500 pontról indul. Minden lépés −1, minden kész sorozat +100 pont.',
        'The game starts at 500 points. Every move is −1, every finished run +100.'],
    ],
  },
  {
    id: 'freecell',
    blocks: [
      ['h', 'Cél', 'Goal'],
      ['p', 'Minden lap látszik az elejétől. Mind az 52 lap kerüljön fel a négy alappaklira, színenként az Ásztól a Királyig.',
        'Every card is visible from the start. Move all 52 cards to the four foundations, one per suit, from Ace up to King.'],
      ['h', 'Lépések', 'Moves'],
      ['ul', [
        ['Az oszlopokban lefelé építesz, ellenkező színű (piros–fekete), eggyel kisebb lappal.',
          'In the columns you build downwards with the next lower card of the opposite colour (red–black).'],
        ['A szabad cellákban egy-egy lap parkolhat, bármeddig.',
          'Each free cell can hold one card for as long as you like.'],
        ['Több lapot akkor vihetsz egyszerre, ha van hozzá elég üres cella és üres oszlop. Minél több az üres hely, annál hosszabb sor mozdítható.',
          'You can move several cards at once only if there are enough empty cells and empty columns. The more free space, the longer the run you can move.'],
        ['Üres oszlopba bármelyik lap vagy sor kerülhet.',
          'Any card or run may go to an empty column.'],
        ['Amit már biztosan nem kell máshova tenni, az magától felmegy az alappaklira.',
          'A card that is certainly not needed elsewhere goes to its foundation by itself.'],
        ['A leosztások számozottak (1–32000): ugyanaz a szám mindig ugyanazt a leosztást adja. Az Új játék ablakban megadhatsz egy számot.',
          'Deals are numbered (1–32000): the same number always gives the same deal. You can enter a number in the New game window.'],
      ]],
      ['h', 'Fokozatok', 'Levels'],
      ['levels'],
      ['h', 'Pontok', 'Points'],
      ['p', 'Pontszám itt nincs: a rekord az idő és a lépésszám.',
        'There is no score here: the records are time and number of moves.'],
    ],
  },
  {
    id: 'pyramid',
    blocks: [
      ['h', 'Cél', 'Goal'],
      ['p', 'Huszonnyolc lap piramisban áll, a többi a talonban. Tüntesd el a piramis minden lapját.',
        'Twenty-eight cards form a pyramid, the rest are in the stock. Remove every card of the pyramid.'],
      ['h', 'Lépések', 'Moves'],
      ['ul', [
        ['Két lap együtt levehető, ha az összegük 13. Az Ász 1, a Bubi 11, a Dáma 12.',
          'Two cards can be removed together if they add up to 13. Ace counts 1, Jack 11, Queen 12.'],
        ['A Király (13) egyedül, egy koppintásra lemegy.',
          'A King (13) goes alone, with a single tap.'],
        ['Csak szabad lap vehető le: az, amit nem takar másik lap.',
          'Only a free card can be removed: one that no other card covers.'],
        ['Koppints az egyik, majd a másik lapra – vagy húzd az egyiket a párjára.',
          'Tap one card, then the other – or drag one onto its pair.'],
        ['A talonra koppintva új lap kerül mellé; a kirakott felső lap is párosítható.',
          'Tap the stock to put a new card beside it; the top card there can be paired too.'],
        ['Ha a talon elfogyott, a fokozattól függően még átforgatható.',
          'When the stock runs out, it can be turned over again, depending on the level.'],
      ]],
      ['h', 'Fokozatok', 'Levels'],
      ['levels'],
      ['h', 'Pontok', 'Points'],
      ['p', 'A piramisból levett lap 5 pont, a teljes piramis eltüntetése további 100.',
        'A card removed from the pyramid is 5 points, clearing the whole pyramid another 100.'],
    ],
  },
  {
    id: 'tripeaks',
    blocks: [
      ['h', 'Cél', 'Goal'],
      ['p', 'Három csúcs áll 28 lapból. Vedd le mindet a talon melletti kirakott lapra.',
        'Three peaks are built from 28 cards. Move them all onto the card beside the stock.'],
      ['h', 'Lépések', 'Moves'],
      ['ul', [
        ['Az a szabad lap vehető le, amelyik eggyel nagyobb vagy eggyel kisebb a kirakott lapnál. A szín nem számít.',
          'You can take a free card that is one higher or one lower than the card beside the stock. Suit does not matter.'],
        ['A levett lap lesz az új kirakott lap, így láncban lehet haladni.',
          'The card you take becomes the new card to match, so you can go on in a chain.'],
        ['Ha nincs levehető lap, koppints a talonra új lapért.',
          'If nothing can be taken, tap the stock for a new card.'],
        ['A parti elveszett, ha a talon elfogyott és nincs levehető lap.',
          'The game is lost when the stock is empty and nothing can be taken.'],
      ]],
      ['h', 'Fokozatok', 'Levels'],
      ['levels'],
      ['h', 'Pontok', 'Points'],
      ['p', 'Az egymás után, húzás nélkül levett lapok egyre többet érnek: 10, 20, 30… A talonból húzás újrakezdi a sort. Az utolsó lap levétele további 100 pont.',
        'Cards taken in a row without drawing are worth more and more: 10, 20, 30… Drawing from the stock restarts the row. Taking the last card is another 100 points.'],
    ],
  },
  {
    id: 'chess',
    blocks: [
      ['h', 'Cél', 'Goal'],
      ['p', 'Adj mattot: támadd meg az ellenfél királyát úgy, hogy ne tudjon elmenekülni.',
        'Give checkmate: attack the opponent’s king so that it cannot escape.'],
      ['h', 'Lépés a táblán', 'Moving on the board'],
      ['ul', [
        ['Koppints a bábura, aztán a célmezőre – vagy húzd oda.',
          'Tap a piece, then the target square – or drag it there.'],
        ['A pöttyök a lehetséges lépéseket mutatják, a gyűrű a leüthető bábut.',
          'Dots show the possible moves, a ring marks a piece you can capture.'],
        ['A sárga mezők az utolsó lépést jelzik, a piros folt a sakkban álló királyt.',
          'Yellow squares mark the last move, a red glow the king in check.'],
        ['Fordít: megfordítja a táblát. Tipp: megmutat egy jó lépést.',
          'Flip: turns the board around. Hint: shows a good move.'],
      ]],
      ['h', 'A bábuk', 'The pieces'],
      ['ul', [
        ['Király: egy mezőt lép bármerre.', 'King: one square in any direction.'],
        ['Vezér: egyenesen és átlósan, akármennyit.', 'Queen: straight and diagonally, any distance.'],
        ['Bástya: egyenesen, akármennyit.', 'Rook: straight, any distance.'],
        ['Futó: átlósan, akármennyit.', 'Bishop: diagonally, any distance.'],
        ['Huszár: L alakban, és át tud ugrani más bábukat.', 'Knight: in an L shape, and it can jump over other pieces.'],
        ['Gyalog: egyet előre (a kezdőhelyéről kettőt is), ütni átlósan előre üt.',
          'Pawn: one square forward (two from its starting square), and it captures diagonally forward.'],
      ]],
      ['h', 'Különleges lépések', 'Special moves'],
      ['ul', [
        ['Sánc: jelöld ki a királyt, aztán koppints a bástyára – vagy lépj a királlyal két mezőt a bástya felé. A bástya magától átugrik. Csak akkor lehet, ha egyikük sem lépett még, nincs köztük bábu, és a király nem áll és nem halad át sakkon.',
          'Castling: select the king, then tap the rook – or move the king two squares towards the rook. The rook jumps over by itself. Allowed only if neither has moved, nothing stands between them, and the king is not in check and does not pass through check.'],
        ['Menet közbeni ütés: a kettőt lépő gyalogot a mellette álló gyalog úgy ütheti, mintha csak egyet lépett volna – de csak rögtön a következő lépésben.',
          'En passant: a pawn that has just moved two squares can be captured by a pawn beside it as if it had moved one – but only on the very next move.'],
        ['Átváltozás: a túlsó sorra érő gyalog helyére vezért, bástyát, futót vagy huszárt választasz.',
          'Promotion: a pawn reaching the far row becomes a queen, rook, bishop or knight of your choice.'],
      ]],
      ['h', 'Döntetlen', 'Draw'],
      ['p', 'Döntetlen a parti, ha patt van (nincs szabályos lépés, de sakk sincs), ha háromszor áll elő ugyanaz az állás, ha 50 lépés telik el ütés és gyaloglépés nélkül, vagy ha nem maradt elég bábu a matthoz.',
        'The game is drawn on stalemate (no legal move, but no check either), when the same position occurs three times, when 50 moves pass without a capture or a pawn move, or when there are not enough pieces left to checkmate.'],
      ['h', 'Gép ellen', 'Against the computer'],
      ['levels'],
      ['ul', [
        ['Játszhatsz világossal, sötéttel vagy véletlen színnel; mindig világos kezd.',
          'You can play White, Black or a random colour; White always moves first.'],
        ['A Visszavonás a te lépésedet a gép válaszával együtt veszi vissza.',
          'Undo takes back your move together with the computer’s reply.'],
        ['A statisztika a gép elleni partikat számolja, fokozatonként. Ha fejenként három lépés után új partit kezdesz, a mostani vereség.',
          'The statistics count games against the computer, per level. If you start a new game after three moves each, the current one is a loss.'],
      ]],
      ['h', 'Két játékos', 'Two players'],
      ['p', 'Ketten játszotok egy telefonon, felváltva. Kérhető, hogy a tábla mindig a soron lévő felé forduljon. Ezek a partik nem számítanak a statisztikába.',
        'Two of you play on one phone, taking turns. You can ask the board to turn towards the player to move. These games do not count in the statistics.'],
    ],
  },
  {
    id: 'gems',
    title: ['Ékkövek', 'Gems'],
    blocks: [
      ['h', 'Cél', 'Goal'],
      ['p', 'Minden pályának saját célja és megszabott lépéskerete van. A célt és a hátralévő lépéseket a tábla fölött látod.',
        'Every level has its own goal and a fixed number of moves. You can see the goal and the moves left above the board.'],
      ['ul', [
        ['Pontszám: érd el a megadott pontot.', 'Score: reach the given number of points.'],
        ['Gyűjtés: tüntess el a megadott színű kövekből eleget.', 'Collect: clear enough gems of the given colours.'],
        ['Jég: törd fel az összes jeges mezőt úgy, hogy követ tüntetsz el rajta. A vastag jéghez két találat kell.',
          'Ice: break every icy square by clearing a gem on it. Thick ice needs two hits.'],
      ]],
      ['h', 'Lépés', 'Moving'],
      ['ul', [
        ['Húzz egy követ a szomszédja felé – vagy koppints rá, aztán a szomszédjára.',
          'Drag a gem towards its neighbour – or tap it, then tap the neighbour.'],
        ['Csak az a csere érvényes, amelyből legalább három egyforma kő kerül egy sorba vagy oszlopba, vagy négy egyforma kő áll össze négyzetbe (2×2).',
          'A swap only counts if it lines up at least three gems of a kind in a row or a column, or puts four gems of a kind into a square (2×2).'],
        ['Ha nincs több lehetséges lépés, a kövek maguktól összekeverednek. A Tipp megmutat egy jó lépést.',
          'When no move is left, the gems shuffle by themselves. Hint shows a good move.'],
      ]],
      ['h', 'Különleges kövek', 'Special gems'],
      ['ul', [
        ['Négy egy sorban: villám. Egy egész sort vagy oszlopot töröl – arra, amerre a követ húztad.',
          'Four in a row: lightning. It clears a whole row or column – in the direction you dragged the gem.'],
        ['L vagy T alak: bomba. A körülötte lévő köveket is elviszi.',
          'L or T shape: bomb. It takes the gems around it too.'],
        ['Öt egy sorban: prizma. Cseréld meg egy kővel, és annak a színnek minden köve eltűnik.',
          'Five in a row: prism. Swap it with a gem and every gem of that colour disappears.'],
        ['Négy egyforma kő négyzetben (2×2): üstökös. Amikor elsül, oda repül, ahol a pálya céljához a legtöbbet segít – jégre, ládára, mohára, a kulcs alá, egy gyűjtendő kőre, a lejáróban lévő időzített kőre –, és azt az egy mezőt eltalálja.',
          'Four gems of a kind in a square (2×2): comet. When it goes off, it flies to where it helps the level goal most – ice, a crate, moss, the cell under a key, a gem you need to collect, a timed gem about to run out – and hits that one cell.'],
        ['Üstökös cseréje másik különleges kővel: villámmal vagy bombával magával viszi, és az a célpontnál sül el. Két üstökös három célpontot talál el. Prizmával a szín minden kövéből üstökös lesz.',
          'Swapping a comet with another special gem: it carries a lightning or a bomb along, which goes off at the target. Two comets hit three targets. With a prism, every gem of that colour becomes a comet.'],
        ['Két különleges követ egymással is megcserélhetsz: két villám egy sort és egy oszlopot töröl, villám és bomba három sort és három oszlopot, két bomba egy nagy területet. Prizma és különleges kő: a szín minden köve olyanná válik, és elsül. Két prizma: az egész tábla.',
          'You can swap two special gems with each other: two lightnings clear a row and a column, lightning and bomb three rows and three columns, two bombs a large area. Prism and a special gem: every gem of that colour turns into the same kind and goes off. Two prisms: the whole board.'],
      ]],
      ['h', 'Akadályok (a 31. pályától)', 'Obstacles (from level 31)'],
      ['ul', [
        ['Láda: a mellette létrejövő egyezés vagy egy különleges kő töri fel. A megerősített ládához két, a vasalthoz három találat kell. A láda alá felülről nem esik kő: oldalról csúszik be.',
          'Crate: a match next to it or a special gem breaks it. A reinforced crate needs two hits, an iron-bound one three. Gems do not fall under a crate from above: they slide in from the side.'],
        ['Lánc: a láncra vert kő nem mozdítható és nem esik le. Ha egyezésbe kerül vagy különleges kő éri, a lánc leszakad, a kő marad.',
          'Chain: a chained gem cannot be moved and does not fall. When it is part of a match or a special gem hits it, the chain breaks and the gem stays.'],
        ['Moha: minden lépés után benő egy szomszédos követ, kivéve, ha abban a lépésben irtottál belőle. Úgy pusztul, mint a láda.',
          'Moss: after every move it grows over a neighbouring gem, unless you cleared some of it in that move. It is destroyed the same way as a crate.'],
        ['Időzített kő: lépésenként eggyel kevesebbet mutat. Ha nullára ér, vége a pályának – tüntesd el előbb, mint bármelyik másik követ.',
          'Timed gem: it counts down by one with every move. If it reaches zero, the level is over – clear it first, like any other gem.'],
        ['Kulcs: semmivel nem egyezik, és a különleges kövek sem viszik el. Akkor van meg, ha leér az oszlopa aljára.',
          'Key: it matches nothing and special gems do not remove it. You have it once it reaches the bottom of its column.'],
        ['Több cél: ha egy pályán több cél is van, mindegyik kell. A piros ponttal jelölt pályák szándékosan nehezek.',
          'Several goals: if a level has more than one goal, you need them all. Levels marked with a red dot are hard on purpose.'],
      ]],
      ['h', 'Végtelen mód (a 60. pálya után)', 'Endless mode (after level 60)'],
      ['ul', [
        ['A 60. pálya után a pályákat a gép állítja össze a meglévő akadályokból. Sosem fogynak el, és egy adott számú pálya mindig ugyanaz.',
          'After level 60 the game puts the levels together from the existing obstacles. They never run out, and a level with a given number is always the same.'],
        ['Minden pályát előre lejátszik egy gépi játékos: ebből jön a lépéskeret és a csillaghatár. Olyan kezdőállást kapsz, amelyből a gép a lépéskereten belül nyert.',
          'Every level is played through in advance by a computer player: that sets the move limit and the star thresholds. You get a starting position from which the computer won within the move limit.'],
        ['Tízes körökben jönnek: a kör közepén egy nehéz, a végén egy nagyon nehéz pálya (piros ponttal), utánuk egy könnyebb.',
          'They come in rounds of ten: a hard level in the middle and a very hard one at the end (red dot), each followed by an easier one.'],
        ['A nehézség a te eredményeidhez igazodik: ha sorra elsőre nyersz, a következő pályák lépéskerete szűkebb lesz; ha egy pályán sokszor elakadsz, a következők engednek. A már elkészült pályán ez nem változtat.',
          'The difficulty follows your results: if you keep winning at the first try, the next levels get a tighter move limit; if you get stuck on a level many times, the next ones ease off. A level that is already built does not change.'],
      ]],
      ['h', 'Segítségek', 'Boosters'],
      ['ul', [
        ['Három segítség van, a tábla alatti gombokon: kalapács, keverés és +3 lépés. Egyik sem fogyaszt lépést.',
          'There are three boosters on the buttons below the board: hammer, shuffle and +3 moves. None of them uses up a move.'],
        ['Kalapács: koppints a gombra, aztán a táblán egy mezőre. A követ eltünteti (a különleges kő elsül), a ládáról egy réteget vesz le, a mohát kiirtja, a láncot leszakítja. Kulcsra nem használható.',
          'Hammer: tap the button, then a cell on the board. It removes a gem (a special gem goes off), takes one layer off a crate, clears moss and breaks a chain. It cannot be used on a key.'],
        ['Keverés: a szabadon álló kövek új helyre kerülnek.',
          'Shuffle: the free gems move to new places.'],
        ['+3 lépés: bármikor kérheted, és ha elfogynak a lépéseid, a játék magától felajánlja. Egy pályán legfeljebb háromszor.',
          '+3 moves: you can ask for it any time, and the game offers it when you run out of moves. At most three times per level.'],
        ['Szerzés: 12 csillagonként nyílik egy csillagláda, benne egy segítséggel (sorban kalapács, keverés, +3 lépés). A napi pálya aznapi első megnyerése is ad egyet. Pénzért nem kaphatók, és várni sem kell rájuk.',
          'Earning: every 12 stars open a star chest with one booster (hammer, shuffle, +3 moves in turn). Your first win of the day on the daily level gives one too. They cannot be bought, and there is no waiting.'],
        ['A próbálkozás egy segítség használatával is elkezdődik, ugyanúgy, mint az első lépéssel.',
          'Using a booster starts the attempt, just like your first move.'],
      ]],
      ['h', 'Győzelmi sorozat és napi pálya', 'Win streak and daily level'],
      ['ul', [
        ['Győzelmi sorozat: minden megnyert új pálya eggyel növeli, egy elvesztett vagy feladott új pálya lenullázza. A már megnyert pályák újrajátszása nem számít bele.',
          'Win streak: every new level you win adds one; losing or giving up a new level resets it. Replaying levels you have already won does not count.'],
        ['A sorozat jutalma a következő új pályán: 1 után egy villámmal indulsz, 2 után bombával is, 3-tól prizmával is. Ha elveszíted a pályát, a jutalom is elvész.',
          'The streak reward on your next new level: after 1 you start with a lightning gem, after 2 with a bomb as well, from 3 with a prism too. If you lose the level, the reward is gone.'],
        ['Egy próbálkozás az első lépéssel kezdődik. Ha utána kilépsz és újrakezded a pályát, az vesztésnek számít.',
          'An attempt starts with your first move. If you then leave and restart the level, it counts as a loss.'],
        ['Napi pálya (a 40. pálya után): minden nap egy új, aznap mindenkinek ugyanaz. Hétfőn könnyebb, szerdán és szombaton nehéz, vasárnap nagyon nehéz. Annyiszor próbálhatod, ahányszor akarod.',
          'Daily level (after level 40): a new one every day, the same for everyone that day. Easier on Mondays, hard on Wednesdays and Saturdays, very hard on Sundays. You can try as often as you like.'],
        ['Napi sorozat: ahány egymást követő napon megnyerted a napi pályát. Egy kihagyott nap után elölről indul.',
          'Daily streak: the number of days in a row you have won the daily level. It starts over after a missed day.'],
        ['A játék pályánként számolja a próbálkozásaidat és a nyeréseidet; a pálya kezdőablakában látod.',
          'The game counts your attempts and wins on each level; you can see them in the level start window.'],
      ]],
      ['h', 'Pontok és csillagok', 'Points and stars'],
      ['ul', [
        ['Minden eltüntetett kő 20 pont. Láncreakcióban – amikor a leeső kövek újabb egyezést adnak – a második kör kétszer, a harmadik háromszor annyit ér.',
          'Every cleared gem is worth 20 points. In a chain reaction – when the falling gems make another match – the second round counts double, the third triple.'],
        ['Ha a cél megvan és maradt lépésed, mindegyikből villám lesz, és elsül: a megspórolt lépés jutalompont.',
          'If you reach the goal with moves to spare, each of them turns into lightning and goes off: saved moves are bonus points.'],
        ['A pontszám alapján egy–három csillagot kapsz. A következő pálya akkor nyílik meg, ha az előzőt teljesítetted; a régieket bármikor újrajátszhatod jobb eredményért.',
          'You earn one to three stars depending on your score. The next level opens once you complete the previous one; you can replay old ones any time for a better result.'],
      ]],
    ],
  },
  {
    id: 'cats',
    title: ['Race for the Cats', 'Race for the Cats'],
    blocks: [
      ['h', 'Miről szól?', 'What is it about?'],
      ['p', 'Te és a gép is macskabirodalmat építetek lapokból. Egy lapnak háromféle haszna lehet: leteszed az asztalodra, fizetsz vele, vagy áruként fekszik egy területen. Ezért szinte minden döntés arról szól, melyik lapot tartod meg, és melyikről mondasz le érte.',
        'You and the computer each build a cat empire out of cards. A card can be three things: something you place on your table, something you pay with, or a good lying on a territory. So almost every decision is about which card to keep and which to give up for it.'],
      ['p', 'Az nyer, akinek a parti végén több pontja van. Pont négy helyről jön: a lerakott lapokból, a parti közben gyűjtött dorombolásokból, a hatos trükkökből és a célokból.',
        'Whoever has more points at the end wins. Points come from four places: the cards you placed, the Purrs you collected, your 6-cost Tricks and the goals.'],

      ['h', 'Kezdés', 'Setup'],
      ['p', 'Mindketten kaptok egy véletlen kezdő területet, amely már az asztalon van, és 6 lapot a kezetekbe. A 6 lapból 2-t el kell dobnod. Olyanokat tarts meg, amelyeket a kezdő területeddel hamar le tudsz rakni: ha például karmot ad, jól jönnek a piros gyűrűs területek.',
        'Each of you gets a random start territory, already on the table, and a hand of 6 cards. You must discard 2 of the 6. Keep cards you can place soon with your start territory: if it gives Claws, for example, territories with a red ring are a good choice.'],

      ['h', 'Hogyan olvasd a lapokat?', 'How to read a card'],
      ['p', 'A bal felső szám a lap ára, a mellette lévő hatszögben pedig az áll, hány pontot ér a parti végén. A római számok a kör fázisai: a mellettük lévő képesség csak abban a fázisban működik, de ott mindig, amíg a lap az asztalodon van. Az ár alakja mutatja, milyen lap:',
        'The number at the top left is the cost; the hexagon next to it shows how many points the card is worth at the end. The Roman numerals are the phases of a round: the power next to one works only in that phase, but every time, as long as the card is on your table. The shape of the cost tells you the kind of card:'],
      ['ul', [
        ['Kör: terület. Lapokkal fizeted ki.', 'Circle: a territory. You pay for it with cards.'],
        ['Piros gyűrűs kör: védett terület. Nem fizetsz érte, hanem karmokkal foglalod el.', 'Circle with a red ring: a defended territory. You do not pay for it, you take it with Claws.'],
        ['Csúcsára állított négyzet: trükk. Lapokkal fizeted ki. Ugyanabból a trükkből csak egy lehet az asztalodon.', 'Diamond: a Trick. You pay for it with cards. You can have only one copy of each Trick on your table.'],
        ['Kis kerek jel a lapon: sikátori (macskafej), palotai (korona) vagy templomi (háromszög). Önmagában nem csinál semmit, de egyes hatos trükkök és célok ezeket számolják.', 'Small round badge: Alley (cat head), Palace (crown) or Temple (triangle). It does nothing by itself, but some 6-cost Tricks and goals count these cards.'],
      ]],

      ['h', 'Fizetés és karmok', 'Paying and Claws'],
      ['p', 'Fizetni a kezedben lévő többi lappal kell: annyit dobsz el, amennyi az ár. A Mentamező ára 5, tehát 6 lap kell hozzá a kezedben: maga a Mentamező és 5 másik. Az olcsóbbá tevő lapok összeadódnak, így a Költöződobozok (−2) után már csak 3 lapot kell eldobnod érte.',
        'You pay with the other cards in your hand: discard as many as the cost. Catnip Field costs 5, so you need 6 cards in hand: the Catnip Field itself and 5 others. Cards that make things cheaper add up, so with Moving Boxes (−2) you discard only 3.'],
      ['p', 'A karmokat nem kell elkölteni. Az asztalodon lévő lapok karmait összeadod, és ha ez legalább akkora, mint a piros gyűrűs szám, a terület ingyen a tiéd. Az Udvari banda 2 karmot ad: ezzel minden olyan védett területet elfoglalhatsz, amelyen 2 vagy kisebb szám áll, akár körről körre. Az olcsóbbá tevő lapok a karmoknál nem segítenek.',
        'Claws are never spent. Add up the Claws on your table; if they reach the number in the red ring, the territory is yours for free. Back Yard Gang gives 2 Claws: with it you can take any defended territory showing 2 or less, round after round. Cards that make things cheaper do not help with Claws.'],

      ['h', 'Az áruk', 'Goods'],
      ['p', 'Az áru a területen fekvő lap. Két dologra jó: eladod lapokért, vagy megeteted a macskákkal pontokért. Négyféle van, és a színük mutatja, mennyit érnek eladáskor:',
        'A good is a card lying on a territory. It has two uses: sell it for cards, or let the cats eat it for points. There are four kinds, and the colour shows what one sells for:'],
      ['ul', [
        ['Kék – hal: 2 lap', 'Blue – Fish: 2 cards'],
        ['Barna – doboz: 3 lap', 'Brown – Boxes: 3 cards'],
        ['Zöld – macskamenta: 4 lap', 'Green – Catnip: 4 cards'],
        ['Sárga – napsugár: 5 lap', 'Yellow – Sunbeams: 5 cards'],
      ]],
      ['p', 'Nem minden terület kap árut. A lap alján lévő csíkról ismered meg őket:',
        'Not every territory gets goods. The strip at the bottom of the card tells you:'],
      ['ul', [
        ['Folytonos színes csík: termelő. Üresen érkezik, és minden Szundinál kap egy árut, ha éppen üres.', 'Solid colour strip: a producer. It arrives empty and gets a good at every Nap if it is empty.'],
        ['Szaggatott színes csík: szunyókáló. Áruval együtt érkezik, tehát azonnal van mit eladni. Ha az áru elfogyott, magától nem kap újat: csak a Szundi bónusza vagy egy ébresztő képesség tölti fel.', 'Striped colour strip: napping. It arrives with a good, so you have something to sell right away. Once the good is gone it does not refill by itself: only the Nap bonus or a waking power brings a new one.'],
        ['Nincs színes csík: áru nélküli. Soha nem kap árut, a Szundi bónuszával sem. A pontja és a képessége miatt éri meg lerakni. Ilyen a Nagyi háza: megeszik egy árut 1 pontért, de azt egy másik területedről veszi el.', 'No colour strip: no goods. It never gets one, not even from the Nap bonus. You place it for its points and powers. Grandma\'s House is one of these: it eats a good for 1 point, but takes that good from another of your territories.'],
      ]],
      ['p', 'Egy területen egyszerre csak egy áru lehet. Az asztalon a terület sarkában látod: a lapra tett színes áru azt jelenti, hogy van rajta, a sötét, üres keret és a megszürkült rajz pedig azt, hogy elfogyott vagy még nem termelt. Ha a termelőiden még ott van az előző, a következő Szundi nekik nem ad semmit, ezért érdemes előtte eladni vagy megetetni.',
        'In the corner of a territory on the table a coloured good means it holds one; a dark empty frame and a greyed picture mean it was used or has not been made yet. A territory holds only one good at a time. If your producers still have their last one, the next Nap gives them nothing, so sell or eat the goods first.'],

      ['h', 'Egy kör menete', 'How a round works'],
      ['p', 'A kör elején mindketten titokban akciót választotok: alapból kettőt, de az új parti ablakában egyre is állíthatod. Utána a választott fázisok sorban, I-től V-ig megtörténnek. A lényeg: amit bármelyikőtök választott, azt mindketten végigcsináljátok, a bónuszt viszont csak az kapja, aki választotta. Amit senki nem választott, az kimarad.',
        'At the start of a round you both secretly choose actions: two by default, or one if you set it so when you start a new game. Then the chosen phases happen in order, from I to V. The key idea: whatever either of you chose, both of you do, but only the one who chose it gets the bonus. A phase nobody chose is skipped.'],
      ['p', 'Példa: te a Foglalást és a Szundit választod, a gép a Tanulást és a Szundit. Előbb jön a Tanulás: mindketten lerakhattok egy trükköt, de csak a gépé olcsóbb 1-gyel. Aztán a Foglalás: mindketten lerakhattok egy területet, de csak te húzol utána lapot. Végül a Szundi: mindkettőtök termelői árut kapnak, és mivel mindketten ezt választottátok, mindketten felébresztetek egy szunyókálót is. Portya, Vásár és Lakoma ebben a körben nincs.',
        'Example: you choose Claim and Nap, the computer chooses Learn and Nap. Learn comes first: both of you may place a Trick, but only the computer pays 1 less. Then Claim: both of you may place a territory, but only you draw a card afterwards. Last comes Nap: the producers of both get goods, and since you both chose it, each of you also wakes a napping territory. There is no Prowl, Barter or Feast this round.'],

      ['h', 'I. Portya – lapszerzés', 'I. Prowl – finding cards'],
      ['p', 'Mindketten 2 lapot néztek meg a pakliból, és 1-et megtartotok, a többit eldobjátok. A bónusz kétféle, ezért két külön akció van rá: a +5-tel 7 lapot nézel meg és 1-et tartasz meg, ez akkor jó, ha valami biztosat keresel; a +1 +1-gyel 3-at nézel meg és 2-t tartasz meg, ez akkor jó, ha egyszerűen több lap kell. A lapjaid ezt tovább növelhetik.',
        'Both of you look at 2 cards from the deck, keep 1 and discard the rest. There are two different bonuses, so there are two actions: with +5 you look at 7 and keep 1, good when you need something particular; with +1 +1 you look at 3 and keep 2, good when you simply need more cards. Your own cards can raise these numbers.'],

      ['h', 'II. Tanulás – trükk lerakása', 'II. Learn – placing a Trick'],
      ['p', 'Mindketten lerakhattok egy trükköt a kezetekből, és kifizetitek az árát. Nem kötelező, passzolhatsz is. A bónusz 1-gyel olcsóbbá teszi. A trükkök nem termelnek, viszont a képességük a parti végéig segít, ezért korán lerakva érnek a legtöbbet.',
        'Both of you may place one Trick from your hand and pay for it. You do not have to; you can pass. The bonus makes it 1 cheaper. Tricks make no goods, but their powers help you until the end of the game, so they are worth the most when placed early.'],

      ['h', 'III. Foglalás – terület lerakása', 'III. Claim – placing a territory'],
      ['p', 'Mindketten lerakhattok egy területet: a simát kifizetitek, a védettet karmokkal foglaljátok el. Itt is passzolhatsz. A bónusz egy húzott lap, de csak akkor jár, ha tényleg leraktál valamit. Ami a Tanulásban került az asztalra, az a Foglalásban már segít.',
        'Both of you may place one territory: pay for a plain one, or take a defended one with Claws. You can pass here too. The bonus is one card drawn, but only if you really placed something. A Trick placed in Learn already helps in the Claim of the same round.'],
      ['p', 'Két akciónál a Tanulást vagy a Foglalást kétszer is választhatod: koppints rá újra. Ilyenkor a fázis kétszer történik meg, mindkettőtöknek, a második bónusza viszont csak annak jár, aki kétszer választotta.',
        'With two actions you can choose Learn or Claim twice: tap it again. The phase then happens twice, for both of you, but the second bonus goes only to the one who chose it twice.'],

      ['h', 'IV. Vásár és Lakoma – az áruk felhasználása', 'IV. Barter and Feast – using your goods'],
      ['p', 'Ez egyetlen fázis két különböző bónusszal. Ha bármelyikőtök a Vásárt vagy a Lakomát választotta, először az, aki a Vásárt választotta, elad egy árut, utána pedig mindkettőtök lapjai esznek.',
        'This is one phase with two different bonuses. If either of you chose Barter or Feast, whoever chose Barter first sells one good, and then the cards of both of you eat.'],
      ['ul', [
        ['Vásár: eladsz egy árut a színe szerinti árért. Egyes lapok ezt növelik: a hal 2 lapot ér, de ha a Halpiac (+2 a halra) is az asztalodon van, 4-et kapsz érte. Ez a leggyorsabb módja annak, hogy megteljen a kezed.', 'Barter: sell one good for the price of its colour. Some cards add to it: a Fish is worth 2 cards, but with Fish Market (+2 for Fish) on your table you get 4. This is the fastest way to fill your hand.'],
        ['Evés: azok a lapjaid, amelyeken áru → pont vagy áru → lap áll, elveszik az árut az asztalodról, és dorombolást vagy lapot adnak érte. Te döntöd el, milyen sorrendben, de amíg van olyan lapod és hozzá való árud, meg kell etetned.', 'Eating: your cards that show good → points or good → card take a good from your table and give you Purrs or cards for it. You choose the order, but while you have such a card and a good that fits it, you must use it.'],
        ['Lakoma: az evésért kapott dorombolás megduplázódik. A kapott lapok száma nem. Akkor válaszd, ha több árud és több evő lapod van egyszerre.', 'Feast: the Purrs you get from eating are doubled. The cards you get are not. Choose it when you have several goods and several cards that eat at the same time.'],
      ]],
      ['p', 'Vigyázz: ha a gép választja ezt a fázist, a te áruid is elfogynak, akkor is, ha inkább eladtad volna őket. Ha viszont nincs evő lapod, az árud megmarad.',
        'Be careful: if the computer chooses this phase, your goods get eaten too, even if you would rather have sold them. If you have no card that eats, your goods stay.'],

      ['h', 'V. Szundi – termelés', 'V. Nap – making goods'],
      ['p', 'Mindkettőtök minden üres termelő területe kap egy árut. A bónusszal ezen felül egy üres szunyókáló területedet is felébresztheted. Utána jönnek azok a képességek, amelyek a termelésért adnak lapot. A legjobb ütem: az egyik körben Szundi, a következőben Vásár vagy Lakoma.',
        'Every empty producer of both of you gets a good. With the bonus you also wake one of your empty napping territories. After that come the powers that give cards for what you made. The best rhythm: Nap in one round, Barter or Feast in the next.'],

      ['h', 'A kör vége és a parti vége', 'End of the round, end of the game'],
      ['p', 'A kör végén legfeljebb 10 lap maradhat a kezedben, a többit el kell dobnod. A parti akkor ér véget, ha valakinek 12 lapja van az asztalon, vagy elfogyott a közös készlet 24 dorombolása. A kört ilyenkor is végigjátsszátok, és ami dorombolás még jár, azt megkapjátok.',
        'At the end of a round you can keep at most 10 cards in hand and must discard the rest. The game ends when someone has 12 cards on the table or the shared pool of 24 Purrs is empty. The round is still played to the end, and you still get any Purrs you earn in it.'],
      ['p', 'A végén összeadódik a lapok pontja, a dorombolások, a hatos trükkök és a célok pontja. Ha egyenlő, az nyer, akinek több lapja maradt a kezében és több áruja az asztalon, együtt számolva.',
        'At the end you add up the points of your cards, your Purrs, your 6-cost Tricks and your goals. If the totals are equal, whoever has more cards in hand and goods on the table, counted together, wins.'],

      ['h', 'A hatos trükkök', 'The 6-cost Tricks'],
      ['p', 'A 6-os árú trükkök pontja nem előre rögzített: a parti végén attól függ, mi van az asztalodon. Képességük is van, tehát közben is segítenek. Az asztalon mindig azt látod, mennyit érnek éppen. Magukat is beleszámolják, ha illik rájuk a szabály.',
        'A 6-cost Trick has no fixed value: at the end of the game it depends on what is on your table. They also have a power, so they help along the way. On the table you always see what they are worth right now. They count themselves too if the rule fits them.'],
      ['ul', [
        ['Macskás néni: 2 pont minden hatos trükkért, 1 minden más trükkért', 'Cat Lady: 2 points per 6-cost Trick, 1 per other Trick'],
        ['Sikátortanács: 2 pont minden sikátori területért, 1 minden más védett területért', 'Alley Council: 2 points per Alley territory, 1 per other defended territory'],
        ['Királyi udvar: 2 pont minden palotai lapért, 1 minden karomért', 'Royal Court: 2 points per Palace card, 1 per Claw'],
        ['Halas céh: 2 pont minden kék területért', 'Fish Guild: 2 points per blue territory'],
        ['Dobozos céh: 2 pont minden barna területért', 'Box Guild: 2 points per brown territory'],
        ['Kertbarátok: 3 pont minden zöld termelőért, 2 minden zöld szunyókálóért', 'Garden Club: 3 points per green producer, 2 per green napping territory'],
        ['Napimádók: 3 pont minden sárga területért, 1 minden más templomi lapért', 'Sun Worshippers: 3 points per yellow territory, 1 per other Temple card'],
        ['Nagy utazás: 1, 3, 6 vagy 10 pont, ha 1, 2, 3 vagy 4 színű területed van', 'Grand Tour: 1, 3, 6 or 10 points for territories in 1, 2, 3 or 4 colours'],
        ['Boldog otthon: 1 pont minden 3 összegyűjtött dorombolásért', 'Happy Home: 1 point per 3 Purrs you collected'],
        ['Felfedezők klubja: 1 pont minden területért, és még 1 minden lapért, amelynek I. fázisú képessége van', 'Explorers\' Club: 1 point per territory, and 1 more per card with a phase I power'],
        ['Sziesztakör: 1 pont minden termelőért és minden más, V. fázisú képességű lapért', 'Siesta Society: 1 point per producer and per other card with a phase V power'],
        ['Éjszakai piac: 1 pont minden evő lapért, és 1 minden lapért, amely az eladást segíti', 'Night Market: 1 point per card that eats, and 1 per card that helps selling'],
      ]],

      ['h', 'Különleges lapok', 'Special cards'],
      ['ul', [
        ['Bájos dorombolás: karom nélkül is megszerezhetsz egy védett területet, ha fizetsz érte. Az ára 1-gyel kevesebb, mint a piros gyűrűs szám, és itt az olcsóbbá tevő lapok is segítenek. Templomi területre nem jó.', 'Charming Purr: you can get a defended territory without Claws by paying for it. It costs 1 less than the number in the red ring, and here cards that make things cheaper do help. It does not work on Temple territories.'],
        ['Hirtelen ugrás: ha az asztalodról eldobod, egyetlen elfoglaláshoz +3 karmot ad.', 'Surprise Pounce: toss it from your table for +3 Claws for a single claim.'],
        ['Dobozálca: ha az asztalodról eldobod, ingyen lerakhatsz egy sima területet, bármennyibe kerül. Sárgára és védettre nem jó.', 'Cardboard Disguise: toss it from your table to place a plain territory for free, whatever it costs. It does not work on yellow or defended ones.'],
        ['Jósnő: a IV. fázisban megtippelsz egy árat 1 és 7 között, és felfordul a pakli felső lapja. Ha eltaláltad az árát, a tiéd.', 'Fortune Teller: in phase IV you guess a cost from 1 to 7 and the top card of the deck is turned over. If you guessed its cost, it is yours.'],
        ['Szundibajnokok: 2 lapot húzol, ha a Szundinál több árut termeltél, mint a gép.', 'Champion Nappers: draw 2 cards if you made more goods in the Nap than the computer.'],
        ['Piknik: a IV. fázisban legfeljebb 2 lapot eldobhatsz a kezedből, darabonként 1 pontért. A Lakoma ezt is duplázza.', 'Picnic: in phase IV you may discard up to 2 cards from your hand for 1 point each. Feast doubles this too.'],
        ['Bolhapiac: akkor is eladsz egy árut, ha nem te választottad a Vásárt, de csak az alapáron.', 'Flea Market: you sell a good even if you did not choose Barter, but only at its base price.'],
        ['Virágláda, Mentacserepek és Kertbarátok: minden Szundinál felébreszt egy zöld szunyókálót. A Hosszú szundi bármilyen színűt.', 'Window Box, Herb Pots and Garden Club: wake a green napping territory at every Nap. Long Nap wakes one of any colour.'],
      ]],

      ['h', 'Célok', 'Goals'],
      ['p', 'Minden partiban öt véletlen cél van, a képernyő tetején látod őket. Koppints rájuk, és elolvashatod, mi kell hozzájuk, és ki hol tart. Az arany a tiéd, a piros a gépé. Az új parti ablakában kikapcsolhatod őket.',
        'Every game has five random goals, shown at the top of the screen. Tap them to read what they need and how far each of you is. Gold ones are yours, red ones belong to the computer. You can turn them off when you start a new game.'],
      ['p', 'Három cél azé, aki előbb eléri: 3 pontot ér, és utána már nem lehet elveszíteni. Ha ugyanabban a fázisban éritek el, mindketten megkapjátok. Ezek lehetnek:',
        'Three goals go to whoever reaches them first: they are worth 3 points and cannot be lost afterwards. If you both reach one in the same phase, both of you get it. They can be:'],
      ['ul', [
        ['Teli kamra: 3 különböző színű terület', 'Full Pantry: territories in 3 colours'],
        ['Nagy tervek: egy hatos trükk az asztalon', 'Big Plans: a 6-cost Trick on the table'],
        ['Csupa karom: 6 karom', 'Fully Armed: 6 Claws'],
        ['Hangos dorombolás: 5 összegyűjtött dorombolás', 'Loud Purring: 5 Purrs collected'],
        ['Készletező: egyszerre 3 áru az asztalodon', 'Stocked Up: 3 goods on your table at once'],
        ['Okos macska: mind az öt fázisban van képességed (a termelő az V. fázisnak számít)', 'Clever Cat: a power in all five phases (a producer counts for phase V)'],
        ['Mutatványos: 4 trükk', 'Show-off: 4 Tricks'],
        ['Úri élet: 2 olyan lap, amelynek az ára legalább 5', 'Fine Living: 2 cards that cost 5 or more'],
        ['Szundiklub: 2 szunyókáló terület', 'Nap Club: 2 napping territories'],
        ['Helyi hősök: összesen 3 sikátori, palotai vagy templomi lap', 'Local Heroes: 3 Alley, Palace or Temple cards in total'],
        ['Telt ház: 8 lap az asztalon', 'Full House: 8 cards on the table'],
      ]],
      ['p', 'Két cél azé, aki a parti végén vezet benne: 5 pont, holtversenynél mindketten 3-at kaptok. Ezeket az utolsó pillanatig el lehet venni egymástól, és a megadott minimum alatt senki nem kapja meg. Ezek lehetnek:',
        'Two goals go to whoever leads at the end of the game: 5 points, or 3 each if you are tied. You can take these from each other until the last moment, and nobody gets one below its minimum. They can be:'],
      ['ul', [
        ['Legvadabb banda: a legtöbb karom (legalább 4)', 'Fiercest Gang: most Claws (at least 4)'],
        ['Trükkmester: a legtöbb trükk (legalább 3)', 'Best Trickster: most Tricks (at least 3)'],
        ['Legszorgosabb: a legtöbb termelő terület (legalább 3)', 'Hardest Worker: most producers (at least 3)'],
        ['Legnagyobb birtok: a legtöbb terület (legalább 5)', 'Largest Territory: most territories (at least 5)'],
        ['Leghangosabb: a legtöbb dorombolás (legalább 6)', 'Loudest Purr: most Purrs (at least 6)'],
        ['Leghíresebb: a legtöbb sikátori, palotai és templomi lap együtt (legalább 3)', 'Most Famous: most Alley, Palace and Temple cards together (at least 3)'],
      ]],

      ['h', 'Néhány tanács', 'A few tips'],
      ['ul', [
        ['Az elején a lap a legfontosabb. Egy szunyókáló terület és utána egy Vásár gyorsan megtölti a kezedet.', 'Cards matter most at the start. A napping territory followed by a Barter fills your hand quickly.'],
        ['Nézd, mire készül a gép. Ha tele van áruval, valószínűleg Vásár vagy Lakoma jön, így azt neked nem kell választanod.', 'Watch what the computer is up to. If it is full of goods, Barter or Feast is probably coming, so you do not need to choose it yourself.'],
        ['Ne akarj mindent egyszerre: vagy sok karom és védett terület, vagy termelés és evés, vagy sok trükk. A kezdő terület és az első hatos trükk jó irányt ad.', 'Do not try to do everything: go for Claws and defended territories, or goods and eating, or many Tricks. Your start territory and your first 6-cost Trick point the way.'],
        ['Ha vezetsz, siettesd a végét: a tizenkettedik lap lezárja a partit.', 'If you are ahead, hurry the end: the twelfth card closes the game.'],
      ]],

      ['h', 'Kezelés', 'Controls'],
      ['ul', [
        ['Bármelyik lapot hosszan nyomva nagyban látod, alatta szöveggel is kiírva, mit csinál.', 'Hold any card to see it large, with its powers written out below.'],
        ['A kérdőjel gombbal a jelek magyarázatát nyitod meg, és onnan ide, a szabályokhoz is eljutsz.', 'The question mark button opens the list of symbols, and from there you can get back to these rules.'],
        ['A játék nevére koppintva látod, mi történt az utolsó körökben, és új partit is ott kezdhetsz.', 'Tap the name of the game to see what happened in the last rounds and to start a new game.'],
        ['A parti magától mentődik, bármikor kiléphetsz belőle.', 'The game is saved by itself; you can leave it at any time.'],
      ]],
    ],
  },
];

const pick = (hu, en) => (getLang() === 'en' ? en : hu);

function levelList(id) {
  return h('ul', { class: 'levels' }, LEVELS.map(([level, name]) => {
    const about = id === 'chess' ? pick(...CHESS_LEVELS[level]) : t(GAME_INFO[id].levels[level].about);
    return h('li', null, h('b', null, name), ' – ', about);
  }));
}

function block(id, [kind, a, b]) {
  if (kind === 'h') return h('h3', null, pick(a, b));
  if (kind === 'p') return h('p', null, pick(a, b));
  if (kind === 'ul') return h('ul', null, a.map(([hu, en]) => h('li', null, pick(hu, en))));
  return levelList(id);
}

function titleOf(section) {
  if (section.title) return pick(...section.title);
  return section.id === 'chess' ? t('Sakk') : t(GAME_INFO[section.id].name);
}

// A képernyő. `open` annak a játéknak a neve, amelyikből a játékos idejött: az a rész nyitva jelenik meg.
export function rulesScreen(ctx, open) {
  const known = open === 'chess' || open === 'gems' || open === 'cats' || GAMES.includes(open);
  const parts = SECTIONS.map((section) => {
    const el = h('details', { class: 'rule' },
      h('summary', null, titleOf(section)),
      h('div', { class: 'rule-body' }, section.blocks.map((b) => block(section.id, b))));
    el.open = known ? section.id === open : section.id === 'basics';
    return el;
  });
  const screen = page(ctx, 'Szabályok', parts);
  if (known) {
    const target = parts[SECTIONS.findIndex((x) => x.id === open)];
    setTimeout(() => { if (screen.isConnected) target.scrollIntoView({ block: 'start' }); }, 0);
  }
  return screen;
}
