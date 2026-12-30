import * as Tone from 'tone';
import { voices } from './composition.js';
import { presets, fmOptions, leafEnvelope, maxFeedback } from './presets.js';
import { intensity } from './arrangement.js';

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

function createBass(cutoff) {
  const filter = new Tone.Filter(cutoff, 'lowpass');
  const bass = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.023, decay: 0.27, sustain: 0.72, release: 0.16 },
  });
  const vibrato = new Tone.Vibrato({ frequency: 4, maxDelay: 0.004, depth: 0 });
  const pulse = new Tone.Tremolo({
    frequency: 3,
    spread: 0,
    depth: 0,
  }).start();
  return {
    synth: bass,
    filter,
    effects: [vibrato, pulse, filter],
    gate: 1,
    axes: [vibrato.depth, pulse.depth],
    tempo: (bpm) => pulse.frequency.rampTo(bpm / 30, 0.05),
  };
}

function createFMVoice(name, cutoff) {
  const p = presets[name];
  const synth = new Tone.PolySynth(Tone.FMSynth, fmOptions(p));
  const filter = new Tone.Filter({
    frequency: cutoff,
    type: p.type,
    Q: p.q,
    gain: p.fg,
    rolloff: Number(p.slope),
  });
  const effects = [filter];
  if (p.low || p.mid || p.high)
    effects.push(
      new Tone.EQ3({
        low: p.low,
        mid: p.mid,
        high: p.high,
        lowFrequency: p.lf,
        highFrequency: p.hf,
      })
    );
  // Skip dry effects unless the Surface can bring them in during playback.
  if (p.dist)
    effects.push(new Tone.Distortion({ distortion: p.drive, wet: p.dist }));
  if (p.vw)
    effects.push(new Tone.Vibrato({ frequency: p.vr, depth: p.vd, wet: p.vw }));
  if (p.cw)
    effects.push(
      new Tone.Chorus({ frequency: p.cr, depth: p.cd, wet: p.cw }).start()
    );
  if (p.tw)
    effects.push(
      new Tone.Tremolo({ frequency: p.tr, depth: p.td, wet: p.tw }).start()
    );
  const echo =
    (name === 'flowers' || p.dw) &&
    new Tone.PingPongDelay({ delayTime: p.delay, feedback: p.fb, wet: p.dw });
  if (echo) effects.push(echo);
  if (p.rw)
    effects.push(
      new Tone.Reverb({ decay: p.room, preDelay: p.damp, wet: p.rw })
    );
  if (p.pan) effects.push(new Tone.Panner(p.pan));
  effects.push(
    new Tone.StereoWidener(p.width),
    new Tone.Compressor({
      threshold: p.threshold,
      ratio: p.ratioC,
      attack: p.ca,
      release: p.rel,
    })
  );
  return {
    synth,
    filter,
    effects,
    gate: p.length,
    axes: name === 'flowers' ? [echo.wet, echo.feedback] : null,
  };
}

function voice(name, settings, output) {
  const { synth, filter, effects, axes, tempo, gate } =
    name === 'stems'
      ? createBass(settings.cutoff)
      : createFMVoice(name, settings.cutoff);
  const fader = new Tone.Volume(settings.volume);
  synth.chain(...effects, fader, output);
  const kick =
    name === 'stems'
      ? new Tone.MembraneSynth({
          pitchDecay: 0.035,
          octaves: 3,
          volume: -3,
          envelope: { attack: 0.002, decay: 0.18, sustain: 0, release: 0.06 },
        }).connect(fader)
      : null;
  const active = new Map();
  let previous;
  return {
    tempo,
    set(key, value, time) {
      const param = key === 'volume' ? fader.volume : filter.frequency;
      param.rampTo(value, 0.03, time);
    },
    automate(point, time) {
      if (previous?.x === point.x && previous.y === point.y) return;
      previous = point;
      if (name === 'leaves') {
        synth.set({ envelope: leafEnvelope(point) });
        return;
      }
      // Cap the feedback so even the longest echo decays.
      axes[0].rampTo(point.x, 0.04, time);
      axes[1].rampTo(
        point.y * (name === 'flowers' ? maxFeedback : 1),
        0.04,
        time
      );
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
        if (kick && note.pitch === 'C1') {
          kick.triggerAttackRelease(
            'G1',
            0.12,
            time,
            intensity(name, bar, step)
          );
          continue;
        }
        if (active.has(note.pitch)) synth.triggerRelease(note.pitch, time);
        synth.triggerAttack(note.pitch, time, intensity(name, bar, step));
        active.set(note.pitch, step + note.length * gate);
      }
      // Only schedule the fractional remainder in advance, so tempo changes
      // still affect the full steps of a held note.
      for (const [pitch, end] of active) {
        if (end < step + 1) {
          synth.triggerRelease(
            pitch,
            time + (end - step) * Tone.Time('16n').toSeconds()
          );
          active.delete(pitch);
        }
      }
    },
    dispose() {
      kick?.dispose();
      for (const node of [synth, ...effects, fader]) node.dispose();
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
  const limiter = new Tone.Limiter(-1);
  const output = new Tone.Gain(0).toDestination();
  eq.chain(width, room, vibrato, volume, limiter, output);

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
    for (const channel of Object.values(channels)) channel.tempo?.(bpm);
  }
  tempo(master.bpm);

  return {
    channels,
    ready: room.ready,
    fadeIn() {
      output.gain.linearRampTo(1, 0.012, Tone.immediate());
    },
    async fadeOut() {
      // Wait for the audio clock to render the fade before freezing or disconnecting.
      const context = Tone.getContext().rawContext;
      const start = context.currentTime;
      output.gain.linearRampTo(0, 0.012, start);
      for (
        let i = 0;
        i < 6 &&
        context.state === 'running' &&
        context.currentTime < start + 0.012;
        i++
      ) {
        await new Promise((resolve) => setTimeout(resolve, 16));
      }
    },
    set(key, value) {
      if (key === 'bpm') return tempo(value);
      if (key === 'width') return width.width.rampTo(stereoWidth(value), 0.04);
      const scale = key === 'vibrato' || key === 'room' ? 100 : 1;
      params[key].rampTo(value / scale, 0.04);
    },
    dispose() {
      for (const channel of Object.values(channels)) channel.dispose();
      for (const node of [eq, width, room, vibrato, volume, limiter, output])
        node.dispose();
    },
  };
}
