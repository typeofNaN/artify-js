import { cloneFrame, type Frame } from '../core/frame'
import { clampByte } from '../core/math'
import { boxBlur } from '../filters/blur'
import { sobel } from '../filters/sobel'

/**
 * 将照片转换为带纸白和石墨边线的铅笔素描。
 *
 * 算法先执行灰度反相与颜色减淡，再叠加 Sobel 轮廓，
 * 相比单纯边缘检测能保留柔和的明暗层次。
 */
export function pencilSketch(frame: Frame, radius = 4): Frame {
  const gray = cloneFrame(frame)
  for (let index = 0; index < gray.data.length; index += 4) {
    const value =
      frame.data[index]! * 0.299 + frame.data[index + 1]! * 0.587 + frame.data[index + 2]! * 0.114
    gray.data[index] = gray.data[index + 1] = gray.data[index + 2] = value
  }
  const inverted = cloneFrame(gray)
  for (let index = 0; index < inverted.data.length; index += 4)
    inverted.data[index] =
      inverted.data[index + 1] =
      inverted.data[index + 2] =
        255 - gray.data[index]!
  const softened = boxBlur(inverted, radius)
  const edges = sobel(gray, 0.95, true)
  // sobel(invert=true) 是白底黑线；取 3×3 邻域最小值把细碎边缘连成连续笔迹。
  const thickened = cloneFrame(edges)
  for (let y = 0; y < frame.height; y += 1)
    for (let x = 0; x < frame.width; x += 1) {
      let darkest = 255
      for (let oy = -1; oy <= 1; oy += 1)
        for (let ox = -1; ox <= 1; ox += 1) {
          const sx = Math.min(frame.width - 1, Math.max(0, x + ox)),
            sy = Math.min(frame.height - 1, Math.max(0, y + oy))
          darkest = Math.min(darkest, edges.data[(sy * frame.width + sx) * 4]!)
        }
      thickened.data[(y * frame.width + x) * 4] =
        thickened.data[(y * frame.width + x) * 4 + 1] =
        thickened.data[(y * frame.width + x) * 4 + 2] =
          darkest
    }
  const output = cloneFrame(gray)
  for (let index = 0; index < output.data.length; index += 4) {
    const dodge = Math.min(
      255,
      (gray.data[index]! * 255) / Math.max(1, 255 - softened.data[index]!),
    )
    const line = dodge * 0.58 + thickened.data[index]! * 0.42
    // 拉开纸白与石墨的对比，避免整幅图灰蒙蒙。
    const value = clampByte((line - 100) * 1.35 + 100)
    output.data[index] = output.data[index + 1] = output.data[index + 2] = value
  }
  return output
}

/**
 * 根据像素明度叠加两组交叉铅笔排线。
 * 暗部排线更密，亮部保留更多纸张质感。
 */
export function crossHatch(frame: Frame, seed = 0, amount = 0.3): Frame {
  const output = cloneFrame(frame)
  const phase = Math.abs(Math.round(seed)) % 7
  for (let y = 0; y < frame.height; y += 1)
    for (let x = 0; x < frame.width; x += 1) {
      const index = (y * frame.width + x) * 4
      const luminance =
        (frame.data[index]! * 0.299 +
          frame.data[index + 1]! * 0.587 +
          frame.data[index + 2]! * 0.114) /
        255
      const first = (x + y + phase) % 6 < 2
      const second = (x - y + phase + 70) % 9 < 2
      const ink =
        (first && luminance < 0.82) || (second && luminance < 0.58) ? (1 - luminance) * amount : 0
      for (let channel = 0; channel < 3; channel += 1)
        output.data[index + channel] = clampByte(frame.data[index + channel]! * (1 - ink))
    }
  return output
}
