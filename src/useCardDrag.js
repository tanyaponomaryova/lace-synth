import { useRef } from 'react'

const controls = '.Slider, .Surface, .Sequencer, .ProgressBar, button:not(.card-tab), input, a'
const fraction = (value, range) => range > 0 ? Math.max(0, Math.min(1, value / range)) : 0

// Ignore a pause before release, and cap even a very fast flick at 32 px.
export function glide(vx, vy, idle) {
  const speed = Math.hypot(vx, vy)
  if (speed < 0.06 || idle >= 80) return { x: 0, y: 0 }
  const time = Math.min(48, 32 / speed) * (1 - idle / 80)
  return { x: vx * time, y: vy * time }
}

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
      rangeX: Number(card.dataset.rangeX), rangeY: Number(card.dataset.rangeY),
      lastX: event.clientX, lastY: event.clientY, time: event.timeStamp,
      vx: 0, vy: 0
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
    const dt = Math.max(8, event.timeStamp - d.time)
    const weight = !d.moved || dt > 80 ? 1 : 0.65
    d.vx += ((event.clientX - d.lastX) / dt - d.vx) * weight
    d.vy += ((event.clientY - d.lastY) / dt - d.vy) * weight
    d.lastX = event.clientX
    d.lastY = event.clientY
    d.time = event.timeStamp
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
    if (d.moved && event.type === 'pointerup' && !d.card.dataset.docked &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const drift = glide(d.vx, d.vy, event.timeStamp - d.time)
      if (drift.x || drift.y) {
        place(d.card.dataset.id, {
          x: fraction(d.left + d.lastX - d.startX + drift.x, d.rangeX),
          y: fraction(d.top + d.lastY - d.startY + drift.y, d.rangeY)
        })
      }
    }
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
