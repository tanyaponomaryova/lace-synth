import './ClearButton.css'

export default function ClearButton({ onClick }) {
  return (
    <button className="ClearButton" type="button" onClick={onClick}>
      Очистить
    </button>
  )
}
