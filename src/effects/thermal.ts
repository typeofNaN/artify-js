import { cloneFrame, type Frame } from '../core/frame'
import { clampByte } from '../core/math'
import { createRandom } from '../core/random'
import { boxBlur } from '../filters/blur'

export interface ThermalOptions {
  /** 随机种子，决定传感器噪点。 */
  seed?: number
  /** 传感器噪点强度，0～1。 */
  noise?: number
}

const PALETTE = [
  [0, 6, 2, 20],
  [0.18, 48, 8, 86],
  [0.36, 124, 18, 86],
  [0.54, 202, 40, 58],
  [0.72, 244, 128, 38],
  [0.88, 255, 204, 72],
  [1, 255, 248, 216],
] as const

function heatColor(value: number): readonly [number, number, number] {
  for (let index = 1; index < PALETTE.length; index += 1) {
    const upper = PALETTE[index]!
    if (value > upper[0]) continue
    const lower = PALETTE[index - 1]!
    const ratio = (value - lower[0]) / (upper[0] - lower[0])
    return [
      lower[1] + (upper[1] - lower[1]) * ratio,
      lower[2] + (upper[2] - lower[2]) * ratio,
      lower[3] + (upper[3] - lower[3]) * ratio,
    ]
  }
  const last = PALETTE[PALETTE.length - 1]!
  return [last[1], last[2], last[3]]
}

/**
 * 热成像：把亮度映射到黑紫→红→黄→白的温度色带，
 * 先做轻度模糊模拟低分辨率传感器，再叠加细密读出噪点。
 */
export function thermal(frame: Frame, options: ThermalOptions = {}): Frame {
  const random = createRandom(options.seed ?? 0)
  const noise = Math.max(0, Math.min(1, options.noise ?? 0.35))
  const sensor = boxBlur(frame, 1)
  const output = cloneFrame(frame)
  for (let index = 0; index < output.data.length; index += 4) {
    const luminance =
      (sensor.data[index]! * 0.299 +
        sensor.data[index + 1]! * 0.587 +
        sensor.data[index + 2]! * 0.114) /
      255
    const color = heatColor(luminance)
    const readout = (random() - 0.5) * noise * 56
    for (let channel = 0; channel < 3; channel += 1)
      output.data[index + channel] = clampByte(color[channel]! + readout)
  }
  return output
}
