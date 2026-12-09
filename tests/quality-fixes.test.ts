import { describe, expect, it } from 'vitest'
import { createFrame, type Frame } from '../src/core/frame'
import { bloom } from '../src/effects/artistic'
import { crossHatch, pencilSketch } from '../src/effects/drawing'
import { ditherPalette, posterizeTone } from '../src/effects/tones'
import { woodcut } from '../src/effects/woodcut'
import { renderFrame } from '../src/index'

function gradientFrame(width: number, height: number): Frame {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4
      const value = Math.round((x / Math.max(1, width - 1)) * 255)
      data[index] = value
      data[index + 1] = value
      data[index + 2] = value
      data[index + 3] = 255
    }
  return createFrame(width, height, data)
}

describe('风格质量修复', () => {
  it('bloom 不再把接近白的像素推成纯白', () => {
    const bright = createFrame(
      2,
      2,
      new Uint8ClampedArray([
        240, 240, 240, 255, 240, 240, 240, 255, 240, 240, 240, 255, 240, 240, 240, 255,
      ]),
    )
    const output = bloom(bright, 0.8)
    expect(output.data[0]!).toBeLessThan(255)
    expect(output.data[1]!).toBeLessThan(255)
    expect(output.data[2]!).toBeLessThan(255)
    expect(output.data[3]!).toBe(255)
  })

  it('亮度分层量化保留原始色相', () => {
    const blue = createFrame(1, 1, new Uint8ClampedArray([30, 60, 200, 128]))
    const output = posterizeTone(blue, 5)
    expect(output.data[2]!).toBeGreaterThan(output.data[0]!)
    expect(output.data[3]!).toBe(128)
  })

  it('亮度分层量化把渐变压到有限色阶', () => {
    const output = posterizeTone(gradientFrame(64, 1), 5)
    const levels = new Set<number>()
    for (let index = 0; index < output.data.length; index += 4) levels.add(output.data[index]!)
    expect(levels.size).toBeLessThanOrEqual(6)
  })

  it('调色板抖动在同一像素块内保持一致', () => {
    const frame = createFrame(8, 8, new Uint8ClampedArray(8 * 8 * 4).fill(200))
    const output = ditherPalette(frame, ['#000000', '#ffffff'], 16, 4)
    const at = (x: number, y: number) => [
      ...output.data.slice((y * 8 + x) * 4, (y * 8 + x) * 4 + 3),
    ]
    expect(at(0, 0)).toEqual(at(3, 3))
    expect(at(4, 4)).toEqual(at(7, 7))
  })

  it('木刻对整体偏亮的图也能落墨，保留完整构图', () => {
    const bright = createFrame(
      32,
      32,
      new Uint8ClampedArray(32 * 32 * 4)
        .fill(210)
        .map((value, index) => (index % 4 === 3 ? 255 : value)),
    )
    const output = woodcut(bright, { seed: 3 })
    let ink = 0
    for (let index = 0; index < output.data.length; index += 4)
      if (output.data[index]! < 100) ink += 1
    expect(ink / (32 * 32)).toBeGreaterThan(0.1)
  })

  it('铅笔素描保留纸白与深色线条的对比', () => {
    const output = pencilSketch(gradientFrame(24, 24), 2)
    const gray = [...output.data].filter((_, index) => index % 4 !== 3)
    expect(Math.max(...gray)).toBeGreaterThan(230)
    expect(Math.min(...gray)).toBeLessThan(150)
  })

  it('交叉排线在亮部留白，不覆盖整张纸', () => {
    const white = createFrame(8, 8, new Uint8ClampedArray(8 * 8 * 4).fill(255))
    const output = crossHatch(white, 3, 0.8)
    for (let index = 0; index < output.data.length; index += 4) {
      expect(output.data[index]).toBe(255)
      expect(output.data[index + 1]).toBe(255)
      expect(output.data[index + 2]).toBe(255)
    }
  })

  it('修复过的风格保持确定性与透明度', () => {
    const styles = [
      'dreamy',
      'pixel-art',
      'comic',
      'poster',
      'anime',
      'colored-pencil',
      'impressionism',
      'woodcut',
      'cyberpunk',
    ] as const
    const source = createFrame(
      24,
      24,
      new Uint8ClampedArray(24 * 24 * 4)
        .fill(180)
        .map((value, index) => (index % 4 === 3 ? 200 : value)),
    )
    for (const style of styles) {
      const first = renderFrame(source, { style, seed: 12 })
      const second = renderFrame(source, { style, seed: 12 })
      expect(first.data).toEqual(second.data)
      expect([...first.data].filter((_, index) => index % 4 === 3)).toEqual(
        [...source.data].filter((_, index) => index % 4 === 3),
      )
    }
  })
})
