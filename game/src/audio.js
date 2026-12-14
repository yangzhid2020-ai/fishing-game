// Synthesised sound: no audio files, just oscillators and filtered noise.
// The context starts on the first user gesture; every cue is a short envelope
// so the lake stays quiet between events. M toggles mute.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.15, freq = 900, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const env = ctx.createGain();
  env.gain.value = gain;
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

export const sfx = {
  cast: () => noise(0.35, 0.08, 1400),
  splash: () => { noise(0.3, 0.18, 700); tone(320, 0.18, 'sine', 0.08, 140); },
  nibble: () => tone(660, 0.08, 'sine', 0.06, 520),
  bite: () => { tone(880, 0.12, 'triangle', 0.22); tone(1174, 0.16, 'triangle', 0.2, null, 0.09); },
  hook: () => { noise(0.2, 0.2, 900); tone(220, 0.2, 'sawtooth', 0.05, 330); },
  reelClick: () => noise(0.03, 0.05, 2600),
  snap: () => { tone(1400, 0.08, 'square', 0.12, 300); noise(0.15, 0.12, 1800); },
  escape: () => tone(392, 0.35, 'sine', 0.12, 196),
  caught: (rare) => {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((f, i) => tone(f, 0.28, 'triangle', 0.18, null, i * 0.1));
  },
  coin: () => { tone(1318, 0.09, 'square', 0.07); tone(1760, 0.18, 'square', 0.07, null, 0.07); },
  buy: () => { tone(784, 0.12, 'triangle', 0.16); tone(1046, 0.2, 'triangle', 0.16, null, 0.09); },
  denied: () => tone(185, 0.22, 'sawtooth', 0.08, 147),
  dayEnd: () => [392, 523, 659, 523].forEach((f, i) => tone(f, 0.4, 'sine', 0.14, null, i * 0.22)),
};

export function setMuted(muted) {
  if (master) master.gain.value = muted ? 0 : 0.5;
}
