import { cloneFrame, type Frame } from '../core/frame'
import { clampByte } from '../core/math'
import { createRandom } from '../core/random'

export interface PointillismOptions {
  /** 随机种子，决定点的抖动与大小。 */
  seed?: number
  /** 采样间距（像素），越大点越稀疏。 */
  density?: number
  /** 点的基础半径（像素）。 */
  size?: number
}

/**
 * 点彩派：在抖动网格上放置彩色圆点，颜色取自原图对应位置并略微提饱和，
 * 暗部的点更大更密，亮部留出纸白，远看由视觉混合还原图像。
 */
export function pointillism(frame: Frame, options: PointillismOptions = {}): Frame {
  const random = createRandom(options.seed ?? 0)
  const { width, height } = frame
  const step = Math.max(3, Math.round(options.density ?? Math.max(3, Math.min(width, height) / 80)))
  const baseRadius = Math.max(2, options.size ?? step * 0.72)
  const output = cloneFrame(frame)
  for (let index = 0; index < output.data.length; index += 4) {
    output.data[index] = 248
    output.data[index + 1] = 244
    output.data[index + 2] = 235
  }

  for (let gridY = -step; gridY < height + step; gridY += step)
    for (let gridX = -step; gridX < width + step; gridX += step) {
      const centerX = gridX + (random() - 0.5) * step * 0.65
      const centerY = gridY + (random() - 0.5) * step * 0.65
      const sampleX = Math.min(width - 1, Math.max(0, Math.round(centerX)))
      const sampleY = Math.min(height - 1, Math.max(0, Math.round(centerY)))
      const sample = (sampleY * width + sampleX) * 4
      const red = frame.data[sample]!,
        green = frame.data[sample + 1]!,
        blue = frame.data[sample + 2]!
      const luminance = red * 0.299 + green * 0.587 + blue * 0.114
      const saturation = 1.16
      const color = [
        luminance + (red - luminance) * saturation,
        luminance + (green - luminance) * saturation,
        luminance + (blue - luminance) * saturation,
      ]
      const radius = baseRadius * (0.75 + (1 - luminance / 255) * 0.38) * (0.88 + random() * 0.24)
      const minX = Math.max(0, Math.floor(centerX - radius)),
        maxX = Math.min(width - 1, Math.ceil(centerX + radius))
      const minY = Math.max(0, Math.floor(centerY - radius)),
        maxY = Math.min(height - 1, Math.ceil(centerY + radius))

      for (let y = minY; y <= maxY; y += 1)
        for (let x = minX; x <= maxX; x += 1) {
          const distance = Math.hypot(x - centerX, y - centerY)
          if (distance > radius) continue
          const coverage = Math.min(1, radius - distance + 0.5)
          const index = (y * width + x) * 4
          for (let channel = 0; channel < 3; channel += 1)
            output.data[index + channel] = clampByte(
              output.data[index + channel]! * (1 - coverage) + color[channel]! * coverage,
            )
        }
    }
  return output
}
