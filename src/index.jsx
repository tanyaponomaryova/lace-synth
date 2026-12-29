import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import SynthCard from './components/SynthCard/SynthCard.jsx'
import MasterCard from './components/MasterCard/MasterCard.jsx'
import { STEPS } from './components/Sequencer/pattern.js'
import { Player } from './music/player.js'
import { rows, barsPerSection, sections } from './music/composition.js'
import stemsSvg from './img/stems.svg' with { type: 'text' }
import leavesSvg from './img/leaves.svg' with { type: 'text' }
import flowerSvg from './img/flowers.svg' with { type: 'text' }

const cards = [
  {
    name: 'stems', title: 'Stems Synth', instrument: 'Bass', svg: stemsSvg,
    tabPosition: 'left', noteShape: 'pill',
    axes: ['Drive', 'Pulse'], labels: ['Плотность', 'Пульсация'],
    description: 'Стебель держит ритм. Вправо — больше обертонов в басу, вверх — сильнее пульсация.'
  },
  {
    name: 'leaves', title: 'Leaves Synth', instrument: 'Harmony', svg: leavesSvg,
    tabPosition: 'center', noteShape: 'leaf',
    axes: ['Chorus', 'Pan'], labels: ['Шелест', 'Размах'],
    description: 'Листья заполняют паузы. Вправо — гуще шелест, вверх — шире движение между левым и правым каналами.'
  },
  {
    name: 'flowers', title: 'Flowers Synth', instrument: 'Melody', svg: flowerSvg,
    tabPosition: 'right', noteShape: 'flower',
    axes: ['Echo', 'Feedback'], labels: ['Эхо', 'Повторы'],
    description: 'Цветы вступают во второй части. Вправо — громче эхо, вверх — больше повторов после каждой ноты.'
  }
].map((card, i) => {
  const image = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(card.svg)
  const color = key => 'var(--' + card.name + '-' + key + ')'
  return {
    ...card, voice: 'Voice ' + (i + 1),
    colors: { background: color('background'), ink: color('ink'), accent: color('accent') },
    tabImage: image, tabRepeat: 3, ornament: { src: image, repeat: 12 }
  }
})

function Voice({ config, player, frame }) {
  const { name, axes, labels } = config
  const { bar, step, section } = frame
  const track = player.tracks[name]
  const [volume, setVolume] = useState(track.volume)
  const [cutoff, setCutoff] = useState(track.cutoff)
  const [, redraw] = useState(0)

  return (
    <SynthCard
      {...config}
      sequencer={{
        notes: player.score[bar][name], rows: rows[name], currentStep: step,
        noteShape: config.noteShape,
        barLabel: 'Part ' + sections[section].numeral + ' · ' + (bar % barsPerSection + 1) + '/' + barsPerSection,
        onChange(next) {
          player.score[bar][name] = next
          redraw(n => n + 1)
        }
      }}
      sliders={[
        {
          title: 'Volume', subtitle: 'Громкость', value: volume,
          unit: 'dB', min: -60, max: 0, step: 1,
          onChange(next) {
            setVolume(next)
            player.setVoice(name, 'volume', next)
          }
        },
        {
          title: 'Cutoff', subtitle: 'Яркость', value: cutoff,
          unit: 'Hz', min: 100, max: 12000, step: 50,
          onChange(next) {
            setCutoff(next)
            player.setVoice(name, 'cutoff', next)
          }
        }
      ]}
      surface={{
        x: { title: axes[0], subtitle: labels[0], min: 0, max: 100, step: 1 },
        y: { title: axes[1], subtitle: labels[1], min: 0, max: name === 'flowers' ? 60 : 100, step: 1 },
        columns: 5, rows: 5,
        getPosition: () => player.point(name),
        onMove: point => player.move(name, point),
        onRelease: () => player.release(name)
      }}
    />
  )
}

function App() {
  const [player] = useState(() => new Player())
  const [frame, setFrame] = useState(() => player.read())
  const status = player.status

  useEffect(() => () => player.reset(), [player])
  useEffect(() => {
    if (status !== 'playing') return
    let request
    let last = -1
    function update() {
      const current = player.read()
      const key = current.bar * STEPS + current.step
      if (key !== last) {
        setFrame(current)
        last = key
      }
      request = requestAnimationFrame(update)
    }
    update()
    return () => cancelAnimationFrame(request)
  }, [player, status])

  return (
    <div className="voices">
      <MasterCard player={player} frame={frame} refresh={() => setFrame(player.read())} />
      {cards.map(config => (
        <Voice key={config.name} config={config} player={player} frame={frame} />
      ))}
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
