// Rövid hangjelzések hangfájl nélkül, és rezgés. Mindkettő kikapcsolható a beállításokban.

let audio = null;

function tone(freq, start, length, volume) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const t = audio.currentTime + start;
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length);
}

const SOUNDS = {
  move: () => tone(420, 0, 0.07, 0.05),
  deal: () => tone(300, 0, 0.06, 0.04),
  no: () => tone(150, 0, 0.12, 0.06),
  win: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, k * 0.13, 0.25, 0.07)),
  // Ékkövek: a pukkanás hangja a láncreakcióval egyre magasabb.
  pop: (n) => tone(494 * 2 ** (Math.min(n, 9) / 6), 0, 0.1, 0.05),
  blast: (n) => { tone(140, 0, 0.22, 0.08); tone(494 * 2 ** (Math.min(n, 9) / 6), 0.02, 0.16, 0.05); },
  star: (n) => tone(784 * 2 ** (n / 4), 0, 0.3, 0.06),
};

export function feedback(kind, settings, n = 0) {
  if (kind === 'no' && settings.vibrate && navigator.vibrate) navigator.vibrate(15);
  if (!settings.sound || !SOUNDS[kind]) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audio) audio = new Ctx();
    // iPhone-on hívás vagy zárolás után „interrupted” az állapot, abból is vissza kell hozni.
    if (audio.state !== 'running') audio.resume().catch(() => {});
    SOUNDS[kind](n);
  } catch { /* hang nélkül is játszható */ }
}
