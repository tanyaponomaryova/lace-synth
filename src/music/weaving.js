import { totalSteps, voices } from './composition.js'
import { intensity } from './arrangement.js'

// Snapshot the actual scheduled attacks. Subsequent edits in the sequencer
// or changes to a fader must never alter the stitches already made.
export function captureStep(player, bar, step, elapsed) {
  const { volume, vibrato } = player.master
  const beat = { bar, step, volume, vibrato, energy: 0 }
  for (const name of voices) {
    const { volume, cutoff: base } = player.tracks[name]
    const cutoff = name === 'leaves' ? player.leafFrequency?.(bar) ?? base : base
    const attacks = []
    let active = false
    for (const { pitch, start, length } of player.score[bar][name]) {
      if (start > step || (name === 'stems' && pitch === 'C1')) continue
      if (start === step) attacks.push({ pitch, length })
      if (step < start + length) active = true
    }
    const { x, y } = player.point(name, elapsed)
    beat[name] = { volume, cutoff, x, y, attacks }
    if (active) beat.energy += intensity(name, bar, step) * Math.max(0, 1 + volume / 60) / voices.length
  }
  return beat
}

export class Weaving {
  pending = []
  history = []
  offset = 0

  schedule(time, beat, loop) {
    this.pending.push({ time, beat, loop })
    if (this.pending.length > totalSteps) this.pending.shift()
  }

  advance(now) {
    while (this.pending.length && this.pending[0].time <= now) {
      const { beat, loop } = this.pending.shift()
      if (loop || this.offset + this.history.length === totalSteps) {
        this.history = []
        this.offset = 0
      }
      this.history.push(beat)
    }
    return this.history
  }

  // Trim only at complete phrase boundaries so resize can replay the visible motifs.
  discardBefore(step) {
    const count = Math.min(this.history.length, step - this.offset)
    if (count <= 0) return
    this.history.splice(0, count)
    this.offset += count
  }

  reset(keepHistory = false) {
    this.pending = []
    if (!keepHistory) {
      this.history = []
      this.offset = 0
    }
  }
}
