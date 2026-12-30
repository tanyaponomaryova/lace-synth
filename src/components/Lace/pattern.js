import { blossom } from './flowers.js'
import { createSpace } from './space.js'
import { rows, totalSteps } from '../../music/composition.js'
import { STEPS } from '../Sequencer/pattern.js'

const bars = totalSteps / STEPS
export const bandRows = 48
const landscapeHeight = bars * 6
export function gridSize(w, h) {
  const portrait = w < h
  return { width: portrait ? 88 : 160, height: portrait ? landscapeHeight * 2 : landscapeHeight }
}

// Opening as a fraction of the cell width, using the five trio.html gauges.
export function opening(amount) {
  return amount <= 0 ? 1 : amount < 0.35 ? 0.815 : amount < 0.63 ? 0.66 : amount < 0.87 ? 0.34 : 0
}

const phraseSteps = 2 * STEPS
const turn = Math.PI * 2
const clamp = x => Math.max(0, Math.min(1, x))
const density = db => clamp(1 + db / 60)
const brightness = hz => clamp(Math.log(hz / 100) / Math.log(120))

export function phraseShape(notes) {
  if (!notes.length) return null
  const keys = notes.map(note => rows.flowers.length - 1 - rows.flowers.indexOf(note.pitch))
  const mean = keys.reduce((sum, k) => sum + k, 0) / keys.length
  const spread = Math.max(...keys) - Math.min(...keys)
  // A held note still forms a small bud. A full two-bar phrase can
  // occupy most of its space without touching the adjacent bloom.
  const duration = notes.reduce((sum, note) => sum + (note.length ?? 1), 0)
  const count = clamp((notes.length - 1) / 11)
  const size = 0.30 + 0.61 * Math.sqrt(count) + 0.19 * clamp(duration / phraseSteps)
  return {
    size,
    type: keys[0] % 3,
    width: 0.83 + spread * 0.045,
    height: 0.85 + Math.min(12, keys.length) * 0.015,
    weight: 1.15 - mean * 0.055,
    tilt: (keys.at(-1) - keys[0]) * 0.075
  }
}

export function createPattern(width, fill, gridHeight = landscapeHeight, start = 0) {
  const bands = gridHeight / bandRows
  const span = totalSteps / bands / phraseSteps
  const bandHeight = gridHeight / bands
  const margin = Math.min(12, width * 0.14)
  const pitch = (width - 2 * margin) / span
  const scale = Math.min(1.08, pitch / 42, bandHeight / 47)
  let index = start, lastPitch, lean = 0, tilt = 0
  let thickness = 1, bend = 0
  const space = createSpace(width, gridHeight, 3 * bandRows)
  const course = []
  let site = null
  let petals = [], echo = 0, feedback = 0

  function cell(x, y, amount) {
    x = Math.round(x)
    y = Math.round(y)
    if (!space.inside(x, y) || amount <= 0) return
    space.occupy(x, y)
    fill(x, y, opening(amount))
  }

  function line(a, b, radius, amount) {
    const dx = b.x - a.x, dy = b.y - a.y
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2))
    for (let i = 0; i <= steps; i++) {
      const x = a.x + dx * i / steps, y = a.y + dy * i / steps
      cell(x, y, amount)
      for (let u = Math.ceil(x - radius); u <= x + radius; u++) {
        for (let v = Math.ceil(y - radius); v <= y + radius; v++) {
          if ((u - x) ** 2 + (v - y) ** 2 <= radius ** 2) cell(u, v, amount)
        }
      }
    }
  }

  // Rounded turns join successive courses of one continuous vine.
  // Position within a phrase sets the direction of the flowering branch.
  function path(step) {
    const phrase = step / phraseSteps
    const band = Math.min(bands - 1, Math.floor(phrase / span))
    const local = phrase - band * span
    const edge = Math.min(local, span - local)
    const forward = band % 2 ? -1 : 1
    const mid = bandHeight * (band + 0.5)
    const dir = Math.floor(local) % 2 ? -1 : 1
    const t = Math.min(1, edge / 0.5)
    const pos = local - (local < span / 2 ? 1 : -1) * 0.5 * t * (1 - t) ** 2
    const swing = 0.315 + 0.085 * bend
    const wave = edge < 0.5
      ? (local < span / 2 ? -1 : 1) * (swing + (0.5 - swing) * (1 - t) ** 1.6)
      : -swing * Math.sin(Math.PI * local) * (1 + 0.14 * Math.cos(Math.PI * local) ** 2)
    return {
      x: width / 2 + forward * (pos - span / 2) * pitch + lean * scale * 1.28,
      y: mid + wave * bandHeight + scale * lean * 0.84,
      dir, forward, mid
    }
  }

  // Protect the upcoming bend and the space inside it. Test several
  // orientations before shortening a blade in a crowded chord.
  function leaves(point, voice) {
    const n = voice.attacks.length
    if (!n || voice.volume <= -60) return
    const light = clamp((voice.cutoff - 100) / 11900)
    const amount = density(voice.volume)
    const angle = Math.atan2(point.y - previous.y, point.x - previous.x)
    const aim = angle - point.dir * point.forward * 1.15
    const future = []
    for (let step = 2; step <= 28 && index + step < totalSteps; step += 2) {
      future.push(path(index + step))
    }

    function blocked(x, y, pad) {
      // Leave space for the centre of the following course.
      if (Math.abs(y - point.mid) > bandHeight / 2 + 6) return true
      if (space.taken(x, y)) return true
      if (site) {
        const u = (x - site.x) * site.forward, v = (y - site.y) * site.dir
        if (u * u + v * v < (site.radius + pad) ** 2) return true
        // Leave the approach from the tangent open for a curved stalk.
        if (u > -14 && u < 3 && v < 0 && v > -18) return true
      }
      if (pad && (space.taken(x + 1, y) || space.taken(x - 1, y) ||
          space.taken(x, y + 1) || space.taken(x, y - 1))) return true
      const clearance = (thickness + pad + 0.6) ** 2
      for (const p of future) {
        if ((p.x - x) ** 2 + (p.y - y) ** 2 < clearance) return true
      }
      return false
    }

    voice.attacks.forEach(({ pitch, length }, i) => {
      const rank = rows.leaves.indexOf(pitch)
      const high = 1 - rank / (rows.leaves.length - 1)
      const shape = (rank + Math.floor(index / 8) + i) % 6
      const spread = (i - (n - 1) / 2) * Math.min(0.86, 2.45 / n)
      const target = aim + spread + (high - 0.5) * 0.5
      const size = scale * (0.55 + 1.65 * light) * (n === 1 ? 1.03 : i === 1 ? 0.86 : 0.62)
      const natural = (5 + 11 * voice.y + 0.38 * length) * size
      const stalk = Math.max(2.5, thickness + 1.8)
      for (const factor of [1, 0.78, 0.56, 0.38]) {
        const len = Math.max(3, natural * factor)
        const half = Math.max(1.05, len * (0.22 + voice.x * 0.28 - high * 0.07) * (1.25 - 0.62 * light))
        const curve = len * (high - 0.5) * (shape === 3 ? 0.95 : 0.42)
        // All six profiles fit within 1.65 half-widths of the curved midrib.
        const reach = 1.65 * half
        const across = reach + Math.abs(curve)
        const pad = factor > 0.6 ? 1 : 0
        directions: for (let j = 0; j < 16; j++) {
          const a = target + Math.ceil(j / 2) * (j % 2 ? 1 : -1) * turn / 16
          const c = Math.cos(a), s = Math.sin(a)
          const bx = Math.round(point.x + stalk * c), by = Math.round(point.y + stalk * s)
          for (let d = 0; d < len; d += 1.5) {
            const off = curve * Math.sin(Math.PI * d / len)
            if (blocked(Math.round(bx + c * d - s * off), Math.round(by + s * d + c * off), pad)) continue directions
          }
          const blade = []
          const dx = Math.abs(s) * across, dy = Math.abs(c) * across
          const x0 = Math.ceil(Math.min(0, c * len) - dx)
          const x1 = Math.floor(Math.max(0, c * len) + dx)
          const y0 = Math.ceil(Math.min(0, s * len) - dy)
          const y1 = Math.floor(Math.max(0, s * len) + dy)
          for (let x = x0; x <= x1; x++) {
            for (let y = y0; y <= y1; y++) {
              const t = (x * c + y * s) / len
              if (t <= 0 || t >= 1) continue
              const transverse = y * c - x * s
              if (Math.abs(transverse) > across) continue
              const arc = Math.sin(Math.PI * t)
              const r = Math.abs(transverse - curve * arc)
              if (r > reach) continue
              let profile = arc
              if (shape === 0) profile = arc ** 0.52
              if (shape === 1) profile = 0.76 * arc ** 1.25
              if (shape === 2) profile = arc ** 0.65 * (1.65 - t)
              if (shape === 4) profile = arc ** 0.65 * (1 + 0.19 * Math.sin(t * turn * 4))
              if (shape === 5) profile = arc ** 0.6 * (1 + 0.34 * Math.cos(t * turn * 3))
              if (r > half * profile) continue
              if (blocked(bx + x, by + y, pad)) continue directions
              const vein = half > 1.6 && t > 0.14 && t < 0.76 && r < 0.53
              blade.push({ x: bx + x, y: by + y, vein })
            }
          }
          if (blade.length < 2) continue
          line(point, {x: bx, y: by}, 0.45, amount)
          for (const pixel of blade) {
            if (pixel.vein) space.occupy(pixel.x, pixel.y)
            else cell(pixel.x, pixel.y, amount)
          }
          return
        }
      }
    })
  }

  // Start the stalk along the actual tangent of the vine, then curl
  // towards the opening. Prefer a route that clears existing foliage.
  function stalk(center, branch) {
    if (lastPitch == null || course.length < 12) return []
    const { x, y, radius } = center
    let best
    // Secondary buds can fork from the main stalk as well as the vine.
    const sources = branch ? [branch, course] : [course]
    for (const source of sources) {
      const end = branch ? source.length - 1 : 12
      for (let i = 2; i < end; i += 2) {
        const root = source[i], next = source[i + 1]
        const angle = Math.atan2(next.y - root.y, next.x - root.x)
        const length = Math.hypot(x - root.x, y - root.y)
        const handle = Math.min(12, length * 0.58)
        const cx = root.x + Math.cos(angle) * handle
        const cy = root.y + Math.sin(angle) * handle
        const side = Math.sign(x - root.x) || site.forward
        const up = Math.sign(y - root.y) || site.dir
        // On a steep climb, turn back into the flower instead of
        // cancelling the first handle and making a vertical spike.
        const run = (x - root.x) * site.forward
        const ex = !branch && run < 8
          ? x + site.forward * Math.min(7, handle * 0.72)
          : x - side * handle * 0.28
        const ey = y - up * handle * 0.72
        let score = branch ? length : Math.abs(i - 5) + Math.abs(length - radius - 8) * 0.25
        if (!branch) score += Math.max(0, 10 - run) * 2
        const points = [root]
        const samples = Math.ceil(length * 1.6)
        for (let k = 1; k <= samples; k++) {
          const t = k / samples, v = 1 - t
          const px = v ** 3 * root.x + 3 * t * v * (v * cx + t * ex) + t ** 3 * x
          const py = v ** 3 * root.y + 3 * t * v * (v * cy + t * ey) + t ** 3 * y
          if (Math.hypot(px - x, py - y) < radius * 0.55) break
          if (k > 4 && space.taken(Math.round(px), Math.round(py))) score += 4
          points.push({x: px, y: py})
        }
        if (!best || score < best.score) best = { points, score }
      }
    }
    return best.points
  }

  function sprout(center, shape, notes, branch) {
    const { x, y, radius } = center
    const points = stalk(center, branch)
    for (let i = 1; i < points.length; i++) {
      const weight = branch ? 0.45 : 0.55 + 0.48 * (1 - i / points.length)
      line(points[i - 1], points[i], weight, notes[0].amount)
    }
    const tip = points.at(-1) ?? { x, y: y - site.dir }
    const angle = Math.atan2(y - tip.y, x - tip.x) + shape.tilt * 0.35
    blossom(notes, shape, radius, angle, (dx, dy, amount) => cell(x + dx, y + dy, amount))
    // Preserve open areas inside the bloom, including its central ring.
    for (let dy = -Math.ceil(radius); dy <= radius; dy++) {
      for (let dx = -Math.ceil(radius); dx <= radius; dx++) {
        if (dx * dx + dy * dy <= radius * radius) space.occupy(x + dx, y + dy)
      }
    }
    return points
  }

  function bloom() {
    if (!petals.length) return
    const shape = phraseShape(petals)
    const radius = scale * shape.size * 14
    const center = space.find(site.x, site.y, radius, 6, site.dir)
    if (center) {
      const branch = sprout(center, shape, petals)
      if (echo > 0) {
        const copies = 1 + Math.round(2 * feedback)
        for (let i = 0; i < copies; i++) {
          const size = Math.max(2.4, center.radius * (0.25 + 0.19 * echo) * (1 - 0.12 * i))
          const angle = (i % 2 ? Math.PI : 0) + (i === 2 ? 1.65 : 0.55) * site.dir
          const gap = center.radius + size + 2
          const bud = space.find(center.x + Math.cos(angle) * gap, center.y + Math.sin(angle) * gap, size, 6)
          if (bud) sprout(bud, shape, [petals[0]], branch)
        }
      }
    }
    petals = []
    feedback = echo = 0
    site = null
  }

  let previous = path(start)
  return function grow({ stems, leaves: foliage, flowers }) {
    for (const { pitch } of stems.attacks) {
      const rank = rows.stems.indexOf(pitch)
      if (lastPitch != null) tilt = lastPitch - rank
      lastPitch = rank
    }
    lean += (tilt - lean) * 0.068
    bend += (stems.x - bend) * 0.13
    const point = path(index + 1)
    const step = index % phraseSteps
    if (step === 0) course.length = 0
    course.push(point)
    // Slow the tremolo contour enough for each crest to span several cells.
    const pulse = 1 + 0.72 * stems.y * Math.sin(index * turn / 12)
    const radius = scale * (0.32 + 4.65 * brightness(stems.cutoff) ** 1.65)
    thickness += (radius * pulse - thickness) * 0.72
    if (lastPitch != null) line(previous, point, thickness, density(stems.volume))

    for (const note of flowers.attacks) {
      if (flowers.volume <= -60) continue
      if (!site) {
        const p = path(index - step + STEPS)
        site = { x: p.x + 1.5 * p.forward, y: p.mid + p.dir * 1.5, dir: p.dir, forward: p.forward, radius: 15 * scale }
      }
      petals.push({ ...note, amount: density(flowers.volume) })
    }
    if (site) {
      echo = Math.max(flowers.x, echo)
      feedback = Math.max(flowers.y, feedback)
    }
    leaves(point, foliage)
    if (step === phraseSteps - 1) bloom()
    previous = point
    index++
  }
}
