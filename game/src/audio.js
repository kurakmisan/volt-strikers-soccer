// VOLT STRIKERS — synthesized sound: every effect is generated with WebAudio,
// no audio files. All calls are guarded so a missing AudioContext never breaks play.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(freq, dur, type, vol, slideTo) {
  const c = audio();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.2, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur + 0.02);
  } catch { /* ignore */ }
}

function noiseBurst(dur, vol, freq) {
  const c = audio();
  if (!c) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq || 900; f.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.25, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  } catch { /* ignore */ }
}

export const sfx = {
  kick(power) { tone(150 + (power || 0) * 60, 0.09, 'sine', 0.3, 60); noiseBurst(0.05, 0.12, 500); },
  pass() { tone(220, 0.07, 'triangle', 0.16, 140); },
  whistle(times) {
    const n = times || 1;
    for (let i = 0; i < n; i++) setTimeout(() => tone(2350, 0.28, 'square', 0.07), i * 340);
  },
  goal() {
    noiseBurst(1.1, 0.4, 1100);
    tone(523, 0.5, 'triangle', 0.18, 784);
    setTimeout(() => tone(659, 0.5, 'triangle', 0.18, 880), 120);
  },
  save() { tone(180, 0.15, 'sine', 0.3, 70); noiseBurst(0.2, 0.2, 700); },
  click() { tone(660, 0.05, 'square', 0.08); },
  cheer() { noiseBurst(0.8, 0.3, 1000); },
  medal() { tone(523, 0.18, 'triangle', 0.2); setTimeout(() => tone(784, 0.3, 'triangle', 0.2), 160); },
};
