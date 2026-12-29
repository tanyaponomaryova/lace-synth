import { test, expect } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import MasterCard from './MasterCard.jsx'
import { locate, sectionSteps } from '../../music/composition.js'

function render(status, pending = null) {
  const player = { status, master: {
    volume: -5, bpm: 96, vibrato: 6, bass: 0, treble: 0, room: 12, width: 52
  } }
  const frame = { ...locate(sectionSteps * 2), pending }
  return renderToStaticMarkup(<MasterCard player={player} frame={frame} />)
}

test('the master offers start, pause or resume and only shows restart after starting', () => {
  const ready = render('ready')
  expect(ready).toContain('>Start</button>')
  expect(ready).not.toContain('Restart')
  expect(ready.match(/type="range"/g)).toHaveLength(3)
  expect(ready.match(/class="Surface"/g)).toHaveLength(1)
  expect(ready).toContain('Bass / Treble')
  expect(ready).not.toContain('Width / Reverb')
  for (const [status, label] of [['playing', 'Pause'], ['paused', 'Resume']]) {
    const html = render(status)
    expect(html).toContain('>' + label + '</button>')
    expect(html).toContain('aria-label="Restart"')
  }
})

test('the marker and queued section are distinct', () => {
  const paused = render('paused')
  expect(paused).toContain('top:50%')
  expect(paused.match(/class="part-number"/g)).toHaveLength(4)
  const playing = render('playing', 0)
  expect(playing).toContain('data-pending="true"><span class="part-number">Part I</span>')
  expect(playing).toContain('aria-current="step"><span class="part-number">Part III</span>')
})
