// Synthesised sound: WebAudio only, no audio files. A gentle plucked
// pentatonic loop over lake ambience (filtered noise = water and reeds),
// plus a voice for every event — cast whoosh, splash, nibble tap, bite
// alarm, reel clicks, line strain, catch fanfare scaled by rarity.

let ctx = null, master = null, muted = false, musicTimer = null, noteIdx = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startLakeAmbience(); startMusicLoop();
  } catch { /* audio is a garnish, never a gate */ }
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, (dur * ctx.sampleRate) | 0);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

function startLakeAmbience() {
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0); let v = 0;
  for (let i = 0; i < len; i++) { v = v * 0.98 + (Math.random() * 2 - 1) * 0.02; d[i] = v * 3; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.16;
  const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
  lfo.frequency.value = 0.13; lfoG.gain.value = 0.07;
  lfo.connect(lfoG); lfoG.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(master); src.start(); lfo.start();
}

// Slow pentatonic plucks, like a kalimba on the dock.
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
const MELODY = [0, 2, 4, 3, 2, 1, 2, 4, 5, 4, 2, 3, 1, 2, 0, -1];
function startMusicLoop() {
  const step = () => {
    const n = MELODY[noteIdx % MELODY.length]; noteIdx++;
    if (n >= 0) { tone(SCALE[n], 1.4, 'triangle', 0.07); tone(SCALE[n] * 2, 0.7, 'sine', 0.025); }
    if (noteIdx % 8 === 0) tone(130.8, 2.6, 'sine', 0.05);
    musicTimer = setTimeout(step, 620);
  };
  step();
}

export const sfx = {
  castCharge() { tone(220, 0.3, 'sine', 0.05, 440); },
  castThrow() { noiseBurst(0.35, 0.18, 1400); tone(520, 0.3, 'sine', 0.05, 240); },
  splash(big = false) { noiseBurst(big ? 0.55 : 0.3, big ? 0.4 : 0.22, 900); tone(big ? 160 : 220, 0.25, 'sine', 0.12, 70); },
  nibble() { tone(880, 0.07, 'square', 0.05); noiseBurst(0.08, 0.06, 2000); },
  bite() { tone(1180, 0.14, 'square', 0.14); tone(1180, 0.14, 'square', 0.14, null, 0.16); noiseBurst(0.3, 0.3, 1100); },
  hook() { tone(340, 0.18, 'triangle', 0.2, 720); noiseBurst(0.25, 0.3, 1000); },
  perfectHook() { [880, 1174, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, null, i * 0.07)); },
  reelClick() { noiseBurst(0.03, 0.07, 3200); },
  strain() { tone(140, 0.2, 'sawtooth', 0.06, 110); },
  snap() { noiseBurst(0.12, 0.35, 2600); tone(900, 0.3, 'sawtooth', 0.1, 180); },
  escape() { tone(500, 0.4, 'sine', 0.12, 180); noiseBurst(0.35, 0.2, 800); },
  coin() { tone(1568, 0.12, 'square', 0.08); tone(2093, 0.28, 'square', 0.08, null, 0.09); },
  buy() { sfx.coin(); tone(1046, 0.3, 'triangle', 0.12, null, 0.05); },
  contract() { [659, 880, 1046, 1318].forEach((f, i) => tone(f, 0.35, 'triangle', 0.14, null, i * 0.09)); },
  catchFanfare(rarityRankN) {
    const base = [523, 659, 784, 1046, 1318, 1568];
    const n = 3 + Math.min(3, rarityRankN);
    for (let i = 0; i < n; i++) tone(base[i], 0.5, 'triangle', 0.16, null, i * 0.1);
    if (rarityRankN >= 3) noiseBurst(0.8, 0.12, 5000, 0.2);
  },
  release() { tone(660, 0.5, 'sine', 0.12, 990); noiseBurst(0.4, 0.18, 700, 0.1); },
  jump() { noiseBurst(0.4, 0.3, 1000); tone(300, 0.3, 'sine', 0.1, 620); },
  uiClick() { tone(740, 0.06, 'square', 0.05); },
  dayEnd() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.9, 'triangle', 0.14, null, i * 0.22)); },
};
