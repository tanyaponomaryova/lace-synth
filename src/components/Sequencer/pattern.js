export const STEPS = 16
export const pitches = ['D#5', 'D5', 'C5', 'G4', 'D#4', 'D4', 'C4', 'A#3']

export function noteAt(notes, pitch, step) {
  return notes.find(n => n.pitch === pitch && step >= n.start && step < n.start + n.length)
}

// A click toggles the note. A drag edits its right edge.
export function edit(notes, pitch, down, end, dragged) {
  const hit = noteAt(notes, pitch, down)
  const rest = notes.filter(n => n !== hit)
  if (hit && !dragged) return rest

  const start = hit?.start ?? down
  const next = rest.reduce((limit, n) =>
    n.pitch === pitch && n.start > start ? Math.min(limit, n.start) : limit, STEPS)
  const length = Math.max(1, Math.min(end + 1, next) - start)
  return [...rest, { pitch, start, length }]
}
