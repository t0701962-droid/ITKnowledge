// Tiny Web Audio sound effects — no audio files needed.
let ctx;
const audio = () => {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
};

function tone(freq, start, duration, volume = 0.12, type = 'sine', settings = {}) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const bass = ac.createBiquadFilter();
  const mid = ac.createBiquadFilter();
  const treble = ac.createBiquadFilter();
  bass.type = 'lowshelf';
  bass.frequency.value = 250;
  bass.gain.value = settings.bass || 0;
  mid.type = 'peaking';
  mid.frequency.value = 1000;
  mid.Q.value = 0.8;
  mid.gain.value = settings.mid || 0;
  treble.type = 'highshelf';
  treble.frequency.value = 4000;
  treble.gain.value = settings.treble || 0;
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ac.currentTime + start);
  gain.gain.linearRampToValueAtTime(volume * ((settings.volume ?? 100) / 100), ac.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + duration);
  osc.connect(bass).connect(mid).connect(treble).connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + duration + 0.05);
}

export function playSuccess(settings) {
  try { tone(880, 0, 0.18, 0.3, 'sine', settings); tone(1320, 0.08, 0.25, 0.3, 'sine', settings); } catch { /* ignore */ }
}

export function playLevelUp(settings) {
  try { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.35, 0.1, 'triangle', settings)); } catch { /* ignore */ }
}
