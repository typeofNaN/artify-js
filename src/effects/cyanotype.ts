import { cloneFrame, type Frame } from '../core/frame'
import { clampByte } from '../core/math'
import { createRandom } from '../core/random'
import { boxBlur } from '../filters/blur'

export interface CyanotypeOptions {
  /** 随机种子，控制涂抹不均与纸纹。 */
  seed?: number
  /** 曝光强度，建议 0.6～1.4。 */
  exposure?: number
}

/**
 * 蓝晒（氰版）风格：模拟古典接触印相。
 *
 * 画面被压成普鲁士蓝单色，亮部是饱和的氰蓝、暗部保留纸白，
 * 再叠加低频涂抹不均与细纸纹，还原手工涂布药剂的斑驳边缘。
 */
export function cyanotype(frame: Frame, options: CyanotypeOptions = {}): Frame {
  const random = createRandom(options.seed ?? 0)
  const exposure = Math.max(0.2, options.exposure ?? 1)
  const { width, height } = frame
  const smooth = boxBlur(frame, 1)
  const lum = new Float32Array(width * height)
  for (let index = 0; index < lum.length; index += 1) {
    const pixel = index * 4
    lum[index] =
      smooth.data[pixel]! * 0.299 +
      smooth.data[pixel + 1]! * 0.587 +
      smooth.data[pixel + 2]! * 0.114
  }

  // 两次低频相位叠加，模拟刷子涂布造成的浓淡不均。
  const phaseA = random() * Math.PI * 2,
    phaseB = random() * Math.PI * 2
  const paper = [238, 233, 216] as const,
    blue = [18, 38, 92] as const
  const output = cloneFrame(frame)
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4
      const wash =
        Math.sin(x * 0.011 + phaseA) * Math.cos(y * 0.013 + phaseB) * 0.09 +
        Math.sin((x + y) * 0.004 + phaseB) * 0.05
      let amount = (lum[y * width + x]! / 255 + wash) * exposure
      amount = Math.max(0, Math.min(1, amount))
      amount = amount ** 1.25
      for (let channel = 0; channel < 3; channel += 1)
        output.data[index + channel] = clampByte(
          paper[channel]! + (blue[channel]! - paper[channel]!) * amount,
        )
    }

  // 纸张纤维颗粒。
  for (let index = 0; index < output.data.length; index += 4) {
    const noise = (random() - 0.5) * 5
    for (let channel = 0; channel < 3; channel += 1)
      output.data[index + channel] = clampByte(output.data[index + channel]! + noise)
  }
  return output
}
