import { localPointer } from '../Desk/pointer.js'
import ClearButton from '../ClearButton/ClearButton.jsx'
import { memo, useRef, useState, useSyncExternalStore } from 'react'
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

// One bit per sixteenth. A dragged note only invalidates its own row.
const NoteRow = memo(function NoteRow({ pitch, mask }) {
  return <div className="seq-row">
    <span className="seq-label">{pitch}</span>
    {steps.map(i => <button key={i} type="button" data-pitch={pitch} data-step={i}
      aria-label={pitch + ', шаг ' + (i + 1)}
      aria-pressed={Boolean(mask & (1 << i))}
    />)}
  </div>
})

function Sequencer({ notes, onChange, currentStep, playhead, barLabel, rows = pitches, noteShape = 'pill' }) {
  const drag = useRef(null)
  const [preview, setPreview] = useState(null)
  const visible = preview ?? notes

  const masks = new Map()
  for (const { pitch, start, length } of visible) {
    const bits = ((1 << length) - 1) << start
    masks.set(pitch, (masks.get(pitch) ?? 0) | bits)
  }

  function begin(e) {
    const { pitch, step } = e.target.dataset
    if (!pitch || drag.current || e.button !== 0 || !e.isPrimary) return
    const down = Number(step)
    e.target.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, pitch, down, end: down, moved: false, notes, onChange }
    if (!noteAt(notes, pitch, down)) setPreview(edit(notes, pitch, down, down, false))
  }

  function update(e, finish) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const box = e.currentTarget.getBoundingClientRect()
    const end = Math.max(0, Math.min(STEPS - 1,
      Math.floor(localPointer(e, box).x * STEPS)))
    if (!finish && end === d.end) return
    d.end = end
    d.moved ||= end !== d.down
    const result = edit(d.notes, d.pitch, d.down, end, d.moved)
    if (finish) {
      cancel()
      d.onChange(result)
    } else if (d.moved) setPreview(result)
  }

  function click(e) {
    const { pitch, step } = e.target.dataset
    if (pitch && e.detail === 0) onChange(edit(notes, pitch, Number(step), Number(step), false))
  }

  function resize(e) {
    const { pitch, step } = e.target.dataset
    if (!pitch || !e.shiftKey || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return
    e.preventDefault()
    const n = noteAt(notes, pitch, Number(step))
    if (n) onChange(edit(notes, pitch, Number(step),
      n.start + n.length - (e.key === 'ArrowLeft' ? 2 : 0), true))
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
      onPointerDown={begin} onClick={click} onKeyDown={resize}
      onPointerMove={e => update(e, false)} onPointerUp={e => update(e, true)}
      onLostPointerCapture={e => { if (drag.current?.id === e.pointerId) cancel() }}>
      {rows.map(pitch => <NoteRow key={pitch} pitch={pitch} mask={masks.get(pitch) ?? 0} />)}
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

export default memo(Sequencer)
