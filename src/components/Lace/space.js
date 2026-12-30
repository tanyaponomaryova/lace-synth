// A row tag keeps the last three courses without retaining the whole score.
// An empty stitch inside a leaf or rose still belongs to that silhouette.
export function createSpace(width, height, rows) {
  const tags = new Uint16Array(width * rows)
  const key = (x, y) => (y % rows) * width + x

  function inside(x, y) {
    return x >= 8 && x < width - 8 && y >= 2 && y < height - 2
  }

  function taken(x, y) {
    return !inside(x, y) || tags[key(x, y)] === y
  }

  function occupy(x, y) {
    if (inside(x, y)) tags[key(x, y)] = y
  }

  // Find the largest unoccupied disc near the intended centre. A narrow
  // gap keeps neighbouring silhouettes legible on a monochrome mesh.
  function find(x, y, radius, range, direction = 0) {
    let best = null
    let bestScore = -Infinity
    // In a dense chord the next opening is often further down the bend.
    const extra = direction ? 12 : 0
    for (let offset = -range; offset <= range + extra; offset += 2) {
      const dy = offset * (direction || 1)
      for (let dx = -range; dx <= range; dx += 2) {
        const a = Math.round(x + dx), b = Math.round(y + dy)
        if (taken(a, b)) continue
        const penalty = 0.14 * Math.hypot(dx, dy)
        if (radius - penalty <= bestScore) continue
        let distance = (radius * 1.12 + 1.5) ** 2
        const reach = Math.ceil(Math.sqrt(distance))
        for (let j = -reach; j <= reach; j++) {
          if (j * j >= distance) continue
          for (let i = -reach; i <= reach; i++) {
            const d = i * i + j * j
            if (d < distance && taken(a + i, b + j)) distance = d
          }
        }
        const size = Math.min(radius, (Math.sqrt(distance) - 1.5) / 1.12)
        if (size >= 1.8 && size - penalty > bestScore) {
          bestScore = size - penalty
          best = { x: a, y: b, radius: size }
        }
      }
    }
    return best
  }

  return { inside, taken, occupy, find }
}
