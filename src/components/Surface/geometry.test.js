import { test, expect } from 'bun:test'
import { axisValue, center, pointerPosition, blend } from './geometry.js'

test('thumb stays inside the square, Y increases upwards', () => {
  const box = { left: 10, bottom: 210, width: 200, height: 200 }
  const at = (clientX, clientY) => pointerPosition({ clientX, clientY }, box, { x: 0, y: 0 })
  expect(at(0, 250)).toEqual({ x: 0, y: 0 })
  expect(at(220, 0)).toEqual({ x: 1, y: 1 })
  expect(at(110, 110)).toEqual({ x: 0.5, y: 0.5 })
})

test('independent ranges, step and return', () => {
  expect(axisValue({ min: -10, max: 10 }, 0.25)).toBe(-5)
  expect(axisValue({ min: 0, max: 0.8, step: 0.01 }, 0.501)).toBe(0.4)
  const from = { x: 0, y: 1 }
  const to = { x: 1, y: 0 }
  expect(blend(from, to, 0)).toEqual(from)
  expect(blend(from, to, 0.5).x).toBeCloseTo(0.5)
  expect(blend(from, to, 1)).toEqual(to)
})

test('uniform grid and pointer round trip including the outer cells', () => {
  const rect = { left: 0, bottom: 400, width: 400, height: 400 }
  for (let i = 1; i < 8; i++) expect(center(i / 8, 8)).toBeCloseTo(i / 8)
  for (const n of [0, 0.04, 0.125, 0.5, 0.88, 0.98, 1]) {
    const event = { clientX: center(n, 8) * 400, clientY: (1 - center(n, 4)) * 400 }
    const p = pointerPosition(event, rect, { x: 0, y: 0 }, 8, 4)
    expect(p.x).toBeCloseTo(n)
    expect(p.y).toBeCloseTo(n)
  }
})