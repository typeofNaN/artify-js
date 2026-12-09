import { clampByte } from '../core/math'
import { bloom, halftone, pixelate } from '../effects/artistic'
import { analogArtifacts } from '../effects/analog'
import { channelShift, fragmented, grain, vignette } from '../effects/basic'
import { crossHatch, pencilSketch } from '../effects/drawing'
import { inkWatercolor, oilPaint, watercolor } from '../effects/painting'
import { cyanotype } from '../effects/cyanotype'
import { lowPoly } from '../effects/lowpoly'
import { stainedGlass } from '../effects/stainedglass'
import { topographic } from '../effects/topographic'
import { woodcut } from '../effects/woodcut'
import { risograph } from '../effects/risograph'
import { vhs } from '../effects/vhs'
import { thermal } from '../effects/thermal'
import { pointillism } from '../effects/pointillism'
import { blueprint } from '../effects/blueprint'
import { preparePigment } from '../effects/pigment'
import { painterlyRender } from '../effects/painterly'
import { ditherPalette, posterizeTone } from '../effects/tones'
import { bilateralFilter } from '../filters/bilateral'
import { adjustColor } from '../filters/color'
import { sobel } from '../filters/sobel'
import type { Frame } from '../core/frame'
import type { StyleDefinition } from '../types'

function multiplyOutline(base: Frame, amount = 0.3, source: Frame = base): Frame {
  const edges = sobel(source, 1, true)
  const output = { ...base, data: new Uint8ClampedArray(base.data) }
  for (let index = 0; index < output.data.length; index += 4)
    for (let channel = 0; channel < 3; channel += 1)
      output.data[index + channel] = clampByte(
        base.data[index + channel]! * (1 - amount) +
          ((base.data[index + channel]! * edges.data[index + channel]!) / 255) * amount,
      )
  return output
}

/** 复古游戏调色板：在 PICO-8 骨架上补齐中间调与中性灰，避免亮部被压成色带。 */
const PIXEL_PALETTE = [
  '#1d2b53',
  '#4a2b1d',
  '#3a5a8c',
  '#7e2553',
  '#b23a48',
  '#008751',
  '#4f9d69',
  '#ab5236',
  '#c97b4a',
  '#e0a86b',
  '#5f574f',
  '#8a8f98',
  '#c2c3c7',
  '#e8e6df',
  '#fff1e8',
  '#29adff',
] as const

/**
 * 内置艺术风格目录。
 *
 * 可直接用于构建风格选择器；每个项目包含稳定的英文标识、中文名称、分类和中文说明。
 */
export const STYLE_CATALOG: readonly StyleDefinition[] = [
  {
    name: 'watercolor',
    label: '自然水彩',
    category: 'paint',
    description: '通透颜料、柔和晕染与细腻纸纹',
    apply: (frame, seed) => watercolor(frame, seed),
  },
  {
    name: 'watercolor-journal',
    label: '水彩手账',
    category: 'paint',
    description: '暖色纸张上的水彩与自然钢笔线稿',
    apply: (frame, seed) =>
      adjustColor(inkWatercolor(frame, seed), { temperature: 0.1, brightness: 3 }),
  },
  {
    name: 'oil-paint',
    label: '经典油画',
    category: 'paint',
    description: '由粗到细重绘的厚重笔触与画布纹理',
    apply: (frame, seed) => oilPaint(frame, seed, 3),
  },
  {
    name: 'fragmented-oil',
    label: '碎边油画',
    category: 'paint',
    description: '油画色块配合干笔破碎边缘',
    apply: (frame, seed) => fragmented(oilPaint(frame, seed, 3), 0.56, seed + 1),
  },
  {
    name: 'impressionism',
    label: '印象派',
    category: 'paint',
    description: '用宽阔笔触重新组织光线与色彩',
    apply: (frame, seed) =>
      painterlyRender(preparePigment(frame, 0.16, 0.18), {
        seed: seed + 9,
        brushSizes: [
          Math.max(12, Math.min(frame.width, frame.height) / 13),
          Math.max(6, Math.min(frame.width, frame.height) / 32),
          Math.max(3, Math.min(frame.width, frame.height) / 75),
        ],
        opacity: 0.94,
        roughness: 11,
        detailThreshold: 26,
      }),
  },
  {
    name: 'ink-wash',
    label: '水墨',
    category: 'drawing',
    description: '柔和灰阶、留白与淡墨层次',
    apply: (frame, seed) =>
      grain(
        adjustColor(bilateralFilter(frame, 2, 34), {
          grayscale: 1,
          contrast: 1.12,
          brightness: 10,
        }),
        0.045,
        seed,
      ),
  },
  {
    name: 'colored-pencil',
    label: '彩色铅笔',
    category: 'drawing',
    description: '保留原色的细腻铅笔纹理和轮廓',
    apply: (frame, seed) =>
      crossHatch(
        multiplyOutline(
          grain(
            adjustColor(bilateralFilter(frame, 1, 22), { saturation: 1.08, brightness: 4 }),
            0.07,
            seed,
          ),
          0.22,
        ),
        seed + 5,
        0.45,
      ),
  },
  {
    name: 'pencil-sketch',
    label: '铅笔素描',
    category: 'drawing',
    description: '纸白背景、石墨层次和清晰线条',
    apply: (frame, seed) => grain(pencilSketch(frame, 4), 0.035, seed),
  },
  {
    name: 'anime',
    label: '动漫',
    category: 'graphic',
    description: '干净色块与克制的深色轮廓',
    apply: (frame, seed) =>
      grain(
        multiplyOutline(posterizeTone(bilateralFilter(frame, 2, 28), 7), 0.3, frame),
        0.012,
        seed,
      ),
  },
  {
    name: 'comic',
    label: '漫画',
    category: 'graphic',
    description: '醒目墨线、印刷网点与鲜明色彩',
    apply: (frame, seed) =>
      grain(
        halftone(
          multiplyOutline(
            posterizeTone(
              adjustColor(bilateralFilter(frame, 2, 30), { saturation: 1.12, contrast: 1.08 }),
              7,
            ),
            0.34,
          ),
          4,
          0.12,
        ),
        0.03,
        seed,
      ),
  },
  {
    name: 'film',
    label: '电影胶片',
    category: 'photo',
    description: '温润高光、细颗粒与自然暗角',
    apply: (frame, seed) =>
      vignette(
        grain(
          adjustColor(frame, { contrast: 1.035, temperature: 0.08, saturation: 0.96 }),
          0.055,
          seed,
        ),
        0.2,
      ),
  },
  {
    name: 'retro',
    label: '复古相纸',
    category: 'photo',
    description: '褪色黑位、暖调相纸与柔和颗粒',
    apply: (frame, seed) =>
      analogArtifacts(
        vignette(
          grain(
            adjustColor(frame, {
              contrast: 0.9,
              brightness: 9,
              temperature: 0.16,
              saturation: 0.86,
            }),
            0.055,
            seed,
          ),
          0.28,
        ),
        seed + 17,
        0.22,
      ),
  },
  {
    name: 'cyberpunk',
    label: '赛博霓虹',
    category: 'digital',
    description: '青紫色调、克制辉光与色差',
    apply: (frame) =>
      channelShift(
        bloom(adjustColor(frame, { contrast: 1.12, saturation: 1.3, temperature: -0.18 }), 0.3),
        0.4,
      ),
  },
  {
    name: 'dreamy',
    label: '柔光梦境',
    category: 'digital',
    description: '粉彩色调、柔焦和高光辉光',
    apply: (frame, seed) =>
      grain(
        bloom(
          adjustColor(bilateralFilter(frame, 1, 28), {
            brightness: -3,
            contrast: 0.95,
            saturation: 0.92,
            temperature: 0.03,
          }),
          0.24,
        ),
        0.02,
        seed,
      ),
  },
  {
    name: 'pixel-art',
    label: '像素艺术',
    category: 'digital',
    description: '复古游戏像素块与紧凑调色板',
    apply: (frame) => {
      const cell = Math.max(2, Math.round(Math.min(frame.width, frame.height) / 56))
      return ditherPalette(pixelate(frame, cell), PIXEL_PALETTE, 16, cell)
    },
  },
  {
    name: 'poster',
    label: '平面海报',
    category: 'graphic',
    description: '高对比色块与现代平面视觉',
    apply: (frame) =>
      posterizeTone(
        adjustColor(bilateralFilter(frame, 2, 34), { contrast: 1.04, saturation: 1.06 }),
        6,
      ),
  },
  {
    name: 'low-poly',
    label: '低多边形',
    category: 'graphic',
    description: '边缘感知三角网格与平面色块',
    apply: (frame, seed) => lowPoly(frame, { seed }),
  },
  {
    name: 'woodcut',
    label: '木刻版画',
    category: 'drawing',
    description: '黑白刻痕与手工刀口木纹',
    apply: (frame, seed) => woodcut(frame, { seed }),
  },
  {
    name: 'cyanotype',
    label: '蓝晒印相',
    category: 'photo',
    description: '普鲁士蓝单色与药液涂抹斑驳',
    apply: (frame, seed) => cyanotype(frame, { seed }),
  },
  {
    name: 'topographic',
    label: '等高线地图',
    category: 'graphic',
    description: '以亮度为海拔的分层测绘地图',
    apply: (frame) => topographic(frame),
  },
  {
    name: 'stained-glass',
    label: '彩绘玻璃',
    category: 'graphic',
    description: '高饱和玻璃块与深色铅条',
    apply: (frame, seed) => stainedGlass(frame, { seed }),
  },
  {
    name: 'risograph',
    label: '双色套印',
    category: 'graphic',
    description: '荧光双色网点与轻微套印错位',
    apply: (frame, seed) => risograph(frame, { seed }),
  },
  {
    name: 'vhs',
    label: '磁带失真',
    category: 'digital',
    description: '行错位色度、扫描线与跟踪噪带',
    apply: (frame, seed) => vhs(frame, { seed }),
  },
  {
    name: 'thermal',
    label: '热成像',
    category: 'digital',
    description: '温度色带映射与传感器噪点',
    apply: (frame, seed) => thermal(frame, { seed }),
  },
  {
    name: 'pointillism',
    label: '点彩派',
    category: 'paint',
    description: '彩色圆点聚集与视觉混合',
    apply: (frame, seed) => pointillism(frame, { seed }),
  },
  {
    name: 'blueprint',
    label: '工程蓝图',
    category: 'graphic',
    description: '蓝底网格与白色测绘轮廓线',
    apply: (frame, seed) => blueprint(frame, { seed }),
  },
]

/** 根据稳定的英文标识查找内置风格。 */
export function getStyle(name: string): StyleDefinition | undefined {
  return STYLE_CATALOG.find((style) => style.name === name)
}
