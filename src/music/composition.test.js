import { test, expect } from 'bun:test'
import { STEPS } from '../components/Sequencer/pattern.js'
import { createScore, locate, rows, sectionSteps, totalSteps, voices } from './composition.js'
import { Timeline, effectPosition, intensity } from './arrangement.js'

test('all 32 bars fit the editable grids, with no overlapping same-pitch notes', () => {
  const score = createScore()
  expect(score).toHaveLength(32)
  for (const name of voices) {
    expect(new Set(rows[name]).size).toBe(8)
    for (const [bar, notes] of score.entries()) {
      const occupied = new Set()
      for (const { pitch, start, length } of notes[name]) {
        expect(rows[name]).toContain(pitch)
        expect(Number.isInteger(start) && start >= 0).toBe(true)
        expect(Number.isInteger(length) && length > 0 && start + length <= STEPS).toBe(true)
        const gain = intensity(name, bar, start)
        expect(gain > 0 && gain <= 1).toBe(true)
        for (let i = start; i < start + length; i++) {
          const key = pitch + '/' + i
          expect(occupied.has(key)).toBe(false)
          occupied.add(key)
        }
      }
    }
  }
})

test('flowers enter in II, peak in III, then give way to a final rest', () => {
  const score = createScore()
  const counts = [0, 8, 16, 24].map(offset =>
    score.slice(offset, offset + 8).flatMap(bar => bar.flowers).length)
  expect(counts[0]).toBe(0)
  expect(counts[1]).toBeGreaterThan(0)
  expect(counts[2]).toBeGreaterThan(counts[1])
  expect(counts[3]).toBeLessThan(counts[1])
  const final = Object.values(score.at(-1)).flat()
  expect(Math.max(...final.map(note => note.start + note.length))).toBeLessThanOrEqual(6)
  score[0].stems.splice(0)
  expect(createScore()[0].stems.length).toBeGreaterThan(0)
})

test('the playhead and the scheduler agree across the loop and the last queued jump wins', () => {
  const t = new Timeline(3)
  expect(locate(t.position(0))).toEqual({ section: 3, bar: 24, step: 0, progress: 0.75 })
  expect(t.position(sectionSteps)).toBe(0)
  t.queue(1, 3.75)
  t.queue(2, 15.1)
  expect(t.pending(15.9)).toBe(2)
  expect(t.position(15.9)).toBeCloseTo(3 * sectionSteps + 15.9)
  expect(t.position(16)).toBe(2 * sectionSteps)
  expect(t.pending(16)).toBeNull()
  t.queue(0, 18)
  expect(t.position(20)).toBe(2 * sectionSteps + 4)
  expect(t.position(32)).toBe(0)
  expect(t.position(32 + totalSteps)).toBe(0)
})

test('effects blend over a jump, stay under manual control and return in two bars', () => {
  const timeline = new Timeline()
  timeline.queue(2, 7)
  const point = { x: 0.9, y: 0.1 }
  for (const name of voices) {
    expect(effectPosition(name, timeline, STEPS)).toEqual(effectPosition(name, new Timeline(), STEPS))
    expect(effectPosition(name, timeline, 32)).toEqual(effectPosition(name, new Timeline(2), 16))
    expect(effectPosition(name, timeline, 33, { point, released: null })).toEqual(point)
    const hand = { point, released: 33 }
    expect(effectPosition(name, timeline, 33, hand)).toEqual(point)
    const returned = effectPosition(name, timeline, 65, hand)
    const automatic = effectPosition(name, timeline, 65)
    expect(returned.x).toBeCloseTo(automatic.x)
    expect(returned.y).toBeCloseTo(automatic.y)
  }
})
