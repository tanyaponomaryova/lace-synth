import { useId } from 'react'
import './Slider.css'

export default function Slider({
  title, subtitle, value, unit = '', min = 0, max = 100, step = 1, onChange
}) {
  const id = useId()
  const display = unit ? value + ' ' + unit : String(value)

  return (
    <div className="Slider">
      <div className="slider-header">
        <label htmlFor={id}>
          {title}
          {subtitle && <span>{subtitle}</span>}
        </label>
        <output htmlFor={id}>{display}</output>
      </div>
      <div className="slider-track">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={display}
          onChange={event => onChange(event.currentTarget.valueAsNumber)}
        />
      </div>
    </div>
  )
}