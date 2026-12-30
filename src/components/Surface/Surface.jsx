import { memo, useEffect, useEffectEvent, useRef, useState } from 'react'
import { axisValue, blend, center, clamp, pointerPosition, thumbSize } from './geometry.js'
import './Surface.css'

function Heading({ axis }) {
  return (
    <div className="surface-heading">
      <span>{axis.title}</span>
      {axis.subtitle && <small>{axis.subtitle}</small>}
    </div>
  )
}

// Both the ticks and guides follow the center of the thumb.
function position(fraction, count) {
  return center(fraction, count) * 100 + '%'
}

const Scale = memo(function Scale({ axis, count, direction }) {
  const side = direction === 'x' ? 'left' : 'bottom'
  return Array.from({ length: count + 1 }, (_, i) => {
    if (i === 0 && axis.min === 0) return null
    const value = axis.min + (axis.max - axis.min) * i / count
    return (
      <div key={i} className={'surface-axis surface-' + direction}
        data-min={i === 0 || undefined} data-max={i === count || undefined}
        style={{ [side]: i > 0 && i < count ? 100 * i / count + '%' : position(i / count, count) }}>
        {i > 0 && i < count && <i className="surface-line" />}
        <span>{Number(value.toFixed(axis.precision ?? 3))}</span>
      </div>
    )
  })
})

// getPosition returns normalized coordinates. The axes convert them to sound parameters.
function Surface({
  x, y, columns = 8, rows = 8, thumbImage, getPosition, returnMs = 1500, onChange,
  running = true, isMoving, initialPosition = { x: 0.5, y: 0.5 }, onMove, onRelease
}) {
  const [point, setPoint] = useState(() => getPosition?.(0) ?? initialPosition)
  const [releaseCount, wake] = useState(0)
  const hand = useRef(null)
  const returning = useRef(null)
  const thumb = useRef(null)
  const valueX = axisValue(x, point.x)
  const valueY = axisValue(y, point.y)

  const notify = useEffectEvent(() => onChange?.(valueX, valueY))
  useEffect(() => { notify() }, [valueX, valueY])

  useEffect(() => {
    if (!getPosition) return
    let frame
    let last = -Infinity
    function animate(now) {
      // Automated motion is slow. Keep direct pointer input at full speed.
      if (hand.current) return
      if (now - last >= 32) {
        last = now
        const target = getPosition(now)
        const release = returning.current
        const progress = release && returnMs > 0 ? (now - release.time) / returnMs : 1
        const next = progress < 1 ? blend(release.from, target, progress) : target
        if (progress >= 1) returning.current = null
        setPoint(old => old.x === next.x && old.y === next.y
          ? old : { x: clamp(next.x), y: clamp(next.y) })
        if (!running || (isMoving && !isMoving())) return
      }
      frame = requestAnimationFrame(animate)
    }
    // Sync once on pause/seek. Static pads sleep until pointer release.
    animate(performance.now())
    return () => cancelAnimationFrame(frame)
  }, [getPosition, isMoving, running, returnMs, releaseCount])

  function move(event) {
    const drag = hand.current
    if (drag?.id !== event.pointerId) return
    drag.point = pointerPosition(event, event.currentTarget.getBoundingClientRect(), drag.offset, columns, rows)
    setPoint(drag.point)
    onMove?.(drag.point)
  }

  function begin(event) {
    if (hand.current || event.button !== 0 || !event.isPrimary) return
    const box = thumb.current.getBoundingClientRect()
    const offset = event.target === thumb.current
      ? { x: event.clientX - box.left - box.width / 2, y: event.clientY - box.top - box.height / 2 }
      : { x: 0, y: 0 }
    hand.current = { id: event.pointerId, offset }
    returning.current = null
    event.currentTarget.setPointerCapture(event.pointerId)
    move(event)
  }

  function release(event) {
    if (hand.current?.id !== event.pointerId) return
    if (onRelease) onRelease()
    else returning.current = { from: hand.current.point, time: performance.now() }
    hand.current = null
    if (getPosition) wake(count => count + 1)
  }

  return (
    <section className="Surface" aria-label={x.title + ' / ' + y.title}>
      <div className="surface-body">
        <Heading axis={x} />
        <div className="surface-grid"
          style={{ '--columns': columns, '--rows': rows, '--size': thumbSize * 100 + '%' }}
          onPointerDown={begin} onPointerMove={move} onPointerUp={release}
          onPointerCancel={release} onLostPointerCapture={release}>
          <Scale axis={x} count={columns} direction="x" />
          <Scale axis={y} count={rows} direction="y" />
          <div className="surface-guides" style={{
            width: position(point.x, columns), height: position(point.y, rows)
          }} />
          <div className="surface-thumb" ref={thumb} style={{
            left: position(point.x, columns), bottom: position(point.y, rows)
          }}>
            {thumbImage && <img src={thumbImage} alt="" draggable={false} />}
          </div>
        </div>
        <Heading axis={y} />
      </div>
    </section>
  )
}

export default memo(Surface)
