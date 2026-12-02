// SUNPATCH sounds: every note is synthesised with WebAudio oscillators and
// filtered noise — there are no audio files. The context wakes on the first
// user gesture, as browsers require, and every call is safe before that.

let ctx = null;

function audio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** One soft tone with a quick envelope. */
function tone(freqFrom, freqTo, seconds, type = 'sine', gainPeak = 0.12) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + seconds);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.05);
}

/** A burst of filtered noise, for splashes and swishes. */
function noiseBurst(seconds, filterFrom, filterTo, gainPeak = 0.08) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const length = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFrom, t);
  filter.frequency.exponentialRampToValueAtTime(filterTo, t + seconds);
  const gain = ac.createGain();
  gain.gain.value = gainPeak;
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start(t);
}

export const sfx = {
  plant() { tone(300, 140, 0.12, 'triangle', 0.14); },
  water() { noiseBurst(0.28, 2400, 700, 0.1); tone(700, 320, 0.2, 'sine', 0.04); },
  harvest() { tone(523, 523, 0.09, 'triangle'); setTimeout(() => tone(784, 784, 0.12, 'triangle'), 60); },
  prime() { tone(880, 1320, 0.16, 'triangle', 0.12); },
  shoo() { noiseBurst(0.12, 900, 2600, 0.09); },
  thud() { tone(140, 70, 0.18, 'sine', 0.16); },
  bell() { tone(1046, 1046, 0.5, 'sine', 0.08); setTimeout(() => tone(1318, 1318, 0.6, 'sine', 0.06), 140); },
  sprout() { tone(440, 880, 0.14, 'sine', 0.06); },
};
