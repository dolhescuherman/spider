// Indítás: adatok betöltése, képernyők közti váltás, telepítés és frissítés kezelése.

import * as store from './store.js';
import { GAMES } from './store.js';
import { toast } from './dom.js';
import { setLang, t } from './i18n.js';
import { menuScreen, settingsScreen, statsScreen } from './screens.js';
import { playScreen } from './play.js';
import { chessScreen } from './chess/screen.js';
import { gemsScreen } from './gems/screen.js';
import { catsScreen } from './cats/screen.js';
import { rulesScreen } from './rules.js';
import { initSound } from './sound.js';

const TABLE_COLORS = { green: '#0f4230', blue: '#15375f', red: '#50161f', dark: '#171a1f' };

store.load();

// ---------- Téma ----------

function applyTheme() {
  const st = store.get().settings;
  const root = document.documentElement;
  root.dataset.table = st.table;
  root.dataset.back = st.back;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', TABLE_COLORS[st.table] || TABLE_COLORS.green);
  setLang(st.lang);
  document.title = t('Pasziánsz');
}

store.onChange(applyTheme);
applyTheme();

// iPhone-on a gombok lenyomott állapota (:active) csak akkor látszik, ha az oldal figyeli az érintést.
document.addEventListener('touchstart', () => {}, { passive: true });

initSound(() => store.get().settings);

// ---------- Képernyők ----------

let installEvent = null;
let goingBack = false;

const ctx = {
  // Az appon belüli lépést megjelöljük, így a Vissza gomb (a telefoné is) mindig jó helyre visz.
  go(path) {
    const target = '#/' + path;
    if (location.hash !== target) history.pushState({ inside: true }, '', target);
    render();
  },
  back() {
    if (goingBack) return;            // dupla koppintás: csak egyet lépünk vissza
    if (history.state && history.state.inside) {
      goingBack = true;
      setTimeout(() => { goingBack = false; }, 600);
      history.back();
      return;
    }
    history.replaceState(null, '', '#/');
    render();
  },
  // Ugyanaz a képernyő újrarajzolva: a görgetés ott marad, ahol volt.
  rerender() {
    const top = (document.querySelector('#app .scroll') || {}).scrollTop || 0;
    render();
    const scroll = document.querySelector('#app .scroll');
    if (scroll) scroll.scrollTop = top;
  },
  install: {
    get canPrompt() { return installEvent !== null; },
    get isStandalone() {
      return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    },
    get isIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1); },
    async prompt() {
      if (!installEvent) return;
      const event = installEvent;
      installEvent = null;
      event.prompt();
      try { await event.userChoice; } catch { /* a felhasználó bezárta */ }
      render();
    },
  },
};

function currentRoute() {
  const [name, arg] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: name || 'menu', arg };
}

let current = null;
let shown = null;      // az a cím, amelyik éppen ki van rajzolva

function render() {
  // Az előző képernyő rendet rak maga után (a játék ilyenkor menti az állást).
  if (current && current.cleanup) current.cleanup();
  // A nyitva maradt ablak az előző képernyőhöz tartozott (pl. a telefon Vissza gombja), ne lógjon rá a következőre.
  for (const back of document.querySelectorAll('#overlay .modal-back')) back.remove();
  const { name, arg } = currentRoute();
  let screen;
  if (name === 'settings') screen = settingsScreen(ctx);
  else if (name === 'stats') screen = statsScreen(ctx);
  else if (name === 'game' && GAMES.includes(arg)) screen = playScreen(ctx, arg);
  else if (name === 'chess') screen = chessScreen(ctx);
  else if (name === 'gems') screen = gemsScreen(ctx, arg);
  else if (name === 'cats') screen = catsScreen(ctx);
  else if (name === 'rules') screen = rulesScreen(ctx, arg);
  else screen = menuScreen(ctx);
  current = screen;
  goingBack = false;
  shown = location.hash;
  document.getElementById('app').replaceChildren(screen);
}

// Visszalépéskor a böngésző két jelzést is küld (popstate és hashchange): csak az elsőre rajzolunk újra.
const onNavigate = () => { if (location.hash !== shown) render(); };
window.addEventListener('popstate', onNavigate);
window.addEventListener('hashchange', onNavigate);
render();

// ---------- Telepítés ----------

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installEvent = event;
  if (currentRoute().name === 'menu') render();
});

window.addEventListener('appinstalled', () => {
  installEvent = null;
  if (currentRoute().name === 'menu') render();
});

if (ctx.install.isStandalone) store.requestPersistence();

// ---------- Offline működés és frissítés ----------

let closeOffer = null;   // egyszerre csak egy frissítési sáv látszódjon

function offerUpdate(registration) {
  if (closeOffer) closeOffer();
  closeOffer = toast('Új verzió érhető el', 'Frissítés', () => {
    if (!registration.waiting) { location.reload(); return; }
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    registration.waiting.postMessage('skipWaiting');
  }, 'Később');
}

async function startServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  // Fejlesztés közben a gépen csak ?sw=1 végű címmel kapcsol be, hogy a gyorsítótár ne zavarjon.
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (local && !new URLSearchParams(location.search).has('sw')) return;
  try {
    const registration = await navigator.serviceWorker.register('sw.js');
    const watch = (worker) => {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(registration);
      });
    };
    if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration);
    watch(registration.installing);
    registration.addEventListener('updatefound', () => watch(registration.installing));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => {});
    });
  } catch { /* offline működés nélkül is játszható */ }
}

startServiceWorker();
