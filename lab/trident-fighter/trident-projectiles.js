
import { shellOf } from './voxel-sprite.js?v=0.3.1'

const COLORS = [
  [0, 0, 0], [17, 22, 30], [36, 43, 53], [77, 89, 104], [156, 169, 182],
  [103, 62, 24], [194, 128, 42], [244, 191, 81], [255, 227, 151],
  [111, 130, 143], [201, 214, 218], [238, 243, 234], [14, 53, 65],
  [44, 153, 170], [177, 52, 28], [247, 113, 48],
]
const rgba = (r, g, b) => (0xff000000 | b << 16 | g << 8 | r) >>> 0

// Small, directional ammunition meshes. Their material colours are independent of vehicle
// paint, and their lighting and outlines use the scene's existing voxel painter.
export function createProjectileModels() {
  const palettes = [0.65, 1, 1.18].map(light => {
    const palette = new Uint32Array(32)
    for (let i = 1; i < COLORS.length; i++) {
      const color = COLORS[i].map(channel => Math.min(255, Math.round(channel * light)))
      palette[i] = rgba(...color)
    }
    return palette
  })

  function shell() {
    const W = 13, L = 29, H = 13, center = 6
    const grid = new Uint8Array(W * L * H)
    for (let y = 0; y < L; y++) {
      // An ogive steel tip, long brass body, raised driving band and a flat cartridge base.
      const radius = y < 9 ? 0.6 + y * 0.47 : y > 26 ? 4.7 : 4.1
      for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
        const distance = Math.hypot(x - center, z - center)
        if (distance > radius) continue
        let color = y < 9 ? (z > center ? 4 : 3) : z > center ? 7 : 6
        if (y === 9 || y === 10) color = 2
        if (y >= 22 && y <= 24) color = z > center ? 8 : 5
        if (y === L - 1) color = distance < 1.6 ? 3 : 5
        if (x === center - 2 && z > center + 2 && y > 11 && y < 21) color = 8
        grid[(z * L + y) * W + x] = color
      }
    }
    return { ...shellOf(grid, W, L, H, [0, 14.5, center]), rearLength: 14 }
  }

  function torpedo() {
    const W = 19, L = 45, H = 19, center = 9
    const grid = new Uint8Array(W * L * H)
    for (let y = 0; y < L; y++) for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const dx = x - center, dz = z - center
      const radius = y < 6 ? Math.sqrt(Math.max(0, 1 - ((y - 6) / 6) ** 2)) * 4.1
        : y > 32 ? Math.max(1.5, 4.1 - (y - 32) * 0.28) : 4.1
      const distance = Math.hypot(dx, dz)
      let color = 0
      if (distance <= radius) {
        color = y < 7 ? (z > center ? 3 : 12) : z > center + 1 ? 11 : z < center - 1 ? 9 : 10
        if ((y >= 10 && y <= 12) || (y >= 28 && y <= 29)) color = z > center ? 15 : 14
        if (y >= 36) color = z > center ? 4 : 2
        if (x === center - 2 && z > center + 2 && y > 15 && y < 23) color = 4
      }
      // Four recognisable tail fins taper towards the propeller shaft.
      if (y >= 31 && y <= 39) {
        const reach = 6 - Math.abs(y - 35)
        if ((Math.abs(dx) <= 1 && Math.abs(dz) <= reach) || (Math.abs(dz) <= 1 && Math.abs(dx) <= reach)) color = dz > 0 ? 4 : 3
      }
      // Propeller shroud, four brass blades and a central hub.
      if (y === 42 && distance > 4.5 && distance < 6) color = 2
      if (y === 43 && distance < 5 && (Math.abs(dx) <= 1 || Math.abs(dz) <= 1)) color = 7
      if (y === 44 && distance < 1.8) color = 5
      if (color) grid[(z * L + y) * W + x] = color
    }
    return { ...shellOf(grid, W, L, H, [0, 22.5, center]), rearLength: 22 }
  }
  return { shell: shell(), torpedo: torpedo(), palettes }
}
