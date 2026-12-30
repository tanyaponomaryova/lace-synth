import { test, expect } from 'bun:test'
import { captureStep, Weaving } from './weaving.js'
import { createScore, totalSteps } from './composition.js'
import { createSpace } from '../components/Lace/space.js'
import { createFabric } from '../components/Lace/fabric.js'
import { createPattern, gridSize, phraseShape, opening } from '../components/Lace/pattern.js'
import { Timeline, effectPosition, leafCutoff } from './arrangement.js'

function instrument() {
  const timeline = new Timeline()
  return {
    score: createScore(),
    master: { volume: -5, vibrato: 6 },
    tracks: {
      stems: { volume: -12, cutoff: 650 },
      leaves: { volume: -9, cutoff: 3300 },
      flowers: { volume: -13, cutoff: 6200 }
    },
    point: (name, elapsed) => effectPosition(name, timeline, elapsed)
  }
}

test('look-ahead does not draw early, paused jumps keep history, loop and restart clear it', () => {
  const loom = new Weaving()
  loom.schedule(1, 'a', false)
  loom.schedule(2, 'b', false)
  expect(loom.advance(0.9)).toEqual([])
  expect(loom.advance(1)).toEqual(['a'])
  loom.reset(true)
  loom.schedule(3, 'c', false)
  expect(loom.advance(3)).toEqual(['a', 'c'])
  loom.schedule(4, 'd', true)
  expect(loom.advance(3.9)).toEqual(['a', 'c'])
  expect(loom.advance(4)).toEqual(['d'])
  loom.reset()
  expect(loom.advance(5)).toEqual([])
})

test('the kick is ignored and a captured step survives edits to notes and controls', () => {
  const player = instrument()
  const beat = captureStep(player, 0, 0, 0)
  player.score[0].stems[0].length = 1
  player.master.volume = -60
  player.tracks.stems.cutoff = 100
  expect(beat.stems.attacks).toEqual([{ pitch: 'D2', length: 4 }])
  expect(beat.volume).toBe(-5)
  expect(beat.stems.cutoff).toBe(650)
  expect(captureStep(player, 12, 2, 194).leaves.attacks.length).toBe(2)
})

test('one bloom is added on the last step of a pair of bars, echo adds satellite flowers', () => {
  const player = instrument()
  function run(echo) {
    const cells = new Set()
    const grow = createPattern(480, (x, y) => cells.add(y * 480 + x))
    for (let i = 0; i < 32; i++) {
      const beat = captureStep(player, 24 + Math.floor(i / 16), i % 16, i)
      beat.stems.attacks = []
      beat.leaves.attacks = []
      beat.flowers.x = echo
      grow(beat)
      if (i < 31) expect(cells.size).toBe(0)
    }
    return cells.size
  }
  const single = run(0)
  expect(single).toBeGreaterThan(0)
  expect(run(1)).toBeGreaterThan(single)
})

test('a complete performance fits both phone and landscape grids and replays identically', () => {
  const player = instrument()
  const beats = Array.from({ length: totalSteps }, (_, i) =>
    captureStep(player, Math.floor(i / 16), i % 16, i))
  for (const { width, height } of [gridSize(390, 844), gridSize(1536, 696)]) {
    function render() {
      const cells = new Uint8Array(width * height)
      const grow = createPattern(width, (x, y) => {
        if (x < 0 || x >= width || y < 0 || y >= height) throw Error('outside mesh')
        cells[width * y + x] = 1
      }, height)
      beats.forEach(grow)
      return cells
    }
    const cells = render()
    expect(cells.includes(1)).toBe(true)
    expect(render()).toEqual(cells)
  }
})

test('pitch selects the flower chart, spread, register and direction shape the bloom', () => {
  const shape = (...pitches) => phraseShape(pitches.map(pitch => ({ pitch })))
  expect(shape()).toBeNull()
  expect(shape('B4', 'D5').type).not.toBe(shape('D5', 'B4').type)
  expect(shape('D5', 'D6').width).toBeGreaterThan(shape('D5', 'E5').width)
  expect(shape('B5', 'D6').weight).toBeLessThan(shape('B4', 'D5').weight)
  expect(shape('D5', 'A5').tilt).toBe(-shape('A5', 'D5').tilt)
})

test('the advancing mesh draws every edge exactly once, including under early motifs', () => {
  const player = instrument()
  let edges = 0, lines = 0
  const context = {
    beginPath() { lines = 0 },
    lineTo() { lines++ },
    stroke() { edges += lines },
    save() {}, resetTransform() {}, drawImage() {}, restore() {},
    moveTo() {}, closePath() {}, fill() {}, setTransform() {}
  }
  const canvas = { clientWidth: 1024, clientHeight: 640, getContext: () => context }
  const { width, height } = gridSize(canvas.clientWidth, canvas.clientHeight)
  const fabric = createFabric(canvas, 'white')
  expect(edges).toBe(0)
  for (let i = 0; i < totalSteps; i++) {
    fabric.stitch(captureStep(player, Math.floor(i / 16), i % 16, i))
  }
  expect(edges).toBe(width * (height + 1) + height * (width + 1))
})

test('filet openings close with volume and the leaf filter peaks in III', () => {
  expect([0, .2, .5, .8, 1].map(opening)).toEqual([1, .815, .66, .34, 0])
  expect([16, 24, 32, 47, 56].map(bar => leafCutoff(3300, bar)))
    .toEqual([3300, 7650, 12000, 12000, 7650])
})

test('scrolling recycles pixel bands and discards events past the viewport', () => {
  const player = instrument()
  const loom = new Weaving()
  let copies = 0
  const ctx = {
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fill() {},
    save() {}, restore() {}, setTransform() {}, resetTransform() {}, drawImage() { copies++ }
  }
  const canvas = { clientWidth: 1600, clientHeight: 900, style: {}, getContext: () => ctx }
  const fabric = createFabric(canvas, 'white')
  for (let i = 0; i < totalSteps; i++) {
    const beat = captureStep(player, Math.floor(i / 16), i % 16, i)
    loom.schedule(i, beat, false)
    loom.advance(i)
    fabric.stitch(beat)
    fabric.scroll(0.5)
    loom.discardBefore(fabric.discardBefore)
  }
  expect(copies).toBe(7)
  expect(loom.offset).toBeGreaterThan(0)
  expect(loom.history.length + loom.offset).toBe(totalSteps)
  loom.schedule(totalSteps, 'first', true)
  expect(loom.advance(totalSteps)).toEqual(['first'])
  expect(loom.offset).toBe(0)
})

test('flower size depends on both attack count and duration, including held notes', () => {
  const size = (n, length) => phraseShape(Array.from({ length: n }, () => ({ pitch: 'D5', length }))).size
  expect(size(1, 16)).toBeLessThan(0.4)
  expect(size(4, 6)).toBeGreaterThan(size(4, 1))
  expect(size(8, 2)).toBeGreaterThan(size(2, 8))
  expect(size(32, 1)).toBeCloseTo(1.1)
})

test('more attacks widen a woven flower on both grid sizes', () => {
  const player = instrument()
  function widthOfFlower(count, length, grid) {
    const columns = []
    const grow = createPattern(grid.width, x => columns.push(x), grid.height)
    for (let i = 0; i < 32; i++) {
      const beat = captureStep(player, Math.floor(i / 16), i % 16, i)
      beat.stems.attacks = []
      beat.leaves.attacks = []
      beat.flowers.attacks = i % (32 / count) === 0 ? [{ pitch: 'D5', length }] : []
      grow(beat)
    }
    return Math.max(...columns) - Math.min(...columns) + 1
  }
  for (const grid of [gridSize(390, 844), gridSize(1440, 900)]) {
    const bud = widthOfFlower(1, 16, grid)
    expect(bud).toBeGreaterThan(2)
    expect(widthOfFlower(16, 2, grid)).toBeGreaterThan(bud * 2)
    expect(widthOfFlower(4, 8, grid)).toBeGreaterThan(widthOfFlower(4, 1, grid))
  }
})

test('stem area grows visibly with cutoff and a turn never jumps a full row band', () => {
  function area(cutoff) {
    const player = instrument()
    player.tracks.stems.cutoff = cutoff
    const cells = new Set()
    let bottom, top
    const grow = createPattern(160, (x, y) => {
      bottom = Math.min(bottom, y)
      top = Math.max(top, y)
      cells.add(y * 160 + x)
    })
    for (let i = 0; i < 160; i++) {
      bottom = Infinity
      top = -Infinity
      grow(captureStep(player, i >> 4, i % 16, i))
      if (i === 127) expect(top - bottom).toBeLessThan(16)
    }
    return cells.size
  }
  expect(area(12000)).toBeGreaterThan(4 * area(100))
})

test('bloom placement avoids occupied stitches, the border and stale rows', () => {
  const space = createSpace(160, 384, 144)
  for (let y = 2; y < 42; y++) space.occupy(42, y)
  const flower = space.find(42, 24, 8, 6)
  expect(flower).not.toBeNull()
  expect(Math.abs(flower.x - 42)).toBeGreaterThan(flower.radius + 1)
  expect(space.taken(42, 24 + 144)).toBe(false)
  expect(space.find(4, 20, 6, 2)).toBeNull()
})

test('a late flower leaves the chord already woven in place', () => {
  const player = instrument()
  const leaves = new Set(), petals = new Set()
  let cells = leaves
  const grow = createPattern(160, (x, y) => cells.add(y * 160 + x))
  for (let step = 0; step < 32; step++) {
    const beat = captureStep(player, 24 + (step >> 4), step % 16, step)
    beat.stems.attacks = []
    beat.leaves.cutoff = 12000
    if (step < 16) beat.flowers.attacks = []
    if (step === 31) {
      cells = petals
      beat.leaves.attacks = []
    }
    grow(beat)
  }
  expect(leaves.size).toBeGreaterThan(0)
  expect(petals.size).toBeGreaterThan(0)
  expect([...petals].some(cell => leaves.has(cell))).toBe(false)
})
