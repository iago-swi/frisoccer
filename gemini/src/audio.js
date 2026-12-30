// Frisoccer · Cup Final '83 — C64 SID-Inspired Retro-Arcade Audio Engine (Web Audio API)

(function (NS) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.crowdGain = null;
      this.crowdFilter = null;
      this.crowdTargetGain = 0.0;
      this.initialized = false;
    }

    ensure() {
      if (this.muted) return false;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this._setupCrowdAmbience();
        this.initialized = true;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.crowdGain && this.ctx) {
        this.crowdGain.gain.setTargetAtTime(
          this.muted ? 0 : this.crowdTargetGain,
          this.ctx.currentTime,
          0.08
        );
      }
      return this.muted;
    }

    _setupCrowdAmbience() {
      const sr = this.ctx.sampleRate;
      const len = sr * 3;
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let b0 = 0,
        b1 = 0,
        b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.18) * 0.6;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      this.crowdFilter = this.ctx.createBiquadFilter();
      this.crowdFilter.type = 'bandpass';
      this.crowdFilter.frequency.value = 650;
      this.crowdFilter.Q.value = 0.85;

      this.crowdGain = this.ctx.createGain();
      this.crowdGain.gain.value = 0.0;

      src.connect(this.crowdFilter);
      this.crowdFilter.connect(this.crowdGain);
      this.crowdGain.connect(this.ctx.destination);
      src.start();
    }

    setCrowdActive(active) {
      this.crowdTargetGain = active ? 0.055 : 0.0;
      if (!this.ctx || !this.crowdGain) return;
      this.crowdGain.gain.setTargetAtTime(
        this.muted ? 0 : this.crowdTargetGain,
        this.ctx.currentTime,
        0.25
      );
    }

    crowdRoar(duration = 2.2) {
      if (!this.ensure() || !this.crowdGain || !this.crowdFilter) return;
      const now = this.ctx.currentTime;
      this.crowdFilter.frequency.cancelScheduledValues(now);
      this.crowdFilter.frequency.setValueAtTime(680, now);
      this.crowdFilter.frequency.linearRampToValueAtTime(1350, now + 0.18);
      this.crowdFilter.frequency.exponentialRampToValueAtTime(650, now + duration);

      this.crowdGain.gain.cancelScheduledValues(now);
      this.crowdGain.gain.setValueAtTime(Math.max(0.05, this.crowdGain.gain.value), now);
      this.crowdGain.gain.linearRampToValueAtTime(0.26, now + 0.12);
      this.crowdGain.gain.exponentialRampToValueAtTime(
        Math.max(0.001, this.crowdTargetGain || 0.04),
        now + duration
      );
    }

    kick(isHigh = false) {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isHigh ? 210 : 165, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + (isHigh ? 0.14 : 0.11));

      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    header() {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.09);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    bounce() {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.06);

      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    postClang() {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      for (const freq of [520, 785]) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      }
    }

    whistle(longBlast = false) {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      const dur = longBlast ? 0.65 : 0.28;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(2680, now);

      lfo.type = 'sine';
      lfo.frequency.value = 38;
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2700;
      filter.Q.value = 3.5;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
      gain.gain.setValueAtTime(0.1, now + dur - 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + dur + 0.02);
      lfo.stop(now + dur + 0.02);
    }

    menuBlip(pitch = 440) {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(pitch, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    playGoalJingle() {
      if (!this.ensure()) return;
      this.crowdRoar(2.8);
      const notes = [
        [523.25, 0.0, 0.12],
        [659.25, 0.12, 0.12],
        [783.99, 0.24, 0.12],
        [1046.5, 0.36, 0.34],
        [783.99, 0.72, 0.12],
        [1046.5, 0.86, 0.45],
      ];
      this._playNotes(notes, 0.09);
    }

    playTrophyFanfare() {
      if (!this.ensure()) return;
      this.crowdRoar(4.0);
      const notes = [
        [392.0, 0.0, 0.18],
        [523.25, 0.2, 0.28],
        [659.25, 0.5, 0.22],
        [783.99, 0.74, 0.36],
        [659.25, 1.14, 0.18],
        [783.99, 1.34, 0.55],
        [880.0, 1.95, 0.24],
        [987.77, 2.22, 0.24],
        [1046.5, 2.48, 0.85],
      ];
      this._playNotes(notes, 0.095);
    }

    _playNotes(notes, vol = 0.08) {
      const base = this.ctx.currentTime + 0.03;
      for (const [freq, offset, dur] of notes) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, base + offset);

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2100;

        gain.gain.setValueAtTime(0.001, base + offset);
        gain.gain.linearRampToValueAtTime(vol, base + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, base + offset + dur);

        osc.connect(lp);
        lp.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(base + offset);
        osc.stop(base + offset + dur + 0.03);
      }
    }
  }

  NS.SoundEngine = SoundEngine;
})((window.FRISOCCER = window.FRISOCCER || {}));
