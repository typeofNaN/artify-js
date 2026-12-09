import { mapPalette } from '../color/palette'
import { fragmented, grain } from '../effects/basic'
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
import { boxBlur } from '../filters/blur'
import { adjustColor } from '../filters/color'
import { posterize } from '../filters/posterize'
import { sobel } from '../filters/sobel'
import { registerFilter } from './registry'
import { ArtifyError } from '../core/errors'

function numberOption(value: unknown, fallback: number, name: string): number {
  const number = value === undefined ? fallback : Number(value)
  if (!Number.isFinite(number)) throw new ArtifyError('INVALID_OPTION', `${name} must be finite`)
  return number
}

registerFilter('soften', (frame, options) =>
  boxBlur(frame, numberOption(options.radius, 1, 'radius')),
)
registerFilter('posterize', (frame, options) =>
  posterize(frame, numberOption(options.levels, 6, 'levels')),
)
registerFilter('color', (frame, options) => adjustColor(frame, options))
registerFilter('grain', (frame, options, context) =>
  grain(frame, numberOption(options.amount, 0.2, 'amount'), context.seed),
)
registerFilter('outline', (frame, options) =>
  sobel(frame, numberOption(options.strength, 1, 'strength'), Boolean(options.invert ?? true)),
)
registerFilter('fragment-edge', (frame, options, context) =>
  fragmented(frame, numberOption(options.amount, 0.7, 'amount'), context.seed),
)
registerFilter('palette', (frame, options) =>
  mapPalette(
    frame,
    (options.colors as readonly string[]) ?? ['#fff', '#999', '#555', '#222'],
    options.colorSpace === 'hsl' ? 'hsl' : 'rgb',
  ),
)
registerFilter('low-poly', (frame, options, context) =>
  lowPoly(frame, {
    seed: context.seed,
    ...(options.vertices === undefined
      ? {}
      : { vertexCount: numberOption(options.vertices, 600, 'vertices') }),
    ...(options.edgeBias === undefined
      ? {}
      : { edgeBias: numberOption(options.edgeBias, 0.92, 'edgeBias') }),
  }),
)
registerFilter('woodcut', (frame, options, context) =>
  woodcut(frame, {
    seed: context.seed,
    ...(options.detail === undefined
      ? {}
      : { detail: numberOption(options.detail, 0.6, 'detail') }),
  }),
)
registerFilter('cyanotype', (frame, options, context) =>
  cyanotype(frame, {
    seed: context.seed,
    ...(options.exposure === undefined
      ? {}
      : { exposure: numberOption(options.exposure, 1, 'exposure') }),
  }),
)
registerFilter('topographic', (frame, options) =>
  topographic(frame, {
    ...(options.levels === undefined ? {} : { levels: numberOption(options.levels, 12, 'levels') }),
  }),
)
registerFilter('stained-glass', (frame, options, context) =>
  stainedGlass(frame, {
    seed: context.seed,
    ...(options.cells === undefined ? {} : { cells: numberOption(options.cells, 12, 'cells') }),
  }),
)
registerFilter('risograph', (frame, options, context) =>
  risograph(frame, {
    seed: context.seed,
    ...(options.registration === undefined
      ? {}
      : { registration: numberOption(options.registration, 2, 'registration') }),
    ...(options.screen === undefined ? {} : { screen: numberOption(options.screen, 2, 'screen') }),
  }),
)
registerFilter('vhs', (frame, options, context) =>
  vhs(frame, {
    seed: context.seed,
    ...(options.tracking === undefined
      ? {}
      : { tracking: numberOption(options.tracking, 0.5, 'tracking') }),
    ...(options.bleed === undefined ? {} : { bleed: numberOption(options.bleed, 2, 'bleed') }),
  }),
)
registerFilter('thermal', (frame, options, context) =>
  thermal(frame, {
    seed: context.seed,
    ...(options.noise === undefined ? {} : { noise: numberOption(options.noise, 0.35, 'noise') }),
  }),
)
registerFilter('pointillism', (frame, options, context) =>
  pointillism(frame, {
    seed: context.seed,
    ...(options.density === undefined
      ? {}
      : { density: numberOption(options.density, 6, 'density') }),
    ...(options.size === undefined ? {} : { size: numberOption(options.size, 4, 'size') }),
  }),
)
registerFilter('blueprint', (frame, options, context) =>
  blueprint(frame, {
    seed: context.seed,
    ...(options.grid === undefined ? {} : { grid: numberOption(options.grid, 26, 'grid') }),
  }),
)
