import { test, expect } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import Sequencer from './Sequencer.jsx'

function renderNote(noteShape, length) {
  const notes = [{ pitch: 'C4', start: 0, length }]
  return renderToStaticMarkup(
    <Sequencer notes={notes} rows={['C4']} noteShape={noteShape} />
  )
}

test('leaf and default notes keep one silhouette for a sustained note', () => {
  for (const shape of ['leaf', undefined]) {
    const html = renderNote(shape, 3)
    expect(html).toContain('data-shape="' + (shape ?? 'pill') + '"')
    expect(html.match(/class="seq-note"/g)).toHaveLength(1)
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(3)
  }
})

test('flowers grow extra petal pairs without splitting a held note', () => {
  for (const length of [1, 2, 3, 16]) {
    const html = renderNote('flower', length)
    expect(html.match(/class="seq-note"/g)).toHaveLength(1)
    expect(html).toContain('viewBox="0 0 ' + length * 100 + ' 100"')
    expect(html.match(/<circle /g)).toHaveLength(4 * length - 2)
  }
})
