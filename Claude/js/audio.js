// Frisoccer - all sound is made in the browser with Web Audio: crowd noise,
// kicks, whistle and a short jingle. No audio files.
(function (FS) {
  'use strict';

  const A = FS.audio = { muted: false };
  let ctx = null, master = null, crowdGain = null;

  // Browsers only allow sound after a key press or click, so this is called
  // from the first key press.
  A.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = A.muted ? 0 : 0.8;
    master.connect(ctx.destination);

    // Crowd: three seconds of soft rumbling noise, looped and filtered.
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04;
      d[i] = last * 5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 750;
    bp.Q.value = 0.5;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0;
    src.connect(bp); bp.connect(crowdGain); crowdGain.connect(master);
    src.start();
  };

  A.setMuted = function (m) {
    A.muted = m;
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.02);
  };

  A.crowd = function (level, time) {
    if (!ctx) return;
    crowdGain.gain.setTargetAtTime(level, ctx.currentTime, time || 0.5);
  };

  function tone(type, f0, f1, dur, vol, delay) {
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  A.kick = function (power) {
    const v = Math.min(1, (power || 500) / 900);
    tone('sine', 190, 55, 0.12, 0.35 + 0.3 * v);
    noise(0.05, 0.15 + 0.2 * v, 1800);
  };
  A.bounce = function () { tone('sine', 230, 120, 0.07, 0.16); };
  A.post = function () { tone('triangle', 920, 720, 0.28, 0.3); tone('sine', 1380, 1330, 0.32, 0.14); };
  A.tackle = function () { noise(0.09, 0.3, 480); tone('sine', 140, 70, 0.08, 0.2); };
  A.slide = function () { noise(0.22, 0.12, 2600); };
  A.catchBall = function () { noise(0.06, 0.25, 900); tone('sine', 300, 180, 0.06, 0.15); };

  A.whistle = function (long) {
    if (!ctx) return;
    const t = ctx.currentTime, dur = long ? 0.95 : 0.3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.02);
    g.gain.setValueAtTime(0.11, t + dur - 0.05);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 29; lg.gain.value = 0.06;
    lfo.connect(lg); lg.connect(g.gain);
    for (const f of [2380, 2460]) {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f;
      o.connect(g); o.start(t); o.stop(t + dur + 0.02);
    }
    g.connect(master);
    lfo.start(t); lfo.stop(t + dur + 0.02);
  };

  A.ooh = function () {
    if (!ctx) return;
    A.crowd(0.3, 0.08);
    setTimeout(function () { A.crowd(A.base || 0.1, 0.6); }, 500);
  };

  A.goal = function () {
    if (!ctx) return;
    A.crowd(0.6, 0.1);
    setTimeout(function () { A.crowd(A.base || 0.1, 1.2); }, 3000);
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach(function (f, i) { tone('square', f, f, 0.16, 0.07, i * 0.11); });
  };

  // Short chip-style tune for the line-up screen (own melody).
  A.jingle = function () {
    if (!ctx) return;
    const N = { C: 262, D: 294, E: 330, F: 349, G: 392, A: 440, B: 494, c: 523, d: 587, e: 659, g: 784 };
    const tune = ['G', 'c', 'e', 'c', 'd', 'B', 'G', '-', 'A', 'c', 'e', 'g', 'e', 'd', 'c', '-'];
    const bass = ['C', '-', 'C', '-', 'G', '-', 'G', '-', 'F', '-', 'F', '-', 'G', '-', 'C', '-'];
    const step = 0.15;
    tune.forEach(function (n, i) { if (N[n]) tone('square', N[n], N[n], step * 0.95, 0.06, i * step); });
    bass.forEach(function (n, i) { if (N[n]) tone('triangle', N[n] / 2, N[n] / 2, step * 1.8, 0.12, i * step); });
  };
})(window.FS);
