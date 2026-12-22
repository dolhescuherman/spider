// Apró segédek az oldal felépítéséhez. Szándékosan nincs innerHTML: minden elem kódból jön létre.

import { t } from './i18n.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
// Ezek a tulajdonságok is olvasható szöveget tartalmaznak, ezért ezeket is lefordítjuk.
const TEXT_ATTRS = new Set(['aria-label', 'placeholder', 'title']);

// Minden kiírt szöveg átmegy a fordításon: ami benne van a szótárban, az a választott nyelven jelenik meg.
function append(el, kids) {
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(t(String(kid))));
  }
}

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'value' || key === 'checked' || key === 'disabled' || key === 'type') el[key] = value;
    else if (TEXT_ATTRS.has(key)) el.setAttribute(key, t(String(value)));
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  append(el, kids);
  return el;
}

export function s(tag, attrs, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    el.setAttribute(key, String(value));
  }
  append(el, kids);
  return el;
}

const overlay = () => document.getElementById('overlay');

// Megerősítő ablak. Igaz értékkel tér vissza, ha a felhasználó az igen gombot választja.
export function confirmDialog({ title, text, ok = 'Rendben', cancel = 'Mégse', danger = false }) {
  return new Promise((resolve) => {
    const close = (answer) => { back.remove(); resolve(answer); };
    const okBtn = h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick: () => close(true) }, ok);
    const actions = cancel
      ? h('div', { class: 'actions' }, h('button', { class: 'btn quiet', onclick: () => close(false) }, cancel), okBtn)
      : h('div', { class: 'actions single' }, okBtn);
    const back = h('div', { class: 'modal-back', onclick: (e) => { if (e.target === back) close(false); } },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        h('h2', null, title),
        text ? h('p', null, text) : null,
        actions));
    overlay().append(back);
    okBtn.focus();
  });
}

export function alertDialog(title, text) {
  return confirmDialog({ title, text, ok: 'Rendben', cancel: null });
}

// Alsó értesítősáv egy gombbal, és ha kell, egy elhalasztó × gombbal. A visszaadott függvény eltünteti.
export function toast(text, actionLabel, onAction, laterLabel) {
  const el = h('div', { class: 'toast', role: 'status' },
    h('span', null, text),
    actionLabel ? h('button', { class: 'btn primary', onclick: () => { el.remove(); onAction(); } }, actionLabel) : null,
    laterLabel ? h('button', { class: 'later', type: 'button', 'aria-label': laterLabel, onclick: () => el.remove() }, '×') : null);
  overlay().append(el);
  return () => el.remove();
}

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return '–';
  const m = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60);
  return m + ':' + String(sec).padStart(2, '0');
}
