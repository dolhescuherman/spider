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
};

export function feedback(kind, settings) {
  if (kind === 'no' && settings.vibrate && navigator.vibrate) navigator.vibrate(15);
  if (!settings.sound || !SOUNDS[kind]) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audio) audio = new Ctx();
    if (audio.state === 'suspended') audio.resume();
    SOUNDS[kind]();
  } catch { /* hang nélkül is játszható */ }
}
