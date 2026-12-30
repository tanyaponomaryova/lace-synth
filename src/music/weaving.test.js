import { test, expect } from 'bun:test'
import { captureStep, Weaving } from './weaving.js'
import { createScore, totalSteps } from './composition.js'
import { createFabric } from '../components/Lace/fabric.js'
import { createPattern, gridSize, phraseShape } from '../components/Lace/pattern.js'
import { Timeline, effectPosition } from './arrangement.js'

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
