<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PublicPageChrome from '../components/PublicPageChrome.vue'
const HepPhysicsPlot = defineAsyncComponent(() => import('../components/HepPhysicsPlot.vue'))
import { publicBrandIdentity } from '../content/brandIdentity'
import { directions, publications } from '../content/lab'
import { researchProjectTracks } from '../content/researchProjectGuide'
import { singlePublicationBibtex, singlePublicationLatexEu } from '../utils/publications'
import { usePublicLocale } from '../composables/usePublicLocale'
import { syncPublicHeadMeta } from '../utils/publicHeadMeta'
import { hasQueryKeys, readQueryParam, replaceUrlPreservingState, useOptionalRoute } from '../utils/publicRouteQuery'
import { isHubEnabled } from '../utils/siteMode'
import {
  GUIDE_STORAGE_KEY,
  buildProjectReportMarkdown,
  computeGuideProgress,
  normalizeGuideState,
} from '../utils/researchProjectGuide'
import {
  CEVNS_NUCLEAR_TARGETS,
  DM_NUCLEAR_TARGETS,
  computeAxionHaloscope,
  computeCevnsRecoil,
  computeInelasticDmRecoil,
  computeTwoBodyKinematics,
  estimateColliderSignificance,
  estimateFoptGwPeak,
  formatSci,
} from '../utils/hepUnits'

const { isEn, locale, t } = usePublicLocale()
const route = useOptionalRoute()
const hubEnabled = computed(() => isHubEnabled())

const activeTrackId = ref(researchProjectTracks[0].id)
const guideState = ref(normalizeGuideState({}))
const copiedReport = ref(false)
const loggedSandboxNotice = ref(false)

const activeTrack = computed(
  () => researchProjectTracks.find(item => item.id === activeTrackId.value) || researchProjectTracks[0],
)

const activeChecked = computed(() => guideState.value.checkedByTrack[activeTrack.value.id] || [])
const activeNotes = computed(() => guideState.value.notesByTrack[activeTrack.value.id] || {})
const activeMeta = computed(() => guideState.value.metaByTrack[activeTrack.value.id] || { projectTitle: '', researcherName: '' })
const progress = computed(() => computeGuideProgress(activeTrack.value, activeChecked.value))

// Live embedded sandbox states (Stage 04)
// 1) Dark matter inelastic recoil sandbox
const dmMassGeV = ref('100')
const dmTargetId = ref('Xe')
const dmRecoilKeV = ref('50')
const dmDeltaKeV = ref('100')
const selectedDmTarget = computed(() => DM_NUCLEAR_TARGETS.find(x => x.id === dmTargetId.value) || DM_NUCLEAR_TARGETS[0])
const dmResult = computed(() => computeInelasticDmRecoil({
  dmMassGeV: dmMassGeV.value,
  targetMassGeV: selectedDmTarget.value.massGeV,
  recoilKeV: dmRecoilKeV.value,
  deltaKeV: dmDeltaKeV.value,
}))

// 2) Collider LLP kinematics + Asimov Z_A sandbox
const colParentGeV = ref('125.1')
const colChild1GeV = ref('4.18')
const colChild2GeV = ref('4.18')
const colGamma = ref('5')
const colCtauMm = ref('100')
const colTwoBody = computed(() => computeTwoBodyKinematics({
  parentGeV: colParentGeV.value,
  child1GeV: colChild1GeV.value,
  child2GeV: colChild2GeV.value,
  boostGamma: colGamma.value,
  properCtauMm: colCtauMm.value,
}))
const colSigFb = ref('0.25')
const colBkgFb = ref('2.0')
const colLumi = ref('300')
const colEff = ref('0.65')
const colSyst = ref('5')
const colSignificance = computed(() => estimateColliderSignificance({
  signalFb: colSigFb.value,
  backgroundFb: colBkgFb.value,
  luminosityFbInv: colLumi.value,
  efficiency: colEff.value,
  bgSystPercent: colSyst.value,
}))

// 3) FOPT GW peak frequency sandbox
const gwTempGeV = ref('100')
const gwBetaOverH = ref('100')
const gwVw = ref('0.9')
const gwGstar = ref('106.75')
const gwResult = computed(() => estimateFoptGwPeak({
  tempGeV: gwTempGeV.value,
  betaOverH: gwBetaOverH.value,
  wallVelocity: gwVw.value,
  gStar: gwGstar.value,
}))

// 4) CEνNS & light vector Z' sandbox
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

// 5) Axion / ULDM coherence & Sikivie haloscope sandbox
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

// Verified group anchor papers for the active track's research direction (Stage 02 quick-cite)
const anchorPapers = computed(() => {
  const dir = directions.find(d => d.id === activeTrack.value.directionId)
  if (!dir) return []
  return (dir.references || [])
    .map(id => publications.find(p => p.id === id))
    .filter(Boolean)
})
const citedPaperId = ref('')
const copiedPaperBibId = ref('')
const copiedPaperLatexId = ref('')

function citeAnchorPaperToStage(stageId, paper) {
  const journal = paper.journal || (isEn.value ? 'preprint' : '预印本')
  const line = isEn.value
    ? `[Anchor Ref] arXiv:${paper.id} (${paper.year}, ${journal}) — "${paper.title}" (${(paper.authors || []).slice(0, 3).join(', ')})`
    : `[基准文献] arXiv:${paper.id}（${paper.year}，${journal}）— 《${paper.title}》（${(paper.authors || []).slice(0, 3).join(', ')}）`
  const prev = (activeNotes.value[stageId] || '').trim()
  if (prev.includes(`arXiv:${paper.id}`)) {
    citedPaperId.value = paper.id
    setTimeout(() => { if (citedPaperId.value === paper.id) citedPaperId.value = '' }, 1800)
    return
  }
  updateStageNote(stageId, prev ? `${prev}
${line}` : line)
  citedPaperId.value = paper.id
  setTimeout(() => { if (citedPaperId.value === paper.id) citedPaperId.value = '' }, 2000)
}

function paperAlphaXivUrl(paper) {
  const id = String(paper?.id || '').trim()
  return id ? `https://www.alphaxiv.org/abs/${encodeURIComponent(id)}` : ''
}

async function copyAnchorBibtex(paper) {
  if (typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(singlePublicationBibtex(paper))
    copiedPaperBibId.value = paper.id
    setTimeout(() => { if (copiedPaperBibId.value === paper.id) copiedPaperBibId.value = '' }, 2000)
  } catch {
    copiedPaperBibId.value = ''
  }
}

async function copyAnchorLatexEu(paper) {
  if (typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(singlePublicationLatexEu(paper))
    copiedPaperLatexId.value = paper.id
    setTimeout(() => { if (copiedPaperLatexId.value === paper.id) copiedPaperLatexId.value = '' }, 2000)
  } catch {
    copiedPaperLatexId.value = ''
  }
}

function loadPersistedState() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return
  try {
    const raw = localStorage.getItem(GUIDE_STORAGE_KEY)
    if (raw) guideState.value = normalizeGuideState(JSON.parse(raw))
  } catch {}
}

function savePersistedState() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(GUIDE_STORAGE_KEY, JSON.stringify(guideState.value))
  } catch {}
}

function selectTrack(trackId) {
  if (!researchProjectTracks.some(item => item.id === trackId)) return
  activeTrackId.value = trackId
  syncTrackUrl()
}

let loggedSandboxTimer = null
let copiedReportTimer = null
let copiedTrackLinkTimer = null
const copiedTrackLink = ref(false)

function onTrackTabKeydown(event) {
  const idx = researchProjectTracks.findIndex(item => item.id === activeTrack.value.id)
  if (idx === -1) return
  let nextIdx = -1
  if (event.key === 'ArrowRight') nextIdx = (idx + 1) % researchProjectTracks.length
  else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + researchProjectTracks.length) % researchProjectTracks.length
  else if (event.key === 'Home') nextIdx = 0
  else if (event.key === 'End') nextIdx = researchProjectTracks.length - 1
  if (nextIdx === -1) return
  event.preventDefault()
  selectTrack(researchProjectTracks[nextIdx].id)
  const tabs = event.currentTarget?.querySelectorAll?.('[role="tab"]')
  tabs?.[nextIdx]?.focus?.()
}

async function copyTrackLink() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.clipboard) return
  syncTrackUrl()
  try {
    await navigator.clipboard.writeText(window.location.href)
    copiedTrackLink.value = true
    if (copiedTrackLinkTimer) clearTimeout(copiedTrackLinkTimer)
    copiedTrackLinkTimer = setTimeout(() => { copiedTrackLink.value = false }, 2200)
  } catch {
    copiedTrackLink.value = false
  }
}

function applyGuideQuery(source) {
  const param = readQueryParam(source, 'track')
  activeTrackId.value = param && researchProjectTracks.some(item => item.id === param)
    ? param
    : researchProjectTracks[0].id
}

if (hasQueryKeys(route?.query)) {
  applyGuideQuery(route.query)
}

function syncTrackUrl() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return
  const params = new URLSearchParams(window.location.search)
  if (activeTrackId.value === researchProjectTracks[0].id) params.delete('track')
  else params.set('track', activeTrackId.value)
  const qs = params.toString()
  const nextUrl = `${window.location.pathname}${qs ? '?' + qs : ''}${window.location.hash || ''}`
  replaceUrlPreservingState(nextUrl)
}

function toggleTask(taskId) {
  const tid = activeTrack.value.id
  const current = new Set(guideState.value.checkedByTrack[tid] || [])
  if (current.has(taskId)) current.delete(taskId)
  else current.add(taskId)
  guideState.value = {
    ...guideState.value,
    checkedByTrack: {
      ...guideState.value.checkedByTrack,
      [tid]: [...current],
    },
  }
  savePersistedState()
}

function updateStageNote(stageId, value) {
  const tid = activeTrack.value.id
  guideState.value = {
    ...guideState.value,
    notesByTrack: {
      ...guideState.value.notesByTrack,
      [tid]: {
        ...(guideState.value.notesByTrack[tid] || {}),
        [stageId]: value,
      },
    },
  }
  savePersistedState()
}

function updateMetaField(field, value) {
  const tid = activeTrack.value.id
  guideState.value = {
    ...guideState.value,
    metaByTrack: {
      ...guideState.value.metaByTrack,
      [tid]: {
        projectTitle: activeMeta.value.projectTitle || '',
        researcherName: activeMeta.value.researcherName || '',
        [field]: value,
      },
    },
  }
  savePersistedState()
}

function resetCurrentTrack() {
  const tid = activeTrack.value.id
  const nextChecked = { ...guideState.value.checkedByTrack }
  const nextNotes = { ...guideState.value.notesByTrack }
  const nextMeta = { ...guideState.value.metaByTrack }
  delete nextChecked[tid]
  delete nextNotes[tid]
  delete nextMeta[tid]
  guideState.value = { checkedByTrack: nextChecked, notesByTrack: nextNotes, metaByTrack: nextMeta }
  savePersistedState()
}

function formatSandboxSnapshot() {
  const kind = activeTrack.value.sandboxType
  if (kind === 'dm' && dmResult.value) {
    const r = dmResult.value
    return isEn.value
      ? `[Benchmark] DM mχ=${dmMassGeV.value} GeV, target=${selectedDmTarget.value.id}, E_R=${dmRecoilKeV.value} keV, δ=${dmDeltaKeV.value} keV -> μχN=${formatSci(r.muGeV)} GeV, q=${formatSci(r.qMeV)} MeV, v_min=${formatSci(r.vMinKmS)} km/s (cutoff ${formatSci(r.vMaxKmS)} km/s, δ_max=${formatSci(r.deltaMaxKeV)} keV, ${r.statusLabel}).`
      : `[沙盒检验] 暗物质 mχ=${dmMassGeV.value} GeV，靶核=${selectedDmTarget.value.id}，E_R=${dmRecoilKeV.value} keV，δ=${dmDeltaKeV.value} keV → μχN=${formatSci(r.muGeV)} GeV，q=${formatSci(r.qMeV)} MeV，v_min=${formatSci(r.vMinKmS)} km/s（逃逸上限 ${formatSci(r.vMaxKmS)} km/s，δ_max=${formatSci(r.deltaMaxKeV)} keV，${r.statusLabelZh}）。`
  }
  if (kind === 'collider') {
    const parts = []
    if (colTwoBody.value?.allowed) {
      parts.push(
        isEn.value
          ? `[Kinematics] M=${colParentGeV.value} -> ${colChild1GeV.value}+${colChild2GeV.value} GeV: p*=${formatSci(colTwoBody.value.pStarGeV)} GeV, L_lab=${formatSci(colTwoBody.value.labDecayMm)} mm (γ=${colGamma.value}, cτ=${colCtauMm.value} mm).`
          : `[运动学] M=${colParentGeV.value} → ${colChild1GeV.value}+${colChild2GeV.value} GeV：p*=${formatSci(colTwoBody.value.pStarGeV)} GeV，实验室衰变长度 L_lab=${formatSci(colTwoBody.value.labDecayMm)} mm（γ=${colGamma.value}, cτ=${colCtauMm.value} mm）。`,
      )
    }
    if (colSignificance.value) {
      const s = colSignificance.value
      parts.push(
        isEn.value
          ? `[Significance] σ_S=${colSigFb.value} fb, σ_B=${colBkgFb.value} fb, L=${colLumi.value} fb⁻¹, ε=${colEff.value}, δ_B=${colSyst.value}% -> S=${formatSci(s.signalEvents)}, B=${formatSci(s.backgroundEvents)}, Z_A(stat)=${Number.isFinite(s.zAsimov) ? formatSci(s.zAsimov) : '∞'}σ, Z_A(stat+syst)=${Number.isFinite(s.zAsimovSyst) ? formatSci(s.zAsimovSyst) : '∞'}σ (${s.tierLabel}).`
          : `[显著性] σ_S=${colSigFb.value} fb，σ_B=${colBkgFb.value} fb，L=${colLumi.value} fb⁻¹，ε=${colEff.value}，δ_B=${colSyst.value}% → S=${formatSci(s.signalEvents)}，B=${formatSci(s.backgroundEvents)}，Z_A(统计)=${Number.isFinite(s.zAsimov) ? formatSci(s.zAsimov) : '∞'}σ，Z_A(含系统误差)=${Number.isFinite(s.zAsimovSyst) ? formatSci(s.zAsimovSyst) : '∞'}σ（${s.tierLabelZh}）。`,
      )
    }
    return parts.join('\n')
  }
  if (kind === 'gw' && gwResult.value) {
    const g = gwResult.value
    return isEn.value
      ? `[FOPT GW] T*=${gwTempGeV.value} GeV, β/H*=${gwBetaOverH.value}, vw=${gwVw.value}, g*=${gwGstar.value} -> f_sw=${formatSci(g.fSwHz)} Hz (${formatSci(g.fSwMHz)} mHz), f_turb=${formatSci(g.fTurbHz)} Hz, H*=${formatSci(g.hubbleGeV)} GeV (${g.detectorBandLabel}).`
      : `[相变引力波] T*=${gwTempGeV.value} GeV，β/H*=${gwBetaOverH.value}，vw=${gwVw.value}，g*=${gwGstar.value} → f_sw=${formatSci(g.fSwHz)} Hz（${formatSci(g.fSwMHz)} mHz），f_turb=${formatSci(g.fTurbHz)} Hz，H*=${formatSci(g.hubbleGeV)} GeV（${g.detectorBandLabelZh}）。`
  }
  if (kind === 'cevns' && cevnsResult.value) {
    const c = cevnsResult.value
    return isEn.value
      ? `[CEνNS] Target=${c.target.id}, E_ν=${cevnsEnuMeV.value} MeV, E_R=${cevnsErKeV.value} keV (E_R,max=${formatSci(c.erMaxKeV)} keV), m_Z′=${cevnsMzpMeV.value} MeV, g_Z′=${cevnsGzp.value} -> Q_W=${c.qW.toFixed(2)}, F²=${c.formFactorSq.toFixed(4)}, dσ_SM/dE_R=${formatSci(c.dsdErSmCm2KeV)} cm²/keV, enhancement=${c.bsmRatio.toFixed(3)}×, σ_SM=${formatSci(c.totalSmCm2)} cm², σ_BSM=${formatSci(c.totalBsmCm2)} cm².`
      : `[CEνNS 校验] 靶核=${c.target.id}，E_ν=${cevnsEnuMeV.value} MeV，E_R=${cevnsErKeV.value} keV（E_R,max=${formatSci(c.erMaxKeV)} keV），m_Z′=${cevnsMzpMeV.value} MeV，g_Z′=${cevnsGzp.value} → Q_W=${c.qW.toFixed(2)}，F²=${c.formFactorSq.toFixed(4)}，dσ_SM/dE_R=${formatSci(c.dsdErSmCm2KeV)} cm²/keV，BSM/SM 增强=${c.bsmRatio.toFixed(3)}×，σ_SM=${formatSci(c.totalSmCm2)} cm²，σ_BSM=${formatSci(c.totalBsmCm2)} cm²。`
  }
  if (kind === 'axion' && axionResult.value) {
    const a = axionResult.value
    return isEn.value
      ? `[Axion/ULDM] m_a=${axionMassEv.value} eV, ρ_DM=${axionRho.value} GeV/cm³, B=${axionBFieldT.value} T, V=${axionVolL.value} L, Q_L=${axionCavityQ.value}, C=${axionFormC.value} -> ν_a=${formatSci(a.freqHz)} Hz, λ_dB=${formatSci(a.deBroglieWaveM)} m, τ_coh=${formatSci(a.coherenceTimeS)} s, f_a=${formatSci(a.faGeV)} GeV, P_KSVZ=${formatSci(a.powerKsvzW)} W, P_DFSZ=${formatSci(a.powerDfszW)} W (${a.regimeLabelEn}).`
      : `[轴子/超轻暗物质] m_a=${axionMassEv.value} eV，ρ_DM=${axionRho.value} GeV/cm³，B=${axionBFieldT.value} T，V=${axionVolL.value} L，Q_L=${axionCavityQ.value}，C=${axionFormC.value} → ν_a=${formatSci(a.freqHz)} Hz，λ_dB=${formatSci(a.deBroglieWaveM)} m，τ_coh=${formatSci(a.coherenceTimeS)} s，f_a=${formatSci(a.faGeV)} GeV，P_KSVZ=${formatSci(a.powerKsvzW)} W，P_DFSZ=${formatSci(a.powerDfszW)} W（${a.regimeLabelZh}）。`
  }
  return ''
}

function appendSandboxToStageNote(stageId) {
  const snippet = formatSandboxSnapshot()
  if (!snippet) return
  const prev = (activeNotes.value[stageId] || '').trim()
  const next = prev ? `${prev}\n${snippet}` : snippet
  updateStageNote(stageId, next)
  loggedSandboxNotice.value = true
  if (loggedSandboxTimer) clearTimeout(loggedSandboxTimer)
  loggedSandboxTimer = setTimeout(() => { loggedSandboxNotice.value = false }, 2200)
}

function buildCurrentMarkdown() {
  return buildProjectReportMarkdown({
    track: activeTrack.value,
    checkedTaskIds: activeChecked.value,
    stageNotes: activeNotes.value,
    projectTitle: activeMeta.value.projectTitle,
    researcherName: activeMeta.value.researcherName,
    locale: locale.value,
  })
}

async function copyReportMarkdown() {
  const md = buildCurrentMarkdown()
  if (!md || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(md)
    copiedReport.value = true
    if (copiedReportTimer) clearTimeout(copiedReportTimer)
    copiedReportTimer = setTimeout(() => { copiedReport.value = false }, 2200)
  } catch {
    copiedReport.value = false
  }
}

function downloadReportMarkdown() {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return
  const md = buildCurrentMarkdown()
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `buaa-hep-${activeTrack.value.id}-dossier.md`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function visibleStageLinks(links) {
  return (links || []).filter(item => !item.hubOnly || hubEnabled.value)
}

function updateHead() {
  if (typeof document === 'undefined') return
  const brand = isEn.value ? t('brand.name') : publicBrandIdentity.name
  syncPublicHeadMeta({
    path: '/guide',
    title: `${t('guidePage.pageTitle')} | ${brand}`,
    description: t('guidePage.intro'),
    locale: locale.value,
  })
}

function handlePopState() {
  if (typeof window === 'undefined') return
  applyGuideQuery(new URLSearchParams(window.location.search))
}

onMounted(() => {
  loadPersistedState()
  if (hasQueryKeys(route?.query)) {
    applyGuideQuery(route.query)
  } else if (typeof window !== 'undefined' && window.location.search) {
    applyGuideQuery(new URLSearchParams(window.location.search))
  }
  updateHead()
  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', handlePopState)
  }
})

onBeforeUnmount(() => {
  if (loggedSandboxTimer) clearTimeout(loggedSandboxTimer)
  if (copiedReportTimer) clearTimeout(copiedReportTimer)
  if (copiedTrackLinkTimer) clearTimeout(copiedTrackLinkTimer)
  if (typeof window !== 'undefined') {
    window.removeEventListener('popstate', handlePopState)
  }
})

if (route) {
  watch(() => route.fullPath, () => {
    applyGuideQuery(route.query)
  })
}
watch(locale, updateHead)
</script>

<template>
  <main class="guide-page">
    <PublicPageChrome active="guide" />

    <nav class="breadcrumb" :aria-label="isEn ? 'Breadcrumb' : '面包屑'">
      <router-link to="/">{{ isEn ? t('brand.name') : publicBrandIdentity.name }}</router-link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ t('guidePage.heading') }}</span>
    </nav>

    <header class="page-hero">
      <p class="eyebrow">{{ t('guidePage.eyebrow') }}</p>
      <h1 id="main-heading" tabindex="-1">{{ t('guidePage.heading') }}</h1>
      <p class="hero-lead">{{ t('guidePage.intro') }}</p>
      <div class="hero-badges">
        <span>{{ t('guidePage.badgeOffline') }}</span>
        <span>{{ t('guidePage.badgeTracks') }}</span>
        <span>{{ t('guidePage.badgeExport') }}</span>
      </div>
    </header>

    <section class="track-selector" :aria-label="t('guidePage.selectTrackHeading')">
      <div class="section-head">
        <div>
          <p class="eyebrow">01 / RESEARCH PROJECT TRACKS</p>
          <h2>{{ t('guidePage.selectTrackHeading') }}</h2>
        </div>
      </div>
      <div class="track-grid" role="tablist" :aria-label="t('guidePage.selectTrackHeading')" @keydown="onTrackTabKeydown">
        <button
          v-for="track in researchProjectTracks"
          :key="track.id"
          type="button"
          role="tab"
          class="track-card"
          :class="{ selected: activeTrack.id === track.id }"
          :aria-selected="activeTrack.id === track.id"
          @click="selectTrack(track.id)"
        >
          <div class="track-card-top">
            <span class="track-code">{{ track.code }}</span>
            <span class="track-badge">{{ isEn ? track.badgeEn : track.badgeZh }}</span>
          </div>
          <h3>{{ isEn ? track.titleEn : track.titleZh }}</h3>
          <p>{{ isEn ? track.subtitleEn : track.subtitleZh }}</p>
          <div class="track-meta-row">
            <span>{{ isEn ? track.levelEn : track.levelZh }}</span>
            <span>{{ isEn ? track.estimatedEn : track.estimatedZh }}</span>
          </div>
        </button>
      </div>
    </section>

    <section class="workspace-bar" :aria-label="t('guidePage.workspaceHeading')">
      <div class="workspace-meta">
        <div class="workspace-title-row">
          <div>
            <span class="track-code">{{ activeTrack.code }} · {{ isEn ? activeTrack.badgeEn : activeTrack.badgeZh }}</span>
            <h2>{{ isEn ? activeTrack.titleEn : activeTrack.titleZh }}</h2>
            <p class="deliverable-line">
              <strong>{{ t('guidePage.deliverableLabel') }}</strong>
              {{ isEn ? activeTrack.deliverableEn : activeTrack.deliverableZh }}
            </p>
          </div>
          <div class="progress-summary" aria-live="polite">
            <strong>{{ progress.percent }}%</strong>
            <span>{{ progress.completed }} / {{ progress.total }} {{ t('guidePage.tasksUnit') }}</span>
          </div>
        </div>

        <div class="progress-track" role="progressbar" :aria-valuenow="progress.percent" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-fill" :style="{ width: `${progress.percent}%` }"></div>
        </div>

        <div class="meta-inputs">
          <label class="meta-field">
            <span>{{ t('guidePage.projectTitleLabel') }}</span>
            <input
              type="text"
              :value="activeMeta.projectTitle"
              :placeholder="isEn ? activeTrack.titleEn : activeTrack.titleZh"
              @input="updateMetaField('projectTitle', $event.target.value)"
            />
          </label>
          <label class="meta-field">
            <span>{{ t('guidePage.researcherLabel') }}</span>
            <input
              type="text"
              :value="activeMeta.researcherName"
              :placeholder="t('guidePage.researcherPlaceholder')"
              @input="updateMetaField('researcherName', $event.target.value)"
            />
          </label>
        </div>

        <div class="workspace-actions">
          <button type="button" class="button primary" @click="downloadReportMarkdown">
            {{ t('guidePage.downloadArchive') }} ↓
          </button>
          <button type="button" class="button secondary" @click="copyReportMarkdown">
            {{ copiedReport ? t('guidePage.copiedArchive') : t('guidePage.copyArchive') }}
          </button>
          <button type="button" class="button secondary copy-track-link-btn" @click="copyTrackLink">
            {{ copiedTrackLink ? (isEn ? 'Copied Track Link' : '已复制路线链接') : (isEn ? 'Copy Track Link' : '复制路线链接') }}
          </button>
          <router-link :to="`/tools?tab=${activeTrack.toolTab}#hep-calculator`" class="button secondary">
            {{ t('guidePage.openFullCalc') }} →
          </router-link>
          <router-link v-if="hubEnabled" :to="`/learning/${activeTrack.learningTopicId}`" class="button secondary">
            {{ t('guidePage.openWorkbenchGuide') }} ↗
          </router-link>
          <button
            v-if="progress.completed > 0 || Object.keys(activeNotes).length > 0"
            type="button"
            class="button ghost"
            @click="resetCurrentTrack"
          >
            {{ t('guidePage.resetTrack') }}
          </button>
        </div>

        <nav class="stage-stepper" :aria-label="t('guidePage.stageNavAria')">
          <a
            v-for="(stage, idx) in activeTrack.stages"
            :key="stage.id"
            :href="`#stage-${stage.id}`"
            class="stepper-pill"
            :class="{ done: progress.stageStats[idx]?.isComplete }"
          >
            <span class="step-num">{{ stage.number }}</span>
            <span class="step-name">{{ isEn ? stage.titleEn : stage.titleZh }}</span>
            <span class="step-count">{{ progress.stageStats[idx]?.completed || 0 }}/{{ progress.stageStats[idx]?.total || 0 }}</span>
          </a>
        </nav>
      </div>
    </section>

    <section class="stages-list" :aria-label="t('guidePage.stagesHeading')">
      <article
        v-for="(stage, idx) in activeTrack.stages"
        :id="`stage-${stage.id}`"
        :key="stage.id"
        class="stage-card"
        :class="{ 'is-complete': progress.stageStats[idx]?.isComplete }"
      >
        <header class="stage-head">
          <div>
            <span class="stage-num">STAGE {{ stage.number }}</span>
            <h3>{{ isEn ? stage.titleEn : stage.titleZh }}</h3>
            <p class="stage-goal">{{ isEn ? stage.goalEn : stage.goalZh }}</p>
          </div>
          <span class="stage-pill" :class="{ done: progress.stageStats[idx]?.isComplete }">
            {{ progress.stageStats[idx]?.completed || 0 }} / {{ progress.stageStats[idx]?.total || 0 }}
          </span>
        </header>

        <p class="stage-guidance">{{ isEn ? stage.guidanceEn : stage.guidanceZh }}</p>

        <ul class="task-list">
          <li
            v-for="task in stage.tasks"
            :key="task.id"
            class="task-item"
            :class="{ checked: activeChecked.includes(task.id) }"
          >
            <label>
              <input
                type="checkbox"
                :checked="activeChecked.includes(task.id)"
                @change="toggleTask(task.id)"
              />
              <span>{{ isEn ? task.en : task.zh }}</span>
            </label>
          </li>
        </ul>

        <!-- Stage 02 Verified Group Anchor Papers Quick-Cite -->
        <div v-if="stage.number === '02' && anchorPapers.length" class="anchor-papers-box">
          <div class="anchor-papers-head">
            <span class="sandbox-eyebrow">VERIFIED GROUP BENCHMARK LITERATURE</span>
            <h4>{{ t('guidePage.anchorPapersHeading') }}</h4>
          </div>
          <ul class="anchor-papers-list">
            <li v-for="paper in anchorPapers" :key="paper.id" class="anchor-paper-item">
              <div class="anchor-paper-meta">
                <a :href="paper.source_url" target="_blank" rel="noopener noreferrer">{{ paper.title }} ↗</a>
                <small>arXiv:{{ paper.id }} · {{ paper.year }} · {{ paper.journal || (isEn ? 'Preprint' : '预印本') }}</small>
              </div>
              <div class="anchor-paper-actions">
                <button type="button" class="anchor-btn" @click="citeAnchorPaperToStage(stage.id, paper)">
                  {{ citedPaperId === paper.id ? t('guidePage.citedToStageNote') : t('guidePage.citeToStageNote') }}
                </button>
                <button type="button" class="anchor-btn secondary" @click="copyAnchorBibtex(paper)">
                  {{ copiedPaperBibId === paper.id ? (isEn ? 'Copied BibTeX' : '已复制 BibTeX') : 'BibTeX' }}
                </button>
                <button type="button" class="anchor-btn secondary" @click="copyAnchorLatexEu(paper)">
                  {{ copiedPaperLatexId === paper.id ? (isEn ? 'Copied LaTeX' : '已复制 LaTeX') : 'LaTeX (EU)' }}
                </button>
                <a
                  v-if="paperAlphaXivUrl(paper)"
                  :href="paperAlphaXivUrl(paper)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="anchor-btn secondary anchor-link-btn"
                >alphaXiv ↗</a>
              </div>
            </li>
          </ul>
        </div>

        <!-- Stage 04 Embedded Live Physics Verification Sandbox -->
        <div v-if="stage.number === '04'" class="embedded-sandbox">
          <div class="sandbox-head">
            <div>
              <span class="sandbox-eyebrow">LIVE OFFLINE VERIFICATION SANDBOX</span>
              <h4>{{ t('guidePage.sandboxHeading') }}</h4>
            </div>
            <button type="button" class="button primary sandbox-log-btn" @click="appendSandboxToStageNote(stage.id)">
              {{ loggedSandboxNotice ? t('guidePage.sandboxLogged') : t('guidePage.sandboxLogBtn') }}
            </button>
          </div>

          <div v-if="activeTrack.sandboxType === 'dm'" class="sandbox-body">
            <div class="sandbox-inputs">
              <label>
                <span>{{ isEn ? 'DM mass mχ (GeV)' : '暗物质质量 mχ (GeV)' }}</span>
                <input v-model="dmMassGeV" type="text" inputmode="decimal" />
              </label>
              <label>
                <span>{{ isEn ? 'Nuclear target' : '直接探测靶核' }}</span>
                <select v-model="dmTargetId" :aria-label="isEn ? 'Nuclear target' : '直接探测靶核'">
                  <option v-for="target in DM_NUCLEAR_TARGETS" :key="target.id" :value="target.id">
                    {{ isEn ? target.label : target.labelZh }}
                  </option>
                </select>
              </label>
              <label>
                <span>{{ isEn ? 'Recoil E_R (keV)' : '反冲能 E_R (keV)' }}</span>
                <input v-model="dmRecoilKeV" type="text" inputmode="decimal" />
              </label>
              <label>
                <span>{{ isEn ? 'Splitting δ (keV)' : '质量劈裂 δ (keV)' }}</span>
                <input v-model="dmDeltaKeV" type="text" inputmode="decimal" />
              </label>
            </div>
            <div v-if="dmResult" class="sandbox-output">
              <p class="sandbox-status" :data-status="dmResult.statusId">
                {{ isEn ? dmResult.statusLabel : dmResult.statusLabelZh }}
              </p>
              <dl class="sandbox-metrics">
                <div><dt>v_min (km/s)</dt><dd>{{ formatSci(dmResult.vMinKmS) }}</dd></div>
                <div><dt>v_esc + v_E (km/s)</dt><dd>{{ formatSci(dmResult.vMaxKmS) }}</dd></div>
                <div><dt>μχN (GeV)</dt><dd>{{ formatSci(dmResult.muGeV) }}</dd></div>
                <div><dt>q (MeV)</dt><dd>{{ formatSci(dmResult.qMeV) }}</dd></div>
                <div><dt>δ_max (keV)</dt><dd>{{ formatSci(dmResult.deltaMaxKeV) }}</dd></div>
                <div><dt>E_R^opt (keV)</dt><dd>{{ formatSci(dmResult.optimalRecoilKeV) }}</dd></div>
              </dl>
              <HepPhysicsPlot
                mode="dm-recoil"
                :locale="locale"
                :params="{
                  dmMassGeV,
                  targetMassGeV: selectedDmTarget.massGeV,
                  recoilKeV: dmRecoilKeV,
                  deltaKeV: dmDeltaKeV,
                }"
              />
            </div>
          </div>

          <div v-else-if="activeTrack.sandboxType === 'collider'" class="sandbox-body sandbox-split">
            <div class="sandbox-pane">
              <h5>{{ isEn ? 'A. Two-Body Decay & LLP Lab Length' : 'A. 两体衰变与 LLP 实验室衰变长度' }}</h5>
              <div class="sandbox-inputs">
                <label><span>M (GeV)</span><input v-model="colParentGeV" type="text" inputmode="decimal" /></label>
                <label><span>m₁ (GeV)</span><input v-model="colChild1GeV" type="text" inputmode="decimal" /></label>
                <label><span>m₂ (GeV)</span><input v-model="colChild2GeV" type="text" inputmode="decimal" /></label>
                <label><span>γ / cτ (mm)</span>
                  <div class="dual-input">
                    <input v-model="colGamma" type="text" inputmode="decimal" :aria-label="isEn ? 'Boost gamma' : '洛伦兹助推因子 gamma'" />
                    <input v-model="colCtauMm" type="text" inputmode="decimal" :aria-label="isEn ? 'Proper ctau mm' : '固有衰变长度 ctau (mm)'" />
                  </div>
                </label>
              </div>
              <dl v-if="colTwoBody?.allowed" class="sandbox-metrics">
                <div><dt>p* (GeV)</dt><dd>{{ formatSci(colTwoBody.pStarGeV) }}</dd></div>
                <div><dt>E₁* / E₂* (GeV)</dt><dd>{{ formatSci(colTwoBody.e1GeV) }} / {{ formatSci(colTwoBody.e2GeV) }}</dd></div>
                <div><dt>L_lab = βγcτ (mm)</dt><dd>{{ formatSci(colTwoBody.labDecayMm) }}</dd></div>
              </dl>
            </div>
            <div class="sandbox-pane">
              <h5>{{ isEn ? 'B. Event Yield & Asimov Z_A' : 'B. 事例产额与 Asimov 显著性 Z_A' }}</h5>
              <div class="sandbox-inputs">
                <label><span>σ_S (fb)</span><input v-model="colSigFb" type="text" inputmode="decimal" /></label>
                <label><span>σ_B (fb)</span><input v-model="colBkgFb" type="text" inputmode="decimal" /></label>
                <label><span>L (fb⁻¹)</span><input v-model="colLumi" type="text" inputmode="decimal" /></label>
                <label><span>ε / δ_B (%)</span>
                  <div class="dual-input">
                    <input v-model="colEff" type="text" inputmode="decimal" :aria-label="isEn ? 'Selection efficiency' : '筛选效率'" />
                    <input v-model="colSyst" type="text" inputmode="decimal" :aria-label="isEn ? 'Background systematic percent' : '本底系统误差百分比'" />
                  </div>
                </label>
              </div>
              <div v-if="colSignificance">
                <p class="sandbox-status" :data-status="colSignificance.tierId">
                  {{ isEn ? colSignificance.tierLabel : colSignificance.tierLabelZh }}
                </p>
                <dl class="sandbox-metrics">
                  <div><dt>S / B</dt><dd>{{ formatSci(colSignificance.signalEvents) }} / {{ formatSci(colSignificance.backgroundEvents) }}</dd></div>
                  <div><dt>Z_A (stat)</dt><dd>{{ Number.isFinite(colSignificance.zAsimov) ? formatSci(colSignificance.zAsimov) : '∞' }} σ</dd></div>
                  <div><dt>Z_A (stat+syst)</dt><dd>{{ Number.isFinite(colSignificance.zAsimovSyst) ? formatSci(colSignificance.zAsimovSyst) : '∞' }} σ</dd></div>
                </dl>
              </div>
            </div>
            <div v-if="colSignificance" class="sandbox-plot-full">
              <HepPhysicsPlot
                mode="collider-za"
                :locale="locale"
                :params="{
                  signalFb: colSigFb,
                  backgroundFb: colBkgFb,
                  luminosityFbInv: colLumi,
                  efficiency: colEff,
                  bgSystPercent: colSyst,
                }"
              />
            </div>
          </div>

          <div v-else-if="activeTrack.sandboxType === 'cevns'" class="sandbox-body">
            <div class="sandbox-inputs">
              <label>
                <span>{{ isEn ? 'Neutrino E_ν (MeV)' : '中微子能量 E_ν (MeV)' }}</span>
                <input v-model="cevnsEnuMeV" type="text" inputmode="decimal" />
              </label>
              <label>
                <span>{{ isEn ? 'Nuclear target' : '相干散射靶核' }}</span>
                <select v-model="cevnsTargetId" :aria-label="isEn ? 'CEvNS nuclear target' : '相干散射靶核'">
                  <option v-for="target in CEVNS_NUCLEAR_TARGETS" :key="target.id" :value="target.id">
                    {{ isEn ? target.label : target.labelZh }}
                  </option>
                </select>
              </label>
              <label>
                <span>{{ isEn ? 'Recoil E_R (keV)' : '核反冲能 E_R (keV)' }}</span>
                <input v-model="cevnsErKeV" type="text" inputmode="decimal" />
              </label>
              <label>
                <span>{{ isEn ? 'm_Z′ (MeV) / g_Z′' : '媒介质量 m_Z′ (MeV) / g_Z′' }}</span>
                <div class="dual-input">
                  <input v-model="cevnsMzpMeV" type="text" inputmode="decimal" :aria-label="isEn ? 'Z-prime mass MeV' : 'Z-prime 媒介子质量 (MeV)'" />
                  <input v-model="cevnsGzp" type="text" inputmode="decimal" :aria-label="isEn ? 'Z-prime coupling' : 'Z-prime 耦合常数'" />
                </div>
              </label>
            </div>
            <div v-if="cevnsResult" class="sandbox-output">
              <p class="sandbox-status" :data-status="cevnsResult.allowed ? 'allowed' : 'forbidden'">
                {{ cevnsResult.allowed
                  ? (isEn ? `Allowed · BSM/SM = ${cevnsResult.bsmRatio.toFixed(3)}× at E_R = ${cevnsErKeV} keV` : `运动学允许 · 当前反冲点 BSM/SM 增强 ${cevnsResult.bsmRatio.toFixed(3)}×`)
                  : (isEn ? `E_R exceeds kinematic endpoint E_R,max = ${formatSci(cevnsResult.erMaxKeV)} keV` : `输入反冲能超出运动学上限 E_R,max = ${formatSci(cevnsResult.erMaxKeV)} keV`) }}
              </p>
              <dl class="sandbox-metrics">
                <div><dt>E_R,max (keV)</dt><dd>{{ formatSci(cevnsResult.erMaxKeV) }}</dd></div>
                <div><dt>Q_W / F²(q²)</dt><dd>{{ cevnsResult.qW.toFixed(2) }} / {{ cevnsResult.formFactorSq.toFixed(4) }}</dd></div>
                <div><dt>dσ_SM/dE_R (cm²/keV)</dt><dd>{{ formatSci(cevnsResult.dsdErSmCm2KeV) }}</dd></div>
                <div><dt>dσ_BSM/dE_R (cm²/keV)</dt><dd>{{ formatSci(cevnsResult.dsdErBsmCm2KeV) }}</dd></div>
                <div><dt>σ_SM (cm²)</dt><dd>{{ formatSci(cevnsResult.totalSmCm2) }}</dd></div>
                <div><dt>σ_BSM (cm²)</dt><dd>{{ formatSci(cevnsResult.totalBsmCm2) }}</dd></div>
              </dl>
              <HepPhysicsPlot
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
          </div>

          <div v-else-if="activeTrack.sandboxType === 'axion'" class="sandbox-body">
            <div class="sandbox-inputs">
              <label>
                <span>{{ isEn ? 'Mass m_a (eV)' : '轴子质量 m_a (eV)' }}</span>
                <input v-model="axionMassEv" type="text" inputmode="decimal" />
              </label>
              <label>
                <span>{{ isEn ? 'ρ_DM (GeV/cm³) / v_0' : '局域密度 ρ_DM / 速度 v_0' }}</span>
                <div class="dual-input">
                  <input v-model="axionRho" type="text" inputmode="decimal" :aria-label="isEn ? 'Local DM density' : '局域暗物质密度'" />
                  <input v-model="axionVelKmS" type="text" inputmode="decimal" :aria-label="isEn ? 'Halo virial velocity' : '暗物质晕特征速度'" />
                </div>
              </label>
              <label>
                <span>{{ isEn ? 'B (T) / Volume V (L)' : '磁场 B (T) / 腔体 V (L)' }}</span>
                <div class="dual-input">
                  <input v-model="axionBFieldT" type="text" inputmode="decimal" :aria-label="isEn ? 'Magnetic field Tesla' : '谐振腔磁场强度 (T)'" />
                  <input v-model="axionVolL" type="text" inputmode="decimal" :aria-label="isEn ? 'Cavity volume liters' : '谐振腔体积 (L)'" />
                </div>
              </label>
              <label>
                <span>{{ isEn ? 'Loaded Q_L / Form C' : '品质因子 Q_L / 形状因子 C' }}</span>
                <div class="dual-input">
                  <input v-model="axionCavityQ" type="text" inputmode="decimal" :aria-label="isEn ? 'Loaded cavity Q' : '谐振腔品质因数 Q'" />
                  <input v-model="axionFormC" type="text" inputmode="decimal" :aria-label="isEn ? 'Cavity form factor' : '谐振腔几何形状因子 C'" />
                </div>
              </label>
            </div>
            <div v-if="axionResult" class="sandbox-output">
              <p class="sandbox-status" :data-status="axionResult.regimeId">
                {{ isEn ? axionResult.regimeLabelEn : axionResult.regimeLabelZh }}
              </p>
              <dl class="sandbox-metrics">
                <div><dt>ν_a (Hz)</dt><dd>{{ formatSci(axionResult.freqHz) }}</dd></div>
                <div><dt>λ_dB (m)</dt><dd>{{ formatSci(axionResult.deBroglieWaveM) }}</dd></div>
                <div><dt>τ_coh (s)</dt><dd>{{ formatSci(axionResult.coherenceTimeS) }}</dd></div>
                <div><dt>f_a (GeV)</dt><dd>{{ formatSci(axionResult.faGeV) }}</dd></div>
                <div><dt>P_KSVZ (W, β=1)</dt><dd>{{ formatSci(axionResult.powerKsvzW) }}</dd></div>
                <div><dt>P_DFSZ (W, β=1)</dt><dd>{{ formatSci(axionResult.powerDfszW) }}</dd></div>
              </dl>
              <HepPhysicsPlot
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
          </div>

          <div v-else class="sandbox-body">
            <div class="sandbox-inputs">
              <label><span>T* (GeV)</span><input v-model="gwTempGeV" type="text" inputmode="decimal" /></label>
              <label><span>β / H*</span><input v-model="gwBetaOverH" type="text" inputmode="decimal" /></label>
              <label><span>vw (0–1)</span><input v-model="gwVw" type="text" inputmode="decimal" /></label>
              <label><span>g*</span><input v-model="gwGstar" type="text" inputmode="decimal" /></label>
            </div>
            <div v-if="gwResult" class="sandbox-output">
              <p class="sandbox-status" :data-status="gwResult.detectorBandId">
                {{ isEn ? gwResult.detectorBandLabel : gwResult.detectorBandLabelZh }}
              </p>
              <dl class="sandbox-metrics">
                <div><dt>f_sw (Hz)</dt><dd>{{ formatSci(gwResult.fSwHz) }}</dd></div>
                <div><dt>f_sw (mHz)</dt><dd>{{ formatSci(gwResult.fSwMHz) }}</dd></div>
                <div><dt>f_turb (Hz)</dt><dd>{{ formatSci(gwResult.fTurbHz) }}</dd></div>
                <div><dt>H* (GeV)</dt><dd>{{ formatSci(gwResult.hubbleGeV) }}</dd></div>
              </dl>
              <HepPhysicsPlot
                mode="fopt-gw"
                :locale="locale"
                :params="{
                  tempGeV: gwTempGeV,
                  betaOverH: gwBetaOverH,
                  wallVelocity: gwVw,
                  gStar: gwGstar,
                }"
              />
            </div>
          </div>
        </div>

        <aside class="pitfall-box">
          <strong>{{ t('guidePage.pitfallLabel') }}</strong>
          <p>{{ isEn ? stage.pitfallEn : stage.pitfallZh }}</p>
        </aside>

        <div class="stage-links" v-if="visibleStageLinks(stage.links).length">
          <template v-for="link in visibleStageLinks(stage.links)" :key="link.to || link.href">
            <router-link v-if="link.to" :to="link.to" class="stage-link">
              {{ isEn ? link.labelEn : link.labelZh }} →
            </router-link>
            <a v-else :href="link.href" target="_blank" rel="noopener noreferrer" class="stage-link">
              {{ isEn ? link.labelEn : link.labelZh }} ↗
            </a>
          </template>
        </div>

        <label class="note-box">
          <span>{{ t('guidePage.stageNoteLabel') }}</span>
          <textarea
            rows="3"
            :value="activeNotes[stage.id] || ''"
            :placeholder="isEn ? stage.notePromptEn : stage.notePromptZh"
            @input="updateStageNote(stage.id, $event.target.value)"
          ></textarea>
        </label>
      </article>
    </section>

    <footer class="page-footer">
      <p>{{ t('guidePage.footerPolicy') }}</p>
      <router-link to="/" class="button secondary">{{ t('nav.backHomeShort') }}</router-link>
    </footer>
  </main>
</template>

<style scoped>
.guide-page {
  max-width: 1180px;
  margin: 0 auto;
  padding: 20px 24px 72px;
  color: var(--text, #172330);
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--muted, #5c6c7c);
  margin-bottom: 18px;
}

.breadcrumb a {
  color: var(--accent, #245787);
  text-decoration: none;
}

.page-hero {
  padding-bottom: 24px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.18));
  margin-bottom: 28px;
}

.eyebrow {
  margin: 0 0 8px;
  font-family: var(--font-mono, monospace);
  font-size: 11.5px;
  letter-spacing: 0.11em;
  color: var(--muted, #5c6c7c);
}

.page-hero h1 {
  margin: 0 0 12px;
  font-size: clamp(28px, 3.6vw, 42px);
  line-height: 1.22;
  font-weight: 500;
}

.hero-lead {
  margin: 0 0 16px;
  max-width: 78ch;
  font-size: 15.5px;
  line-height: 1.75;
  color: var(--soft, #344557);
}

.hero-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.hero-badges span {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  background: var(--panel-solid, var(--surface, #ffffff));
  font-size: 12.5px;
  color: var(--soft, #344557);
}

.section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}

.section-head h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 500;
}

.track-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  gap: 16px;
  margin-bottom: 28px;
}

.track-card {
  text-align: left;
  padding: 18px;
  border-radius: 16px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  background: var(--panel-solid, var(--surface, #ffffff));
  color: var(--text, #172330);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: border-color 140ms ease, transform 140ms ease;
}

.track-card:hover {
  border-color: var(--accent, #245787);
  transform: translateY(-1px);
}

.track-card.selected {
  border-color: var(--accent, #245787);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent, #245787) 18%, transparent);
}

.track-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.track-code {
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--accent, #245787);
  font-weight: 600;
}

.track-badge {
  font-size: 11.5px;
  color: var(--muted, #5c6c7c);
}

.track-card h3 {
  margin: 0;
  font-size: 17px;
  line-height: 1.4;
  font-weight: 600;
}

.track-card p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--soft, #344557);
  flex: 1 1 auto;
}

.track-meta-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--line, rgba(41, 65, 93, 0.14));
  font-size: 12px;
  color: var(--muted, #5c6c7c);
}

.workspace-bar {
  padding: 22px 24px;
  border-radius: 18px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  background: var(--panel-solid, var(--surface, #ffffff));
  margin-bottom: 28px;
}

.workspace-title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 14px;
}

.workspace-title-row h2 {
  margin: 4px 0 8px;
  font-size: 22px;
  font-weight: 600;
}

.deliverable-line {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--soft, #344557);
}

.progress-summary {
  text-align: right;
  min-width: 120px;
}

.progress-summary strong {
  display: block;
  font-family: var(--font-mono, monospace);
  font-size: 28px;
  line-height: 1.1;
  color: var(--accent, #245787);
}

.progress-summary span {
  font-size: 12px;
  color: var(--muted, #5c6c7c);
}

.progress-track {
  height: 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--line, rgba(41, 65, 93, 0.2)) 60%, transparent);
  overflow: hidden;
  margin-bottom: 16px;
}

.progress-fill {
  height: 100%;
  background: var(--accent, #245787);
  transition: width 200ms ease;
}

.meta-inputs {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 12px;
  margin-bottom: 16px;
}

.meta-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.meta-field span {
  font-size: 12px;
  color: var(--muted, #5c6c7c);
}

.meta-field input {
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  background: var(--surface, #ffffff);
  color: var(--text, #172330);
  font-size: 13.5px;
}

.workspace-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 18px;
}

.stage-stepper {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  padding-top: 14px;
  border-top: 1px solid var(--line, rgba(41, 65, 93, 0.14));
}

.stepper-pill {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.18));
  background: var(--surface, #ffffff);
  color: var(--text, #172330);
  text-decoration: none;
  font-size: 12px;
}

.stepper-pill.done {
  border-color: var(--accent, #245787);
  background: color-mix(in srgb, var(--accent, #245787) 10%, var(--surface, #ffffff));
}

.step-num {
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  color: var(--accent, #245787);
  font-weight: 600;
}

.step-name {
  font-weight: 500;
  line-height: 1.35;
}

.step-count {
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  color: var(--muted, #5c6c7c);
}

.stages-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stage-card {
  scroll-margin-top: 90px;
  padding: 24px;
  border-radius: 18px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  background: var(--panel-solid, var(--surface, #ffffff));
}

.stage-card.is-complete {
  border-color: color-mix(in srgb, var(--accent, #245787) 55%, var(--line, rgba(41, 65, 93, 0.2)));
}

.stage-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}

.stage-num {
  font-family: var(--font-mono, monospace);
  font-size: 11.5px;
  letter-spacing: 0.1em;
  color: var(--accent, #245787);
  font-weight: 600;
}

.stage-head h3 {
  margin: 4px 0 6px;
  font-size: 20px;
  font-weight: 600;
}

.stage-goal {
  margin: 0;
  font-size: 14px;
  color: var(--muted, #5c6c7c);
}

.stage-pill {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  white-space: nowrap;
}

.stage-pill.done {
  border-color: var(--accent, #245787);
  background: color-mix(in srgb, var(--accent, #245787) 14%, transparent);
  color: var(--accent, #245787);
  font-weight: 600;
}

.stage-guidance {
  margin: 0 0 16px;
  font-size: 14.5px;
  line-height: 1.8;
  color: var(--soft, #344557);
}

.task-list {
  list-style: none;
  margin: 0 0 16px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.task-item label {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.16));
  background: var(--surface, #ffffff);
  cursor: pointer;
  font-size: 14px;
  line-height: 1.55;
}

.task-item.checked label {
  border-color: color-mix(in srgb, var(--accent, #245787) 40%, var(--line, rgba(41, 65, 93, 0.16)));
  background: color-mix(in srgb, var(--accent, #245787) 7%, var(--surface, #ffffff));
}

.task-item input[type='checkbox'] {
  margin-top: 3px;
  accent-color: var(--accent, #245787);
}

.embedded-sandbox {
  margin: 18px 0;
  padding: 18px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--accent, #245787) 35%, var(--line, rgba(41, 65, 93, 0.2)));
  background: var(--surface, #ffffff);
}

.sandbox-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.sandbox-eyebrow {
  display: block;
  font-family: var(--font-mono, monospace);
  font-size: 10.5px;
  letter-spacing: 0.1em;
  color: var(--accent, #245787);
}

.sandbox-head h4 {
  margin: 3px 0 0;
  font-size: 16px;
  font-weight: 600;
}

.sandbox-plot-full { grid-column: 1 / -1; min-width: 0; }
.sandbox-split {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.sandbox-pane h5 {
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 600;
}

.sandbox-inputs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}

.sandbox-split .sandbox-inputs {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.sandbox-inputs label {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sandbox-inputs span {
  font-size: 11.5px;
  color: var(--muted, #5c6c7c);
}

.sandbox-inputs input,
.sandbox-inputs select {
  width: 100%;
  padding: 7px 9px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  background: var(--panel-solid, var(--surface, #ffffff));
  color: var(--text, #172330);
  font-size: 13px;
}

.dual-input {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.sandbox-status {
  margin: 0 0 10px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 600;
  background: color-mix(in srgb, var(--accent, #245787) 12%, transparent);
  color: var(--accent, #245787);
}

.sandbox-status[data-status='blocked'],
.sandbox-status[data-status='below'] {
  background: color-mix(in srgb, var(--warning, #b45309) 14%, transparent);
  color: var(--warning, #b45309);
}

.sandbox-metrics {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.sandbox-metrics div {
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.14));
  background: var(--panel-solid, var(--surface, #ffffff));
}

.sandbox-metrics dt {
  font-size: 11px;
  color: var(--muted, #5c6c7c);
  margin-bottom: 2px;
}

.sandbox-metrics dd {
  margin: 0;
  font-family: var(--font-mono, monospace);
  font-size: 13px;
  font-weight: 600;
}

.pitfall-box {
  padding: 12px 14px;
  border-left: 3px solid var(--warning, #b45309);
  border-radius: 10px;
  background: var(--surface, #ffffff);
  margin-bottom: 14px;
}

.pitfall-box strong {
  display: block;
  font-size: 12.5px;
  color: var(--warning, #b45309);
  margin-bottom: 4px;
}

.pitfall-box p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--soft, #344557);
}

.stage-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}

.stage-link {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  color: var(--accent, #245787);
  text-decoration: none;
  font-size: 13px;
}

.stage-link:hover {
  border-color: var(--accent, #245787);
  text-decoration: underline;
}

.note-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.note-box span {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--muted, #5c6c7c);
}

.note-box textarea {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  background: var(--surface, #ffffff);
  color: var(--text, #172330);
  font-size: 13.5px;
  line-height: 1.6;
  resize: vertical;
}

.page-footer {
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid var(--line, rgba(41, 65, 93, 0.18));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.page-footer p {
  margin: 0;
  font-size: 13px;
  color: var(--muted, #5c6c7c);
}

@media (max-width: 960px) {
  .track-grid { grid-template-columns: 1fr; }
  .stage-stepper { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .sandbox-inputs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sandbox-split { grid-template-columns: 1fr; }
}

@media (max-width: 640px) {
  .guide-page { padding: 14px 16px 56px; }
  .meta-inputs { grid-template-columns: 1fr; }
  .stage-stepper { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sandbox-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .workspace-title-row { flex-direction: column; }
  .progress-summary { text-align: left; }
}

.anchor-papers-box {
  margin: 14px 0 18px;
  padding: 16px 18px;
  border-radius: 14px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  background: var(--panel, rgba(36, 87, 135, 0.03));
}
.anchor-papers-head h4 {
  margin: 4px 0 12px;
  font-size: 15px;
  font-weight: 600;
}
.anchor-papers-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.anchor-paper-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--line, rgba(41, 65, 93, 0.14));
}
.anchor-paper-item:first-child {
  padding-top: 0;
  border-top: none;
}
.anchor-paper-meta { min-width: 0; }
.anchor-paper-meta a {
  color: var(--accent, #245787);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.5;
  text-decoration: none;
  overflow-wrap: anywhere;
}
.anchor-paper-meta a:hover { text-decoration: underline; }
.anchor-paper-meta small {
  display: block;
  margin-top: 3px;
  color: var(--muted, #5c6c7d);
  font-size: 12px;
}
.anchor-paper-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  flex-shrink: 0;
}
.anchor-btn {
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--accent, #245787);
  background: var(--accent, #245787);
  color: #fff;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}
.anchor-link-btn {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
}

.anchor-btn.secondary {
  background: transparent;
  color: var(--accent, #245787);
}
@media (max-width: 680px) {
  .anchor-paper-item { flex-direction: column; }
}

@media print {
  .public-subpage-header,
  .breadcrumb,
  .track-selector,
  .hero-actions,
  .sandbox-controls,
  .stage-actions,
  .copy-btn,
  .reset-btn,
  .page-footer {
    display: none !important;
  }
  .guide-page {
    max-width: 100% !important;
    padding: 0 !important;
    color: #111 !important;
    background: #fff !important;
  }
  .stage-card,
  .track-hero-card,
  .sandbox-panel,
  .literature-card {
    break-inside: avoid;
    border-color: #ccc !important;
    box-shadow: none !important;
    background: #fff !important;
  }
}

.guide-page button:focus-visible,
.guide-page a:focus-visible,
.guide-page input:focus-visible,
.guide-page select:focus-visible,
.guide-page textarea:focus-visible {
  outline: 2px solid var(--accent, #245787);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .guide-page *,
  .guide-page *::before,
  .guide-page *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
</style>
