
import { shellOf } from './voxel-sprite.js?v=0.3.1'

// The same small palette and voxel pitch as the source jet, with painted panels and bevels.
const BODY = { shadow: 2, dark: 3, side: 4, face: 5, edge: 6, glint: 7 }
const PAINT = { dark: 18, face: 20, edge: 21 }
const GLASS = { dark: 33, side: 34, face: 35, edge: 36, glint: 37 }

export function createTridentModels() {
  const width = 39, length = 61, height = 24
  const center = 19

  function build(kind) {
    const grid = new Uint8Array(width * length * height)
    function voxel(x, y, z, color) {
      if (x >= 0 && x < width && y >= 0 && y < length && z >= 0 && z < height) {
        grid[(z * length + y) * width + x] = color
      }
    }
    function box(x0, x1, y0, y1, z0, z1, color) {
      for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) voxel(x, y, z, color)
      }
    }

    if (kind === 'land') {
      // Continuous tracks with rounded ends, side road wheels and individual steel shoes.
      for (const side of [-1, 1]) {
        const x0 = side < 0 ? 2 : 29
        for (let x = x0; x <= x0 + 7; x++) for (let y = 13; y <= 49; y++) {
          for (let z = 0; z <= 8; z++) {
            const corner = Math.max(0, 17 - y, y - 45)
            if ((z < corner || z > 8 - corner) && corner > 0) continue
            const outer = x === x0 || x === x0 + 7
            const shoe = y % 4 === 0 && (z === 0 || z === 8)
            voxel(x, y, z, shoe ? BODY.face : outer ? BODY.shadow : BODY.dark)
          }
        }
        const faceX = side < 0 ? x0 : x0 + 7
        for (const wheelY of [18, 25, 32, 39, 45]) {
          for (let dy = -3; dy <= 3; dy++) for (let dz = -3; dz <= 3; dz++) {
            const d = dy * dy + dz * dz
            if (d <= 9) voxel(faceX, wheelY + dy, 4 + dz, d < 2 ? BODY.glint : d < 6 ? BODY.side : BODY.dark)
          }
        }
        box(x0, x0 + 7, 19, 44, 9, 9, BODY.side)
        box(x0 + 1, x0 + 6, 20, 43, 10, 10, BODY.face)
        box(x0 + 2, x0 + 5, 23, 30, 11, 11, PAINT.face)
      }
      // A low, sloped glacis and a chamfered hull, rather than a stack of rectangular boxes.
      for (let y = 10; y <= 51; y++) for (let z = 4; z <= 12; z++) {
        const frontCut = Math.max(0, 16 - y)
        const rearCut = Math.max(0, y - 46)
        const bevel = Math.max(0, z - 10)
        const half = 13 - Math.floor((frontCut + rearCut) * 0.65) - bevel
        for (let x = center - half; x <= center + half; x++) {
          const edge = Math.abs(x - center) === half
          const shade = z === 12 ? BODY.face : z > 9 ? BODY.side : BODY.dark
          voxel(x, y, z, edge && z > 9 ? BODY.edge : shade)
        }
      }
      // Split engine grilles and a narrow orange identification stripe.
      for (let y = 38; y <= 46; y += 2) {
        box(10, 16, y, y, 13, 13, BODY.shadow)
        box(22, 28, y, y, 13, 13, BODY.shadow)
      }
      box(18, 20, 39, 47, 13, 13, PAINT.face)
      box(8, 10, 14, 17, 12, 12, GLASS.glint)
      box(28, 30, 14, 17, 12, 12, GLASS.glint)
      // Octagonal turret with an inset hatch, optics, antenna and a two-tone gun barrel.
      for (let z = 13; z <= 19; z++) for (let y = 22; y <= 36; y++) {
        const chamfer = Math.max(0, 25 - y, y - 33) + (z > 17 ? 1 : 0)
        const half = 9 - chamfer
        for (let x = center - half; x <= center + half; x++) {
          voxel(x, y, z, z === 19 ? BODY.face : Math.abs(x - center) === half ? BODY.side : BODY.dark)
        }
      }
      box(13, 14, 25, 32, 20, 20, PAINT.face)
      box(24, 25, 25, 32, 20, 20, PAINT.face)
      box(16, 22, 27, 32, 20, 20, BODY.dark)
      box(17, 21, 28, 31, 21, 21, BODY.face)
      box(24, 27, 24, 26, 20, 21, GLASS.dark)
      box(24, 27, 24, 24, 22, 22, GLASS.edge)
      box(12, 12, 34, 34, 19, 23, BODY.shadow)
      box(18, 20, 3, 24, 15, 17, BODY.dark)
      box(18, 20, 4, 22, 18, 18, BODY.edge)
      box(17, 21, 2, 5, 15, 18, BODY.side)
      box(18, 20, 1, 1, 16, 17, BODY.shadow)
      box(18, 20, 22, 23, 19, 19, PAINT.face)
    } else {
      // Faceted teardrop pressure hull: teal deck, dark keel and a thin orange belt.
      for (let y = 3; y <= 57; y++) for (let z = 1; z <= 15; z++) {
        const fore = (y - 28) / (y < 28 ? 26 : 31)
        const vertical = (z - 7) / 7.5
        const radius = Math.sqrt(Math.max(0, 1 - fore * fore - vertical * vertical)) * 11
        const half = Math.floor(radius)
        for (let dx = -half; dx <= half; dx++) {
          if (radius < 0.5) continue
          const seam = z === 5 && Math.abs(dx) >= half - 1
          const rim = Math.abs(dx) === half
          const upper = z >= 8
          const color = seam ? PAINT.face : !upper ? (rim ? BODY.side : BODY.dark)
            : z >= 13 ? GLASS.edge : rim ? GLASS.side : GLASS.face
          voxel(center + dx, y, z, color)
        }
      }
      // Welded deck seams, bow sonar dome and recessed side portholes.
      box(18, 20, 10, 45, 15, 15, GLASS.face)
      box(17, 21, 7, 10, 12, 13, GLASS.dark)
      for (const y of [16, 21, 39, 44]) {
        box(14, 24, y, y, 14, 14, GLASS.side)
      }
      for (const side of [-1, 1]) {
        for (const y of [18, 25, 39, 45]) {
          const dx = Math.floor(Math.sqrt(Math.max(0, 1 - ((y - 28) / 31) ** 2)) * 11)
          const x = center + side * dx
          box(x, x, y, y + 1, 9, 10, BODY.dark)
          voxel(x, y, 10, GLASS.glint)
        }
        box(center + side * 13, center + side * 13 + 1, 20, 25, 7, 7, BODY.side)
        for (let y = 43; y <= 49; y++) {
          const half = 17 - Math.abs(46 - y)
          const xa = side < 0 ? center - half : center + 10
          const xb = side < 0 ? center - 10 : center + half
          box(xa, xb, y, y, 7, 7, GLASS.side)
          box(xa, xb, y, y, 8, 8, GLASS.face)
        }
      }
      // A compact conning tower with a brass hatch and a raised periscope.
      for (let z = 15; z <= 17; z++) for (let y = 25; y <= 34; y++) {
        const half = Math.max(2, 4 - Math.max(0, 28 - y, y - 31))
        box(center - half, center + half, y, y, z, z, z === 17 ? GLASS.edge : GLASS.face)
      }
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const d = dx * dx + dy * dy
        if (d <= 10) voxel(center + dx, 29 + dy, 18, d > 5 ? 22 : BODY.face)
      }
      box(19, 19, 33, 33, 17, 21, BODY.dark)
      box(19, 22, 32, 33, 21, 21, BODY.side)
      voxel(22, 32, 21, PAINT.edge)
      // Stern stabilizer and a visible propeller shroud.
      box(18, 20, 49, 56, 9, 18, GLASS.side)
      for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
        const d = dx * dx + dz * dz
        if (d <= 17) voxel(center + dx, 58, 7 + dz, d > 9 ? BODY.side : BODY.shadow)
        if (d < 2 || (Math.abs(dx) === Math.abs(dz) && d < 10)) voxel(center + dx, 59, 7 + dz, PAINT.dark)
      }
    }
    // Restrained paint wear and tiny fasteners break up large plates at the jet's pixel scale.
    for (let z = 1; z < height - 1; z++) for (let y = 1; y < length - 1; y++) for (let x = 1; x < width - 1; x++) {
      const index = (z * length + y) * width + x
      const color = grid[index]
      if (!color || grid[index + width * length]) continue
      const hash = (x * 53 + y * 97 + z * 193) % 211
      if (color === BODY.face && hash < 4) grid[index] = BODY.edge
      if (color === GLASS.face && hash < 3) grid[index] = GLASS.edge
      if ((color === BODY.face || color === GLASS.face) && x % 9 === 0 && y % 7 === 0) grid[index] = BODY.dark
    }
    const shell = shellOf(grid, width, length, height, [0, 31, 4])
    const top = { w: width, h: length, cells: new Uint8Array(width * length) }
    for (let z = height - 1; z >= 0; z--) for (let o = 0; o < top.cells.length; o++) {
      const color = grid[z * width * length + o]
      if (color && !top.cells[o]) top.cells[o] = 1 + Math.min(2, (color - 1) >> 4)
    }
    if (kind === 'land') {
      const barrel = new Uint8Array(grid.length)
      for (let z = 15; z <= 18; z++) for (let y = 0; y < 22; y++) for (let x = 17; x <= 21; x++) {
        const index = (z * length + y) * width + x
        barrel[index] = grid[index]
        grid[index] = 0
      }
      return { ...shellOf(grid, width, length, height, [0, 31, 4]), top,
        gun: shellOf(barrel, width, length, height, [0, 23, 16.5]) }
    }
    return { ...shell, top }
  }
  return { land: build('land'), sea: build('sea') }
}
