// Dusk Lake · 黄昏湖畔 — 轻量合成音效（WebAudio，无音频文件）
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noiseBurst(dur = 0.18, gain = 0.1, delay = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 900;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  unlock() { ac(); },
  toggleMute() { muted = !muted; return muted; },
  cast() { noiseBurst(0.16, 0.06); tone(420, 0.12, 'sine', 0.05, 900); },
  plip() { tone(880, 0.09, 'sine', 0.1, 620); },
  bite() { tone(660, 0.12, 'square', 0.07, 990); tone(990, 0.14, 'square', 0.06, 1320, 0.1); },
  splash() { noiseBurst(0.3, 0.14); tone(300, 0.2, 'sine', 0.06, 90); },
  coin() { tone(1320, 0.09, 'sine', 0.09); tone(1760, 0.16, 'sine', 0.09, null, 0.08); },
  snap() { noiseBurst(0.12, 0.16); tone(220, 0.25, 'sawtooth', 0.08, 60); },
  click() { tone(740, 0.05, 'sine', 0.05); },
  caught() { tone(523, 0.12, 'sine', 0.1); tone(659, 0.12, 'sine', 0.1, null, 0.1); tone(784, 0.22, 'sine', 0.1, null, 0.2); },
};
