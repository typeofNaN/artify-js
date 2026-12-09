import { cloneFrame, type Frame } from '../core/frame'
import { clampByte } from '../core/math'
import { createRandom } from '../core/random'

export interface VhsOptions {
  /** 随机种子，决定噪带位置与行抖动。 */
  seed?: number
  /** 跟踪噪带强度，0～1。 */
  tracking?: number
  /** 色度渗色（通道水平错位）像素数，0～4。 */
  bleed?: number
}

/**
 * 模拟 VHS 磁带回放：逐行色度错位、扫描线暗带与随机跟踪噪声，
 * 保留原构图但带来模拟视频特有的横向撕裂感。
 */
export function vhs(frame: Frame, options: VhsOptions = {}): Frame {
  const random = createRandom(options.seed ?? 0)
  const tracking = Math.max(0, Math.min(1, options.tracking ?? 0.5))
  const bleed = Math.max(0, Math.min(4, options.bleed ?? 2))
  const { width, height } = frame
  const output = cloneFrame(frame)

  const rowShift = new Int8Array(height)
  let shift = 0
  for (let y = 0; y < height; y += 1) {
    if (y % 7 === 0) shift = Math.round((random() - 0.5) * bleed * 5)
    rowShift[y] = shift
  }

  const bands: { top: number; height: number; strength: number }[] = []
  const bandCount = 1 + Math.round(tracking * 3)
  for (let band = 0; band < bandCount; band += 1)
    bands.push({
      top: Math.floor(random() * height),
      height: 2 + Math.floor(random() * 7),
      strength: 0.3 + random() * 0.5,
    })

  for (let y = 0; y < height; y += 1) {
    const shiftY = rowShift[y]!
    let bandStrength = 0
    for (const band of bands)
      if (y >= band.top && y < band.top + band.height)
        bandStrength = Math.max(bandStrength, band.strength)
    const scan = y % 3 === 0 ? 0.86 : 1
    const greenShift = Math.round(bleed / 2)

    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4
      const redX = Math.min(width - 1, Math.max(0, x + shiftY))
      const greenX = Math.min(width - 1, Math.max(0, x + greenShift))
      const blueX = Math.min(width - 1, Math.max(0, x - shiftY))
      let red = frame.data[(y * width + redX) * 4]!
      let green = frame.data[(y * width + greenX) * 4 + 1]!
      let blue = frame.data[(y * width + blueX) * 4 + 2]!
      red = ((red - 128) * 0.92 + 132) * scan
      green = ((green - 128) * 0.92 + 132) * scan
      blue = ((blue - 128) * 0.92 + 132) * scan
      if (bandStrength > 0) {
        const noise = (random() - 0.5) * 90 * bandStrength
        red += noise
        green += noise * 0.6
        blue += noise * 1.2
      }
      output.data[index] = clampByte(red)
      output.data[index + 1] = clampByte(green)
      output.data[index + 2] = clampByte(blue)
    }
  }
  return output
}
