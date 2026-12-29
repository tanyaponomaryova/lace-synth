import { createRoot } from 'react-dom/client'
import { useRef, useState } from 'react'
import * as Tone from 'tone'
import SynthCard from './components/SynthCard/SynthCard.jsx'
import { STEPS } from './components/Sequencer/pattern.js'

import flowerSvg from './img/flowers.svg' with { type: 'text' }

import stemsSvg from './img/stems.svg' with { type: 'text' }
import leavesSvg from './img/leaves.svg' with { type: 'text' }

const bpm = 112
const barMs = 4 * 60000 / bpm

function card(name, number, tabPosition, svg, noteShape = 'pill') {
  const key = name.toLowerCase()
  const image = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  return {
    title: name + ' Synth',
    voice: 'Voice ' + number,
    instrument: 'Bass',
    tabPosition,
    noteShape,
    colors: {
      background: 'var(--' + key + '-background)',
      ink: 'var(--' + key + '-ink)',
      accent: 'var(--' + key + '-accent)'
    },
    tabImage: image,
    tabRepeat: 3,
    ornament: { src: image, repeat: 12 },
    description: 'Поставь ноты на сетке. Потяни ноту вправо, чтобы она звучала дольше.\n\nПередвигай круг, чтобы менять атаку и затухание звука. Отпусти его, и он плавно вернётся к своей траектории.'
  }
}

const cards = [
  card('Stems', 1, 'left', stemsSvg),
  card('Leaves', 2, 'center', leavesSvg, 'leaf'),
  card('Flowers', 3, 'right', flowerSvg, 'flower')
]

function envelopePosition(time) {
  const bar = time / barMs
  return {
    x: 0.5 - 0.5 * Math.cos(Math.PI * bar / 4),
    y: 0.5 + 0.5 * Math.sin(Math.PI * bar / 2)
  }
}

function Voice({ config, track, step }) {
  const [notes, setNotes] = useState(track.notes)
  const [volume, setVolume] = useState(track.volume)
  const [cutoff, setCutoff] = useState(track.cutoff)

  return (
    <SynthCard
      {...config}
      sequencer={{
        notes, currentStep: step, noteShape: config.noteShape,
        onChange(next) {
          track.notes = next
          setNotes(next)
        }
      }}
      sliders={[
        {
          title: 'Volume', subtitle: 'Громкость', value: volume,
          unit: 'dB', min: -60, max: 0, step: 1,
          onChange(next) {
            track.volume = next
            setVolume(next)
            track.audio?.synth.volume.rampTo(next, 0.02)
          }
        },
        {
          title: 'Cutoff', subtitle: 'Яркость', value: cutoff,
          unit: 'Hz', min: 100, max: 12000, step: 100,
          onChange(next) {
            track.cutoff = next
            setCutoff(next)
            track.audio?.filter.frequency.rampTo(next, 0.02)
          }
        }
      ]}
      surface={{
        x: { title: 'Attack', subtitle: 'Атака', min: 0, max: 0.08, step: 0.001, unit: 's' },
        y: { title: 'Release', subtitle: 'Затухание', min: 0, max: 0.8, step: 0.001, unit: 's' },
        getPosition: envelopePosition,
        returnMs: 2 * barMs,
        onChange(attack, release) {
          track.envelope = { attack, release }
        }
      }}
    />
  )
}

function createTrack() {
  return {
    notes: [], volume: -20, cutoff: 6000,
    envelope: { attack: 0.04, release: 0.4 },
    audio: null
  }
}

function App() {
  const [tracks] = useState(() => cards.map(createTrack))
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const player = useRef(null)

  async function toggle() {
    const transport = Tone.getTransport()
    if (player.current !== null) {
      transport.clear(player.current)
      transport.stop()
      player.current = null
      for (const track of tracks) {
        track.audio.synth.dispose()
        track.audio.filter.dispose()
        track.audio = null
      }
      setPlaying(false)
      setStep(0)
      return
    }

    await Tone.start()
    if (player.current !== null) return
    transport.bpm.value = bpm
    for (const track of tracks) {
      const filter = new Tone.Filter(track.cutoff, 'lowpass').toDestination()
      const synth = new Tone.PolySynth(Tone.Synth, {
        volume: track.volume,
        envelope: { ...track.envelope, decay: 0.04, sustain: 0.75 }
      }).connect(filter)
      track.audio = { synth, filter }
    }

    let index = 0
    const id = transport.scheduleRepeat(time => {
      const current = index
      index = (index + 1) % STEPS
      const duration = Tone.Time('16n').toSeconds()
      for (const track of tracks) {
        const { synth } = track.audio
        synth.set({ envelope: track.envelope })
        for (const n of track.notes) {
          if (n.start === current) {
            synth.triggerAttackRelease(n.pitch, duration * n.length, time)
          }
        }
      }
      Tone.getDraw().schedule(() => {
        if (player.current === id) setStep(current)
      }, time)
    }, '16n')
    player.current = id
    setPlaying(true)
    transport.start()
  }

  return (
    <>
      <div className="voices">
        {cards.map((config, index) => (
          <Voice key={config.title} config={config} track={tracks[index]} step={step} />
        ))}
      </div>
      <button className="transport" onClick={toggle}>{playing ? 'Stop' : 'Play'}</button>
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
