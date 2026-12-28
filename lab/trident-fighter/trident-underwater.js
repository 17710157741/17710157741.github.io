
import { seabedAt } from './trident-system.js?v=0.3.0'

const rgba = (r, g, b) => (0xff000000 | b << 16 | g << 8 | r) >>> 0

// Software heightfield renderer using the source scene's camera and depth convention.
export function drawUnderwater({ fb, zbuf, W, H, cam, c, s, q, scale, slope, cx, cy, time, waterAt }) {
  zbuf.fill(1e9)
  for (let y = 0; y < H; y++) {
    const t = y / H
    fb.fill(rgba(7 + t * 3, 60 - t * 39, 78 - t * 43), y * W, (y + 1) * W)
  }
  for (let x = 0; x < W; x++) {
    let top = H
    for (let depth = q > 0 ? -0.68 / q : -250; depth < 750 && top > 0; depth += Math.max(2, (1 + q * depth) * 2.5 / scale)) {
      const den = 1 + q * depth
      const size = scale / den
      const across = (x - cx) / size
      const wx = cam.x + c * across - s * depth
      const wy = cam.y - s * across - c * depth
      const bed = waterAt(wx, wy) ? seabedAt(wx, wy) : -8
      const ridge = Math.sin(wx * 0.075) * Math.sin(wy * 0.071)
      const reef = ridge > 0.72 ? (ridge - 0.72) * 65 : 0
      const row = Math.max(0, Math.floor(cy - size * (bed + reef - cam.alt + slope * depth)))
      if (row >= top) continue
      const fog = Math.max(0, Math.min(0.94, (depth + 80) / 650))
      const ripple = Math.sin(wx * 0.13 + time * 1.6) * Math.cos(wy * 0.11 - time) > 0.7 ? 17 : 0
      const color = reef > 1 ? [40 + reef * 3, 103 + ripple, 91 + reef * 2] : [46 + ripple, 98 + ripple, 87 + ripple]
      const col = rgba(color[0] * (1 - fog) + 7 * fog, color[1] * (1 - fog) + 49 * fog, color[2] * (1 - fog) + 65 * fog)
      for (let y = row; y < top; y++) {
        const index = y * W + x
        fb[index] = col
        zbuf[index] = depth
      }
      top = row
    }
  }
}
