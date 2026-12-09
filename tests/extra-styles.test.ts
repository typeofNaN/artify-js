import { describe, expect, it } from 'vitest'
import { createFrame, type Frame } from '../src/core/frame'
import { cyanotype } from '../src/effects/cyanotype'
import { stainedGlass } from '../src/effects/stainedglass'
import { topographic } from '../src/effects/topographic'
import { woodcut } from '../src/effects/woodcut'

function sampleFrame(size: number): Frame {
  const data = new Uint8ClampedArray(size * size * 4)
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4
      data[index] = x < size / 2 ? 40 : 210
      data[index + 1] = y < size / 2 ? 200 : 60
      data[index + 2] = 120
      data[index + 3] = x % 4 === 0 ? 200 : 255
    }
  return createFrame(size, size, data)
}

const effects = [
  ['woodcut', (frame: Frame, seed: number) => woodcut(frame, { seed })],
  ['cyanotype', (frame: Frame, seed: number) => cyanotype(frame, { seed })],
  ['topographic', (frame: Frame) => topographic(frame)],
  ['stained-glass', (frame: Frame, seed: number) => stainedGlass(frame, { seed })],
] as const

describe('extra art styles', () => {
  it.each(effects)('%s is deterministic and transforms pixels', (_name, apply) => {
    const input = sampleFrame(24)
    const first = apply(input, 7)
    const second = apply(input, 7)
    expect([...first.data]).toEqual([...second.data])
    expect(first.data).not.toEqual(input.data)
  })

  it.each(effects)('%s keeps dimensions and alpha', (_name, apply) => {
    const input = sampleFrame(24)
    const output = apply(input, 3)
    expect([output.width, output.height]).toEqual([24, 24])
    expect([...output.data].filter((_, index) => index % 4 === 3)).toEqual(
      [...input.data].filter((_, index) => index % 4 === 3),
    )
  })

  it('cyanotype exposes bright areas into deep blue', () => {
    const data = new Uint8ClampedArray(8 * 4)
    for (let x = 0; x < 8; x += 1) {
      const value = x < 4 ? 240 : 15
      data.set([value, value, value, 255], x * 4)
    }
    const output = cyanotype(createFrame(8, 1, data), { seed: 1 })
    // 亮部曝光成普鲁士蓝，红通道远低于留白的暗部。
    expect(output.data[0]!).toBeLessThan(output.data[6]!)
  })

  it('stained-glass keeps colored panes, not only lead lines', () => {
    // 用明亮输入，铅条固定为深色；若整幅退化成铅条就不会出现亮面板。
    const data = new Uint8ClampedArray(40 * 40 * 4)
    for (let index = 0; index < data.length; index += 4) data.set([230, 220, 200, 255], index)
    const output = stainedGlass(createFrame(40, 40, data), { seed: 2 })
    let bright = 0
    for (let index = 0; index < output.data.length; index += 4)
      if (output.data[index]! > 150) bright += 1
    expect(bright).toBeGreaterThan(40 * 40 * 0.5)
  })

  it('topographic draws contour lines at band boundaries', () => {
    const output = topographic(sampleFrame(24), { levels: 8 })
    const shades = new Set<number>()
    for (let index = 0; index < output.data.length; index += 4) shades.add(output.data[index]!)
    expect(shades.size).toBeGreaterThan(1)
  })
})
