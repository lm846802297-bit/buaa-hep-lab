<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import PublicPageChrome from '../components/PublicPageChrome.vue'
import { directions, publications, publicContentIndexCheckedAt } from '../content/lab'
import { publicBrandIdentity } from '../content/brandIdentity'
import { directionTranslationsEn, resourceCategoryLabelsEn, resourceDescriptionsEn } from '../content/publicI18n'
import { usePublicLocale } from '../composables/usePublicLocale'
import { formatPhysicsTitleTokens } from '../utils/physicsTypography'
import { publicationReviewStatus } from '../utils/publicationReview'
import { citationText, publicationBibtex, publicationCslJson, publicationLatexEu, publicationRis, singlePublicationBibtex, singlePublicationLatexEu } from '../utils/publications'
import { researchTopicDetails, researchTopicResources } from '../content/researchTopicDetails'
import { researchTopicDeepGuides } from '../content/researchTopicDeepGuides'
import { researchTopicBenchmarks } from '../content/researchTopicBenchmarks'
import { syncPublicHeadMeta } from '../utils/publicHeadMeta'

const enTopicBundle = shallowRef(null)
async function ensureEnTopicBundle() {
  if (enTopicBundle.value) return enTopicBundle.value
  enTopicBundle.value = await import('../content/researchTopicsEn')
  return enTopicBundle.value
}
import { scrollToResearchTopicSection } from '../utils/researchTopicNavigation'

const props = defineProps({ topic: { type: String, default: '' } })
const { isEn, locale, t } = usePublicLocale()
watch(isEn, enabled => { if (enabled) void ensureEnTopicBundle() }, { immediate: true })

const rawTopic = computed(() => directions.find(item => item.id === props.topic) || null)
const topic = computed(() => {
  if (!rawTopic.value) return null
  if (!isEn.value) return rawTopic.value
  const en = directionTranslationsEn[rawTopic.value.id]
  return en ? { ...rawTopic.value, ...en } : rawTopic.value
})
const relatedPapers = computed(() => rawTopic.value
  ? rawTopic.value.references.map(id => publications.find(paper => paper.id === id)).filter(Boolean)
  : [])
const topicCategoryId = computed(() => rawTopic.value?.id || '')
const topicAllPapers = computed(() => {
  const cat = topicCategoryId.value
  if (!cat) return []
  return publications
    .filter(paper => (paper.categories || [paper.category]).includes(cat))
    .sort((a, b) => Number(b.year) - Number(a.year) || String(b.id).localeCompare(String(a.id)))
})
const additionalTopicPapers = computed(() => {
  const shown = new Set(relatedPapers.value.map(p => p.id))
  return topicAllPapers.value.filter(p => !shown.has(p.id))
})
const topicDetail = computed(() => {
  if (!rawTopic.value) return null
  const zh = researchTopicDetails[rawTopic.value.id] || null
  if (!zh || !isEn.value) return zh
  const en = enTopicBundle.value?.researchTopicDetailsEn?.[rawTopic.value.id]
  return en ? { ...zh, ...en } : zh
})
const topicDeepGuide = computed(() => {
  if (!rawTopic.value) return null
  const zh = researchTopicDeepGuides[rawTopic.value.id] || null
  if (!zh || !isEn.value) return zh
  const en = enTopicBundle.value?.researchTopicDeepGuidesEn?.[rawTopic.value.id]
  return en ? { ...zh, ...en } : zh
})
const topicResources = computed(() => {
  if (!topicDetail.value) return []
  return topicDetail.value.resourceIds
    .map(id => {
      const base = researchTopicResources.find(resource => resource.id === id)
      if (!base) return null
      if (!isEn.value) return base
      const en = enTopicBundle.value?.researchTopicResourcesEn?.[id]
      return en ? { ...base, ...en } : base
    })
    .filter(Boolean)
})
const topicBenchmark = computed(() => (rawTopic.value ? researchTopicBenchmarks[rawTopic.value.id] || null : null))
const topicNavigation = computed(() => {
  const base = topicDetail.value?.navigation || []
  if (!topicBenchmark.value) return base
  const expItem = {
    target: 'topic-experiments',
    label: isEn.value ? 'Facilities' : '实验装置对比',
    heading: isEn.value ? 'Experimental Facilities & Benchmark Scope' : '主要实验装置与探测基准对比',
  }
  const glossaryItem = {
    target: 'topic-glossary',
    label: isEn.value ? 'Glossary' : '核心术语表',
    heading: isEn.value ? 'Bilingual Key Terms & Symbols' : '核心物理术语与符号速查',
  }
  const obsIdx = base.findIndex(item => item.target === 'topic-observables')
  if (obsIdx === -1) return [...base, expItem, glossaryItem]
  return [...base.slice(0, obsIdx + 1), expItem, glossaryItem, ...base.slice(obsIdx + 1)]
})
const copiedId = ref('')

const topicVisuals = {
  dark: { src: '/images/research-topics/dark-matter.svg', alt: '暗物质晕、靶核、核反冲与液氙探测器的概念示意图；曲线不代表实验数据。', labels: ['Dark Matter Halo', 'Target Nucleus', 'Nuclear Recoil', 'Liquid Xenon Detector'] },
  neutrino: { src: '/images/research-topics/neutrino.svg', alt: '中微子味态振荡传播与 PMNS 混合矩阵结构的概念示意图；矩阵色块和波形不代表定量计算。', labels: ['Neutrino Oscillation', 'Flavor States', 'Mass Eigenstates', 'PMNS Mixing Matrix'] },
  collider: { src: '/images/research-topics/collider.svg', alt: '多层对撞机探测器、粒子径迹、碰撞顶点及缺失横动量的概念示意图；不代表真实事件。', labels: ['Detector Layers', 'Particle Tracks', 'Interaction Vertex', 'Missing Transverse Momentum'] },
  phase: { src: '/images/research-topics/phase-gw.svg', alt: '真空泡成核、扩张与碰撞以及引力波的概念示意图；波形不代表定量频谱。', labels: ['Bubble Nucleation', 'Bubble Expansion', 'Bubble Collision', 'Gravitational Waves'] },
  precision: { src: '/images/research-topics/quantum-metrology.svg', alt: 'Bloch 球上的量子态、自旋关联及测量分布的概念示意图；不表示 Fisher 信息计算结果。', labels: ['Bloch Sphere', 'Quantum State', 'Spin Correlations', 'Measurement Distribution', 'Fisher Information (conceptual)'] },
}
const topicVisualAltsEnFallback = {
  dark: 'Conceptual schematic of a dark matter halo, target nucleus, nuclear recoil, and liquid xenon detector; curves are schematic rather than experimental data.',
  neutrino: 'Conceptual schematic of neutrino flavor oscillation and PMNS mixing matrix structure; patterns are schematic rather than quantitative fits.',
  collider: 'Conceptual schematic of layered collider detectors, particle tracks, interaction vertices, and missing transverse momentum; not a real event display.',
  phase: 'Conceptual schematic of vacuum bubble nucleation, expansion, collision, and gravitational waves; waveforms do not represent quantitative spectra.',
  precision: 'Conceptual schematic of a quantum state on the Bloch sphere, spin correlations, and measurement distribution; not a Fisher-information calculation.',
}
const currentTopicVisual = computed(() => {
  const id = rawTopic.value?.id
  const visual = topicVisuals[id] || null
  if (!visual) return null
  if (!isEn.value) return visual
  return { ...visual, alt: enTopicBundle.value?.topicVisualAltsEn?.[id] || topicVisualAltsEnFallback[id] || visual.alt }
})
const sectionCopyEnFallback = {
  applicableConditions: 'Applicable Conditions',
  doesNotFollow: 'Does Not Automatically Follow',
  recommendedPrereqs: 'Recommended Background',
  workflowIntro: 'Every stage should retain explicit inputs, assumptions, software/data versions, and traceable evidence; a single sensitivity curve never replaces full theoretical and experimental checks.',
  stageOutput: 'Stage Output: ',
  validationHeading: 'Required Physical & Numerical Checks',
  reportingHeading: 'Must Be Retained in Final Report',
  assumptionsIntro: 'These checks are not boilerplate disclaimers; they determine whether a relation holds for a specific model, dataset, and parameter space.',
  sourcesIntro: 'Entry points to primary literature and official documentation. Always verify definitions, conventions, versions, and original papers directly.',
  papersIntro: 'Linked from the group public topic and publication index. Consult original papers for exact model assumptions, numerical results, and experimental bounds.',
  resourcesIntro: 'Prioritizes experimental collaborations, academic databases, and official software documentation for tracing primary data and tools.',
  footerDisclaimer: 'This guide provides structured entry points, applicability conditions, and failure boundaries; it does not replace original papers or independent calculations.',
  publishedLabel: 'Published',
  preprintLabel: 'Preprint',
  localNavAria: 'Topic section navigation',
}
const sectionCopyZh = {
  applicableConditions: '适用条件',
  doesNotFollow: '不能直接推出',
  recommendedPrereqs: '建议先掌握',
  workflowIntro: '每一步都应保留输入、假设、软件/数据版本与可追溯证据；不能用一张灵敏度曲线替代完整的理论和实验核查。',
  stageOutput: '阶段产物：',
  validationHeading: '必须通过的物理与数值检查',
  reportingHeading: '最终报告必须保留',
  assumptionsIntro: '这些检查不是形式上的免责声明，而是决定公式能否用于具体模型、数据和参数空间的条件。',
  sourcesIntro: '以下是进入原始资料的起点。正式研究时应继续核对具体章节、定义、版本和原始论文，而不是只引用本页概述。',
  papersIntro: '以下关联来自网站维护的公开专题与论文索引。具体模型假设、数值结果和实验限制应以原始论文为准；此页面不声称独立复现论文计算。',
  resourcesIntro: '优先链接实验合作组、学术数据库和官方软件文档。外部资源用于追溯原始论文、公开数据和工具说明，不代表本课题组对其所有结论背书。',
  footerDisclaimer: '本专题是带有来源入口、适用条件与失效边界的研究导读；它不替代原始论文、独立计算或实验分析复现。正式引用时请以所链接的原始来源及其版本为准。',
  publishedLabel: '已发表',
  preprintLabel: '预印本',
  localNavAria: '专题内导航',
}
const sectionCopy = computed(() => {
  if (!isEn.value) return sectionCopyZh
  return enTopicBundle.value?.topicSectionCopyEn || sectionCopyEnFallback
})
const defaultSectionTitles = {
  'topic-question': { zh: '科学问题', en: 'Scientific Question' },
  'topic-mechanisms': { zh: '核心物理机制与研究对象', en: 'Core Mechanisms & Physical Targets' },
  'topic-relations': { zh: '关键关系式：公式、含义与适用边界', en: 'Key Relations: Formulas, Meaning & Validity' },
  'topic-framework': { zh: '理论框架与研究方法', en: 'Theoretical Framework & Methods' },
  'topic-workflow': { zh: '从理论模型到可检验结论', en: 'From Model to Testable Observables' },
  'topic-observables': { zh: '可观测量与实验联系', en: 'Observables & Experimental Connections' },
  'topic-interpretation': { zh: '结果应该如何判读', en: 'How to Interpret Results' },
  'topic-assumptions': { zh: '研究中必须明确的假设与常见误判', en: 'Explicit Assumptions & Common Pitfalls' },
  'topic-questions': { zh: '如何从导读进入实际研究', en: 'Moving from Guide to Active Research' },
  'topic-source-notes': { zh: '关系式与方法的参考依据', en: 'Primary References & Source Notes' },
  'topic-papers': { zh: '相关代表论文', en: 'Selected Group Publications' },
  'topic-resources': { zh: '本方向常用的专业资源', en: 'Essential Resources for This Area' },
}
function sectionHeading(id) {
  if (topicSectionTitles.value[id]) return topicSectionTitles.value[id]
  const fallback = defaultSectionTitles[id]
  if (!fallback) return ''
  return isEn.value ? fallback.en : fallback.zh
}
function resourceCategoryLabel(cat) {
  return isEn.value ? (resourceCategoryLabelsEn[cat] || cat) : cat
}
const activeTopicSection = ref('topic-question')
const isTopicNavOpen = ref(false)
let topicSectionObserver

function observeTopicSections() {
  topicSectionObserver?.disconnect()
  if (typeof IntersectionObserver === 'undefined') return
  topicSectionObserver = new IntersectionObserver((entries) => {
    const visible = entries
      .filter(entry => entry.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
    if (visible[0]) activeTopicSection.value = visible[0].target.id
  }, { rootMargin: '-5% 0px -70% 0px', threshold: [0, 0.15, 0.35] })

  for (const item of topicNavigation.value) {
    const section = document.getElementById(item.target)
    if (section) topicSectionObserver.observe(section)
  }
}
function navigateToTopicSection(target) {
  if (!scrollToResearchTopicSection(target)) return
  activeTopicSection.value = target
  isTopicNavOpen.value = false
}
const copiedTopicLink = ref(false)
let copiedTopicLinkTimer = null

const localizedDirectionList = computed(() => directions.map(d => {
  if (!isEn.value) return d
  const en = directionTranslationsEn[d.id]
  return en ? { ...d, title: en.title || d.title } : d
}))

const currentTopicIndex = computed(() =>
  localizedDirectionList.value.findIndex(item => item.id === props.topic),
)
const prevTopic = computed(() =>
  currentTopicIndex.value > 0 ? localizedDirectionList.value[currentTopicIndex.value - 1] : null,
)
const nextTopic = computed(() =>
  currentTopicIndex.value >= 0 && currentTopicIndex.value < localizedDirectionList.value.length - 1
    ? localizedDirectionList.value[currentTopicIndex.value + 1]
    : null,
)

async function copyTopicLink() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(window.location.href)
    copiedTopicLink.value = true
    if (copiedTopicLinkTimer) clearTimeout(copiedTopicLinkTimer)
    copiedTopicLinkTimer = setTimeout(() => { copiedTopicLink.value = false }, 2200)
  } catch {
    copiedTopicLink.value = false
  }
}

const copiedCitationId = ref('')
const copiedLatexId = ref('')
let copiedResetTimer = null
let copiedCitationTimer = null
let copiedLatexTimer = null

function paperAlphaXivUrl(paper) {
  const id = String(paper?.id || '').trim().replace(/^arXiv:/i, '').replace(/v\d+$/i, '')
  if (!/^(\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})$/i.test(id)) return ''
  return `https://www.alphaxiv.org/abs/${id}`
}

async function copyPaperCitation(paper) {
  try {
    await navigator.clipboard.writeText(citationText(paper, locale.value))
    copiedCitationId.value = paper.id
    if (copiedCitationTimer) clearTimeout(copiedCitationTimer)
    copiedCitationTimer = setTimeout(() => { copiedCitationId.value = '' }, 2200)
  } catch {
    copiedCitationId.value = ''
  }
}

async function copyPaperBibtex(paper) {
  try {
    await navigator.clipboard.writeText(singlePublicationBibtex(paper))
    copiedId.value = paper.id
    if (copiedResetTimer) clearTimeout(copiedResetTimer)
    copiedResetTimer = setTimeout(() => { copiedId.value = '' }, 2200)
  } catch {
    copiedId.value = ''
  }
}

async function copyPaperLatexEu(paper) {
  try {
    await navigator.clipboard.writeText(singlePublicationLatexEu(paper))
    copiedLatexId.value = paper.id
    if (copiedLatexTimer) clearTimeout(copiedLatexTimer)
    copiedLatexTimer = setTimeout(() => { copiedLatexId.value = '' }, 2200)
  } catch {
    copiedLatexId.value = ''
  }
}

function downloadTopicFile(content, filename, mimeType) {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !content) return
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function downloadTopicBibtex() {
  if (!topicAllPapers.value.length || !topicCategoryId.value) return
  downloadTopicFile(
    publicationBibtex(topicAllPapers.value),
    `buaa-hep-${topicCategoryId.value}-papers.bib`,
    'text/plain;charset=utf-8',
  )
}

function downloadTopicRis() {
  if (!topicAllPapers.value.length || !topicCategoryId.value) return
  downloadTopicFile(
    publicationRis(topicAllPapers.value),
    `buaa-hep-${topicCategoryId.value}-papers.ris`,
    'application/x-research-info-systems;charset=utf-8',
  )
}

function downloadTopicLatexEu() {
  if (!topicAllPapers.value.length || !topicCategoryId.value) return
  downloadTopicFile(
    publicationLatexEu(topicAllPapers.value),
    `buaa-hep-${topicCategoryId.value}-inspire-eu.tex`,
    'application/x-tex;charset=utf-8',
  )
}

function downloadTopicCslJson() {
  if (!topicAllPapers.value.length || !topicCategoryId.value) return
  downloadTopicFile(
    publicationCslJson(topicAllPapers.value),
    `buaa-hep-${topicCategoryId.value}-papers.csl.json`,
    'application/vnd.citationstyles.csl+json;charset=utf-8',
  )
}
function onTopicKeydown(event) {
  if (event.key === 'Escape' && isTopicNavOpen.value) {
    isTopicNavOpen.value = false
  }
}
const topicSectionTitles = computed(() => Object.fromEntries(
  topicNavigation.value.map(item => [item.target, item.heading]),
))
const contentReview = computed(() => publicationReviewStatus(publicContentIndexCheckedAt, undefined, undefined, locale.value))

function updateTitle() {
  if (typeof document === 'undefined') return
  const brand = isEn.value ? t('brand.name') : publicBrandIdentity.name
  const title = topic.value
    ? `${topic.value.title} | ${brand}`
    : `${t('topicPage.notFoundTitle')} | ${brand}`
  const description = topic.value
    ? `${topic.value.question || ''} ${topic.value.detail || topic.value.text || ''}`.trim()
    : t('topicPage.notFoundText')
  syncPublicHeadMeta({
    path: topic.value ? `/research/${topic.value.id}` : '/research',
    title,
    description,
    locale: locale.value,
  })
}

onMounted(async () => {
  updateTitle()
  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', onTopicKeydown)
  }
  await nextTick()
  observeTopicSections()
})
watch(() => props.topic, async () => {
  activeTopicSection.value = 'topic-question'
  isTopicNavOpen.value = false
  updateTitle()
  await nextTick()
  observeTopicSections()
})
watch(locale, updateTitle)
onBeforeUnmount(() => {
  topicSectionObserver?.disconnect()
  if (copiedResetTimer) clearTimeout(copiedResetTimer)
  if (copiedTopicLinkTimer) clearTimeout(copiedTopicLinkTimer)
  if (copiedCitationTimer) clearTimeout(copiedCitationTimer)
  if (copiedLatexTimer) clearTimeout(copiedLatexTimer)
  if (typeof document !== 'undefined') {
    document.removeEventListener('keydown', onTopicKeydown)
  }
})
</script>

<template>
  <main class="research-topic-page">
    <PublicPageChrome active="research" />

    <nav class="topic-breadcrumb" :aria-label="isEn ? 'Breadcrumb' : '面包屑'">
      <a href="/" class="topic-breadcrumb-home">
        <span aria-hidden="true">⌂</span>
        <span>{{ t('nav.backHome') }}</span>
      </a>
      <span aria-hidden="true">/</span>
      <a href="/#research">{{ t('topicPage.breadcrumbResearch') }}</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ topic?.title || t('topicPage.notFound') }}</span>
    </nav>

    <template v-if="topic">
      <header class="topic-hero">
        <p class="eyebrow">{{ topic.number }} / RESEARCH TOPIC</p>
        <div class="topic-symbol" aria-hidden="true">{{ topic.symbol }}</div>
        <p class="topic-kicker">{{ topic.en }}</p>
        <h1 id="main-heading" tabindex="-1">{{ topic.title }}</h1>
        <p class="topic-intro">{{ topic.text }}</p>
        <div class="topic-tags">
          <span v-for="tag in topic.tags" :key="tag">{{ tag }}</span>
        </div>
        <p class="topic-review" :class="{ 'is-stale': contentReview.status !== 'current' }">{{ t('topicPage.checkedPrefix') }}{{ publicContentIndexCheckedAt }} · {{ contentReview.status === 'current' ? t('topicPage.checkedCurrent') : contentReview.label }} · {{ t('topicPage.guideDisclaimer') }}</p>
        <div class="topic-hero-actions">
          <a href="#topic-relations" class="button primary" @click.prevent="navigateToTopicSection('topic-relations')">{{ t('topicPage.startFromRelations') }} <span aria-hidden="true">↓</span></a>
          <a href="#topic-papers" class="button secondary" @click.prevent="navigateToTopicSection('topic-papers')">{{ t('topicPage.viewSelectedPapers') }} <span aria-hidden="true">↗</span></a>
          <button type="button" class="button secondary copy-topic-link-btn" aria-live="polite" @click="copyTopicLink">
            {{ copiedTopicLink ? (isEn ? 'Copied Topic Link' : '已复制专题链接') : (isEn ? 'Copy Topic Link' : '复制专题链接') }}
          </button>
          <a href="/#research-guides" class="topic-all-guides">{{ t('topicPage.allGuides') }} ↗</a>
        </div>
      </header>

      <div v-if="currentTopicVisual" class="topic-visual-wrapper">
        <figure class="topic-visual-panel">
          <img :src="currentTopicVisual.src" :alt="currentTopicVisual.alt" width="1000" height="400" loading="eager" fetchpriority="high" decoding="async">
          <figcaption>{{ t('topicPage.visualCaption') }}</figcaption>
        </figure>
        <ul class="topic-visual-labels" :aria-label="isEn ? 'Diagram key labels' : '插图关键标签'">
          <li v-for="label in currentTopicVisual.labels" :key="label">{{ label }}</li>
        </ul>
      </div>

      <div class="topic-reading-layout">
        <aside v-if="topicDetail" class="topic-sidebar" :aria-label="t('topicPage.sidebarToggle')">
          <a href="/" class="topic-sidebar-home">
            <span class="topic-sidebar-home-icon" aria-hidden="true">⌂</span>
            <span>{{ t('nav.backHome') }}</span>
            <span class="topic-sidebar-home-arrow" aria-hidden="true">↗</span>
          </a>
          <div class="topic-sidebar-heading">
            <span class="topic-sidebar-kicker">FIELD INDEX</span>
            <button
              type="button"
              class="topic-sidebar-toggle"
              :aria-expanded="isTopicNavOpen"
              @click="isTopicNavOpen = !isTopicNavOpen"
            >
              <span>{{ t('topicPage.sidebarToggle') }}</span>
              <span aria-hidden="true">{{ isTopicNavOpen ? '−' : '+' }}</span>
            </button>
          </div>
          <nav class="topic-local-nav" :class="{ 'is-open': isTopicNavOpen }" :aria-label="sectionCopy.localNavAria">
            <a
              v-for="(item, index) in topicNavigation"
              :key="item.target"
              :href="'#' + item.target"
              :class="{ 'is-active': activeTopicSection === item.target }"
              :aria-current="activeTopicSection === item.target ? 'location' : undefined"
              @click.prevent="navigateToTopicSection(item.target)"
            >
              <span class="topic-nav-index">{{ String(index + 1).padStart(2, '0') }}</span>
              <span>{{ item.label }}</span>
            </a>
          </nav>
        </aside>
        <div class="topic-content-column">

      <section class="topic-section" aria-labelledby="topic-question">
        <p class="eyebrow">01 / MOTIVATION</p>
        <h2 id="topic-question">{{ sectionHeading('topic-question') }}</h2>
        <p>{{ topic.question }}</p>
      </section>

      <section v-if="topicDetail" class="topic-section" aria-labelledby="topic-mechanisms">
        <p class="eyebrow">02 / PHYSICS IN FOCUS</p>
        <h2 id="topic-mechanisms">{{ sectionHeading('topic-mechanisms') }}</h2>
        <p class="section-intro">{{ topicDetail.lead }}</p>
        <div class="physics-card-grid">
          <article v-for="item in topicDetail.mechanisms" :key="item.title" class="physics-card">
            <p class="physics-card-label">{{ item.label }}</p>
            <h3>{{ item.title }}</h3>
            <p>{{ item.body }}</p>
            <code v-if="item.formula" class="physics-formula">{{ item.formula }}</code>
            <ul>
              <li v-for="check in item.checks" :key="check">{{ check }}</li>
            </ul>
          </article>
        </div>
      </section>

      <section v-if="topicDeepGuide" class="topic-section" aria-labelledby="topic-relations">
        <p class="eyebrow">03 / KEY RELATIONS & VALIDITY</p>
        <h2 id="topic-relations">{{ sectionHeading('topic-relations') }}</h2>
        <p class="section-intro">{{ topicDeepGuide.framing }}</p>
        <div class="relation-grid">
          <article v-for="item in topicDeepGuide.keyRelations" :key="item.title" class="relation-card">
            <p class="relation-label">{{ item.label }}</p>
            <h3>{{ item.title }}</h3>
            <code class="relation-formula">{{ item.formula }}</code>
            <p>{{ item.meaning }}</p>
            <div class="relation-note"><strong>{{ sectionCopy.applicableConditions }}</strong><p>{{ item.conditions }}</p></div>
            <div class="relation-warning"><strong>{{ sectionCopy.doesNotFollow }}</strong><p>{{ item.doesNotMean }}</p></div>
          </article>
        </div>
        <div class="prerequisite-panel">
          <strong>{{ sectionCopy.recommendedPrereqs }}</strong>
          <ul><li v-for="item in topicDeepGuide.prerequisites" :key="item">{{ item }}</li></ul>
        </div>
      </section>

      <section class="topic-section" aria-labelledby="topic-framework">
        <p class="eyebrow">04 / FRAMEWORK & METHODS</p>
        <h2 id="topic-framework">{{ sectionHeading('topic-framework') }}</h2>
        <p>{{ topic.methods }}</p>
      </section>

      <section v-if="topicDetail" class="topic-section" aria-labelledby="topic-workflow">
        <p class="eyebrow">05 / FROM MODEL TO EVIDENCE</p>
        <h2 id="topic-workflow">{{ sectionHeading('topic-workflow') }}</h2>
        <p class="section-intro">{{ sectionCopy.workflowIntro }}</p>
        <ol class="topic-workflow">
          <li v-for="item in topicDetail.workflow" :key="item.step">
            <span class="workflow-step">{{ item.step }}</span>
            <div><h3>{{ item.title }}</h3><p>{{ item.detail }}</p></div>
          </li>
        </ol>
      </section>

      <section v-if="topicDeepGuide && topicDeepGuide.analysisBlueprint" class="topic-section topic-analysis-blueprint" aria-labelledby="topic-blueprint">
        <p class="eyebrow">05A / TOPIC-SPECIFIC RESEARCH BLUEPRINT</p>
        <h2 id="topic-blueprint">{{ topicSectionTitles['topic-blueprint'] || topicDeepGuide.analysisBlueprint.title }}</h2>
        <p class="section-intro">{{ topicDeepGuide.analysisBlueprint.question }}</p>
        <p>{{ topicDeepGuide.analysisBlueprint.scope }}</p>
        <ol class="topic-workflow">
          <li v-for="item in topicDeepGuide.analysisBlueprint.steps" :key="item.step">
            <span class="workflow-step">{{ item.step }}</span>
            <div>
              <h3>{{ item.title }}</h3>
              <p>{{ item.detail }}</p>
              <p class="blueprint-output"><strong>{{ sectionCopy.stageOutput }}</strong>{{ item.output }}</p>
            </div>
          </li>
        </ol>
        <h3 class="blueprint-subheading">{{ sectionCopy.validationHeading }}</h3>
        <div class="interpretation-grid">
          <article v-for="item in topicDeepGuide.analysisBlueprint.validationChecks" :key="item.title" class="interpretation-card">
            <span>VALIDATION</span>
            <h3>{{ item.title }}</h3>
            <p>{{ item.detail }}</p>
          </article>
        </div>
        <div class="prerequisite-panel">
          <strong>{{ sectionCopy.reportingHeading }}</strong>
          <ul>
            <li v-for="item in topicDeepGuide.analysisBlueprint.reportingChecklist" :key="item">{{ item }}</li>
          </ul>
        </div>
      </section>

      <section class="topic-section" aria-labelledby="topic-observables">
        <p class="eyebrow">06 / OBSERVABLES</p>
        <h2 id="topic-observables">{{ sectionHeading('topic-observables') }}</h2>
        <p>{{ topic.probes }}</p>
        <p class="topic-caveat">{{ topic.detail }}</p>
      </section>

      <section v-if="topicBenchmark" class="topic-section topic-experiments-section" aria-labelledby="topic-experiments">
        <p class="eyebrow">06A / EXPERIMENTAL BENCHMARKS</p>
        <h2 id="topic-experiments">{{ topicSectionTitles['topic-experiments'] || (isEn ? 'Experimental Facilities & Benchmark Scope' : '主要实验装置与探测基准对比') }}</h2>
        <p class="section-intro">
          {{ isEn
            ? 'Architectural and physics-channel comparison across major experimental facilities in this area. Always check exact numerical exclusion bounds against HEPData or PDG releases.'
            : '以下列出该研究方向代表性国际/国内实验装置的选址、探测介质、核心物理通道与灵敏能区；具体排除限数值请以合作组论文、HEPData 与 PDG 最新正式发布为准。' }}
        </p>
        <div class="topic-table-scroll">
          <table class="topic-benchmark-table">
            <thead>
              <tr>
                <th scope="col">{{ isEn ? 'Facility' : '实验装置' }}</th>
                <th scope="col">{{ isEn ? 'Location / Platform' : '地点 / 平台' }}</th>
                <th scope="col">{{ isEn ? 'Detector Medium' : '核心探测介质' }}</th>
                <th scope="col">{{ isEn ? 'Primary Channels' : '主要物理通道' }}</th>
                <th scope="col">{{ isEn ? 'Target Regime' : '灵敏能区 / 频段' }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="exp in topicBenchmark.experiments" :key="exp.name">
                <th scope="row">{{ isEn ? (exp.nameEn || exp.name) : exp.name }}</th>
                <td>{{ isEn ? exp.locationEn : exp.locationZh }}</td>
                <td>{{ isEn ? exp.mediumEn : exp.mediumZh }}</td>
                <td>{{ isEn ? exp.channelEn : exp.channelZh }}</td>
                <td>{{ isEn ? exp.regimeEn : exp.regimeZh }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-if="topicBenchmark" class="topic-section topic-glossary-section" aria-labelledby="topic-glossary">
        <p class="eyebrow">06B / KEY TERMS &amp; SYMBOLS</p>
        <h2 id="topic-glossary">{{ topicSectionTitles['topic-glossary'] || (isEn ? 'Bilingual Key Terms & Symbols' : '核心物理术语与符号速查') }}</h2>
        <div class="topic-glossary-grid">
          <article v-for="entry in topicBenchmark.glossary" :key="entry.termEn" class="topic-glossary-card">
            <div class="glossary-head">
              <h3>{{ isEn ? entry.termEn : entry.termZh }}</h3>
              <span class="glossary-sub">{{ isEn ? entry.termZh : entry.termEn }}</span>
            </div>
            <code class="glossary-symbol">{{ entry.symbol }}</code>
            <p>{{ isEn ? entry.defEn : entry.defZh }}</p>
          </article>
        </div>
      </section>

      <section v-if="topicDetail" class="topic-section" aria-labelledby="topic-interpretation">
        <p class="eyebrow">07 / HOW TO READ THE RESULTS</p>
        <h2 id="topic-interpretation">{{ sectionHeading('topic-interpretation') }}</h2>
        <div class="interpretation-grid">
          <article v-for="item in topicDetail.interpretation" :key="item.tag" class="interpretation-card">
            <span>{{ item.tag }}</span><h3>{{ item.title }}</h3><p>{{ item.detail }}</p>
          </article>
        </div>
      </section>

      <section v-if="topicDeepGuide" class="topic-section" aria-labelledby="topic-assumptions">
        <p class="eyebrow">08 / ASSUMPTIONS & FAILURE MODES</p>
        <h2 id="topic-assumptions">{{ sectionHeading('topic-assumptions') }}</h2>
        <p class="section-intro">{{ sectionCopy.assumptionsIntro }}</p>
        <div class="assumption-grid">
          <article v-for="item in topicDeepGuide.assumptions" :key="item.title" class="assumption-card">
            <span aria-hidden="true">!</span><div><h3>{{ item.title }}</h3><p>{{ item.detail }}</p></div>
          </article>
        </div>
      </section>

      <section v-if="topicDeepGuide" class="topic-section" aria-labelledby="topic-questions">
        <p class="eyebrow">09 / RESEARCH ENTRY POINTS</p>
        <h2 id="topic-questions">{{ sectionHeading('topic-questions') }}</h2>
        <div class="research-question-grid">
          <article v-for="(item, index) in topicDeepGuide.researchQuestions" :key="item.title" class="research-question-card">
            <span class="question-index">{{ String(index + 1).padStart(2, '0') }}</span><h3>{{ item.title }}</h3><p>{{ item.detail }}</p>
          </article>
        </div>
        <div v-if="topicBenchmark" class="topic-practice-banner">
          <div>
            <span class="practice-eyebrow">{{ isEn ? 'HANDS-ON CONTINUATION' : '从导读进入实战演练' }}</span>
            <h3>{{ isEn ? 'Run interactive calculations or follow the 6-stage project workflow' : '立即在交互物理沙盒中验证公式，或启动六阶段科研实战路线' }}</h3>
            <p>{{ isEn
              ? 'Open the matching Research Project Navigator track with checklists and Markdown dossier export, or launch the offline calculator with live SVG plots and Python script export.'
              : '进入对应方向的六阶段科研项目导航（含任务清单、离线验证与研究档案导出），或在物理工具箱中实时绘制曲线并导出 Python 复现脚本。' }}</p>
          </div>
          <div class="practice-actions">
            <router-link :to="`/guide?track=${topicBenchmark.guideTrackId}`" class="button primary">
              {{ isEn ? 'Launch Matching Project Track →' : '启动对应科研实战路线 →' }}
            </router-link>
            <router-link :to="`/tools?tab=${topicBenchmark.toolsTab}#hep-calculator`" class="button secondary">
              {{ isEn ? 'Open Calculator & Live Plot ↗' : '打开对应计算器与曲线 ↗' }}
            </router-link>
          </div>
        </div>
      </section>

      <section v-if="topicDeepGuide" class="topic-section topic-source-notes" aria-labelledby="topic-source-notes">
        <p class="eyebrow">10 / SOURCE NOTES</p>
        <h2 id="topic-source-notes">{{ sectionHeading('topic-source-notes') }}</h2>
        <p class="section-intro">{{ sectionCopy.sourcesIntro }}</p>
        <div class="topic-source-grid">
          <a v-for="item in topicDeepGuide.references" :key="item.url" :href="item.url" target="_blank" rel="noopener noreferrer" class="topic-source-card">
            <strong>{{ item.title }} <span aria-hidden="true">↗</span></strong><p>{{ item.note }}</p>
          </a>
        </div>
      </section>

      <section class="topic-section topic-papers-section" aria-labelledby="topic-papers">
        <p class="eyebrow">11 / SELECTED PAPERS</p>
        <h2 id="topic-papers">{{ sectionHeading('topic-papers') }}</h2>
        <div class="topic-papers-head">
          <p class="section-intro">{{ sectionCopy.papersIntro }}</p>
          <div v-if="topic" class="topic-papers-actions">
            <button
              type="button"
              class="topic-export-btn"
              :disabled="!topicAllPapers.length"
              @click="downloadTopicBibtex"
            >
              {{ t('topicPage.exportTopicBibtex') }} <span aria-hidden="true">↓</span>
            </button>
            <button
              type="button"
              class="topic-export-btn"
              :disabled="!topicAllPapers.length"
              @click="downloadTopicRis"
            >
              {{ t('topicPage.exportTopicRis') }} <span aria-hidden="true">↓</span>
            </button>
            <button
              type="button"
              class="topic-export-btn"
              :disabled="!topicAllPapers.length"
              @click="downloadTopicLatexEu"
            >
              {{ isEn ? 'Export LaTeX (EU)' : '导出 LaTeX (EU)' }} <span aria-hidden="true">↓</span>
            </button>
            <button
              type="button"
              class="topic-export-btn"
              :disabled="!topicAllPapers.length"
              @click="downloadTopicCslJson"
            >
              {{ t('topicPage.exportTopicCslJson') }} <span aria-hidden="true">↓</span>
            </button>
            <router-link class="topic-archive-link" :to="`/publications?category=${topicCategoryId}`">
              {{ isEn
                ? `Browse all ${topicAllPapers.length} papers in Archive →`
                : `查看本方向全部 ${topicAllPapers.length} 篇论文 →` }}
            </router-link>
          </div>
        </div>
        <div class="topic-publications">
          <ul>
            <li v-for="paper in relatedPapers" :key="paper.id">
              <div>
                <a :href="paper.source_url" target="_blank" rel="noopener noreferrer"><template v-for="(seg, idx) in formatPhysicsTitleTokens(paper.title)" :key="idx"><sub v-if="seg.tag === 'sub'">{{ seg.text }}</sub><sup v-else-if="seg.tag === 'sup'">{{ seg.text }}</sup><template v-else>{{ seg.text }}</template></template> ↗</a>
                <p>{{ paper.authors.join(', ') }}</p>
                <p v-if="isEn ? paper.summaryEn : paper.summary" class="topic-paper-summary"><template v-for="(seg, idx) in formatPhysicsTitleTokens(isEn ? paper.summaryEn : paper.summary)" :key="idx"><sub v-if="seg.tag === 'sub'">{{ seg.text }}</sub><sup v-else-if="seg.tag === 'sup'">{{ seg.text }}</sup><template v-else>{{ seg.text }}</template></template></p>
                <small>arXiv:{{ paper.id }} · {{ paper.year }} · {{ paper.status === 'published' ? (paper.journal || sectionCopy.publishedLabel) : sectionCopy.preprintLabel }}</small>
              </div>
              <div class="topic-paper-links">
                <a class="doi-link" :href="`https://arxiv.org/pdf/${paper.id}`" target="_blank" rel="noopener noreferrer">PDF ↗</a>
                <a v-if="paperAlphaXivUrl(paper)" class="doi-link" :href="paperAlphaXivUrl(paper)" target="_blank" rel="noopener noreferrer">alphaXiv ↗</a>
                <a v-if="paper.doi" class="doi-link" :href="'https://doi.org/' + paper.doi" target="_blank" rel="noopener noreferrer">DOI ↗</a>
                <a v-if="paper.inspire_url" class="doi-link" :href="paper.inspire_url" target="_blank" rel="noopener noreferrer">INSPIRE ↗</a>
                <button type="button" class="citation-copy-btn" :class="{ 'is-copied': copiedCitationId === paper.id }" aria-live="polite" @click="copyPaperCitation(paper)">
                  {{ copiedCitationId === paper.id ? (isEn ? 'Copied ✓' : '已复制引用 ✓') : t('home.copyCitation') }}
                </button>
                <button type="button" class="bibtex-copy-btn" :class="{ 'is-copied': copiedId === paper.id }" aria-live="polite" @click="copyPaperBibtex(paper)">
                  {{ copiedId === paper.id ? (isEn ? 'Copied BibTeX ✓' : '已复制 BibTeX ✓') : t('home.copyBibtex') }}
                </button>
                <button type="button" class="latex-copy-btn" :class="{ 'is-copied': copiedLatexId === paper.id }" aria-live="polite" @click="copyPaperLatexEu(paper)">
                  {{ copiedLatexId === paper.id ? (isEn ? 'Copied LaTeX ✓' : '已复制 LaTeX ✓') : (isEn ? 'Copy LaTeX' : '复制 LaTeX') }}
                </button>
              </div>
            </li>
          </ul>
        </div>
        <details v-if="additionalTopicPapers.length" class="topic-more-papers">
          <summary>
            {{ isEn
              ? `Show ${additionalTopicPapers.length} additional verified papers in this topic (${topicAllPapers.length} total)`
              : `展开本方向其余 ${additionalTopicPapers.length} 篇已核验论文（本方向共 ${topicAllPapers.length} 篇）` }}
          </summary>
          <ul class="topic-more-list">
            <li v-for="paper in additionalTopicPapers" :key="paper.id">
              <div>
                <a :href="paper.source_url" target="_blank" rel="noopener noreferrer"><template v-for="(seg, idx) in formatPhysicsTitleTokens(paper.title)" :key="idx"><sub v-if="seg.tag === 'sub'">{{ seg.text }}</sub><sup v-else-if="seg.tag === 'sup'">{{ seg.text }}</sup><template v-else>{{ seg.text }}</template></template> ↗</a>
                <small>arXiv:{{ paper.id }} · {{ paper.year }} · {{ paper.status === 'published' ? (paper.journal || sectionCopy.publishedLabel) : sectionCopy.preprintLabel }}</small>
              </div>
              <div class="topic-paper-links">
                <a class="doi-link" :href="`https://arxiv.org/pdf/${paper.id}`" target="_blank" rel="noopener noreferrer">PDF ↗</a>
                <a v-if="paperAlphaXivUrl(paper)" class="doi-link" :href="paperAlphaXivUrl(paper)" target="_blank" rel="noopener noreferrer">alphaXiv ↗</a>
                <a v-if="paper.doi" class="doi-link" :href="'https://doi.org/' + paper.doi" target="_blank" rel="noopener noreferrer">DOI ↗</a>
                <a v-if="paper.inspire_url" class="doi-link" :href="paper.inspire_url" target="_blank" rel="noopener noreferrer">INSPIRE ↗</a>
                <button type="button" class="citation-copy-btn" :class="{ 'is-copied': copiedCitationId === paper.id }" aria-live="polite" @click="copyPaperCitation(paper)">
                  {{ copiedCitationId === paper.id ? (isEn ? 'Copied ✓' : '已复制引用 ✓') : t('home.copyCitation') }}
                </button>
                <button type="button" class="bibtex-copy-btn" :class="{ 'is-copied': copiedId === paper.id }" aria-live="polite" @click="copyPaperBibtex(paper)">
                  {{ copiedId === paper.id ? (isEn ? 'Copied BibTeX ✓' : '已复制 BibTeX ✓') : t('home.copyBibtex') }}
                </button>
                <button type="button" class="latex-copy-btn" :class="{ 'is-copied': copiedLatexId === paper.id }" aria-live="polite" @click="copyPaperLatexEu(paper)">
                  {{ copiedLatexId === paper.id ? (isEn ? 'Copied LaTeX ✓' : '已复制 LaTeX ✓') : (isEn ? 'Copy LaTeX' : '复制 LaTeX') }}
                </button>
              </div>
            </li>
          </ul>
        </details>
      </section>

      <section v-if="topicDetail" class="topic-section topic-resource-section" aria-labelledby="topic-resources">
        <p class="eyebrow">12 / RESEARCH LINKS</p>
        <h2 id="topic-resources">{{ sectionHeading('topic-resources') }}</h2>
        <p class="section-intro">{{ sectionCopy.resourcesIntro }}</p>
        <div class="topic-resource-grid">
          <a v-for="resource in topicResources" :key="resource.id" class="topic-resource-card" :href="resource.url" target="_blank" rel="noopener noreferrer">
            <span class="resource-category">{{ resourceCategoryLabel(resource.category) }}</span>
            <strong>{{ resource.name }} <span aria-hidden="true">↗</span></strong>
            <p>{{ isEn ? (resourceDescriptionsEn[resource.id] || resource.description) : resource.description }}</p>
          </a>
        </div>
      </section>

      <nav
        v-if="prevTopic || nextTopic"
        class="topic-pager"
        :aria-label="isEn ? 'Adjacent research topics' : '相邻研究方向导航'"
      >
        <router-link v-if="prevTopic" :to="`/research/${prevTopic.id}`" class="topic-pager-card is-prev">
          <span class="topic-pager-dir">← {{ isEn ? 'Previous Direction' : '上一研究方向' }} · {{ prevTopic.number }} {{ prevTopic.symbol }}</span>
          <strong>{{ prevTopic.title }}</strong>
        </router-link>
        <span v-else class="topic-pager-spacer" aria-hidden="true"></span>
        <router-link v-if="nextTopic" :to="`/research/${nextTopic.id}`" class="topic-pager-card is-next">
          <span class="topic-pager-dir">{{ nextTopic.number }} {{ nextTopic.symbol }} · {{ isEn ? 'Next Direction' : '下一研究方向' }} →</span>
          <strong>{{ nextTopic.title }}</strong>
        </router-link>
      </nav>

      <footer class="topic-footer">
        <p>{{ sectionCopy.footerDisclaimer }}</p>
        <router-link to="/" class="button secondary">{{ t('nav.backHome') }}</router-link>
      </footer>
        </div>
      </div>
    </template>
    <section v-else class="topic-not-found">
      <p class="eyebrow">404 / NOT FOUND</p>
      <h1 id="main-heading" tabindex="-1">{{ isEn ? 'Research topic not found.' : '没有找到这个研究专题。' }}</h1>
      <p>{{ isEn ? 'This topic link may have changed or is not public yet.' : '专题链接可能已更名，或该主题尚未公开。' }}</p>
      <router-link to="/" class="button primary">{{ t('nav.backHomeShort') }}</router-link>
    </section>
  </main>
</template>

<style scoped>
.research-topic-page { width:min(1280px,calc(100% - 48px)); margin:0 auto; padding:16px 0 80px; color:var(--text); }
.topic-paper-links { display:flex; flex-wrap:wrap; align-items:center; gap:10px; flex-shrink:0; }
.topic-paper-summary { margin-top:6px; color:var(--muted); font-size:13px; line-height:1.75; }
.bibtex-copy-btn, .latex-copy-btn { border:1px solid var(--line); border-radius:6px; background:transparent; color:var(--accent); padding:4px 10px; font-size:12px; cursor:pointer; }
.bibtex-copy-btn:hover, .latex-copy-btn:hover { border-color:var(--accent); }
.topic-breadcrumb { display:flex; flex-wrap:wrap; gap:10px; align-items:center; color:var(--muted); font-size:13px; margin-bottom:52px; }
.topic-breadcrumb a { color:var(--accent); }
.topic-breadcrumb .topic-breadcrumb-home { display:inline-flex; align-items:center; gap:8px; min-height:44px; padding:10px 14px; border:1px solid var(--accent); border-radius:10px; background:var(--accent); color:var(--accent-ink); font-size:13px; font-weight:600; text-decoration:none; transition:background .16s ease,border-color .16s ease,transform .16s ease; }
.topic-breadcrumb .topic-breadcrumb-home:hover { background:var(--accent-strong); border-color:var(--accent-strong); transform:translateY(-1px); }
.topic-breadcrumb .topic-breadcrumb-home:focus-visible { outline:2px solid var(--focus); outline-offset:3px; }
.topic-hero { position:relative; overflow:hidden; padding:clamp(28px,6vw,64px); border:1px solid var(--line); border-radius:18px; background:var(--panel); box-shadow:var(--shadow); }
.eyebrow,.topic-kicker { color:var(--accent); font-size:11px; letter-spacing:.14em; text-transform:uppercase; }
.topic-symbol { position:absolute; right:28px; top:6px; font-family:var(--serif); font-size:clamp(120px,24vw,230px); line-height:1; color:var(--accent); opacity:.09; pointer-events:none; }
.topic-kicker { position:relative; margin-top:36px; }
.topic-hero h1 { position:relative; margin:14px 0 20px; max-width:700px; font-family:var(--serif); font-size:clamp(36px,5vw,58px); line-height:1.22; font-weight:400; letter-spacing:-.035em; }
.topic-intro { position:relative; max-width:680px; font-size:16px; line-height:1.95; color:var(--soft); }
.topic-tags { display:flex; flex-wrap:wrap; gap:8px; margin-top:28px; }
.topic-tags span { padding:6px 12px; border:1px solid var(--line); border-radius:999px; font-size:12px; color:var(--muted); }
.topic-review { position:relative; margin-top:22px; color:var(--muted); font-size:12px; line-height:1.7; }
.topic-review.is-stale { color:var(--warning); font-weight:600; }
.topic-hero-actions { position:relative; display:flex; flex-wrap:wrap; align-items:center; gap:10px 14px; margin-top:28px; }
.topic-hero-actions .button { min-height:46px; }
.topic-all-guides { color:var(--accent); font-size:13px; text-underline-offset:4px; }
.topic-all-guides:hover { text-decoration:underline; }
.topic-visual-panel { position:relative; height:clamp(220px,30vw,360px); margin:18px 0 26px; overflow:hidden; border:1px solid var(--line); border-radius:15px; background:#07131d; box-shadow:var(--shadow); }
.topic-visual-panel::after { content:""; position:absolute; inset:0; pointer-events:none; background:linear-gradient(90deg,rgba(4,14,22,.08),transparent 45%,rgba(4,14,22,.18)); }
.topic-visual-panel img { display:block; width:100%; height:100%; object-fit:cover; object-position:center; }
.topic-visual-panel figcaption { position:absolute; right:12px; bottom:10px; z-index:1; padding:5px 8px; border:1px solid rgba(160,220,232,.24); border-radius:6px; background:rgba(3,13,21,.72); color:#d2e8ec; font-size:10px; letter-spacing:.04em; }
.topic-visual-labels { display:none; }
.topic-reading-layout { display:grid; grid-template-columns:220px minmax(0,1fr); align-items:start; gap:clamp(24px,3vw,40px); margin-top:4px; }
.topic-sidebar { position:sticky; top:18px; align-self:start; box-sizing:border-box; max-height:calc(100vh - 36px); overflow-y:auto; overscroll-behavior:contain; padding:12px; border:1px solid var(--line); border-radius:14px; background:var(--panel); box-shadow:var(--shadow); scrollbar-width:thin; scrollbar-color:var(--line) transparent; }
.topic-sidebar-home { display:flex; align-items:center; gap:9px; min-height:44px; margin:0 0 12px; padding:10px 12px; border:1px solid var(--accent); border-radius:10px; background:var(--accent); color:var(--accent-ink); font-size:12px; font-weight:600; line-height:1.4; text-decoration:none; transition:background .16s ease,border-color .16s ease,transform .16s ease; }
.topic-sidebar-home:hover { background:var(--accent-strong); border-color:var(--accent-strong); transform:translateY(-1px); }
.topic-sidebar-home:focus-visible { outline:2px solid var(--focus); outline-offset:3px; }
.topic-sidebar-home-icon { flex-shrink:0; font-size:18px; line-height:1; }
.topic-sidebar-home-arrow { margin-left:auto; font-size:14px; }
.topic-sidebar-heading { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 8px 12px; border-bottom:1px solid var(--line); }
.topic-sidebar-kicker { color:var(--muted); font-size:11.5px; letter-spacing:.12em; }
.topic-sidebar-toggle { display:none; }
.topic-sidebar-toggle:focus-visible { outline:2px solid var(--accent); outline-offset:3px; }
.topic-local-nav { display:flex; flex-direction:column; gap:3px; padding-top:10px; }
.topic-local-nav a { display:grid; grid-template-columns:22px minmax(0,1fr); align-items:start; gap:7px; padding:9px 8px; border-left:2px solid transparent; border-radius:7px; color:var(--soft); font-size:12px; line-height:1.55; text-decoration:none; transition:background .16s ease,color .16s ease,border-color .16s ease; }
.topic-nav-index { padding-top:1px; color:var(--muted); font-family:var(--font-mono,ui-monospace,monospace); font-size:11.5px; }
.topic-local-nav a:hover,.topic-local-nav a:focus-visible,.topic-local-nav a.is-active { background:var(--surface); color:var(--accent); outline-offset:2px; }
.topic-local-nav a.is-active { border-left-color:var(--accent); }
.topic-local-nav a.is-active .topic-nav-index { color:var(--accent); }
.topic-content-column { min-width:0; }
:global(html) { scroll-behavior:smooth; }
.topic-section { padding:44px 0; border-bottom:1px solid var(--line); scroll-margin-top:28px; }
.topic-section h2 { margin:10px 0 18px; font-family:var(--serif); font-size:clamp(26px,3vw,34px); font-weight:400; }
.topic-section h2[id] { scroll-margin-top:28px; }
.topic-section>p:not(.eyebrow) { max-width:800px; color:var(--soft); font-size:16px; line-height:1.95; }
.topic-section .topic-caveat { margin-top:22px; padding:16px 18px; border-left:3px solid var(--accent); background:var(--surface); font-size:14px; }
 .section-intro { margin-bottom:22px; font-size:14px!important; }
.relation-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; margin-top:24px; }
.relation-card { min-width:0; padding:24px; border:1px solid var(--line); border-radius:15px; background:var(--panel); }
.relation-label { color:var(--accent); font-size:11.5px; letter-spacing:.12em; line-height:1.7; }
.relation-card h3,.assumption-card h3,.research-question-card h3 { margin:10px 0 12px; font-size:17px; font-weight:600; line-height:1.55; }
.relation-formula { display:block; margin:14px 0; padding:13px 14px; border:1px solid var(--line); border-radius:9px; background:var(--surface); color:var(--text); font-family:var(--font-mono,ui-monospace,monospace); font-size:12px; line-height:1.85; white-space:normal; overflow-wrap:anywhere; }
.relation-card>p:not(.relation-label),.relation-note p,.relation-warning p,.assumption-card p,.research-question-card p,.topic-source-card p { color:var(--soft); font-size:13px; line-height:1.9; }
.relation-note,.relation-warning { margin-top:16px; padding:13px 14px; border-left:2px solid var(--line); background:var(--surface); }
.relation-note strong,.relation-warning strong { display:block; margin-bottom:5px; color:var(--accent); font-size:12px; }
.relation-warning { border-left-color:var(--warning); }
.relation-warning strong { color:var(--warning); }
.prerequisite-panel { margin-top:16px; padding:18px 22px; border:1px dashed var(--line); border-radius:12px; }
.prerequisite-panel>strong { color:var(--text); font-size:13px; }
.prerequisite-panel ul { display:flex; flex-wrap:wrap; gap:8px 28px; margin:12px 0 0; padding-left:18px; color:var(--muted); font-size:12px; line-height:1.8; }
.assumption-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:22px; }
.assumption-card { display:grid; grid-template-columns:30px minmax(0,1fr); gap:12px; padding:20px; border:1px solid var(--line); border-radius:13px; background:var(--panel); }
.assumption-card>span { display:grid; place-items:center; width:26px; height:26px; border:1px solid var(--warning); border-radius:50%; color:var(--warning); font-size:13px; }
.assumption-card h3 { margin:0 0 8px; }
.research-question-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin-top:22px; }
.research-question-card { padding:22px; border:1px solid var(--line); border-radius:13px; background:var(--panel); }
.question-index { color:var(--accent); font-family:var(--font-mono,ui-monospace,monospace); font-size:12px; letter-spacing:.1em; }
.research-question-card h3 { margin-top:18px; }
.topic-source-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:22px; }
.topic-source-card { display:block; padding:20px; border:1px solid var(--line); border-radius:13px; background:var(--panel); text-decoration:none; transition:border-color .18s ease,transform .18s ease; }
.topic-source-card:hover { border-color:var(--accent); transform:translateY(-2px); }
.topic-source-card strong { color:var(--accent); font-size:14px; line-height:1.7; overflow-wrap:anywhere; }
.topic-source-card p { margin-top:8px; }
.physics-card-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; margin-top:24px; }
.physics-card,.interpretation-card { min-width:0; padding:22px; border:1px solid var(--line); border-radius:14px; background:var(--panel); }
.physics-card-label,.interpretation-card>span { color:var(--accent); font-size:11.5px; letter-spacing:.1em; line-height:1.6; }
 .physics-card h3,.interpretation-card h3,.topic-workflow h3 { margin:10px 0 12px; font-size:17px; font-weight:600; line-height:1.5; }
.physics-formula { display:block; margin:14px 0 10px; padding:10px 12px; border:1px solid var(--line); border-radius:8px; background:var(--surface); color:var(--text); font-family:var(--font-mono,ui-monospace,monospace); font-size:12px; line-height:1.7; white-space:normal; overflow-wrap:anywhere; }
.physics-card>p:not(.physics-card-label),.interpretation-card p,.topic-workflow li p { color:var(--soft); font-size:14px; line-height:1.9; }
.physics-card ul { margin:14px 0 0; padding-left:18px; color:var(--muted); font-size:12px; line-height:1.9; }
.blueprint-output { margin:8px 0 0!important; padding-left:12px; border-left:2px solid var(--line); color:var(--muted)!important; font-size:13px!important; }
.blueprint-subheading { margin:28px 0 0; font-size:17px; font-weight:600; line-height:1.6; }
.topic-workflow { display:grid; gap:0; list-style:none; padding:0; margin:22px 0 0; }
.topic-workflow li { display:grid; grid-template-columns:48px minmax(0,1fr); gap:16px; padding:20px 0; border-bottom:1px solid var(--line); }
.workflow-step { display:grid; place-items:center; width:38px; height:38px; border:1px solid var(--line); border-radius:50%; color:var(--accent); font-size:12px; }
.topic-workflow h3 { margin:0 0 6px; }
.interpretation-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:22px; }
.interpretation-card>span { display:inline-block; padding:3px 7px; border:1px solid var(--line); border-radius:999px; }
.topic-resource-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin-top:24px; }
.topic-resource-card { display:flex; flex-direction:column; align-items:flex-start; min-width:0; padding:18px; border:1px solid var(--line); border-radius:13px; background:var(--panel); text-decoration:none; transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease; }
.topic-resource-card:hover { transform:translateY(-2px); border-color:var(--accent); box-shadow:var(--shadow); }
.resource-category { margin-bottom:12px; color:var(--muted); font-size:11.5px; letter-spacing:.06em; }
.topic-resource-card strong { color:var(--accent); font-size:14px; line-height:1.6; overflow-wrap:anywhere; }
.topic-resource-card strong span { display:inline-block; margin-left:2px; }
.topic-resource-card p { margin-top:8px; color:var(--soft); font-size:12px; line-height:1.8; }
.topic-publications ul { list-style:none; padding:0; margin:0; }
.topic-publications li { display:flex; justify-content:space-between; align-items:flex-start; gap:24px; padding:20px 0; border-bottom:1px solid var(--line); }
.topic-publications li>div { min-width:0; }
.topic-publications li a { color:var(--accent); line-height:1.75; overflow-wrap:anywhere; }
.topic-publications li p { margin-top:8px; color:var(--soft); font-size:13px; line-height:1.8; }
.topic-publications li small { display:block; margin-top:6px; color:var(--muted); font-size:12px; }
.topic-publications li .doi-link { flex-shrink:0; font-size:13px; }
.topic-table-scroll { width:100%; overflow-x:auto; -webkit-overflow-scrolling:touch; margin-top:20px; border:1px solid var(--line); border-radius:14px; background:var(--surface); }
.topic-benchmark-table { width:100%; min-width:620px; border-collapse:collapse; font-size:13px; text-align:left; }
.topic-benchmark-table th, .topic-benchmark-table td { padding:12px 14px; border-bottom:1px solid var(--line); vertical-align:top; line-height:1.65; }
.topic-benchmark-table thead th { font-size:11px; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); background:var(--raised); font-weight:600; }
.topic-benchmark-table tbody th { font-weight:600; color:var(--text); white-space:nowrap; }
.topic-benchmark-table tbody td { color:var(--soft); }
.topic-benchmark-table tbody tr:last-child th, .topic-benchmark-table tbody tr:last-child td { border-bottom:0; }
.topic-glossary-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; margin-top:20px; }
.topic-glossary-card { min-width:0; padding:20px; border:1px solid var(--line); border-radius:16px; background:var(--surface); display:flex; flex-direction:column; gap:10px; }
.glossary-head { display:flex; flex-direction:column; gap:3px; }
.glossary-head h3 { margin:0; font-size:17px; font-weight:500; line-height:1.4; color:var(--text); }
.glossary-sub { font-size:11px; color:var(--muted); }
.glossary-symbol { display:inline-block; align-self:flex-start; max-width:100%; overflow-wrap:anywhere; padding:4px 9px; border-radius:8px; background:var(--raised); border:1px solid var(--line); color:var(--accent); font-size:12px; }
.topic-glossary-card p { margin:0; font-size:13px; line-height:1.8; color:var(--soft); }
.topic-practice-banner { margin-top:24px; padding:22px 24px; border:1px solid color-mix(in srgb, var(--accent) 42%, var(--line)); border-radius:16px; background:var(--raised); display:flex; justify-content:space-between; align-items:center; gap:20px; flex-wrap:wrap; }
.topic-practice-banner > div:first-child { flex:1 1 320px; min-width:0; }
.practice-eyebrow { display:block; font-size:11.5px; letter-spacing:.12em; color:var(--accent); margin-bottom:6px; }
.topic-practice-banner h3 { margin:0 0 8px; font-size:18px; font-weight:500; line-height:1.45; }
.topic-practice-banner p { margin:0; font-size:13px; line-height:1.8; color:var(--soft); }
.practice-actions { display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
@media (max-width: 760px) { .topic-glossary-grid { grid-template-columns:1fr; } .topic-practice-banner { padding:18px; } }
.topic-footer { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:20px; padding-top:28px; }
.topic-footer p { max-width:640px; color:var(--muted); font-size:13px; line-height:1.8; }
.topic-not-found { padding:64px 0; }
.topic-not-found h1 { margin:16px 0; font-family:var(--serif); font-weight:400; font-size:clamp(32px,5vw,48px); }
.topic-not-found>p:not(.eyebrow) { margin-bottom:24px; color:var(--muted); }
@media(prefers-reduced-motion:reduce) {
  :global(html) { scroll-behavior:auto; }
  .topic-local-nav a { transition:none; }
}
@media(max-width:980px) {
  .topic-reading-layout { grid-template-columns:1fr; gap:12px; }
  .topic-sidebar { top:8px; z-index:20; box-sizing:border-box; max-height:calc(100vh - 16px); max-height:calc(100dvh - 16px); padding:8px 10px; background:color-mix(in srgb,var(--panel) 90%,transparent); backdrop-filter:blur(14px); }
  .topic-sidebar-heading { padding:0; border:0; }
  .topic-sidebar-kicker { padding-left:4px; }
  .topic-sidebar-toggle { display:flex; align-items:center; gap:18px; min-height:38px; padding:6px 10px; border:1px solid var(--line); border-radius:8px; background:var(--surface); color:var(--text); font:inherit; font-size:12px; cursor:pointer; }
  .topic-section h2[id] { scroll-margin-top:82px; }
  .topic-local-nav { display:none; max-height:58vh; overflow-y:auto; padding-top:10px; }
  .topic-local-nav.is-open { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; }
  .topic-local-nav a { padding:8px; }
}
@media(max-width:760px) { .physics-card-grid,.interpretation-grid,.relation-grid,.assumption-grid { grid-template-columns:1fr; } .research-question-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .topic-source-grid { grid-template-columns:1fr; } .topic-resource-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media(max-width:600px) {
  .research-topic-page { width:calc(100% - 36px); padding-top:18px; }
  .topic-hero-actions { align-items:stretch; flex-direction:column; }
  .topic-hero-actions .button { justify-content:space-between; }
  .topic-all-guides { padding:8px 2px; }
  .research-question-grid { grid-template-columns:1fr; }
  .relation-card { padding:18px; }
  .relation-formula { font-size:11px; }
  .topic-breadcrumb { margin-bottom:28px; padding-right:56px; }
  .topic-hero { padding:26px 22px; }
  .topic-intro,.topic-section>p:not(.eyebrow) { font-size:14px; }
  .topic-publications li { gap:12px; }
  .topic-local-nav.is-open { grid-template-columns:1fr; }
  .topic-local-nav a { padding:8px; }
  .physics-card,.interpretation-card { padding:18px; }
  .topic-resource-grid { grid-template-columns:1fr; }
  .topic-workflow li { grid-template-columns:36px minmax(0,1fr); gap:10px; }
  .workflow-step { width:32px; height:32px; }
  .topic-visual-panel { height:auto; margin-top:12px; }
  .topic-visual-panel img { height:150px; }
  .topic-visual-panel figcaption { position:static; text-align:right; border:0; border-top:1px solid rgba(160,220,232,.24); border-radius:0; padding:6px 8px; font-size:11px; line-height:1.45; }
  .topic-visual-labels { display:flex; flex-wrap:wrap; gap:6px; list-style:none; margin:8px 0 20px; padding:0; }
  .topic-visual-labels li { padding:5px 8px; border:1px solid var(--line); border-radius:999px; background:var(--panel); color:var(--muted); font-size:12px; line-height:1.45; }
}
@supports not (overflow-x: clip) {
  @media(max-width:760px) {
    .topic-sidebar { position:static; max-height:none; overflow:visible; }
  }
}
@media (prefers-reduced-motion: reduce) {
  :global(html) { scroll-behavior:auto; }
  .topic-breadcrumb .topic-breadcrumb-home,.topic-sidebar-home { transition:none; }
}
.topic-pager {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
}
.topic-pager-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px 18px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  color: var(--text);
  text-decoration: none;
  transition: border-color .16s ease, transform .16s ease;
}
.topic-pager-card:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
}
.topic-pager-card.is-next {
  text-align: right;
  align-items: flex-end;
}
.topic-pager-dir {
  color: var(--accent);
  font-size: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.topic-pager-card strong {
  font-size: 15px;
  font-weight: 500;
  line-height: 1.45;
}
@media (max-width: 680px) {
  .topic-pager { grid-template-columns: 1fr; }
  .topic-pager-card.is-next { text-align: left; align-items: flex-start; }
}
@media print {
  .breadcrumb, .topic-local-nav, .topic-nav-toggle, .topic-toc-drawer, .copy-topic-link-btn, .topic-pager, .paper-actions button, .page-footer { display:none !important; }
  .topic-page { width:100%; max-width:none; padding:0; color:#111; background:#fff; }
  .topic-papers-actions, .citation-copy-btn, .bibtex-copy-btn, .latex-copy-btn { display:none !important; }
  section, article, aside { break-inside:avoid; background:#fff !important; border-color:#ccc !important; }
}
.topic-papers-head { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px 18px; }
.topic-papers-actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; }
.topic-export-btn {
  padding:5px 11px;
  border:1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius:999px;
  background:var(--surface, #ffffff);
  color:var(--soft, #344354);
  font-size:12.5px;
  font-weight:500;
  cursor:pointer;
  transition:border-color .16s ease, color .16s ease, background-color .16s ease;
}
.topic-export-btn:hover:not(:disabled) {
  border-color:var(--accent, #254e7a);
  color:var(--accent, #254e7a);
  background:var(--raised, rgba(37, 78, 122, 0.08));
}
.topic-export-btn:disabled { opacity:.5; cursor:not-allowed; }
.topic-export-btn:focus-visible { outline:2px solid var(--accent, #254e7a); outline-offset:2px; }
.topic-archive-link { color:var(--accent); font-size:13px; font-weight:500; text-decoration:none; white-space:nowrap; }
.topic-archive-link:hover { text-decoration:underline; }

.topic-more-papers {
  margin-top: 16px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  padding: 12px 16px;
}
.topic-more-papers summary {
  cursor: pointer;
  font-weight: 600;
  font-size: 13.5px;
  color: var(--accent);
}
.topic-more-list {
  list-style: none;
  padding: 10px 0 0;
  margin: 12px 0 0;
  border-top: 1px solid var(--line);
}
.topic-more-list li {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  padding: 14px 0;
  border-bottom: 1px solid var(--line);
}
.topic-more-list li:last-child { border-bottom: none; }
.topic-more-list li > div { min-width: 0; }
.topic-more-list li a { color: var(--accent); line-height: 1.7; overflow-wrap: anywhere; }
.topic-more-list li small { display: block; margin-top: 5px; color: var(--muted); font-size: 12px; }
.topic-more-list li .doi-link { flex-shrink: 0; font-size: 13px; }
.citation-copy-btn {
  padding: 5px 11px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 999px;
  background: transparent;
  color: var(--soft, #344354);
  font-size: 12px;
  cursor: pointer;
}

.citation-copy-btn:hover,
.citation-copy-btn.is-copied,
.bibtex-copy-btn.is-copied,
.latex-copy-btn.is-copied {
  border-color: var(--accent, #254e7a);
  color: var(--accent, #254e7a);
  background: var(--raised, rgba(37, 78, 122, 0.08));
}
</style>
