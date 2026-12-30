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
    const state = drawing.current
    let request, resizeTimer

    function paint() {
      const steps = player.weaving.advance(player.context?.rawContext.currentTime ?? 0)
      const offset = player.weaving.offset
      // An idle synth needs no backing bitmap, even at high pixel densities.
      if (!steps.length) {
        if (state.fabric) {
          element.width = element.height = 1
          state.fabric = state.history = null
        }
        return
      }
      if (state.history !== steps) {
        state.width = host.clientWidth
        state.height = host.clientHeight
        state.drawn = offset
        const ink = getComputedStyle(element).getPropertyValue('--lace-thread').trim()
        state.fabric = createFabric(element, ink, offset)
        state.history = steps
      }
      while (state.drawn < offset + steps.length) state.fabric.stitch(steps[state.drawn++ - offset])
      player.weaving.discardBefore(state.fabric.discardBefore)
      state.fabric.scroll(player.elapsed() % 1)
    }

    function animate() {
      paint()
      if (status === 'playing') request = requestAnimationFrame(animate)
    }
    const observer = new ResizeObserver(() => {
      clearTimeout(resizeTimer)
      if (!state.fabric || (host.clientWidth === state.width && host.clientHeight === state.height)) return
      // Keep scrolling the cached image until the window settles.
      resizeTimer = setTimeout(() => {
        state.history = null
        paint()
      }, 120)
    })
    observer.observe(host)
    animate()
    return () => {
      clearTimeout(resizeTimer)
      observer.disconnect()
      cancelAnimationFrame(request)
    }
  }, [player, status])

  return <div className="Lace" aria-hidden="true"><canvas ref={canvas} width="1" height="1" data-playing={status === 'playing' || undefined} /></div>
}
