import { cloneFrame, type Frame } from '../core/frame'
import { clampByte } from '../core/math'
import { createRandom } from '../core/random'
import { sobel } from '../filters/sobel'

export interface BlueprintOptions {
  /** 随机种子，决定纸张噪点。 */
  seed?: number
  /** 网格间距（像素）。 */
  grid?: number
}

/**
 * 工程蓝图：深蓝纸底配细网格，用加粗后的 Sobel 轮廓作为白色描线，
 * 画面像一张以线条而非色块记录的测绘图纸。
 */
export function blueprint(frame: Frame, options: BlueprintOptions = {}): Frame {
  const random = createRandom(options.seed ?? 0)
  const grid = Math.max(8, Math.round(options.grid ?? 26))
  const { width, height } = frame
  const edges = sobel(frame, 0.9, false)
  const output = cloneFrame(frame)
  const paper = [13, 43, 82] as const,
    line = [226, 238, 250] as const,
    gridLine = [38, 76, 122] as const

  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      let edge = 0
      for (let oy = -1; oy <= 1; oy += 1)
        for (let ox = -1; ox <= 1; ox += 1) {
          const sx = Math.min(width - 1, Math.max(0, x + ox)),
            sy = Math.min(height - 1, Math.max(0, y + oy))
          edge = Math.max(edge, edges.data[(sy * width + sx) * 4]!)
        }
      const color = edge > 95 ? line : x % grid === 0 || y % grid === 0 ? gridLine : paper
      const fiber = (random() - 0.5) * 6
      const index = (y * width + x) * 4
      for (let channel = 0; channel < 3; channel += 1)
        output.data[index + channel] = clampByte(color[channel]! + fiber)
    }
  return output
}
