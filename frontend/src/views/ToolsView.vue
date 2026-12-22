<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import PublicPageChrome from '../components/PublicPageChrome.vue'
const HepPhysicsPlot = defineAsyncComponent(() => import('../components/HepPhysicsPlot.vue'))
import { publicResources, publicContentIndexCheckedAt } from '../content/lab'
import { researchTopicResources } from '../content/researchTopicDetails'
import { syncPublicHeadMeta } from '../utils/publicHeadMeta'
import { hasQueryKeys, readQueryParam, replaceUrlPreservingState, useOptionalRoute } from '../utils/publicRouteQuery'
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

const CHECKLIST_STORAGE_KEY = 'buaa_hep_repro_checklist_v1'
const enTopicResources = shallowRef(null)
async function ensureEnTopicResources() {
  if (enTopicResources.value) return enTopicResources.value
  const mod = await import('../content/researchTopicsEn')
  enTopicResources.value = mod.researchTopicResourcesEn || {}
  return enTopicResources.value
}
import { reproductionChecklist } from '../content/learning'
import { publicBrandIdentity } from '../content/brandIdentity'
import { resourceCategoryLabelsEn, resourceDescriptionsEn } from '../content/publicI18n'
import { usePublicLocale } from '../composables/usePublicLocale'

const { isEn, locale, t } = usePublicLocale()
const route = useOptionalRoute()
watch(isEn, enabled => { if (enabled) void ensureEnTopicResources() }, { immediate: true })

const checklistEn = [
  'Research question, model definition, field content, and parameter normalizations',
  'Assumptions, approximations, perturbative order, and validity energy scale',
  'Code version or git commit, software stack, and dependency versions',
  'Input parameters, dataset DOI/version, license, and retrieval date',
  'Execution commands, random seeds (where applicable), and compute requirements',
  'Expected outputs, physical units, numerical tolerances, and execution logs',
  'Independent analytic limits or cross-check evidence from a second implementation',
  'Unfinished checks, known caveats, maintainer, and revision history',
]

const categoryFilter = ref('all')
const query = ref('')
const copiedChecklist = ref(false)
const checkedIndices = ref([])

// Interactive HEP Natural Units & arXiv Quick Lookup state
const calcTab = ref('units')
const energyValue = ref('125.1')
const energyUnit = ref('GeV')
const energyResult = computed(() => convertEnergyScale(energyValue.value, energyUnit.value))

const widthValue = ref('1e-14')
const widthUnit = ref('GeV')
const widthResult = computed(() => convertDecayWidth(widthValue.value, widthUnit.value))

const xsecValue = ref('1')
const xsecUnit = ref('pb')
const xsecResult = computed(() => convertCrossSection(xsecValue.value, xsecUnit.value))

const arxivInput = ref('2611.35653')
const parsedArxiv = computed(() => parseArxivInput(arxivInput.value))
const copiedArxivBib = ref(false)

// Two-body kinematics & elastic/inelastic DM recoil state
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

const decayPresets = [
  { label: 'H → b b̄ (LLP γ=5)', M: '125.1', m1: '4.18', m2: '4.18', gamma: '5', ctau: '100' },
  { label: 'Z → μ⁺μ⁻', M: '91.1876', m1: '0.10566', m2: '0.10566', gamma: '2', ctau: '0' },
  { label: 't → W b', M: '172.69', m1: '80.377', m2: '4.18', gamma: '3', ctau: '0' },
]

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

const dmPresets = [
  { label: 'Elastic WIMP (Xe)', m: '100', target: 'Xe', er: '20', delta: '0' },
  { label: 'iDM δ=100 keV (Xe)', m: '100', target: 'Xe', er: '50', delta: '100' },
  { label: 'iDM δ=100 keV (Ar)', m: '100', target: 'Ar', er: '50', delta: '100' },
  { label: 'Light DM 10 GeV (Si)', m: '10', target: 'Si', er: '2', delta: '0' },
]

// FOPT Gravitational Wave peak frequency estimator state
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
  { label: 'Strong EWPT (150 GeV)', temp: '150', beta: '30', vw: '0.95', g: '106.75' },
  { label: 'QCD / Dark PT (0.15 GeV)', temp: '0.15', beta: '10', vw: '0.9', g: '15' },
  { label: 'TeV BSM (2 TeV)', temp: '2000', beta: '300', vw: '0.9', g: '106.75' },
]

// Collider event yield & Asimov significance estimator state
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
  { label: 'LHC Run 3 (300 fb⁻¹)', sig: '0.25', bkg: '2.0', lumi: '300', eff: '0.65', syst: '5' },
  { label: 'HL-LHC (3000 fb⁻¹)', sig: '0.08', bkg: '1.5', lumi: '3000', eff: '0.50', syst: '5' },
  { label: 'CEPC / FCC-ee (5.6 ab⁻¹)', sig: '0.05', bkg: '0.4', lumi: '5600', eff: '0.70', syst: '1' },
  { label: 'Low-Bkg LLP (300 fb⁻¹)', sig: '0.04', bkg: '0.02', lumi: '300', eff: '0.80', syst: '0' },
]

// CEνNS nuclear recoil & light Z' mediator calculator state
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

const cevnsPresets = [
  { label: 'RELICS Reactor (3.5 MeV, Xe)', enu: '3.5', target: 'Xe131', er: '0.1', mzp: '10', gzp: '1e-5' },
  { label: 'Solar ⁸B (10 MeV, Xe)', enu: '10', target: 'Xe131', er: '0.8', mzp: '20', gzp: '2e-5' },
  { label: 'COHERENT π-DAR (30 MeV, Ar)', enu: '30', target: 'Ar40', er: '15', mzp: '50', gzp: '1e-4' },
  { label: 'CONUS+/CDEX Reactor (3.5 MeV, Ge)', enu: '3.5', target: 'Ge73', er: '0.15', mzp: '10', gzp: '0' },
]

// Axion / Ultralight DM coherence & haloscope calculator state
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

const axionPresets = [
  { label: 'Microwave Cavity (10 μeV)', m: '1e-5', rho: '0.45', v0: '220', b: '8', vol: '100', q: '1e5', c: '0.5' },
  { label: 'ADMX Run 1A (2.81 μeV)', m: '2.81e-6', rho: '0.45', v0: '220', b: '7.6', vol: '136', q: '5e4', c: '0.4' },
  { label: 'Lumped LC / DMRadio (10⁻⁸ eV)', m: '1e-8', rho: '0.45', v0: '220', b: '4', vol: '1000', q: '1e6', c: '0.2' },
  { label: 'JWST IR ALP / Dark Photon (0.2 eV)', m: '0.2', rho: '0.45', v0: '220', b: '8', vol: '100', q: '1e5', c: '0.5' },
]

const energyPresets = [
  { label: 'Higgs (125.1 GeV)', value: '125.1', unit: 'GeV' },
  { label: 'Z (91.19 GeV)', value: '91.1876', unit: 'GeV' },
  { label: 'Top (172.7 GeV)', value: '172.69', unit: 'GeV' },
  { label: '10 MeV Axion', value: '10', unit: 'MeV' },
]

const widthPresets = [
  { label: 'LLP (10⁻¹⁴ GeV)', value: '1e-14', unit: 'GeV' },
  { label: 'Γ_H (4.07 MeV)', value: '4.07', unit: 'MeV' },
  { label: 'Γ_Z (2.495 GeV)', value: '2.4955', unit: 'GeV' },
]

async function copyArxivBibtexStub() {
  if (!parsedArxiv.value) return
  try {
    await navigator.clipboard.writeText(parsedArxiv.value.bibtexStub)
    copiedArxivBib.value = true
    setTimeout(() => { copiedArxivBib.value = false }, 2200)
  } catch {
    copiedArxivBib.value = false
  }
}

const copiedArxivLatex = ref(false)
let copiedArxivLatexTimer = null

function copyArxivLatexStub() {
  if (!parsedArxiv.value?.inspireLatexStub || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return
  navigator.clipboard.writeText(parsedArxiv.value.inspireLatexStub).then(() => {
    copiedArxivLatex.value = true
    if (copiedArxivLatexTimer) clearTimeout(copiedArxivLatexTimer)
    copiedArxivLatexTimer = setTimeout(() => {
      copiedArxivLatex.value = false
    }, 1800)
  }).catch(() => {})
}

function loadChecklistState() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      checkedIndices.value = parsed.filter(n => Number.isInteger(n) && n >= 0 && n < 32)
    }
  } catch {}
}

function persistChecklistState() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIndices.value))
  } catch {}
}

function toggleChecklistItem(idx) {
  if (checkedIndices.value.includes(idx)) {
    checkedIndices.value = checkedIndices.value.filter(i => i !== idx)
  } else {
    checkedIndices.value = [...checkedIndices.value, idx].sort((a, b) => a - b)
  }
  persistChecklistState()
}

function resetChecklist() {
  checkedIndices.value = []
  persistChecklistState()
}

const mergedTools = computed(() => {
  const seen = new Map()
  for (const res of publicResources) {
    seen.set(res.url, {
      id: res.id,
      name: res.name,
      url: res.url,
      category: res.category,
      categoryLabel: isEn.value ? (resourceCategoryLabelsEn[res.category] || res.category) : res.category,
      description: isEn.value ? (resourceDescriptionsEn[res.id] || res.description) : res.description,
    })
  }
  for (const res of researchTopicResources) {
    if (seen.has(res.url)) continue
    const en = enTopicResources.value?.[res.id]
    seen.set(res.url, {
      id: res.id,
      name: res.name,
      url: res.url,
      category: res.category,
      categoryLabel: isEn.value ? (en?.category || resourceCategoryLabelsEn[res.category] || res.category) : res.category,
      description: isEn.value ? (en?.description || res.description) : res.description,
    })
  }
  return [...seen.values()]
})

const categories = computed(() => {
  const map = new Map()
  for (const item of mergedTools.value) {
    if (!map.has(item.category)) map.set(item.category, item.categoryLabel)
  }
  return [
    { id: 'all', label: t('toolsPage.allCategories') },
    ...[...map.entries()].map(([id, label]) => ({ id, label })),
  ]
})

const visibleTools = computed(() => {
  const tokens = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return mergedTools.value.filter(item => {
    if (categoryFilter.value !== 'all' && item.category !== categoryFilter.value) return false
    if (!tokens.length) return true
    const haystack = `${item.name} ${item.category} ${item.categoryLabel} ${item.description} ${item.url}`.toLowerCase()
    return tokens.every(token => haystack.includes(token))
  })
})

const activeChecklist = computed(() => (isEn.value ? checklistEn : reproductionChecklist))

async function copyChecklistMarkdown() {
  const heading = isEn.value
    ? '# HEP Phenomenology Reproducibility Checklist'
    : '# 高能粒子物理唯象研究可复现检查清单'
  const lines = [
    heading,
    '',
    ...activeChecklist.value.map((item, idx) => `- [${checkedIndices.value.includes(idx) ? 'x' : ' '}] ${item}`),
  ]
  try {
    await navigator.clipboard.writeText(lines.join('\n'))
    copiedChecklist.value = true
    setTimeout(() => { copiedChecklist.value = false }, 2200)
  } catch {
    copiedChecklist.value = false
  }
}

function updateTitle() {
  if (typeof document === 'undefined') return
  const brand = isEn.value ? t('brand.name') : publicBrandIdentity.name
  syncPublicHeadMeta({
    path: '/tools',
    title: `${t('toolsPage.pageTitle')} | ${brand}`,
    description: t('toolsPage.intro'),
    locale: locale.value,
  })
}

const calcTabOrder = ['units', 'kinematics', 'gw', 'collider', 'cevns', 'axion', 'arxiv']
const validCalcTabs = new Set(calcTabOrder)
const copiedCalcSummary = ref(false)
const copiedToolsLink = ref(false)
let copiedCalcSummaryTimer = null
let copiedToolsLinkTimer = null

function buildActiveCalcSummary() {
  const en = isEn.value
  const tab = calcTab.value
  if (tab === 'units') {
    const lines = [en ? '## HEP Natural Units Summary' : '## 高能物理自然单位制换算摘要']
    if (energyResult.value) {
      lines.push(`- Energy: ${energyValue.value} ${energyUnit.value} -> ${formatSci(energyResult.value.GeV)} GeV | λ = ${formatSci(energyResult.value.wavelengthFm)} fm | T = ${formatSci(energyResult.value.tempK)} K | f = ${formatSci(energyResult.value.freqPerSec)} Hz`)
    }
    if (widthResult.value) {
      lines.push(`- Decay Width: ${widthValue.value} ${widthUnit.value} -> τ = ${formatSci(widthResult.value.lifetimeSec)} s | cτ = ${formatSci(widthResult.value.ctauMm)} mm (${formatSci(widthResult.value.ctauM)} m)`)
    }
    if (xsecResult.value) {
      lines.push(`- Cross Section: ${xsecValue.value} ${xsecUnit.value} -> ${formatSci(xsecResult.value.pb)} pb | ${formatSci(xsecResult.value.fb)} fb | ${formatSci(xsecResult.value.cm2)} cm² | ${formatSci(xsecResult.value.gevInv2)} GeV⁻²`)
    }
    return lines.join('\n')
  }
  if (tab === 'kinematics') {
    const lines = [en ? '## Two-Body Kinematics & DM Recoil Summary' : '## 两体衰变运动学与暗物质核反冲摘要']
    if (twoBodyResult.value) {
      lines.push(`- Decay (M=${decayParentGeV.value} GeV -> ${decayChild1GeV.value} + ${decayChild2GeV.value} GeV, γ=${decayGamma.value}, cτ=${decayCtauMm.value} mm): allowed=${twoBodyResult.value.allowed}, p*=${formatSci(twoBodyResult.value.pStarGeV)} GeV, L_lab=${formatSci(twoBodyResult.value.labDecayMm)} mm`)
    }
    if (dmRecoilResult.value) {
      lines.push(`- DM Recoil (m_χ=${dmMassGeV.value} GeV, target=${selectedDmTarget.value.id}, E_R=${dmRecoilKeV.value} keV, δ=${dmDeltaKeV.value} keV): v_min=${formatSci(dmRecoilResult.value.vMinKmS)} km/s, q=${formatSci(dmRecoilResult.value.qMeV)} MeV, δ_max=${formatSci(dmRecoilResult.value.deltaMaxKeV)} keV (${en ? dmRecoilResult.value.statusLabel : dmRecoilResult.value.statusLabelZh})`)
    }
    return lines.join('\n')
  }
  if (tab === 'gw' && gwResult.value) {
    return [
      en ? '## FOPT Gravitational Wave Peak Summary' : '## 一阶相变引力波峰值频率摘要',
      `- Inputs: T* = ${gwTempGeV.value} GeV, β/H = ${gwBetaOverH.value}, v_w = ${gwWallVelocity.value}, g* = ${gwGStar.value}`,
      `- f_sw = ${formatSci(gwResult.value.fSwHz)} Hz (${formatSci(gwResult.value.fSwMHz)} mHz), f_turb = ${formatSci(gwResult.value.fTurbHz)} Hz, H* = ${formatSci(gwResult.value.hubbleHz)} Hz`,
      `- Band: ${en ? gwResult.value.detectorBandLabel : gwResult.value.detectorBandLabelZh}`,
    ].join('\n')
  }
  if (tab === 'collider' && colliderResult.value) {
    return [
      en ? '## Collider Yield & Asimov Significance Summary' : '## 对撞机事例产率与 Asimov 显著度摘要',
      `- Inputs: σ_S = ${colSigFb.value} fb, σ_B = ${colBkgFb.value} fb, L = ${colLumiFbInv.value} fb⁻¹, ε = ${colEff.value}, syst = ${colSystPct.value}%`,
      `- S = ${formatSci(colliderResult.value.signalEvents)}, B = ${formatSci(colliderResult.value.backgroundEvents)}, S/B = ${formatSci(colliderResult.value.sOverB)}`,
      `- Z_Asimov = ${formatSci(colliderResult.value.zAsimov)} σ, Z_Asimov(syst) = ${formatSci(colliderResult.value.zAsimovSyst)} σ (${en ? colliderResult.value.tierLabel : colliderResult.value.tierLabelZh})`,
    ].join('\n')
  }
  if (tab === 'cevns' && cevnsResult.value) {
    return [
      en ? "## CEνNS Recoil & Light Z' Summary" : "## CEνNS 核反冲与轻媒介子 Z' 摘要",
      `- Inputs: E_ν = ${cevnsEnuMeV.value} MeV, target = ${cevnsTargetId.value}, E_R = ${cevnsErKeV.value} keV, m_Z' = ${cevnsMzpMeV.value} MeV, g_Z' = ${cevnsGzp.value}`,
      `- E_R,max = ${formatSci(cevnsResult.value.erMaxKeV)} keV, |F(q²)|² = ${formatSci(cevnsResult.value.formFactorSq)}, dσ/dE_R (SM) = ${formatSci(cevnsResult.value.dsdErSmCm2KeV)} cm²/keV, BSM/SM = ${formatSci(cevnsResult.value.bsmRatio)}`,
    ].join('\n')
  }
  if (tab === 'axion' && axionResult.value) {
    return [
      en ? '## Axion / Ultralight DM Haloscope Summary' : '## 轴子与超轻暗物质谐振腔探测摘要',
      `- Inputs: m_a = ${axionMassEv.value} eV, ρ = ${axionRho.value} GeV/cm³, v_0 = ${axionVelKmS.value} km/s, B = ${axionBFieldT.value} T, V = ${axionVolL.value} L, Q_L = ${axionCavityQ.value}, C = ${axionFormC.value}`,
      `- f_a = ${formatSci(axionResult.value.freqGHz)} GHz, Δf = ${formatSci(axionResult.value.linewidthHz)} Hz, τ_coh = ${formatSci(axionResult.value.coherenceTimeS)} s, P_KSVZ = ${formatSci(axionResult.value.powerKsvzW)} W, P_DFSZ = ${formatSci(axionResult.value.powerDfszW)} W`,
    ].join('\n')
  }
  if (tab === 'arxiv' && parsedArxiv.value) {
    return [
      en ? '## arXiv Quick Lookup Summary' : '## arXiv 快速解析摘要',
      `- ID: ${parsedArxiv.value.id}`,
      `- Abstract: ${parsedArxiv.value.absUrl}`,
      `- PDF: ${parsedArxiv.value.pdfUrl}`,
      `- alphaXiv: ${parsedArxiv.value.alphaXivUrl}`,
      `- INSPIRE: ${parsedArxiv.value.inspireSearchUrl}`,
    ].join('\n')
  }
  return ''
}

async function copyCalcSummary() {
  const text = buildActiveCalcSummary()
  if (!text || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(text)
    copiedCalcSummary.value = true
    if (copiedCalcSummaryTimer) clearTimeout(copiedCalcSummaryTimer)
    copiedCalcSummaryTimer = setTimeout(() => { copiedCalcSummary.value = false }, 2200)
  } catch {
    copiedCalcSummary.value = false
  }
}

async function copyToolsLink() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.clipboard) return
  syncCalcTabUrl()
  try {
    await navigator.clipboard.writeText(window.location.href)
    copiedToolsLink.value = true
    if (copiedToolsLinkTimer) clearTimeout(copiedToolsLinkTimer)
  if (copiedArxivLatexTimer) clearTimeout(copiedArxivLatexTimer)
    copiedToolsLinkTimer = setTimeout(() => { copiedToolsLink.value = false }, 2200)
  } catch {
    copiedToolsLink.value = false
  }
}

function onCalcTabKeydown(event) {
  const idx = calcTabOrder.indexOf(calcTab.value)
  if (idx === -1) return
  let nextIdx = -1
  if (event.key === 'ArrowRight') nextIdx = (idx + 1) % calcTabOrder.length
  else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + calcTabOrder.length) % calcTabOrder.length
  else if (event.key === 'Home') nextIdx = 0
  else if (event.key === 'End') nextIdx = calcTabOrder.length - 1
  if (nextIdx === -1) return
  event.preventDefault()
  calcTab.value = calcTabOrder[nextIdx]
  const tabs = event.currentTarget?.querySelectorAll?.('[role="tab"]')
  tabs?.[nextIdx]?.focus?.()
}

function applyToolsQuery(source) {
  const tabParam = readQueryParam(source, 'tab')
  const catParam = readQueryParam(source, 'cat')
  const qParam = readQueryParam(source, 'q')
  const arxivParam = readQueryParam(source, 'arxiv')
  const parsedParam = arxivParam ? parseArxivInput(arxivParam) : null
  if (parsedParam) {
    arxivInput.value = parsedParam.id
  }
  if (tabParam && validCalcTabs.has(tabParam)) {
    calcTab.value = tabParam
  } else if (parsedParam) {
    calcTab.value = 'arxiv'
  } else {
    calcTab.value = 'units'
  }
  const validCats = new Set(categories.value.map(c => c.id))
  categoryFilter.value = catParam && validCats.has(catParam) ? catParam : 'all'
  query.value = qParam || ''
}

if (hasQueryKeys(route?.query)) {
  applyToolsQuery(route.query)
}

function syncCalcTabUrl() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return
  const params = new URLSearchParams(window.location.search)
  if (calcTab.value === 'units') params.delete('tab')
  else params.set('tab', calcTab.value)
  if (categoryFilter.value === 'all') params.delete('cat')
  else params.set('cat', categoryFilter.value)
  if (!query.value.trim()) params.delete('q')
  else params.set('q', query.value.trim())
  const parsedNow = calcTab.value === 'arxiv' ? parseArxivInput(arxivInput.value) : null
  if (calcTab.value === 'arxiv' && parsedNow && parsedNow.id !== '2611.35653') {
    params.set('arxiv', parsedNow.id)
  } else {
    params.delete('arxiv')
  }
  const qs = params.toString()
  const nextUrl = `${window.location.pathname}${qs ? '?' + qs : ''}${window.location.hash || ''}`
  replaceUrlPreservingState(nextUrl)
}

function handlePopState() {
  if (typeof window === 'undefined') return
  applyToolsQuery(new URLSearchParams(window.location.search))
}

onMounted(() => {
  loadChecklistState()
  updateTitle()
  if (hasQueryKeys(route?.query)) {
    applyToolsQuery(route.query)
  } else if (typeof window !== 'undefined' && window.location.search) {
    applyToolsQuery(new URLSearchParams(window.location.search))
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', handlePopState)
  }
})

onBeforeUnmount(() => {
  if (copiedCalcSummaryTimer) clearTimeout(copiedCalcSummaryTimer)
  if (copiedToolsLinkTimer) clearTimeout(copiedToolsLinkTimer)
  if (typeof window !== 'undefined') {
    window.removeEventListener('popstate', handlePopState)
  }
})

if (route) {
  watch(() => route.fullPath, () => {
    applyToolsQuery(route.query)
  })
}
watch([calcTab, categoryFilter, query, arxivInput], syncCalcTabUrl)
watch(locale, updateTitle)
</script>

<template>
  <main class="tools-page">
    <PublicPageChrome active="tools" />

    <nav class="breadcrumb" :aria-label="isEn ? 'Breadcrumb' : '面包屑'">
      <router-link to="/">{{ isEn ? t('brand.name') : publicBrandIdentity.name }}</router-link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ t('toolsPage.heading') }}</span>
    </nav>

    <header class="page-hero">
      <p class="eyebrow">{{ t('toolsPage.eyebrow') }}</p>
      <h1 id="main-heading" tabindex="-1">{{ t('toolsPage.heading') }}</h1>
      <p class="hero-lead">{{ t('toolsPage.intro') }}</p>
      <p class="checked-note">{{ t('toolsPage.checkedPrefix') }}{{ publicContentIndexCheckedAt }} · {{ t('toolsPage.disclaimer') }}</p>
    </header>

    <section class="tools-directory" :aria-label="t('toolsPage.directoryHeading')">
      <div class="section-head">
        <div>
          <p class="eyebrow">01 / CURATED HEP RESOURCES</p>
          <h2>{{ t('toolsPage.directoryHeading') }}</h2>
        </div>
        <span class="count-badge" role="status" aria-live="polite">{{ visibleTools.length }} / {{ mergedTools.length }}</span>
      </div>

      <div class="tools-controls">
        <label class="tool-search">
          <span class="sr-only">{{ t('toolsPage.searchPlaceholder') }}</span>
          <input
            v-model="query"
            type="search"
            :placeholder="t('toolsPage.searchPlaceholder')"
            @keydown.escape="query = ''"
          />
        </label>
        <div class="category-pills" role="group" :aria-label="t('toolsPage.categoryAria')">
          <button
            v-for="cat in categories"
            :key="cat.id"
            type="button"
            :class="{ selected: categoryFilter === cat.id }"
            :aria-pressed="categoryFilter === cat.id"
            @click="categoryFilter = cat.id"
          >
            {{ cat.label }}
          </button>
        </div>
      </div>

      <div v-if="visibleTools.length" class="tools-grid">
        <a
          v-for="tool in visibleTools"
          :key="tool.id"
          :href="tool.url"
          target="_blank"
          rel="noopener noreferrer"
          class="tool-card"
        >
          <span class="tool-cat">{{ tool.categoryLabel }}</span>
          <h3>{{ tool.name }} <span aria-hidden="true">↗</span></h3>
          <p>{{ tool.description }}</p>
          <small class="tool-url">{{ tool.url }}</small>
        </a>
      </div>
      <div v-else class="empty-state">
        <p>{{ t('toolsPage.empty') }}</p>
        <button type="button" class="button secondary" @click="categoryFilter = 'all'; query = ''">
          {{ t('toolsPage.resetFilters') }}
        </button>
      </div>
    </section>

    <section id="hep-calculator" class="hep-calc-section" :aria-label="t('toolsPage.calcHeading')">
      <div class="section-head">
        <div>
          <p class="eyebrow">{{ t('toolsPage.calcEyebrow') }}</p>
          <h2>{{ t('toolsPage.calcHeading') }}</h2>
          <p class="section-intro">{{ t('toolsPage.calcIntro') }}</p>
        </div>
        <div class="calc-tabs" role="tablist" :aria-label="t('toolsPage.calcHeading')" @keydown="onCalcTabKeydown">
          <button
            type="button"
            role="tab"
            :aria-selected="calcTab === 'units'"
            :class="{ selected: calcTab === 'units' }"
            @click="calcTab = 'units'"
          >
            {{ t('toolsPage.calcTabUnits') }}
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="calcTab === 'kinematics'"
            :class="{ selected: calcTab === 'kinematics' }"
            @click="calcTab = 'kinematics'"
          >
            {{ t('toolsPage.calcTabKinematics') }}
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="calcTab === 'gw'"
            :class="{ selected: calcTab === 'gw' }"
            @click="calcTab = 'gw'"
          >
            {{ t('toolsPage.calcTabGw') }}
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="calcTab === 'collider'"
            :class="{ selected: calcTab === 'collider' }"
            @click="calcTab = 'collider'"
          >
            {{ t('toolsPage.calcTabCollider') }}
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="calcTab === 'cevns'"
            :class="{ selected: calcTab === 'cevns' }"
            @click="calcTab = 'cevns'"
          >
            {{ t('toolsPage.calcTabCevns') }}
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="calcTab === 'axion'"
            :class="{ selected: calcTab === 'axion' }"
            @click="calcTab = 'axion'"
          >
            {{ t('toolsPage.calcTabAxion') }}
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="calcTab === 'arxiv'"
            :class="{ selected: calcTab === 'arxiv' }"
            @click="calcTab = 'arxiv'"
          >
            {{ t('toolsPage.calcTabArxiv') }}
          </button>
        </div>
      </div>

      <div class="calc-utility-actions">
        <button type="button" class="button secondary calc-summary-btn" aria-live="polite" @click="copyCalcSummary">
          {{ copiedCalcSummary ? (isEn ? 'Copied Summary' : '已复制计算摘要') : (isEn ? 'Copy Summary' : '复制当前计算摘要') }}
        </button>
        <button type="button" class="button secondary calc-link-btn" aria-live="polite" @click="copyToolsLink">
          {{ copiedToolsLink ? (isEn ? 'Copied Link' : '已复制工具链接') : (isEn ? 'Copy Link' : '复制工具链接') }}
        </button>
      </div>

      <div v-if="calcTab === 'units'" class="calc-grid">
        <article class="calc-card">
          <h3>{{ t('toolsPage.calcEnergyHeading') }}</h3>
          <div class="calc-input-row">
            <input v-model="energyValue" type="text" inputmode="decimal" :aria-label="t('toolsPage.calcEnergyHeading')" />
            <select v-model="energyUnit" :aria-label="isEn ? 'Energy unit' : '能量单位'">
              <option value="eV">eV</option>
              <option value="keV">keV</option>
              <option value="MeV">MeV</option>
              <option value="GeV">GeV</option>
              <option value="TeV">TeV</option>
            </select>
          </div>
          <div class="calc-presets">
            <span class="preset-label">{{ t('toolsPage.calcPresetsLabel') }}</span>
            <button
              v-for="p in energyPresets"
              :key="p.label"
              type="button"
              class="preset-pill"
              @click="energyValue = p.value; energyUnit = p.unit"
            >
              {{ p.label }}
            </button>
          </div>
          <dl v-if="energyResult" class="calc-results">
            <div><dt>GeV</dt><dd>{{ formatSci(energyResult.GeV) }}</dd></div>
            <div><dt>fm⁻¹</dt><dd>{{ formatSci(energyResult.invFm) }}</dd></div>
            <div><dt>λ = ℏc/E (fm)</dt><dd>{{ formatSci(energyResult.wavelengthFm) }}</dd></div>
            <div><dt>T = E/kB (K)</dt><dd>{{ formatSci(energyResult.tempK) }}</dd></div>
            <div><dt>ν = E/ℏ (s⁻¹)</dt><dd>{{ formatSci(energyResult.freqPerSec) }}</dd></div>
          </dl>
          <p v-else class="calc-error">{{ t('toolsPage.calcInvalidNumber') }}</p>
        </article>

        <article class="calc-card">
          <h3>{{ t('toolsPage.calcWidthHeading') }}</h3>
          <div class="calc-input-row">
            <input v-model="widthValue" type="text" inputmode="decimal" :aria-label="t('toolsPage.calcWidthHeading')" />
            <select v-model="widthUnit" :aria-label="isEn ? 'Decay width unit' : '衰变宽度单位'">
              <option value="eV">eV</option>
              <option value="keV">keV</option>
              <option value="MeV">MeV</option>
              <option value="GeV">GeV</option>
            </select>
          </div>
          <div class="calc-presets">
            <span class="preset-label">{{ t('toolsPage.calcPresetsLabel') }}</span>
            <button
              v-for="p in widthPresets"
              :key="p.label"
              type="button"
              class="preset-pill"
              @click="widthValue = p.value; widthUnit = p.unit"
            >
              {{ p.label }}
            </button>
          </div>
          <dl v-if="widthResult" class="calc-results">
            <div><dt>τ (s)</dt><dd>{{ formatSci(widthResult.lifetimeSec) }}</dd></div>
            <div><dt>cτ (m)</dt><dd>{{ formatSci(widthResult.ctauM) }}</dd></div>
            <div><dt>cτ (mm)</dt><dd>{{ formatSci(widthResult.ctauMm) }}</dd></div>
            <div><dt>cτ (fm)</dt><dd>{{ formatSci(widthResult.ctauFm) }}</dd></div>
          </dl>
          <p v-else class="calc-error">{{ t('toolsPage.calcInvalidNumber') }}</p>
        </article>

        <article class="calc-card">
          <h3>{{ t('toolsPage.calcXsecHeading') }}</h3>
          <div class="calc-input-row">
            <input v-model="xsecValue" type="text" inputmode="decimal" :aria-label="t('toolsPage.calcXsecHeading')" />
            <select v-model="xsecUnit" :aria-label="isEn ? 'Cross section unit' : '散射截面单位'">
              <option value="pb">pb</option>
              <option value="fb">fb</option>
              <option value="mb">mb</option>
              <option value="GeV^-2">GeV⁻²</option>
              <option value="cm^2">cm²</option>
            </select>
          </div>
          <dl v-if="xsecResult" class="calc-results">
            <div><dt>pb</dt><dd>{{ formatSci(xsecResult.pb) }}</dd></div>
            <div><dt>fb</dt><dd>{{ formatSci(xsecResult.fb) }}</dd></div>
            <div><dt>GeV⁻²</dt><dd>{{ formatSci(xsecResult.gevInv2) }}</dd></div>
            <div><dt>cm²</dt><dd>{{ formatSci(xsecResult.cm2) }}</dd></div>
          </dl>
          <p v-else class="calc-error">{{ t('toolsPage.calcInvalidNumber') }}</p>
        </article>
      </div>

      <div v-else-if="calcTab === 'kinematics'" class="calc-grid calc-grid-two">
        <article class="calc-card">
          <h3>{{ t('toolsPage.calcDecayHeading') }}</h3>
          <p class="calc-subintro">{{ t('toolsPage.calcDecayIntro') }}</p>
          <div class="calc-presets">
            <span class="preset-label">{{ t('toolsPage.calcPresetsLabel') }}</span>
            <button
              v-for="p in decayPresets"
              :key="p.label"
              type="button"
              class="preset-pill"
              @click="decayParentGeV = p.M; decayChild1GeV = p.m1; decayChild2GeV = p.m2; decayGamma = p.gamma; decayCtauMm = p.ctau"
            >
              {{ p.label }}
            </button>
          </div>
          <div class="calc-form-grid">
            <label class="calc-field">
              <span>{{ t('toolsPage.calcParentMassLabel') }}</span>
              <input v-model="decayParentGeV" type="text" inputmode="decimal" />
            </label>
            <label class="calc-field">
              <span>{{ t('toolsPage.calcChild1MassLabel') }}</span>
              <input v-model="decayChild1GeV" type="text" inputmode="decimal" />
            </label>
            <label class="calc-field">
              <span>{{ t('toolsPage.calcChild2MassLabel') }}</span>
              <input v-model="decayChild2GeV" type="text" inputmode="decimal" />
            </label>
            <label class="calc-field">
              <span>{{ t('toolsPage.calcBoostGammaLabel') }}</span>
              <input v-model="decayGamma" type="text" inputmode="decimal" />
            </label>
            <label class="calc-field">
              <span>{{ t('toolsPage.calcProperCtauLabel') }}</span>
              <input v-model="decayCtauMm" type="text" inputmode="decimal" />
            </label>
          </div>
          <dl v-if="twoBodyResult?.allowed" class="calc-results">
            <div><dt>p* (GeV)</dt><dd>{{ formatSci(twoBodyResult.pStarGeV) }}</dd></div>
            <div><dt>E₁* (GeV)</dt><dd>{{ formatSci(twoBodyResult.e1GeV) }}</dd></div>
            <div><dt>E₂* (GeV)</dt><dd>{{ formatSci(twoBodyResult.e2GeV) }}</dd></div>
            <div><dt>β₁* / β₂*</dt><dd>{{ formatSci(twoBodyResult.beta1, 3) }} / {{ formatSci(twoBodyResult.beta2, 3) }}</dd></div>
            <div><dt>L_lab = βγcτ (mm)</dt><dd>{{ formatSci(twoBodyResult.labDecayMm) }}</dd></div>
          </dl>
          <p v-else-if="twoBodyResult && !twoBodyResult.allowed" class="calc-error">
            {{ isEn ? `Kinematically forbidden: M ≤ m₁ + m₂ (threshold ${formatSci(twoBodyResult.thresholdGeV)} GeV).` : `运动学禁戒：M ≤ m₁ + m₂（阈值 ${formatSci(twoBodyResult.thresholdGeV)} GeV）。` }}
          </p>
          <p v-else class="calc-error">{{ t('toolsPage.calcDecayInvalid') }}</p>
        </article>

        <article class="calc-card">
          <div class="calc-wide-head">
            <div>
              <h3>{{ t('toolsPage.calcDmHeading') }}</h3>
              <p class="calc-subintro">{{ t('toolsPage.calcDmIntro') }}</p>
            </div>
            <span v-if="dmRecoilResult" class="calc-tier-badge" :data-tier="dmRecoilResult.statusId">
              {{ isEn ? dmRecoilResult.statusLabel : dmRecoilResult.statusLabelZh }}
            </span>
          </div>
          <div class="calc-presets">
            <span class="preset-label">{{ t('toolsPage.calcPresetsLabel') }}</span>
            <button
              v-for="p in dmPresets"
              :key="p.label"
              type="button"
              class="preset-pill"
              @click="dmMassGeV = p.m; dmTargetId = p.target; dmRecoilKeV = p.er; dmDeltaKeV = p.delta"
            >
              {{ p.label }}
            </button>
          </div>
          <div class="calc-form-grid">
            <label class="calc-field">
              <span>{{ t('toolsPage.calcDmMassLabel') }}</span>
              <input v-model="dmMassGeV" type="text" inputmode="decimal" />
            </label>
            <label class="calc-field">
              <span>{{ t('toolsPage.calcDmTargetLabel') }}</span>
              <select v-model="dmTargetId" :aria-label="t('toolsPage.calcDmTargetLabel')">
                <option v-for="target in DM_NUCLEAR_TARGETS" :key="target.id" :value="target.id">
                  {{ isEn ? target.label : target.labelZh }}
                </option>
              </select>
            </label>
            <label class="calc-field">
              <span>{{ t('toolsPage.calcDmRecoilLabel') }}</span>
              <input v-model="dmRecoilKeV" type="text" inputmode="decimal" />
            </label>
            <label class="calc-field">
              <span>{{ t('toolsPage.calcDmDeltaLabel') }}</span>
              <input v-model="dmDeltaKeV" type="text" inputmode="decimal" />
            </label>
          </div>
          <dl v-if="dmRecoilResult" class="calc-results">
            <div><dt>v_min (km/s)</dt><dd>{{ formatSci(dmRecoilResult.vMinKmS) }}</dd></div>
            <div><dt>v_esc + v_E (km/s)</dt><dd>{{ formatSci(dmRecoilResult.vMaxKmS) }}</dd></div>
            <div><dt>μχN (GeV)</dt><dd>{{ formatSci(dmRecoilResult.muGeV) }}</dd></div>
            <div><dt>q (MeV)</dt><dd>{{ formatSci(dmRecoilResult.qMeV) }}</dd></div>
            <div><dt>δ_max (keV)</dt><dd>{{ formatSci(dmRecoilResult.deltaMaxKeV) }}</dd></div>
            <div><dt>E_R^opt (keV)</dt><dd>{{ formatSci(dmRecoilResult.optimalRecoilKeV) }}</dd></div>
          </dl>
          <p v-else class="calc-error">{{ t('toolsPage.calcDmInvalid') }}</p>
          <HepPhysicsPlot
            v-if="dmRecoilResult"
            mode="dm-recoil"
            :locale="locale"
            :params="{
              dmMassGeV,
              targetMassGeV: selectedDmTarget.massGeV,
              recoilKeV: dmRecoilKeV,
              deltaKeV: dmDeltaKeV,
            }"
          />
        </article>
      </div>

      <div v-else-if="calcTab === 'gw'" class="calc-card calc-wide-card">
        <div class="calc-wide-head">
          <div>
            <h3>{{ t('toolsPage.calcGwHeading') }}</h3>
            <p class="calc-subintro">{{ t('toolsPage.calcGwIntro') }}</p>
          </div>
          <span v-if="gwResult" class="calc-tier-badge" :data-tier="gwResult.detectorBandId">
            {{ isEn ? gwResult.detectorBandLabel : gwResult.detectorBandLabelZh }}
          </span>
        </div>
        <div class="calc-presets">
          <span class="preset-label">{{ t('toolsPage.calcPresetsLabel') }}</span>
          <button
            v-for="p in gwPresets"
            :key="p.label"
            type="button"
            class="preset-pill"
            @click="gwTempGeV = p.temp; gwBetaOverH = p.beta; gwWallVelocity = p.vw; gwGStar = p.g"
          >
            {{ p.label }}
          </button>
        </div>
        <div class="calc-form-grid">
          <label class="calc-field">
            <span>{{ t('toolsPage.calcGwTempLabel') }}</span>
            <input v-model="gwTempGeV" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcGwBetaLabel') }}</span>
            <input v-model="gwBetaOverH" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcGwVwLabel') }}</span>
            <input v-model="gwWallVelocity" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcGwGstarLabel') }}</span>
            <input v-model="gwGStar" type="text" inputmode="decimal" />
          </label>
        </div>
        <dl v-if="gwResult" class="calc-results calc-results-cols">
          <div><dt>f_sw (Hz)</dt><dd>{{ formatSci(gwResult.fSwHz) }}</dd></div>
          <div><dt>f_sw (mHz)</dt><dd>{{ formatSci(gwResult.fSwMHz) }}</dd></div>
          <div><dt>f_turb (Hz)</dt><dd>{{ formatSci(gwResult.fTurbHz) }}</dd></div>
          <div><dt>H* (GeV)</dt><dd>{{ formatSci(gwResult.hubbleGeV) }}</dd></div>
          <div><dt>H* / ℏ (s⁻¹)</dt><dd>{{ formatSci(gwResult.hubbleHz) }}</dd></div>
        </dl>
        <p v-else class="calc-error">{{ t('toolsPage.calcGwInvalid') }}</p>
        <HepPhysicsPlot
          v-if="gwResult"
          mode="fopt-gw"
          :locale="locale"
          :params="{
            tempGeV: gwTempGeV,
            betaOverH: gwBetaOverH,
            wallVelocity: gwWallVelocity,
            gStar: gwGStar,
          }"
        />
      </div>

      <div v-else-if="calcTab === 'collider'" class="calc-card calc-wide-card">
        <div class="calc-wide-head">
          <div>
            <h3>{{ t('toolsPage.calcColliderHeading') }}</h3>
            <p class="calc-subintro">{{ t('toolsPage.calcColliderIntro') }}</p>
          </div>
          <span v-if="colliderResult" class="calc-tier-badge" :data-tier="colliderResult.tierId">
            {{ isEn ? colliderResult.tierLabel : colliderResult.tierLabelZh }}
          </span>
        </div>
        <div class="calc-presets">
          <span class="preset-label">{{ t('toolsPage.calcPresetsLabel') }}</span>
          <button
            v-for="p in colliderPresets"
            :key="p.label"
            type="button"
            class="preset-pill"
            @click="colSigFb = p.sig; colBkgFb = p.bkg; colLumiFbInv = p.lumi; colEff = p.eff; colSystPct = p.syst"
          >
            {{ p.label }}
          </button>
        </div>
        <div class="calc-form-grid">
          <label class="calc-field">
            <span>{{ t('toolsPage.calcSigLabel') }}</span>
            <input v-model="colSigFb" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcBkgLabel') }}</span>
            <input v-model="colBkgFb" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcLumiLabel') }}</span>
            <input v-model="colLumiFbInv" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcEffLabel') }}</span>
            <input v-model="colEff" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcSystLabel') }}</span>
            <input v-model="colSystPct" type="text" inputmode="decimal" />
          </label>
        </div>
        <dl v-if="colliderResult" class="calc-results calc-results-cols">
          <div><dt>S (events)</dt><dd>{{ formatSci(colliderResult.signalEvents) }}</dd></div>
          <div><dt>B (events)</dt><dd>{{ formatSci(colliderResult.backgroundEvents) }}</dd></div>
          <div><dt>S / B</dt><dd>{{ Number.isFinite(colliderResult.sOverB) ? formatSci(colliderResult.sOverB) : '∞' }}</dd></div>
          <div><dt>S / √B</dt><dd>{{ Number.isFinite(colliderResult.zGauss) ? formatSci(colliderResult.zGauss) : '∞' }}</dd></div>
          <div><dt>Z_A (stat)</dt><dd>{{ Number.isFinite(colliderResult.zAsimov) ? formatSci(colliderResult.zAsimov) : '∞' }} σ</dd></div>
          <div><dt>Z_A (stat+syst)</dt><dd>{{ Number.isFinite(colliderResult.zAsimovSyst) ? formatSci(colliderResult.zAsimovSyst) : '∞' }} σ</dd></div>
        </dl>
        <p v-else class="calc-error">{{ t('toolsPage.calcColliderInvalid') }}</p>
        <HepPhysicsPlot
          v-if="colliderResult"
          mode="collider-za"
          :locale="locale"
          :params="{
            signalFb: colSigFb,
            backgroundFb: colBkgFb,
            luminosityFbInv: colLumiFbInv,
            efficiency: colEff,
            bgSystPercent: colSystPct,
          }"
        />
      </div>

      <div v-else-if="calcTab === 'cevns'" class="calc-card calc-card-wide">
        <h3>{{ t('toolsPage.calcCevnsHeading') }}</h3>
        <p class="calc-card-intro">{{ t('toolsPage.calcCevnsIntro') }}</p>
        <div class="calc-presets">
          <span>{{ t('toolsPage.calcPresetsLabel') }}</span>
          <button
            v-for="p in cevnsPresets"
            :key="p.label"
            type="button"
            @click="cevnsEnuMeV = p.enu; cevnsTargetId = p.target; cevnsErKeV = p.er; cevnsMzpMeV = p.mzp; cevnsGzp = p.gzp"
          >
            {{ p.label }}
          </button>
        </div>
        <div class="calc-form-grid">
          <label class="calc-field">
            <span>{{ t('toolsPage.calcCevnsEnuLabel') }}</span>
            <input v-model="cevnsEnuMeV" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcCevnsTargetLabel') }}</span>
            <select v-model="cevnsTargetId">
              <option v-for="tgt in CEVNS_NUCLEAR_TARGETS" :key="tgt.id" :value="tgt.id">
                {{ isEn ? tgt.labelEn : tgt.labelZh }}
              </option>
            </select>
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcCevnsErLabel') }}</span>
            <input v-model="cevnsErKeV" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcCevnsMzpLabel') }}</span>
            <input v-model="cevnsMzpMeV" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcCevnsGzpLabel') }}</span>
            <input v-model="cevnsGzp" type="text" inputmode="decimal" />
          </label>
        </div>
        <dl v-if="cevnsResult" class="calc-results calc-results-cols">
          <div><dt>E_R,max</dt><dd>{{ formatSci(cevnsResult.erMaxKeV) }} keV</dd></div>
          <div><dt>Q_W (SM)</dt><dd>{{ cevnsResult.qW.toFixed(2) }}</dd></div>
          <div><dt>q / F_Helm²</dt><dd>{{ formatSci(cevnsResult.qMeV) }} MeV · {{ cevnsResult.formFactorSq.toFixed(3) }}</dd></div>
          <div><dt>dσ/dE_R (SM)</dt><dd>{{ cevnsResult.allowed ? `${formatSci(cevnsResult.dsdErSmCm2KeV)} cm²/keV` : '—' }}</dd></div>
          <div><dt>dσ/dE_R (SM+Z′)</dt><dd>{{ cevnsResult.allowed ? `${formatSci(cevnsResult.dsdErBsmCm2KeV)} cm²/keV (×${cevnsResult.bsmRatio.toFixed(2)})` : '—' }}</dd></div>
          <div><dt>σ_tot (SM / BSM)</dt><dd>{{ formatSci(cevnsResult.totalSmCm2) }} / {{ formatSci(cevnsResult.totalBsmCm2) }} cm²</dd></div>
        </dl>
        <p v-else class="calc-error">{{ t('toolsPage.calcCevnsInvalid') }}</p>
        <HepPhysicsPlot
          v-if="cevnsResult"
          mode="cevns-recoil"
          :locale="locale"
          :params="{
            neutrinoEnergyMeV: cevnsEnuMeV,
            targetId: cevnsTargetId,
            recoilKeV: cevnsErKeV,
            zPrimeMassMeV: cevnsMzpMeV,
            zPrimeCoupling: cevnsGzp,
          }"
        />
      </div>

      <div v-else-if="calcTab === 'axion'" class="calc-card calc-card-wide">
        <h3>{{ t('toolsPage.calcAxionHeading') }}</h3>
        <p class="calc-card-intro">{{ t('toolsPage.calcAxionIntro') }}</p>
        <div class="calc-presets">
          <span>{{ t('toolsPage.calcPresetsLabel') }}</span>
          <button
            v-for="p in axionPresets"
            :key="p.label"
            type="button"
            @click="axionMassEv = p.m; axionRho = p.rho; axionVelKmS = p.v0; axionBFieldT = p.b; axionVolL = p.vol; axionCavityQ = p.q; axionFormC = p.c"
          >
            {{ p.label }}
          </button>
        </div>
        <div class="calc-form-grid">
          <label class="calc-field">
            <span>{{ t('toolsPage.calcAxionMassLabel') }}</span>
            <input v-model="axionMassEv" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcAxionRhoLabel') }}</span>
            <input v-model="axionRho" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcAxionVelLabel') }}</span>
            <input v-model="axionVelKmS" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcAxionBLabel') }}</span>
            <input v-model="axionBFieldT" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcAxionVolLabel') }}</span>
            <input v-model="axionVolL" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcAxionQLabel') }}</span>
            <input v-model="axionCavityQ" type="text" inputmode="decimal" />
          </label>
          <label class="calc-field">
            <span>{{ t('toolsPage.calcAxionCLabel') }}</span>
            <input v-model="axionFormC" type="text" inputmode="decimal" />
          </label>
        </div>
        <dl v-if="axionResult" class="calc-results calc-results-cols">
          <div><dt>ν_a (Compton)</dt><dd>{{ formatSci(axionResult.freqHz) }} Hz ({{ formatSci(axionResult.freqGHz) }} GHz)</dd></div>
          <div><dt>λ_dB / τ_coh</dt><dd>{{ formatSci(axionResult.deBroglieWaveM) }} m · {{ formatSci(axionResult.coherenceTimeS) }} s</dd></div>
          <div><dt>Δν_a (Q_a)</dt><dd>{{ formatSci(axionResult.linewidthHz) }} Hz (Q_a = {{ formatSci(axionResult.qAxion) }})</dd></div>
          <div><dt>f_a / a₀</dt><dd>{{ formatSci(axionResult.faGeV) }} GeV · {{ formatSci(axionResult.fieldAmpGeV) }} GeV</dd></div>
          <div><dt>|g_{aγγ}| KSVZ / DFSZ</dt><dd>{{ formatSci(axionResult.gKsvzGeVInv) }} / {{ formatSci(axionResult.gDfszGeVInv) }} GeV⁻¹</dd></div>
          <div><dt>P_sig (KSVZ / DFSZ)</dt><dd>{{ formatSci(axionResult.powerKsvzW) }} / {{ formatSci(axionResult.powerDfszW) }} W</dd></div>
        </dl>
        <p v-else class="calc-error">{{ t('toolsPage.calcAxionInvalid') }}</p>
        <HepPhysicsPlot
          v-if="axionResult"
          mode="axion-dm"
          :locale="locale"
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
      </div>

      <div v-else class="arxiv-card">
        <h3>{{ t('toolsPage.calcArxivHeading') }}</h3>
        <input
          v-model="arxivInput"
          type="search"
          class="arxiv-input"
          :placeholder="t('toolsPage.calcArxivPlaceholder')"
          :aria-label="t('toolsPage.calcArxivHeading')"
        />
        <div v-if="parsedArxiv" class="arxiv-result">
          <div class="arxiv-links">
            <a :href="parsedArxiv.absUrl" target="_blank" rel="noopener noreferrer" class="button secondary">arXiv:{{ parsedArxiv.id }} ↗</a>
            <a :href="parsedArxiv.pdfUrl" target="_blank" rel="noopener noreferrer" class="button secondary">PDF ↗</a>
            <a :href="parsedArxiv.alphaXivUrl" target="_blank" rel="noopener noreferrer" class="button secondary">alphaXiv ↗</a>
            <a :href="parsedArxiv.inspireSearchUrl" target="_blank" rel="noopener noreferrer" class="button secondary">INSPIRE-HEP ↗</a>
            <button type="button" class="button primary" @click="copyArxivBibtexStub">
              {{ copiedArxivBib ? t('toolsPage.calcCopiedBib') : t('toolsPage.calcCopyBib') }}
            </button>
            <button type="button" class="button secondary" @click="copyArxivLatexStub">
              {{ copiedArxivLatex ? (isEn ? 'Copied INSPIRE LaTeX ✓' : '已复制 INSPIRE LaTeX ✓') : (isEn ? 'Copy INSPIRE LaTeX (EU)' : '复制 INSPIRE LaTeX (EU)') }}
            </button>
          </div>
          <pre class="arxiv-bib"><code>{{ parsedArxiv.bibtexStub }}</code></pre>
        </div>
        <p v-else class="calc-error">{{ t('toolsPage.calcInvalidArxiv') }}</p>
      </div>

      <p class="calc-note">{{ t('toolsPage.calcConstantsNote') }}</p>
    </section>

    <section class="checklist-section" :aria-label="t('toolsPage.checklistHeading')">
      <div class="section-head">
        <div>
          <p class="eyebrow">03 / REPRODUCIBILITY STANDARD</p>
          <h2>{{ t('toolsPage.checklistHeading') }}</h2>
          <p class="section-intro">{{ t('toolsPage.checklistIntro') }}</p>
        </div>
        <div class="checklist-actions">
          <span class="count-badge" aria-live="polite">{{ t('toolsPage.checklistProgress') }}: {{ checkedIndices.length }} / {{ activeChecklist.length }}</span>
          <button v-if="checkedIndices.length" type="button" class="button secondary" @click="resetChecklist">{{ t('toolsPage.resetChecklist') }}</button>
          <button type="button" class="button primary" @click="copyChecklistMarkdown">
            {{ copiedChecklist ? t('toolsPage.copiedChecklist') : t('toolsPage.copyChecklist') }}
          </button>
        </div>
      </div>
      <p class="checklist-hint">{{ t('toolsPage.checklistSavedHint') }}</p>
      <ol class="checklist-grid">
        <li v-for="(item, idx) in activeChecklist" :key="idx" class="checklist-item" :class="{ 'is-checked': checkedIndices.includes(idx) }">
          <label class="checklist-label">
            <input
              type="checkbox"
              class="checklist-checkbox"
              :checked="checkedIndices.includes(idx)"
              @change="toggleChecklistItem(idx)"
            />
            <span class="check-index">{{ String(idx + 1).padStart(2, '0') }}</span>
            <span class="check-text">{{ item }}</span>
          </label>
        </li>
      </ol>
    </section>

    <footer class="page-footer">
      <p>{{ t('toolsPage.footerPolicy') }}</p>
      <div class="checklist-actions">
        <router-link to="/guide" class="button primary">{{ t('nav.projectGuide') }} <span aria-hidden="true">↗</span></router-link>
        <router-link to="/" class="button secondary">{{ t('nav.backHomeShort') }}</router-link>
      </div>
    </footer>
  </main>
</template>

<style scoped>
.tools-page {
  width: min(1080px, calc(100% - 32px));
  margin: 0 auto;
  padding: 20px 0 84px;
  color: var(--text);
}

.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  font-size: 13px;
  color: var(--muted);
}

.breadcrumb a {
  color: var(--soft, var(--text));
  text-decoration: none;
}

.breadcrumb a:hover {
  color: var(--accent);
}

.page-hero {
  padding-bottom: 26px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  margin-bottom: 32px;
}

.eyebrow {
  margin: 0 0 8px;
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  letter-spacing: 0.16em;
  color: var(--accent);
}

.page-hero h1 {
  margin: 0 0 12px;
  font-size: clamp(28px, 4vw, 40px);
  line-height: 1.2;
}

.hero-lead {
  max-width: 780px;
  margin: 0 0 12px;
  color: var(--soft, var(--muted));
  font-size: 15px;
  line-height: 1.75;
}

.checked-note {
  margin: 0;
  font-size: 12.5px;
  color: var(--muted);
}

.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 18px;
}

.section-head h2 {
  margin: 0 0 6px;
  font-size: clamp(20px, 2.5vw, 26px);
}

.section-intro {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.65;
  max-width: 680px;
}

.count-badge {
  padding: 4px 10px;
  border-radius: 999px;
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
}

.tools-controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.tool-search input {
  width: min(440px, 100%);
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  background: var(--surface);
  color: var(--text);
  font-size: 14px;
}

.category-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.category-pills button {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  background: var(--surface);
  color: var(--soft, var(--text));
  font-size: 12.5px;
  cursor: pointer;
}

.category-pills button.selected,
.category-pills button:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, var(--surface));
}

.tools-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 14px;
  margin-bottom: 44px;
}

.tool-card {
  padding: 18px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  border-radius: 14px;
  background: var(--surface);
  color: var(--text);
  text-decoration: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color 0.16s ease, transform 0.16s ease;
}

.tool-card:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
}

.tool-cat {
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  color: var(--accent);
}

.tool-card h3 {
  margin: 0;
  font-size: 16px;
}

.tool-card p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--muted);
}

.tool-url {
  margin-top: auto;
  font-family: var(--font-mono, monospace);
  font-size: 11.5px;
  color: var(--muted);
  word-break: break-all;
}

.checklist-section {
  margin-bottom: 40px;
}

.checklist-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 12px;
}

.checklist-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  border-radius: 12px;
  background: var(--surface);
  font-size: 13.5px;
  line-height: 1.6;
}

.check-index {
  flex: 0 0 auto;
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  font-weight: 700;
  color: var(--accent);
}

.button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 15px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  cursor: pointer;
}

.button.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

.button.secondary {
  background: var(--surface);
  color: var(--text);
}

.empty-state {
  padding: 32px;
  text-align: center;
  border: 1px dashed var(--line, rgba(41, 65, 93, 0.28));
  border-radius: 14px;
  margin-bottom: 36px;
}

.page-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-top: 24px;
  border-top: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  color: var(--muted);
  font-size: 13px;
}

.page-footer p {
  margin: 0;
  max-width: 680px;
  line-height: 1.65;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
.checklist-actions { display:flex; flex-wrap:wrap; align-items:center; gap:10px; }
.checklist-hint { margin:0 0 14px; font-size:12.5px; color:var(--muted); }
.checklist-label { display:flex; align-items:flex-start; gap:10px; width:100%; cursor:pointer; }
.checklist-checkbox { margin-top:3px; width:16px; height:16px; accent-color:var(--accent); flex:0 0 auto; cursor:pointer; }
.checklist-item.is-checked { border-color:var(--accent); background:color-mix(in srgb, var(--accent) 8%, var(--surface, transparent)); }
.checklist-item.is-checked .check-text { text-decoration:line-through; opacity:0.78; }
.hep-calc-section {
  margin-bottom: 42px;
  scroll-margin-top: 96px;
}

.calc-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.calc-tabs button {
  padding: 8px 14px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.calc-tabs button.selected {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
  font-weight: 600;
}

.calc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}

.calc-card,
.arxiv-card {
  padding: 18px 20px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 12px;
  background: var(--surface);
}

.calc-card h3,
.arxiv-card h3 {
  margin: 0 0 12px;
  font-size: 16px;
  color: var(--text);
}

.calc-input-row {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.calc-input-row input,
.calc-input-row select,
.arxiv-input {
  padding: 8px 12px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 8px;
  background: var(--bg);
  color: var(--text);
  font: inherit;
  font-size: 14px;
}

.calc-input-row input {
  flex: 1;
  min-width: 0;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
}

.arxiv-input {
  width: 100%;
  margin-bottom: 14px;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
}

.calc-presets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
}

.preset-label {
  font-size: 12px;
  color: var(--muted);
}

.preset-pill {
  padding: 3px 9px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}

.preset-pill:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.calc-results {
  margin: 0;
  display: grid;
  gap: 6px;
}

.calc-results div {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding: 5px 0;
  border-top: 1px dashed var(--line, rgba(41, 65, 93, 0.24));
  font-size: 13px;
}

.calc-results dt {
  color: var(--muted);
}

.calc-results dd {
  margin: 0;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-weight: 600;
  color: var(--text);
}

.arxiv-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}

.arxiv-bib {
  margin: 0;
  padding: 12px 14px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 8px;
  background: var(--bg);
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12.5px;
  overflow-x: auto;
}

.calc-error {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--danger, #c45141);
}

.calc-note {
  margin: 12px 0 0;
  font-size: 12.5px;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  color: var(--muted);
}

.calc-wide-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 16px;
  margin-bottom: 12px;
}

.calc-subintro {
  margin: 4px 0 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--muted);
  max-width: 680px;
}

.calc-tier-badge {
  display: inline-flex;
  align-items: center;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--accent) 42%, var(--line));
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.calc-tier-badge[data-tier="discovery"] {
  border-color: color-mix(in srgb, #1f7a53 48%, var(--line));
  background: color-mix(in srgb, #1f7a53 14%, transparent);
  color: #1f7a53;
}

.calc-tier-badge[data-tier="below"] {
  border-color: var(--line, rgba(41, 65, 93, 0.24));
  background: transparent;
  color: var(--muted);
}

.calc-form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.calc-field {
  display: grid;
  gap: 5px;
  font-size: 12.5px;
  color: var(--muted);
}

.calc-grid-two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (max-width: 900px) { .calc-grid-two { grid-template-columns: 1fr; } }
.calc-field input, .calc-field select {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 11px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 8px;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 14px;
}

.calc-results-cols {
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 6px 20px;
}

.calc-utility-actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 0 0 18px; }
@media print {
  .calc-utility-actions { display: none !important; }
  .breadcrumb, .tools-controls, .checklist-actions, .checklist-hint, .page-footer { display:none !important; }
  .tools-page { width:100%; max-width:none; padding:0; color:#111; background:#fff; }
  .tool-card, .checklist-item { break-inside:avoid; background:#fff; border-color:#ccc; }
}

.tools-page button:focus-visible,
.tools-page a:focus-visible,
.tools-page input:focus-visible,
.tools-page select:focus-visible {
  outline: 2px solid var(--accent, #254e7a);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .tools-page *,
  .tools-page *::before,
  .tools-page *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
</style>
