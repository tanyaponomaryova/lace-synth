import { createPattern, height } from './pattern.js'

// The same grid vertices are used for both mesh lines and solid stitches.
// Once a vertex has been placed its position is fixed, even across a knob change.
export function createFabric(canvas, ink) {
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(canvas.clientWidth * ratio)
  canvas.height = Math.round(canvas.clientHeight * ratio)
  const width = Math.max(32, Math.round(height * canvas.width / canvas.height))
  const sx = canvas.width / width, sy = canvas.height / height
  const ctx = canvas.getContext('2d')
  ctx.setTransform(sx, 0, 0, -sy, 0, canvas.height)
  ctx.strokeStyle = ctx.fillStyle = ink
  const vertices = new Array((width + 1) * (height + 1))
  const filled = new Uint8Array(width * height)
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

  function fill(x, y) {
    const key = width * y + x
    if (filled[key]) return
    filled[key] = 1
    ctx.globalAlpha = opacity
    ctx.beginPath()
    // Leave a narrow gutter so individual squares stay visible inside a rose.
    const corners = [vertex(x, y), vertex(x + 1, y), vertex(x + 1, y + 1), vertex(x, y + 1)]
    for (let i = 0; i < 4; i++) {
      const [a, b] = corners[i]
      const [c, d] = corners[(i + 2) % 4]
      const u = a + (c - a) * 0.085, v = b + (d - b) * 0.085
      if (i === 0) ctx.moveTo(u, v)
      else ctx.lineTo(u, v)
    }
    ctx.closePath()
    ctx.fill()
  }
  const grow = createPattern(width, fill)

  function mesh(row, start, end) {
    ctx.beginPath()
    for (let x = start; x < end; x++) {
      if (row === 0) {
        ctx.moveTo(...vertex(x, row))
        ctx.lineTo(...vertex(x + 1, row))
      }
      ctx.moveTo(...vertex(x, row))
      ctx.lineTo(...vertex(x, row + 1))
      ctx.lineTo(...vertex(x + 1, row + 1))
    }
    if (end === width) {
      ctx.moveTo(...vertex(width, row))
      ctx.lineTo(...vertex(width, row + 1))
    }
    ctx.lineWidth = Math.min(0.22, 0.55 * ratio / sx)
    ctx.globalAlpha = opacity * 0.42
    ctx.stroke()
  }

  function edging(row, start, end) {
    // Mirrored filet diamonds. The combined dynamics fill their interiors.
    const inset = Math.abs(row % 12 - 6)
    for (let x = start; x < end; x++) {
      const col = Math.min(x, width - x - 1)
      if (row === 0 || row === height - 1 || col === 0 ||
          col === 1 + inset || col === 7 - inset ||
          (col >= 2 && col <= 6 && Math.abs(4 - col) + Math.abs(3 - inset) <= energy * 5)) {
        fill(x, row)
      }
    }
  }

  return {
    stitch(beat) {
      amplitude = 0.78 * beat.vibrato / 100
      opacity = Math.max(0, 1 + beat.volume / 60)
      energy = energy * 0.78 + beat.energy * 0.22
      const row = Math.floor(index / 4)
      const part = row % 2 ? 3 - index % 4 : index % 4
      const start = Math.round(width * part / 4), end = Math.round(width * (part + 1) / 4)
      mesh(row, start, end)
      edging(row, start, end)
      grow(beat)
      index++
    }
  }
}
