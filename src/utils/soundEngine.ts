import type { InsectType } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxVolume = 0.6;
  private bgmVolume = 0.35;
  private sfxEnabled = true;
  private bgmEnabled = false;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlockAudio(): void {
    this.ensureContext();
  }

  public getSettings() {
    return {
      sfxVolume: this.sfxVolume,
      bgmVolume: this.bgmVolume,
      sfxEnabled: this.sfxEnabled,
      bgmEnabled: this.bgmEnabled,
      muted: this.muted,
    };
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
  }

  public setBgmVolume(vol: number) {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopChiptuneBgm();
    } else if (this.bgmEnabled) {
      this.startChiptuneBgm();
    }
  }

  public toggleChiptuneBgm(force?: boolean): boolean {
    const next = typeof force === 'boolean' ? force : !this.bgmEnabled;
    this.bgmEnabled = next;
    if (next && !this.muted) {
      this.startChiptuneBgm();
    } else {
      this.stopChiptuneBgm();
    }
    return this.bgmEnabled;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'square',
    volScale = 0.25,
    slideToFreq?: number,
    delaySec = 0
  ) {
    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, slideToFreq),
        now + durationSec
      );
    }

    const level = Math.max(0.001, this.sfxVolume * volScale);
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playJump() {
    this.playTone(260, 0.09, 'square', 0.2, 520);
  }

  public playInsect(insectType: InsectType = 'cricket') {
    if (insectType === 'beetle') {
      this.playTone(587, 0.07, 'square', 0.24, 880, 0);
      this.playTone(880, 0.1, 'square', 0.24, 1175, 0.06);
    } else if (insectType === 'firefly') {
      this.playTone(523, 0.07, 'triangle', 0.25, 784, 0);
      this.playTone(784, 0.09, 'square', 0.2, 1046, 0.05);
    } else {
      this.playTone(440, 0.08, 'square', 0.2, 660, 0);
    }
  }

  public playNitro() {
    this.playTone(180, 0.14, 'sawtooth', 0.18, 620);
  }

  public playPodPickup() {
    this.playTone(392, 0.06, 'square', 0.22, undefined, 0);
    this.playTone(523, 0.06, 'square', 0.22, undefined, 0.06);
    this.playTone(659, 0.09, 'square', 0.24, undefined, 0.12);
  }

  public playSlowMo() {
    this.playTone(620, 0.22, 'triangle', 0.25, 160);
  }

  public playThrow() {
    this.playTone(740, 0.12, 'sawtooth', 0.24, 210);
  }

  public playHit() {
    this.playTone(150, 0.16, 'sawtooth', 0.28, 55);
  }

  public playCountdown(isGo = false) {
    if (isGo) {
      this.playTone(880, 0.2, 'square', 0.26);
    } else {
      this.playTone(440, 0.1, 'square', 0.2);
    }
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.14, 'square', 0.24, undefined, idx * 0.11);
    });
  }

  private startChiptuneBgm() {
    if (this.bgmTimer !== null) return;
    const leadNotes = [
      261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23,
      440.0, 523.25, 440.0, 349.23, 246.94, 293.66, 392.0, 493.88,
    ];
    const bassNotes = [130.81, 130.81, 164.81, 164.81, 146.83, 146.83, 196.0, 196.0];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const leadFreq = leadNotes[this.bgmStep % leadNotes.length];
      const bassFreq = bassNotes[Math.floor(this.bgmStep / 2) % bassNotes.length];

      // Lead synth
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(leadFreq, now);
      const v1 = Math.max(0.001, this.bgmVolume * 0.12);
      gain1.gain.setValueAtTime(v1, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.16);

      // Bass pulse on even steps
      if (this.bgmStep % 2 === 0) {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'square';
        osc2.frequency.setValueAtTime(bassFreq, now);
        const v2 = Math.max(0.001, this.bgmVolume * 0.08);
        gain2.gain.setValueAtTime(v2, now);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now);
        osc2.stop(now + 0.25);
      }

      this.bgmStep += 1;
    }, 180);
  }

  public stopChiptuneBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
