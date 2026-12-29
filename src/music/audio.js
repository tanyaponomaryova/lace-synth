import * as Tone from 'tone';
import { voices } from './composition.js';
import { intensity } from './arrangement.js';

export const masterDefaults = {
  volume: -5,
  bpm: 96,
  vibrato: 6,
  bass: 0,
  treble: 0,
  width: 52,
  room: 12,
};

export const defaults = {
  stems: { volume: -12, cutoff: 650 },
  leaves: { volume: -16, cutoff: 3200 },
  flowers: { volume: -17, cutoff: 7600 },
};

function createSource(name) {
  switch (name) {
    case 'stems': {
      const bass = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.023, decay: 0.27, sustain: 0.72, release: 0.16 },
      });
      const drive = new Tone.Distortion({ distortion: 0.19, wet: 0 });
      const pulse = new Tone.Tremolo({
        frequency: 3,
        spread: 0,
        depth: 0,
      }).start();
      return {
        synth: bass,
        effects: [drive, pulse],
        axes: [drive.wet, pulse.depth],
        tempo: (bpm) => pulse.frequency.rampTo(bpm / 30, 0.05),
      };
    }
    case 'leaves': {
      const pluck = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine4' },
        envelope: { attack: 0.016, decay: 0.24, sustain: 0.24, release: 0.46 },
      });
      const chorus = new Tone.Chorus({
        frequency: 1.2,
        delayTime: 3.2,
        depth: 0.5,
      }).start();
      const sway = new Tone.AutoPanner({ frequency: 0.2, depth: 0 }).start();
      return {
        synth: pluck,
        effects: [chorus, sway],
        axes: [chorus.wet, sway.depth],
        tempo: (bpm) => sway.frequency.rampTo(bpm / 480, 0.06),
      };
    }
    case 'flowers': {
      const bell = new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 3.01,
        modulationIndex: 1.4,
        oscillator: { type: 'sine' },
        modulation: { type: 'sine' },
        envelope: { attack: 0.012, decay: 0.35, sustain: 0.35, release: 0.64 },
        modulationEnvelope: {
          attack: 0.005,
          decay: 0.21,
          sustain: 0.05,
          release: 0.3,
        },
      });
      const echo = new Tone.PingPongDelay({
        delayTime: '8n.',
        feedback: 0.2,
        wet: 0,
      });
      return {
        synth: bell,
        effects: [echo],
        axes: [echo.wet, echo.feedback],
        tempo: (bpm) => echo.delayTime.rampTo(45 / bpm, 0.15),
      };
    }
  }
}

function voice(name, settings, output) {
  const { synth, effects, axes, tempo } = createSource(name);
  const filter = new Tone.Filter(settings.cutoff, 'lowpass');
  const fader = new Tone.Volume(settings.volume);
  synth.chain(...effects, filter, fader, output);
  const active = new Map();
  return {
    tempo,
    set(key, value) {
      const param = key === 'volume' ? fader.volume : filter.frequency;
      param.rampTo(value, 0.03);
    },
    automate(point, time) {
      // Cap the feedback so even the longest echo decays.
      axes[0].rampTo(point.x, 0.04, time);
      axes[1].rampTo(point.y * (name === 'flowers' ? 0.6 : 1), 0.04, time);
    },
    play(notes, bar, step, time) {
      // Releases follow the grid even if the tempo changes during a long note.
      for (const [pitch, end] of active) {
        if (step === 0 || step >= end) {
          synth.triggerRelease(pitch, time);
          active.delete(pitch);
        }
      }
      for (const note of notes) {
        if (note.start !== step) continue;
        if (active.has(note.pitch)) synth.triggerRelease(note.pitch, time);
        synth.triggerAttack(note.pitch, time, intensity(name, bar, step));
        active.set(note.pitch, step + note.length);
      }
    },
    dispose() {
      for (const node of [synth, ...effects, filter, fader]) node.dispose();
    },
  };
}

// Full side-only output would cancel the bass. Keep the centre audible
// above the neutral position (50%) even at maximum stereo width.
function stereoWidth(percent) {
  return percent <= 50 ? percent / 100 : 0.5 + (percent - 50) / 200;
}

export function createMixer(tracks, master) {
  const eq = new Tone.EQ3({ low: master.bass, high: master.treble });
  const width = new Tone.StereoWidener(stereoWidth(master.width));
  const room = new Tone.Reverb({
    decay: 2.1,
    preDelay: 0.026,
    wet: master.room / 100,
  });
  const vibrato = new Tone.Vibrato({
    frequency: 4.4,
    maxDelay: 0.002,
    depth: master.vibrato / 100,
  });
  const volume = new Tone.Volume(master.volume);
  const limiter = new Tone.Limiter(-1).toDestination();
  eq.chain(width, room, vibrato, volume, limiter);

  const channels = Object.fromEntries(
    voices.map((name) => [name, voice(name, tracks[name], eq)])
  );
  const params = {
    volume: volume.volume,
    vibrato: vibrato.depth,
    bass: eq.low,
    treble: eq.high,
    room: room.wet,
  };
  function tempo(bpm) {
    Tone.getTransport().bpm.value = bpm;
    for (const channel of Object.values(channels)) channel.tempo(bpm);
  }
  tempo(master.bpm);

  return {
    channels,
    set(key, value) {
      if (key === 'bpm') return tempo(value);
      if (key === 'width') return width.width.rampTo(stereoWidth(value), 0.04);
      const scale = key === 'vibrato' || key === 'room' ? 100 : 1;
      params[key].rampTo(value / scale, 0.04);
    },
    dispose() {
      for (const channel of Object.values(channels)) channel.dispose();
      for (const node of [eq, width, room, vibrato, volume, limiter])
        node.dispose();
    },
  };
}
