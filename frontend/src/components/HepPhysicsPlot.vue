<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  buildPhysicsCurveCsv,
  buildPhysicsReproductionPython,
  sampleAxionCouplingCurve,
  sampleCevnsSpectrum,
  sampleColliderSignificanceCurve,
  sampleDmRecoilCurve,
  sampleFoptGwSpectrum,
} from '../utils/hepPlots'
import { formatSci } from '../utils/hepUnits'

const props = defineProps({
  mode: {
    type: String,
    required: true,
    validator: v => ['dm-recoil', 'fopt-gw', 'collider-za', 'cevns-recoil', 'axion-dm'].includes(v),
  },
  params: {
    type: Object,
    default: () => ({}),
  },
  locale: {
    type: String,
    default: 'zh',
  },
  compact: {
    type: Boolean,
    default: false,
  },
})

const isEn = computed(() => props.locale === 'en')
const svgRef = ref(null)
const copiedPy = ref(false)
let copiedPyTimer = null
onBeforeUnmount(() => { if (copiedPyTimer) { clearTimeout(copiedPyTimer); copiedPyTimer = null } })
const hoverInfo = ref(null)

const W = 640
const H = computed(() => (props.compact ? 236 : 292))
const PAD = computed(() => (props.compact ? { l: 54, r: 18, t: 24, b: 36 } : { l: 60, r: 22, t: 28, b: 44 }))
const plotW = computed(() => W - PAD.value.l - PAD.value.r)
const plotH = computed(() => H.value - PAD.value.t - PAD.value.b)

const dmData = computed(() => (props.mode === 'dm-recoil' ? sampleDmRecoilCurve(props.params) : null))
const gwData = computed(() => (props.mode === 'fopt-gw' ? sampleFoptGwSpectrum(props.params) : null))
const colData = computed(() => (props.mode === 'collider-za' ? sampleColliderSignificanceCurve(props.params) : null))
const cevnsData = computed(() => (props.mode === 'cevns-recoil' ? sampleCevnsSpectrum(props.params) : null))
const axionData = computed(() => (props.mode === 'axion-dm' ? sampleAxionCouplingCurve(props.params) : null))

const activeData = computed(() => dmData.value || gwData.value || colData.value || cevnsData.value || axionData.value)

function sx(x, xMin, xMax) {
  const frac = (x - xMin) / Math.max(1e-12, xMax - xMin)
  return PAD.value.l + Math.max(0, Math.min(1, frac)) * plotW.value
}
function sy(y, yMin, yMax) {
  const frac = (y - yMin) / Math.max(1e-12, yMax - yMin)
  return PAD.value.t + (1 - Math.max(0, Math.min(1, frac))) * plotH.value
}

function toPath(points, xMin, xMax, yMin, yMax) {
  if (!points?.length) return ''
  return points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${sx(pt.x, xMin, xMax).toFixed(1)},${sy(pt.y, yMin, yMax).toFixed(1)}`)
    .join(' ')
}

const dmPaths = computed(() => {
  const d = dmData.value
  if (!d) return null
  const curve = toPath(d.points, d.xMin, d.xMax, d.yMin, d.yMax)
  const yCut = sy(d.vMaxKmS, d.yMin, d.yMax)
  let fillPath = ''
  if (d.windowMinKeV !== null && d.windowMaxKeV !== null) {
    const inside = d.points.filter(pt => pt.y <= d.vMaxKmS)
    if (inside.length >= 2) {
      const startX = sx(Math.max(d.xMin, d.windowMinKeV), d.xMin, d.xMax)
      const endX = sx(Math.min(d.xMax, d.windowMaxKeV), d.xMin, d.xMax)
      const seg = inside.map(pt => `L${sx(pt.x, d.xMin, d.xMax).toFixed(1)},${sy(pt.y, d.yMin, d.yMax).toFixed(1)}`).join(' ')
      fillPath = `M${startX.toFixed(1)},${yCut.toFixed(1)} ${seg} L${endX.toFixed(1)},${yCut.toFixed(1)} Z`
    }
  }
  const xTicks = [d.xMin, Math.round(d.xMax * 0.25), Math.round(d.xMax * 0.5), Math.round(d.xMax * 0.75), d.xMax]
  const yTicks = [0, Math.round(d.yMax * 0.25), Math.round(d.yMax * 0.5), Math.round(d.yMax * 0.75), d.yMax]
  return {
    curve,
    fillPath,
    yCut,
    curX: sx(d.currentPoint.x, d.xMin, d.xMax),
    curY: sy(Math.min(d.yMax, d.currentPoint.y), d.yMin, d.yMax),
    xTicks,
    yTicks,
  }
})

const gwPaths = computed(() => {
  const d = gwData.value
  if (!d) return null
  const curve = toPath(d.points, d.xMin, d.xMax, d.yMin, d.yMax)
  const bands = d.bands.map(b => {
    const x1 = sx(Math.log10(b.fMinHz), d.xMin, d.xMax)
    const x2 = sx(Math.log10(b.fMaxHz), d.xMin, d.xMax)
    return { ...b, x1, width: Math.max(4, x2 - x1), cx: (x1 + x2) / 2 }
  })
  const xTicks = [-10, -8, -6, -4, -2, 0, 2, 4]
  const yTicks = [-6, -4, -2, 0]
  return {
    curve,
    bands,
    peakX: sx(d.peakPoint.x, d.xMin, d.xMax),
    peakY: sy(d.peakPoint.y, d.yMin, d.yMax),
    turbX: sx(d.turbPoint.x, d.xMin, d.xMax),
    turbY: sy(d.turbPoint.y, d.yMin, d.yMax),
    xTicks,
    yTicks,
  }
})

const colPaths = computed(() => {
  const d = colData.value
  if (!d) return null
  const statCurve = toPath(d.statPoints, d.xMin, d.xMax, d.yMin, d.yMax)
  const systCurve = toPath(d.systPoints, d.xMin, d.xMax, d.yMin, d.yMax)
  const xTicks = [0, Math.round(d.xMax * 0.25), Math.round(d.xMax * 0.5), Math.round(d.xMax * 0.75), d.xMax]
  const yTicks = [0, 2, 3, 5, d.yMax].filter((v, idx, arr) => v <= d.yMax && arr.indexOf(v) === idx)
  return {
    statCurve,
    systCurve,
    curX: sx(d.currentSyst.x, d.xMin, d.xMax),
    curY: sy(Math.min(d.yMax, d.currentSyst.y), d.yMin, d.yMax),
    thresholds: [
      { z: 2, y: sy(2, d.yMin, d.yMax), color: '#0ea5e9', label: '2σ' },
      { z: 3, y: sy(3, d.yMin, d.yMax), color: '#d97706', label: '3σ' },
      { z: 5, y: sy(5, d.yMin, d.yMax), color: '#dc2626', label: '5σ' },
    ].filter(t => t.z <= d.yMax),
    xTicks,
    yTicks,
  }
})

const cevnsPaths = computed(() => {
  const d = cevnsData.value
  if (!d) return null
  const smCurve = toPath(d.smPoints, d.xMin, d.xMax, d.yMin, d.yMax)
  const bsmCurve = toPath(d.bsmPoints, d.xMin, d.xMax, d.yMin, d.yMax)
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map(f => Number((d.xMax * f).toPrecision(3)))
  const yTicks = []
  for (let y = Math.ceil(d.yMin); y <= Math.floor(d.yMax); y += 1) yTicks.push(y)
  const curPt = d.hasBsm ? d.currentBsm : d.currentSm
  return {
    smCurve,
    bsmCurve,
    curX: curPt ? sx(curPt.x, d.xMin, d.xMax) : null,
    curY: curPt ? sy(curPt.y, d.yMin, d.yMax) : null,
    xTicks,
    yTicks,
  }
})

const axionPaths = computed(() => {
  const d = axionData.value
  if (!d) return null
  const ksvzCurve = toPath(d.ksvzPoints, d.xMin, d.xMax, d.yMin, d.yMax)
  const dfszCurve = toPath(d.dfszPoints, d.xMin, d.xMax, d.yMin, d.yMax)
  let bandPath = ''
  if (d.ksvzPoints.length >= 2 && d.dfszPoints.length === d.ksvzPoints.length) {
    const upper = d.ksvzPoints.map((pt, i) => `${i === 0 ? 'M' : 'L'}${sx(pt.x, d.xMin, d.xMax).toFixed(1)},${sy(pt.y, d.yMin, d.yMax).toFixed(1)}`).join(' ')
    const lower = [...d.dfszPoints].reverse().map(pt => `L${sx(pt.x, d.xMin, d.xMax).toFixed(1)},${sy(pt.y, d.yMin, d.yMax).toFixed(1)}`).join(' ')
    bandPath = `${upper} ${lower} Z`
  }
  const bands = d.bands.map(b => {
    const x1 = sx(Math.log10(b.mMinEv), d.xMin, d.xMax)
    const x2 = sx(Math.log10(b.mMaxEv), d.xMin, d.xMax)
    return { ...b, x1, width: Math.max(4, x2 - x1), cx: (x1 + x2) / 2 }
  })
  const xTicks = [-11, -9, -7, -5, -3, -1]
  const yTicks = [-22, -18, -14, -10]
  return {
    ksvzCurve,
    dfszCurve,
    bandPath,
    bands,
    curX: sx(d.currentKsvz.x, d.xMin, d.xMax),
    curY: sy(d.currentKsvz.y, d.yMin, d.yMax),
    curDfszY: sy(d.currentDfsz.y, d.yMin, d.yMax),
    xTicks,
    yTicks,
  }
})

const plotHeading = computed(() => {
  if (props.mode === 'dm-recoil') {
    return isEn.value ? 'Live Recoil Window: v_min(E_R) vs. Galactic Escape Cutoff' : '实时反冲窗口曲线：v_min(E_R) 与银河系逃逸速度截断'
  }
  if (props.mode === 'fopt-gw') {
    return isEn.value ? 'Normalized Sound-Wave GW Spectral Template & Detector Bands' : '相变声波引力波归一化频谱模板与多波段探测器窗口'
  }
  if (props.mode === 'cevns-recoil') {
    return isEn.value ? 'CEνNS Recoil Spectrum dσ/dE_R (SM vs. Light Vector Z′)' : 'CEνNS 核反冲微分截面谱 dσ/dE_R（标准模型 vs 轻矢量媒介 Z′）'
  }
  if (props.mode === 'axion-dm') {
    return isEn.value ? 'QCD Axion Coupling Band |g_{aγγ}| vs. Mass & Haloscope Regimes' : 'QCD 轴子光子耦合带 |g_{aγγ}| 与多波段探测窗口'
  }
  return isEn.value ? 'Asimov Discovery Reach Z_A(L) & Systematic Saturation' : '对撞机 Asimov 显著性 Z_A(L) 随积分亮度演进与系统误差饱和'
})

function onPointerMove(e) {
  const el = svgRef.value
  const d = activeData.value
  if (!el || !d) return
  const rect = el.getBoundingClientRect()
  const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W
  const frac = (relX - PAD.value.l) / Math.max(1, plotW.value)
  if (frac < 0 || frac > 1) {
    hoverInfo.value = null
    return
  }
  const pts = props.mode === 'collider-za' ? d.systPoints : props.mode === 'cevns-recoil' ? (d.hasBsm ? d.bsmPoints : d.smPoints) : props.mode === 'axion-dm' ? d.ksvzPoints : d.points
  const idx = Math.min(pts.length - 1, Math.max(0, Math.round(frac * (pts.length - 1))))
  const pt = pts[idx]
  if (!pt) return
  let label = ''
  if (props.mode === 'dm-recoil') {
    label = `E_R = ${pt.x.toFixed(1)} keV · v_min = ${pt.y.toFixed(1)} km/s`
  } else if (props.mode === 'fopt-gw') {
    label = `f = ${formatSci(pt.fHz)} Hz · S_sw = ${formatSci(pt.shape)}`
  } else if (props.mode === 'cevns-recoil') {
    const smPt = d.smPoints[idx]
    label = `E_R = ${formatSci(pt.x)} keV · dσ/dE_R = ${formatSci(pt.val)} cm²/keV${d.hasBsm && smPt ? ` (SM ${formatSci(smPt.val)})` : ''}`
  } else if (props.mode === 'axion-dm') {
    label = `m_a = ${formatSci(pt.massEv)} eV · ν_a = ${formatSci(pt.freqHz)} Hz · |g_KSVZ| = ${formatSci(pt.gKsvz)} GeV⁻¹`
  } else {
    const statPt = d.statPoints[idx]
    label = `L = ${pt.x.toFixed(0)} fb⁻¹ · Z_syst = ${pt.y.toFixed(2)}σ${statPt ? ` (stat ${statPt.y.toFixed(2)}σ)` : ''}`
  }
  hoverInfo.value = {
    x: sx(pt.x, d.xMin, d.xMax),
    y: sy(Math.min(d.yMax, pt.y), d.yMin, d.yMax),
    label,
  }
}

function downloadBlob(content, filename, mime) {
  if (typeof window === 'undefined' || typeof Blob === 'undefined') return
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function exportSvg() {
  const el = svgRef.value
  if (!el || typeof XMLSerializer === 'undefined') return
  const clone = el.cloneNode(true)
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  styleEl.textContent = 'svg{background:#faf8f4;font-family:system-ui,-apple-system,sans-serif;} text{fill:#1d2b3a;} .axis-line{stroke:#94a3b8;} .grid-ref{stroke:#cbd5e1;}'
  clone.insertBefore(styleEl, clone.firstChild)
  const serialized = new XMLSerializer().serializeToString(clone)
  downloadBlob(serialized, `buaa-hep-${props.mode}.svg`, 'image/svg+xml;charset=utf-8')
}

function exportCsv() {
  const csv = buildPhysicsCurveCsv(props.mode, props.params)
  if (!csv) return
  downloadBlob(csv, `buaa-hep-${props.mode}.csv`, 'text/csv;charset=utf-8')
}

function exportPython() {
  const script = buildPhysicsReproductionPython(props.mode, props.params)
  if (!script) return
  downloadBlob(script, `reproduce_${props.mode.replace(/-/g, '_')}.py`, 'text/x-python;charset=utf-8')
}

async function copyPython() {
  const script = buildPhysicsReproductionPython(props.mode, props.params)
  if (!script || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(script)
    copiedPy.value = true
    if (copiedPyTimer) clearTimeout(copiedPyTimer)
    copiedPyTimer = setTimeout(() => { copiedPy.value = false; copiedPyTimer = null }, 2000)
  } catch {
    copiedPy.value = false
  }
}
</script>

<template>
  <figure v-if="activeData" class="hep-plot-shell" :class="{ compact }">
    <div class="hep-plot-head">
      <div>
        <figcaption class="hep-plot-title">{{ plotHeading }}</figcaption>
        <p v-if="hoverInfo" class="hep-plot-readout" aria-live="polite">{{ hoverInfo.label }}</p>
        <p v-else-if="mode === 'dm-recoil' && dmData" class="hep-plot-readout" aria-live="polite">
          <template v-if="dmData.windowMinKeV !== null">
            {{ isEn ? 'Accessible E_R window:' : '运动学可达反冲窗口：' }}
            [{{ dmData.windowMinKeV.toFixed(1) }}, {{ dmData.windowMaxKeV.toFixed(1) }}] keV
          </template>
          <template v-else>
            {{ isEn ? 'No accessible recoil window below v_esc + v_E' : '在当前质量分裂下无可达核反冲窗口' }}
          </template>
        </p>
        <p v-else-if="mode === 'fopt-gw' && gwData" class="hep-plot-readout" aria-live="polite">
          f_sw = {{ formatSci(gwData.summary.fSwHz) }} Hz · {{ isEn ? gwData.summary.detectorBandLabel : gwData.summary.detectorBandLabelZh }}
        </p>
        <p v-else-if="mode === 'collider-za' && colData" class="hep-plot-readout" aria-live="polite">
          {{ isEn ? 'Move pointer across curve to inspect Z_A(L)' : '移动鼠标可读取任意积分亮度对应的 Z_A 显著性' }}
        </p>
        <p v-else-if="mode === 'cevns-recoil' && cevnsData" class="hep-plot-readout" aria-live="polite">
          E_R,max = {{ formatSci(cevnsData.summary.erMaxKeV) }} keV · σ_SM = {{ formatSci(cevnsData.summary.totalSmCm2) }} cm² · {{ isEn ? cevnsData.summary.regimeLabelEn : cevnsData.summary.regimeLabelZh }}
        </p>
        <p v-else-if="mode === 'axion-dm' && axionData" class="hep-plot-readout" aria-live="polite">
          ν_a = {{ formatSci(axionData.summary.freqHz) }} Hz · τ_coh = {{ formatSci(axionData.summary.coherenceTimeS) }} s · {{ isEn ? axionData.summary.regimeLabelEn : axionData.summary.regimeLabelZh }}
        </p>
      </div>
      <div class="hep-plot-actions">
        <button type="button" class="plot-btn" @click="exportSvg">{{ isEn ? 'SVG ↓' : '导出 SVG' }}</button>
        <button type="button" class="plot-btn plot-csv-btn" @click="exportCsv">{{ isEn ? 'CSV ↓' : '导出 CSV' }}</button>
        <button type="button" class="plot-btn" @click="exportPython">{{ isEn ? 'Python (.py) ↓' : '导出 Python' }}</button>
        <button v-if="!compact" type="button" class="plot-btn" aria-live="polite" @click="copyPython">
          {{ copiedPy ? (isEn ? 'Copied' : '已复制代码') : (isEn ? 'Copy .py' : '复制脚本') }}
        </button>
      </div>
    </div>

    <svg
      ref="svgRef"
      class="hep-plot-svg"
      :viewBox="`0 0 ${W} ${H}`"
      role="img"
      :aria-label="plotHeading"
      @pointermove="onPointerMove"
      @pointerleave="hoverInfo = null"
    >
      <!-- DM RECOIL MODE -->
      <template v-if="mode === 'dm-recoil' && dmPaths && dmData">
        <g class="grid-group">
          <line v-for="yt in dmPaths.yTicks" :key="'gy'+yt" class="grid-ref" :x1="PAD.l" :x2="W - PAD.r" :y1="sy(yt, dmData.yMin, dmData.yMax)" :y2="sy(yt, dmData.yMin, dmData.yMax)" stroke-dasharray="2 4" />
        </g>
        <path v-if="dmPaths.fillPath" :d="dmPaths.fillPath" class="dm-window-fill" />
        <line class="cutoff-line" :x1="PAD.l" :x2="W - PAD.r" :y1="dmPaths.yCut" :y2="dmPaths.yCut" stroke-dasharray="6 4" />
        <text class="cutoff-label" :x="W - PAD.r - 4" :y="dmPaths.yCut - 6" text-anchor="end">v_esc + v_E = {{ dmData.vMaxKmS }} km/s</text>
        <path :d="dmPaths.curve" class="curve-primary" fill="none" />
        <circle :cx="dmPaths.curX" :cy="dmPaths.curY" r="5" class="point-current" />
        <!-- Axes -->
        <line class="axis-line" :x1="PAD.l" :x2="W - PAD.r" :y1="H - PAD.b" :y2="H - PAD.b" />
        <line class="axis-line" :x1="PAD.l" :x2="PAD.l" :y1="PAD.t" :y2="H - PAD.b" />
        <text v-for="xt in dmPaths.xTicks" :key="'tx'+xt" class="tick-text" :x="sx(xt, dmData.xMin, dmData.xMax)" :y="H - PAD.b + 15" text-anchor="middle">{{ xt }}</text>
        <text v-for="yt in dmPaths.yTicks" :key="'ty'+yt" class="tick-text" :x="PAD.l - 7" :y="sy(yt, dmData.yMin, dmData.yMax) + 4" text-anchor="end">{{ yt }}</text>
        <text class="axis-title" :x="PAD.l + plotW / 2" :y="H - 6" text-anchor="middle">{{ isEn ? 'Nuclear Recoil Energy E_R (keV)' : '核反冲能量 E_R (keV)' }}</text>
        <text class="axis-title" :x="14" :y="PAD.t + plotH / 2" text-anchor="middle" :transform="`rotate(-90 14 ${PAD.t + plotH / 2})`">v_min (km/s)</text>
      </template>

      <!-- FOPT GW SPECTRUM MODE -->
      <template v-else-if="mode === 'fopt-gw' && gwPaths && gwData">
        <g v-for="b in gwPaths.bands" :key="b.id">
          <rect :x="b.x1" :y="PAD.t" :width="b.width" :height="plotH" :fill="b.color" fill-opacity="0.11" />
          <text class="band-label" :x="b.cx" :y="PAD.t + 13" text-anchor="middle" :fill="b.color">{{ isEn ? b.labelEn : b.labelZh }}</text>
        </g>
        <g class="grid-group">
          <line v-for="yt in gwPaths.yTicks" :key="'gy'+yt" class="grid-ref" :x1="PAD.l" :x2="W - PAD.r" :y1="sy(yt, gwData.yMin, gwData.yMax)" :y2="sy(yt, gwData.yMin, gwData.yMax)" stroke-dasharray="2 4" />
        </g>
        <path :d="gwPaths.curve" class="curve-primary" fill="none" />
        <line class="peak-guide" :x1="gwPaths.peakX" :x2="gwPaths.peakX" :y1="gwPaths.peakY" :y2="H - PAD.b" stroke-dasharray="4 3" />
        <circle :cx="gwPaths.peakX" :cy="gwPaths.peakY" r="5" class="point-current" />
        <circle :cx="gwPaths.turbX" :cy="gwPaths.turbY" r="3.5" class="point-secondary" />
        <!-- Axes -->
        <line class="axis-line" :x1="PAD.l" :x2="W - PAD.r" :y1="H - PAD.b" :y2="H - PAD.b" />
        <line class="axis-line" :x1="PAD.l" :x2="PAD.l" :y1="PAD.t" :y2="H - PAD.b" />
        <text v-for="xt in gwPaths.xTicks" :key="'tx'+xt" class="tick-text" :x="sx(xt, gwData.xMin, gwData.xMax)" :y="H - PAD.b + 15" text-anchor="middle">10^{{ xt }}</text>
        <text v-for="yt in gwPaths.yTicks" :key="'ty'+yt" class="tick-text" :x="PAD.l - 7" :y="sy(yt, gwData.yMin, gwData.yMax) + 4" text-anchor="end">10^{{ yt }}</text>
        <text class="axis-title" :x="PAD.l + plotW / 2" :y="H - 6" text-anchor="middle">{{ isEn ? 'Gravitational-Wave Frequency f (Hz)' : '引力波频率 f (Hz)' }}</text>
        <text class="axis-title" :x="14" :y="PAD.t + plotH / 2" text-anchor="middle" :transform="`rotate(-90 14 ${PAD.t + plotH / 2})`">S_sw(f) / S_peak</text>
      </template>

      <!-- COLLIDER ASIMOV Z_A MODE -->
      <template v-else-if="mode === 'collider-za' && colPaths && colData">
        <g v-for="thr in colPaths.thresholds" :key="'thr'+thr.z">
          <line :x1="PAD.l" :x2="W - PAD.r" :y1="thr.y" :y2="thr.y" :stroke="thr.color" stroke-width="1" stroke-dasharray="4 4" stroke-opacity="0.72" />
          <text class="thr-label" :x="W - PAD.r - 4" :y="thr.y - 4" text-anchor="end" :fill="thr.color">{{ thr.label }}</text>
        </g>
        <path v-if="colData.hasSyst" :d="colPaths.statCurve" class="curve-dashed" fill="none" stroke-dasharray="5 4" />
        <path :d="colPaths.systCurve" class="curve-primary" fill="none" />
        <circle :cx="colPaths.curX" :cy="colPaths.curY" r="5" class="point-current" />
        <!-- Axes -->
        <line class="axis-line" :x1="PAD.l" :x2="W - PAD.r" :y1="H - PAD.b" :y2="H - PAD.b" />
        <line class="axis-line" :x1="PAD.l" :x2="PAD.l" :y1="PAD.t" :y2="H - PAD.b" />
        <text v-for="xt in colPaths.xTicks" :key="'tx'+xt" class="tick-text" :x="sx(xt, colData.xMin, colData.xMax)" :y="H - PAD.b + 15" text-anchor="middle">{{ xt }}</text>
        <text v-for="yt in colPaths.yTicks" :key="'ty'+yt" class="tick-text" :x="PAD.l - 7" :y="sy(yt, colData.yMin, colData.yMax) + 4" text-anchor="end">{{ yt }}σ</text>
        <text class="axis-title" :x="PAD.l + plotW / 2" :y="H - 6" text-anchor="middle">{{ isEn ? 'Integrated Luminosity L (fb⁻¹)' : '积分亮度 L (fb⁻¹)' }}</text>
        <text class="axis-title" :x="14" :y="PAD.t + plotH / 2" text-anchor="middle" :transform="`rotate(-90 14 ${PAD.t + plotH / 2})`">Asimov Z_A (σ)</text>
      </template>

      <!-- CEVNS SPECTRUM MODE -->
      <template v-else-if="mode === 'cevns-recoil' && cevnsPaths && cevnsData">
        <g class="grid-group">
          <line v-for="yt in cevnsPaths.yTicks" :key="'gy'+yt" class="grid-ref" :x1="PAD.l" :x2="W - PAD.r" :y1="sy(yt, cevnsData.yMin, cevnsData.yMax)" :y2="sy(yt, cevnsData.yMin, cevnsData.yMax)" stroke-dasharray="2 4" />
        </g>
        <path :d="cevnsPaths.smCurve" :class="cevnsData.hasBsm ? 'curve-dashed' : 'curve-primary'" fill="none" :stroke-dasharray="cevnsData.hasBsm ? '5 4' : undefined" />
        <path v-if="cevnsData.hasBsm" :d="cevnsPaths.bsmCurve" class="curve-primary" fill="none" />
        <circle v-if="cevnsPaths.curX !== null" :cx="cevnsPaths.curX" :cy="cevnsPaths.curY" r="5" class="point-current" />
        <!-- Axes -->
        <line class="axis-line" :x1="PAD.l" :x2="W - PAD.r" :y1="H - PAD.b" :y2="H - PAD.b" />
        <line class="axis-line" :x1="PAD.l" :x2="PAD.l" :y1="PAD.t" :y2="H - PAD.b" />
        <text v-for="xt in cevnsPaths.xTicks" :key="'tx'+xt" class="tick-text" :x="sx(xt, cevnsData.xMin, cevnsData.xMax)" :y="H - PAD.b + 15" text-anchor="middle">{{ xt }}</text>
        <text v-for="yt in cevnsPaths.yTicks" :key="'ty'+yt" class="tick-text" :x="PAD.l - 7" :y="sy(yt, cevnsData.yMin, cevnsData.yMax) + 4" text-anchor="end">10^{{ yt }}</text>
        <text class="axis-title" :x="PAD.l + plotW / 2" :y="H - 6" text-anchor="middle">{{ isEn ? 'Nuclear Recoil Energy E_R (keV)' : '核反冲能量 E_R (keV)' }}</text>
        <text class="axis-title" :x="14" :y="PAD.t + plotH / 2" text-anchor="middle" :transform="`rotate(-90 14 ${PAD.t + plotH / 2})`">dσ/dE_R (cm²/keV)</text>
      </template>

      <!-- AXION / ULTRALIGHT DM COUPLING BAND MODE -->
      <template v-else-if="mode === 'axion-dm' && axionPaths && axionData">
        <g v-for="b in axionPaths.bands" :key="b.id">
          <rect :x="b.x1" :y="PAD.t" :width="b.width" :height="plotH" :fill="b.color" fill-opacity="0.11" />
          <text class="band-label" :x="b.cx" :y="PAD.t + 13" text-anchor="middle" :fill="b.color">{{ isEn ? b.labelEn : b.labelZh }}</text>
        </g>
        <g class="grid-group">
          <line v-for="yt in axionPaths.yTicks" :key="'gy'+yt" class="grid-ref" :x1="PAD.l" :x2="W - PAD.r" :y1="sy(yt, axionData.yMin, axionData.yMax)" :y2="sy(yt, axionData.yMin, axionData.yMax)" stroke-dasharray="2 4" />
        </g>
        <path v-if="axionPaths.bandPath" :d="axionPaths.bandPath" class="dm-window-fill" />
        <path :d="axionPaths.dfszCurve" class="curve-dashed" fill="none" stroke-dasharray="5 4" />
        <path :d="axionPaths.ksvzCurve" class="curve-primary" fill="none" />
        <line class="peak-guide" :x1="axionPaths.curX" :x2="axionPaths.curX" :y1="axionPaths.curY" :y2="H - PAD.b" stroke-dasharray="4 3" />
        <circle :cx="axionPaths.curX" :cy="axionPaths.curY" r="5" class="point-current" />
        <circle :cx="axionPaths.curX" :cy="axionPaths.curDfszY" r="3.5" class="point-secondary" />
        <!-- Axes -->
        <line class="axis-line" :x1="PAD.l" :x2="W - PAD.r" :y1="H - PAD.b" :y2="H - PAD.b" />
        <line class="axis-line" :x1="PAD.l" :x2="PAD.l" :y1="PAD.t" :y2="H - PAD.b" />
        <text v-for="xt in axionPaths.xTicks" :key="'tx'+xt" class="tick-text" :x="sx(xt, axionData.xMin, axionData.xMax)" :y="H - PAD.b + 15" text-anchor="middle">10^{{ xt }}</text>
        <text v-for="yt in axionPaths.yTicks" :key="'ty'+yt" class="tick-text" :x="PAD.l - 7" :y="sy(yt, axionData.yMin, axionData.yMax) + 4" text-anchor="end">10^{{ yt }}</text>
        <text class="axis-title" :x="PAD.l + plotW / 2" :y="H - 6" text-anchor="middle">{{ isEn ? 'Axion Mass m_a (eV)' : '轴子质量 m_a (eV)' }}</text>
        <text class="axis-title" :x="14" :y="PAD.t + plotH / 2" text-anchor="middle" :transform="`rotate(-90 14 ${PAD.t + plotH / 2})`">|g_{aγγ}| (GeV⁻¹)</text>
      </template>

      <!-- Live hover crosshair -->
      <g v-if="hoverInfo" class="hover-group">
        <line :x1="hoverInfo.x" :x2="hoverInfo.x" :y1="PAD.t" :y2="H - PAD.b" class="hover-line" stroke-dasharray="2 3" />
        <circle :cx="hoverInfo.x" :cy="hoverInfo.y" r="4" class="hover-dot" />
      </g>
    </svg>
  </figure>
</template>

<style scoped>
.hep-plot-shell {
  margin: 16px 0 4px;
  padding: 14px 16px 10px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.18));
  border-radius: 14px;
  background: var(--panel, rgba(255, 255, 255, 0.72));
}
.hep-plot-shell.compact {
  margin: 12px 0 0;
  padding: 10px 12px 8px;
}
.hep-plot-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px 14px;
  margin-bottom: 8px;
}
.hep-plot-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text, #172330);
}
.hep-plot-readout {
  margin: 3px 0 0;
  font-family: var(--font-mono, monospace);
  font-size: 11.5px;
  color: var(--muted, #5c6c7c);
}
.hep-plot-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.plot-btn {
  padding: 4px 9px;
  font-size: 11.5px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  background: var(--panel-solid, #fff);
  color: var(--text, #172330);
  cursor: pointer;
}
.plot-btn:hover {
  border-color: var(--accent, #29415d);
  color: var(--accent, #29415d);
}
.plot-btn:focus-visible {
  outline: 2px solid var(--accent, #29415d);
  outline-offset: 2px;
}
.hep-plot-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
  touch-action: pan-y;
}
.axis-line {
  stroke: var(--muted, #64748b);
  stroke-width: 1.1;
}
.grid-ref {
  stroke: var(--line, rgba(100, 116, 139, 0.24));
  stroke-width: 0.8;
}
.tick-text {
  font-size: 10.5px;
  fill: var(--muted, #5c6c7c);
  font-family: var(--font-mono, monospace);
}
.axis-title {
  font-size: 11px;
  fill: var(--text, #172330);
  font-weight: 500;
}
.curve-primary {
  stroke: var(--accent, #29415d);
  stroke-width: 2.3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.curve-dashed {
  stroke: var(--muted, #64748b);
  stroke-width: 1.5;
}
.dm-window-fill {
  fill: rgba(14, 165, 233, 0.16);
}
.cutoff-line {
  stroke: #b45309;
  stroke-width: 1.4;
}
.cutoff-label, .thr-label, .band-label {
  font-size: 10px;
  font-family: var(--font-mono, monospace);
  font-weight: 600;
}
.cutoff-label {
  fill: #b45309;
}
.peak-guide {
  stroke: #dc2626;
  stroke-width: 1.2;
}
.point-current {
  fill: #dc2626;
  stroke: #fff;
  stroke-width: 1.8;
}
.point-secondary {
  fill: #0ea5e9;
  stroke: #fff;
  stroke-width: 1.4;
}
.hover-line {
  stroke: var(--accent, #29415d);
  stroke-width: 1;
  stroke-opacity: 0.65;
}
.hover-dot {
  fill: var(--accent, #29415d);
  stroke: #fff;
  stroke-width: 1.5;
}
@media (prefers-reduced-motion: reduce) {
  .plot-btn {
    transition: none;
  }
}
@media print {
  .hep-plot-shell {
    break-inside: avoid;
    page-break-inside: avoid;
    box-shadow: none;
  }
  .hep-plot-actions {
    display: none !important;
  }
}
</style>
