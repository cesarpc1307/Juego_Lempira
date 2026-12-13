/* === MODULE:AUDIO === */
    (() => {
      "use strict";
      window.CerquinApp = window.CerquinApp || {};

      /* =====================================================================
         1. SINTETIZADOR DE MÚSICA Y EFECTOS DE SONIDO (WEB AUDIO API)
         ===================================================================== */
      class LencaAudioEngine {
        constructor() {
          this.ctx = null;
          this.musicEnabled = true;
          this.sfxEnabled = true;
          this.musicVolume = 0.5;
          this.isPlayingMusic = false;
          this.stepIndex = 0;
          this.nextNoteTime = 0;
          this.schedulerTimer = null;

          this.melodyNotes = [
            293.66, 349.23, 392.00, 440.00, 523.25, 440.00, 392.00, 349.23,
            293.66, 293.66, 440.00, 392.00, 349.23, 392.00, 293.66, 0,
            349.23, 440.00, 523.25, 587.33, 523.25, 440.00, 392.00, 440.00,
            523.25, 392.00, 349.23, 392.00, 293.66, 261.63, 293.66, 0
          ];
          this.bassNotes = [
            146.83, 0, 146.83, 0, 174.61, 0, 196.00, 0,
            146.83, 0, 130.81, 0, 146.83, 0, 146.83, 0
          ];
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
          } catch (_) {}
        }

        startMusic() {
          this.ensureContext();
          if (!this.ctx || !this.musicEnabled || this.isPlayingMusic) return;
          this.isPlayingMusic = true;
          this.nextNoteTime = this.ctx.currentTime + 0.05;
          this.schedulerTimer = setInterval(() => this.scheduleLoop(), 90);
        }

        stopMusic() {
          this.isPlayingMusic = false;
          if (this.schedulerTimer) {
            clearInterval(this.schedulerTimer);
            this.schedulerTimer = null;
          }
        }

        scheduleLoop() {
          if (!this.isPlayingMusic || !this.musicEnabled || !this.ctx) return;
          const isFast = window.CerquinApp.isFastSpeed && window.CerquinApp.isFastSpeed();
          const tempoScale = isFast ? 0.78 : 1.0;
          const stepDur = 0.28 * tempoScale;

          while (this.nextNoteTime < this.ctx.currentTime + 0.25) {
            const mFreq = this.melodyNotes[this.stepIndex % this.melodyNotes.length];
            const bFreq = this.bassNotes[this.stepIndex % this.bassNotes.length];
            if (mFreq > 0) this.playNote(mFreq, "triangle", this.nextNoteTime, stepDur * 0.85, 0.13 * this.musicVolume);
            if (bFreq > 0) this.playNote(bFreq, "sine", this.nextNoteTime, stepDur * 1.4, 0.15 * this.musicVolume);
            this.nextNoteTime += stepDur;
            this.stepIndex++;
          }
        }

        playNote(freq, type, time, dur, gainVal) {
          if (!this.ctx || gainVal <= 0.001) return;
          try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, time);
            gain.gain.setValueAtTime(0.0001, time);
            gain.gain.linearRampToValueAtTime(gainVal, time + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(time);
            osc.stop(time + dur + 0.02);
          } catch (_) {}
        }

        playSFX(kind) {
          if (!this.sfxEnabled) return;
          this.ensureContext();
          if (!this.ctx) return;
          const now = this.ctx.currentTime;

          if (kind === "cursor") {
            this.playNote(520, "sine", now, 0.045, 0.06);
          } else if (kind === "build") {
            this.playNote(330, "triangle", now, 0.08, 0.16);
            this.playNote(495, "triangle", now + 0.06, 0.12, 0.16);
          } else if (kind === "upgrade") {
            this.playNote(440, "triangle", now, 0.08, 0.18);
            this.playNote(554.37, "triangle", now + 0.07, 0.09, 0.18);
            this.playNote(659.25, "triangle", now + 0.14, 0.18, 0.2);
          } else if (kind === "stone") {
            this.playNote(270, "sine", now, 0.06, 0.07);
          } else if (kind === "arrow") {
            this.playNote(680, "triangle", now, 0.07, 0.09);
          } else if (kind === "spear") {
            this.playNote(210, "sawtooth", now, 0.09, 0.09);
          } else if (kind === "arquebus") {
            this.playNote(110, "sawtooth", now, 0.18, 0.2);
            this.playNote(75, "square", now + 0.03, 0.15, 0.16);
          } else if (kind === "cacao") {
            this.playNote(784, "sine", now, 0.06, 0.09);
            this.playNote(1046.5, "sine", now + 0.05, 0.1, 0.1);
          } else if (kind === "damage") {
            this.playNote(145, "sawtooth", now, 0.22, 0.2);
          } else if (kind === "victory") {
            [440, 523.25, 659.25, 880].forEach((f, idx) => this.playNote(f, "triangle", now + idx * 0.11, 0.32, 0.18));
          }
        }
      }

      window.CerquinApp.LencaAudioEngine = LencaAudioEngine;
    })();