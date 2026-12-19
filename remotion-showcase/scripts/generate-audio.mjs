import fs from "node:fs";
import path from "node:path";

const SAMPLE_RATE = 44100;
const DURATION_SEC = 36.0;
const NUM_SAMPLES = Math.floor(SAMPLE_RATE * DURATION_SEC);
const NUM_CHANNELS = 2;

// Minimalist warm keynote chord progression (Hz): Fmaj9 -> Cmaj9 -> Am9 -> G6 -> Fmaj9 -> Cmaj9
const CHORDS = [
  { start: 0.0, end: 6.0, notes: [174.61, 220.0, 261.63, 329.63, 392.0] },
  { start: 6.0, end: 12.0, notes: [130.81, 196.0, 246.94, 293.66, 329.63] },
  { start: 12.0, end: 18.0, notes: [110.0, 164.81, 246.94, 261.63, 329.63] },
  { start: 18.0, end: 24.0, notes: [196.0, 246.94, 293.66, 329.63, 440.0] },
  { start: 24.0, end: 30.0, notes: [174.61, 220.0, 261.63, 329.63, 392.0] },
  { start: 30.0, end: 36.0, notes: [130.81, 196.0, 261.63, 329.63, 392.0] },
];

// Scene entry cues aligned to exact TransitionSeries boundaries (in seconds)
const CUES = [
  { t: 0.08, freq: 523.25, gain: 0.09, decay: 0.65 },   // Scene 1 FinVoice. reveal
  { t: 5.0, freq: 587.33, gain: 0.08, decay: 0.55 },    // Scene 2 Gemini 4 Live PTT
  { t: 11.33, freq: 659.25, gain: 0.08, decay: 0.55 },  // Scene 3 Dashboard Scroll
  { t: 17.67, freq: 783.99, gain: 0.085, decay: 0.65 }, // Scene 4 90D Forecast Cone
  { t: 23.67, freq: 659.25, gain: 0.08, decay: 0.55 },  // Scene 5 Gemini 3.8 Flash Advisor
  { t: 29.0, freq: 587.33, gain: 0.075, decay: 0.55 },  // Scene 6 Goals Vault
  { t: 32.67, freq: 523.25, gain: 0.1, decay: 1.1 },    // Scene 7 End Lockup
  { t: 33.0, freq: 783.99, gain: 0.065, decay: 1.2 },   // Harmonic fifth resolve
];

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

const dataSize = NUM_SAMPLES * NUM_CHANNELS * 2;
const buf = Buffer.alloc(44 + dataSize);

// RIFF / WAVE header
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + dataSize, 4);
buf.write("WAVE", 8);
buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20); // PCM
buf.writeUInt16LE(NUM_CHANNELS, 22);
buf.writeUInt32LE(SAMPLE_RATE, 24);
buf.writeUInt32LE(SAMPLE_RATE * NUM_CHANNELS * 2, 28);
buf.writeUInt16LE(NUM_CHANNELS * 2, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(dataSize, 40);

let offset = 44;
for (let i = 0; i < NUM_SAMPLES; i += 1) {
  const t = i / SAMPLE_RATE;

  // Global envelope: smooth 0.6s fade-in, 1.4s fade-out
  const env = smoothstep(0, 0.6, t) * (1 - smoothstep(DURATION_SEC - 1.4, DURATION_SEC, t));

  // Warm ambient chord pad with crossfade between chords
  let padL = 0;
  let padR = 0;
  for (const ch of CHORDS) {
    if (t < ch.start - 0.8 || t > ch.end + 0.8) continue;
    const wIn = smoothstep(ch.start - 0.6, ch.start + 0.6, t);
    const wOut = 1 - smoothstep(ch.end - 0.6, ch.end + 0.6, t);
    const w = wIn * wOut;
    if (w <= 0.0001) continue;

    for (let n = 0; n < ch.notes.length; n += 1) {
      const f = ch.notes[n];
      const breathe = 0.86 + 0.14 * Math.sin(2 * Math.PI * (0.22 + n * 0.05) * t);
      const s1L = Math.sin(2 * Math.PI * f * t);
      const s1R = Math.sin(2 * Math.PI * (f * 1.0018) * t + 0.4);
      const s2 = 0.18 * Math.sin(2 * Math.PI * (f * 2) * t);
      const amp = (n === 0 ? 0.032 : 0.022) * w * breathe;
      padL += (s1L + s2) * amp;
      padR += (s1R + s2) * amp;
    }
  }

  // Subtle crystalline scene transition chimes + micro click transient
  let fxL = 0;
  let fxR = 0;
  for (const cue of CUES) {
    const dt = t - cue.t;
    if (dt < 0 || dt > cue.decay * 3.5) continue;
    const att = smoothstep(0, 0.008, dt);
    const rel = Math.exp(-dt / cue.decay);
    const chime =
      (Math.sin(2 * Math.PI * cue.freq * dt) +
        0.3 * Math.sin(2 * Math.PI * cue.freq * 2.0 * dt) * Math.exp(-dt / 0.16)) *
      att *
      rel *
      cue.gain;
    // Ultra-crisp 6ms tactile tick at onset
    const tick = dt < 0.007 ? Math.sin(2 * Math.PI * 1900 * dt) * Math.exp(-dt / 0.0022) * 0.035 : 0;
    fxL += chime * 0.95 + tick;
    fxR += chime * 1.05 + tick;
  }

  const outL = Math.tanh((padL + fxL) * env * 1.15);
  const outR = Math.tanh((padR + fxR) * env * 1.15);

  buf.writeInt16LE(Math.round(clamp(outL, -0.98, 0.98) * 32767), offset);
  buf.writeInt16LE(Math.round(clamp(outR, -0.98, 0.98) * 32767), offset + 2);
  offset += 4;
}

const outPath = path.join("D:\\Workspace\\Projects\\fv-vid\\public\\assets", "soundtrack.wav");
fs.writeFileSync(outPath, buf);
console.log(`SOUNDTRACK_OK size=${buf.length} bytes duration=${DURATION_SEC}s`);
