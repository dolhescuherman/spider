// Képernyők: főmenü, beállítások, statisztika. Mindegyik egy kész elemet ad vissza.

import * as store from './store.js';
import { GAMES } from './store.js';
import { h, confirmDialog, alertDialog, formatTime } from './dom.js';
import { LANGUAGES, getLang, t } from './i18n.js';
import { chessArt } from './chess/pieces.js';
import { gemsArt } from './gems/art.js';
import { gemsProgress } from './gems/screen.js';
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

function tile(ctx, game) {
  const info = GAME_INFO[game];
  const fav = store.isFavorite(game);
  return h('div', { class: 'tile-wrap' },
    h('button', { class: 'tile', type: 'button', onclick: () => ctx.go('game/' + game) },
      gameArt(game),
      h('span', null,
        h('span', { class: 'name' }, info.name),
        h('span', { class: 'tag' }, info.tag),
        store.getSave(game) ? h('span', { class: 'chip' }, 'Folytatás') : null)),
    h('button', {
      class: 'fav', type: 'button',
      'aria-pressed': String(fav),
      'aria-label': t(fav ? '{0} kivétele a kedvencek közül' : '{0} a kedvencek közé', t(info.name)),
      onclick: () => { store.toggleFavorite(game); ctx.rerender(); },
    }, starIcon()));
}

// A sakk csempéje a pasziánszok után áll (kedvencnek nem jelölhető, mindig ugyanott van).
function chessTile(ctx) {
  return h('div', { class: 'tile-wrap' },
    h('button', { class: 'tile t-chess', type: 'button', onclick: () => ctx.go('chess') },
      chessArt(),
      h('span', null,
        h('span', { class: 'name' }, 'Sakk'),
        h('span', { class: 'tag' }, 'Gép ellen, vagy ketten egy telefonon'),
        store.getChessSave() ? h('span', { class: 'chip' }, 'Folytatás') : null)));
}

// Az Ékkövek csempéje: a megszerzett csillagokat is mutatja.
function gemsTile(ctx) {
  const progress = gemsProgress();
  return h('div', { class: 'tile-wrap' },
    h('button', { class: 'tile t-gems', type: 'button', onclick: () => ctx.go('gems') },
      gemsArt(),
      h('span', null,
        h('span', { class: 'name' }, 'Ékkövek'),
        h('span', { class: 'tag' }, t('Hármas-egyezős · ★ {0} / {1}', progress.stars, progress.max)),
        progress.saved ? h('span', { class: 'chip' }, 'Folytatás') : null)));
}

function installHint(ctx) {
  const { install } = ctx;
  if (install.isStandalone) return null;
  if (install.canPrompt) {
    return h('div', { class: 'hint' },
      h('strong', null, 'Telepítsd a telefonodra'), ' – saját ikont kap, és internet nélkül is működik.',
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => install.prompt() }, 'Telepítés'));
  }
  if (install.isIos && !store.get().hints.iosInstall) {
    return h('div', { class: 'hint' },
      h('strong', null, 'Telepítés iPhone-ra: '),
      'koppints alul a Megosztás gombra, majd válaszd a „Főképernyőhöz adás” pontot. Utána mindig az ikonról indítsd.',
      h('button', { class: 'btn wide', type: 'button', onclick: () => { store.dismissHint('iosInstall'); ctx.rerender(); } }, 'Értem'));
  }
  return null;
}

export function menuScreen(ctx) {
  const name = store.get().settings.name.trim();
  const order = [...GAMES].sort((a, b) => Number(store.isFavorite(b)) - Number(store.isFavorite(a)));
  return h('div', { class: 'screen' },
    h('main', { class: 'scroll' }, h('div', { class: 'wrap' },
      h('div', { class: 'hero' },
        h('h1', { class: 'brand' }, 'Pasziánsz'),
        h('p', { class: 'hello' }, name ? t('Szia, {0}! Melyik legyen?', name) : 'Melyik legyen?')),
      h('div', { class: 'tiles' }, order.map((g) => tile(ctx, g)), chessTile(ctx), gemsTile(ctx)),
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

function toggle(key, label) {
  return h('label', { class: 'switch' },
    h('input', {
      type: 'checkbox',
      checked: Boolean(store.get().settings[key]),
      'aria-label': label,
      onchange: (e) => store.setSetting(key, e.target.checked),
    }),
    h('span'));
}

function toggleRow(key, label, hint) {
  return row(label, hint, toggle(key, label));
}

async function exportToFile() {
  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = 'pasziansz-mentes-' + stamp + '.json';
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
  const input = h('input', { type: 'file', accept: 'application/json,.json' });
  input.addEventListener('change', async () => {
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
    text: 'Minden játék pontja, rekordja és sorozata nullázódik. Ezt nem lehet visszavonni.',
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
      toggleRow('sound', 'Hang'),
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

// A sakk statisztikája: gép elleni partik szintenként.
function chessStatCard() {
  const grid = h('div', { class: 'stat-grid' });
  const show = (level) => {
    const x = store.chessStats(level);
    grid.replaceChildren(
      stat(String(x.won), 'Győzelmek'),
      stat(String(x.drawn), 'Döntetlenek'),
      stat(String(x.lost), 'Vereségek'));
  };
  const current = store.chessOpts().level;
  show(current);
  return h('section', { class: 'stat-card' },
    h('h2', null, 'Sakk'),
    seg(current, LEVELS, show),
    grid);
}

export function statsScreen(ctx) {
  return page(ctx, 'Statisztika', GAMES.map(statCard), chessStatCard());
}
