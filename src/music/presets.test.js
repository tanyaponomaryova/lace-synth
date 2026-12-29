import { test, expect } from 'bun:test'
import { presets, fmOptions, leafEnvelope, maxFeedback } from './presets.js'
import { Timeline, effectPosition } from './arrangement.js'
import { totalSteps } from './composition.js'

test('FM voices use the imported envelopes and modulation', () => {
  const leaves = fmOptions(presets.leaves)
  const flowers = fmOptions(presets.flowers)
  expect(leaves.oscillator.type).toBe('sine')
  expect(flowers.oscillator.type).toBe('sine4')
  expect([leaves.harmonicity, leaves.modulationIndex]).toEqual([1, 2.6])
  expect([flowers.harmonicity, flowers.modulationIndex]).toEqual([2, 0.65])
  expect([leaves.envelope.attack, leaves.envelope.release]).toEqual([0.008, 0.7])
  expect([flowers.envelope.attack, flowers.envelope.release]).toEqual([0.39, 2.2])
})

test('Surface automation respects dry presets and restores feedback after manual motion', () => {
  const timeline = new Timeline()
  const hand = { point: { x: 1, y: 1 }, released: 0 }
  for (const step of [32, totalSteps / 2, totalSteps - 1]) {
    const leaves = effectPosition('leaves', timeline, step, hand)
    const flowers = effectPosition('flowers', timeline, step, hand)
    expect(leafEnvelope(leaves)).toEqual({ decay: presets.leaves.d, release: presets.leaves.r })
    expect(flowers.x).toBe(0)
    expect(flowers.y * maxFeedback).toBeCloseTo(0.24)
  }
})
