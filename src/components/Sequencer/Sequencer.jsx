import { localPointer } from '../Desk/pointer.js'
import ClearButton from '../ClearButton/ClearButton.jsx'
import { useRef, useState, useSyncExternalStore } from 'react'
import { STEPS, pitches, edit, noteAt } from './pattern.js'
import './Sequencer.css'

const steps = Array.from({ length: STEPS }, (_, i) => i)

function FlowerNote({ length }) {
  // One cell is 100 units. Every extra step adds two pairs of petals.
  const width = length * 100
  return (
    <svg viewBox={`0 0 ${width} 100`} width="100%" height="100%" aria-hidden="true">
      <rect x="6" y="32" width={width - 12} height="36" rx="18" />
      {Array.from({ length: 2 * length - 1 }, (_, index) => (
        <g key={index}>
          <circle cx={(index + 1) * 50} cy="24" r="18" />
          <circle cx={(index + 1) * 50} cy="76" r="18" />
        </g>
      ))}
    </svg>
  )
}

function Pointer({ currentStep }) {
  return <svg className="seq-pointer" viewBox="0 0 24 22"
    style={{ left: (currentStep + 0.5) / STEPS * 100 + '%' }} aria-hidden="true">
    <path d="M4 1H20Q25 1 23 5L14 20Q12 23 10 20L1 5Q-1 1 4 1"/>
  </svg>
}

function PlayingPointer({ playhead }) {
  const currentStep = useSyncExternalStore(playhead.subscribe, playhead.getSnapshot, playhead.getSnapshot)
  return <Pointer currentStep={currentStep} />
}

export default function Sequencer({ notes, onChange, currentStep, playhead, barLabel, rows = pitches, noteShape = 'pill' }) {
  const drag = useRef(null)
  const [preview, setPreview] = useState(null)
  const visible = preview ?? notes

  function begin(e, pitch, down) {
    if (drag.current || e.button !== 0 || !e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, pitch, down, moved: false, notes, onChange }
    if (!noteAt(notes, pitch, down)) setPreview(edit(notes, pitch, down, down, false))
  }

  function update(e, finish) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const box = e.currentTarget.getBoundingClientRect()
    const end = Math.max(0, Math.min(STEPS - 1,
      Math.floor(localPointer(e, box).x * STEPS)))
    d.moved ||= end !== d.down
    const result = edit(d.notes, d.pitch, d.down, end, d.moved)
    if (finish) {
      cancel()
      d.onChange(result)
    } else if (d.moved) setPreview(result)
  }

  function cancel() {
    drag.current = null
    setPreview(null)
  }

  return <section className="Sequencer" aria-label="Секвенсор">
    <div className="seq-actions">
      {barLabel && <span className="seq-location">{barLabel}</span>}
      <ClearButton onClick={() => {
        cancel()
        onChange([])
      }} />
    </div>
    <div className="seq-grid" style={{ '--steps': STEPS, '--rows': rows.length }}
      onPointerMove={e => update(e, false)} onPointerUp={e => update(e, true)}
      onLostPointerCapture={e => { if (drag.current?.id === e.pointerId) cancel() }}>
      {rows.map((pitch, row) => <div className="seq-row" key={pitch}>
        <span className="seq-label">{pitch}</span>
        {steps.map(i => <button key={i} type="button"
          aria-label={pitch + ', шаг ' + (i + 1)}
          aria-pressed={!!noteAt(visible, pitch, i)}
          onPointerDown={e => begin(e, pitch, i)}
          onClick={e => { if (e.detail === 0) onChange(edit(notes, pitch, i, i, false)) }}
          onKeyDown={e => {
            if (!e.shiftKey || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return
            e.preventDefault()
            const n = noteAt(notes, pitch, i)
            if (n) onChange(edit(notes, pitch, i,
              n.start + n.length - (e.key === 'ArrowLeft' ? 2 : 0), true))
          }}
        />)}
      </div>)}
      {steps.map(i => <span className="seq-number" key={i}
        style={{ left: (i + 0.5) / STEPS * 100 + '%' }}>{i + 1}</span>)}
      {steps.filter(i => i && i % 4 === 0).map(i =>
        <i className="seq-bar" key={i} style={{ left: i / STEPS * 100 + '%' }} />)}
      {visible.map(n => (
        <i className="seq-note" key={n.pitch + ':' + n.start} data-shape={noteShape}
          style={{ '--x': n.start, '--y': rows.indexOf(n.pitch), '--length': n.length }}>
          {noteShape === 'flower' && <FlowerNote length={n.length} />}
        </i>
      ))}
      {playhead ? <PlayingPointer playhead={playhead} />
        : currentStep != null && <Pointer currentStep={currentStep} />}
    </div>
  </section>
}
