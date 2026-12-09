import { describe, expect, it } from 'vitest'
import { triangulate, type Point } from '../src/core/delaunay'
import { createFrame, type Frame } from '../src/core/frame'
import { lowPoly } from '../src/effects/lowpoly'

function gradientFrame(size: number): Frame {
  const data = new Uint8ClampedArray(size * size * 4)
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4
      const value = x < size / 2 ? 30 + y : 220 - y
      data[index] = value
      data[index + 1] = value
      data[index + 2] = value
      data[index + 3] = x % 3 === 0 ? 128 : 255
    }
  return createFrame(size, size, data)
}

function areaOf(points: readonly Point[], indices: readonly number[]): number {
  let area = 0
  for (let index = 0; index < indices.length; index += 3) {
    const a = points[indices[index]!]!,
      b = points[indices[index + 1]!]!,
      c = points[indices[index + 2]!]!
    area += Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2
  }
  return area
}

describe('Delaunay triangulation', () => {
  it('splits a square into two triangles that cover its full area', () => {
    const points: Point[] = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 0, y: 10 },
      { x: 10, y: 10 },
    ]
    const indices = triangulate(points)
    expect(indices).toHaveLength(6)
    expect(areaOf(points, indices)).toBeCloseTo(100)
  })

  it('returns no triangles for fewer than three points', () => {
    expect(triangulate([])).toEqual([])
    expect(triangulate([{ x: 0, y: 0 }])).toEqual([])
    expect(
      triangulate([
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ]),
    ).toEqual([])
  })
})

describe('low-poly style', () => {
  it('is deterministic for a fixed seed and changes with another seed', () => {
    const input = gradientFrame(24)
    const first = lowPoly(input, { seed: 11, vertexCount: 80 })
    const second = lowPoly(input, { seed: 11, vertexCount: 80 })
    const third = lowPoly(input, { seed: 12, vertexCount: 80 })
    expect([...first.data]).toEqual([...second.data])
    expect([...first.data]).not.toEqual([...third.data])
    expect(first.data).not.toEqual(input.data)
  })

  it('keeps dimensions, alpha and supports small frames', () => {
    const input = gradientFrame(16)
    const output = lowPoly(input, { seed: 3, vertexCount: 60 })
    expect([output.width, output.height]).toEqual([16, 16])
    expect([...output.data].filter((_, index) => index % 4 === 3)).toEqual(
      [...input.data].filter((_, index) => index % 4 === 3),
    )

    const tiny = createFrame(1, 1, new Uint8ClampedArray([20, 40, 60, 90]))
    expect([...lowPoly(tiny, { seed: 1 }).data]).toEqual([20, 40, 60, 90])
  })

  it('rejects an invalid vertex count', () => {
    expect(() => lowPoly(gradientFrame(8), { vertexCount: Number.NaN })).toThrow('vertexCount')
  })
})
