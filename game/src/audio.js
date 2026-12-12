// Tiny WebAudio synth: no assets, created lazily on first user gesture.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  card: () => tone(620, 0.09, 'triangle', 0.08, 240),
  hit: () => { tone(180, 0.14, 'sawtooth', 0.10, -110); tone(90, 0.18, 'square', 0.06, -40); },
  block: () => tone(340, 0.12, 'triangle', 0.10, -80),
  hurt: () => tone(140, 0.22, 'sawtooth', 0.12, -70),
  burn: () => tone(880, 0.25, 'sawtooth', 0.05, -520),
  gold: () => { tone(1180, 0.09, 'sine', 0.08); tone(1560, 0.14, 'sine', 0.08, 0, 0.07); },
  turn: () => tone(440, 0.1, 'triangle', 0.07, 120),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, 0, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.1, 0, i * 0.16)),
  relic: () => [784, 988, 1318].forEach((f, i) => tone(f, 0.2, 'sine', 0.09, 0, i * 0.09)),
};
