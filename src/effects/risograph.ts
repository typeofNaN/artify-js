import { cloneFrame, type Frame } from '../core/frame'
import { clampByte } from '../core/math'
import { createRandom } from '../core/random'

export interface RisographOptions {
  /** 随机种子，决定套印错位方向与纸纹。 */
  seed?: number
  /** 套色错位像素数，0～6，越大越像未对准的印刷机。 */
  registration?: number
  /** 网点单元尺寸（像素），1～6，越小网点越细。 */
  screen?: number
}

const BAYER_8 = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28,
  52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7,
  39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
] as const

/**
 * 双色 Risograph 孔版印刷：把图像拆成荧光粉与蓝两层网点油墨，
 * 两层各自套印并允许轻微错位，重叠处按减色混合得到深紫。
 */
export function risograph(frame: Frame, options: RisographOptions = {}): Frame {
  const random = createRandom(options.seed ?? 0)
  const registration = Math.max(0, Math.min(6, options.registration ?? 2))
  const cell = Math.max(1, Math.min(6, Math.round(options.screen ?? 2)))
  const output = cloneFrame(frame)
  const paper = [245, 238, 224] as const
  const inkHot = [234, 62, 112] as const
  const inkCool = [40, 78, 158] as const
  const jitterX = Math.round(random() * 2 - 1),
    jitterY = Math.round(random() * 2 - 1)

  for (let y = 0; y < frame.height; y += 1)
    for (let x = 0; x < frame.width; x += 1) {
      const index = (y * frame.width + x) * 4
      const luminance =
        (frame.data[index]! * 0.299 +
          frame.data[index + 1]! * 0.587 +
          frame.data[index + 2]! * 0.114) /
        255
      const row = ((Math.floor(y / cell) + jitterY + 800) % 8) * 8
      const hotColumn = (Math.floor((x + registration + jitterX) / cell) + 800) % 8
      const coolColumn = (Math.floor((x - registration) / cell) + 800) % 8
      const thresholdHot = (BAYER_8[row + hotColumn]! + 0.5) / 64
      const thresholdCool = (BAYER_8[row + coolColumn]! + 0.5) / 64
      // 两层油墨分色：荧光粉负责暗部，蓝负责中亮部，中间重叠出紫色，亮部留纸白。
      const coverageHot = Math.max(0, Math.min(1, (0.68 - luminance) / 0.5))
      const coolRise = Math.max(0, Math.min(1, (luminance - 0.2) / 0.3))
      const coolFall = Math.max(0, Math.min(1, (0.9 - luminance) / 0.25))
      const coverageCool = Math.min(coolRise, coolFall)
      const dotHot = coverageHot > thresholdHot
      const dotCool = coverageCool > thresholdCool

      let color: readonly number[] = paper
      if (dotHot && dotCool)
        color = [
          (inkHot[0] * inkCool[0]) / 255,
          (inkHot[1] * inkCool[1]) / 255,
          (inkHot[2] * inkCool[2]) / 255,
        ]
      else if (dotHot) color = inkHot
      else if (dotCool) color = inkCool

      const fiber = (random() - 0.5) * 7
      for (let channel = 0; channel < 3; channel += 1)
        output.data[index + channel] = clampByte(color[channel]! + fiber)
    }
  return output
}
