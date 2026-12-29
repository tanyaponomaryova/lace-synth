import { test, expect } from 'bun:test'
import { edit, noteAt } from './pattern.js'

test('click adds and toggles, including the tail', () => {
  const a = edit([], 'C4', 0, 0, false)
  expect(a[0].length).toBe(1)
  expect(edit(a, 'C4', 0, 0, false)).toEqual([])
  const b = edit(a, 'C4', 0, 5, true)
  expect(noteAt(b, 'C4', 5).length).toBe(6)
  expect(edit(b, 'C4', 4, 4, false)).toEqual([])
  expect(edit(b, 'C4', 5, 2, true)[0].length).toBe(3)
})

test('drag respects next note, row and grid limits', () => {
  const a = edit([], 'C4', 8, 8, false)
  expect(edit(a, 'C4', 4, 13, true)[1].length).toBe(4)
  expect(edit(a, 'D4', 4, 18, true)[1].length).toBe(12)
  expect(edit(a, 'C4', 8, 0, true)[0].length).toBe(1)
})
