import { surfaceDefault } from './presets.js'
import { barsPerSection, sections, sectionSteps, totalSteps } from './composition.js'
import { STEPS } from '../components/Sequencer/pattern.js'
import { blend, clamp } from '../components/Surface/geometry.js'

// Musical time keeps running across jumps. Both the audio scheduler (ahead)
// and the playhead (now) can query the same two positions.
export class Timeline {
  constructor(section = 0) {
    this.origin = { at: 0, start: section * sectionSteps }
    this.jump = null
  }

  queue(section, elapsed) {
    if (this.jump && this.jump.at <= elapsed) this.origin = this.jump
    const at = (Math.floor(elapsed / STEPS) + 1) * STEPS
    this.jump = { at, start: section * sectionSteps }
  }

  position(elapsed) {
    const anchor = this.jump && elapsed >= this.jump.at ? this.jump : this.origin
    return (anchor.start + elapsed - anchor.at) % totalSteps
  }

  pending(elapsed) {
    return this.jump && elapsed < this.jump.at ? this.jump.start / sectionSteps : null
  }
}

// Eight dynamic control points per section, independent of the user faders.
const levels = {
  stems:   [.47,.52,.57,.60,.63,.66,.68,.72, .87,.83,.88,.86,.92,.89,.92,.95, .98,.94,.96,.96,1,.97,.96,.82, .76,.71,.67,.62,.56,.52,.43,.28],
  leaves:  [.21,.27,.31,.36,.38,.43,.47,.54, .58,.56,.61,.58,.64,.65,.68,.72, .81,.78,.84,.76,.86,.82,.83,.68, .59,.56,.51,.47,.42,.37,.31,.22],
  flowers: [.35,.35,.35,.35,.35,.35,.35,.35, .58,.52,.64,.55,.64,.68,.65,.74, .93,.84,.91,.85,.98,.89,.93,.84, .71,.65,.59,.56,.50,.44,.34,.25]
}

export function intensity(name, bar, step) {
  const accent = step % 8 === 0 ? 1 : step % 4 === 0 ? 0.94 : step % 2 === 0 ? 0.87 : 0.77
  const curve = levels[name]
  const count = curve.length / sections.length
  const offset = Math.floor(bar / barsPerSection) * count
  const t = (bar % barsPerSection) / Math.max(1, barsPerSection - 1) * (count - 1)
  const low = curve[offset + Math.floor(t)]
  const high = curve[offset + Math.ceil(t)]
  return (low + (high - low) * (t - Math.floor(t))) * accent
}

function autoPoint(name, position) {
  if (name !== 'stems') return surfaceDefault(name)
  const bar = position / STEPS
  const wave = period => (1 - Math.cos(2 * Math.PI * bar / period)) / 2
  const bloom = (1 - Math.cos(2 * Math.PI * (position / totalSteps - 3 / 32))) / 2
  return { x: 0.08 + 0.56 * bloom, y: 0.06 + 0.23 * wave(4) }
}

export const returnSteps = 2 * STEPS

export function effectPosition(name, timeline, elapsed, hand) {
  const { jump, origin } = timeline
  let point = autoPoint(name, timeline.position(elapsed))
  if (jump && elapsed >= jump.at && elapsed < jump.at + STEPS) {
    const old = autoPoint(name, origin.start + elapsed - origin.at)
    point = blend(old, point, (elapsed - jump.at) / STEPS)
  }
  if (!hand) return point
  if (hand.released === null) return hand.point
  return blend(hand.point, point, clamp((elapsed - hand.released) / returnSteps))
}

// Open over Part II, sustain through III, settle back during IV.
export function leafCutoff(base, bar) {
  const section = bar / barsPerSection
  const mix = clamp(Math.min(section - 1, 4 - section))
  return base + Math.round((12000 - base) * mix / 50) * 50
}
