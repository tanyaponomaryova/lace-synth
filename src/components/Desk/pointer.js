// A rotated grid's bounding box is wider and taller than its local axes.
// Recover the unrotated dimensions and undo the tilt about the grid center.
export function gridPoint(dx, dy, box, cos, sin) {
  const skew = Math.abs(sin)
  const det = cos * cos - skew * skew
  const width = (box.width * cos - box.height * skew) / det
  const height = (box.height * cos - box.width * skew) / det
  return {
    x: 0.5 + (dx * cos + dy * sin) / width,
    y: 0.5 + (dy * cos - dx * sin) / height
  }
}

export function localPointer(event, box, offset = { x: 0, y: 0 }) {
  const sheet = event.currentTarget?.closest('.desk-sheet')
  const transform = sheet && getComputedStyle(sheet).transform
  const x = event.clientX - offset.x - box.left
  const y = event.clientY - offset.y - box.bottom
  if (!transform || transform === 'none') return { x: x / box.width, y: 1 + y / box.height }
  const { a, b } = new DOMMatrixReadOnly(transform)
  return gridPoint(x - box.width / 2, y + box.height / 2, box, a, b)
}
