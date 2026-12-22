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
      ['h', 'Cél', 'Goal'],
      ['p', 'Gyűjts több pontot a gépnél: a lerakott lapok, a dorombolások (Purrs), a hatos trükkök (Tricks) és a célok (Goals) adják. A parti annak a körnek a végén ér véget, amelyikben valakinek 12 lapja lesz az asztalon, vagy elfogynak a dorombolások.',
        'Score more than the computer with the cards you place, your Purrs, your 6-cost Tricks and the goals. The game ends after the round in which someone has 12 cards on the table or the Purrs run out.'],
      ['h', 'Egy kör', 'A round'],
      ['p', 'Mindketten titokban akciót választotok (alapból kettőt). Csak a választott fázisok történnek meg, de azok mindkettőtöknek; a bónuszt csak az kapja, aki választotta.',
        'Both of you secretly choose actions (two by default). Only the chosen phases happen, but they happen for both; only the one who chose gets the bonus.'],
      ['ul', [
        ['I Prowl: megnézel 2 lapot, 1-et megtartasz. Bónusz: +5 megnézett lap, vagy +1 megnézett és +1 megtartott.', 'I Prowl: look at 2 cards, keep 1. Bonus: look at 5 more, or look at 1 and keep 1 more.'],
        ['II Learn: leraksz egy trükköt, az árát kézből eldobott lapokkal fizeted. Bónusz: 1-gyel olcsóbb.', 'II Learn: place a Trick, paying with cards from your hand. Bonus: costs 1 less.'],
        ['III Claim: leraksz egy területet. A piros gyűrűs területhez ennyi karom (Claws) kell, fizetni nem kell érte. Bónusz: utána húzol egy lapot.', 'III Claim: place a territory. A red ring means you need that many Claws and pay nothing. Bonus: draw a card afterwards.'],
        ['IV Barter és Feast: az árukat a lapjaid pontra és lapra váltják. A Barter előtte elad egy árut lapokért, a Feast megduplázza a pontokat.', 'IV Barter and Feast: your cards turn goods into Purrs and cards. Barter first sells one good for cards, Feast doubles the Purrs.'],
        ['V Nap: minden termelő terület kap egy árut. Bónusz: egy szunyókáló (csíkos aljú) terület is.', 'V Nap: every producing territory gets a good. Bonus: so does one napping territory (striped edge).'],
      ]],
      ['h', 'Hatos trükkök és különleges lapok', '6-cost Tricks and special cards'],
      ['ul', [
        ['A 6-os árú trükkök a parti végén adnak pontot, mindegyik másért. A szabály a nagyított lapra van írva, az asztalon pedig azt látod, mennyit ér most.', '6-cost Tricks score at the end of the game, each for something different. The rule is printed on the enlarged card; on the table you see what it is worth now.'],
        ['Charming Purr: karom helyett lapokkal is fizethetsz egy piros gyűrűs területért. Surprise Pounce: eldobva +3 karom. Cardboard Disguise: eldobva ingyen terület.', 'Charming Purr: pay cards instead of Claws for a red-ring territory. Surprise Pounce: toss it for +3 Claws. Cardboard Disguise: toss it for a free territory.'],
        ['Fortune Teller: tippelj meg egy árat 1 és 7 között. Ha a pakli felső lapja annyiba kerül, a tiéd.', 'Fortune Teller: guess a cost from 1 to 7. If the top card of the deck costs that much, it is yours.'],
        ['Champion Nappers: 2 lapot húzol, ha több árut termeltél, mint a gép.', 'Champion Nappers: draw 2 cards if you made more goods than the computer.'],
      ]],
      ['h', 'Célok', 'Goals'],
      ['ul', [
        ['Minden partiban öt cél van a képernyő tetején. Koppints rájuk a leírásukért; az új parti ablakában kikapcsolhatók.', 'Every game has five goals at the top of the screen. Tap them to read what they are; you can turn them off when you start a new game.'],
        ['Három célt elsőként kell elérni: 3 pontot ér. Ha ugyanabban a fázisban éritek el, mindketten megkapjátok.', 'Three goals go to whoever reaches them first, for 3 points. If you both reach one in the same phase, both of you score it.'],
        ['Két célnál az számít, kinek van a legtöbb a parti végén: 5 pont, holtversenynél 3-3.', 'Two goals go to whoever has the most at the end of the game: 5 points, or 3 each if tied.'],
      ]],
      ['h', 'Kezelés', 'Controls'],
      ['ul', [
        ['Bármelyik lapot hosszan nyomva nagyban és szöveggel is elolvashatod.', 'Hold any card to read it in large, with text.'],
        ['Két akciónál a Learn vagy a Claim kétszer is választható: koppints rá újra.', 'With two actions you can choose Learn or Claim twice: tap it again.'],
        ['A játék nevére koppintva látod, mi történt az utolsó körökben, és új partit is ott kezdhetsz.', 'Tap the name of the game to see what happened in the last rounds and to start a new game.'],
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
