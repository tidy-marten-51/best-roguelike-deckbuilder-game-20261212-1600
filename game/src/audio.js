// Saltbound — synthesized sound, WebAudio only, no audio files.
// A low sea-drone under everything; card plays are paper-and-water foley
// made from filtered noise and short sine blips.

let ctx = null;
let master = null;
let muted = false;
let droneNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startDrone();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function startDrone() {
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = 55;
  const osc2 = ctx.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.value = 82.5;
  const gain = ctx.createGain();
  gain.gain.value = 0.045;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  osc.connect(gain);
  osc2.connect(gain);
  gain.connect(master);
  osc.start();
  osc2.start();
  lfo.start();
  droneNodes = { osc, osc2, lfo };
}

function tone(freq, dur, type = "sine", vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, filterFreq, vol = 0.14, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  card() { noise(0.12, 1800, 0.1); tone(520, 0.09, "triangle", 0.06, 760); },
  attack() { noise(0.16, 700, 0.18); tone(190, 0.18, "sawtooth", 0.07, 70); },
  block() { tone(240, 0.14, "square", 0.05, 180); noise(0.08, 900, 0.06); },
  hurt() { tone(150, 0.22, "sawtooth", 0.1, 80); },
  heal() { tone(523, 0.2, "sine", 0.1); tone(784, 0.28, "sine", 0.1, null, 0.09); },
  gold() { tone(1318, 0.1, "triangle", 0.09); tone(1760, 0.16, "triangle", 0.09, null, 0.07); },
  turn() { tone(392, 0.12, "triangle", 0.08, 523); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, "triangle", 0.11, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, "sine", 0.11, null, i * 0.18)); },
  click() { tone(660, 0.06, "triangle", 0.05); },
};
