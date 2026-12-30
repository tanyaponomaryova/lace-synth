// Offsets are measured in synth widths. Restore always rebuilds this same pile.
const pile = {
  master: { x: 0.1, y: 0.1, angle: 0, layer: 1 },
  stems: { x: -0, y: 0.5, angle: 0, layer: 3 },
  leaves: { x: 0.2, y: 0, angle: 2, layer: 2 },
  flowers: { x: 0, y: 0.7, angle: -2, layer: 6 },
  title: { x: 0.4, y: 0.5, angle: 9, layer: 7 },
};

const tabOffsets = { stems: 0, leaves: 0.315, flowers: 0.63 };

export function layoutCards({
  width,
  height,
  buttonsWidth,
  buttonsHeight,
  sizes,
}) {
  const edge = Math.min(width, height) * 0.018;
  const narrow = width < 720;
  const available =
    height -
    2 * edge -
    (narrow ? buttonsHeight + 0.08 * Math.min(width, height) : 0);
  const sheets = sizes.map(({ id, w, h, tab }) => {
    const pose = pile[id];
    const angle = (Math.abs(pose.angle) * Math.PI) / 180;
    const ratio = h / w;
    // Dimensions of the rotated bounding box per pixel of paper width.
    const across = Math.cos(angle) + ratio * Math.sin(angle);
    const down = Math.sin(angle) + ratio * Math.cos(angle);
    return { id, w, tab, pose, ratio, across, down };
  });
  const synths = sheets.filter((sheet) => sheet.tab);
  const synthWidth = Math.min(
    width * 0.7,
    ...synths.map((sheet) => available / sheet.down)
  );
  const titleWidth = synthWidth / 1.5;

  // Keep the bottom buttons clear of the master sheet on square screens.
  const master = sheets.find((sheet) => sheet.id === 'master');
  const nearButtons =
    width / 2 - synthWidth * (master.across / 2 - master.pose.x) <
    buttonsWidth + edge * 2;
  const masterRoom =
    available - (!narrow && nearButtons ? buttonsHeight + edge : 0);
  const masterWidth = Math.min(
    synthWidth,
    width * 0.6,
    masterRoom / master.down
  );
  const spread = Math.max(
    0,
    Math.min(
      synthWidth,
      ...sheets
        .filter((s) => s.id !== 'title')
        .map((sheet) => {
          const w = sheet.id === 'master' ? masterWidth : synthWidth;
          return (
            (width - 2 * edge - w * sheet.across) / (2 * Math.abs(sheet.pose.x))
          );
        })
    )
  );

  // Reserve the title and projecting clip first, then fit the master and three tabs.
  const dockStart = narrow ? edge : buttonsWidth + edge * 2;
  const overhang = titleWidth * 0.13;
  const dockEnd = width - edge - titleWidth - overhang;
  const slot = Math.min(synthWidth, (dockEnd - dockStart) / 2.26);
  const gap = (dockEnd - dockStart - slot * (1 + 3 * 0.37)) / 4;

  return sheets.map(({ id, w: base, tab, pose, ratio, down }) => {
    const isTitle = id === 'title';
    const isMaster = id === 'master';
    const w = isTitle ? titleWidth : isMaster ? masterWidth : synthWidth;
    const h = w * ratio;
    const scale = w / base;
    const room = isMaster ? masterRoom : available;
    const home = {
      x: (width - w) / 2 + pose.x * spread,
      y: edge + (room - w * down) * pose.y + (w * down - h) / 2,
      scale,
      angle: pose.angle,
    };
    const center = { x: (width - w) / 2, y: (height - h) / 2, scale };
    const index = synths.findIndex((sheet) => sheet.id === id);
    const dockX = isMaster
      ? dockStart
      : isTitle
        ? dockEnd
        : dockStart +
          slot +
          (index + 1) * gap +
          (0.37 * index - tabOffsets[id]) * slot;
    const dockWidth = isTitle ? titleWidth : slot;
    const exposed = tab ? (tab - 1.5) / base : isTitle ? 0.24 : 0.115;
    const dock = {
      x: dockX,
      y: height - dockWidth * exposed,
      scale: dockWidth / base,
    };
    return {
      home,
      center,
      dock,
      layer: pose.layer,
      width: w,
      height: h,
      lift: dockWidth * (isTitle ? 0.99 : isMaster ? 0.16 : 0.155),
      rangeX: width - w - (isTitle ? overhang : 0),
      rangeY: height - h,
    };
  });
}
