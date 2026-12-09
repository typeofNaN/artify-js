import { cloneFrame, type Frame } from '../core/frame'
import { createRandom } from '../core/random'
import { bilateralFilter } from '../filters/bilateral'

export interface WoodcutOptions {
  /** 随机种子，相同种子得到相同刀痕。 */
  seed?: number
  /** 刻痕密度，建议 0.3～1，越大刀痕越密。 */
  detail?: number
}

/**
 * 木刻版画风格：先用保边滤波归纳色块，再按局部梯度方向排布刻刀纹路。
 *
 * 暗部落墨、亮部留纸；墨色区域内沿等高线方向留下细密的白色沟槽，
 * 并叠加低频木纹扰动，模拟手工刻版时深浅不一的刀口。
 */
export function woodcut(frame: Frame, options: WoodcutOptions = {}): Frame {
  const random = createRandom(options.seed ?? 0)
  const detail = Math.max(0.1, Math.min(1, options.detail ?? 0.6))
  const { width, height } = frame
  const smooth = bilateralFilter(frame, 2, 32)
  const lum = new Float32Array(width * height)
  for (let index = 0; index < lum.length; index += 1) {
    const pixel = index * 4
    lum[index] =
      smooth.data[pixel]! * 0.299 +
      smooth.data[pixel + 1]! * 0.587 +
      smooth.data[pixel + 2]! * 0.114
  }
  const at = (x: number, y: number): number =>
    lum[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))]!

  // 依据图像自身亮度分布取分位点，避免固定阈值在亮图或暗图上只剩局部墨色。
  const sortedLuminance = Float32Array.from(lum).sort()
  const baseThreshold = sortedLuminance[Math.floor(sortedLuminance.length * 0.44)] ?? 110

  const output = cloneFrame(frame)
  const paper = [239, 233, 216] as const,
    ink = [28, 24, 20] as const
  const phase = random() * Math.PI * 2
  const frequency = 1.1 + detail * 1.8

  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const gx = at(x + 1, y) - at(x - 1, y),
        gy = at(x, y + 1) - at(x, y - 1)
      // 沟槽沿边缘切线方向排布，随地形转折。
      const angle = Math.atan2(gy, gx) + Math.PI / 2
      const stroke = Math.sin(
        (x * Math.cos(angle) + y * Math.sin(angle)) * frequency + phase + Math.sin(y * 0.05) * 0.6,
      )
      const threshold =
        baseThreshold + stroke * (12 + detail * 20) + Math.sin(x * 0.03 + y * 0.02) * 8
      const carved = at(x, y) < threshold && stroke < 0.72
      const color = carved ? ink : paper
      const index = (y * width + x) * 4
      output.data[index] = color[0]
      output.data[index + 1] = color[1]
      output.data[index + 2] = color[2]
    }
  return output
}
