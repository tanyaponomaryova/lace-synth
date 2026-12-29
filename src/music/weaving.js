import { totalSteps, voices } from './composition.js'
import { intensity } from './arrangement.js'

// Snapshot the actual scheduled attacks. Subsequent edits in the sequencer
// or changes to a fader must never alter the stitches already made.
export function captureStep(player, bar, step, elapsed) {
  const { volume, vibrato } = player.master
  const beat = { bar, step, volume, vibrato, energy: 0 }
  for (const name of voices) {
    const { volume, cutoff } = player.tracks[name]
    const notes = player.score[bar][name].filter(n => name !== 'stems' || n.pitch !== 'C1')
    const attacks = notes.filter(n => n.start === step).map(({ pitch, length }) => ({ pitch, length }))
    const active = notes.some(n => n.start <= step && step < n.start + n.length)
    const { x, y } = player.point(name, elapsed)
    beat[name] = { volume, cutoff, x, y, attacks }
    if (active) beat.energy += intensity(name, bar, step) * Math.max(0, 1 + volume / 60) / voices.length
  }
  return beat
}

export class Weaving {
  pending = []
  history = []

  schedule(time, beat, loop) {
    this.pending.push({ time, beat, loop })
    if (this.pending.length > totalSteps) this.pending.shift()
  }

  advance(now) {
    while (this.pending.length && this.pending[0].time <= now) {
      const { beat, loop } = this.pending.shift()
      if (loop || this.history.length === totalSteps) this.history = []
      this.history.push(beat)
    }
    return this.history
  }

  reset(keepHistory = false) {
    this.pending = []
    if (!keepHistory) this.history = []
  }
}
