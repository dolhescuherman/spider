// Rövid hangjelzések hangfájl nélkül, és rezgés. Mindkettő kikapcsolható a beállításokban.
//
// iPhone-on két dolog némíthatja el az appot, ezért kell a külön kezelés:
//  - a hang csak érintés közben kapcsolható be, ezért minden koppintás gondoskodik róla (initSound);
//  - a némító kapcsoló a webes hangot is elhallgattatja, hacsak az app nem kéri, hogy szóljon (silentToo beállítás).

let audio = null;
let out = null;                       // ide megy minden hang; a tömörítő miatt sok egyszerre sem recseg
let getSettings = () => ({ sound: false });

// Tud-e a rendszer némított telefonon is hangot adni, ha az app kéri (iPhone).
export const canPlaySilenced = () => Boolean(navigator.audioSession);

function setSession(settings) {
  try {
    if (navigator.audioSession) navigator.audioSession.type = settings.silentToo ? 'playback' : 'ambient';
  } catch { /* nem támogatott */ }
}

// Hangkimenet nyitása, vagy a megállt kimenet folytatása. Csak érintésből hívva biztos, hogy sikerül.
function wake(settings) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return false;
  if (!audio) {
    setSession(settings);
    audio = new Ctx();
    out = audio.createDynamicsCompressor();
    out.connect(audio.destination);
  }
  // Az állapot iPhone-on hívás vagy zárolás után „interrupted” is lehet, abból is vissza kell hozni.
  if (audio.state !== 'running') audio.resume().catch(() => {});
  return true;
}

function drop() {
  if (audio) audio.close().catch(() => {});
  audio = null;
  out = null;
}

// Egyszer hívja az app, induláskor.
export function initSound(settingsGetter) {
  getSettings = settingsGetter;
  const unlock = () => {
    const settings = getSettings();
    if (!settings.sound || (audio && audio.state === 'running')) return;
    try { wake(settings); } catch { /* hang nélkül is játszható */ }
  };
  for (const type of ['touchend', 'pointerup', 'click', 'keydown']) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  }
  // Háttérből visszatérve a régi kimenet iPhone-on néma maradhat: a következő érintés újat nyit.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') drop(); });
}

// A hang beállításának változása után: új kimenet az új beállítással, és egy rövid minta, hogy hallatsszon az eredmény.
export function soundChanged() {
  drop();
  feedback('win', getSettings());
}

// A háromszöghullám és a 200 Hz fölötti hangok a telefon kis hangszóróján is hallhatók.
function tone(freq, start, length, volume) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const t = audio.currentTime + start;
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + length);
}

const SOUNDS = {
  move: () => tone(520, 0, 0.09, 0.28),
  deal: () => tone(390, 0, 0.08, 0.24),
  no: () => tone(220, 0, 0.14, 0.3),
  win: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, k * 0.13, 0.28, 0.3)),
  // Ékkövek: a pukkanás hangja a láncreakcióval egyre magasabb.
  pop: (n) => tone(494 * 2 ** (Math.min(n, 9) / 6), 0, 0.12, 0.25),
  blast: (n) => { tone(210, 0, 0.24, 0.34); tone(494 * 2 ** (Math.min(n, 9) / 6), 0.02, 0.18, 0.24); },
  star: (n) => tone(784 * 2 ** (n / 4), 0, 0.32, 0.27),
};

export function feedback(kind, settings, n = 0) {
  if (kind === 'no' && settings.vibrate && navigator.vibrate) navigator.vibrate(15);
  if (!settings.sound || !SOUNDS[kind]) return;
  try { if (wake(settings)) SOUNDS[kind](n); } catch { /* hang nélkül is játszható */ }
}
