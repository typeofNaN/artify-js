import { artify, STYLE_CATALOG, type StyleName } from '../src'
import './style.css'

const CATEGORY_LABELS: Record<string, string> = {
  paint: '绘画',
  drawing: '素描',
  graphic: '图形',
  photo: '摄影',
  digital: '数字',
}

const ICONS = {
  sparkle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5 14.6 9.4 21.5 12l-6.9 2.6L12 21.5 9.4 14.6 2.5 12l6.9-2.6L12 2.5Z"/></svg>`,
  github:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.05 0 0 .96-.3 3.15 1.18A10.9 10.9 0 0 1 12 6.1c.97 0 1.95.13 2.86.39 2.19-1.48 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>',
  image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 7"/></svg>`,
}

const app = document.querySelector<HTMLElement>('#app')!
app.innerHTML = `
<div class="app-shell">
  <header class="topbar">
    <div class="brand">
      <span class="brand-mark">${ICONS.sparkle}</span>
      <span class="brand-name">ARTIFY<span class="brand-dot">.</span>JS</span>
    </div>
    <div class="topbar-right">
      <span class="privacy-badge">${ICONS.lock}<span>本地处理 · 图片不上传</span></span>
      <a class="github-link" href="https://github.com/typeofNaN/artify-js" target="_blank" rel="noopener noreferrer" title="在 GitHub 上查看">${ICONS.github}</a>
    </div>
  </header>

  <section class="hero">
    <div class="hero-copy">
      <div class="eyebrow"><span class="eyebrow-line"></span> LOCAL IMAGE STUDIO</div>
      <h1>把照片，<br><em>变成一幅作品。</em></h1>
      <p>${STYLE_CATALOG.length} 种本地艺术风格，从油画到低多边形。<br class="wide-only">图片始终留在你的设备里，无需 AI，也没有按次费用。</p>
    </div>
    <div class="hero-stats">
      <div class="stat"><strong>${STYLE_CATALOG.length}</strong><span>艺术风格</span></div>
      <div class="stat"><strong>0</strong><span>上传字节</span></div>
      <div class="stat"><strong>∞</strong><span>生成次数</span></div>
    </div>
  </section>

  <section class="studio">
    <div class="stage" id="stage" data-view="split">
      <div class="stage-head">
        <div class="view-tabs" role="tablist" aria-label="画布视图">
          <button data-view="split" class="active" role="tab">并排对比</button>
          <button data-view="source" role="tab">原图</button>
          <button data-view="result" role="tab">效果</button>
        </div>
        <span class="stage-hint" id="stage-hint">尚未载入图片</span>
      </div>
      <div class="stage-body">
        <div class="canvas-frame" data-pane="source">
          <span class="pane-label"><i>01</i> 原图</span>
          <canvas id="source"></canvas>
        </div>
        <div class="pane-divider"></div>
        <div class="canvas-frame" data-pane="result">
          <span class="pane-label"><i class="accent">02</i> 艺术效果</span>
          <canvas id="result"></canvas>
        </div>
        <div class="empty" id="empty">
          <span class="empty-icon">${ICONS.image}</span>
          <b>把图片拖到这里</b>
          <span class="empty-sub">或者点击下方按钮，从设备中选择一张</span>
          <button class="empty-cta" id="empty-cta">选择图片 ${ICONS.sparkle}</button>
        </div>
      </div>
    </div>

    <aside class="panel">
      <div class="panel-section">
        <div class="panel-title"><i>01</i> 输入图片</div>
        <label class="upload-zone" id="upload-zone">
          <input id="file" type="file" accept="image/*">
          <span class="upload-icon">${ICONS.image}</span>
          <span class="upload-copy"><b>选择图片</b><small>点击或拖放 · JPG / PNG / WebP</small></span>
        </label>
        <div class="file-chip" id="file-chip" hidden><span class="file-dot"></span><span id="file-name"></span></div>
      </div>

      <div class="panel-section">
        <div class="panel-title"><i>02</i> 效果强度</div>
        <div class="control-row"><label for="intensity">强度</label><output id="amount">100%</output></div>
        <input id="intensity" class="slider" type="range" min="0" max="1" value="1" step="0.05">
        <div class="slider-ticks"><span>原图</span><span>均衡</span><span>强烈</span></div>
      </div>

      <div class="panel-section">
        <div class="panel-title"><i>03</i> 导出结果</div>
        <button id="download" class="download-btn" disabled>${ICONS.download}<span>下载 PNG</span></button>
        <p class="status" id="status"><span class="status-dot"></span><span id="status-text">所有处理都在浏览器中完成</span></p>
      </div>

      <div class="panel-note">${ICONS.lock}<span>隐私优先 · 零上传 · 结果可复现</span></div>
    </aside>
  </section>

  <section class="gallery">
    <div class="gallery-head">
      <div>
        <div class="eyebrow"><span class="eyebrow-line"></span> STYLE LIBRARY</div>
        <h2>艺术风格</h2>
      </div>
      <div class="gallery-tools">
        <span class="style-count"><b>${STYLE_CATALOG.length}</b> presets</span>
        <div class="filters" id="filters">
          <button data-cat="all" class="active">全部</button>
          <button data-cat="paint">绘画</button>
          <button data-cat="drawing">素描</button>
          <button data-cat="graphic">图形</button>
          <button data-cat="photo">摄影</button>
          <button data-cat="digital">数字</button>
        </div>
      </div>
    </div>
    <div class="styles" id="styles"></div>
  </section>

  <footer class="footer">
    <span>ARTIFY JS · CANVAS 2D · PRIVATE BY DESIGN</span>
    <span>MIT LICENSE © 2026</span>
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

let current: HTMLImageElement | undefined
let selected: StyleName = 'oil-paint'
let rendered: HTMLCanvasElement | undefined
let renderToken = 0

for (const [index, style] of STYLE_CATALOG.entries()) {
  const button = document.createElement('button')
  button.className = 'style-card' + (style.name === selected ? ' active' : '')
  button.dataset.category = style.category
  button.innerHTML = `
    <span class="card-top">
      <span class="cat-name"><i data-cat="${style.category}"></i>${CATEGORY_LABELS[style.category] ?? style.category}</span>
      <span class="card-index">${String(index + 1).padStart(2, '0')}</span>
    </span>
    <b>${style.label}</b>
    <small>${style.description}</small>
    <span class="card-check">${ICONS.check}</span>`
  button.onclick = () => {
    selected = style.name
    styles.querySelector('.active')?.classList.remove('active')
    button.classList.add('active')
    if (current) statusText.textContent = `准备渲染 ${style.label}…`
    void render()
  }
  styles.append(button)
}

const filterButtons = filters.querySelectorAll<HTMLButtonElement>('button')
filterButtons.forEach((button) => {
  button.onclick = () => {
    const category = button.dataset.cat ?? 'all'
    filterButtons.forEach((item) => item.classList.toggle('active', item === button))
    styles.querySelectorAll<HTMLElement>('.style-card').forEach((card) => {
      card.hidden = category !== 'all' && card.dataset.category !== category
    })
  }
})

const viewButtons = stage.querySelectorAll<HTMLButtonElement>('.view-tabs button')
viewButtons.forEach((button) => {
  button.onclick = () => {
    const view = button.dataset.view
    if (!view) return
    stage.dataset.view = view
    viewButtons.forEach((item) => item.classList.toggle('active', item === button))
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

async function load(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const image = new Image()
  image.onload = () => {
    URL.revokeObjectURL(url)
    current = image
    draw(sourceCanvas, image)
    document.querySelector('#empty')?.remove()
    stageHint.textContent = `${image.naturalWidth} × ${image.naturalHeight}`
    void render()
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
async function render() {
  if (!current) return
  const token = ++renderToken
  const label = STYLE_CATALOG.find((s) => s.name === selected)?.label ?? selected
  status.classList.add('busy')
  statusText.textContent = `正在渲染 ${label}…`
  const started = performance.now()
  const output = await artify(current, {
    style: selected,
    intensity: Number(intensity.value),
    seed: 42,
    maxDimension: 1200,
  })
  if (token !== renderToken) return
  resultCanvas.width = output.width
  resultCanvas.height = output.height
  const pixels = new Uint8ClampedArray(output.frame.data)
  resultCanvas
    .getContext('2d')!
    .putImageData(new ImageData(pixels, output.width, output.height), 0, 0)
  rendered = resultCanvas
  download.disabled = false
  status.classList.remove('busy')
  statusText.textContent = `完成 · ${Math.round(performance.now() - started)} ms · ${output.width} × ${output.height}`
}
file.onchange = () => {
  const selectedFile = file.files?.[0]
  if (!selectedFile) return
  fileName.textContent = selectedFile.name
  fileChip.hidden = false
  void load(selectedFile)
}
document.querySelector<HTMLButtonElement>('#empty-cta')!.onclick = () => file.click()
intensity.onchange = () => void render()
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
  document.body.classList.add('dragging')
})
document.addEventListener('dragleave', (event) => {
  if (!event.relatedTarget) document.body.classList.remove('dragging')
})
document.addEventListener('dragover', (event) => event.preventDefault())
document.addEventListener('drop', (event) => {
  event.preventDefault()
  document.body.classList.remove('dragging')
  const dropped = event.dataTransfer?.files[0]
  if (dropped?.type.startsWith('image/')) {
    fileName.textContent = dropped.name
    fileChip.hidden = false
    void load(dropped)
  }
})
