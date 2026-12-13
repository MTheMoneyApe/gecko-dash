import type { InsectType } from '../types/game';

const MASTER_VOLUME_STORAGE_KEY = 'gecko_master_volume';
const DEFAULT_MASTER_VOLUME = 0.8;
const MASTER_GAIN_TIME_CONSTANT = 0.015;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterVolume = DEFAULT_MASTER_VOLUME;
  private lastNonZeroVolume = DEFAULT_MASTER_VOLUME;
  private unlocked = false;
  private sfxVolume = 0.6;
  private bgmVolume = 0.35;
  private sfxEnabled = true;
  private bgmEnabled = false;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private countdownCleanups = new Set<() => void>();
  private masterVolumeListeners = new Set<(volume: number) => void>();
  private muteListeners = new Set<(muted: boolean) => void>();

  constructor() {
    this.masterVolume = this.readStoredVolume();
    this.lastNonZeroVolume =
      this.masterVolume > 0 ? this.masterVolume : DEFAULT_MASTER_VOLUME;

    if (
      typeof window !== 'undefined' &&
      typeof window.addEventListener === 'function'
    ) {
      window.addEventListener('storage', (event: StorageEvent) => {
        if (event.key !== MASTER_VOLUME_STORAGE_KEY) return;
        const next = this.parseStoredVolume(event.newValue);
        this.applyMasterVolume(next, false);
      });
    }
  }

  private clampVolume(volume: number): number {
    if (!Number.isFinite(volume)) return DEFAULT_MASTER_VOLUME;
    return Math.max(0, Math.min(1, volume));
  }

  private parseStoredVolume(raw: string | null): number {
    if (raw === null || raw.trim() === '') return DEFAULT_MASTER_VOLUME;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_MASTER_VOLUME;
    return this.clampVolume(parsed);
  }

  private readStoredVolume(): number {
    if (typeof window === 'undefined') return DEFAULT_MASTER_VOLUME;
    try {
      return this.parseStoredVolume(
        window.localStorage.getItem(MASTER_VOLUME_STORAGE_KEY)
      );
    } catch {
      return DEFAULT_MASTER_VOLUME;
    }
  }

  private persistMasterVolume(volume: number): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(MASTER_VOLUME_STORAGE_KEY, String(volume));
    } catch {
      // ignore storage errors in restricted environments
    }
  }

  private getEffectiveMasterGain(): number {
    return this.muted ? 0 : this.masterVolume;
  }

  private applyMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const effectiveGain = this.getEffectiveMasterGain();
    const gainParam = this.masterGain.gain;
    if (typeof gainParam.setTargetAtTime === 'function') {
      try {
        gainParam.setTargetAtTime(
          effectiveGain,
          this.ctx.currentTime,
          MASTER_GAIN_TIME_CONSTANT
        );
        return;
      } catch {
        // fall back to direct assignment
      }
    }
    gainParam.value = effectiveGain;
  }

  private notifyMasterVolumeListeners(): void {
    for (const cb of this.masterVolumeListeners) {
      try {
        cb(this.masterVolume);
      } catch {
        // ignore subscriber errors
      }
    }
  }

  private notifyMuteListeners(): void {
    for (const cb of this.muteListeners) {
      try {
        cb(this.muted);
      } catch {
        // ignore subscriber errors
      }
    }
  }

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
    if (this.ctx && !this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getEffectiveMasterGain();
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.unlocked = true;
    }
    return this.ctx;
  }

  private getOutputNode(): { ctx: AudioContext; output: GainNode } | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    return { ctx, output: this.masterGain };
  }

  public unlock(): void {
    const nodes = this.getOutputNode();
    if (!nodes) return;
    const { ctx, output } = nodes;
    this.unlocked = true;
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      // Play a 1-sample silent buffer synchronously within the user gesture
      // to reliably unlock Web Audio in Android WebViews (e.g., Backpack Wallet).
      const buffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(output);
      src.onended = () => {
        try {
          src.disconnect();
        } catch {
          // ignore
        }
      };
      src.start(0);
    } catch {
      // ignore unlock errors on restricted environments
    }
  }

  public unlockAudio(): void {
    this.unlock();
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public setMasterVolume(volume: number): void {
    this.applyMasterVolume(volume, true);
  }

  private applyMasterVolume(volume: number, persist: boolean): void {
    const clamped = this.clampVolume(volume);
    const prevVolume = this.masterVolume;
    const prevMuted = this.muted;

    this.masterVolume = clamped;
    if (clamped > 0) {
      this.lastNonZeroVolume = clamped;
      if (this.muted) {
        this.muted = false;
      }
    }

    if (persist) {
      this.persistMasterVolume(clamped);
    }

    this.applyMasterGain();

    if (prevMuted && !this.muted && this.bgmEnabled) {
      this.startChiptuneBgm();
    }

    if (clamped !== prevVolume) {
      this.notifyMasterVolumeListeners();
    }
    if (this.muted !== prevMuted) {
      this.notifyMuteListeners();
    }
  }

  public subscribeMasterVolume(cb: (volume: number) => void): () => void {
    this.masterVolumeListeners.add(cb);
    return () => {
      this.masterVolumeListeners.delete(cb);
    };
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public subscribeMute(cb: (muted: boolean) => void): () => void {
    this.muteListeners.add(cb);
    return () => {
      this.muteListeners.delete(cb);
    };
  }

  public playVolumePreviewTick(): void {
    if (this.muted || this.masterVolume <= 0) return;
    if (!this.unlocked && (!this.ctx || this.ctx.state !== 'running')) return;
    const nodes = this.getOutputNode();
    if (!nodes) return;
    const { ctx, output } = nodes;

    const now = ctx.currentTime;
    const duration = 0.05;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(output);

    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public getSettings() {
    return {
      masterVolume: this.masterVolume,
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
    if (!enabled) {
      this.stopCountdownAudio();
    }
  }

  public setMuted(muted: boolean) {
    const prevMuted = this.muted;
    const prevVolume = this.masterVolume;
    this.muted = muted;

    if (muted) {
      if (this.masterVolume > 0) {
        this.lastNonZeroVolume = this.masterVolume;
      }
      this.applyMasterGain();
      this.stopChiptuneBgm();
      this.stopCountdownAudio();
    } else {
      if (this.masterVolume <= 0) {
        this.masterVolume =
          this.lastNonZeroVolume > 0
            ? this.lastNonZeroVolume
            : DEFAULT_MASTER_VOLUME;
        this.persistMasterVolume(this.masterVolume);
      }
      this.applyMasterGain();
      if (this.bgmEnabled) {
        this.startChiptuneBgm();
      }
    }

    if (this.masterVolume !== prevVolume) {
      this.notifyMasterVolumeListeners();
    }
    if (this.muted !== prevMuted) {
      this.notifyMuteListeners();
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
    const nodes = this.getOutputNode();
    if (!nodes) return;
    const { ctx, output } = nodes;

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
    gain.connect(output);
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

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private registerCountdownCleanup(
    sources: AudioScheduledSourceNode[],
    nodes: AudioNode[],
    primarySource: AudioScheduledSourceNode
  ): void {
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      this.countdownCleanups.delete(cleanup);
      for (const src of sources) {
        try {
          src.onended = null;
          src.stop();
        } catch {
          // already stopped
        }
      }
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          // already disconnected
        }
      }
    };
    this.countdownCleanups.add(cleanup);
    primarySource.onended = cleanup;
  }

  public stopCountdownAudio(): void {
    const cleanups = Array.from(this.countdownCleanups);
    this.countdownCleanups.clear();
    for (const cleanup of cleanups) {
      cleanup();
    }
  }

  public playCountdownBeep(step: 3 | 2): void {
    if (this.muted || !this.sfxEnabled) return;
    const nodes = this.getOutputNode();
    if (!nodes) return;
    const { ctx, output } = nodes;

    const now = ctx.currentTime;
    const duration = 0.14;
    const freq = step === 3 ? 660 : 740;
    const peak = Math.max(0.001, this.sfxVolume * 0.28);

    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const harmonicGain = ctx.createGain();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'square';
    harmonic.frequency.setValueAtTime(freq * 2, now);
    harmonicGain.gain.setValueAtTime(0.18, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.008);
    env.gain.exponentialRampToValueAtTime(peak * 0.65, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(env);
    env.connect(output);

    this.registerCountdownCleanup(
      [osc, harmonic],
      [osc, harmonic, harmonicGain, env],
      osc
    );

    osc.start(now);
    harmonic.start(now);
    harmonic.stop(now + duration + 0.01);
    osc.stop(now + duration + 0.015);
  }

  public playRacingWhistle(): void {
    if (this.muted || !this.sfxEnabled) return;
    const nodes = this.getOutputNode();
    if (!nodes) return;
    const { ctx, output } = nodes;

    const now = ctx.currentTime;
    const duration = 0.42;
    const peak = Math.max(0.001, this.sfxVolume * 0.3);

    // Main pea-whistle carrier (~2.95–3.08 kHz)
    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(2880, now);
    carrier.frequency.exponentialRampToValueAtTime(3040, now + 0.045);
    carrier.frequency.setValueAtTime(3020, now + duration - 0.06);
    carrier.frequency.exponentialRampToValueAtTime(2820, now + duration);

    // Subtle triangle overtone for metallic whistle bite
    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(2900, now);
    overtone.frequency.exponentialRampToValueAtTime(3060, now + 0.045);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.22, now);

    // ~32 Hz LFO trill vibrato simulating the pea inside a racing whistle
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(32, now);
    const lfoFreqDepth = ctx.createGain();
    lfoFreqDepth.gain.setValueAtTime(145, now);

    lfo.connect(lfoFreqDepth);
    lfoFreqDepth.connect(carrier.frequency);
    lfoFreqDepth.connect(overtone.frequency);

    // Subtle filtered breath noise
    const breathSrc = ctx.createBufferSource();
    breathSrc.buffer = this.createNoiseBuffer(ctx, duration + 0.03);
    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'bandpass';
    breathFilter.frequency.setValueAtTime(3100, now);
    breathFilter.Q.setValueAtTime(3.5, now);
    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.0001, now);
    breathGain.gain.linearRampToValueAtTime(peak * 0.28, now + 0.02);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Whistle envelope
    const whistleGain = ctx.createGain();
    whistleGain.gain.setValueAtTime(0.0001, now);
    whistleGain.gain.linearRampToValueAtTime(peak, now + 0.02);
    whistleGain.gain.setValueAtTime(peak * 0.92, now + duration - 0.07);
    whistleGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    carrier.connect(whistleGain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(whistleGain);
    breathSrc.connect(breathFilter);
    breathFilter.connect(breathGain);
    breathGain.connect(output);
    whistleGain.connect(output);

    this.registerCountdownCleanup(
      [carrier, overtone, lfo, breathSrc],
      [
        carrier,
        overtone,
        overtoneGain,
        lfo,
        lfoFreqDepth,
        breathSrc,
        breathFilter,
        breathGain,
        whistleGain,
      ],
      carrier
    );

    lfo.start(now);
    overtone.start(now);
    breathSrc.start(now);
    carrier.start(now);

    lfo.stop(now + duration + 0.01);
    overtone.stop(now + duration + 0.01);
    breathSrc.stop(now + duration + 0.01);
    carrier.stop(now + duration + 0.02);
  }

  public playStartingGunshot(): void {
    if (this.muted || !this.sfxEnabled) return;
    const nodes = this.getOutputNode();
    if (!nodes) return;
    const { ctx, output } = nodes;

    const now = ctx.currentTime;
    const crackDur = 0.15;
    const thumpDur = 0.14;
    const baseLevel = Math.max(0.001, this.sfxVolume * 0.42);

    // High-passed / band-passed white-noise crack (~150ms)
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.createNoiseBuffer(ctx, crackDur + 0.03);

    const hpFilter = ctx.createBiquadFilter();
    hpFilter.type = 'highpass';
    hpFilter.frequency.setValueAtTime(950, now);

    const bpFilter = ctx.createBiquadFilter();
    bpFilter.type = 'bandpass';
    bpFilter.frequency.setValueAtTime(2100, now);
    bpFilter.Q.setValueAtTime(0.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(baseLevel, now + 0.004);
    noiseGain.gain.exponentialRampToValueAtTime(baseLevel * 0.35, now + 0.035);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + crackDur);

    noiseSrc.connect(hpFilter);
    hpFilter.connect(bpFilter);
    bpFilter.connect(noiseGain);
    noiseGain.connect(output);

    // Punchy low-end thump pitch-drop 160 Hz -> 40 Hz (~140ms)
    const thumpOsc = ctx.createOscillator();
    thumpOsc.type = 'triangle';
    thumpOsc.frequency.setValueAtTime(160, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(40, now + thumpDur);

    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(baseLevel * 0.95, now + 0.005);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + thumpDur);

    thumpOsc.connect(thumpGain);
    thumpGain.connect(output);

    this.registerCountdownCleanup(
      [noiseSrc, thumpOsc],
      [noiseSrc, hpFilter, bpFilter, noiseGain, thumpOsc, thumpGain],
      noiseSrc
    );

    thumpOsc.start(now);
    noiseSrc.start(now);

    thumpOsc.stop(now + thumpDur + 0.01);
    noiseSrc.stop(now + crackDur + 0.02);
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
      const nodes = this.getOutputNode();
      if (!nodes) return;
      const { ctx, output } = nodes;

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
      gain1.connect(output);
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
        gain2.connect(output);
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
