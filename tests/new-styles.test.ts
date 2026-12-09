import { describe, expect, it } from 'vitest'
import { renderFrame } from '../src/index'
import { createFrame, type Frame } from '../src/core/frame'
import { blueprint } from '../src/effects/blueprint'
import { pointillism } from '../src/effects/pointillism'
import { risograph } from '../src/effects/risograph'
import { thermal } from '../src/effects/thermal'
import { vhs } from '../src/effects/vhs'

function solidFrame(width: number, height: number, value: number): Frame {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let index = 0; index < data.length; index += 4) {
    data[index] = data[index + 1] = data[index + 2] = value
    data[index + 3] = 255
  }
  return createFrame(width, height, data)
}

describe('新增五种风格', () => {
  const renders = [
    ['risograph', (frame: Frame, seed: number) => risograph(frame, { seed })],
    ['vhs', (frame: Frame, seed: number) => vhs(frame, { seed })],
    ['thermal', (frame: Frame, seed: number) => thermal(frame, { seed })],
    ['pointillism', (frame: Frame, seed: number) => pointillism(frame, { seed })],
    ['blueprint', (frame: Frame, seed: number) => blueprint(frame, { seed })],
  ] as const

  it.each(renders)('%s 同种子结果一致且保留透明度', (_name, render) => {
    const source = solidFrame(16, 16, 120)
    const first = render(source, 9)
    const second = render(source, 9)
    expect(first.data).toEqual(second.data)
    expect([...first.data].filter((_, index) => index % 4 === 3)).toEqual(
      [...source.data].filter((_, index) => index % 4 === 3),
    )
  })

  it('双色套印同时出现纸白与两种油墨', () => {
    const output = risograph(solidFrame(24, 24, 90), { seed: 2 })
    const pixels: number[][] = []
    for (let index = 0; index < output.data.length; index += 4)
      pixels.push([output.data[index]!, output.data[index + 1]!, output.data[index + 2]!])
    expect(pixels.some((p) => p[0]! > 225 && p[1]! > 225 && p[2]! > 215)).toBe(true)
    expect(pixels.some((p) => p[0]! > 150 && p[1]! < 120 && p[2]! < 170)).toBe(true)
    expect(pixels.some((p) => p[0]! < 100 && p[2]! > p[0]! + 20)).toBe(true)
  })

  it('磁带扫描线让每隔三行更暗', () => {
    const output = vhs(solidFrame(24, 24, 160), { seed: 3, tracking: 0 })
    const rowBrightness = (y: number) => {
      let sum = 0
      for (let x = 0; x < 24; x += 1) {
        const index = (y * 24 + x) * 4
        sum += output.data[index]! + output.data[index + 1]! + output.data[index + 2]!
      }
      return sum / 24
    }
    const scanned = [0, 3, 6, 9].map(rowBrightness)
    const plain = [1, 2, 4, 5].map(rowBrightness)
    expect(Math.max(...scanned)).toBeLessThan(Math.min(...plain))
  })

  it('热成像把暗部映射到冷色、亮部映射到暖色', () => {
    const dark = thermal(solidFrame(8, 8, 20), { seed: 1, noise: 0 })
    const bright = thermal(solidFrame(8, 8, 240), { seed: 1, noise: 0 })
    expect(dark.data[2]!).toBeGreaterThan(dark.data[0]!)
    expect(bright.data[0]!).toBeGreaterThan(bright.data[2]!)
  })

  it('点彩派保留纸白间隙并改变原图', () => {
    const source = solidFrame(24, 24, 120)
    const output = pointillism(source, { seed: 4 })
    let paper = 0
    for (let index = 0; index < output.data.length; index += 4)
      if (output.data[index]! > 240 && output.data[index + 1]! > 238) paper += 1
    expect(paper).toBeGreaterThan(0)
    expect(output.data).not.toEqual(source.data)
  })

  it('蓝图以蓝底和浅色轮廓为主', () => {
    const output = blueprint(solidFrame(24, 24, 128), { seed: 5 })
    let blue = 0
    for (let index = 0; index < output.data.length; index += 4)
      if (output.data[index + 2]! > output.data[index]!) blue += 1
    expect(blue).toBeGreaterThan(24 * 24 * 0.5)
  })

  it('五种风格可注册进自定义 pipeline', () => {
    const source = solidFrame(16, 16, 140)
    const output = renderFrame(source, {
      seed: 7,
      pipeline: [
        { name: 'risograph' },
        { name: 'vhs' },
        { name: 'thermal' },
        { name: 'pointillism' },
        { name: 'blueprint' },
      ],
    })
    expect(output.data).not.toEqual(source.data)
    expect([...output.data].filter((_, index) => index % 4 === 3)).toEqual(
      [...source.data].filter((_, index) => index % 4 === 3),
    )
  })
})
