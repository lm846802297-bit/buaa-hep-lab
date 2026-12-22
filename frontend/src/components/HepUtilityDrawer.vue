<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { getFocusableElements, trapDialogTabKey } from '../utils/focusTrap'
import HepPhysicsPlot from './HepPhysicsPlot.vue'
import {
  CEVNS_NUCLEAR_TARGETS,
  DM_NUCLEAR_TARGETS,
  computeAxionHaloscope,
  computeCevnsRecoil,
  computeInelasticDmRecoil,
  computeTwoBodyKinematics,
  convertCrossSection,
  convertDecayWidth,
  convertEnergyScale,
  estimateColliderSignificance,
  estimateFoptGwPeak,
  formatSci,
  parseArxivInput,
} from '../utils/hepUnits'

const VALID_TABS = new Set(['units', 'kinematics', 'gw', 'collider', 'cevns', 'axion', 'arxiv'])

const isOpen = ref(false)
const activeTab = ref('units')
const drawerRef = ref(null)
let previouslyFocused = null
const isBrowser = typeof document !== 'undefined'

// 1. Natural units state
const energyValue = ref('125.1')
const energyUnit = ref('GeV')
const energyResult = computed(() => convertEnergyScale(energyValue.value, energyUnit.value))

const widthValue = ref('4.07')
const widthUnit = ref('MeV')
const widthResult = computed(() => convertDecayWidth(widthValue.value, widthUnit.value))

const xsecValue = ref('1')
const xsecUnit = ref('pb')
const xsecResult = computed(() => convertCrossSection(xsecValue.value, xsecUnit.value))

const energyPresets = [
  { label: 'Higgs 125.1 GeV', value: '125.1', unit: 'GeV' },
  { label: 'Z 91.19 GeV', value: '91.1876', unit: 'GeV' },
  { label: 'Top 172.7 GeV', value: '172.69', unit: 'GeV' },
]

// 2. Two-body kinematics & inelastic DM nuclear recoil state
const decayParentGeV = ref('125.1')
const decayChild1GeV = ref('4.18')
const decayChild2GeV = ref('4.18')
const decayGamma = ref('5')
const decayCtauMm = ref('100')
const twoBodyResult = computed(() => computeTwoBodyKinematics({
  parentGeV: decayParentGeV.value,
  child1GeV: decayChild1GeV.value,
  child2GeV: decayChild2GeV.value,
  boostGamma: decayGamma.value,
  properCtauMm: decayCtauMm.value,
}))

const dmMassGeV = ref('100')
const dmTargetId = ref('Xe')
const dmRecoilKeV = ref('50')
const dmDeltaKeV = ref('100')
const selectedDmTarget = computed(() => DM_NUCLEAR_TARGETS.find(t => t.id === dmTargetId.value) || DM_NUCLEAR_TARGETS[0])
const dmRecoilResult = computed(() => computeInelasticDmRecoil({
  dmMassGeV: dmMassGeV.value,
  targetMassGeV: selectedDmTarget.value.massGeV,
  recoilKeV: dmRecoilKeV.value,
  deltaKeV: dmDeltaKeV.value,
}))

// 3. FOPT Gravitational Wave peak frequency state
const gwTempGeV = ref('100')
const gwBetaOverH = ref('100')
const gwWallVelocity = ref('0.9')
const gwGStar = ref('106.75')
const gwResult = computed(() => estimateFoptGwPeak({
  tempGeV: gwTempGeV.value,
  betaOverH: gwBetaOverH.value,
  wallVelocity: gwWallVelocity.value,
  gStar: gwGStar.value,
}))
const gwPresets = [
  { label: 'EWPT (100 GeV)', temp: '100', beta: '100', vw: '0.9', g: '106.75' },
  { label: '强电弱 (150 GeV)', temp: '150', beta: '30', vw: '0.95', g: '106.75' },
  { label: '暗区/QCD (0.15 GeV)', temp: '0.15', beta: '10', vw: '0.9', g: '15' },
  { label: 'TeV BSM (2 TeV)', temp: '2000', beta: '300', vw: '0.9', g: '106.75' },
]

// 4. Collider Asimov significance state
const colSigFb = ref('0.25')
const colBkgFb = ref('2.0')
const colLumiFbInv = ref('300')
const colEff = ref('0.65')
const colSystPct = ref('5')
const colliderResult = computed(() => estimateColliderSignificance({
  signalFb: colSigFb.value,
  backgroundFb: colBkgFb.value,
  luminosityFbInv: colLumiFbInv.value,
  efficiency: colEff.value,
  bgSystPercent: colSystPct.value,
}))
const colliderPresets = [
  { label: 'LHC Run 3', sig: '0.25', bkg: '2.0', lumi: '300', eff: '0.65', syst: '5' },
  { label: 'HL-LHC', sig: '0.08', bkg: '1.5', lumi: '3000', eff: '0.50', syst: '5' },
  { label: 'CEPC/FCC-ee', sig: '0.05', bkg: '0.4', lumi: '5600', eff: '0.70', syst: '1' },
  { label: '低本底 LLP', sig: '0.04', bkg: '0.02', lumi: '300', eff: '0.80', syst: '0' },
]

// 4b. CEνNS nuclear recoil state
const cevnsEnuMeV = ref('3.5')
const cevnsTargetId = ref('Xe131')
const cevnsErKeV = ref('0.1')
const cevnsMzpMeV = ref('10')
const cevnsGzp = ref('1e-5')
const cevnsResult = computed(() => computeCevnsRecoil({
  neutrinoEnergyMeV: cevnsEnuMeV.value,
  targetId: cevnsTargetId.value,
  recoilKeV: cevnsErKeV.value,
  zPrimeMassMeV: cevnsMzpMeV.value,
  zPrimeCoupling: cevnsGzp.value,
}))

// 4c. Axion / Ultralight DM coherence state
const axionMassEv = ref('1e-5')
const axionRho = ref('0.45')
const axionVelKmS = ref('220')
const axionBFieldT = ref('8')
const axionVolL = ref('100')
const axionCavityQ = ref('1e5')
const axionFormC = ref('0.5')
const axionResult = computed(() => computeAxionHaloscope({
  massEv: axionMassEv.value,
  localRhoGeVCm3: axionRho.value,
  virialVelKmS: axionVelKmS.value,
  bFieldTesla: axionBFieldT.value,
  cavityVolL: axionVolL.value,
  cavityQ: axionCavityQ.value,
  formFactorC: axionFormC.value,
}))

// 5. arXiv quick helper state
const arxivInput = ref('2506.10673')
const parsedArxiv = computed(() => parseArxivInput(arxivInput.value))
const copiedBib = ref(false)
const copiedLatex = ref(false)
const copiedSummary = ref(false)

function openDrawer(event) {
  previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null
  const tab = event?.detail?.tab
  if (VALID_TABS.has(tab)) activeTab.value = tab
  isOpen.value = true
  nextTick(() => {
    const focusables = getFocusableElements(drawerRef.value)
    focusables[0]?.focus?.()
  })
}

function closeDrawer() {
  isOpen.value = false
  nextTick(() => {
    previouslyFocused?.focus?.()
    previouslyFocused = null
  })
}

function onKeydown(event) {
  if (!isOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeDrawer()
    return
  }
  if (event.key === 'Tab') {
    trapDialogTabKey(event, drawerRef.value)
  }
}

function buildActiveSummaryMarkdown() {
  if (activeTab.value === 'units') {
    const lines = ['### HEP 自然单位换算记录']
    if (energyResult.value) {
      lines.push(`- 能标 ${energyValue.value} ${energyUnit.value}: ${formatSci(energyResult.value.GeV)} GeV | λ = ${formatSci(energyResult.value.wavelengthFm)} fm | T = ${formatSci(energyResult.value.tempK)} K`)
    }
    if (widthResult.value) {
      lines.push(`- 宽度 Γ = ${widthValue.value} ${widthUnit.value}: τ = ${formatSci(widthResult.value.lifetimeSec)} s | cτ = ${formatSci(widthResult.value.ctauMm)} mm`)
    }
    if (xsecResult.value) {
      lines.push(`- 截面 ${xsecValue.value} ${xsecUnit.value}: ${formatSci(xsecResult.value.pb)} pb | ${formatSci(xsecResult.value.gevInv2)} GeV⁻² | ${formatSci(xsecResult.value.cm2)} cm²`)
    }
    return lines.join('\n')
  }
  if (activeTab.value === 'kinematics') {
    const lines = ['### 两体衰变与暗物质核反冲运动学记录']
    if (twoBodyResult.value?.allowed) {
      lines.push(`- 两体衰变 (${decayParentGeV.value} → ${decayChild1GeV.value} + ${decayChild2GeV.value} GeV): p* = ${formatSci(twoBodyResult.value.pStarGeV)} GeV | E1* = ${formatSci(twoBodyResult.value.e1GeV)} GeV | E2* = ${formatSci(twoBodyResult.value.e2GeV)} GeV | L_lab = ${formatSci(twoBodyResult.value.labDecayMm)} mm`)
    }
    if (dmRecoilResult.value) {
      lines.push(`- 暗物质反冲 (mχ=${dmMassGeV.value} GeV, ${selectedDmTarget.value.id}, ER=${dmRecoilKeV.value} keV, δ=${dmDeltaKeV.value} keV): μχN = ${formatSci(dmRecoilResult.value.muGeV)} GeV | q = ${formatSci(dmRecoilResult.value.qMeV)} MeV | v_min = ${formatSci(dmRecoilResult.value.vMinKmS)} km/s (${dmRecoilResult.value.statusLabelZh})`)
    }
    return lines.join('\n')
  }
  if (activeTab.value === 'gw' && gwResult.value) {
    return [
      '### 一阶相变引力波峰频估算（Caprini et al.）',
      `- 输入: T* = ${gwTempGeV.value} GeV, β/H* = ${gwBetaOverH.value}, vw = ${gwWallVelocity.value}, g* = ${gwGStar.value}`,
      `- 声波峰频 f_sw = ${formatSci(gwResult.value.fSwHz)} Hz (${formatSci(gwResult.value.fSwMHz)} mHz) | 湍流峰频 f_turb = ${formatSci(gwResult.value.fTurbHz)} Hz`,
      `- 哈勃尺度 H* = ${formatSci(gwResult.value.hubbleGeV)} GeV | 匹配频段: ${gwResult.value.detectorBandLabelZh}`,
    ].join('\n')
  }
  if (activeTab.value === 'collider' && colliderResult.value) {
    const r = colliderResult.value
    return [
      '### 对撞机事例产额与 Asimov 显著性估算',
      `- 输入: σ_S = ${colSigFb.value} fb, σ_B = ${colBkgFb.value} fb, L = ${colLumiFbInv.value} fb⁻¹, ε = ${colEff.value}, δ_B = ${colSystPct.value}%`,
      `- 事例数: S = ${formatSci(r.signalEvents)}, B = ${formatSci(r.backgroundEvents)}, S/B = ${Number.isFinite(r.sOverB) ? formatSci(r.sOverB) : '∞'}`,
      `- 显著性: Z_A(stat) = ${Number.isFinite(r.zAsimov) ? formatSci(r.zAsimov) : '∞'} σ | Z_A(stat+syst) = ${Number.isFinite(r.zAsimovSyst) ? formatSci(r.zAsimovSyst) : '∞'} σ (${r.tierLabelZh})`,
    ].join('\n')
  }
  if (activeTab.value === 'cevns' && cevnsResult.value) {
    const r = cevnsResult.value
    return [
      '### CEνNS 核反冲与轻矢量媒介 Z′ 计算',
      `- 靶核: ${r.target.name}, E_ν = ${cevnsEnuMeV.value} MeV, E_R = ${cevnsErKeV.value} keV (E_R,max = ${formatSci(r.erMaxKeV)} keV)`,
      `- 媒介参数: m_Z′ = ${cevnsMzpMeV.value} MeV, g_Z′ = ${cevnsGzp.value}`,
      `- 截面: dσ/dE_R(SM) = ${formatSci(r.dsdErSmCm2KeV)} cm²/keV | SM+Z′ = ${formatSci(r.dsdErBsmCm2KeV)} cm²/keV (×${r.bsmRatio.toFixed(2)})`,
      `- 总截面: σ_SM = ${formatSci(r.totalSmCm2)} cm² | σ_BSM = ${formatSci(r.totalBsmCm2)} cm² (${r.regimeLabelZh})`,
    ].join('\n')
  }
  if (activeTab.value === 'axion' && axionResult.value) {
    const r = axionResult.value
    return [
      '### 轴子 / 超轻暗物质相干尺度与 Haloscope 功率',
      `- 输入: m_a = ${axionMassEv.value} eV, ρ_DM = ${axionRho.value} GeV/cm³, B = ${axionBFieldT.value} T, V = ${axionVolL.value} L, Q_L = ${axionCavityQ.value}`,
      `- 波状尺度: ν_a = ${formatSci(r.freqHz)} Hz (${formatSci(r.freqGHz)} GHz), λ_dB = ${formatSci(r.deBroglieWaveM)} m, τ_coh = ${formatSci(r.coherenceTimeS)} s`,
      `- 耦合与功率: |g_KSVZ| = ${formatSci(r.gKsvzGeVInv)} GeV⁻¹, P_KSVZ = ${formatSci(r.powerKsvzW)} W | P_DFSZ = ${formatSci(r.powerDfszW)} W`,
    ].join('\n')
  }
  if (activeTab.value === 'arxiv' && parsedArxiv.value) {
    const r = parsedArxiv.value
    return [
      '### arXiv 快速解析记录',
      `- ID: ${r.id}`,
      `- Abstract: ${r.absUrl}`,
      `- PDF: ${r.pdfUrl}`,
      `- alphaXiv: ${r.alphaXivUrl}`,
      `- INSPIRE-HEP: ${r.inspireSearchUrl}`,
    ].join('\n')
  }
  return ''
}

let copiedSummaryTimer = null
let copiedBibTimer = null
let copiedLatexTimer = null

async function copyActiveSummary() {
  const text = buildActiveSummaryMarkdown()
  if (!text || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(text)
    copiedSummary.value = true
    if (copiedSummaryTimer) clearTimeout(copiedSummaryTimer)
    copiedSummaryTimer = setTimeout(() => { copiedSummary.value = false; copiedSummaryTimer = null }, 2000)
  } catch {
    copiedSummary.value = false
  }
}

async function copyBibtexStub() {
  if (!parsedArxiv.value || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(parsedArxiv.value.bibtexStub)
    copiedBib.value = true
    if (copiedBibTimer) clearTimeout(copiedBibTimer)
    copiedBibTimer = setTimeout(() => { copiedBib.value = false; copiedBibTimer = null }, 2000)
  } catch {
    copiedBib.value = false
  }
}

async function copyLatexStub() {
  if (!parsedArxiv.value?.inspireLatexStub || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(parsedArxiv.value.inspireLatexStub)
    copiedLatex.value = true
    if (copiedLatexTimer) clearTimeout(copiedLatexTimer)
    copiedLatexTimer = setTimeout(() => { copiedLatex.value = false; copiedLatexTimer = null }, 2000)
  } catch {
    copiedLatex.value = false
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('labhub:open-hep-tools', openDrawer)
    window.addEventListener('keydown', onKeydown)
  }
})

onBeforeUnmount(() => {
  if (copiedSummaryTimer) { clearTimeout(copiedSummaryTimer); copiedSummaryTimer = null }
  if (copiedBibTimer) { clearTimeout(copiedBibTimer); copiedBibTimer = null }
  if (copiedLatexTimer) { clearTimeout(copiedLatexTimer); copiedLatexTimer = null }
  if (typeof window !== 'undefined') {
    window.removeEventListener('labhub:open-hep-tools', openDrawer)
    window.removeEventListener('keydown', onKeydown)
  }
})
</script>

<template>
  <Teleport to="body" :disabled="!isBrowser">
    <div
      v-if="isOpen"
      class="hep-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="高能物理快捷工具抽屉"
      @click.self="closeDrawer"
    >
      <aside ref="drawerRef" class="hep-drawer">
        <header class="drawer-head">
          <div>
            <span class="drawer-eyebrow">HEP WORKSPACE UTILITY · ℏ = c = kB = 1</span>
            <h2>高能物理离线计算抽屉</h2>
          </div>
          <button type="button" class="drawer-close" aria-label="关闭工具抽屉" @click="closeDrawer">×</button>
        </header>

        <div class="drawer-tabs" role="tablist" aria-label="计算模块切换">
          <button type="button" role="tab" :aria-selected="activeTab === 'units'" :class="{ active: activeTab === 'units' }" @click="activeTab = 'units'">自然单位</button>
          <button type="button" role="tab" :aria-selected="activeTab === 'kinematics'" :class="{ active: activeTab === 'kinematics' }" @click="activeTab = 'kinematics'">运动学与反冲</button>
          <button type="button" role="tab" :aria-selected="activeTab === 'gw'" :class="{ active: activeTab === 'gw' }" @click="activeTab = 'gw'">相变引力波</button>
          <button type="button" role="tab" :aria-selected="activeTab === 'collider'" :class="{ active: activeTab === 'collider' }" @click="activeTab = 'collider'">对撞机 Z_A</button>
          <button type="button" role="tab" :aria-selected="activeTab === 'cevns'" :class="{ active: activeTab === 'cevns' }" @click="activeTab = 'cevns'">CEνNS</button>
          <button type="button" role="tab" :aria-selected="activeTab === 'axion'" :class="{ active: activeTab === 'axion' }" @click="activeTab = 'axion'">轴子/超轻DM</button>
          <button type="button" role="tab" :aria-selected="activeTab === 'arxiv'" :class="{ active: activeTab === 'arxiv' }" @click="activeTab = 'arxiv'">arXiv 速查</button>
        </div>

        <div v-if="activeTab === 'units'" class="drawer-body">
          <section class="calc-card">
            <h3>能标 / 质量换算</h3>
            <div class="preset-row">
              <button v-for="p in energyPresets" :key="p.label" type="button" class="preset-chip" @click="energyValue = p.value; energyUnit = p.unit">{{ p.label }}</button>
            </div>
            <div class="input-row">
              <input v-model="energyValue" type="number" step="any" min="0" aria-label="能量数值" />
              <select v-model="energyUnit" aria-label="能量单位">
                <option value="eV">eV</option>
                <option value="keV">keV</option>
                <option value="MeV">MeV</option>
                <option value="GeV">GeV</option>
                <option value="TeV">TeV</option>
              </select>
            </div>
            <dl v-if="energyResult" class="result-grid">
              <div><dt>GeV</dt><dd>{{ formatSci(energyResult.GeV) }}</dd></div>
              <div><dt>eV</dt><dd>{{ formatSci(energyResult.eV) }}</dd></div>
              <div><dt>逆长度 (fm⁻¹)</dt><dd>{{ formatSci(energyResult.invFm) }}</dd></div>
              <div><dt>康普顿波长 ℏc/E (fm)</dt><dd>{{ formatSci(energyResult.wavelengthFm) }}</dd></div>
              <div><dt>角频率 E/ℏ (s⁻¹)</dt><dd>{{ formatSci(energyResult.freqPerSec) }}</dd></div>
              <div><dt>等效温度 E/kB (K)</dt><dd>{{ formatSci(energyResult.tempK) }}</dd></div>
            </dl>
          </section>

          <section class="calc-card">
            <h3>衰变宽度 Γ → 寿命 τ 与衰变长度 cτ</h3>
            <div class="input-row">
              <input v-model="widthValue" type="number" step="any" min="0" aria-label="衰变宽度数值" />
              <select v-model="widthUnit" aria-label="衰变宽度单位">
                <option value="eV">eV</option>
                <option value="keV">keV</option>
                <option value="MeV">MeV</option>
                <option value="GeV">GeV</option>
              </select>
            </div>
            <dl v-if="widthResult" class="result-grid">
              <div><dt>静止寿命 τ (s)</dt><dd>{{ formatSci(widthResult.lifetimeSec) }}</dd></div>
              <div><dt>cτ (m)</dt><dd>{{ formatSci(widthResult.ctauM) }}</dd></div>
              <div><dt>cτ (mm)</dt><dd>{{ formatSci(widthResult.ctauMm) }}</dd></div>
              <div><dt>cτ (fm)</dt><dd>{{ formatSci(widthResult.ctauFm) }}</dd></div>
            </dl>
          </section>

          <section class="calc-card">
            <h3>散射截面换算（(ℏc)² = 0.389379 GeV²·mb）</h3>
            <div class="input-row">
              <input v-model="xsecValue" type="number" step="any" min="0" aria-label="截面数值" />
              <select v-model="xsecUnit" aria-label="截面单位">
                <option value="pb">pb</option>
                <option value="fb">fb</option>
                <option value="GeV^-2">GeV⁻²</option>
                <option value="cm^2">cm²</option>
              </select>
            </div>
            <dl v-if="xsecResult" class="result-grid">
              <div><dt>GeV⁻²</dt><dd>{{ formatSci(xsecResult.gevInv2) }}</dd></div>
              <div><dt>pb</dt><dd>{{ formatSci(xsecResult.pb) }}</dd></div>
              <div><dt>fb</dt><dd>{{ formatSci(xsecResult.fb) }}</dd></div>
              <div><dt>cm²</dt><dd>{{ formatSci(xsecResult.cm2) }}</dd></div>
            </dl>
          </section>

          <button type="button" class="copy-btn full-copy" aria-live="polite" @click="copyActiveSummary">
            {{ copiedSummary ? '已复制当前计算摘要' : '复制当前计算摘要 (Markdown)' }}
          </button>
        </div>

        <div v-else-if="activeTab === 'kinematics'" class="drawer-body">
          <section class="calc-card">
            <h3>两体衰变运动学与 LLP 实验室衰变长度</h3>
            <div class="field-grid">
              <label><span>母粒子 M (GeV)</span><input v-model="decayParentGeV" type="number" step="any" min="0" /></label>
              <label><span>子粒子 m₁ (GeV)</span><input v-model="decayChild1GeV" type="number" step="any" min="0" /></label>
              <label><span>子粒子 m₂ (GeV)</span><input v-model="decayChild2GeV" type="number" step="any" min="0" /></label>
              <label><span>母粒子洛伦兹因子 γ</span><input v-model="decayGamma" type="number" step="any" min="1" /></label>
              <label class="span-2"><span>固有衰变长度 cτ (mm)</span><input v-model="decayCtauMm" type="number" step="any" min="0" /></label>
            </div>
            <dl v-if="twoBodyResult?.allowed" class="result-grid">
              <div><dt>质心系动量 p* (GeV)</dt><dd>{{ formatSci(twoBodyResult.pStarGeV) }}</dd></div>
              <div><dt>子粒子能量 E₁* / E₂* (GeV)</dt><dd>{{ formatSci(twoBodyResult.e1GeV) }} / {{ formatSci(twoBodyResult.e2GeV) }}</dd></div>
              <div><dt>子粒子速度 β₁* / β₂*</dt><dd>{{ formatSci(twoBodyResult.beta1, 3) }} / {{ formatSci(twoBodyResult.beta2, 3) }}</dd></div>
              <div><dt>实验室衰变长度 βγcτ (mm)</dt><dd>{{ formatSci(twoBodyResult.labDecayMm) }}</dd></div>
            </dl>
            <p v-else-if="twoBodyResult && !twoBodyResult.allowed" class="warn-text">
              运动学禁戒：M ≤ m₁ + m₂（阈值 {{ formatSci(twoBodyResult.thresholdGeV) }} GeV，缺口 {{ formatSci(twoBodyResult.deficitGeV) }} GeV）。
            </p>
            <p v-else class="hint-text">请输入合法质量与洛伦兹因子（M &gt; 0, m₁, m₂ ≥ 0, γ ≥ 1）。</p>
          </section>

          <section class="calc-card">
            <h3>弹性 / 非弹性暗物质核反冲最小速度 v_min</h3>
            <div class="field-grid">
              <label><span>暗物质质量 mχ (GeV)</span><input v-model="dmMassGeV" type="number" step="any" min="0" /></label>
              <label>
                <span>靶核种类</span>
                <select v-model="dmTargetId" aria-label="直接探测靶核">
                  <option v-for="t in DM_NUCLEAR_TARGETS" :key="t.id" :value="t.id">{{ t.labelZh }}</option>
                </select>
              </label>
              <label><span>核反冲能 E_R (keV)</span><input v-model="dmRecoilKeV" type="number" step="any" min="0" /></label>
              <label><span>质量劈裂 δ (keV)</span><input v-model="dmDeltaKeV" type="number" step="any" /></label>
            </div>
            <template v-if="dmRecoilResult">
              <p class="status-pill" :data-status="dmRecoilResult.statusId">{{ dmRecoilResult.statusLabelZh }}</p>
              <dl class="result-grid">
                <div><dt>最小速度 v_min (km/s)</dt><dd>{{ formatSci(dmRecoilResult.vMinKmS) }}</dd></div>
                <div><dt>逃逸截断 v_esc + v_E (km/s)</dt><dd>{{ formatSci(dmRecoilResult.vMaxKmS) }}</dd></div>
                <div><dt>约化质量 μχN (GeV)</dt><dd>{{ formatSci(dmRecoilResult.muGeV) }}</dd></div>
                <div><dt>动量转移 q (MeV)</dt><dd>{{ formatSci(dmRecoilResult.qMeV) }}</dd></div>
                <div><dt>最大可达劈裂 δ_max (keV)</dt><dd>{{ formatSci(dmRecoilResult.deltaMaxKeV) }}</dd></div>
                <div><dt>最优反冲能 E_R^opt (keV)</dt><dd>{{ formatSci(dmRecoilResult.optimalRecoilKeV) }}</dd></div>
              </dl>
              <HepPhysicsPlot
                mode="dm-recoil"
                locale="zh"
                compact
                :params="{
                  dmMassGeV,
                  targetMassGeV: selectedDmTarget.massGeV,
                  recoilKeV: dmRecoilKeV,
                  deltaKeV: dmDeltaKeV,
                }"
              />
            </template>
            <p v-else class="hint-text">请输入有效质量与反冲能（mχ &gt; 0, E_R &gt; 0）。</p>
          </section>

          <button type="button" class="copy-btn full-copy" aria-live="polite" @click="copyActiveSummary">
            {{ copiedSummary ? '已复制当前计算摘要' : '复制当前计算摘要 (Markdown)' }}
          </button>
        </div>

        <div v-else-if="activeTab === 'gw'" class="drawer-body">
          <section class="calc-card">
            <h3>一阶相变引力波峰频估算（Caprini et al.）</h3>
            <div class="preset-row">
              <button v-for="p in gwPresets" :key="p.label" type="button" class="preset-chip" @click="gwTempGeV = p.temp; gwBetaOverH = p.beta; gwWallVelocity = p.vw; gwGStar = p.g">{{ p.label }}</button>
            </div>
            <div class="field-grid">
              <label><span>相变温度 T* (GeV)</span><input v-model="gwTempGeV" type="number" step="any" min="0" /></label>
              <label><span>逆持续时间 β / H*</span><input v-model="gwBetaOverH" type="number" step="any" min="0" /></label>
              <label><span>泡壁速度 vw (0–1)</span><input v-model="gwWallVelocity" type="number" step="any" min="0" max="1" /></label>
              <label><span>相对论自由度 g*</span><input v-model="gwGStar" type="number" step="any" min="0" /></label>
            </div>
            <template v-if="gwResult">
              <p class="status-pill" :data-status="gwResult.detectorBandId">{{ gwResult.detectorBandLabelZh }}</p>
              <dl class="result-grid">
                <div><dt>声波峰频 f_sw (Hz)</dt><dd>{{ formatSci(gwResult.fSwHz) }}</dd></div>
                <div><dt>声波峰频 f_sw (mHz)</dt><dd>{{ formatSci(gwResult.fSwMHz) }}</dd></div>
                <div><dt>湍流峰频 f_turb (Hz)</dt><dd>{{ formatSci(gwResult.fTurbHz) }}</dd></div>
                <div><dt>哈勃尺度 H* (GeV)</dt><dd>{{ formatSci(gwResult.hubbleGeV) }}</dd></div>
              </dl>
              <HepPhysicsPlot
                mode="fopt-gw"
                locale="zh"
                compact
                :params="{
                  tempGeV: gwTempGeV,
                  betaOverH: gwBetaOverH,
                  wallVelocity: gwWallVelocity,
                  gStar: gwGStar,
                }"
              />
            </template>
            <p v-else class="hint-text">请输入合法相变参数：T* &gt; 0, β/H* &gt; 0, 0 &lt; vw ≤ 1, g* &gt; 0。</p>
          </section>

          <button type="button" class="copy-btn full-copy" aria-live="polite" @click="copyActiveSummary">
            {{ copiedSummary ? '已复制当前计算摘要' : '复制当前计算摘要 (Markdown)' }}
          </button>
        </div>

        <div v-else-if="activeTab === 'collider'" class="drawer-body">
          <section class="calc-card">
            <h3>对撞机事例产额与 Asimov 显著性 Z_A</h3>
            <div class="preset-row">
              <button v-for="p in colliderPresets" :key="p.label" type="button" class="preset-chip" @click="colSigFb = p.sig; colBkgFb = p.bkg; colLumiFbInv = p.lumi; colEff = p.eff; colSystPct = p.syst">{{ p.label }}</button>
            </div>
            <div class="field-grid">
              <label><span>信号截面 σ_S (fb)</span><input v-model="colSigFb" type="number" step="any" min="0" /></label>
              <label><span>本底截面 σ_B (fb)</span><input v-model="colBkgFb" type="number" step="any" min="0" /></label>
              <label><span>积分亮度 L (fb⁻¹)</span><input v-model="colLumiFbInv" type="number" step="any" min="0" /></label>
              <label><span>选择效率 ε (0–1)</span><input v-model="colEff" type="number" step="any" min="0" max="1" /></label>
              <label class="span-2"><span>本底相对系统误差 δ_B (%)</span><input v-model="colSystPct" type="number" step="any" min="0" max="99.9" /></label>
            </div>
            <template v-if="colliderResult">
              <p class="status-pill" :data-status="colliderResult.tierId">{{ colliderResult.tierLabelZh }}</p>
              <dl class="result-grid">
                <div><dt>信号事例 S</dt><dd>{{ formatSci(colliderResult.signalEvents) }}</dd></div>
                <div><dt>本底事例 B</dt><dd>{{ formatSci(colliderResult.backgroundEvents) }}</dd></div>
                <div><dt>信噪比 S / B</dt><dd>{{ Number.isFinite(colliderResult.sOverB) ? formatSci(colliderResult.sOverB) : '∞' }}</dd></div>
                <div><dt>高斯近似 S / √B</dt><dd>{{ Number.isFinite(colliderResult.zGauss) ? formatSci(colliderResult.zGauss) : '∞' }}</dd></div>
                <div><dt>Z_A (仅统计)</dt><dd>{{ Number.isFinite(colliderResult.zAsimov) ? formatSci(colliderResult.zAsimov) : '∞' }} σ</dd></div>
                <div><dt>Z_A (含系统误差)</dt><dd>{{ Number.isFinite(colliderResult.zAsimovSyst) ? formatSci(colliderResult.zAsimovSyst) : '∞' }} σ</dd></div>
              </dl>
              <HepPhysicsPlot
                mode="collider-za"
                locale="zh"
                compact
                :params="{
                  signalFb: colSigFb,
                  backgroundFb: colBkgFb,
                  luminosityFbInv: colLumiFbInv,
                  efficiency: colEff,
                  bgSystPercent: colSystPct,
                }"
              />
            </template>
            <p v-else class="hint-text">请输入合法截面、亮度与效率参数。</p>
          </section>

          <button type="button" class="copy-btn full-copy" aria-live="polite" @click="copyActiveSummary">
            {{ copiedSummary ? '已复制当前计算摘要' : '复制当前计算摘要 (Markdown)' }}
          </button>
        </div>

        <div v-else-if="activeTab === 'cevns'" class="drawer-body">
          <section class="calc-card">
            <h3>CEνNS 核反冲与轻矢量媒介 Z′</h3>
            <div class="input-grid">
              <label>E_ν (MeV)<input v-model="cevnsEnuMeV" type="text" inputmode="decimal" /></label>
              <label>靶核
                <select v-model="cevnsTargetId">
                  <option v-for="tgt in CEVNS_NUCLEAR_TARGETS" :key="tgt.id" :value="tgt.id">{{ tgt.name }}</option>
                </select>
              </label>
              <label>E_R (keV)<input v-model="cevnsErKeV" type="text" inputmode="decimal" /></label>
              <label>m_Z′ (MeV)<input v-model="cevnsMzpMeV" type="text" inputmode="decimal" /></label>
              <label>g_Z′<input v-model="cevnsGzp" type="text" inputmode="decimal" /></label>
            </div>
            <template v-if="cevnsResult">
              <dl class="result-grid">
                <div><dt>E_R,max</dt><dd>{{ formatSci(cevnsResult.erMaxKeV) }} keV</dd></div>
                <div><dt>Q_W / F²</dt><dd>{{ cevnsResult.qW.toFixed(1) }} · {{ cevnsResult.formFactorSq.toFixed(3) }}</dd></div>
                <div><dt>dσ/dE_R (SM)</dt><dd>{{ cevnsResult.allowed ? `${formatSci(cevnsResult.dsdErSmCm2KeV)}` : '—' }}</dd></div>
                <div><dt>SM+Z′ 增强</dt><dd>{{ cevnsResult.allowed ? `×${cevnsResult.bsmRatio.toFixed(2)}` : '禁戒' }}</dd></div>
              </dl>
              <HepPhysicsPlot
                mode="cevns-recoil"
                locale="zh"
                compact
                :params="{
                  neutrinoEnergyMeV: cevnsEnuMeV,
                  targetId: cevnsTargetId,
                  recoilKeV: cevnsErKeV,
                  zPrimeMassMeV: cevnsMzpMeV,
                  zPrimeCoupling: cevnsGzp,
                }"
              />
            </template>
            <p v-else class="hint-text">请输入合法 CEνNS 参数。</p>
          </section>
          <button type="button" class="copy-btn full-copy" aria-live="polite" @click="copyActiveSummary">
            {{ copiedSummary ? '已复制当前计算摘要' : '复制当前计算摘要 (Markdown)' }}
          </button>
        </div>

        <div v-else-if="activeTab === 'axion'" class="drawer-body">
          <section class="calc-card">
            <h3>轴子 / 超轻暗物质相干与 Haloscope</h3>
            <div class="input-grid">
              <label>m_a (eV)<input v-model="axionMassEv" type="text" inputmode="decimal" /></label>
              <label>ρ_DM (GeV/cm³)<input v-model="axionRho" type="text" inputmode="decimal" /></label>
              <label>B₀ (T)<input v-model="axionBFieldT" type="text" inputmode="decimal" /></label>
              <label>V (L)<input v-model="axionVolL" type="text" inputmode="decimal" /></label>
              <label>Q_L<input v-model="axionCavityQ" type="text" inputmode="decimal" /></label>
            </div>
            <template v-if="axionResult">
              <dl class="result-grid">
                <div><dt>ν_a</dt><dd>{{ formatSci(axionResult.freqHz) }} Hz</dd></div>
                <div><dt>λ_dB / τ_coh</dt><dd>{{ formatSci(axionResult.deBroglieWaveM) }} m · {{ formatSci(axionResult.coherenceTimeS) }} s</dd></div>
                <div><dt>|g_KSVZ|</dt><dd>{{ formatSci(axionResult.gKsvzGeVInv) }} GeV⁻¹</dd></div>
                <div><dt>P_KSVZ</dt><dd>{{ formatSci(axionResult.powerKsvzW) }} W</dd></div>
              </dl>
              <HepPhysicsPlot
                mode="axion-dm"
                locale="zh"
                compact
                :params="{
                  massEv: axionMassEv,
                  localRhoGeVCm3: axionRho,
                  virialVelKmS: axionVelKmS,
                  bFieldTesla: axionBFieldT,
                  cavityVolL: axionVolL,
                  cavityQ: axionCavityQ,
                  formFactorC: axionFormC,
                }"
              />
            </template>
            <p v-else class="hint-text">请输入合法轴子与腔体参数。</p>
          </section>
          <button type="button" class="copy-btn full-copy" aria-live="polite" @click="copyActiveSummary">
            {{ copiedSummary ? '已复制当前计算摘要' : '复制当前计算摘要 (Markdown)' }}
          </button>
        </div>

        <div v-else class="drawer-body">
          <section class="calc-card">
            <h3>输入 arXiv 编号或链接</h3>
            <input
              v-model="arxivInput"
              type="text"
              class="full-input"
              placeholder="例如 2506.10673 或 https://arxiv.org/abs/2506.10673"
              aria-label="arXiv 编号或链接"
            />
            <div v-if="parsedArxiv" class="arxiv-result">
              <div class="arxiv-links">
                <a :href="parsedArxiv.absUrl" target="_blank" rel="noopener noreferrer">arXiv 摘要 ↗</a>
                <a :href="parsedArxiv.pdfUrl" target="_blank" rel="noopener noreferrer">PDF 全文 ↗</a>
                <a :href="parsedArxiv.alphaXivUrl" target="_blank" rel="noopener noreferrer">alphaXiv ↗</a>
                <a :href="parsedArxiv.inspireSearchUrl" target="_blank" rel="noopener noreferrer">INSPIRE-HEP ↗</a>
              </div>
              <pre class="bib-preview">{{ parsedArxiv.bibtexStub }}</pre>
              <div class="arxiv-actions">
                <button type="button" class="copy-btn" aria-live="polite" @click="copyBibtexStub">
                  {{ copiedBib ? '已复制 BibTeX 骨架' : '复制 BibTeX 骨架' }}
                </button>
                <button type="button" class="copy-btn" aria-live="polite" @click="copyLatexStub">
                  {{ copiedLatex ? '已复制 INSPIRE LaTeX' : '复制 INSPIRE LaTeX (EU)' }}
                </button>
              </div>
              <button type="button" class="copy-btn summary-btn" aria-live="polite" @click="copyActiveSummary">
                {{ copiedSummary ? '已复制当前计算摘要' : '复制当前计算摘要 (Markdown)' }}
              </button>
            </div>
            <p v-else class="hint-text">请输入合法的 arXiv 编号（如 2506.10673 或 hep-ph/0404175）。</p>
          </section>
        </div>
      </aside>
    </div>
  </Teleport>
</template>

<style scoped>
.hep-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10060;
  background: rgb(8 14 24 / 48%);
  backdrop-filter: blur(6px);
  display: flex;
  justify-content: flex-end;
}

.hep-drawer {
  width: min(500px, 100vw);
  height: 100%;
  background: var(--surface, #ffffff);
  color: var(--text, #162231);
  border-left: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: -16px 0 40px rgb(0 0 0 / 22%);
}

.drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.16));
}

.drawer-eyebrow {
  display: block;
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin-bottom: 4px;
}

.drawer-head h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.drawer-close {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  background: transparent;
  color: var(--muted);
  font-size: 20px;
  cursor: pointer;
}

.drawer-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.14));
}

.drawer-tabs button {
  flex: 1 1 auto;
  min-width: 82px;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.18));
  background: transparent;
  color: var(--soft, var(--text));
  font-size: 12.5px;
  cursor: pointer;
}

.drawer-tabs button.active {
  border-color: var(--accent, #245787);
  background: color-mix(in srgb, var(--accent, #245787) 14%, transparent);
  color: var(--accent, #245787);
  font-weight: 600;
}

.drawer-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 16px 20px 28px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.calc-card {
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.16));
  background: var(--panel-solid, var(--surface));
}

.calc-card h3 {
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 600;
}

.preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.preset-chip {
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  background: var(--surface, #ffffff);
  color: var(--accent, #245787);
  font-size: 11.5px;
  cursor: pointer;
}

.input-row {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.input-row input,
.input-row select,
.full-input,
.field-grid input,
.field-grid select {
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  background: var(--surface, #ffffff);
  color: var(--text);
  font-size: 13px;
}

.input-row select {
  width: 96px;
  flex: 0 0 auto;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 12px;
}

.field-grid label {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field-grid label.span-2 {
  grid-column: span 2;
}

.field-grid span {
  font-size: 11.5px;
  color: var(--muted);
}

.status-pill {
  margin: 0 0 10px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  background: color-mix(in srgb, var(--accent, #245787) 12%, transparent);
  color: var(--accent, #245787);
}

.status-pill[data-status="blocked"],
.status-pill[data-status="below"] {
  background: color-mix(in srgb, var(--warning, #b45309) 14%, transparent);
  color: var(--warning, #b45309);
}

.result-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.result-grid div {
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--surface, #ffffff);
  border: 1px solid var(--line, rgba(41, 65, 93, 0.12));
}

.result-grid dt {
  font-size: 11px;
  color: var(--muted);
  margin-bottom: 2px;
}

.result-grid dd {
  margin: 0;
  font-family: var(--font-mono, monospace);
  font-size: 13px;
  font-weight: 600;
}

.arxiv-result {
  margin-top: 12px;
}

.arxiv-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
}

.arxiv-links a {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  color: var(--accent, #245787);
  font-size: 12.5px;
  text-decoration: none;
}

.bib-preview {
  margin: 0 0 10px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--surface, #ffffff);
  border: 1px solid var(--line, rgba(41, 65, 93, 0.16));
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  overflow-x: auto;
}

.copy-btn {
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid var(--accent, #245787);
  background: var(--accent, #245787);
  color: #ffffff;
  font-size: 12.5px;
  cursor: pointer;
}

.full-copy {
  align-self: flex-start;
}

.hint-text {
  margin: 0;
  font-size: 12.5px;
  color: var(--muted);
}

.warn-text {
  margin: 0;
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 12.5px;
  color: var(--warning, #b45309);
  background: color-mix(in srgb, var(--warning, #b45309) 12%, transparent);
}

.hep-drawer button:focus-visible,
.hep-drawer input:focus-visible,
.hep-drawer select:focus-visible,
.hep-drawer a:focus-visible {
  outline: 2px solid var(--accent, #245787);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .hep-drawer,
  .hep-drawer button,
  .hep-drawer a,
  .preset-chip,
  .copy-btn {
    transition: none !important;
    animation: none !important;
  }
}

@media print {
  .hep-drawer-backdrop {
    display: none !important;
  }
}

.arxiv-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
