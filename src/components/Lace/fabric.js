import { totalSteps } from '../../music/composition.js'
import { createPattern, gridSize, bandRows } from './pattern.js'

// The same grid vertices are used for both mesh lines and solid stitches.
// Once a vertex has been placed its position is fixed, even across a knob change.
export function createFabric(canvas, ink, start = 0) {
  const ratio = Math.min(2, globalThis.devicePixelRatio || 1)
  const host = canvas.parentElement ?? canvas
  const { width, height } = gridSize(host.clientWidth, host.clientHeight)
  const sx = Math.max(1, Math.round(host.clientWidth * ratio / width))
  const visible = Math.ceil(host.clientHeight * ratio / sx)
  const buffer = 2 * bandRows
  canvas.width = width * sx
  canvas.height = (visible + buffer) * sx
  if (canvas.style) canvas.style.height = canvas.height / ratio + 'px'
  const ctx = canvas.getContext('2d')
  const rowsPerStep = height / totalSteps
  let base = Math.floor(start * rowsPerStep / bandRows) * bandRows
  function position() {
    ctx.setTransform(sx, 0, 0, -sx, 0, (base + buffer) * sx)
  }
  position()
  ctx.strokeStyle = ctx.fillStyle = ink
  ctx.lineWidth = 0.105
  // Only the current and neighbouring bands can still receive new motifs.
  const ring = 3 * bandRows
  const vertices = new Array((width + 1) * ring)
  const filled = new Uint8Array(width * ring)
  const front = new Uint16Array(width).fill(base)
  let index = start, amplitude, opacity, energy = 0

  function shift() {
    const pixels = bandRows * sx
    ctx.save()
    ctx.resetTransform()
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'copy'
    ctx.drawImage(canvas, 0, pixels)
    ctx.restore()
    base += bandRows
    position()
    const first = (base + bandRows) % ring
    vertices.fill(undefined, first * (width + 1), (first + bandRows) * (width + 1))
    filled.fill(0, first * width, (first + bandRows) * width)
  }

  function vertex(x, y) {
    const key = (y % ring) * (width + 1) + x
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
  function mark(x, y, hole = 0) {
    const key = width * (y % ring) + x
    if (filled[key]) return
    filled[key] = 1
    marks.push({ x, y, hole })
    if (front[x] > y) return
    extend(x, y + 1)
    for (const dir of [-1, 1]) {
      for (let i = x + dir, h = y; i >= 8 && i < width - 8 && h > front[i]; i += dir, h--) {
        extend(i, h)
      }
    }
  }
  const grow = createPattern(width, mark, height, start)

  function fill({ x, y, hole }) {
    const corners = [vertex(x, y), vertex(x + 1, y), vertex(x + 1, y + 1), vertex(x, y + 1)]
    ctx.moveTo(...corners[0])
    for (let i = 1; i < 4; i++) ctx.lineTo(...corners[i])
    ctx.closePath()
    if (!hole) return
    const cx = corners.reduce((sum, p) => sum + p[0], 0) / 4
    const cy = corners.reduce((sum, p) => sum + p[1], 0) / 4
    for (const [i, [a, b]] of corners.entries()) {
      const u = cx + (a - cx) * hole, v = cy + (b - cy) * hole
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
    // Scroll a cached bitmap between stitches. Copy pixels only once per band.
    get discardBefore() {
      // 128 steps is a full landscape band or two portrait bands.
      const oldest = index - (visible + buffer) / rowsPerStep
      return Math.max(0, Math.floor(oldest / 128) * 128)
    },
    scroll(fraction) {
      const offset = (index - 1 + fraction) * rowsPerStep - base - buffer
      canvas.style.transform = 'translateY(' + offset * sx / ratio + 'px)'
    },
    stitch(beat) {
      if (index * rowsPerStep >= base + bandRows) shift()
      amplitude = 0.78 * beat.vibrato / 100
      opacity = Math.max(0, 1 + beat.volume / 60)
      energy = energy * 0.78 + beat.energy * 0.22
      const start = Math.round(index * cellsPerStep)
      const end = Math.round((index + 1) * cellsPerStep)
      ctx.beginPath()
      for (let i = start; i < end; i++) weave(i)
      grow(beat)
      ctx.globalAlpha = opacity * 0.65
      ctx.stroke()

      ctx.beginPath()
      for (const mark of marks) fill(mark)
      ctx.globalAlpha = opacity
      ctx.fill('evenodd')
      marks.length = 0
      index++
    }
  }
}
