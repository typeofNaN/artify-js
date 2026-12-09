/** 二维点，坐标单位为像素。 */
export interface Point {
  x: number
  y: number
}

interface Triangle {
  a: number
  b: number
  c: number
}

/**
 * 使用 Bowyer–Watson 增量法对二维点集做 Delaunay 三角剖分。
 *
 * 返回三角形三个顶点的索引，每三个数字组成一个三角形。Delaunay 的性质是
 * 尽量避开尖锐三角形，这也是 low-poly 风格观感自然的关键：图像边缘附近的
 * 点被密集采样，平坦区域只留少量点，剖分后自然形成大小不一的三角面。
 *
 * 实现为纯函数、无第三方依赖；点数量在数千级别时可在几十毫秒内完成。
 */
export function triangulate(points: readonly Point[]): number[] {
  const count = points.length
  if (count < 3) return []

  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity
  for (const point of points) {
    if (point.x < minX) minX = point.x
    if (point.y < minY) minY = point.y
    if (point.x > maxX) maxX = point.x
    if (point.y > maxY) maxY = point.y
  }

  // 超级三角形要包住全部点；取 20 倍跨度，避免细长点集落在边界之外。
  const span = Math.max(maxX - minX, maxY - minY, 1)
  const centerX = (minX + maxX) / 2,
    centerY = (minY + maxY) / 2,
    delta = span * 20
  const all: Point[] = [
    ...points,
    { x: centerX - delta, y: centerY - delta },
    { x: centerX + delta, y: centerY - delta },
    { x: centerX, y: centerY + delta },
  ]

  let triangles: Triangle[] = [makeTriangle(all, count, count + 1, count + 2)]

  for (let index = 0; index < count; index += 1) {
    const point = all[index]!
    const kept: Triangle[] = []
    const boundary: Array<[number, number]> = []
    for (const triangle of triangles) {
      if (!inCircumcircle(all, triangle, point)) {
        kept.push(triangle)
        continue
      }
      // 被删除三角形的外边界构成空腔，用异或方式抵消共享边。
      addBoundaryEdge(boundary, triangle.a, triangle.b)
      addBoundaryEdge(boundary, triangle.b, triangle.c)
      addBoundaryEdge(boundary, triangle.c, triangle.a)
    }
    if (boundary.length === 0) continue
    triangles = kept
    for (const [a, b] of boundary) triangles.push(makeTriangle(all, a, b, index))
  }

  const indices: number[] = []
  for (const triangle of triangles) {
    if (triangle.a >= count || triangle.b >= count || triangle.c >= count) continue
    indices.push(triangle.a, triangle.b, triangle.c)
  }
  return indices
}

/** 统一为逆时针方向，保证外接圆判定的符号一致。 */
function makeTriangle(points: readonly Point[], a: number, b: number, c: number): Triangle {
  const pa = points[a]!,
    pb = points[b]!,
    pc = points[c]!
  const cross = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x)
  return cross >= 0 ? { a, b, c } : { a, c, b }
}

/** 点是否落在三角形外接圆内部（三角形须为逆时针）。 */
function inCircumcircle(points: readonly Point[], triangle: Triangle, point: Point): boolean {
  const a = points[triangle.a]!,
    b = points[triangle.b]!,
    c = points[triangle.c]!
  const ax = a.x - point.x,
    ay = a.y - point.y,
    bx = b.x - point.x,
    by = b.y - point.y,
    cx = c.x - point.x,
    cy = c.y - point.y
  const determinant =
    (ax * ax + ay * ay) * (bx * cy - cx * by) -
    (bx * bx + by * by) * (ax * cy - cx * ay) +
    (cx * cx + cy * cy) * (ax * by - bx * ay)
  return determinant > 1e-9
}

function addBoundaryEdge(edges: Array<[number, number]>, a: number, b: number): void {
  for (let index = edges.length - 1; index >= 0; index -= 1) {
    const edge = edges[index]!
    if ((edge[0] === a && edge[1] === b) || (edge[0] === b && edge[1] === a)) {
      edges.splice(index, 1)
      return
    }
  }
  edges.push([a, b])
}
