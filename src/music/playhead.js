// Share the visible step between sequencers without rendering the desk on every tick.
export function createPlayhead() {
  let step = 0
  const listeners = new Set()
  return {
    getSnapshot: () => step,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    set(next) {
      if (step === next) return
      step = next
      for (const listener of listeners) listener()
    }
  }
}
