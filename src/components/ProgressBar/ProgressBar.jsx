import { Docked } from '../Desk/visibility.js'
import { useContext, useEffect, useRef } from 'react'
import { barsPerSection, sections } from '../../music/composition.js'
import './ProgressBar.css'

export default function ProgressBar({ frame, player, onSelect }) {
  const marker = useRef(null)
  const playing = !useContext(Docked) && player.status === 'playing'
  useEffect(() => {
    if (!playing) return
    let request
    function draw() {
      marker.current.style.top = player.read().progress * 100 + '%'
      request = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(request)
  }, [player, playing])

  return (
    <nav className="ProgressBar" aria-label="Части композиции">
      {sections.map(({ title, numeral, text }, i) => (
        <button type="button" key={title}
          aria-current={frame.section === i ? 'step' : undefined}
          data-pending={frame.pending === i || undefined}
          onClick={() => onSelect(i)}>
          <span className="part-number">Part {numeral}</span>
          <strong>{title}</strong>
          <span className="part-caption">{text}</span>
          {frame.pending === i && <span className="part-cue">Со след. такта</span>}
          {frame.pending !== i && frame.section === i &&
            <span className="part-cue">Такт {frame.bar % barsPerSection + 1} / {barsPerSection}</span>}
        </button>
      ))}
      <span className="part-marker" ref={marker} aria-hidden="true"
        style={{ top: playing ? undefined : frame.progress * 100 + '%' }} />
    </nav>
  )
}
