import { useLayoutEffect, useRef, useState } from 'react'
import { layoutCards } from './layout.js'
import { useCardDrag } from '../../useCardDrag.js'
import './Desk.css'

export default function Desk({ items }) {
  const board = useRef(null)
  const buttons = useRef(null)
  const [layout, setLayout] = useState([])
  const [positions, setPositions] = useState({})
  const [order, setOrder] = useState([])

  useLayoutEffect(() => {
    const desk = board.current
    const tools = buttons.current
    const elements = Array.from(desk.children)
    function measure() {
      const sizes = elements.map(card => ({
        id: card.dataset.id, w: card.offsetWidth, h: card.offsetHeight,
        tab: card.querySelector('.card-tab')?.offsetHeight
      }))
      setLayout(layoutCards({
        width: desk.clientWidth, height: desk.clientHeight,
        buttonsWidth: tools.offsetWidth, buttonsHeight: tools.offsetHeight, sizes
      }))
    }
    const observer = new ResizeObserver(measure)
    for (const element of [desk, tools, ...elements]) observer.observe(element)
    measure()
    return () => observer.disconnect()
  }, [])

  function raise(id) {
    setOrder(prev => [...prev.filter(key => key !== id), id])
  }

  function place(id, position) {
    setPositions(prev => ({ ...prev, [id]: position }))
  }

  function restoreAll() {
    setPositions({})
    setOrder([])
  }

  function collapseAll() {
    setPositions(Object.fromEntries(items.map(({ id }) => [id, 'dock'])))
  }

  const drag = useCardDrag(raise, place)

  return (
    <>
      <div className="voices" ref={board} {...drag}>
        {items.map(({ id, title, content }, i) => {
          const geometry = layout[i]
          const position = positions[id] ?? 'home'
          const docked = position === 'dock'
          const layer = order.indexOf(id)
          const target = typeof position === 'string' ? geometry?.[position] : geometry && {
            x: position.x * geometry.rangeX,
            y: position.y * geometry.rangeY,
            scale: geometry.home.scale
          }
          return (
            <div key={id} className="desk-card" data-id={id}
              data-range-x={geometry?.rangeX} data-range-y={geometry?.rangeY}
              data-placed={typeof position === 'object' || undefined}
              data-docked={docked || undefined}
              style={target ? {
                '--lift': -geometry.lift + 'px',
                '--tilt': (target.angle ?? 0) + 'deg',
                '--layer': layer < 0 ? geometry.layer : items.length + layer + 1,
                transform: `translate(${target.x}px, ${target.y}px) scale(${target.scale})`
              } : { visibility: 'hidden' }}
              onClick={event => {
                if (docked) {
                  raise(id)
                  place(id, 'center')
                } else if (event.target.closest('.card-tab, .sheet-toggle')) {
                  place(id, 'dock')
                }
              }}>
              <div className="desk-sheet" inert={docked}>{content}</div>
              {docked && <button className="restore-card" type="button" aria-label={'Развернуть ' + title} />}
            </div>
          )
        })}
      </div>
      <div className="desk-actions" ref={buttons}>
        <button className="outline-button" type="button" onClick={collapseAll}>collapse all</button>
        <button className="outline-button" type="button" onClick={restoreAll}>restore all</button>
      </div>
    </>
  )
}
