import { useLayoutEffect, useRef } from 'react'
import { createFabric } from './fabric.js'
import './Lace.css'

export default function Lace({ player }) {
  const canvas = useRef(null)
  const drawing = useRef({})
  const status = player.status

  useLayoutEffect(() => {
    const element = canvas.current
    const host = element.parentElement
    const ink = getComputedStyle(element).getPropertyValue('--lace-thread').trim()
    const state = drawing.current
    let request

    function paint() {
      const steps = player.weaving.advance(player.context?.rawContext.currentTime ?? 0)
      const offset = player.weaving.offset
      if (state.history !== steps) {
        state.history = steps
        state.drawn = offset
        state.fabric = createFabric(element, ink, offset)
      }
      while (state.drawn < offset + steps.length) state.fabric.stitch(steps[state.drawn++ - offset])
      player.weaving.discardBefore(state.fabric.discardBefore)
      if (state.drawn) {
        const elapsed = player.elapsed()
        state.fabric.scroll(elapsed % 1)
      }
    }

    function animate() {
      paint()
      if (status === 'playing') request = requestAnimationFrame(animate)
    }
    const observer = new ResizeObserver(() => {
      if (host.clientWidth === state.width && host.clientHeight === state.height) return
      state.width = host.clientWidth
      state.height = host.clientHeight
      state.history = null
      paint()
    })
    observer.observe(host)
    animate()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(request)
    }
  }, [player, status])

  return <div className="Lace" aria-hidden="true"><canvas ref={canvas} /></div>
}
