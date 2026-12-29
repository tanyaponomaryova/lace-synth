import { test, expect } from 'bun:test'
import { layoutCards } from './layout.js'

const sizes = [
  { id: 'master', w: 420, h: 910 },
  { id: 'stems', w: 420, h: 665, tab: 40 },
  { id: 'leaves', w: 420, h: 775, tab: 40 },
  { id: 'flowers', w: 420, h: 595, tab: 40 },
  { id: 'title', w: 420, h: 529 }
]

for (const [width, height] of [[1536, 696], [1440, 900], [1920, 1080], [1024, 600], [390, 844]]) {
  test('cards fit and dock handles stay separate at ' + width + 'x' + height, () => {
    const sheets = layoutCards({ width, height, sizes, buttonsWidth: 120, buttonsHeight: 65 })
    let right = width < 720 ? 0 : 120
    sheets.forEach(({ home, center, dock, width: w, height: h }, i) => {
      for (const pos of [home, center]) {
        expect(pos.x >= 0 && pos.x + w <= width).toBe(true)
        expect(pos.y >= 0 && pos.y + h <= height).toBe(true)
      }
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
      if (width >= 720 && i > 0) {
        const prev = sheets[i - 1]
        const overlap = prev.home.x + prev.width - home.x
        expect(overlap).toBeGreaterThan(0)
        expect(overlap).toBeLessThan(w * 0.04)
      }
    })
  })
}
