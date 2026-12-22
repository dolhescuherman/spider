// Képernyők: főmenü, beállítások, statisztika. Mindegyik egy kész elemet ad vissza.

import * as store from './store.js';
import { GAMES, MENU } from './store.js';
import { h, confirmDialog, alertDialog, formatTime } from './dom.js';
import { LANGUAGES, getLang, t } from './i18n.js';
import { chessArt } from './chess/pieces.js';
import { gemsArt } from './gems/art.js';
import { gemsProgress } from './gems/screen.js';
import { catsArt } from './cats/art.js';
import { canPlaySilenced, soundChanged } from './sound.js';
import { APP_VERSION, GAME_INFO, LEVELS, gameArt, starIcon } from './catalog.js';

function topbar(ctx, title) {
  return h('header', { class: 'topbar' },
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Vissza', onclick: () => ctx.back() }, '‹'),
    h('h1', null, title));
}

export function page(ctx, title, ...content) {
  return h('div', { class: 'screen' },
    topbar(ctx, title),
    h('main', { class: 'scroll' }, h('div', { class: 'wrap' }, content)));
}

// ---------- Főmenü ----------

// Egy játék csempéje; a jobb szélén lévő csillaggal kedvencnek jelölhető, és a lista elejére kerül.
function tileFor(ctx, { id, path, name, tag, art, saved }) {
  const fav = store.isFavorite(id);
  return h('div', { class: 'tile-wrap' },
    h('button', { class: 'tile', type: 'button', onclick: () => ctx.go(path) },
      art,
      h('span', null,
        h('span', { class: 'name' }, name),
        h('span', { class: 'tag' }, tag),
        saved ? h('span', { class: 'chip' }, 'Folytatás') : null)),
    h('button', {
      class: 'fav', type: 'button',
      'aria-pressed': String(fav),
      'aria-label': t(fav ? '{0} kivétele a kedvencek közül' : '{0} a kedvencek közé', t(name)),
      onclick: () => { store.toggleFavorite(id); ctx.rerender(); },
    }, starIcon()));
}

function tile(ctx, id) {
  if (id === 'chess') {
    return tileFor(ctx, {
      id, path: 'chess', name: 'Sakk', tag: 'Gép ellen, vagy ketten',
      art: chessArt(), saved: store.getChessSave(),
    });
  }
  if (id === 'gems') {
    const progress = gemsProgress();   // a megszerzett csillagokat is mutatja
    return tileFor(ctx, {
      id, path: 'gems', name: 'Ékkövek', tag: t('Hármas-egyezős · ★ {0} / {1}', progress.stars, progress.max),
      art: gemsArt(), saved: progress.saved,
    });
  }
  if (id === 'cats') {
    return tileFor(ctx, {
      id, path: 'cats', name: 'Race for the Cats', tag: 'Kártyajáték gép ellen',
      art: catsArt(), saved: store.getCatsSave(),
    });
  }
  const info = GAME_INFO[id];
  return tileFor(ctx, { id, path: 'game/' + id, name: info.name, tag: info.tag, art: gameArt(id), saved: store.getSave(id) });
}

function installHint(ctx) {
  const { install } = ctx;
  if (install.isStandalone) return null;
  if (install.canPrompt) {
    return h('div', { class: 'install-hint' },
      h('strong', null, 'Telepítsd a telefonodra'), ' – saját ikont kap, és internet nélkül is működik.',
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => install.prompt() }, 'Telepítés'));
  }
  if (install.isIos && !store.get().hints.iosInstall) {
    return h('div', { class: 'install-hint' },
      h('strong', null, 'Telepítés iPhone-ra: '),
      'koppints alul a Megosztás gombra, majd válaszd a „Főképernyőhöz adás” pontot. Utána mindig az ikonról indítsd.',
      h('button', { class: 'btn wide', type: 'button', onclick: () => { store.dismissHint('iosInstall'); ctx.rerender(); } }, 'Értem'));
  }
  return null;
}

export function menuScreen(ctx) {
  const name = store.get().settings.name.trim();
  const order = [...MENU].sort((a, b) => Number(store.isFavorite(b)) - Number(store.isFavorite(a)));
  return h('div', { class: 'screen' },
    h('main', { class: 'scroll' }, h('div', { class: 'wrap' },
      h('div', { class: 'hero' },
        h('h1', { class: 'brand' }, 'Pasziánsz'),
        h('p', { class: 'hello' }, name ? t('Szia, {0}! Melyik legyen?', name) : 'Melyik legyen?')),
      h('div', { class: 'tiles' }, order.map((id) => tile(ctx, id))),
      h('div', { class: 'menu-actions' },
        h('button', { class: 'btn', type: 'button', onclick: () => ctx.go('stats') }, 'Statisztika'),
        h('button', { class: 'btn', type: 'button', onclick: () => ctx.go('rules') }, 'Szabályok'),
        h('button', { class: 'btn', type: 'button', onclick: () => ctx.go('settings') }, 'Beállítások')),
      installHint(ctx),
      h('p', { class: 'version' }, t('Verzió {0}', APP_VERSION)))));
}

// ---------- Beállítások ----------

function group(title, ...rows) {
  return h('section', { class: 'group' }, h('h2', null, title), h('div', { class: 'box' }, rows));
}

function row(label, hint, control) {
  return h('div', { class: 'row' },
    h('div', { class: 'label' }, label, hint ? h('small', null, hint) : null),
    control);
}

export function seg(current, choices, onPick, classFor) {
  const wrap = h('div', { class: 'seg', role: 'group' });
  for (const [value, label] of choices) {
    const btn = h('button', {
      type: 'button',
      class: classFor ? classFor(value) : null,
      'aria-pressed': String(value === current),
      'aria-label': classFor ? label : null,
      onclick: () => {
        for (const other of wrap.children) other.setAttribute('aria-pressed', String(other === btn));
        onPick(value);
      },
    }, classFor ? h('i') : label);
    wrap.append(btn);
  }
  return wrap;
}

function toggle(key, label, after) {
  return h('label', { class: 'switch' },
    h('input', {
      type: 'checkbox',
      checked: Boolean(store.get().settings[key]),
      'aria-label': label,
      onchange: (e) => { store.setSetting(key, e.target.checked); if (after) after(); },
    }),
    h('span'));
}

function toggleRow(key, label, hint, after) {
  return row(label, hint, toggle(key, label, after));
}

async function exportToFile() {
  const fileName = 'pasziansz-mentes-' + store.today() + '.json';
  const file = new File([store.exportData()], fileName, { type: 'application/json' });
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: t('Pasziánsz mentés') });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const link = h('a', { href: url, download: fileName });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function importFromFile(ctx) {
  const input = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  document.body.append(input);   // iPhone-on az oldalhoz nem tartozó mező jelzése elveszhet
  input.addEventListener('cancel', () => input.remove());
  input.addEventListener('change', async () => {
    input.remove();
    const file = input.files && input.files[0];
    if (!file) return;
    const yes = await confirmDialog({
      title: 'Visszatöltöd a mentést?',
      text: 'A telefonon lévő pontok, rekordok és beállítások helyére a fájlban lévők kerülnek.',
      ok: 'Visszatöltés',
    });
    if (!yes) return;
    try {
      store.importData(await file.text());
      ctx.rerender();
      alertDialog('Kész', 'A mentés visszatöltve.');
    } catch (err) {
      alertDialog('Nem sikerült', err.message);
    }
  });
  input.click();
}

async function clearStats(ctx) {
  const yes = await confirmDialog({
    title: 'Törlöd a statisztikát?',
    text: 'A pasziánszok, a sakk és a Race for the Cats eredményei nullázódnak. Az Ékkövek csillagai megmaradnak. Ezt nem lehet visszavonni.',
    ok: 'Törlés',
    danger: true,
  });
  if (yes) { store.resetStats(); ctx.rerender(); }
}

export function settingsScreen(ctx) {
  const st = store.get().settings;

  const nameInput = h('input', {
    class: 'text-input', type: 'text', value: st.name,
    maxlength: 24, placeholder: 'Neved', autocomplete: 'off', 'aria-label': 'Játékos neve',
    oninput: (e) => store.setSetting('name', e.target.value.slice(0, 24)),
  });

  // Játékonként a nehézségi fokozat; alatta rövid magyarázat, hogy az adott játékban ez mit jelent.
  const gameRows = GAMES.map((game) => {
    const levels = GAME_INFO[game].levels;
    const about = h('small', null, levels[store.gameLevel(game)].about);
    return h('div', { class: 'row' },
      h('div', { class: 'label' }, GAME_INFO[game].name, about),
      seg(store.gameLevel(game), LEVELS, (v) => { store.setGameLevel(game, v); about.textContent = t(levels[v].about); }));
  });

  return page(ctx, 'Beállítások',
    group('Játékos',
      row('Név', 'Csak ezen a telefonon látszik', nameInput),
      row('Nyelv', null, seg(st.lang, LANGUAGES, (v) => { store.setSetting('lang', v); ctx.rerender(); }))),
    group('Megjelenés',
      row('Asztal színe', null, seg(st.table,
        [['green', 'Zöld'], ['blue', 'Kék'], ['red', 'Bordó'], ['dark', 'Sötét']],
        (v) => store.setSetting('table', v), (v) => 'swatch sw-' + v)),
      row('Kártyahátlap', null, seg(st.back,
        [['blue', 'Kék'], ['red', 'Piros'], ['green', 'Zöld'], ['gold', 'Arany']],
        (v) => store.setSetting('back', v), (v) => 'swatch sw-back-' + v)),
      toggleRow('bigCards', 'Nagy számok a lapokon', 'Könnyebben olvasható'),
      toggleRow('leftHanded', 'Balkezes elrendezés', 'A talon a másik oldalra kerül'),
      row('Animáció', null, seg(st.anim,
        [['off', 'Ki'], ['fast', 'Gyors'], ['normal', 'Normál']],
        (v) => store.setSetting('anim', v)))),
    group('Játék közben',
      // Bekapcsoláskor egy rövid minta szól, így rögtön hallatszik, hogy működik-e.
      toggleRow('sound', 'Hang', null, soundChanged),
      canPlaySilenced() ? toggleRow('silentToo', 'Hang némított telefonon is', 'Közben a telefonon szóló zene elhallgathat', soundChanged) : null,
      toggleRow('vibrate', 'Rezgés', 'iPhone-on nem működik'),
      toggleRow('showTimer', 'Időmérő'),
      toggleRow('showScore', 'Pontszám')),
    group('Nehézségi fokozat', gameRows),
    group('Adatok',
      row('Mentés és visszatöltés', 'Telefoncseréhez, vagy biztonsági másolatnak',
        [h('button', { class: 'btn', type: 'button', onclick: exportToFile }, 'Adatok mentése fájlba'),
          h('button', { class: 'btn', type: 'button', onclick: () => importFromFile(ctx) }, 'Visszatöltés fájlból')]),
      row('Statisztika', 'Pontok, rekordok, sorozatok',
        h('button', { class: 'btn danger', type: 'button', onclick: () => clearStats(ctx) }, 'Statisztika törlése'))),
    h('p', { class: 'version' }, t('Pasziánsz {0} · minden adat a telefonon marad', APP_VERSION)));
}

// ---------- Statisztika ----------

// A rekord mellett a napja is látszik (magyarul 2026. 12. 21., angolul 2026-12-21).
function dateText(day) {
  if (typeof day !== 'string' || !day) return null;
  return getLang() === 'en' ? day : day.replaceAll('-', '. ') + '.';
}

function stat(value, label, day) {
  const when = dateText(day);
  return h('div', null, h('b', null, value), h('span', null, label), when ? h('small', null, when) : null);
}

// Egy játék statisztikája; a fokozatok között a kártya tetején lehet váltani.
function statCard(game) {
  const grid = h('div', { class: 'stat-grid' });
  const dash = (v) => (v === null ? '–' : String(v));
  const show = (level) => {
    const x = store.statsFor(game, level);
    const rate = x.played ? Math.round((x.won / x.played) * 100) + '%' : '–';
    const cells = [
      stat(String(x.played), 'Játszott'),
      stat(String(x.won), 'Nyert'),
      stat(rate, 'Nyerési arány'),
      stat(formatTime(x.bestTime), 'Legjobb idő', x.bestTimeDate),
      stat(dash(x.bestMoves), 'Legkevesebb lépés', x.bestMovesDate),
      GAME_INFO[game].noScore ? null : stat(dash(x.bestScore), 'Legjobb pontszám', x.bestScoreDate),
      stat(String(x.streak), 'Mostani sorozat'),
      stat(String(x.bestStreak), 'Leghosszabb sorozat')];
    grid.replaceChildren(...cells.filter(Boolean));
  };
  const current = store.gameLevel(game);
  show(current);
  return h('section', { class: 'stat-card' },
    h('h2', null, GAME_INFO[game].name),
    seg(current, LEVELS, show),
    grid);
}

// Sakk és Race for the Cats: gép elleni partik szintenként.
function duelStatCard(name, statsOf, current) {
  const grid = h('div', { class: 'stat-grid' });
  const show = (level) => {
    const x = statsOf(level);
    grid.replaceChildren(
      stat(String(x.won), 'Győzelmek'),
      stat(String(x.drawn), 'Döntetlenek'),
      stat(String(x.lost), 'Vereségek'));
  };
  show(current);
  return h('section', { class: 'stat-card' },
    h('h2', null, name),
    seg(current, LEVELS, show),
    grid);
}

export function statsScreen(ctx) {
  return page(ctx, 'Statisztika', GAMES.map(statCard), duelStatCard('Sakk', store.chessStats, store.chessOpts().level),
    duelStatCard('Race for the Cats', store.catsStats, store.catsOpts().level));
}
