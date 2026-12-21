// A gép itt gondolkodik, külön szálon, hogy közben a felület ne akadjon meg.
// Bemenet: a parti eddigi lépései és a szint. Kimenet: a választott lépés.

import { Chess } from './engine.js';
import { think } from './ai.js';

self.onmessage = (event) => {
  const { id, moves, level } = event.data;
  const game = new Chess();
  for (const m of moves) game.make(m);
  self.postMessage({ id, move: think(game, level) });
};
