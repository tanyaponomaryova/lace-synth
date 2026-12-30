import { memo } from 'react'
import './Ornament.css'

function Ornament({ src, repeat = 1, color = 'currentColor' }) {
  // A missing image still reserves the same space in the card.
  return (
    <span className="Ornament" aria-hidden="true" style={{ color }}>
      {src && Array.from({ length: repeat }, (_, i) => (
        <span key={i} style={{ maskImage: 'url(' + JSON.stringify(src) + ')' }} />
      ))}
    </span>
  )
}

export default memo(Ornament)
