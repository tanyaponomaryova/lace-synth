import { memo } from 'react'
import Ornament from '../Ornament/Ornament.jsx'
import ornament from '../../img/optimized/title-ornament.svg' with { type: 'text' }
import './TitleCard.css'

const motif = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ornament)

function TitleCard() {
  return (
    <header className="TitleCard">
      <div className="title-page">
        <button type="button" className="sheet-toggle" aria-label="Свернуть Lace Synth">
          <span className="card-toggle" aria-hidden="true" />
        </button>
        <Ornament src={motif} />
        <h1 className="title-name">
          <span>LACE</span>{' '}<span>SYNTH</span>
        </h1>
        <div className="title-credit">
          <span>Пономарева Татьяна</span>
          <span>АП’26</span>
        </div>
      </div>
    </header>
  )
}

export default memo(TitleCard)
