#!/usr/bin/env node
/**
 * Zero-dependency 16-bit mono PCM WAV synthesizer for Gecko Dash trailer SFX.
 * Generates 4 crisp, compact 44.1 kHz 16-bit arcade SFX into trailer/public/audio/sfx/.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'audio', 'sfx');

const SAMPLE_RATE = 44100;
const NUM_CHANNELS = 1;
const BITS_PER_SAMPLE = 16;

/**
 * Encode normalized Float32 samples [-1, 1] into a 16-bit mono PCM WAV Buffer.
 */
function encodeWav(samples) {
  const numSamples = samples.length;
  const blockAlign = (NUM_CHANNELS * BITS_PER_SAMPLE) / 8;
  const byteRate = SAMPLE_RATE * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF chunk descriptor
  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8, 'ascii');

  // fmt sub-chunk
  buffer.write('fmt ', 12, 'ascii');
  buffer.writeUInt32LE(16, 16); // PCM subchunk size
  buffer.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  buffer.writeUInt16LE(NUM_CHANNELS, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(BITS_PER_SAMPLE, 34);

  // data sub-chunk
  buffer.write('data', 36, 'ascii');
  buffer.writeUInt32LE(dataSize, 40);

  // Normalize peak to 0.88 to prevent clipping while staying punchy
  let peak = 0;
  for (let i = 0; i < numSamples; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }
  const gain = peak > 0 ? 0.88 / peak : 1;

  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] * gain));
    const int16 = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
    buffer.writeInt16LE(int16, 44 + i * 2);
  }

  return buffer;
}

/** Smooth short fade-in/out to eliminate clicks at boundaries. */
function applyEdgeFades(samples, fadeInSec = 0.003, fadeOutSec = 0.01) {
  const fadeIn = Math.min(samples.length, Math.floor(fadeInSec * SAMPLE_RATE));
  const fadeOut = Math.min(samples.length, Math.floor(fadeOutSec * SAMPLE_RATE));
  for (let i = 0; i < fadeIn; i++) {
    samples[i] *= i / fadeIn;
  }
  for (let i = 0; i < fadeOut; i++) {
    const idx = samples.length - 1 - i;
    samples[idx] *= i / fadeOut;
  }
  return samples;
}

/** Pulse wave with configurable duty cycle (0.5 = square, 0.25 = NES pulse). */
function pulse(phase, duty = 0.25) {
  const p = phase - Math.floor(phase);
  return p < duty ? 1 : -1;
}

/** Triangle wave (16-bit bass / shimmer harmonic). */
function triangle(phase) {
  const p = phase - Math.floor(phase);
  return 4 * Math.abs(p - 0.5) - 1;
}

/** Sawtooth wave (punchy synth sting). */
function saw(phase) {
  const p = phase - Math.floor(phase);
  return 2 * p - 1;
}

/**
 * 1. blip-start.wav — Crisp arcade coin/start chime (B5 -> E6, ~0.36s).
 */
function synthBlipStart() {
  const duration = 0.36;
  const total = Math.floor(duration * SAMPLE_RATE);
  const samples = new Float32Array(total);
  const splitTime = 0.075;

  let phase1 = 0;
  let phase2 = 0;
  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE;
    const isSecond = t >= splitTime;
    const freq = isSecond ? 1318.51 : 987.77; // E6 : B5
    const localT = isSecond ? t - splitTime : t;
    const env = isSecond
      ? Math.exp(-localT * 10.5)
      : Math.exp(-localT * 14.0);

    phase1 += freq / SAMPLE_RATE;
    phase2 += (freq * 2) / SAMPLE_RATE;

    const body = pulse(phase1, 0.25) * 0.62 + triangle(phase1) * 0.28;
    const sparkle = pulse(phase2, 0.5) * 0.1 * Math.exp(-localT * 24);
    samples[i] = (body + sparkle) * env;
  }
  return applyEdgeFades(samples, 0.002, 0.015);
}

/**
 * 2. wipe-whoosh.wav — Retro 16-bit pixel sweep + stepped noise burst (~0.24s).
 */
function synthWipeWhoosh() {
  const duration = 0.24;
  const total = Math.floor(duration * SAMPLE_RATE);
  const samples = new Float32Array(total);

  // Deterministic 15-bit LFSR for authentic retro noise
  let lfsr = 0x5a3c;
  let noiseVal = 0;
  let phase = 0;
  let lp = 0;

  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE;
    const u = t / duration; // 0..1

    // Quantized pitch sweep (stepped every 12ms for pixel feel)
    const stepU = Math.floor(u * 14) / 14;
    const freq = 240 + stepU * stepU * 1180;
    phase += freq / SAMPLE_RATE;

    // Update LFSR at stepped rate for crunchy retro whoosh texture
    const holdSamples = Math.max(2, Math.floor(14 - u * 11));
    if (i % holdSamples === 0) {
      const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
      lfsr = (lfsr >> 1) | (bit << 14);
      noiseVal = (lfsr & 1) ? 1 : -1;
    }

    // Simple 1-pole low-pass opening up through the sweep
    const alpha = 0.06 + u * 0.34;
    lp += alpha * (noiseVal - lp);

    // Bell-shaped punchy envelope
    const attack = Math.min(1, u / 0.18);
    const decay = Math.pow(1 - u, 1.45);
    const env = attack * decay;

    const tone = pulse(phase, 0.25) * 0.38 + triangle(phase * 0.5) * 0.22;
    samples[i] = (tone + lp * 0.55) * env;
  }
  return applyEdgeFades(samples, 0.003, 0.012);
}

/**
 * 3. verify-chime.wav — Triumphant 16-bit rising arpeggio C5-E5-G5-C6 (~0.52s).
 */
function synthVerifyChime() {
  const notes = [
    { freq: 523.25, start: 0.0, len: 0.075 }, // C5
    { freq: 659.25, start: 0.065, len: 0.075 }, // E5
    { freq: 783.99, start: 0.13, len: 0.075 }, // G5
    { freq: 1046.5, start: 0.195, len: 0.325 }, // C6 (triumphant hold)
  ];
  const duration = 0.52;
  const total = Math.floor(duration * SAMPLE_RATE);
  const samples = new Float32Array(total);

  for (const note of notes) {
    const startIdx = Math.floor(note.start * SAMPLE_RATE);
    const lenSamples = Math.floor(note.len * SAMPLE_RATE);
    let phase = 0;
    let subPhase = 0;

    for (let j = 0; j < lenSamples && startIdx + j < total; j++) {
      const localT = j / SAMPLE_RATE;
      const isFinal = note.freq > 1000;
      const env = isFinal
        ? Math.exp(-localT * 6.2)
        : Math.exp(-localT * 18.0);

      phase += note.freq / SAMPLE_RATE;
      subPhase += (note.freq * 0.5) / SAMPLE_RATE;

      const lead = pulse(phase, 0.25) * 0.55 + triangle(phase) * 0.3;
      const sub = triangle(subPhase) * (isFinal ? 0.28 : 0.14);
      const attack = Math.min(1, localT / 0.004);
      samples[startIdx + j] += (lead + sub) * env * attack;
    }
  }
  return applyEdgeFades(samples, 0.002, 0.02);
}

/**
 * 4. alert-red.wav — Urgent 16-bit synth sting for Red Market switch (~0.32s).
 */
function synthAlertRed() {
  const duration = 0.32;
  const total = Math.floor(duration * SAMPLE_RATE);
  const samples = new Float32Array(total);

  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE;
    // Two tight warning hits: G4 (392 Hz) -> Db4 (277.18 Hz) tritone drop with downward glide
    const secondHit = t >= 0.11;
    const localT = secondHit ? t - 0.11 : t;
    const baseFreq = secondHit
      ? 277.18 * Math.exp(-localT * 1.4)
      : 392.0 * Math.exp(-localT * 0.8);

    p1 += baseFreq / SAMPLE_RATE;
    p2 += (baseFreq * 1.503) / SAMPLE_RATE; // gritty slightly detuned fifth

    const env = secondHit
      ? Math.exp(-localT * 9.5)
      : Math.exp(-localT * 18.0);

    const attack = Math.min(1, localT / 0.003);
    const sig = saw(p1) * 0.52 + pulse(p1, 0.5) * 0.3 + saw(p2) * 0.22;
    samples[i] = sig * env * attack;
  }
  return applyEdgeFades(samples, 0.002, 0.015);
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const targets = [
    ['blip-start.wav', synthBlipStart()],
    ['wipe-whoosh.wav', synthWipeWhoosh()],
    ['verify-chime.wav', synthVerifyChime()],
    ['alert-red.wav', synthAlertRed()],
  ];

  for (const [filename, samples] of targets) {
    const outPath = path.join(OUT_DIR, filename);
    const wav = encodeWav(samples);
    fs.writeFileSync(outPath, wav);
    console.log(
      `Generated ${filename}: ${wav.length} bytes (${(samples.length / SAMPLE_RATE).toFixed(2)}s)`,
    );
  }
}

main();
