// Tidewarden Tactics — tiny WebAudio sound effects, all synthesized (no assets).

let ctxAudio = null;

function ac() {
  if (!ctxAudio) {
    try { ctxAudio = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctxAudio = null; }
  }
  return ctxAudio;
}

function blip(freq, dur, type = 'square', gain = 0.05) {
  const a = ac();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start();
  o.stop(a.currentTime + dur);
}

export const sfx = {
  move() { blip(320, 0.08, 'sine', 0.04); },
  hit() { blip(140, 0.14, 'sawtooth', 0.07); blip(90, 0.18, 'square', 0.05); },
  select() { blip(520, 0.06, 'triangle', 0.05); },
  ability() { blip(220, 0.2, 'triangle', 0.06); blip(440, 0.25, 'sine', 0.05); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'triangle', 0.06), i * 140)); },
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'sawtooth', 0.05), i * 200)); },
};
