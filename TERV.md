# Pasziánsz PWA – terv

Állapot: 2026-12-21, az 1–9. mérföldkő kész és a gépen kipróbálva: app váza, közös kártyamotor, mind az öt pasziánsz (Klondike, Spider, FreeCell, Piramis, TriPeaks), nehézségi fokozatok, nyelvválasztó (magyar / angol) a sakk (gép ellen három szinten, vagy ketten egy telefonon) és a Szabályok képernyő. Az app 2026-12-21-én felkerült a GitHubra, és él a https://dolhescuherman.github.io/spider/ címen (0.7.0). Következik: telepítés és kipróbálás a két telefonon. A GitHubra a legvégén töltjük fel, telefonon akkor próbáljuk ki.

## 1. Cél

Telepíthető webalkalmazás (PWA) saját használatra, Androidra és iPhone-ra, bolt nélkül.

Cím: `https://dolhescuherman.github.io/spider/` (GitHub Pages, a GitHub saját címe).

Öt játék: Klondike, Spider, FreeCell, Piramis, TriPeaks.

Alapelv: önálló projekt, minden saját. Saját tároló, saját feltöltés, saját védelem; más projekt kódja, adata vagy belépése nem kerül bele.

## 2. Technikai döntések

| Kérdés | Döntés | Miért |
|---|---|---|
| Nyelv | sima HTML + CSS + JavaScript, keretrendszer nélkül | nincs fordítási lépés, nincs mit frissítgetni, kicsi és gyors |
| Kártyák | CSS-sel és SVG-vel rajzolva, képfájlok nélkül | kicsi méret, minden kijelzőn éles |
| Adattárolás | a telefon böngészőjében (localStorage) | nem kell szerver és bejelentkezés |
| Offline | service worker gyorsítótárazza az egész appot | első megnyitás után net nélkül is megy |
| Frissítés | verziószám a service workerben | feltöltés után a telefon magától frissít |
| Útvonalak | minden hivatkozás relatív | az app a cím `/spider/` almappájából fut |
| Tájolás | álló az alap, fekvő is működik | a Spider 10 oszlopa fekvőben kényelmesebb |
| Felület nyelve | magyar és angol, a Beállításokban váltható | a szövegek a kódban magyarul állnak, az angol megfelelőjük egy szótárfájlban van |

## 3. Fájlszerkezet

```
index.html              az egyetlen oldal
manifest.webmanifest    név, ikon, színek a telepítéshez
sw.js                   offline működés és frissítés
css/style.css           menük, témák
css/game.css            asztal, lapok
js/app.js               képernyők közti váltás, főmenü
js/store.js             mentés, beállítások, statisztika
js/i18n.js              nyelvek: az angol szövegek szótára
js/catalog.js           játékok listája, nehézségi fokozatok
js/screens.js           főmenü, beállítások, statisztika
js/play.js              játékképernyő
js/rules.js             Szabályok képernyő (magyar és angol szöveg)
js/cards.js             pakli, keverés, lap kirajzolása
js/board.js             húzás ujjal, koppintás, animáció, visszavonás
js/games/klondike.js
js/games/spider.js
js/games/freecell.js
js/games/pyramid.js
js/games/tripeaks.js
css/chess.css           sakktábla, bábuk
js/chess/engine.js      sakkszabályok: lépések, matt, döntetlen
js/chess/ai.js          gépi ellenfél (saját kód)
js/chess/worker.js      a gép külön szálon gondolkodik
js/chess/pieces.js      a bábuk saját rajzai
js/chess/screen.js      a sakk képernyője
icons/                  192 és 512 px ikon, iPhone ikon
```

## 4. Képernyők

1. **Főmenü** – mind a hét játék csempéje (öt pasziánsz, Sakk, Ékkövek), bármelyik kedvencnek jelölhető, és a kedvencek állnak elöl; mindegyiken „Folytatás”, ha van félbehagyott parti.
2. **Játékasztal** – felül a játék neve és a fokozat, idő, lépésszám, pontszám, és egy „?” gomb az adott játék szabályaihoz; alul Új játék (itt választható a fokozat is), Visszavonás, Tipp.
3. **Beállítások** – lásd 6. pont.
4. **Statisztika és rekordok** – játékonként és fokozatonként, a rekordok mellett a napjukkal.
5. **Szabályok** – a főmenüből és a játékokból is nyílik: kezelés, az öt pasziánsz és a sakk rövid leírása (cél, lépések, fokozatok, pontok), magyarul és angolul.

## 5. Játékok és változataik

| Játék | Különlegesség | Nyerés |
|---|---|---|
| Klondike | talon, hét oszlop | mind a 4 szín felrakva Ásztól Királyig |
| Spider | két pakli, tíz oszlop | 8 teljes sorozat Királytól Ászig |
| FreeCell | számozott leosztás, újrajátszható | mind a 4 szín felrakva |
| Piramis | koppintással vagy húzással párosítható | a piramis összes lapja leszedve (13-at adó párok) |
| TriPeaks | egymás utáni lapok egyre többet érnek | mindhárom csúcs leszedve |

Közös minden játékban:
- lap mozgatása húzással **és** koppintással (a lap magától a jó helyre megy)
- korlátlan visszavonás
- tipp (megmutat egy lehetséges lépést)
- automatikus befejezés, ha már csak felrakni kell
- automatikus mentés minden lépés után
- jelzés, ha nincs több lépés

### Nehézségi fokozatok

Minden játékban három fokozat választható. A fokozat a játék indításakor és a beállításokban is átállítható; a statisztika és a rekordok fokozatonként külön számolódnak, hogy a könnyű és a nehéz partik ne keveredjenek.

| Játék | Könnyű | Közepes | Nehéz |
|---|---|---|---|
| Klondike | 1 lapos húzás | 3 lapos húzás | 3 lapos húzás, a talon csak 3-szor megy végig |
| Spider | 1 szín | 2 szín | 4 szín |
| FreeCell | 4 szabad cella | 3 szabad cella | 2 szabad cella |
| Piramis | a talon 3-szor megy végig | 2-szer | 1-szer |
| TriPeaks | az Ász és a Király szomszédok | nem szomszédok | nem szomszédok, és a talon 5 lappal rövidebb |

### Sakk (bővítés az öt pasziánsz után)

A főmenü kap egy külön „Sakk” csempét; az app ugyanaz marad (egy telepítés, egy cím, ugyanazok a beállítások).

Mit tud:
- **Ember a gép ellen**, három erősségi szinttel (Könnyű, Közepes, Nehéz), világossal vagy sötéttel.
- **Két játékos egy telefonon**: felváltva lépnek, a tábla kérésre megfordul a soron lévő felé.
- **Teljes szabályok:** sáncolás, menet közbeni ütés (en passant), gyalogátváltozás választással, sakk, matt, patt, döntetlen (háromszori ismétlés, 50 lépés, kevés bábu).
- **Lépés:** koppintás a bábura, majd a célmezőre (a szabályos lépések megjelölve), vagy húzással.
- Visszavonás, tipp, az utolsó lépés kiemelése, lépéslista, feladás, automatikus mentés.
- Statisztika szintenként: győzelem, döntetlen, vereség.

Hogyan készül:
- A gépi ellenfél **saját kód** (lépéskeresés előre számolással és állásértékeléssel), külső sakkmotor nélkül, hogy a „minden saját, külső kód nélkül” szabály megmaradjon.
- A gép a háttérben gondolkodik (Web Worker), így a felület közben nem akad; lépésenként legfeljebb pár másodperc.
- A bábuk saját rajzolt ábrák (SVG), a tábla színe az asztal színéhez igazodik.
- Minden a telefonon fut, net nélkül is.

Amire számítani lehet: a Nehéz szint egy jó klubjátékos szintjét célozza, nem versenymotor erejű. Kezdő és hobbijátékos ellen bőven elég.

Ami nem lesz benne: játék másik telefon ellen (ahhoz szerver kellene), sakkóra és feladványok az első változatban nincsenek.

### Ékkövek (hármas-egyezős játék, 0.8.0)

A főmenü utolsó csempéje. Saját név, saját rajzolt kövek, saját pályák – a műfaj szabályai közösek, más játékból semmi nincs átvéve.

Mit tud:
- **30 pálya**, sorban nyílnak meg; a régiek bármikor újrajátszhatók. Pályánként 1–3 csillag a pontszám alapján.
- **Háromféle cél:** pontszám, adott színű kövek gyűjtése, jég feltörése (vékony és vastag jég). Minden pályán megszabott lépéskeret.
- **Különleges kövek:** négy egy sorban = villám (sor vagy oszlop), L vagy T alak = bomba, öt egy sorban = prizma (egy szín összes köve). Két különleges kő egymással is megcserélhető, nagyobb hatással.
- Húzás vagy koppintás, tipp, keverés, ha nincs lépés; a megmaradt lépések a végén jutalompontot adnak.
- A félbehagyott pálya elmentődik; a csillagok és a legjobb pontszámok a telefonon maradnak.

Hogyan készül:
- A szabálymotor (`js/gems/engine.js`) külön áll a képernyőtől, és a véletlene magból számolt: ugyanaz az állás ugyanúgy folytatódik mentés után is.
- A pályák lépéskeretét és csillaghatárait **gépi játékos** lőtte be: pályánként több száz lejátszott játszmából, úgy, hogy egy figyelmes játékos az első pályákon szinte mindig, az utolsókon nagyjából minden második próbálkozásra jusson át. Ez kiindulás – valódi játék után érdemes finomítani.

**Bővítés haladó játékosoknak (0.9.0): 60 pálya, öt akadály.** A versenytársak (Candy Crush, Royal Match) vizsgálata alapján: a nehézség ott sem a több akadályból jön, hanem a régi és új akadályok keveréséből és a több rétegből; az újdonságokat lépcsőzetesen vezetik be; a nehéz pályák rövidebbek; a gyakorlott játékost a tervezés köti le, a puszta szerencse elriasztja.
- **Láda** (1–3 réteg): a mellette létrejövő egyezés vagy különleges kő töri; alá oldalról csúsznak be a kövek.
- **Lánc**: a láncra vert kő nem mozdul és nem esik; egyezés szakítja le róla.
- **Moha**: lépésenként terjed, ha abban a lépésben nem irtottak belőle.
- **Időzített kő**: lépésenként visszaszámol; nullánál vége a pályának.
- **Kulcs**: semmivel nem egyezik, a tábla aljára kell juttatni. A kulcsok kezdéstől a táblán vannak (ha lépésenként érkeztek, túl sok múlt a szerencsén).
- **Összetett célok**: egy pályán több cél is lehet, mind kell. A szándékosan nehéz pályákat piros pont jelöli.
- 31–40: az akadályok egyenként, magyarázattal; 41–50: keverve; 51–60: szűk lépéskerettel. A belövő gépi játékos átjutása a 31. pályán kb. 90%, a 60.-on kb. 30%.
- Amit a versenytársakból szándékosan **nem** vettünk át: életek, várakozás, megvehető segítségek, reklám.

**Végtelen mód (0.10.0).** A 60. pálya után a pályákat a gép gyártja, így sosem fogynak el.
- **Terv:** a pálya számából mindig ugyanaz a tábla áll elő (méret, alak, 1–4 féle akadály tükrös mintákban, 1–3 cél).
- **Bemérés (0.15.0-tól):** egy gépi játékos 24 kezdőállást próbál ki, majd a használhatókat 5-féle más utánpótlással újra lejátssza. A lépéskeretet csak ezek az ellenőrző játszmák adják. Előtte (30 játszma) a pályák átlagosan 8 százalékponttal könnyebbek voltak a tervezettnél; 40 pályán mérve most a cél 53,2%, a mért arány 53,6%. A korábban elkészült pályák nem változnak, a 60 kézi pálya sem. Ami túl könnyű, túl hosszú vagy megnyerhetetlen, kiesik, és jön a következő változat.
- **Ellenőrzött kezdőállás:** a játékos csak olyan kezdőállást kap, amelyből a gép a lépéskereten belül nyert.
- **Okosabb tipp (0.15.0):** a tipp számol a táblán maradó különleges kövekkel, és minden lépést 12-féle utánpótlással próbál ki. Hat nehéz kézi pályán a régi tippet követve a partik kb. 54%-a, az újat követve kb. 80%-a nyerhető. A pályákat továbbra is a régi, egyszerűbb gépi játékos méri be, így a nehézség nem függ a tipptől.
- **Ritmus:** tízes körök – a kör közepén nehéz, a végén nagyon nehéz pálya, utánuk egy könnyebb.
- **Igazodó nehézség:** ha a játékos sorra elsőre nyer, a következő pályák lépéskerete szűkül; ha sokszor elakad, enged. Nyíltan, a szabályoknál leírva; a már elkészült pályán nem változtat (nincs ajándék győzelem).
- **Háttérgyártás:** a következő pálya külön szálon készül, amíg az előzőt játsszák; ha a telefon ezt nem tudja, a fő szálon, haladásjelzővel.
- A legyártott pályák adatai a telefonon tárolódnak (a legutóbbi 240).
- A megtartási sor (végtelen mód, sorozat és napi pálya, segítségek, új alapforma) ezzel elkészült.

**Új alapforma: 2×2-es négyzet és az üstökös (0.13.0).**
- Négy egyforma kő négyzetben is egyezés, és **üstököst** hagy maga után (saját név, saját rajz: fehér négyágú csillag csóvával a kövön).
- Az üstökös, amikor elsül, egy mezőt talál el ott, ahol a legtöbbet segít. Sorrend: lejáróban lévő időzített kő; ami a pálya céljához kell (jég, láda, moha, a kulcs alatti mező, gyűjtendő szín); más akadály; különleges kő; bármely kő.
- Cserék: üstökös + villám vagy bomba → az üstökös elviszi, és a célpontnál sül el; két üstökös → három célpont; prizma + üstökös → a szín minden köve üstökös lesz.
- Mivel a négyzet könnyíti a játékot, **mind a 60 kézi pálya lépéskerete és csillaghatárai újra lettek mérve** úgy, hogy a gépi játékos nyerési aránya pályánként ugyanannyi maradjon, mint előtte. A végtelen mód és a napi pálya gyártása új változatszámot kapott (GEN 2): a pályák alakja ugyanaz, a lépéskeretük újramérődik.
- Ellenőrzés: a 60 pályát független partikkal újra lejátszotta a gép; 53 pályán egyezett az arány, a 7 bizonytalant háromszoros mintával újramértük, ebből négyen (26., 42., 46., 55.) 1–4 lépést igazítottunk. Az első pályák bő lépéskerete megmaradt. A nehézség gépi mérés, valódi játékossal nincs kipróbálva.
- A frissítés előtt félbehagyott játék a régi szabályokkal (négyzet nélkül, a régi lépéskerettel) fejezhető be; a vissza nem tölthető régi mentés nem számít vesztésnek.

**Megszerezhető segítségek (0.12.0).**
- Három segítség a tábla alatti gombokon, egyik sem fogyaszt lépést: **kalapács** (egy mezőt üt: követ eltüntet, ládáról egy réteget vesz le, mohát irt, láncot szakít; kulcsra nem megy), **keverés** (a szabad kövek új helyre kerülnek), **+3 lépés** (bármikor kérhető, és a játék magától felajánlja, ha elfogynak a lépések; pályánként legfeljebb háromszor).
- **Szerzés csak játékkal:** 12 csillagonként csillagláda egy segítséggel (sorban kalapács, keverés, +3 lépés), és a napi pálya aznapi első megnyerése is ad egyet. Mindenki 1–1 darabbal indul. Pénzért nem kapható, várni nem kell rá.
- A vesztés csak akkor számít, ha a játékos a felajánlott +3 lépést nem kéri. A próbálkozás egy segítség használatával is elkezdődik.
- Ha egy pályán félbemarad egy próbálkozás, és a játékos másik pályán lép, a félbehagyott vesztésként zárul le.

**Győzelmi sorozat, napi pálya, próbálkozások (0.11.0).**
- **Próbálkozások mérése:** a telefon pályánként számolja a próbálkozásokat és a nyeréseket (a pálya kezdőablakában látszik). Egy próbálkozás az első lépéssel kezdődik; ha a játékos utána kilép és újrakezdi, az vesztés.
- **Győzelmi sorozat:** minden megnyert új pálya növeli, egy elvesztett vagy feladott új pálya nullázza. Jutalom a következő új pályán: 1 után villám, 2 után bomba is, 3-tól prizma is. Az újrajátszás nem számít.
- **Napi pálya** (a 40. pálya után): a dátumból gyártott pálya, aznap mindenkinek ugyanaz; hétfőn könnyebb, szerdán és szombaton nehéz, vasárnap nagyon nehéz. Saját, napokban mért sorozata van.
- A pályaválasztó tetején állandó sáv mutatja a napi pályát és a sorozatot.
- Valódi Candy Crush-adat mérceként (2014-es minta, 15 pálya): a nyerési arány próbálkozásonként 62% és 4% között mozog, öt pálya 10% alatti. A mi legnehezebb pályáink ennél jóval engedékenyebbek; a saját próbálkozás-adatokból később lehet szigorítani.

## 6. Beállítások

- játékos neve
- nyelv: magyar vagy angol (az egész app átvált, a telefon nyelvétől függetlenül)
- kedvenc játékok megjelölése
- asztal színe (zöld, kék, bordó, sötét)
- kártyahátlap (4 féle)
- lapméret / nagy számok a jobb olvashatóságért
- balkezes elrendezés (a talon a másik oldalra kerül)
- animáció sebessége, hang be/ki, rezgés be/ki (rezgés csak Androidon)
- időmérő és pontszám mutatása
- nehézségi fokozat játékonként (Könnyű, Közepes, Nehéz)
- adatok mentése fájlba és visszatöltése
- statisztika törlése

### Kinézet (0.14.0): játékasztal

A felület egy játékasztal: diófa, filc, elefántcsont és sárgaréz. Három új irányból (Kártyalap, Játékasztal, Plakát) a felhasználó választotta. A rendszer a `css/style.css` elején, változókban él; a többi stíluslap ebből építkezik.

- **Fa = megnyomható:** a gombok, játékcsempék és pályalapkák fából vannak, kiemelkednek (`--up`), lenyomva besüllyednek (`--in`). Ami csak mutat valamit (számlálók, beállítások doboza, választósáv), az a filcbe süllyed.
- **Sárgaréz = a fő művelet:** képernyőnként és ablakonként egy ilyen gomb van. A kiválasztott elem, az eredmény és az értesítés elefántcsont. A törlés vörös fa, a „Mégse” csak körvonal.
- **Asztalszín:** a filc követi a beállítást (zöld, kék, bordó, sötét), a fa mindegyiken ugyanaz. Az Ékkövekben a filc helyén sötét lila bársony van.
- **Ablak:** filccel bélelt tálca fa keretben. A keret maga a szegély, külön elem nem kell hozzá. Fekvő nézetben szélesebb, a gombjai egy sorban állnak, így görgetés nélkül kifér.
- **Alsó gombsor:** az asztal fa pereme.
- **Ékkövek:** a tábla bársonnyal bélelt ékszerdoboz, minden kőnek saját mélyedése van. A „Szép!”, „Remek!”, „Pálya teljesítve!” feliratok doboz nélküli arany betűk sötét kontúrral (a felhasználó kérése).
- **Méretek:** a gomb 48 képpont magas (az ablak fő gombja 54, fekvő nézetben a gombsor 44–46). A „?” gomb 38, de 46-os területen érinthető.
- **Kontraszt:** a szövegek a saját helyükön legalább 4,5-szeresek (fán 6,8, sárgarézen 6,8, filcen 5,5 a leggyengébb érték).
- Betűtípus: Optima (iPhone), Candara (Windows), Noto Sans vagy a rendszer betűje (Android); külső betűtípus nincs. A kártyalapok számai a sima rendszerbetűvel maradtak.
- Ellenőrizve a gépen 393×852 és 852×393 méretben. Valódi telefonon még nincs kipróbálva.
- **iPhone, telepített app (0.14.1):** friss iOS-en a rendszer homályos sávja kb. 28 képponttal az állapotsor alá lóg (WebKit 301994), ezért a fejléc 30 képponttal lejjebb kezdődik (0.14.2; a mérték a felhasználó iPhone-képéről van). Az alsó fa perem csak a rendszer sávjáig ér, a főmenü tömörebb, így görgetés nélkül kifér. A gépen utánzott szélekkel ellenőrizve; valódi iPhone-on még nem.

## 7. Tárolt adatok (csak a telefonon)

- beállítások és név
- kedvencek: megjelölt kedvenc játékok (a főmenüben elöl jelennek meg), és a legutóbb játszott játék
- játékonként egy félbehagyott parti teljes állása
- pontok: az aktuális parti pontszáma, és játékonként a legjobb pontszám
- rekordok játékonként: legjobb idő, legkevesebb lépés, leghosszabb nyerő sorozat (dátummal)
- statisztika játékonként: játszott és nyert partik, nyerési arány, jelenlegi sorozat

A szerver csak a játék fájljait adja ki, az adatok a telefonon keletkeznek és ott is maradnak.

Meddig marad meg: nincs lejárat. Az adatok addig élnek, amíg az app telepítve van; az app tartós tárolást kér a telefontól, hogy helyhiány esetén se törlődjenek. Elvesznek, ha az appot eltávolítják, ha törlik a böngésző/webhely adatait, vagy gyári visszaállításnál. Az app frissítése nem érinti őket.

Az adatok a címhez kötődnek: ha a cím megváltozna, a telefon új appnak látná, üres adatokkal. Ezért a cím végleges.

Minden telefonnak saját pontjai és rekordjai vannak, a kettő nem látja egymásét. Közös ranglista nincs (ahhoz szerver kellene).

## 8. Mérföldkövek

| # | Mit | Mikor kész |
|---|---|---|
| 1 | App váza: főmenü, kinézet, telepíthetőség, offline | a főmenü megnyílik a gépen, és a böngésző telepíthetőnek látja |
| 2 | Közös motor: lapok, húzás, visszavonás, mentés | egy próbaasztalon lapot lehet húzni és visszavonni |
| 3 | **Klondike** | végigjátszható, menthető, nyerés után statisztika íródik |
| 4 | Spider és FreeCell | mindkettő végigjátszható |
| 5 | Piramis és TriPeaks | mindkettő végigjátszható |
| 6 | Nehézségi fokozatok mind az öt pasziánszban, nyelvválasztó (magyar / angol) | fokozat választható, a statisztika fokozatonként külön számol; minden képernyő angolul is megjelenik |
| 7 | Beállítások, statisztika, szabályok véglegesítése — **kész** | minden beállítás hat, minden képernyő kész |
| 8 | Sakk: tábla, szabályok, két játékos egy telefonon — **kész** | egy teljes parti szabályosan végigjátszható, mattal és döntetlennel |
| 9 | Sakk: gépi ellenfél három szinttel — **kész** | a gép mindhárom szinten szabályosan és pár másodpercen belül lép |
| 10 | Feltöltés a GitHubra (csak itt, a végén) — **kész**; telepítés a két telefonra, lapméret és húzás kipróbálása — hátravan | mindkét telefonon ikonról indul és net nélkül is megy |
| 11 | Ékkövek: hármas-egyezős játék 30 pályával — **kész, fent van (0.8.0)** | a 30 pálya végigjátszható, menthető, magyarul és angolul is megjelenik |
| 12 | Ékkövek bővítése: öt akadály, összetett célok, 60 pálya — **kész, fent van (0.9.0)** | mind a 60 pálya végigjátszható; a régi mentések és eredmények megmaradnak |
| 13 | Ékkövek végtelen módja: gyártott, előre lejátszott pályák a 60. után — **kész, fent van (0.10.0)** | a 60. után mindig van következő pálya; a nehézség igazodik a játékoshoz |
| 14 | Ékkövek: győzelmi sorozat, napi pálya, próbálkozások mérése — **kész, fent van (0.11.0)** | a sorozat és a napi pálya a pályaválasztó tetején látszik; a jutalomkövek megjelennek az új pályán |
| 15 | Ékkövek: megszerezhető segítségek (kalapács, keverés, +3 lépés) — **kész, fent van (0.12.0)** | a három gomb a tábla alatt működik; csillagládából és a napi pályából lehet szerezni |
| 16 | Ékkövek: 2×2-es egyezés és üstökös, a pályák újramérésével — **kész, fent van (0.13.0)** | négyzetből üstökös lesz és célba talál; a pályák nyerési aránya nem változott |
| 17 | Új kinézet az egész appban: fa, filc és sárgaréz játékasztal; az Ékkövek ékszerdobozban; a nyitott ablak nem marad ott Vissza gombra — **kész, fent van (0.14.0)** | minden képernyő az új rendszert használja; álló és fekvő nézetben, magyarul és angolul, mind a négy asztalszínnel kifér |
| 18 | Átnézés hibákra az egész appban (0.14.2): mind a hét játék kedvencnek jelölhető; a napi pálya külön mentési helyet kapott; nincs hamis győzelem automata befejezés közben; pontosabb elakadás-jelzés; dupla koppintás-védelem; sakkban a gyalogátváltozás ablaka nem záródik be magától — **kész, fent van (0.14.2)** | minden javítás kipróbálva a gépen; a régi mentések megmaradnak |
| 19 | Hang iPhone-on (0.14.3): minden érintés bekapcsolja a hangkimenetet, erősebb hangok, és beállítás, hogy némított telefonon is szóljon — **kész, fent van (0.14.3)** | valódi iPhone-on hallható |
| 20 | Ékkövek: okosabb tipp és pontosabb pályamérés (0.15.0) — **kész, fent van (0.15.0)** | a gyártott pályák nyerési aránya a tervezett közelében van |
| 21 | Pasziánszok: egy parti csak egyszer számít győzelemnek, akkor is, ha az automatikus felrakás indulásakor ujj van a lapon (0.15.1) — **kész, fent van (0.15.1)** | egy győzelem mind az öt játékban eggyel növeli a sorozatot |
| 22 | Race for the Cats: macskás kártyajáték gép ellen (0.16.0): öt fázis, körönként egy vagy két akció, 102 saját rajzú lap, három erősség, mentés, statisztika, szabályleírás — **kész, fent van (0.16.0)** | 1000 gép–gép partin a lapok, az áruk és a pontok száma végig stimmel; az öt kezdőlap 47–52%-ban nyer |
| 23 | Race for the Cats: a hatos trükkök pontozása a lapon, élő pontérték az asztalon, két új különleges lap (Fortune Teller, Champion Nappers) (0.17.0) — **kész, fent van (0.17.0)** | 2000 gép–gép partin a szabályok végig stimmelnek; a 0.16.0-ban félbehagyott parti folytatható |
| 24 | Race for the Cats: célok – partinként három „elsőként” és két „legtöbb” cél, kikapcsolható (0.18.0) — **kész, fent van (0.18.0)** | 2400 gép–gép partin a szabályok végig stimmelnek; mind a 17 cél elérhető; a korábban félbehagyott parti célok nélkül folytatható |
| 25 | Race for the Cats: teljes szabályleírás példákkal, a játékból is megnyitható (0.18.1) — **kész, fent van (0.18.1)** | mind a 12 hatos trükk és a 17 cél szerepel benne; magyarul és angolul is kifér |
| 26 | Race for the Cats magyarul is: lapnevek, képességek, célok, felület; az app nyelvét követi (0.19.0) — **kész, fent van (0.19.0)** | teljes partik mindkét nyelven hiba nélkül; a magyar nevek kiférnek a kis lapokon |
| 27 | Race for the Cats: jól látszik, melyik területen van áru és melyik üres (0.19.1) — **kész, fent van (0.19.1)** | a jelölés minden vizsgált állásban egyezik a valós áruval; álló és fekvő telefonméretben is |
| 28 | Ékkövek: harmadával gyorsabb esés, ritkább biztató szöveg (0.19.2) — **kész, fent van (0.19.2)** | a szövegek kb. 70%-a marad; végigjátszott pályák hiba nélkül |

## 9. Kipróbálás

- A gépen: a mappából egy kis helyi kiszolgálóval, böngészőben, telefonméretű ablakban.
- Telefonon: a GitHub Pages címéről, mert a telepítéshez HTTPS kell.
- Minden játéknál: végigjátszás, visszavonás, mentés és folytatás, nyerés, elakadás jelzése; álló és fekvő nézetben.

## 10. Biztonság és hozzáférés

Az app csak statikus fájlokból áll: nincs szerveroldali program, nincs adatbázis, nincs bejelentkezés. Emiatt a szokásos támadások (jelszólopás, adatbázis-feltörés, kártékony fájl feltöltése) itt nem értelmezhetők, és nincs honnan adatot ellopni.

| Ki | Mihez fér hozzá | Mit lát |
|---|---|---|
| Bárki, aki ismeri a címet | megnyithatja és játszhat vele | csak magát a játékot; mások nevét, állását, pontjait nem |
| Bárki a GitHubon | a tároló olvasása (ingyenes fiókkal a tároló nyilvános) | a játék kódját; titok és személyes adat nincs benne |
| A játékos a saját telefonján | a saját adataihoz | név, beállítások, mentett parti, pontok, rekordok |
| A GitHub-fiók tulajdonosa | a tároló írása | ő tudja cserélni az appot |

- **Nincs admin felület**, mert nincs mit adminisztrálni. Az appot az tudja módosítani, aki a GitHub-fiókba be tud lépni: ezt kell erős jelszóval és kétlépcsős azonosítással védeni.
- **A tárolóba nem kerül:** jelszó, kulcs, belépési adat, személyes adat, más projekt kódja vagy adata.
- HTTPS-t a GitHub Pages ad, kötelezően.
- Nincs külső szolgáltatás: se hirdetés, se követőkód, se külső betűtípus. Az app semmit nem küld el sehova.
- Szigorú tartalombiztonsági szabály (CSP) az oldalban, hogy csak a saját fájljai futhassanak.
- A keresők elől rejtve (`noindex`).

## 11. Változások kijuttatása

1. A módosítás a gépen, ebben a mappában készül el, és itt ki is próbáljuk.
2. A `sw.js`-ben eggyel nő a verziószám.
3. A változás mentésre kerül (git), és felmegy a GitHub-tárolóba.
4. A GitHub Pages pár perc alatt kiteszi az új változatot a címre.
5. A telefon a következő megnyitáskor, ha van net, észreveszi az új verziót, a háttérben letölti, és megjelenik egy „Új verzió – Frissítés” gomb.
6. A mentett parti, a beállítások, a pontok és a rekordok frissítéskor megmaradnak.

Net nélkül a telefon a régi verzióval megy tovább, amíg újra nem lesz kapcsolat. Minden változás visszakereshető és visszavonható a tároló előzményeiből.

## 12. Üzemeltetés és egyéb kérdések

| Kérdés | Válasz |
|---|---|
| Mibe kerül? | Semmibe. A GitHub Pages ingyenes, nincs előfizetés, nincs fejlesztői fiók, saját tárhely sem kell. |
| Kell karbantartani? | Nem. Nincs szerverprogram, amit frissíteni kellene, és nincs külső függőség, ami elavulhat. |
| Mi van, ha a GitHub nem érhető el? | A már telepített app a telefonokon tovább működik, csak frissíteni és újonnan telepíteni nem lehet. |
| Mi van telefoncserénél? | Az adatok a régi telefonon maradnak; a „Mentés fájlba” és „Visszatöltés” viszi át őket. |
| Milyen telefonokon megy? | Android: Chrome. iPhone: Safari, iOS 16.4 vagy újabb. Táblagépen és számítógépen is működik. |
| iPhone-on mire kell figyelni? | Mindig a Főképernyő ikonjáról indítsd: a Safariban megnyitott változat külön adatokat lát. |
| Személyes adat, GDPR? | Az app nem gyűjt és nem továbbít semmit, a név is csak a telefonon van. Nincs süti, nincs hozzájárulás-kérés. |
| Szerzői jog? | Minden grafika és hang saját készítésű, külső kép, betűtípus vagy kód nélkül. |
| Hibák kezelése? | Ha egy mentett parti sérült, az app új játékot indít, a statisztika megmarad. |
| Korlátok | iPhone-on nincs rezgés. Értesítés, ranglista és több eszköz közti szinkron nincs, ezekhez szerver kellene. |

## 13. Döntések

| Dátum | Döntés |
|---|---|
| 2026-12-21 | PWA lesz, nem bolti app. |
| 2026-12-21 | Öt játék: Klondike, Spider, FreeCell, Piramis, TriPeaks, beállításokkal. |
| 2026-12-21 | Sima HTML + CSS + JavaScript, keretrendszer nélkül. |
| 2026-12-21 | Az adatok a telefonon maradnak, közös ranglista nincs. |
| 2026-12-21 | A cím a GitHub saját címe (GitHub Pages), saját tárhely nem kell. |
| 2026-12-21 | Önálló projekt: más projekt adata nem kerül bele. |
| 2026-12-21 | A GitHubra a legvégén töltjük fel, közbenső feltöltés nincs. |
| 2026-12-21 | Minden játékban lesznek nehézségi fokozatok. |
| 2026-12-21 | A felület sakkal bővül (gép ellen és két játékos egy telefonon). |
| 2026-12-21 | A Beállításokban nyelvválasztó van: az app angolul is elérhető. |

## 14. Nyitott kérdés

- Több játékos egy telefonon: a terv egy névvel számol eszközönként. Ha váltani kell játékosok között, azt külön be kell tervezni.
- Az app neve: most „Pasziánsz”. A sakkal együtt maradjon ez, vagy legyen általánosabb (pl. „Játékok”)? A cím (`…/spider/`) ettől függetlenül marad.
- Sakk: a fenti lista (5. pont) az első változat. Ha kell sakkóra vagy más, azt az építés előtt érdemes jelezni.
