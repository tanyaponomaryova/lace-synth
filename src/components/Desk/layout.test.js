import { test, expect } from 'bun:test'
import { glide } from '../../useCardDrag.js'
import { gridPoint } from './pointer.js'
import { layoutCards } from './layout.js'

const sizes = [
  { id: 'master', w: 420, h: 910 },
  { id: 'stems', w: 420, h: 665, tab: 40 },
  { id: 'leaves', w: 420, h: 775, tab: 40 },
  { id: 'flowers', w: 420, h: 595, tab: 40 },
  { id: 'title', w: 420, h: 529 }
]

for (const [width, height] of [[1536, 696], [1440, 900], [1920, 1080], [1024, 600], [390, 844], [768, 1024], [844, 390], [320, 568]]) {
  test('cards fit and dock handles stay separate at ' + width + 'x' + height, () => {
    const sheets = layoutCards({ width, height, sizes, buttonsWidth: 120, buttonsHeight: 65 })
    const [master, stems, leaves, flowers, title] = sheets
    expect(stems.width).toBe(leaves.width)
    expect(flowers.width).toBe(leaves.width)
    expect(title.width * 3).toBeCloseTo(leaves.width)
    expect(title.layer).toBeGreaterThan(master.layer)
    expect(master.layer).toBeGreaterThan(Math.max(stems.layer, leaves.layer, flowers.layer))
    if (width > height) expect(leaves.height).toBeGreaterThan(height * 0.93)
    let right = width < 720 ? 0 : 120
    sheets.forEach(({ home, center, dock, width: w, height: h }, i) => {
      for (const pos of [home, center]) {
        expect(pos.x >= 0 && pos.x + w <= width).toBe(true)
        expect(pos.y >= 0 && pos.y + h <= height).toBe(true)
      }
      const angle = Math.abs(home.angle) * Math.PI / 180
      const padX = (w * Math.cos(angle) + h * Math.sin(angle) - w) / 2
      const padY = (w * Math.sin(angle) + h * Math.cos(angle) - h) / 2
      expect(home.x - padX).toBeGreaterThanOrEqual(0)
      expect(home.x + w + padX).toBeLessThanOrEqual(width)
      expect(home.y - padY).toBeGreaterThanOrEqual(0)
      expect(home.y + h + padY).toBeLessThanOrEqual(height)
      expect(center.x + w / 2).toBeCloseTo(width / 2)
      expect(center.y + h / 2).toBeCloseTo(height / 2)
      const slot = sizes[i].w * dock.scale
      const left = dock.x + [0, 0, 0.315, 0.63, 0][i] * slot
      expect(left).toBeGreaterThan(right)
      right = left + (sizes[i].tab ? 0.37 : 1) * slot
      expect(right).toBeLessThan(width)
      if (sizes[i].tab) {
        const exposed = (height - dock.y) / dock.scale
        expect(exposed).toBeLessThan(sizes[i].tab)
        expect(exposed).toBeGreaterThan(sizes[i].tab - 2)
      }
      if (i > 0 && i < 4) {
        const prev = sheets[i - 1]
        const overlap = prev.home.x + prev.width - home.x
        expect(overlap).toBeGreaterThan(w * 0.25)
        expect(home.x + w / 2).toBeGreaterThan(prev.home.x + prev.width / 2)
      }
    })
  })
}

test('release keeps direction, stops after a pause and limits travel', () => {
  expect(glide(3, -4, 0).x).toBeCloseTo(19.2)
  expect(glide(3, -4, 0).y).toBeCloseTo(-25.6)
  expect(glide(0.5, 0, 40)).toEqual({ x: 12, y: 0 })
  expect(glide(1, -2, 100)).toEqual({ x: 0, y: 0 })
  expect(glide(0, 0, 0)).toEqual({ x: 0, y: 0 })
})

test('tilted step grids and square pads preserve pointer coordinates', () => {
  for (const degrees of [-8, -3, 0, 2, 7]) {
    const c = Math.cos(degrees * Math.PI / 180)
    const s = Math.sin(degrees * Math.PI / 180)
    for (const h of [140, 320]) {
      const w = 320
      const box = { width: w * c + h * Math.abs(s), height: h * c + w * Math.abs(s) }
      const dx = 0.45 * w
      const dy = -0.4 * h
      const point = gridPoint(dx * c - dy * s, dx * s + dy * c, box, c, s)
      expect(point.x).toBeCloseTo(0.95)
      expect(point.y).toBeCloseTo(0.1)
    }
  }
})
