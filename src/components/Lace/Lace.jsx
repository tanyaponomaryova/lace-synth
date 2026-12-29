import { useLayoutEffect, useRef } from 'react'
import { createFabric } from './fabric.js'
import './Lace.css'

export default function Lace({ player }) {
  const canvas = useRef(null)
  const drawing = useRef({})
  const status = player.status

  useLayoutEffect(() => {
    const element = canvas.current
    const ink = getComputedStyle(element).getPropertyValue('--lace-thread').trim()
    const state = drawing.current
    let request

    function paint() {
      const steps = player.weaving.advance(player.context?.rawContext.currentTime ?? 0)
      if (state.history !== steps) {
        state.history = steps
        state.drawn = 0
        state.fabric = createFabric(element, ink)
      }
      while (state.drawn < steps.length) state.fabric.stitch(steps[state.drawn++])
    }

    function animate() {
      paint()
      if (status === 'playing') request = requestAnimationFrame(animate)
    }
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === state.width && element.clientHeight === state.height) return
      state.width = element.clientWidth
      state.height = element.clientHeight
      state.history = null
      paint()
    })
    observer.observe(element)
    animate()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(request)
    }
  }, [player, status])

  return <canvas className="Lace" ref={canvas} aria-hidden="true" />
}
