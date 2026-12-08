// Soft feedback sounds, made with the Web Audio API so no sound files are needed.

let audio = null;
let enabled = true;

export function setSound(on) {
  enabled = on;
}

function tone(freq, duration, type = 'sine', volume = 0.05, delay = 0) {
  if (!enabled) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  } catch {
    // No audio available – the game works silently.
  }
}

export const sfx = {
  ok: () => tone(880, 0.06, 'triangle', 0.035),
  miss: () => tone(170, 0.14, 'sine', 0.07),
  word: () => { tone(660, 0.08, 'triangle', 0.05); tone(990, 0.1, 'triangle', 0.05, 0.07); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.06, i * 0.12)),
  retry: () => { tone(392, 0.16, 'sine', 0.06); tone(330, 0.22, 'sine', 0.06, 0.16); },
};
