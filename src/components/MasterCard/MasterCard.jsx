import { useState } from 'react'
import ProgressBar from '../ProgressBar/ProgressBar.jsx'
import Slider from '../Slider/Slider.jsx'
import Surface from '../Surface/Surface.jsx'
import './MasterCard.css'

const faders = [
  { key: 'volume', title: 'Volume', subtitle: 'Громкость', min: -60, max: 0, unit: 'dB' },
  { key: 'bpm', title: 'BPM', subtitle: 'Темп', min: 50, max: 180 },
  { key: 'vibrato', title: 'Vibrato', subtitle: 'Вибрато', min: 0, max: 100, unit: '%' }
]
const labels = { ready: 'Start', playing: 'Pause', paused: 'Resume' }

export default function MasterCard({ player, frame, refresh }) {
  const [values, setValues] = useState(() => ({ ...player.master }))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const status = player.status

  async function control(restart) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      if (restart) await player.restart()
      else await player.toggle()
    } catch (e) {
      console.error(e)
      player.reset()
      player.status = 'ready'
      setError('Не удалось запустить звук. Попробуйте ещё раз.')
    } finally {
      refresh()
      setBusy(false)
    }
  }

  return (
    <section className="MasterCard" aria-label="Мастер-канал">
      <div className="master-page">
        <ProgressBar frame={frame} player={player} onSelect={index => {
          if (!busy) {
            player.seek(index)
            refresh()
          }
        }} />
        <div className="master-controls">
          <header>
            <h1>Master</h1>
            <div className="master-transport">
              {status !== 'ready' &&
                <button className="restart" type="button" title="Restart" aria-label="Restart"
                  disabled={busy} onClick={() => control(true)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M20 9a8.5 8.5 0 1 0 0 6M20 3v6h-6" />
                  </svg>
                </button>}
              <button type="button" className="transport" disabled={busy}
                onClick={() => control(false)}>{labels[status]}</button>
            </div>
            {error && <p role="alert">{error}</p>}
          </header>
          <div className="master-faders">
            {faders.map(({ key, ...props }) => (
              <Slider key={key} {...props} value={values[key]} onChange={value => {
                setValues(previous => ({ ...previous, [key]: value }))
                player.setMaster(key, value)
              }} />
            ))}
          </div>
          <Surface
            x={{ title: 'Bass', subtitle: 'Низ · dB', min: -8, max: 8, step: 0.1 }}
            y={{ title: 'Treble', subtitle: 'Верх · dB', min: -8, max: 8, step: 0.1 }}
            onChange={(bass, treble) => {
              player.setMaster('bass', bass)
              player.setMaster('treble', treble)
            }}
          />
          <Surface
            initialPosition={{ x: values.width / 100, y: values.room / 50 }}
            x={{ title: 'Width', subtitle: 'Стерео · %', min: 0, max: 100, step: 1 }}
            y={{ title: 'Reverb', subtitle: 'Пространство · %', min: 0, max: 50, step: 1 }}
            columns={5} rows={5}
            onChange={(width, room) => {
              player.setMaster('width', width)
              player.setMaster('room', room)
            }}
          />
        </div>
      </div>
    </section>
  )
}
