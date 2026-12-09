import { cloneFrame, type Frame } from '../core/frame'
import { clampByte } from '../core/math'
import { boxBlur } from '../filters/blur'

export interface TopographicOptions {
  /** 等高线条数，建议 8～20。 */
  levels?: number
}

/**
 * 等高线地形图风格：把亮度视作海拔高度场。
 *
 * 先多重模糊抚平细节形成连续地形，再把 0～255 的亮度切成若干高度层，
 * 在层与层交界处描出等高线；每隔五层使用更深的计曲线，
 * 背景用交替的淡色带强化层级，得到类似测绘地图的观感。
 */
export function topographic(frame: Frame, options: TopographicOptions = {}): Frame {
  const levels = Math.max(3, Math.min(32, Math.round(options.levels ?? 12)))
  const { width, height } = frame
  let smooth = boxBlur(frame, 2)
  smooth = boxBlur(smooth, 2)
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

  const bandHeight = 255 / levels
  const land = [243, 239, 226] as const,
    alternate = [232, 234, 218] as const,
    contour = [74, 96, 86] as const,
    indexLine = [40, 62, 54] as const
  const output = cloneFrame(frame)
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const band = Math.floor(at(x, y) / bandHeight)
      // 与右、下邻居不在同一高度层即为等高线。
      const isLine =
        band !== Math.floor(at(x + 1, y) / bandHeight) ||
        band !== Math.floor(at(x, y + 1) / bandHeight)
      const color = isLine
        ? band % 5 === 0
          ? indexLine
          : contour
        : band % 2 === 0
          ? land
          : alternate
      const index = (y * width + x) * 4
      output.data[index] = clampByte(color[0])
      output.data[index + 1] = clampByte(color[1])
      output.data[index + 2] = clampByte(color[2])
    }
  return output
}
