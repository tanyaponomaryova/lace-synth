import './ClearButton.css'

export default function ClearButton({ onClick }) {
  return (
    <button className="outline-button" type="button" onClick={onClick}>
      Очистить
    </button>
  )
}
