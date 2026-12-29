// Positions are in viewport pixels. The sheets keep their typeset width, so
// controls, grids and typography scale together even on short screens.
export function layoutCards({ width, height, buttonsWidth, buttonsHeight, sizes }) {
  const edge = Math.min(width, height) * 0.025
  const narrow = width < 720
  const dockStart = narrow ? edge : buttonsWidth + edge * 2
  // Only 37% of a synth's width is visible in the dock.
  const slot = Math.min((width - dockStart - edge) / 3.28, height * 0.52, 580)
  const gap = (width - dockStart - edge - 3.11 * slot) / 4
  const strip = slot * 0.12
  const bottom = edge * 2 + (narrow ? strip + buttonsHeight : Math.max(strip, buttonsHeight))
  const room = height - edge - bottom
  const count = sizes.length
  const sheets = sizes.map(({ w, h }) => {
    const scale = Math.min((narrow ? width * 0.85 : width * 0.23) / w, room / h, 1.4)
    return { scale, width: w * scale, height: h * scale }
  })
  const total = sheets.reduce((sum, sheet) => sum + sheet.width, 0)
  // Overlap only the unprinted margins, even on a tall, narrow desktop.
  const margin = Math.min(...sheets.map(sheet => sheet.width)) * 0.032
  const spread = total - (count - 1) * margin
  const fit = narrow ? 1 : Math.min(1, (width - 2 * edge) / spread)
  let x = (width - spread * fit) / 2

  return sheets.map((sheet, i) => {
    const w = sheet.width * fit
    const h = sheet.height * fit
    const scale = sheet.scale * fit
    const { id, w: base, tab } = sizes[i]
    const isTitle = id === 'title'
    const isMaster = id === 'master'
    const index = i - 1
    const tabOffset = [0, 0.315, 0.63][index]
    const dockX = isMaster ? dockStart : isTitle ? width - edge - slot
      : dockStart + slot + (index + 1) * gap + (0.37 * index - tabOffset) * slot
    const exposed = tab ? (tab - 1.5) / base : 0.115
    const lift = isTitle ? 1.12 : isMaster ? 0.16 : 0.155
    const home = {
      x: narrow ? edge + (width - w - edge * 2) * i / (count - 1) : x,
      y: edge + (room - h) * (narrow ? i / (count - 1) : [0.5, 0.3, 0.5, 0.72, 0.45][i]),
      scale
    }
    x += w - margin * fit
    const center = { x: (width - w) / 2, y: (height - h) / 2, scale }
    const dock = { x: dockX, y: height - slot * exposed, scale: slot / base, angle: isTitle ? 5 : 0 }
    return { home, center, dock, lift: slot * lift, width: w, height: h,
      rangeX: width - w, rangeY: height - h }
  })
}
