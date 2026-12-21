// Háttérben futó pályagyártó: a végtelen mód következő pályáját készíti el, amíg a játékos az előzőt játssza.
// Külön szálon fut, így a játék közben nem akad meg tőle a képernyő.
// Üzenet be: { n, adj }. Üzenet ki: { n, progress } menet közben, a végén { n, data } vagy { n, failed: true }.

import { buildLevel } from './endless.js';

let line = Promise.resolve();   // egyszerre egy pálya készül, a többi sorban áll

self.onmessage = (event) => {
  const { n, adj } = event.data || {};
  if (!Number.isInteger(n)) return;
  line = line.then(async () => {
    try {
      const data = await buildLevel(n, adj, (progress) => self.postMessage({ n, progress }));
      self.postMessage({ n, data });
    } catch {
      self.postMessage({ n, failed: true });
    }
  });
};
