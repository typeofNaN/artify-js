import { clampByte } from '../core/math'
import { createRandom, type Random } from '../core/random'
import { cloneFrame, type Frame } from '../core/frame'
import { triangulate } from '../core/delaunay'
import { adjustColor } from '../filters/color'

export interface StainedGlassOptions {
  /** 随机种子，控制网格抖动与玻璃色相偏移。 */
  seed?: number
  /** 每边玻璃块数量；省略时按图像短边自适应。 */
  cells?: number
}

/**
 * 彩色玻璃风格：在抖动网格上做 Delaunay 三角剖分，
 * 每块玻璃取重心颜色并加厚饱和度，三角形之间留出深色铅条。
 *
 * 与 low-poly 的边缘密集采样不同，这里用均匀网格控制玻璃块大小，
 * 再给每块玻璃加一点随机色相偏移，模拟手工吹制玻璃的不均匀透光。
 */
export function stainedGlass(frame: Frame, options: StainedGlassOptions = {}): Frame {
  const random = createRandom(options.seed ?? 0)
  const { width, height } = frame
  const shortSide = Math.min(width, height)
  const cells = Math.max(3, Math.min(48, Math.round(options.cells ?? Math.max(6, shortSide / 34))))
  const points = jitteredGrid(width, height, cells, random)
  const triangles = triangulate(points)
  const saturated = adjustColor(frame, { saturation: 1.45, contrast: 1.06 })

  const output = cloneFrame(frame)
  const lead = [26, 24, 28] as const
  const leadWidth = Math.max(0.8, shortSide / 280)

  for (let index = 0; index < triangles.length; index += 3) {
    const a = points[triangles[index]!]!,
      b = points[triangles[index + 1]!]!,
      c = points[triangles[index + 2]!]!
    const centerX = Math.min(width - 1, Math.max(0, Math.round((a.x + b.x + c.x) / 3)))
    const centerY = Math.min(height - 1, Math.max(0, Math.round((a.y + b.y + c.y) / 3)))
    const center = (centerY * width + centerX) * 4
    const tint = (random() - 0.5) * 26
    const color: [number, number, number] = [
      clampByte(saturated.data[center]! + tint),
      clampByte(saturated.data[center + 1]! - tint * 0.4),
      clampByte(saturated.data[center + 2]! - tint * 0.7),
    ]
    fillGlass(output, a, b, c, color, lead, leadWidth)
  }
  return output
}

function jitteredGrid(width: number, height: number, cells: number, random: Random) {
  const points: Array<{ x: number; y: number }> = []
  const cellWidth = width / cells,
    cellHeight = height / cells
  const columns = Math.max(2, Math.ceil(width / cellWidth))
  const rows = Math.max(2, Math.ceil(height / cellHeight))
  for (let row = 0; row <= rows; row += 1)
    for (let column = 0; column <= columns; column += 1) {
      const x = Math.min(width - 1, Math.max(0, column * cellWidth + (random() - 0.5) * cellWidth))
      const y = Math.min(height - 1, Math.max(0, row * cellHeight + (random() - 0.5) * cellHeight))
      points.push({ x, y })
    }
  return points
}

/** 填充一块玻璃，重心坐标落在铅条带内的像素染成深灰。 */
function fillGlass(
  output: Frame,
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number },
  color: readonly [number, number, number],
  lead: readonly [number, number, number],
  leadWidth: number,
): void {
  const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)))
  const maxX = Math.min(output.width - 1, Math.ceil(Math.max(a.x, b.x, c.x)))
  const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)))
  const maxY = Math.min(output.height - 1, Math.ceil(Math.max(a.y, b.y, c.y)))
  const area = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y)
  if (Math.abs(area) < 1e-9) return
  const inverse = 1 / area
  // 重心坐标到对边的垂直距离为 weight * 2 * area / 边长。
  // 三条对边长度预先算好，铅条宽度才是稳定的像素值，不随三角形大小漂移。
  const doubledArea = Math.abs(area) * 2
  const sideA = Math.hypot(b.x - c.x, b.y - c.y) || 1,
    sideB = Math.hypot(c.x - a.x, c.y - a.y) || 1,
    sideC = Math.hypot(a.x - b.x, a.y - b.y) || 1

  for (let y = minY; y <= maxY; y += 1)
    for (let x = minX; x <= maxX; x += 1) {
      const px = x + 0.5,
        py = y + 0.5
      const weightA = ((b.y - c.y) * (px - c.x) + (c.x - b.x) * (py - c.y)) * inverse
      const weightB = ((c.y - a.y) * (px - c.x) + (a.x - c.x) * (py - c.y)) * inverse
      const weightC = 1 - weightA - weightB
      if (weightA < -1e-6 || weightB < -1e-6 || weightC < -1e-6) continue
      const distanceToEdge = Math.min(
        (weightA * doubledArea) / sideA,
        (weightB * doubledArea) / sideB,
        (weightC * doubledArea) / sideC,
      )
      const isLead = distanceToEdge < leadWidth
      const painted = isLead ? lead : color
      const index = (y * output.width + x) * 4
      output.data[index] = clampByte(painted[0])
      output.data[index + 1] = clampByte(painted[1])
      output.data[index + 2] = clampByte(painted[2])
    }
}
