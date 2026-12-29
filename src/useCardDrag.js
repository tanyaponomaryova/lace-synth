import { useRef } from 'react'

const controls = '.Slider, .Surface, .Sequencer, .ProgressBar, button:not(.card-tab), input, a'
const fraction = (value, range) => range > 0 ? Math.max(0, Math.min(1, value / range)) : 0

export function useCardDrag(raise, place) {
  const drag = useRef(null)
  const draggedTab = useRef(null)

  function begin(event) {
    if (event.button !== 0 || !event.isPrimary || drag.current) return
    draggedTab.current = null
    const card = event.target.closest('.desk-card')
    if (!card || card.dataset.docked) return
    raise(card.dataset.id)
    if (event.target.closest(controls)) return

    const tab = event.target.closest('.card-tab')
    const box = card.getBoundingClientRect()
    drag.current = {
      card, tab, id: event.pointerId, moved: false,
      startX: event.clientX, startY: event.clientY,
      left: box.left, top: box.top,
      rangeX: event.currentTarget.clientWidth - box.width,
      rangeY: event.currentTarget.clientHeight - box.height
    }
    const handle = tab || card
    handle.setPointerCapture(event.pointerId)
  }

  function move(event) {
    const d = drag.current
    if (!d || d.id !== event.pointerId || d.card.dataset.docked) return
    const dx = event.clientX - d.startX
    const dy = event.clientY - d.startY
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    d.moved = true
    d.card.dataset.dragging = 'true'
    // Relative positions keep a dragged card in bounds when the window resizes.
    place(d.card.dataset.id, {
      x: fraction(d.left + dx, d.rangeX),
      y: fraction(d.top + dy, d.rangeY)
    })
  }

  function end(event) {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    if (d.moved) draggedTab.current = d.tab
    d.card.removeAttribute('data-dragging')
    drag.current = null
  }

  function click(event) {
    if (event.detail && draggedTab.current?.contains(event.target)) {
      event.stopPropagation()
      draggedTab.current = null
    }
  }

  return {
    onPointerDownCapture: begin, onPointerMove: move,
    onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end,
    onClickCapture: click
  }
}
