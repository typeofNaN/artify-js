import { ArtifyError, createFrame, STYLE_CATALOG, type Frame, type StyleName } from '../src'
import { createWorkerRenderer } from '../src/worker'
import './style.css'

const CATEGORY_LABELS: Record<string, string> = {
  paint: '绘画',
  drawing: '素描',
  graphic: '图形',
  photo: '摄影',
  digital: '数字',
}

const ICONS = {
  sparkle:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5 14.6 9.4 21.5 12l-6.9 2.6L12 21.5 9.4 14.6 2.5 12l6.9-2.6L12 2.5Z"/></svg>',
  github:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.05 0 0 .96-.3 3.15 1.18A10.9 10.9 0 0 1 12 6.1c.97 0 1.95.13 2.86.39 2.19-1.48 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>',
  image:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
  download:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 7"/></svg>',
}

const CARD_CLASS =
  'group relative flex min-h-[138px] flex-col overflow-hidden rounded-[13px] border border-line bg-panel px-[18px] py-[17px] text-left transition duration-200 hover:-translate-y-[3px] hover:border-line-strong hover:bg-panel-2 data-[active=true]:border-brand data-[active=true]:bg-[linear-gradient(155deg,rgb(255_122_89_/_13%),rgb(255_122_89_/_2%)_70%)] data-[active=true]:shadow-[0_0_0_1px_rgba(255,122,89,0.35),0_14px_32px_-18px_rgba(255,122,89,0.5)]'

const TAB_CLASS =
  'rounded-[7px] px-[13px] py-[7px] text-xs text-fg-faint transition hover:text-fg-dim data-[active=true]:bg-panel-3 data-[active=true]:text-fg data-[active=true]:shadow-sm'

const FILTER_CLASS =
  'rounded-full border border-line px-[13px] py-[7px] text-[11px] text-fg-dim transition hover:border-line-strong hover:text-fg data-[active=true]:border-fg data-[active=true]:bg-fg data-[active=true]:font-semibold data-[active=true]:text-ink'

const QUICK_CHIP_CLASS =
  'shrink-0 whitespace-nowrap rounded-full border border-line bg-panel px-[11px] py-[6px] text-[11px] text-fg-dim transition hover:border-line-strong hover:text-fg data-[active=true]:border-brand data-[active=true]:bg-brand/10 data-[active=true]:font-medium data-[active=true]:text-brand'

const app = document.querySelector<HTMLElement>('#app')!
app.innerHTML = `
<div class="mx-auto max-w-[1440px] px-[18px] pb-10 mobile:px-10 mobile:pb-14">
  <header class="flex h-16 items-center justify-between border-b border-line mobile:h-[74px]">
    <div class="flex items-center gap-[11px]">
      <span class="size-[26px] text-brand drop-shadow-[0_0_12px_rgba(255,122,89,0.45)]">${ICONS.sparkle}</span>
      <span class="font-mono text-[15px] font-semibold tracking-[0.14em]">ARTIFY<span class="text-brand">.</span>JS</span>
    </div>
    <div class="flex items-center gap-4">
      <span class="inline-flex items-center gap-2 rounded-full border border-line px-3 py-[7px] text-[11px] text-fg-dim">
        <span class="size-[13px] text-mint">${ICONS.lock}</span>
        <span class="hidden mobile:inline">本地处理 · 图片不上传</span>
      </span>
      <a class="size-[34px] rounded-[9px] border border-line p-2 text-fg-dim transition hover:border-line-strong hover:bg-panel-2 hover:text-fg" href="https://github.com/typeofNaN/artify-js" target="_blank" rel="noopener noreferrer" title="在 GitHub 上查看">${ICONS.github}</a>
    </div>
  </header>

  <section class="flex flex-col items-start gap-8 pb-10 pt-11 mobile:flex-row mobile:items-end mobile:justify-between mobile:gap-12 mobile:pb-[54px] mobile:pt-[66px]">
    <div class="max-w-[760px]">
      <div class="flex items-center gap-[10px] font-mono text-[11px] font-medium tracking-[0.2em] text-brand">
        <span class="h-px w-[26px] bg-brand"></span> LOCAL IMAGE STUDIO
      </div>
      <h1 class="my-5 text-[clamp(40px,5.2vw,74px)] font-semibold leading-[1.06] tracking-[-0.055em]">
        把照片，<br /><em class="bg-linear-to-r from-brand-soft via-brand to-[#c792ea] bg-clip-text text-transparent">变成一幅作品。</em>
      </h1>
      <p class="m-0 text-[clamp(14px,1.25vw,17px)] leading-[1.8] text-fg-dim">
        ${STYLE_CATALOG.length} 种本地艺术风格，从油画到低多边形。<br class="hidden mobile:block" />图片始终留在你的设备里，无需 AI，也没有按次费用。
      </p>
    </div>
    <div class="flex shrink-0 gap-8 pb-[6px] mobile:gap-9">
      <div class="flex flex-col gap-2"><strong class="font-mono text-[34px] font-medium leading-none tracking-[-0.05em]">${STYLE_CATALOG.length}</strong><span class="text-[11px] tracking-[0.08em] text-fg-faint">艺术风格</span></div>
      <div class="flex flex-col gap-2"><strong class="font-mono text-[34px] font-medium leading-none tracking-[-0.05em]">0</strong><span class="text-[11px] tracking-[0.08em] text-fg-faint">上传字节</span></div>
      <div class="flex flex-col gap-2"><strong class="font-mono text-[34px] font-medium leading-none tracking-[-0.05em]">∞</strong><span class="text-[11px] tracking-[0.08em] text-fg-faint">生成次数</span></div>
    </div>
  </section>

  <section class="grid grid-cols-1 gap-[18px] wide:grid-cols-[minmax(0,1fr)_340px]">
    <div id="stage" data-view="split" class="group/stage flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-panel mobile:min-h-[560px]">
      <div class="flex h-[58px] shrink-0 items-center justify-between gap-4 border-b border-line px-4">
        <div class="flex gap-[3px] rounded-[10px] border border-line bg-ink p-1" role="tablist" aria-label="画布视图">
          <button data-view="split" data-active="true" class="${TAB_CLASS}" role="tab">并排对比</button>
          <button data-view="source" data-active="false" class="${TAB_CLASS}" role="tab">原图</button>
          <button data-view="result" data-active="false" class="${TAB_CLASS}" role="tab">效果</button>
        </div>
        <span id="stage-hint" class="max-w-[150px] truncate font-mono text-[11px] text-fg-faint mobile:max-w-none">尚未载入图片</span>
      </div>

      <div class="relative flex flex-1 flex-col mobile:flex-row">
        <div data-pane="source" class="canvas-grid relative flex flex-1 items-center justify-center overflow-hidden px-5 pb-5 pt-[34px] group-data-[view=result]/stage:hidden">
          <span class="absolute left-4 top-[14px] inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.06em] text-fg-dim">
            <i class="inline-grid size-[22px] place-items-center rounded-md border border-line-strong text-[10px] not-italic">01</i> 原图
          </span>
          <canvas id="source" class="block h-auto max-h-full w-auto max-w-full rounded shadow-[0_20px_60px_-24px_rgba(0,0,0,0.9)]"></canvas>
        </div>
        <div class="hidden w-px shrink-0 bg-line mobile:block mobile:group-data-[view=source]/stage:hidden mobile:group-data-[view=result]/stage:hidden"></div>
        <div data-pane="result" class="canvas-grid relative flex flex-1 items-center justify-center overflow-hidden px-5 pb-5 pt-[34px] group-data-[view=source]/stage:hidden">
          <span class="absolute left-4 top-[14px] inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.06em] text-fg-dim">
            <i class="inline-grid size-[22px] place-items-center rounded-md border border-brand/50 bg-brand/10 text-[10px] not-italic text-brand">02</i> 艺术效果
          </span>
          <canvas id="result" class="block h-auto max-h-full w-auto max-w-full rounded shadow-[0_20px_60px_-24px_rgba(0,0,0,0.9)]"></canvas>
          <div id="loading" data-busy="false" class="pointer-events-none absolute inset-0 z-10 hidden flex-col items-center justify-center gap-[14px] bg-ink/70 backdrop-blur-[3px] data-[busy=true]:flex">
            <span class="size-[38px] animate-spin rounded-full border-[3px] border-line-strong border-t-brand"></span>
            <span id="loading-text" class="font-mono text-[11px] tracking-[0.04em] text-fg-dim">正在渲染…</span>
          </div>
        </div>

        <div id="empty" class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-panel before:absolute before:inset-[22px] before:rounded-xl before:border before:border-dashed before:border-line-strong before:content-[''] before:transition-colors [body[data-dragging=true]_&]:before:border-brand">
          <span class="mb-[6px] size-11 rounded-xl border border-line-strong p-[10px] text-brand">${ICONS.image}</span>
          <b class="text-[17px] font-semibold">把图片拖到这里</b>
          <span class="-mt-[6px] text-xs text-fg-faint">或者点击下方按钮，从设备中选择一张</span>
          <button id="empty-cta" class="relative z-10 mt-[10px] inline-flex items-center gap-[7px] rounded-[9px] border border-line-strong bg-panel-2 px-4 py-[10px] text-xs transition hover:-translate-y-px hover:border-brand hover:bg-panel-3">
            选择图片 <span class="size-[13px] text-brand">${ICONS.sparkle}</span>
          </button>
        </div>
      </div>

      <div class="shrink-0 border-t border-line bg-ink/40 px-3 py-[11px] mobile:px-4">
        <div class="mb-[9px] flex items-center justify-between gap-3">
          <span class="inline-flex items-center gap-[6px] font-mono text-[10px] uppercase tracking-[0.14em] text-fg-faint">
            <span class="size-[12px] text-brand">${ICONS.sparkle}</span> 快速切换风格
          </span>
          <span id="quick-current" class="truncate font-mono text-[10px] text-brand"></span>
        </div>
        <div id="quick-styles" class="quick-scroll flex gap-[6px] overflow-x-auto pb-[3px]"></div>
      </div>
    </div>

    <aside class="flex flex-col gap-[26px] overflow-hidden rounded-2xl border border-line bg-panel p-[22px]">
      <div class="min-w-0">
        <div class="mb-[14px] flex items-center gap-[9px] font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-fg-faint"><i class="not-italic text-brand">01</i> 输入图片</div>
        <label class="flex cursor-pointer items-center gap-[13px] rounded-[11px] border border-dashed border-line-strong p-[15px] transition hover:border-brand hover:bg-brand/5">
          <input id="file" type="file" accept="image/*" class="hidden" />
          <span class="size-[34px] shrink-0 rounded-[9px] border border-line-strong p-2 text-brand">${ICONS.image}</span>
          <span class="flex min-w-0 flex-col gap-1"><b class="text-[13px] font-semibold">选择图片</b><small class="text-[10px] text-fg-faint">点击或拖放 · JPG / PNG / WebP</small></span>
        </label>
        <div id="file-chip" hidden class="mt-[10px] flex items-center gap-2 rounded-lg bg-ink px-[11px] py-2 font-mono text-[10px] leading-relaxed text-fg-dim">
          <span class="size-[6px] shrink-0 rounded-full bg-mint"></span><span id="file-name" class="truncate"></span>
        </div>
      </div>

      <div class="min-w-0">
        <div class="mb-[14px] flex items-center gap-[9px] font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-fg-faint"><i class="not-italic text-brand">02</i> 效果强度</div>
        <div class="mb-[13px] flex items-center justify-between text-xs text-fg-dim"><label for="intensity">强度</label><output id="amount" class="font-mono font-medium text-brand">100%</output></div>
        <input
          id="intensity"
          type="range"
          min="0"
          max="1"
          value="1"
          step="0.05"
          class="block h-1 w-full cursor-pointer appearance-none rounded-sm bg-[linear-gradient(to_right,var(--color-brand)_0%,var(--color-brand)_var(--fill,100%),var(--color-panel-3)_var(--fill,100%),var(--color-panel-3)_100%)] [&::-moz-range-thumb]:size-[15px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-brand [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:size-[15px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-brand [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_0_0_4px_rgba(255,122,89,0.15)]"
        />
        <div class="mt-[10px] flex justify-between font-mono text-[10px] text-fg-faint"><span>原图</span><span>均衡</span><span>强烈</span></div>
      </div>

      <div class="min-w-0">
        <div class="mb-[14px] flex items-center gap-[9px] font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-fg-faint"><i class="not-italic text-brand">03</i> 导出结果</div>
        <button id="download" disabled class="flex w-full items-center justify-center gap-[9px] rounded-[10px] bg-linear-to-br from-[#ff9a70] to-[#ff6b57] py-[13px] text-[13px] font-bold text-[#1c0d08] transition enabled:hover:-translate-y-px enabled:hover:brightness-110 enabled:hover:shadow-[0_10px_24px_-10px_rgba(255,122,89,0.6)] disabled:cursor-not-allowed disabled:bg-none disabled:bg-panel-3 disabled:text-fg-faint">
          <span class="size-4">${ICONS.download}</span><span>下载 PNG</span>
        </button>
        <p id="status" data-busy="false" class="group/status mt-3 flex items-start gap-2 font-mono text-[10px] leading-[1.5] text-fg-faint">
          <span class="mt-1 size-[6px] shrink-0 rounded-full bg-mint shadow-[0_0_0_3px_rgba(94,234,212,0.12)] group-data-[busy=true]/status:animate-pulse group-data-[busy=true]/status:bg-brand group-data-[busy=true]/status:shadow-[0_0_0_3px_rgba(255,122,89,0.14)]"></span>
          <span id="status-text">所有处理都在浏览器中完成</span>
        </p>
      </div>

      <div class="mt-auto flex items-center gap-2 border-t border-line pt-[18px] text-[10px] text-fg-faint">
        <span class="size-[13px] shrink-0 text-mint">${ICONS.lock}</span><span>隐私优先 · 零上传 · 结果可复现</span>
      </div>
    </aside>
  </section>

  <section class="mt-[76px]">
    <div class="mb-6 flex flex-col items-start gap-6 mobile:flex-row mobile:items-end mobile:justify-between mobile:gap-6">
      <div>
        <div class="flex items-center gap-[10px] font-mono text-[11px] font-medium tracking-[0.2em] text-brand"><span class="h-px w-[26px] bg-brand"></span> STYLE LIBRARY</div>
        <h2 class="m-0 mt-[14px] text-[32px] font-semibold tracking-[-0.04em]">艺术风格</h2>
      </div>
      <div class="flex flex-wrap items-center justify-start gap-[18px] mobile:justify-end">
        <span class="whitespace-nowrap font-mono text-[11px] text-fg-faint"><b class="font-medium text-brand">${STYLE_CATALOG.length}</b> presets</span>
        <div id="filters" class="flex flex-wrap gap-[6px]">
          <button data-cat="all" data-active="true" class="${FILTER_CLASS}">全部</button>
          <button data-cat="paint" data-active="false" class="${FILTER_CLASS}">绘画</button>
          <button data-cat="drawing" data-active="false" class="${FILTER_CLASS}">素描</button>
          <button data-cat="graphic" data-active="false" class="${FILTER_CLASS}">图形</button>
          <button data-cat="photo" data-active="false" class="${FILTER_CLASS}">摄影</button>
          <button data-cat="digital" data-active="false" class="${FILTER_CLASS}">数字</button>
        </div>
      </div>
    </div>
    <div id="styles" class="grid grid-cols-2 gap-[9px] mobile:grid-cols-[repeat(auto-fill,minmax(218px,1fr))] mobile:gap-3"></div>
  </section>

  <footer class="mt-[76px] flex flex-col items-start gap-4 border-t border-line pt-[22px] font-mono text-[10px] tracking-[0.14em] text-fg-faint mobile:flex-row mobile:items-center mobile:justify-between">
    <span>ARTIFY JS · CANVAS 2D · PRIVATE BY DESIGN</span><span>MIT LICENSE © 2026</span>
  </footer>
</div>`

const stage = document.querySelector<HTMLElement>('#stage')!
const sourceCanvas = document.querySelector<HTMLCanvasElement>('#source')!
const resultCanvas = document.querySelector<HTMLCanvasElement>('#result')!
const file = document.querySelector<HTMLInputElement>('#file')!
const intensity = document.querySelector<HTMLInputElement>('#intensity')!
const amount = document.querySelector<HTMLOutputElement>('#amount')!
const status = document.querySelector<HTMLElement>('#status')!
const statusText = document.querySelector<HTMLElement>('#status-text')!
const stageHint = document.querySelector<HTMLElement>('#stage-hint')!
const fileName = document.querySelector<HTMLElement>('#file-name')!
const fileChip = document.querySelector<HTMLElement>('#file-chip')!
const download = document.querySelector<HTMLButtonElement>('#download')!
const styles = document.querySelector<HTMLElement>('#styles')!
const filters = document.querySelector<HTMLElement>('#filters')!
const quickStyles = document.querySelector<HTMLElement>('#quick-styles')!
const quickCurrent = document.querySelector<HTMLElement>('#quick-current')!
const loading = document.querySelector<HTMLElement>('#loading')!
const loadingText = document.querySelector<HTMLElement>('#loading-text')!

// 原图只解码一次并复用；Worker 常驻避免每次切换风格都重建。
let sourceFrame: Frame | undefined
let selected: StyleName = 'oil-paint'
let rendered: HTMLCanvasElement | undefined
let renderToken = 0
let running = false
let pending = false
const renderer = createWorkerRenderer()

const styleButtons: HTMLButtonElement[] = []
const quickButtons: HTMLButtonElement[] = []

/** 让选中的快捷 chip 保持在可见区域，避免从底部库切换后看不到高亮。 */
function revealChip(chip: HTMLButtonElement) {
  const box = quickStyles.getBoundingClientRect()
  const item = chip.getBoundingClientRect()
  if (item.left < box.left)
    quickStyles.scrollBy({ left: item.left - box.left - 8, behavior: 'smooth' })
  else if (item.right > box.right)
    quickStyles.scrollBy({ left: item.right - box.right + 8, behavior: 'smooth' })
}

/** 统一的风格选择入口：两处选择器状态同步；从底部风格库选择后滚回工作台。 */
function selectStyle(name: StyleName, scrollBack = false) {
  selected = name
  const label = STYLE_CATALOG.find((s) => s.name === name)?.label ?? name
  for (const button of [...styleButtons, ...quickButtons])
    button.dataset.active = String(button.dataset.style === name)
  const chip = quickButtons.find((b) => b.dataset.style === name)
  if (chip) revealChip(chip)
  if (scrollBack) stage.scrollIntoView({ behavior: 'smooth', block: 'start' })
  syncStyleLabels()
  if (sourceFrame) statusText.textContent = `准备渲染 ${label}…`
  scheduleRender()
}

for (const [index, style] of STYLE_CATALOG.entries()) {
  const button = document.createElement('button')
  button.className = CARD_CLASS
  button.dataset.category = style.category
  button.dataset.style = style.name
  button.dataset.active = String(style.name === selected)
  button.innerHTML = `
    <span class="mb-[18px] flex items-center justify-between">
      <span class="inline-flex items-center gap-[7px] font-mono text-[10px] text-fg-faint">
        <i data-cat="${style.category}" class="size-[6px] rounded-full data-[cat=paint]:bg-[#ff8a65] data-[cat=drawing]:bg-[#9aa7b8] data-[cat=graphic]:bg-[#c792ea] data-[cat=photo]:bg-[#5eead4] data-[cat=digital]:bg-[#60a5fa]"></i>${CATEGORY_LABELS[style.category] ?? style.category}
      </span>
      <span class="font-mono text-[10px] opacity-70">${String(index + 1).padStart(2, '0')}</span>
    </span>
    <b class="text-base font-semibold tracking-[-0.01em]">${style.label}</b>
    <small class="mt-[7px] block text-[11px] leading-[1.6] text-fg-faint">${style.description}</small>
    <span class="absolute right-[14px] top-[14px] size-[18px] scale-60 rounded-full bg-brand p-[3px] text-[#1c0d08] opacity-0 transition duration-200 group-data-[active=true]:scale-100 group-data-[active=true]:opacity-100">${ICONS.check}</span>`
  button.onclick = () => selectStyle(style.name, true)
  styleButtons.push(button)
  styles.append(button)

  const chip = document.createElement('button')
  chip.className = QUICK_CHIP_CLASS
  chip.dataset.style = style.name
  chip.dataset.active = String(style.name === selected)
  chip.textContent = style.label
  chip.onclick = () => selectStyle(style.name)
  quickButtons.push(chip)
  quickStyles.append(chip)
}

const filterButtons = filters.querySelectorAll<HTMLButtonElement>('button')
filterButtons.forEach((button) => {
  button.onclick = () => {
    const category = button.dataset.cat ?? 'all'
    filterButtons.forEach((item) => (item.dataset.active = String(item === button)))
    styles.querySelectorAll<HTMLElement>('button').forEach((card) => {
      card.hidden = category !== 'all' && card.dataset.category !== category
    })
  }
})

const viewButtons = stage.querySelectorAll<HTMLButtonElement>('[data-view]')
viewButtons.forEach((button) => {
  button.onclick = () => {
    const view = button.dataset.view
    if (!view) return
    stage.dataset.view = view
    viewButtons.forEach((item) => (item.dataset.active = String(item === button)))
  }
})

function syncAmount() {
  const value = Number(intensity.value)
  const percent = Math.round(value * 100)
  amount.value = `${percent}%`
  intensity.style.setProperty('--fill', `${percent}%`)
}
intensity.oninput = syncAmount
syncAmount()

/** 同步画布工具条与快速条上的当前风格标签，切换风格后无需回到页底确认。 */
function syncStyleLabels() {
  const label = STYLE_CATALOG.find((s) => s.name === selected)?.label ?? selected
  quickCurrent.textContent = label
  stageHint.textContent = sourceFrame
    ? `${label} · ${sourceFrame.width} × ${sourceFrame.height}`
    : '尚未载入图片'
}
syncStyleLabels()

async function load(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const image = new Image()
  image.onload = () => {
    URL.revokeObjectURL(url)
    draw(sourceCanvas, image)
    const context = sourceCanvas.getContext('2d')!
    sourceFrame = createFrame(
      sourceCanvas.width,
      sourceCanvas.height,
      new Uint8ClampedArray(
        context.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height).data,
      ),
    )
    document.querySelector('#empty')?.remove()
    syncStyleLabels()
    scheduleRender()
  }
  image.src = url
}
function draw(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const width = image.naturalWidth,
    height = image.naturalHeight
  const scale = Math.min(1, 1200 / Math.max(width, height))
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
}

/**
 * 请求渲染：风格切换时若上一张仍在处理，终止 Worker 并把「待渲染」交给循环，
 * 让慢风格（如水彩）不再拖住后续切换。
 */
function scheduleRender() {
  if (!sourceFrame) return
  if (running) {
    pending = true
    renderToken += 1
    renderer.terminate()
    return
  }
  void renderLoop()
}

async function renderLoop() {
  if (!sourceFrame) return
  running = true
  try {
    do {
      pending = false
      const token = ++renderToken
      const label = STYLE_CATALOG.find((s) => s.name === selected)?.label ?? selected
      status.dataset.busy = 'true'
      statusText.textContent = `正在渲染 ${label}…`
      loadingText.textContent = `正在渲染 ${label}…`
      loading.dataset.busy = 'true'
      const started = performance.now()
      try {
        const output = await renderer.render(sourceFrame, {
          style: selected,
          intensity: Number(intensity.value),
          seed: 42,
        })
        if (token !== renderToken) continue
        resultCanvas.width = output.width
        resultCanvas.height = output.height
        resultCanvas
          .getContext('2d')!
          .putImageData(
            new ImageData(new Uint8ClampedArray(output.data), output.width, output.height),
            0,
            0,
          )
        rendered = resultCanvas
        download.disabled = false
        status.dataset.busy = 'false'
        statusText.textContent = `完成 · ${Math.round(performance.now() - started)} ms · ${output.width} × ${output.height}`
      } catch (error) {
        // 被 terminate 打断是预期行为，交给循环用最新参数重渲染。
        if (!(error instanceof ArtifyError && error.code === 'ABORTED')) {
          status.dataset.busy = 'false'
          statusText.textContent = `渲染失败：${error instanceof Error ? error.message : String(error)}`
        }
      }
    } while (pending)
  } finally {
    loading.dataset.busy = 'false'
    running = false
  }
}
file.onchange = () => {
  const selectedFile = file.files?.[0]
  if (!selectedFile) return
  fileName.textContent = selectedFile.name
  fileChip.hidden = false
  void load(selectedFile)
}
document.querySelector<HTMLButtonElement>('#empty-cta')!.onclick = () => file.click()
intensity.onchange = () => scheduleRender()
download.onclick = () =>
  rendered?.toBlob((blob) => {
    if (!blob) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `artify-${selected}.png`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  })

document.addEventListener('dragenter', (event) => {
  event.preventDefault()
  document.body.dataset.dragging = 'true'
})
document.addEventListener('dragleave', (event) => {
  if (!event.relatedTarget) delete document.body.dataset.dragging
})
document.addEventListener('dragover', (event) => event.preventDefault())
document.addEventListener('drop', (event) => {
  event.preventDefault()
  delete document.body.dataset.dragging
  const dropped = event.dataTransfer?.files[0]
  if (dropped?.type.startsWith('image/')) {
    fileName.textContent = dropped.name
    fileChip.hidden = false
    void load(dropped)
  }
})
