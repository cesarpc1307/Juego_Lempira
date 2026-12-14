(() => {
      "use strict";

      class LencaAudioEngine {
        constructor() {
          this.ctx = null;
          this.musicEnabled = true;
          this.sfxEnabled = true;
          this.musicVolume = 0.4;
          this.isPlayingMusic = false;
          this.stepIndex = 0;
          this.musicTimer = null;
          this.melody = [
            293.66, 349.23, 440.00, 523.25, 440.00, 349.23, 392.00, 440.00,
            523.25, 587.33, 523.25, 440.00, 392.00, 349.23, 329.63, 293.66
          ];
          this.bass = [146.83, 0, 220.00, 0, 174.61, 0, 220.00, 0];
        }

        ensureContext() {
          try {
            if (!this.ctx) {
              const AudioCtx = window.AudioContext || window.webkitAudioContext;
              if (AudioCtx) this.ctx = new AudioCtx();
            }
            if (this.ctx && this.ctx.state === "suspended") {
              this.ctx.resume().catch(() => {});
            }
          } catch (e) {}
        }

        startMusic() {
          if (!this.musicEnabled) return;
          this.ensureContext();
          if (!this.ctx || this.isPlayingMusic) return;
          this.isPlayingMusic = true;
          this.stepIndex = 0;

          const tick = () => {
            if (!this.isPlayingMusic || !this.musicEnabled) return;
            this.playMusicStep();
            this.musicTimer = setTimeout(tick, 430);
          };
          tick();
        }

        stopMusic() {
          this.isPlayingMusic = false;
          if (this.musicTimer) {
            clearTimeout(this.musicTimer);
            this.musicTimer = null;
          }
        }

        playMusicStep() {
          if (!this.ctx || this.musicVolume <= 0.01) return;
          const now = this.ctx.currentTime;
          const freq = this.melody[this.stepIndex % this.melody.length];
          const bassFreq = this.bass[this.stepIndex % this.bass.length];
          this.stepIndex++;

          if (freq > 0) this.playNote(freq, "triangle", now, 0.34, this.musicVolume * 0.22);
          if (bassFreq > 0) this.playNote(bassFreq, "sine", now, 0.42, this.musicVolume * 0.25);
        }

        playNote(freq, type, startTime, duration, gainVal) {
          if (!this.ctx) return;
          try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, startTime);
            gain.gain.setValueAtTime(0.0001, startTime);
            gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainVal), startTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + duration + 0.02);
          } catch (e) {}
        }

        playSFX(kind) {
          if (!this.sfxEnabled) return;
          this.ensureContext();
          if (!this.ctx) return;
          const now = this.ctx.currentTime;

          if (kind === "cursor") {
            this.playNote(520, "sine", now, 0.045, 0.08);
          } else if (kind === "build") {
            this.playNote(330, "triangle", now, 0.09, 0.16);
            this.playNote(495, "triangle", now + 0.07, 0.13, 0.16);
          } else if (kind === "upgrade") {
            this.playNote(440, "triangle", now, 0.09, 0.16);
            this.playNote(554.37, "triangle", now + 0.07, 0.09, 0.16);
            this.playNote(659.25, "triangle", now + 0.14, 0.18, 0.18);
          } else if (kind === "stone") {
            this.playNote(230, "sine", now, 0.07, 0.12);
          } else if (kind === "arrow") {
            this.playNote(680, "triangle", now, 0.07, 0.11);
          } else if (kind === "spear") {
            this.playNote(300, "sawtooth", now, 0.1, 0.11);
          } else if (kind === "cacao") {
            this.playNote(784, "sine", now, 0.08, 0.13);
            this.playNote(1046.5, "sine", now + 0.06, 0.12, 0.13);
          } else if (kind === "damage") {
            this.playNote(145, "sawtooth", now, 0.22, 0.2);
          } else if (kind === "power") {
            this.playNote(392, "sawtooth", now, 0.1, 0.14);
            this.playNote(587.33, "triangle", now + 0.06, 0.18, 0.16);
          } else if (kind === "victory") {
            [440, 523.25, 659.25, 880].forEach((f, idx) => this.playNote(f, "triangle", now + idx * 0.11, 0.32, 0.18));
          }
        }
      }

      window.CerquinApp = window.CerquinApp || {};
      window.CerquinApp.LencaAudioEngine = LencaAudioEngine;
    })();