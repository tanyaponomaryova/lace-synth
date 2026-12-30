import Lace from './components/Lace/Lace.jsx'
import { leafRange } from './music/presets.js'
import { Docked } from './components/Desk/visibility.js'
import Desk from './components/Desk/Desk.jsx'
import { createRoot } from 'react-dom/client'
import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import SynthCard from './components/SynthCard/SynthCard.jsx'
import TitleCard from './components/TitleCard/TitleCard.jsx'
import MasterCard from './components/MasterCard/MasterCard.jsx'
import { createPlayhead } from './music/playhead.js'
import { Player } from './music/player.js'
import { rows, barsPerSection, sections } from './music/composition.js'
import stemsSvg from './img/optimized/stems.svg' with { type: 'text' }
import leavesSvg from './img/optimized/leaves.svg' with { type: 'text' }
import flowerSvg from './img/optimized/flowers.svg' with { type: 'text' }

const cards = [
  {
    name: 'stems', title: 'Stems Synth', instrument: 'Bass', svg: stemsSvg,
    tabPosition: 'left', noteShape: 'pill',
    axes: ['Vibrato', 'Tremolo'], labels: ['Изгиб', 'Пульсация'],
    description: 'Ноты баса направляют стебель. Cutoff меняет толщину, вибрато изгибает линию, тремоло задаёт пульсацию. C1 — бочка.'
  },
  {
    name: 'leaves', title: 'Leaves Synth', instrument: 'Harmony', svg: leavesSvg,
    tabPosition: 'center', noteShape: 'leaf',
    axes: ['Decay', 'Release'], labels: ['Ширина · с', 'Длина · с'],
    description: 'Каждая нота даёт лист, аккорд — пучок листьев. Чем выше Cutoff, тем длиннее и уже листья. Чем дольше затухает звук, тем шире и длиннее лист.'
  },
  {
    name: 'flowers', title: 'Flowers Synth', instrument: 'Melody', svg: flowerSvg,
    tabPosition: 'right', noteShape: 'flower',
    axes: ['Echo', 'Feedback'], labels: ['Эхо', 'Повторы'],
    description: 'Чем больше нот за два такта, тем крупнее цветок. Долгие ноты вытягивают лепестки. Эхо добавляет бутоны рядом.'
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

function Voice({ config, player, frame, playhead }) {
  const { name, axes, labels } = config
  const { bar, section } = frame
  const isLeaf = name === 'leaves'
  const track = player.tracks[name]
  const docked = useContext(Docked)
  const running = !docked && player.status === 'playing'
  const [volume, setVolume] = useState(track.volume)
  const [cutoff, setCutoff] = useState(track.cutoff)
  const [, redraw] = useState(0)
  const changeNotes = useCallback(next => {
    player.score[bar][name] = next
    redraw(n => n + 1)
  }, [bar, name, player])

  const surface = useMemo(() => ({
    x: { title: axes[0], subtitle: labels[0], min: 0, max: isLeaf ? leafRange.decay : 100, step: isLeaf ? 0.01 : 1 },
    y: { title: axes[1], subtitle: labels[1], min: 0, max: isLeaf ? leafRange.release : name === 'flowers' ? 60 : 100, step: isLeaf ? 0.01 : 1 },
    columns: 5, rows: 5, running,
    getPosition: () => player.point(name),
    isMoving: () => player.moving(name),
    onMove: point => player.move(name, point),
    onRelease: () => player.release(name)
  }), [axes, labels, isLeaf, name, player, player.timeline, running, docked])

  return (
    <SynthCard
      {...config}
      sequencer={{
        notes: player.score[bar][name], rows: rows[name], playhead: docked ? null : playhead,
        noteShape: config.noteShape,
        barLabel: 'Part ' + sections[section].numeral + ' · ' + (bar % barsPerSection + 1) + '/' + barsPerSection,
        onChange: changeNotes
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
          title: 'Cutoff', subtitle: 'Яркость', value: isLeaf ? player.leafFrequency(bar) : cutoff,
          unit: 'Hz', min: 100, max: 12000, step: 50,
          onChange(next) {
            setCutoff(next)
            player.setVoice(name, 'cutoff', next)
          }
        }
      ]}
      surface={surface}
    />
  )
}

function App() {
  const [player] = useState(() => new Player())
  const [playhead] = useState(createPlayhead)
  const [frame, setFrame] = useState(() => player.read())
  const status = player.status

  useEffect(() => () => player.reset(), [player])
  useEffect(() => {
    if (status !== 'playing') return
    let request
    function update() {
      const current = player.read()
      playhead.set(current.step)
      if (current.bar !== frame.bar) setFrame(current)
      request = requestAnimationFrame(update)
    }
    update()
    return () => cancelAnimationFrame(request)
  }, [player, status, playhead, frame.bar])

  function refresh() {
    const current = player.read()
    playhead.set(current.step)
    setFrame(current)
  }

  return (
    <>
      <Lace player={player} />
      <Desk items={[
        {
          id: 'master', title: 'Master',
          content: <MasterCard player={player} frame={frame} refresh={refresh} />
        },
        ...cards.map(config => ({
          id: config.name, title: config.title,
          content: <Voice config={config} player={player} frame={frame} playhead={playhead} />
        })),
        { id: 'title', title: 'Lace Synth', content: <TitleCard /> }
      ]} />
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
