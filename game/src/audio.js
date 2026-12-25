// audio.js — Arus Rimba: generated gamelan-ish plucks, waves and sound effects (WebAudio, no files).
'use strict';

AR.audio = { ctx: null, muted: false, musicTimer: 0 };

AR.initAudio = function initAudio() {
  if (AR.audio.ctx) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    AR.audio.ctx = ctx;
    AR.audio.master = ctx.createGain();
    AR.audio.master.gain.value = 0.5;
    AR.audio.master.connect(ctx.destination);
    // Gentle filtered-noise waves.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    const waveGain = ctx.createGain(); waveGain.gain.value = 0.05;
    noise.connect(filter).connect(waveGain).connect(AR.audio.master);
    noise.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.028;
    lfo.connect(lfoGain).connect(waveGain.gain);
    lfo.start();
  } catch (e) { /* audio is optional */ }
};

function pluck(freq, time, dur, vol, type) {
  const ctx = AR.audio.ctx;
  if (!ctx || AR.audio.muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  osc.connect(gain).connect(AR.audio.master);
  osc.start(time); osc.stop(time + dur + 0.05);
}

// Pelog-ish scale melody, one soft note at a time.
const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];
let melodyStep = 0;
AR.updateMusic = function updateMusic(dt, night) {
  const ctx = AR.audio.ctx;
  if (!ctx || AR.audio.muted) return;
  AR.audio.musicTimer -= dt;
  if (AR.audio.musicTimer > 0) return;
  AR.audio.musicTimer = night ? 0.62 : 0.46;
  const pattern = [0, 2, 4, 5, 4, 2, 3, 2, 0, 2, 4, 7, 5, 4, 2, 1];
  const note = SCALE[pattern[melodyStep % pattern.length]];
  pluck(note, ctx.currentTime, 1.1, 0.11);
  if (melodyStep % 8 === 0) pluck(note / 2, ctx.currentTime, 2.2, 0.09, 'sine');
  if (melodyStep % 4 === 2) pluck(note * 2, ctx.currentTime + 0.12, 0.7, 0.045);
  melodyStep++;
};

AR.sfx = function sfx(name) {
  const ctx = AR.audio.ctx;
  if (!ctx || AR.audio.muted) return;
  const t = ctx.currentTime;
  if (name === 'pickup') { pluck(880, t, 0.5, 0.16); pluck(1318, t + 0.09, 0.7, 0.16); }
  else if (name === 'quest') { [523, 659, 784, 1046].forEach((f, i) => pluck(f, t + i * 0.13, 0.9, 0.15)); }
  else if (name === 'swing') { pluck(190, t, 0.16, 0.1, 'sawtooth'); }
  else if (name === 'hit') { pluck(120, t, 0.25, 0.2, 'square'); pluck(90, t + 0.05, 0.3, 0.16, 'square'); }
  else if (name === 'hurt') { pluck(220, t, 0.35, 0.2, 'sawtooth'); }
  else if (name === 'splash') { pluck(320, t, 0.3, 0.07, 'sine'); pluck(210, t + 0.08, 0.4, 0.07, 'sine'); }
  else if (name === 'bell') { pluck(1568, t, 1.6, 0.14, 'sine'); pluck(2093, t + 0.02, 1.2, 0.07, 'sine'); }
  else if (name === 'firework') { pluck(70, t, 0.7, 0.3, 'sine'); [880, 1108, 1318].forEach((f, i) => pluck(f, t + 0.15 + i * 0.07, 0.8, 0.09)); }
};
