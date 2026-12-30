import { rows, totalSteps } from '../../music/composition.js'
import { STEPS } from '../Sequencer/pattern.js'

const bars = totalSteps / STEPS
const landscapeHeight = bars * 3
export function gridSize(w, h) {
  // Taller viewports use more, shorter passes so the petals keep their detail.
  const rowsPerBar = w / h < 1.3 ? 5 : 3
  const gridHeight = bars * rowsPerBar
  return { width: Math.max(48, Math.round(gridHeight * w / h)), height: gridHeight }
}

const phraseSteps = 2 * STEPS
const turn = Math.PI * 2
const clamp = x => Math.max(0, Math.min(1, x))
const density = db => clamp(1 + db / 60)
const brightness = hz => clamp(Math.log(hz / 100) / Math.log(120))

// Three small filet charts adapted from the prototype's blooms.
// Read from top to bottom. Dots stay open even in fully filled roses.
const hearts = [
  [
    '...##.##...',
    '..#######..',
    '.###...###.',
    '###.###.###',
    '##.#####.##',
    '##.##..#.##',
    '###.####.##',
    '.###....##.',
    '..#######..',
    '....###....'
  ],
  [
    '.....#.....',
    '....###....',
    '.#..###..#.',
    '###########',
    '.###...###.',
    '..##.#.##..',
    '.###...###.',
    '###########',
    '.#..###..#.',
    '....###....',
    '.....#.....'
  ],
  [
    '....###....',
    '.##.###.##.',
    '###########',
    '.#########.',
    '####...####',
    '####.#.####',
    '####...####',
    '.#########.',
    '###########',
    '.##.###.##.',
    '....###....'
  ]
]

export function phraseShape(notes) {
  if (!notes.length) return null
  const keys = notes.map(note => rows.flowers.length - 1 - rows.flowers.indexOf(note.pitch))
  const mean = keys.reduce((sum, k) => sum + k, 0) / keys.length
  const spread = Math.max(...keys) - Math.min(...keys)
  return {
    type: keys[0] % hearts.length,
    width: 0.83 + spread * 0.045,
    height: 0.85 + Math.min(12, keys.length) * 0.015,
    weight: 1.15 - mean * 0.055,
    tilt: (keys.at(-1) - keys[0]) * 0.075
  }
}

export function createPattern(width, fill, gridHeight = landscapeHeight) {
  const bands = gridHeight > landscapeHeight || width < 216 ? 8 : 4
  const span = totalSteps / bands / phraseSteps
  const bandHeight = gridHeight / bands
  const margin = Math.min(12, width * 0.14)
  const pitch = (width - 2 * margin) / span
  const scale = Math.min(1.08, pitch / 42, bandHeight / 47)
  let index = 0, lastPitch, lean = 0, tilt = 0
  let thickness = 1, bend = 0
  let petals = [], echo = 0, feedback = 0

  function cell(x, y, amount, core = false) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 8 || x >= width - 8 || y < 2 || y >= gridHeight - 2 || amount <= 0) return
    const threshold = ((x * 7 + y * 11 + (x % 2) * 5) % 17) / 17
    if (threshold < amount * (core ? 1.65 : 1.31)) fill(x, y)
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

  // Rounded turns join successive courses of one continuous vine.
  // Position within a phrase sets the direction of the flowering branch.
  function path(step) {
    const phrase = step / phraseSteps
    const band = Math.min(bands - 1, Math.floor(phrase / span))
    const local = phrase - band * span
    const edge = Math.min(local, span - local)
    const forward = band % 2 ? -1 : 1
    const mid = bandHeight * (band + 0.5)
    const dir = (Math.floor(local) % 2 ? -1 : 1) * forward
    const t = Math.min(1, edge / 0.5)
    const pos = local - (local < span / 2 ? 1 : -1) * 0.5 * t * (1 - t) ** 2
    const swing = (0.315 + 0.085 * bend) * forward
    const wave = edge < 0.5
      ? (local < span / 2 ? -1 : 1) * (swing + (0.5 - swing) * (1 - t) ** 1.6)
      : -swing * Math.sin(Math.PI * local) * (1 + 0.14 * Math.cos(Math.PI * local) ** 2)
    return {
      x: width / 2 + forward * (pos - span / 2) * pitch + lean * scale * 1.28,
      y: mid + wave * bandHeight + scale * lean * 0.84,
      dir, forward, mid
    }
  }

  function leaves(point, voice) {
    const n = voice.attacks.length
    if (!n) return
    const amount = density(voice.volume)
    const size = scale * (0.42 + brightness(voice.cutoff))
    const angle = Math.atan2(point.y - previous.y, point.x - previous.x)
    const dir = point.dir * point.forward
    const aim = angle - dir * Math.PI / 2 + 0.45 * Math.sin(index * 0.42)
    voice.attacks.forEach(({ pitch, length }, i) => {
      const high = 1 - rows.leaves.indexOf(pitch) / (rows.leaves.length - 1)
      const spread = (i - (n - 1) / 2) * Math.min(0.86, 2.45 / n)
      const a = aim + spread + (high - 0.5) * 0.5
      const c = Math.cos(a), s = Math.sin(a)
      // Keep leaf tips inside the border, even on the last row.
      const roomX = (c > 0 ? width - 9 - point.x : point.x - 8) / Math.max(0.01, Math.abs(c))
      const roomY = (s > 0 ? gridHeight - 3 - point.y : point.y - 2) / Math.max(0.01, Math.abs(s))
      const naturalLength = 5 + 11 * voice.y + 0.38 * length
      const k = Math.min(size * (n === 1 ? 1.03 : i === 1 ? 0.86 : 0.62),
        Math.max(0, Math.min(roomX, roomY) / (naturalLength + 3)))
      if (!k) return
      const bladeLength = naturalLength * k
      const halfWidth = bladeLength * (0.2 + voice.x * 0.29 - high * 0.11)
      const curve = bladeLength * (high - 0.5) * 0.45
      const base = { x: point.x + 2.3 * k * c, y: point.y + 2.3 * k * s }
      line(point, base, 0.45, amount)
      const extent = Math.ceil(bladeLength + halfWidth)
      for (let x = -extent; x <= extent; x++) {
        for (let y = -extent; y <= extent; y++) {
          const t = (x * c + y * s) / bladeLength
          if (t <= 0 || t >= 1) continue
          const arc = Math.sin(Math.PI * t)
          const r = Math.abs(y * c - x * s - curve * arc)
          if (r > halfWidth * arc ** (0.65 + 0.5 * high)) continue
          if (halfWidth > 1.6 && t > 0.14 && t < 0.76 && r < 0.53) continue
          cell(base.x + x, base.y + y, amount, r < 1)
        }
      }
    })
  }

  function flower(center, dir, shape) {
    const { type, weight } = shape
    const mask = hearts[type]
    const n = petals.length
    const inner = n >= 8 ? Math.floor(n * 0.4) : 0
    const extent = Math.ceil(19 * scale)
    for (let dy = -extent; dy <= extent; dy++) {
      for (let dx = -extent; dx <= extent; dx++) {
        const x = (dx - shape.tilt * dy) / (shape.width * scale)
        const y = dy * dir / (shape.height * scale)
        const angle = Math.atan2(y, x)
        const radius = Math.hypot(x, y) + 0.85 * Math.sin(3 * angle) + 0.5 * Math.cos(5 * angle + type)
        const column = Math.round(x + 5 - shape.tilt * 6)
        const row = Math.round((mask.length - 1) / 2 - y + 1.25)
        if (mask[row]?.[column] === '#') {
          cell(center.x + dx, center.y + dy, petals[0].amount, true)
          continue
        }
        // Every attack occupies a single sector. Long notes lengthen its tip.
        const layer = inner && radius < 10 ? 0 : 1
        const count = layer === 0 ? inner : n - inner
        const twist = type === 0 ? radius * 0.122 : 0.20 * Math.sin(angle * 2) + shape.tilt
        const u = ((angle + twist + layer * 1.7 + type) / turn + 2) % 1 * count
        const note = petals[(layer ? inner : 0) + Math.floor(u)]
        const t = u % 1
        const arc = Math.sin(Math.PI * t)
        const base = layer && inner ? 10 : 6
        const reach = (layer ? 14.4 : 9.3) + (Math.sqrt(note.length) - 2) * (layer ? 1.4 : 0.5)
        const edge = type === 0 ? 0.78 * arc ** 0.32 + 0.22 * t : arc ** 0.36
        const outer = base + (reach - base) * edge
        const depth = (outer - base) * (0.74 - 0.23 * Math.sin(angle)) * weight + 0.2
        if (radius > outer || radius < outer - depth || arc < 0.16) continue
        if (type === 1 && arc > 0.97 && radius < outer - 2.4) continue
        cell(center.x + dx, center.y + dy, note.amount)
      }
    }
  }

  function bloom(voice) {
    for (const { pitch, length } of voice.attacks) {
      petals.push({ pitch, length, amount: density(voice.volume) })
    }
    if (petals.length && voice.x > 0.001) {
      echo = Math.max(voice.x, echo)
      feedback = Math.max(voice.y, feedback)
    }
    if ((index + 1) % phraseSteps || !petals.length) return
    const { dir, mid } = anchor
    const shape = phraseShape(petals)
    const center = { x: Math.round(anchor.x), y: Math.round(mid + dir * 2 * scale) }
    line(anchor, { x: center.x, y: center.y - dir * scale * 8 }, 0.55, petals[0].amount)
    flower(center, dir, shape)
    if (echo > 0) {
      const copies = 1 + Math.round(2 * feedback)
      for (let i = 0; i < copies; i++) {
        const size = scale * (0.6 + 0.55 * echo) * (1 - 0.12 * i)
        const dx = (i % 2 ? -1 : 1) * (i === 2 ? 11 : 17)
        const bud = {
          x: Math.round(center.x + dx * scale),
          y: Math.round(center.y + dir * (i === 2 ? 14 : 9) * scale)
        }
        const mask = hearts[shape.type]
        line(anchor, bud, 0.4, petals[0].amount)
        const half = Math.floor(size * 5)
        for (let y = -half; y <= half; y++) {
          for (let x = -half; x <= half; x++) {
            if (mask[5 - Math.round(y / size)]?.[5 + Math.round(x / size)] === '#') {
              cell(bud.x + x, bud.y + y, petals[0].amount)
            }
          }
        }
      }
    }
    petals = []
    feedback = echo = 0
  }

  let anchor, previous = path(0)
  return function grow({ stems, leaves: foliage, flowers }) {
    for (const { pitch } of stems.attacks) {
      const rank = rows.stems.indexOf(pitch)
      if (lastPitch != null) tilt = lastPitch - rank
      lastPitch = rank
    }
    lean += (tilt - lean) * 0.068
    bend += (stems.x - bend) * 0.13
    const point = path(index + 1)
    if ((index + 1) % phraseSteps === STEPS) anchor = point
    const pulse = 1 + 0.62 * stems.y * Math.cos(index * Math.PI)
    thickness += (scale * (0.35 + 2.1 * brightness(stems.cutoff)) * pulse - thickness) * 0.65
    if (lastPitch != null) line(previous, point, thickness, density(stems.volume))
    leaves(point, foliage)
    bloom(flowers)
    previous = point
    index++
  }
}
