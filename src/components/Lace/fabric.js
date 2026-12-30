import { totalSteps } from '../../music/composition.js'
import { createPattern, gridSize } from './pattern.js'

// The same grid vertices are used for both mesh lines and solid stitches.
// Once a vertex has been placed its position is fixed, even across a knob change.
export function createFabric(canvas, ink) {
  const ratio = Math.min(2, globalThis.devicePixelRatio || 1)
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio))
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio))
  const { width, height } = gridSize(canvas.width, canvas.height)
  const sx = canvas.width / width, sy = canvas.height / height
  const ctx = canvas.getContext('2d')
  ctx.setTransform(sx, 0, 0, -sy, 0, canvas.height)
  ctx.strokeStyle = ctx.fillStyle = ink
  ctx.lineWidth = Math.min(0.22, 0.55 * ratio / sx)
  const vertices = new Array((width + 1) * (height + 1))
  const filled = new Uint8Array(width * height)
  const front = new Uint16Array(width)
  let index = 0, amplitude, opacity, energy = 0

  function vertex(x, y) {
    const key = y * (width + 1) + x
    if (vertices[key]) return vertices[key]
    const dx = Math.sin(y * 0.39 + x * 0.08) + 0.42 * Math.sin(y * 0.93 - x * 0.15)
    const dy = Math.sin(x * 0.34 - y * 0.09) + 0.42 * Math.sin(x * 0.83 + y * 0.19)
    return vertices[key] = [
      x + (x && x < width ? amplitude * dx : 0),
      y + (y && y < height ? amplitude * dy : 0)
    ]
  }

  // A curling stem can reach above the current row. Extend the mesh under
  // its tip as we go. The next pass skips all edges already woven here.
  function extend(x, target) {
    for (let y = front[x]; y < target; y++) {
      if (y === 0) {
        ctx.moveTo(...vertex(x, 0))
        ctx.lineTo(...vertex(x + 1, 0))
      }
      ctx.moveTo(...vertex(x, y + 1))
      ctx.lineTo(...vertex(x + 1, y + 1))
      if (x === width - 1 || front[x + 1] <= y) ctx.lineTo(...vertex(x + 1, y))
      if (x === 0 || front[x - 1] <= y) {
        ctx.moveTo(...vertex(x, y))
        ctx.lineTo(...vertex(x, y + 1))
      }
      front[x]++
    }
  }

  const marks = []
  function mark(x, y) {
    const key = width * y + x
    if (filled[key]) return
    filled[key] = 1
    marks.push(key)
    if (front[x] > y) return
    extend(x, y + 1)
    for (const dir of [-1, 1]) {
      for (let i = x + dir, h = y; i >= 8 && i < width - 8 && h > front[i]; i += dir, h--) {
        extend(i, h)
      }
    }
  }
  const grow = createPattern(width, mark, height)

  function fill(x, y) {
    // Inset the stitches slightly, like the squares on a filet chart.
    const corners = [vertex(x, y), vertex(x + 1, y), vertex(x + 1, y + 1), vertex(x, y + 1)]
    for (let i = 0; i < 4; i++) {
      const [a, b] = corners[i]
      const [c, d] = corners[(i + 2) % 4]
      const u = a + (c - a) * 0.085, v = b + (d - b) * 0.085
      if (i === 0) ctx.moveTo(u, v)
      else ctx.lineTo(u, v)
    }
    ctx.closePath()
  }

  function weave(i) {
    const row = Math.floor(i / width)
    const x = row % 2 ? width - 1 - i % width : i % width
    extend(x, row + 1)
    // Mirrored filet diamonds. Combined dynamics fill their interiors.
    const inset = Math.abs(row % 12 - 6)
    const col = Math.min(x, width - x - 1)
    if (row === 0 || row === height - 1 || col === 0 ||
        col === 1 + inset || col === 7 - inset ||
        (col >= 2 && col <= 6 && Math.abs(4 - col) + Math.abs(3 - inset) <= energy * 5)) {
      mark(x, row)
    }
  }

  const cellsPerStep = width * height / totalSteps
  return {
    stitch(beat) {
      amplitude = 0.78 * beat.vibrato / 100
      opacity = Math.max(0, 1 + beat.volume / 60)
      energy = energy * 0.78 + beat.energy * 0.22
      const start = Math.round(index * cellsPerStep)
      const end = Math.round((index + 1) * cellsPerStep)
      ctx.beginPath()
      for (let i = start; i < end; i++) weave(i)
      grow(beat)
      ctx.globalAlpha = opacity * 0.42
      ctx.stroke()

      ctx.beginPath()
      for (const key of marks) fill(key % width, Math.floor(key / width))
      ctx.globalAlpha = opacity
      ctx.fill()
      marks.length = 0
      index++
    }
  }
}
