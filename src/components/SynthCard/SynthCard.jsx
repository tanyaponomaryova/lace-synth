import { useId, useState } from 'react'
import Description from '../Description/Description.jsx'
import Ornament from '../Ornament/Ornament.jsx'
import Sequencer from '../Sequencer/Sequencer.jsx'
import Slider from '../Slider/Slider.jsx'
import Surface from '../Surface/Surface.jsx'
import './SynthCard.css'

export default function SynthCard({
  title, voice, instrument, description, colors,
  tabPosition = 'right', tabImage, tabRepeat = 1, ornament,
  sequencer, sliders, surface
}) {
  const [collapsed, setCollapsed] = useState(false)
  const panelId = useId()
  const palette = {
    '--card-paper': colors.background,
    '--card-ink': colors.ink,
    '--card-accent': colors.accent
  }

  return (
    <article className="SynthCard" style={palette} data-tab={tabPosition} aria-label={title}>
      <button type="button" className="card-tab"
        aria-label={(collapsed ? 'Развернуть ' : 'Свернуть ') + title}
        aria-controls={panelId} aria-expanded={!collapsed}
        onClick={() => setCollapsed(previous => !previous)}>
        <Ornament src={tabImage} repeat={tabRepeat} color="var(--card-accent)" />
        <span className="card-toggle" aria-hidden="true" />
      </button>

      <div id={panelId} className="card-panel" hidden={collapsed}>
        <header className="card-header">
          <h2>{title}</h2>
          <Description>{voice}<br />{instrument}</Description>
        </header>
        <Ornament color="var(--card-accent)" {...ornament} />
        <Sequencer {...sequencer} />
        <div className="card-controls">
          <div className="card-parameters">
            {sliders.map(slider => <Slider key={slider.title} {...slider} />)}
            <Description>{description}</Description>
          </div>
          <Surface {...surface} />
        </div>
        <Ornament color="var(--card-accent)" {...ornament} />
      </div>
    </article>
  )
}
