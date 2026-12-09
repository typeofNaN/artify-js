import { ArtifyError } from '../core/errors'
import { triangulate, type Point } from '../core/delaunay'
import { cloneFrame, type Frame } from '../core/frame'
import { clamp } from '../core/math'
import { createRandom, type Random } from '../core/random'
import { sobel } from '../filters/sobel'

/** Low-poly（低多边形）风格参数。 */
export interface LowPolyOptions {
  /** 随机种子；相同输入和种子得到相同结果。 */
  seed?: number
  /** 三角形顶点数量；省略时按图像面积自适应，上限 1600。 */
  vertexCount?: number
  /** 采样预算中用于边缘点的比例，推荐 0～1，默认 0.92。 */
  edgeBias?: number
}

/**
 * 生成 low-poly 风格图像，算法参考 Ovilia/Polyvia（Zhang et al., IWSSIP 2015）。
 *
 * 流程与 Polyvia 一致：
 * 1. Sobel 得到边缘强度图；
 * 2. 边缘越强越容易被采样为顶点，另留少量纯随机点避免退化成尖锐三角形；
 * 3. Delaunay 三角剖分把点组织成尽量均匀的三角网格；
 * 4. 每个三角形取重心处的原图像素作为整片颜色填充。
 *
 * 图像内容因此被归纳成大小不一的多边形色块：细节丰富处三角形密集，
 * 平坦区域只留大块面，形成典型的数字菱形绘画观感。
 */
export function lowPoly(frame: Frame, options: LowPolyOptions = {}): Frame {
  const { width, height } = frame
  const random = createRandom(options.seed ?? 0)
  const automatic = Math.min(1600, Math.max(60, Math.round(Math.sqrt(width * height) * 2.5)))
  const requested = options.vertexCount ?? automatic
  if (!Number.isFinite(requested) || requested < 4)
    throw new ArtifyError('INVALID_OPTION', 'vertexCount must be a finite number of at least 4')
  const edgeBias = clamp(options.edgeBias ?? 0.92, 0, 1)

  const points = samplePoints(frame, random, Math.round(requested), edgeBias)
  // 以原图副本为底，既保留每个像素的 alpha，也避免浮点边界留下空洞。
  const output = cloneFrame(frame)
  if (points.length < 3) return output

  const triangles = triangulate(points)
  for (let index = 0; index < triangles.length; index += 3) {
    const a = points[triangles[index]!]!,
      b = points[triangles[index + 1]!]!,
      c = points[triangles[index + 2]!]!
    // Polyvia 用三个顶点的平均位置作为采样点：三角形重心。
    const sampleX = Math.min(width - 1, Math.max(0, Math.round((a.x + b.x + c.x) / 3)))
    const sampleY = Math.min(height - 1, Math.max(0, Math.round((a.y + b.y + c.y) / 3)))
    const sample = (sampleY * width + sampleX) * 4
    fillTriangle(output, a, b, c, [
      frame.data[sample]!,
      frame.data[sample + 1]!,
      frame.data[sample + 2]!,
    ])
  }
  return output
}

function samplePoints(frame: Frame, random: Random, count: number, edgeBias: number): Point[] {
  const { width, height } = frame
  const target = Math.min(count, width * height)
  const edgeTarget = Math.floor(target * edgeBias)
  const points: Point[] = []
  const seen = new Set<number>()
  const add = (x: number, y: number): void => {
    const key = y * width + x
    if (seen.has(key)) return
    seen.add(key)
    points.push({ x, y })
  }

  // 四个角必须保留，否则网格边缘会向内收缩、露出原图。
  add(0, 0)
  add(width - 1, 0)
  add(0, height - 1)
  add(width - 1, height - 1)

  const edges = sobel(frame)
  let maxEdge = 1
  for (let index = 0; index < edges.data.length; index += 4)
    maxEdge = Math.max(maxEdge, edges.data[index]!)
  // 按图像自身的最强边缘归一化，低对比度照片同样能保留轮廓。
  const edgeLimit = edgeTarget * 60
  for (let attempt = 0; attempt < edgeLimit && points.length < edgeTarget; attempt += 1) {
    const x = Math.floor(random() * width),
      y = Math.floor(random() * height)
    const strength = (edges.data[(y * width + x) * 4]! / maxEdge) * 255
    if (strength > 100 || strength > random() * 100) add(x, y)
  }

  // 随机点补足剩余预算；边缘点不足时也能保证网格覆盖整幅图。
  const randomLimit = target * 60
  for (let attempt = 0; attempt < randomLimit && points.length < target; attempt += 1)
    add(Math.floor(random() * width), Math.floor(random() * height))

  return points
}

/** 以重心坐标填充单个三角形，只覆盖 RGB，alpha 沿用原图对应像素。 */
function fillTriangle(
  output: Frame,
  a: Point,
  b: Point,
  c: Point,
  color: readonly [number, number, number],
): void {
  const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)))
  const maxX = Math.min(output.width - 1, Math.ceil(Math.max(a.x, b.x, c.x)))
  const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)))
  const maxY = Math.min(output.height - 1, Math.ceil(Math.max(a.y, b.y, c.y)))
  const area = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y)
  if (Math.abs(area) < 1e-9) return
  const inverse = 1 / area

  for (let y = minY; y <= maxY; y += 1)
    for (let x = minX; x <= maxX; x += 1) {
      const px = x + 0.5,
        py = y + 0.5
      const weightA = ((b.y - c.y) * (px - c.x) + (c.x - b.x) * (py - c.y)) * inverse
      const weightB = ((c.y - a.y) * (px - c.x) + (a.x - c.x) * (py - c.y)) * inverse
      const weightC = 1 - weightA - weightB
      if (weightA < -1e-6 || weightB < -1e-6 || weightC < -1e-6) continue
      const index = (y * output.width + x) * 4
      output.data[index] = color[0]
      output.data[index + 1] = color[1]
      output.data[index + 2] = color[2]
    }
}
