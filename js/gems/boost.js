// Segítségek: kalapács, keverés, +3 lépés. Pénzért nem kaphatók, és nem is kell rájuk várni:
// csillagokért (csillagláda) és a napi pálya megnyeréséért járnak.

import * as store from '../store.js';
import { t } from '../i18n.js';

export const KINDS = ['hammer', 'shuffle', 'moves'];
export const NAMES = { hammer: 'Kalapács', shuffle: 'Keverés', moves: '+3 lépés' };
export const CHEST_EVERY = 12;   // ennyi csillagonként nyílik egy csillagláda, benne egy segítséggel

// Hány csillag kell még a következő ládához.
export function chestLeft() {
  return CHEST_EVERY - (store.gemsTotals().stars % CHEST_EVERY);
}

// Kinyitja az összes esedékes csillagládát (a ládák sorban kalapácsot, keverést, +3 lépést adnak).
// Vissza: mit kapott a játékos ({ hammer, shuffle, moves }), vagy null, ha most nem járt láda.
export function openChests() {
  const due = Math.floor(store.gemsTotals().stars / CHEST_EVERY);
  const had = store.gemsChest();
  if (due <= had) return null;
  const got = { hammer: 0, shuffle: 0, moves: 0 };
  for (let k = had; k < due; k++) got[KINDS[k % KINDS.length]]++;
  for (const kind of KINDS) store.addGemsBoost(kind, got[kind]);
  store.putGemsChest(due);
  return got;
}

// A napi pálya aznapi első megnyerése egy segítséget ad; hogy melyiket, az a naptól függ.
export function dailyGift(day) {
  const kind = KINDS[day % KINDS.length];
  store.addGemsBoost(kind, 1);
  return kind;
}

// „2× Kalapács, 1× Keverés” – a kapott segítségek felsorolása.
export function listText(got) {
  return KINDS.filter((kind) => got[kind] > 0).map((kind) => got[kind] + '× ' + t(NAMES[kind])).join(', ');
}