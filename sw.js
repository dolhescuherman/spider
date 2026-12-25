// Offline működés. Az app minden fájlját a telefonra menti, és onnan szolgálja ki.
// Új változat feltöltésekor a VERSION értékét növelni kell, ebből veszi észre a telefon a frissítést.

const VERSION = '0.19.2';
const CACHE = 'pasziansz-' + VERSION;

const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'css/game.css',
  'css/chess.css',
  'css/gems.css',
  'css/cats.css',
  'js/app.js',
  'js/store.js',
  'js/dom.js',
  'js/i18n.js',
  'js/catalog.js',
  'js/screens.js',
  'js/play.js',
  'js/board.js',
  'js/cards.js',
  'js/sound.js',
  'js/games/index.js',
  'js/games/klondike.js',
  'js/games/spider.js',
  'js/games/freecell.js',
  'js/games/pyramid.js',
  'js/games/tripeaks.js',
  'js/rules.js',
  'js/chess/engine.js',
  'js/chess/ai.js',
  'js/chess/worker.js',
  'js/chess/pieces.js',
  'js/chess/screen.js',
  'js/gems/engine.js',
  'js/gems/levels.js',
  'js/gems/endless.js',
  'js/gems/supply.js',
  'js/gems/boost.js',
  'js/gems/maker.js',
  'js/gems/art.js',
  'js/gems/screen.js',
  'js/cats/cards.js',
  'js/cats/goals.js',
  'js/cats/engine.js',
  'js/cats/ai.js',
  'js/cats/worker.js',
  'js/cats/art.js',
  'js/cats/view.js',
  'js/cats/screen.js',
  'js/cats/text.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('pasziansz-') && key !== CACHE).map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

// Az új változat csak akkor veszi át az irányítást, ha a felhasználó a Frissítés gombra koppint.
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((hit) => hit || fetch(request)),
  );
});
