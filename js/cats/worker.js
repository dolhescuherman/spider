// A gép itt gondolkodik, külön szálon, hogy közben a felület ne akadjon meg.
// Bemenet: az állás, a gép helye és a szint. Kimenet: a válasz a gépre váró kérdésre.

import { think } from './ai.js';

self.onmessage = (event) => {
  const { id, st, p, level } = event.data;
  self.postMessage({ id, answer: think(st, p, level) });
};
