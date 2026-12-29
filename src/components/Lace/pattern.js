import { rows, totalSteps } from '../../music/composition.js'
import { STEPS } from '../Sequencer/pattern.js'

export const height = totalSteps / STEPS * 4
const turn = Math.PI * 2
const clamp = x => Math.max(0, Math.min(1, x))
const density = db => clamp(1 + db / 60)
const brightness = hz => clamp(Math.log(hz / 100) / Math.log(120))

// Draw on the lattice, not in screen pixels. Every mark is one whole cell.
export function createPattern(width, fill) {
  let index = 0, lastPitch, lean = 0, tilt = 0, previous
  let side = 1, petals = [], echo = 0, feedback = 0
  let thickness = 1, anchor
  const reserved = new Uint8Array(width * height)
  const factor = Math.min(1, Math.sqrt(width / 485))
  const margin = Math.min(25 * factor, width * 0.26)
  const used = new Uint8Array(width * height)
  const passes = Math.max(4, Math.min(8, Math.round(1750 / width)))

  function cell(x, y, amount, core = false) {
    x = Math.round(x)
    y = Math.round(y)
    if (reserved[y * width + x] || x < 8 || x >= width - 8 || y < 2 || y >= height - 2 || amount <= 0) return
    // Ordered openwork keeps the line legible as the voice fades.
    const threshold = ((x * 7 + y * 11 + (x % 2) * 5) % 17) / 17
    if (threshold < amount * (core ? 1.65 : 1.31)) {
      used[y * width + x] = 1
      fill(x, y)
    }
  }

  function line(a, b, radius, amount) {
    const dx = b.x - a.x, dy = b.y - a.y
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2))
    for (let i = 0; i <= steps; i++) {
      const x = a.x + dx * i / steps, y = a.y + dy * i / steps
      cell(x, y, amount, true)
      for (let u = Math.ceil(x - radius); u <= x + radius; u++) {
        for (let v = Math.ceil(y - radius); v <= y + radius; v++) {
          if ((u - x) ** 2 + (v - y) ** 2 <= radius ** 2) cell(u, v, amount)
        }
      }
    }
  }

  // A leaf bends along its midrib. Longer notes open a broader blade.
  function leaves(point, voice) {
    const n = voice.attacks.length
    if (!n) return
    const amount = density(voice.volume)
    const dir = point.y > height - 19 ? -1 : point.y < 20 ? 1 : side
    const size = factor * (0.42 + brightness(voice.cutoff))
    voice.attacks.forEach(({ pitch, length }, i) => {
      const high = 1 - rows.leaves.indexOf(pitch) / (rows.leaves.length - 1)
      const spread = (i - (n - 1) / 2) * Math.min(0.82, 2.45 / n)
      const angle = dir * (Math.PI / 2 + spread + 0.6 * Math.sin(index * 0.19))
      const c = Math.cos(angle), s = Math.sin(angle)
      const scale = size * (n === 1 ? 1.08 : i === 1 ? 0.94 : 0.63)
      const L = (6 + 14 * voice.y + 0.4 * length) * scale
      const B = L * (0.17 + voice.x * 0.29 - high * 0.095)
      const bend = L * (high - 0.5) * 0.45
      const base = { x: point.x + 3 * scale * c, y: point.y + 3 * scale * s }
      line(point, base, 0.38, amount)
      const extent = Math.ceil(L + B)
      for (let x = -extent; x <= extent; x++) {
        for (let y = -extent; y <= extent; y++) {
          const t = (x*c + y*s) / L
          if (t <= 0 || t >= 1) continue
          const arc = Math.sin(Math.PI * t)
          const r = Math.abs(y*c - x*s - bend * arc)
          if (r > B * arc ** (0.65 + 0.5 * high)) continue
          if (B > 1.7 && t > 0.14 && t < 0.78 && r < 0.56) continue
          cell(base.x + x, base.y + y, amount, r < 1)
        }
      }
    })
    side = -side
  }

  // Curl the centre into a spiral. Each attack adds a folded petal
  // on one of the concentric whorls, with open mesh between folds.
  function flower(center, scale) {
    const n = petals.length
    const angle = index * 0.21
    const tilt = 0.24 * Math.sin(angle)
    const aspect = 0.87 + 0.12 * Math.cos(angle)
    const layers = n >= 10 ? 3 : n >= 4 ? 2 : 1
    const counts = layers === 3 ? [3, 4, n - 7] : layers === 2 ? [2, n - 2] : [n]
    let start = 0
    const R = 17 * scale
    for (let j = 0; j < layers; j++) {
      const count = counts[j]
      const extent = Math.ceil(R * 1.34)
      const depth = 0.83 / layers
      for (let y = -extent; y <= extent; y++) {
        for (let x = -extent; x <= extent; x++) {
          const a = Math.atan2(y / aspect, x + tilt * y)
          const r = Math.hypot(x + tilt * y, y / aspect) / R
            + 0.055 * Math.sin(3 * a + angle) + 0.04 * Math.cos(5 * a - angle)
          const theta = a + angle + j * 2.4 + r * 0.9
          const u = (theta / turn + 5) % 1 * count
          const { length, amount } = petals[start + Math.floor(u)]
          const t = u % 1
          const arc = Math.sin(Math.PI * t)
          const outer = 0.17 + depth * (j + 0.37 + 0.53 * Math.sqrt(arc) + 0.08 * Math.sqrt(length))
          const inner = outer - depth * (0.14 + 0.57 * arc + 0.12 * Math.sin(theta * 2))
          if (t > 0.045 && t < 0.955 && r <= outer && r >= inner) {
            cell(center.x + x, center.y + y, amount, false)
          }
        }
      }
      start += count
    }
    for (let i = 0; i < 50; i++) {
      const theta = angle + i * 0.16
      const radius = scale * i / 13
      cell(center.x + radius * Math.cos(theta), center.y + radius * Math.sin(theta), petals[0].amount, true)
    }
  }

  function freeSpace(point) {
    let best, lowest = Infinity
    const reach = 28 * factor
    for (let i = 0; i < 24; i++) {
      const angle = turn * i / 24
      const x = Math.round(point.x + Math.cos(angle) * reach)
      const y = Math.round(point.y + Math.sin(angle) * reach)
      const clearance = Math.min(x - 8, width - x - 9, y - 2, height - y - 3)
      let cost = Math.max(0, 18 * factor - clearance) * 30 + Math.abs(Math.cos(angle)) * 30 + 90 * Math.sin(angle)
      for (let v = -16; v <= 16; v++) {
        for (let u = -16; u <= 16; u++) {
          const key = (y + Math.round(v * factor)) * width + x + Math.round(u * factor)
          if (used[key] || reserved[key]) cost++
        }
      }
      if (cost < lowest) {
        best = { x, y }
        lowest = cost
      }
    }
    return best
  }

  function stalk(point, center, size, amount) {
    const dx = center.x - point.x, dy = center.y - point.y
    const end = 1 - Math.min(0.9, size * 15 / Math.hypot(dx, dy))
    let last = point
    for (let i = 1; i <= 12; i++) {
      const t = i / 12 * end
      const p = { x: point.x + dx * t + dy * t * (end - t) * 0.48, y: point.y + dy * t }
      line(last, p, 0.52, amount)
      last = p
    }
  }

  function bloom(point, voice) {
    if (!anchor || index % (2 * STEPS) === STEPS) anchor = point
    for (const note of voice.attacks) {
      petals.push({ length: note.length, amount: density(voice.volume) })
    }
    if (petals.length && voice.x > 0.001) {
      echo = Math.max(voice.x, echo)
      feedback = Math.max(voice.y, feedback)
    }
    if ((index + 1) % (2 * STEPS) || !petals.length) return
    // The branch starts halfway through the phrase, away from sharp turns.
    point = anchor
    const center = freeSpace(point)
    const dir = Math.sign(center.y - point.y) || 1
    stalk(point, center, factor, petals[0].amount)
    flower(center, factor)
    const gap = Math.round(17 * factor)
    for (let v = -gap; v <= gap; v++) {
      for (let u = -gap; u <= gap; u++) {
        if (u*u + v*v < gap*gap) reserved[(center.y + v) * width + center.x + u] = 1
      }
    }
    if (echo > 0) {
      const copies = 1 + Math.round(2 * feedback)
      for (let i = 0; i < copies; i++) {
        const dx = (i % 2 ? -1 : 1) * (25 + Math.floor(i / 2) * 10)
        const bud = {
          x: Math.max(12, Math.min(width - 13, center.x + dx * factor)),
          y: Math.max(9, Math.min(height - 10, center.y - dir * (i === 2 ? 11 : 4) * factor))
        }
        stalk(point, bud, factor * 0.4, petals[0].amount)
        flower(bud, factor * (0.3 + echo * 0.35) * (1 - 0.16 * i))
      }
    }
    petals = []
    feedback = echo = 0
  }

  return function grow({ stems, leaves: foliage, flowers }) {
    const progress = (index + 1) / totalSteps
    const phase = progress * passes
    const u = 1 - Math.abs(phase % 2 - 1)
    const ease = 0.14
    const edge = Math.min(u, 1 - u)
    const distance = (edge < ease ? edge * edge / (2 * ease) : edge - ease / 2) / (1 - ease)
    const sweep = u < 0.5 ? distance : 1 - distance
    for (const { pitch } of stems.attacks) {
      const rank = rows.stems.indexOf(pitch)
      if (lastPitch != null) tilt = (lastPitch - rank) * factor
      lastPitch = rank
    }
    lean += (tilt - lean) * 0.085
    const point = {
      x: margin + (width - 2 * margin) * sweep + lean,
      y: 6 + (height - 13) * progress + factor * (6 * Math.sin(turn * phase)
        + (10 + stems.x * 10) * Math.sin(turn * phase * 2) + lean)
    }
    const pulse = 1 + 0.62 * stems.y * Math.cos(index * Math.PI)
    thickness += (factor * (0.35 + 2.1 * brightness(stems.cutoff)) * pulse - thickness) * 0.65
    if (lastPitch != null) line(previous ?? point, point, thickness, density(stems.volume))
    leaves(point, foliage)
    bloom(point, flowers)
    previous = point
    index++
  }
}
