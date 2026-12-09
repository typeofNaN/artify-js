import { parseHexColor } from '../color/palette'
import { cloneFrame, type Frame } from '../core/frame'
import { clampByte } from '../core/math'

const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const

/**
 * 按亮度分层着色，同时保留原始色相与饱和度。
 *
 * 与逐通道量化不同，本函数只把亮度压到有限色阶，再按同一比例缩放 RGB，
 * 因此天空不会因通道各自取整而出现黄/紫色偏。量化前叠加细微有序抖动，
 * 让渐变边界呈颗粒过渡而不是突兀的白色圆弧。
 */
export function posterizeTone(frame: Frame, levels = 5): Frame {
  const output = cloneFrame(frame)
  const steps = Math.max(2, Math.round(levels)) - 1
  const interval = 255 / steps
  for (let y = 0; y < frame.height; y += 1)
    for (let x = 0; x < frame.width; x += 1) {
      const index = (y * frame.width + x) * 4
      const red = frame.data[index]!,
        green = frame.data[index + 1]!,
        blue = frame.data[index + 2]!
      const luminance = red * 0.299 + green * 0.587 + blue * 0.114
      const jitter = ((BAYER_4X4[(y % 4) * 4 + (x % 4)]! + 0.5) / 16 - 0.5) * interval * 0.28
      const target = (Math.round((luminance + jitter) / interval) / steps) * 255
      const ratio = luminance > 0.0001 ? target / luminance : 1
      for (let channel = 0; channel < 3; channel += 1) {
        const source = frame.data[index + channel]!
        output.data[index + channel] = clampByte(source * ratio)
      }
    }
  return output
}

/**
 * 用 4×4 有序抖动把图像量化到给定调色板。
 *
 * 抖动在量化前给每个通道加一个微小偏移，避免大面积渐变被压成生硬色带。
 */
export function ditherPalette(
  frame: Frame,
  palette: readonly string[],
  spread = 16,
  cell = 1,
): Frame {
  const colors = palette.map(parseHexColor)
  const output = cloneFrame(frame)
  if (colors.length === 0) return output
  for (let y = 0; y < frame.height; y += 1)
    for (let x = 0; x < frame.width; x += 1) {
      const index = (y * frame.width + x) * 4
      // 抖动按像素块计算，块内颜色保持一致，避免块内出现细密杂色。
      const blockX = Math.floor(x / cell),
        blockY = Math.floor(y / cell)
      const offset = ((BAYER_4X4[(blockY % 4) * 4 + (blockX % 4)]! + 0.5) / 16 - 0.5) * spread
      const red = clampByte(frame.data[index]! + offset)
      const green = clampByte(frame.data[index + 1]! + offset)
      const blue = clampByte(frame.data[index + 2]! + offset)
      let nearest = colors[0]!,
        best = Infinity
      for (const color of colors) {
        const distance = (red - color[0]) ** 2 + (green - color[1]) ** 2 + (blue - color[2]) ** 2
        if (distance < best) {
          best = distance
          nearest = color
        }
      }
      output.data[index] = nearest[0]
      output.data[index + 1] = nearest[1]
      output.data[index + 2] = nearest[2]
    }
  return output
}
