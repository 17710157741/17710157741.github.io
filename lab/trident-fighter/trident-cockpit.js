
import { Sheet } from './cockpit.js?v=0.3.0'

const rgb = (r, g, b) => (0xff000000 | b << 16 | g << 8 | r) >>> 0
const GREEN = [rgb(3, 15, 17), rgb(8, 36, 31), rgb(13, 70, 49), rgb(31, 119, 70), rgb(99, 221, 130)]
const BRASS = [rgb(73, 52, 28), rgb(153, 113, 55), rgb(224, 187, 108)]
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

// Shares the aircraft's pixel primitives, palette and output buffer. The clear aperture is
// actual world rendering, and the instruments read the same live vehicle and target state.
export function buildVehicleCockpit(W, H, mode, pal) {
  const scale = Math.max(0.7, Math.min(W / 460, H / 290))
  const rim = Math.max(6, Math.round(11 * scale))
  const top = Math.round(H * (mode === 'sea' ? 0.045 : 0.13))
  const bottom = Math.round(H * (mode === 'sea' ? 0.765 : 0.675))
  const left = Math.round(W * (mode === 'sea' ? 0.035 : 0.065))
  const right = W - left
  const centerX = W / 2, centerY = (top + bottom) / 2
  const radiusX = (right - left) / 2, radiusY = (bottom - top) / 2
  const frame = new Uint32Array(W * H), panel = new Uint32Array(W * H)
  const B = pal.body
  function aperture(x, y, inset) {
    const dx = Math.abs(x - centerX), dy = Math.abs(y - centerY)
    const rx = radiusX - inset, ry = radiusY - inset
    if (mode === 'sea') return (dx / rx) ** 4 + (dy / ry) ** 4 < 1
    return dx < rx && dy < ry && dx + dy * 0.7 < rx + ry * 0.7 - 17 * scale
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (aperture(x, y, rim)) continue
    let color = B[1]
    if (aperture(x, y, rim - 1)) color = mode === 'sea' ? BRASS[2] : B[7]
    else if (aperture(x, y, rim - 3)) color = B[0]
    else if (aperture(x, y, 4)) color = ((x * 19 + y * 31) & 31) === 0 ? B[6] : B[4]
    else if (aperture(x, y, 1)) color = B[6]
    else if (aperture(x, y, -2)) color = B[0]
    else if (((x * 17 + y * 29) & 127) === 0) color = B[2]
    frame[y * W + x] = color
  }
  const surface = new Sheet(frame, W, H)
  const dash = new Sheet(panel, W, H)
  const panelTop = bottom + Math.round(3 * scale)
  dash.plate(0, panelTop, W, H, B[2], B[6], B[0])
  dash.box(0, panelTop + 3, W, panelTop + 5, B[0])
  for (let x = 15; x < W - 10; x += Math.round(27 * scale)) {
    surface.bolt(x, top + rim / 2 | 0, B[7], B[0])
    dash.bolt(x, panelTop + 8, B[7], B[0])
  }
  for (let y = top + 28 * scale; y < bottom - 20 * scale; y += 37 * scale) {
    surface.bolt(left + rim / 2 | 0, Math.round(y), B[7], B[0])
    surface.bolt(right - rim / 2 | 0, Math.round(y), B[7], B[0])
  }
  // Recessed monitor housings, switch banks and handles occupy the lower metal dashboard.
  const deckHeight = H - panelTop
  const radar = { x: Math.round(W * 0.5), y: panelTop + Math.round(deckHeight * 0.42), radius: Math.round(Math.min(deckHeight * 0.31, W * 0.09)) }
  const gauges = [0.17, 0.31].map(f => ({ x: Math.round(W * f), y: radar.y, radius: Math.round(radar.radius * 0.72) }))
  const rightX = Math.round(W * 0.67), rightW = Math.round(W * 0.23)
  dash.well(rightX - 5, panelTop + 15, rightX + rightW, H - 10, B[1], B[5], B[0])
  for (let x = Math.round(W * 0.07); x < W * 0.95; x += Math.round(W * 0.88)) {
    dash.plate(x, panelTop + 14, x + Math.round(11 * scale), H - 7, B[0], B[5], B[0])
    dash.plate(x + 2, panelTop + 20, x + Math.round(8 * scale), H - 11, B[3], B[6], B[1])
  }
  if (mode === 'land') {
    // The gun cradle sits below the observation slit, with a red armed indicator.
    surface.plate(centerX - 20, bottom - 5, centerX + 20, bottom + 7, B[2], B[5], B[0])
    surface.plate(centerX - 5, bottom - 12, centerX + 5, bottom, B[3], B[6], B[0])
    surface.box(centerX - 1, bottom - 10, centerX + 1, bottom - 2, pal.hot[3])
  }
  return { W, H, mode, scale, frame, panel, panelTop, radar, gauges, rightX, rightW, pal,
    aim: { x: Math.round(centerX), y: Math.round(H * 0.34) } }
}

export function drawVehicleCockpit(fb, art, live) {
  const { W, H, panelTop, radar, gauges, pal } = art
  const B = pal.body, A = pal.hot
  const amount = live.inPlace
  if (amount <= 0) return
  const away = 1 - amount
  const sway = Math.round((live.turn * 1.6 + Math.sin(live.time * 0.8) * 0.4) * art.scale)
  function layer(pixels, offset, horizontal) {
    for (let y = 0; y < H; y++) {
      const sourceY = y - offset
      if (sourceY < 0 || sourceY >= H) continue
      for (let x = 0; x < W; x++) {
        const sourceX = x - horizontal
        if (sourceX < 0 || sourceX >= W) continue
        const color = pixels[sourceY * W + sourceX]
        if (color) fb[y * W + x] = color
      }
    }
  }
  layer(art.frame, -Math.round(away * H * 0.6), sway)
  const panelOffset = Math.round(away * H * 0.43 + (art.mode === 'land' ? live.recoil * art.scale * 2 : 0))
  layer(art.panel, panelOffset, sway)
  const surface = new Sheet(fb, W, H)
  surface.ox = sway
  surface.oy = panelOffset
  const digits = (x, y, value) => surface.text(Math.round(x), Math.round(y), String(Math.round(value)).padStart(3, '0'), GREEN[4])
  function dial(gauge, value, max, label) {
    const { x, y, radius } = gauge
    surface.disc(x, y, radius + 2, B[6])
    surface.disc(x, y, radius + 1, B[0])
    surface.disc(x, y, radius, GREEN[0])
    for (let i = 0; i < 11; i++) {
      const angle = 2.45 + i * 0.46
      surface.line(Math.round(x + Math.sin(angle) * radius * 0.75), Math.round(y - Math.cos(angle) * radius * 0.75),
        Math.round(x + Math.sin(angle) * radius * 0.9), Math.round(y - Math.cos(angle) * radius * 0.9), B[6])
    }
    const angle = 2.45 + clamp(value / max, 0, 1) * 4.6
    surface.line(x, y, Math.round(x + Math.sin(angle) * radius * 0.68), Math.round(y - Math.cos(angle) * radius * 0.68), BRASS[2])
    surface.disc(x, y, 1, B[7])
    surface.text(x - label.length * 2, y + radius + 4, label, B[7])
    digits(x - 5, y + radius + 11, value)
  }
  const heading = (live.heading * 180 / Math.PI % 360 + 360) % 360
  dial(gauges[0], art.mode === 'sea' ? Math.abs(live.alt) : heading, art.mode === 'sea' ? 100 : 360, art.mode === 'sea' ? 'DEPTH' : 'HDG')
  dial(gauges[1], live.speed * 3.6, 240, 'SPD')
  const { x: rx, y: ry, radius } = radar
  surface.disc(rx, ry, radius + 3, B[6])
  surface.disc(rx, ry, radius + 2, B[0])
  const sweep = live.time * 1.3
  for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) {
    const d = Math.hypot(x, y)
    if (d > radius) continue
    let tone = (y & 1) ? 0 : 1
    if (Math.abs(d - radius * 0.65) < 0.6 || Math.abs(d - radius * 0.33) < 0.6 || x === 0 || y === 0) tone = 2
    const delta = (sweep - Math.atan2(x, -y) + Math.PI * 20) % (Math.PI * 2)
    if (delta < 0.16) tone = 4
    else if (delta < 0.6) tone = Math.max(tone, 2)
    surface.put(rx + x, ry + y, GREEN[tone])
  }
  for (let i = 0; i < live.blips.length; i += 2) {
    const x = Math.round(live.blips[i] * radius / 430), y = -Math.round(live.blips[i + 1] * radius / 430)
    if (Math.hypot(x, y) < radius - 2) surface.box(rx + x - 1, ry + y - 1, rx + x + 2, ry + y + 2, A[4])
  }
  surface.disc(rx, ry, 1, GREEN[4])
  surface.text(rx - 10, ry + radius + 5, art.mode === 'sea' ? 'SONAR' : 'RADAR', B[7])
  function meter(y, label, value, color) {
    surface.text(art.rightX, y, label, B[6])
    const start = art.rightX + Math.round(art.rightW * 0.36)
    const cells = 12
    const step = Math.max(2, Math.floor(art.rightW * 0.58 / cells))
    for (let i = 0; i < cells; i++) surface.box(start + i * step, y, start + i * step + step - 1, y + 5, i < value / 100 * cells ? color : B[3])
  }
  meter(panelTop + 22, 'HULL', live.hp, GREEN[4])
  meter(panelTop + 34, 'BOOST', live.energy, BRASS[2])
  meter(panelTop + 46, art.mode === 'sea' ? 'TORP' : 'GUN', (1 - live.cooldown) * 100, A[4])
  surface.text(art.rightX, panelTop + 60, art.mode === 'sea' ? 'PRESSURE SEALED' : `ELEV ${Math.round(live.elevation * 180 / Math.PI)}`, B[6])
  // A faint double reflection lies on the inside of the optical glass.
  if (amount > 0.8) {
    const glass = new Sheet(fb, W, H)
    const y = Math.round(H * 0.18)
    for (let i = 0; i < 25 * art.scale; i++) {
      glass.tint(Math.round(W * 0.12 + i), y + i, B[8], 16)
      glass.tint(Math.round(W * 0.12 + i + 4), y + i, B[8], 8)
    }
  }
}
