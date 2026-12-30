// Original filet charts. A dot leaves the underlying mesh visible.
const cup = [
  '.....#.....',
  '#...###...#',
  '##.#####.##',
  '###.###.###',
  '####.#.####',
  '#####.#####',
  '#####.#####',
  '.###.#####.',
  '..#######..',
  '....###....'
]

const rose = [
  '........#####........',
  '....###.######.......',
  '...####.......###....',
  '..###...#####..###...',
  '..##..####..##..###..',
  '.###.###..#..##.####.',
  '####.##..###.##..###.',
  '###..##.##...###.####',
  '##.##.#..#####..##.##',
  '##.###.......####..##',
  '##..#####..#####..###',
  '.###..#######....####',
  '.####..####..#######.',
  '.#####.##..#########.',
  '..####.#..####..###..',
  '...##..####..#####...',
  '....#.###..#######...',
  '......##########.....',
  '........######.......'
]

function chart(mask, x, y) {
  const row = Math.round((1 - y) * (mask.length - 1) / 2)
  const col = Math.round((1 + x) * (mask[0].length - 1) / 2)
  return mask[row]?.[col] === '#'
}

// Work in the flower's own axes. Sample on the final grid so rotation
// doesn't leave pinholes or place two petals in the same square.
export function blossom(notes, shape, radius, angle, emit) {
  const n = notes.length
  const bud = n <= 3 || radius < 4
  const spiral = !bud && radius >= 8 && shape.type === 0 && n % 2 === 1
  const c = Math.cos(angle), s = Math.sin(angle)
  const extent = Math.ceil(radius * 1.15)
  const reaches = notes.map(note => 0.88 + 0.065 * Math.sqrt(note.length))
  const petals = Math.min(12, n)
  for (let dy = -extent; dy <= extent; dy++) {
    for (let dx = -extent; dx <= extent; dx++) {
      const x = (dx * s - dy * c) / (radius * (0.90 + 0.1 * shape.width))
      const y = (dx * c + dy * s) / (radius * shape.height)
      const r = Math.hypot(x, y)
      const sector = ((Math.atan2(x, y) / (Math.PI * 2) + 1) % 1) * petals + (petals % 2) * 0.5
      const part = Math.round(sector) % petals
      const note = Math.floor(part * n / petals)
      const reach = reaches[note]
      let filled
      if (bud) {
        filled = chart(cup, x / 0.82, y / reach)
      } else if (spiral) {
        const stretch = 1 + (reach - 1) * r * r
        filled = chart(rose, x / stretch, y / stretch)
      } else {
        // Rounded petal ends, a ring of open cells and a solid centre.
        const theta = (sector - Math.round(sector)) * Math.PI * 2 / petals
        const along = Math.cos(theta) * r
        const across = Math.sin(theta) * r
        const width = Math.sin(Math.PI / petals) * 0.56 * shape.weight
        const petal = ((along - 0.62 * reach) / (0.43 * reach)) ** 2 + (across / width) ** 2
        filled = r <= 0.19 || (r >= 0.30 && petal <= 1)
      }
      if (filled) emit(dx, dy, notes[note].amount)
    }
  }
}
