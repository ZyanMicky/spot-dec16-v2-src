// Optional WebAudio ink-and-paper sounds. Muted until the player opts in.
let ctx = null;
export let soundOn = false;
export function toggleSound() {
  soundOn = !soundOn;
  if (soundOn && !ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return soundOn;
}
function tone(freq, dur = 0.12, type = 'sine', gain = 0.05, when = 0) {
  if (!soundOn || !ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  found: () => { tone(880, 0.14); tone(1318, 0.2, 'sine', 0.04, 0.07); },
  wrong: () => tone(160, 0.18, 'triangle', 0.06),
  hint: () => tone(1046, 0.16, 'sine', 0.035),
  page: () => tone(520, 0.08, 'triangle', 0.03),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'sine', 0.05, i * 0.11)),
  accuse: () => { tone(392, 0.3, 'triangle', 0.06); tone(587, 0.4, 'sine', 0.05, 0.16); },
};
