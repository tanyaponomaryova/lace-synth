// Shared fields retain the names used in the imported presets.
// Kick fields are metadata here: only Stems routes C1 to a drum.
const common = {
  oct: 0, tune: 0, length: 0.93, d: 0.36, curve: 'linear',
  mod: 'sine', ma: 0.003, mr: 0.2,
  type: 'lowpass', q: 0.7, fg: 0, slope: '-12',
  low: 0, lf: 250, mid: 0, hf: 2600, high: 0,
  drive: 0.25, dist: 0, vr: 5, vd: 0.09, vw: 0,
  cr: 1.5, cd: 0.5, cw: 0, td: 0.4, tw: 0,
  delay: 0.35, fb: 0.24, dw: 0, room: 1.8, damp: 0.015, rw: 0,
  pan: 0, width: 0.55, threshold: -16, ratioC: 3, ca: 0.015, rel: 0.2,
  kick: -8, kh: 46, ko: 3, kp: 0.045, kd: 0.35, kw: 'sine',
};

export const presets = {
  flowers: {
    ...common, wave: 'sine4', level: -13, a: 0.39, s: 0.7, r: 2.2,
    ratio: 2, index: 0.65, md: 0.25, ms: 0.06, cut: 6200, tr: 2,
  },
  leaves: {
    ...common, wave: 'sine', level: -9, a: 0.008, s: 0.28, r: 0.7,
    ratio: 1, index: 2.6, md: 0.43, ms: 0.12, cut: 3300, tr: 4,
  },
};

export const masterDefaults = {
  volume: 0,
  bpm: 96,
  vibrato: 6,
  bass: 0,
  treble: 0,
  width: 52,
  room: 12,
};

export const defaults = {
  stems: { volume: 0, cutoff: 650 },
  leaves: { volume: presets.leaves.level, cutoff: presets.leaves.cut },
  flowers: { volume: presets.flowers.level, cutoff: presets.flowers.cut },
};

export const maxFeedback = 0.6;

// Normalized Surface coordinates correspond to seconds on the Leaves envelope.
export const leafRange = { decay: 1, release: 2 };

export function leafEnvelope(point) {
  return {
    decay: Math.max(0.01, point.x * leafRange.decay),
    release: Math.max(0.02, point.y * leafRange.release),
  };
}

export function surfaceDefault(name) {
  const p = presets[name];
  return name === 'flowers' ? { x: p.dw, y: p.fb / maxFeedback } :
    { x: p.d / leafRange.decay, y: p.r / leafRange.release };
}

export function fmOptions(p) {
  return {
    oscillator: { type: p.wave },
    detune: p.oct * 1200 + p.tune,
    harmonicity: p.ratio,
    modulationIndex: p.index,
    modulation: { type: p.mod },
    envelope: {
      attack: p.a, decay: p.d, sustain: p.s, release: p.r, attackCurve: p.curve,
    },
    modulationEnvelope: { attack: p.ma, decay: p.md, sustain: p.ms, release: p.mr },
  };
}
