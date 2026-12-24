<script setup>
import '../styles/publicHomeWorldline.css'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, nextTick, watch } from 'vue'
import { usePublicHomeLocale } from '../composables/usePublicHomeLocale'
import { publicBrandIdentity } from '../content/brandIdentity'
import PublicHomeHero from '../components/WorldlinePublicHomeHero.vue'
import { lab, advisorProfile, collaborators, directions, featuredPublications, totalPublicationsCount, publicationCategories, publicResources, publicResourceCheckedAt, homeUpcomingEvents } from '../content/publicHomeData'
import { isHubEnabled, getHubExternalUrl } from '../utils/siteMode'
import { filterPublications } from '../utils/publicationFilter'
import { publicationReviewStatus } from '../utils/publicationReview'

const { isEn, locale, t } = usePublicHomeLocale()
const hubEnabled = computed(() => isHubEnabled())
const hubExternalUrl = computed(() => getHubExternalUrl())

const INITIAL_HOME_PAPERS = 6
const filter = ref('all')
const query = ref('')
const selectedYear = ref('all')
const sortOrder = ref('newest')
const showAllFeatured = ref(false)
const copyMessage = ref('')

function formatPhysicsTitleTokens(title) {
  const raw = String(title || '')
  const tokens = []
  const re = /(_|\^)(?:\{([^}]+)\}|([A-Za-z0-9\u0370-\u03FF\u2212+-]))/g
  let last = 0
  let match
  while ((match = re.exec(raw)) !== null) {
    if (match.index > last) tokens.push({ tag: 'span', text: raw.slice(last, match.index) })
    tokens.push({ tag: match[1] === '_' ? 'sub' : 'sup', text: match[2] ?? match[3] })
    last = re.lastIndex
  }
  if (last < raw.length) tokens.push({ tag: 'span', text: raw.slice(last) })
  return tokens.length ? tokens : [{ tag: 'span', text: raw }]
}
const years = [...new Set(featuredPublications.map(p => p.year))].sort((a, b) => Number(b) - Number(a))
const reviewNow = ref(new Date())
const publicationReviews = computed(() => Object.fromEntries(featuredPublications.map(paper => [paper.id, publicationReviewStatus(paper.last_verified_at, reviewNow.value, undefined, locale.value)])))
const resourceReview = computed(() => publicationReviewStatus(publicResourceCheckedAt, reviewNow.value, undefined, locale.value))
const enHomeContent = shallowRef(null)
async function ensureEnHomeContent() {
  if (enHomeContent.value) return enHomeContent.value
  const mod = await import('../content/publicHomeEnContent.js')
  enHomeContent.value = mod
  return mod
}
watch(isEn, enabled => { if (enabled) void ensureEnHomeContent() }, { immediate: true })

const localizedFeaturedPublications = computed(() => {
  const summaries = enHomeContent.value?.featuredPublicationSummariesEn
  if (!isEn.value || !summaries) return featuredPublications
  return featuredPublications.map(paper => (
    !paper.summaryEn && summaries[paper.id]
      ? { ...paper, summaryEn: summaries[paper.id] }
      : paper
  ))
})
const visiblePapers = computed(() => filterPublications(localizedFeaturedPublications.value, { category: filter.value, query: query.value, year: selectedYear.value, sort: sortOrder.value }))
const isFilteringPapers = computed(() => filter.value !== 'all' || selectedYear.value !== 'all' || Boolean(query.value.trim()))
const displayedPapers = computed(() => (
  showAllFeatured.value || isFilteringPapers.value
    ? visiblePapers.value
    : visiblePapers.value.slice(0, INITIAL_HOME_PAPERS)
))
const hiddenFeaturedCount = computed(() => Math.max(0, visiblePapers.value.length - displayedPapers.value.length))
const recentHighlights = computed(() =>
  [...featuredPublications]
    .sort((a, b) => String(b.arxivSubmitted || b.year || '').localeCompare(String(a.arxivSubmitted || a.year || '')))
    .slice(0, 3),
)

const localizedDirections = computed(() => directions.map(d => {
  if (!isEn.value) return d
  const en = enHomeContent.value?.directionTranslationsEn?.[d.id]
  return en ? { ...d, ...en } : d
}))

const localizedCategories = computed(() => [
  { id: 'all', label: t('home.allPapers') },
  ...publicationCategories.map(item => ({
    id: item.id,
    label: isEn.value ? (enHomeContent.value?.publicationCategoryLabelsEn?.[item.id] || item.label) : item.label,
  })),
])

const localizedAdvisor = computed(() => {
  if (!isEn.value) return advisorProfile
  const en = enHomeContent.value?.peopleTranslationsEn?.advisor
  return en ? { ...advisorProfile, ...en } : advisorProfile
})

const localizedCollaborators = computed(() => collaborators.map((person, index) => {
  if (!isEn.value) return person
  const en = enHomeContent.value?.peopleTranslationsEn?.[`academic-guidance-${index + 1}`]
  return en ? { ...person, ...en } : person
}))
const aboutPeople = computed(() => [
  { ...localizedAdvisor.value, linkLabel: t('home.buaaHomepage'), papersTo: '/publications?author=xpwang' },
  ...localizedCollaborators.value.map(person => ({ ...person, linkLabel: t('home.pkuHomepage'), papersTo: '/publications?author=jialiu' })),
])
const collabModules = [['01', 'home.collabModule1', 'SEMINARS'], ['02', 'home.collabModule2', 'LITERATURE'], ['03', 'home.collabModule3', 'RESOURCES']]

const heroStripItems = computed(() => t('hero.strip') || [])

function paperTagLabel(paper) {
  if (!isEn.value) return paper.tag
  return enHomeContent.value?.publicationCategoryLabelsEn?.[paper.category] || paper.tag
}

function resourceCategoryLabel(cat) {
  if (!isEn.value) return cat
  return enHomeContent.value?.resourceCategoryLabelsEn?.[cat] || cat
}

function resourceDesc(resource) {
  if (!isEn.value) return resource.description
  return enHomeContent.value?.resourceDescriptionsEn?.[resource.id] || resource.description
}

const copiedActionKey = ref('')
let copiedActionTimer = null

function markCopiedAction(key) {
  copiedActionKey.value = key
  if (copiedActionTimer) clearTimeout(copiedActionTimer)
  copiedActionTimer = setTimeout(() => { copiedActionKey.value = '' }, 2200)
}

function paperAlphaXivUrl(paper) {
  const id = String(paper?.id || '').trim().replace(/^arXiv:/i, '').replace(/v\d+$/i, '')
  if (!/^(\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})$/i.test(id)) return ''
  return `https://www.alphaxiv.org/abs/${id}`
}

async function copyPaperField(paper, kind) {
  try {
    const mod = await import('../utils/publications')
    const text = kind === 'citation'
      ? mod.citationText(paper, locale.value)
      : kind === 'latexEu'
        ? mod.singlePublicationLatexEu(paper)
        : mod.singlePublicationBibtex(paper)
    await navigator.clipboard.writeText(text)
    copyMessage.value = kind === 'latexEu'
      ? `${isEn.value ? 'Copied INSPIRE LaTeX (EU): ' : '已复制 INSPIRE LaTeX (EU)：'}${paper.id}`
      : `${t(kind === 'citation' ? 'home.copiedCitation' : 'home.copiedBibtex')}${paper.id}`
    markCopiedAction(`${paper.id}:${kind}`)
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}
const copyCitation = (paper) => copyPaperField(paper, 'citation')
const copyBibtex = (paper) => copyPaperField(paper, 'bibtex')
const copyLatexEu = (paper) => copyPaperField(paper, 'latexEu')

onBeforeUnmount(() => {
  if (copiedActionTimer) clearTimeout(copiedActionTimer)
})

function showRelatedPapers(event, id) {
  // Native fragment navigation handles history and focus, even without JavaScript.
  // Leave modified clicks alone so opening a separate page does not filter this one.
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  filter.value = id; query.value = ''; selectedYear.value = 'all'
}
function moveResearchTab(event, index) {
  const target = { ArrowDown: (index + 1) % directions.length, ArrowUp: (index + directions.length - 1) % directions.length, Home: 0, End: directions.length - 1 }[event.key]
  if (target === undefined) return
  event.preventDefault()
  currentDirection.value = target
  nextTick(() => document.getElementById(`research-tab-${target}`)?.focus())
}
const currentDirection = ref(0)
const activeDirection = computed(() => localizedDirections.value[currentDirection.value])
const relatedResearchPapers = computed(() => activeDirection.value.references.map(id => featuredPublications.find(paper => paper.id === id)).filter(Boolean))
const resourceCategory = ref('all')
const resourceCategories = [...new Set(publicResources.map(resource => resource.category))]
const visibleResources = computed(() => publicResources.filter(resource => resourceCategory.value === 'all' || resource.category === resourceCategory.value))

function updateTitle() {
  if (typeof document === 'undefined') return
  const brand = isEn.value ? t('brand.name') : publicBrandIdentity.name
  const focus = isEn.value ? t('brand.academicFocus') : publicBrandIdentity.academicFocus
  const title = `${brand} | ${focus}`
  const description = isEn.value ? t('brand.intro') : lab.intro
  const activeLocale = locale.value
  document.title = title
  import('../utils/publicHeadMeta')
    .then(({ syncPublicHeadMeta }) => syncPublicHeadMeta({ path: '/', title, description, locale: activeLocale }))
    .catch(() => {})
}

onMounted(() => {
  updateTitle()

  // A cross-page hash link can arrive before Vue has rendered the target section.
  // Re-apply the fragment after mount so links such as /#research-guides land correctly.
  const hash = window.location.hash
  if (hash) {
    nextTick(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView())
  }
})
watch(locale, updateTitle)

async function downloadBibtex() {
  const { publicationBibtex } = await import('../utils/publications')
  const entries = publicationBibtex(visiblePapers.value)
  const url = URL.createObjectURL(new Blob([entries], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = 'buaa-hep-selected.bib'; link.click(); URL.revokeObjectURL(url)
}

async function downloadLatexEu() {
  const { publicationLatexEu } = await import('../utils/publications')
  const entries = publicationLatexEu(visiblePapers.value)
  const url = URL.createObjectURL(new Blob([entries], { type: 'application/x-tex;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = 'buaa-hep-selected-inspire-eu.tex'; link.click(); URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="lab-public worldline-theme">
    <PublicHomeHero />
    <div class="research-strip"><span v-for="item in heroStripItems" :key="item">{{ item }}</span></div>

    <section id="research" tabindex="-1" class="public-section research-section">
      <div class="section-top"><div><span class="eyebrow">01 / RESEARCH</span><h2>{{ t('home.researchTitle') }}</h2></div><p>{{ t('home.researchLeadLine1') }}<br>{{ t('home.researchLeadLine2') }}</p></div>
      <div class="research-layout">
        <div class="research-tabs" role="tablist" :aria-label="t('nav.research')" aria-orientation="vertical">
          <button v-for="(d, i) in localizedDirections" :id="`research-tab-${i}`" :key="d.id" type="button" role="tab" :aria-selected="i === currentDirection" aria-controls="research-detail" :tabindex="i === currentDirection ? 0 : -1" :class="{ active: i === currentDirection }" @click="currentDirection = i" @keydown="moveResearchTab($event, i)"><span>{{ d.number }}</span><strong>{{ d.title }}</strong><span aria-hidden="true">↗</span></button>
        </div>
        <article id="research-detail" class="research-detail" role="tabpanel" :aria-labelledby="`research-tab-${currentDirection}`" tabindex="0">
          <span class="research-symbol" aria-hidden="true">{{ activeDirection.symbol }}</span><span class="eyebrow">{{ activeDirection.en }}</span><h3>{{ activeDirection.title }}</h3><p>{{ activeDirection.text }}</p>
          <dl class="research-explainer"><div><dt>{{ t('home.researchQuestion') }}</dt><dd>{{ activeDirection.question }}</dd></div><div><dt>{{ t('home.researchMethods') }}</dt><dd>{{ activeDirection.methods }}</dd></div><div><dt>{{ t('home.researchProbes') }}</dt><dd>{{ activeDirection.probes }}</dd></div></dl>
          <p class="research-scope">{{ activeDirection.detail }}</p>
          <div class="topic-tags"><span v-for="tag in activeDirection.tags" :key="tag">{{ tag }}</span></div>
          <router-link class="topic-guide-entry" :to="`/research/${activeDirection.id}`" :aria-label="`${t('home.guideEnterPrefix')}${activeDirection.title}${t('home.guideEnterSuffix')}`">
            <div><span>{{ t('home.guideEyebrow') }}</span><strong>{{ t('home.guideEnterPrefix') }}{{ activeDirection.title }}{{ t('home.guideEnterSuffix') }}</strong><small>{{ t('home.guideSubtitle') }}</small></div>
            <span class="topic-guide-arrow" aria-hidden="true">↗</span>
          </router-link>
          <div class="research-evidence"><h4>{{ t('home.relatedReading') }}</h4><ul><li v-for="paper in relatedResearchPapers" :key="paper.id"><a :href="paper.source_url" target="_blank" rel="noopener noreferrer">{{ paper.title }} <span aria-hidden="true">↗</span></a><small>arXiv:{{ paper.id }}</small></li></ul></div>
          <a v-if="!isEn" href="#publications" class="button secondary related-papers" @click="showRelatedPapers($event, activeDirection.id)">本方向代表论文 · <span lang="en">Selected papers</span></a>
          <a v-else href="#publications" class="button secondary related-papers" @click="showRelatedPapers($event, activeDirection.id)">Selected papers for this topic →</a>
        </article>
      </div>
      <noscript><div class="research-static"><h3>{{ t('home.researchAllHeading') }}</h3><article v-for="direction in localizedDirections" :key="direction.id"><h4>{{ direction.title }}</h4><p>{{ direction.text }}</p><dl><dt>{{ t('home.researchQuestion') }}</dt><dd>{{ direction.question }}</dd><dt>{{ t('home.researchMethods') }}</dt><dd>{{ direction.methods }}</dd><dt>{{ t('home.researchProbes') }}</dt><dd>{{ direction.probes }}</dd></dl><p>{{ direction.detail }}</p></article></div></noscript>
    </section>

    <section id="research-guides" class="public-section research-guides-section" aria-labelledby="research-guides-title">
      <div class="section-top">
        <div><span class="eyebrow">02 / RESEARCH GUIDES</span><h2 id="research-guides-title">{{ t('home.guidesTitle') }}</h2></div>
        <p>{{ t('home.guidesLeadLine1') }}<br>{{ t('home.guidesLeadLine2') }}</p>
      </div>
      <div class="research-guide-grid">
        <article v-for="direction in localizedDirections" :key="direction.id" class="research-guide-card">
          <div class="research-guide-top"><span>{{ direction.number }} / TOPIC GUIDE</span><span class="research-guide-symbol" aria-hidden="true">{{ direction.symbol }}</span></div>
          <p class="research-guide-kicker">{{ direction.en }}</p>
          <h3>{{ direction.title }}</h3>
          <p class="research-guide-summary">{{ direction.text }}</p>
          <div class="research-guide-question"><span>{{ t('home.coreQuestion') }}</span><p>{{ direction.question }}</p></div>
          <div class="research-guide-tags"><span v-for="tag in direction.tags.slice(0, 3)" :key="tag">{{ tag }}</span></div>
          <a :href="'/research/' + direction.id" class="button primary research-guide-open">{{ t('home.openGuide') }} <span aria-hidden="true">↗</span></a>
        </article>
      </div>
      <div class="project-guide-callout">
        <div class="project-guide-callout-copy">
          <span class="project-guide-callout-eyebrow">{{ t('home.projectGuideCalloutEyebrow') }}</span>
          <h3>{{ t('home.projectGuideCalloutTitle') }}</h3>
          <p>{{ t('home.projectGuideCalloutDesc') }}</p>
        </div>
        <div class="project-guide-callout-actions">
          <router-link to="/guide" class="button primary">{{ t('home.projectGuideCalloutPrimary') }} <span aria-hidden="true">→</span></router-link>
          <router-link to="/tools" class="button secondary">{{ t('home.projectGuideCalloutTools') }} <span aria-hidden="true">↗</span></router-link>
        </div>
      </div>
      <p class="research-guides-note">{{ t('home.guidesNote') }}</p>
    </section>

    <section id="publications" tabindex="-1" aria-labelledby="publications-title" class="public-section publications-section">
      <div class="section-top">
        <div><span class="eyebrow">03 / SELECTED PUBLICATIONS</span><h2 id="publications-title">{{ t('home.publicationsTitle') }}</h2></div>
        <div class="publications-header-actions">
          <router-link to="/publications" class="button primary">{{ t('home.publicationsFullLink') }} ({{ totalPublicationsCount }}) <span aria-hidden="true">→</span></router-link>
          <button type="button" class="button secondary" :disabled="!visiblePapers.length" @click="downloadBibtex">{{ t('home.exportBibtex') }} <span aria-hidden="true">↓</span></button>
          <button type="button" class="button secondary" :disabled="!visiblePapers.length" @click="downloadLatexEu">{{ isEn ? 'Export LaTeX (EU)' : '导出 LaTeX (EU)' }} <span aria-hidden="true">↓</span></button>
          <a href="/rss.xml" class="button ghost" target="_blank" rel="noopener noreferrer">{{ t('home.rssFeed') }} <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <p class="section-description">{{ t('home.publicationsDesc') }}</p>
      <div v-if="recentHighlights.length" class="recent-milestones-strip" role="region" :aria-label="t('home.recentMilestonesTitle')">
        <div class="recent-milestones-head">
          <span class="recent-milestones-eyebrow">{{ t('home.recentMilestonesEyebrow') }} · {{ t('home.recentMilestonesTitle') }}</span>
          <router-link to="/publications" class="recent-milestones-more">{{ t('home.recentMilestonesMore') }} →</router-link>
        </div>
        <ul class="recent-milestones-list">
          <li v-for="item in recentHighlights" :key="item.id" class="recent-milestone-item">
            <span class="recent-milestone-date">{{ item.arxivSubmitted || item.year }}</span>
            <a :href="item.source_url" target="_blank" rel="noopener noreferrer" class="recent-milestone-title"><template v-for="(seg, idx) in formatPhysicsTitleTokens(item.title)" :key="idx"><sub v-if="seg.tag === 'sub'">{{ seg.text }}</sub><sup v-else-if="seg.tag === 'sup'">{{ seg.text }}</sup><template v-else>{{ seg.text }}</template></template></a>
            <span class="recent-milestone-venue">{{ item.journal || `arXiv:${item.id}` }}</span>
          </li>
        </ul>
      </div>
      <div class="publication-controls"><div class="segmented" :aria-label="t('publicationsPage.categoryAria')"><button v-for="item in localizedCategories" :key="item.id" type="button" :aria-pressed="filter === item.id" :class="{ selected: filter === item.id }" @click="filter = item.id">{{ item.label }}</button></div><label class="paper-search"><span class="sr-only">{{ t('home.searchSrLabel') }}</span><input v-model="query" type="search" :placeholder="t('home.searchPlaceholder')" @keydown.escape="query = ''"/></label></div>
      <div class="publication-options"><label>{{ t('home.yearLabel') }} <select v-model="selectedYear" :aria-label="t('home.yearSelectAria')"><option value="all">{{ t('home.allYears') }}</option><option v-for="year in years" :key="year" :value="year">{{ year }}</option></select></label><label>{{ t('home.sortLabel') }} <select v-model="sortOrder" :aria-label="t('home.sortSelectAria')"><option value="newest">{{ t('home.sortNewest') }}</option><option value="oldest">{{ t('home.sortOldest') }}</option></select></label><p role="status" aria-live="polite">{{ t('home.showingPrefix') }} {{ visiblePapers.length }} / {{ featuredPublications.length }} {{ t('home.showingUnit') }}<button v-if="visiblePapers.length && (filter !== 'all' || selectedYear !== 'all' || query.trim())" type="button" class="home-clear-filters-btn" @click="query = ''; filter = 'all'; selectedYear = 'all'">{{ t('home.clearFilters') }}</button> · <router-link to="/publications" class="archive-inline-link">{{ isEn ? `All ${totalPublicationsCount} papers` : `全部 ${totalPublicationsCount} 篇论文` }} →</router-link></p></div>
      <p v-if="copyMessage" class="citation-status" role="status" aria-live="polite">{{ copyMessage }}</p>
      <div class="paper-list">
        <article v-for="paper in displayedPapers" :key="paper.id" class="public-paper">
          <div class="paper-year">{{ paper.year }}<small>{{ paper.primary_class || 'hep-ph' }}</small></div>
          <div class="paper-content"><div class="paper-heading"><span class="paper-tag">{{ paperTagLabel(paper) }}</span><span class="paper-status">{{ paper.status === 'published' ? t('home.statusPublished') : t('home.statusPreprint') }}</span></div>
            <h3><a :href="paper.source_url" target="_blank" rel="noopener noreferrer"><template v-for="(seg, idx) in formatPhysicsTitleTokens(paper.title)" :key="idx"><sub v-if="seg.tag === 'sub'">{{ seg.text }}</sub><sup v-else-if="seg.tag === 'sup'">{{ seg.text }}</sup><template v-else>{{ seg.text }}</template></template></a></h3>
            <p class="paper-authors">{{ paper.authors.join(' · ') }}</p>
            <p v-if="isEn ? paper.summaryEn : paper.summary" class="paper-summary">{{ isEn ? paper.summaryEn : paper.summary }}</p>
            <p class="paper-journal">{{ paper.journal || t('home.preprintNote') }}</p>
            <a v-if="paper.doi" :href="`https://doi.org/${paper.doi}`" target="_blank" rel="noopener noreferrer" class="paper-doi">DOI: {{ paper.doi }}</a>
            <p class="paper-verification" :class="{ 'is-stale': publicationReviews[paper.id].status !== 'current' }">arXiv:{{ paper.id }} · {{ publicationReviews[paper.id].label }}</p>
            <div class="paper-actions"><a :href="paper.source_url" target="_blank" rel="noopener noreferrer" :aria-label="`arXiv ${paper.id}`">arXiv ↗</a><a :href="`https://arxiv.org/pdf/${paper.id}`" target="_blank" rel="noopener noreferrer" :aria-label="`PDF ${paper.id}`">PDF ↗</a><a :href="paper.inspire_url" target="_blank" rel="noopener noreferrer" :aria-label="`INSPIRE ${paper.id}`">INSPIRE ↗</a><a v-if="paperAlphaXivUrl(paper)" :href="paperAlphaXivUrl(paper)" target="_blank" rel="noopener noreferrer" :aria-label="`alphaXiv ${paper.id}`">alphaXiv ↗</a><button type="button" :class="{ 'is-copied': copiedActionKey === `${paper.id}:citation` }" @click="copyCitation(paper)" :aria-label="`${t('home.copyCitation')} ${paper.id}`">{{ copiedActionKey === `${paper.id}:citation` ? (isEn ? 'Copied ✓' : '已复制 ✓') : t('home.copyCitation') }}</button><button type="button" :class="{ 'is-copied': copiedActionKey === `${paper.id}:bibtex` }" @click="copyBibtex(paper)" :aria-label="`${t('home.copyBibtex')} ${paper.id}`">{{ copiedActionKey === `${paper.id}:bibtex` ? (isEn ? 'Copied BibTeX ✓' : '已复制 BibTeX ✓') : t('home.copyBibtex') }}</button><button type="button" :class="{ 'is-copied': copiedActionKey === `${paper.id}:latexEu` }" @click="copyLatexEu(paper)" :aria-label="`${isEn ? 'Copy INSPIRE LaTeX (EU)' : '复制 INSPIRE LaTeX (EU)'} ${paper.id}`">{{ copiedActionKey === `${paper.id}:latexEu` ? (isEn ? 'Copied LaTeX ✓' : '已复制 LaTeX ✓') : (isEn ? 'Copy LaTeX' : '复制 LaTeX') }}</button></div>
          </div>
        </article>
        <div v-if="!visiblePapers.length" class="paper-empty">{{ t('home.noPapers') }}<button type="button" class="button ghost" @click="query = ''; filter = 'all'; selectedYear = 'all'">{{ t('home.clearFilters') }}</button></div>
      </div>
      <div v-if="!isFilteringPapers && visiblePapers.length > INITIAL_HOME_PAPERS" class="paper-list-footer">
        <button
          type="button"
          class="button secondary paper-expand-toggle"
          :aria-expanded="showAllFeatured"
          @click="showAllFeatured = !showAllFeatured"
        >
          <template v-if="!showAllFeatured">{{ t('home.expandPapersPrefix') }} {{ visiblePapers.length }} {{ t('home.expandPapersSuffix') }}（{{ t('home.expandPapersRemainPrefix') }}{{ hiddenFeaturedCount }} {{ t('home.expandPapersRemainSuffix') }}） <span aria-hidden="true">↓</span></template>
          <template v-else>{{ t('home.collapsePapers') }} <span aria-hidden="true">↑</span></template>
        </button>
        <router-link to="/publications" class="button primary">{{ t('home.publicationsFullLink') }} ({{ totalPublicationsCount }}) <span aria-hidden="true">→</span></router-link>
      </div>
    </section>

    <section id="physics-resources" class="public-section physics-resources-section" aria-labelledby="physics-resources-title">
      <div class="section-top"><div><span class="eyebrow">04 / PHYSICS RESOURCES</span><h2 id="physics-resources-title">{{ t('home.resourcesTitle') }}</h2></div><p>{{ t('home.resourcesLeadLine1') }}<br>{{ t('home.resourcesLeadLine2') }}</p></div>
      <p class="section-description">{{ t('home.resourcesDesc') }}</p>
      <div class="physics-resource-controls" role="group" :aria-label="t('nav.resources')"><button type="button" :aria-pressed="resourceCategory === 'all'" :class="{ selected: resourceCategory === 'all' }" @click="resourceCategory = 'all'">{{ t('home.allResources') }}</button><button v-for="category in resourceCategories" :key="category" type="button" :aria-pressed="resourceCategory === category" :class="{ selected: resourceCategory === category }" @click="resourceCategory = category">{{ resourceCategoryLabel(category) }}</button></div>
      <p class="physics-resource-count" role="status" aria-live="polite">{{ t('home.resourcesCountPrefix') }} {{ visibleResources.length }} / {{ publicResources.length }} {{ t('home.resourcesCountUnit') }}</p>
      <div class="physics-resource-grid"><article v-for="resource in visibleResources" :key="resource.id" class="physics-resource-card"><span>{{ resourceCategoryLabel(resource.category) }}</span><h3><a :href="resource.url" target="_blank" rel="noopener noreferrer" :aria-label="resource.name + (isEn ? ' (new tab)' : '（新标签页）')">{{ resource.name }} <span aria-hidden="true">↗</span></a></h3><p>{{ resourceDesc(resource) }}</p></article></div>
      <div class="physics-resources-actions">
        <router-link to="/tools" class="button secondary">{{ t('home.openToolsCta') }} <span aria-hidden="true">→</span></router-link>
      </div>
      <p class="physics-resource-note" :class="{ 'is-stale': resourceReview.status !== 'current' }">{{ t('home.resourcesCheckedPrefix') }}{{ publicResourceCheckedAt }} · {{ resourceReview.status === 'current' ? t('home.resourcesCheckedCurrent') : resourceReview.label }}{{ t('home.resourcesNoteTail') }}</p>
      <div v-if="homeUpcomingEvents.length" class="home-events-strip" role="region" :aria-label="t('home.eventsStripTitle')">
        <div class="home-events-head">
          <div>
            <span class="eyebrow">{{ t('home.eventsStripEyebrow') }}</span>
            <h3>{{ t('home.eventsStripTitle') }}</h3>
          </div>
          <div class="home-events-links">
            <router-link to="/events" class="button secondary">{{ t('home.eventsStripAll') }} <span aria-hidden="true">→</span></router-link>
            <a href="/buaa-hep-events.ics" download="buaa-hep-events.ics" class="button ghost">{{ t('home.eventsStripIcs') }} <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <ul class="home-events-list">
          <li v-for="ev in homeUpcomingEvents" :key="ev.id" class="home-event-item">
            <span class="home-event-date">{{ ev.start }}</span>
            <a :href="ev.url" target="_blank" rel="noopener noreferrer" class="home-event-name">{{ isEn ? ev.nameEn : ev.name }} <span aria-hidden="true">↗</span></a>
            <span class="home-event-city">{{ isEn ? ev.cityEn : ev.city }}</span>
          </li>
        </ul>
      </div>
    </section>

    <section id="about" class="public-section about-section">
      <div><span class="eyebrow">05 / ABOUT THE GROUP</span><h2>{{ t('home.aboutTitleLine1') }}<br>{{ t('home.aboutTitleLine2') }}</h2><p>{{ isEn ? t('home.aboutLead') : `依托${lab.institution}，聚焦${lab.field}。我们在理论研究、文献研读与学术讨论中，探索新的物理可能性。` }}</p></div>
      <div class="about-details">
        <div v-for="person in aboutPeople" :key="person.source" class="academic-partner" role="group" :aria-label="`${person.groupRole}：${person.name}`">
          <span>{{ person.groupRole }}</span>
          <strong>{{ person.name }} <small> / {{ person.english }}</small></strong>
          <p class="partner-affiliation">{{ person.institution }} · {{ person.title }}</p>
          <p>{{ person.intro }}</p>
          <p class="partner-topics">{{ t('home.topicsPrefix') }}{{ person.topics.join(isEn ? ', ' : '、') }}</p>
          <p v-for="highlight in person.highlights || []" :key="highlight">{{ highlight }}</p>
          <a :href="person.source" target="_blank" rel="noopener noreferrer">{{ person.linkLabel }} ↗</a>
          <router-link :to="person.papersTo">{{ t('home.viewSelectedPapers') }} →</router-link>
        </div>
        <div><span>{{ t('home.researchFieldLabel') }}</span><strong>{{ isEn ? t('brand.field') : lab.field }}</strong></div>
        <div class="about-actions-block">
          <p>{{ t('home.moreMembersNote') }}</p>
          <div class="about-cta-row">
            <router-link to="/people" class="button secondary">{{ t('home.viewAllPeople') }} <span aria-hidden="true">→</span></router-link>
            <router-link to="/join" class="button primary">{{ t('home.joinGroupCta') }} <span aria-hidden="true">→</span></router-link>
          </div>
        </div>
      </div>
    </section>

    <section v-if="hubEnabled || hubExternalUrl" id="collaboration" class="public-section collaboration-section"><div><span class="eyebrow">RESEARCH, TOGETHER</span><h2>{{ t('home.collabTitle') }}</h2><p>{{ t('home.collabDesc') }}</p><router-link v-if="hubEnabled" to="/hub" class="button primary">{{ t('home.enterHub') }} <span aria-hidden="true">↗</span></router-link><a v-else-if="hubExternalUrl" :href="hubExternalUrl" target="_blank" rel="noopener noreferrer" class="button primary">{{ t('home.enterHub') }} <span aria-hidden="true">↗</span></a></div><div class="hub-module-list"><span v-for="[num, key, tag] in collabModules" :key="num"><i>{{ num }}</i> {{ t(key) }} <small>{{ tag }}</small></span><p>{{ t('home.collabNote') }}</p></div></section>
    <footer class="public-footer"><span>{{ isEn ? t('brand.name') : lab.shortName }}<small>{{ isEn ? t('brand.labName') : lab.name }}<template v-if="lab.provisional">（{{ t('brand.provisional') }}）</template></small></span><span>{{ t('home.footerAffiliation') }} · <router-link to="/publications">{{ t('nav.publicationsFull') }}</router-link> · <router-link to="/people">{{ t('nav.people') }}</router-link> · <router-link to="/events">{{ t('nav.events') }}</router-link> · <router-link to="/tools">{{ t('nav.tools') }}</router-link> · <router-link to="/guide">{{ t('nav.projectGuide') }}</router-link> · <router-link to="/join">{{ t('nav.join') }}</router-link> · <a href="/rss.xml" target="_blank" rel="noopener noreferrer">RSS</a> · <a href="/buaa-hep-events.ics" download="buaa-hep-events.ics">ICS</a></span><a href="#top">{{ t('nav.top') }} ↑</a></footer>
  </div>
</template>

<style scoped>
.research-explainer { position:relative; margin:24px 0; display:grid; gap:18px; }
.research-explainer dt { color:var(--accent); font-size:13px; margin-bottom:6px; }
.research-explainer dd { margin:0; color:var(--soft); font-size:15px; line-height:1.85; }
.research-detail .research-scope { padding-top:18px; border-top:1px solid var(--line); font-size:13px; color:var(--muted); }
.topic-guide-entry { display:flex; justify-content:space-between; align-items:center; gap:18px; margin:24px 0 4px; padding:18px 20px; border:1px solid var(--accent); border-radius:14px; background:var(--raised); color:var(--text); text-decoration:none; transition:transform .18s ease,box-shadow .18s ease,background .18s ease; }
.topic-guide-entry:hover { transform:translateY(-2px); box-shadow:var(--shadow); background:var(--surface); }
.topic-guide-entry>div { display:flex; flex-direction:column; gap:6px; min-width:0; }
.topic-guide-entry>div>span { color:var(--accent); font-size:9px; letter-spacing:.13em; }
.topic-guide-entry strong { font-size:16px; font-weight:500; line-height:1.6; }
.topic-guide-entry small { color:var(--muted); font-size:11px; line-height:1.7; }
.topic-guide-arrow { flex-shrink:0; display:grid; place-items:center; width:38px; height:38px; border-radius:50%; background:var(--accent); color:var(--accent-ink); font-size:18px; }
.research-guides-section { border-top:1px solid var(--line); }
.research-guide-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; }
.research-guide-card { position:relative; display:flex; flex-direction:column; min-width:0; overflow:hidden; padding:24px; border:1px solid var(--line); border-radius:17px; background:var(--surface); }
.research-guide-top { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; color:var(--accent); font-size:9px; letter-spacing:.13em; }
.research-guide-symbol { margin-top:-15px; color:var(--accent); opacity:.14; font-family:var(--serif); font-size:70px; line-height:1; }
.research-guide-kicker { margin-top:10px; color:var(--muted); font-size:9px; letter-spacing:.1em; line-height:1.7; }
.research-guide-card h3 { margin:12px 0; font-size:21px; font-weight:400; line-height:1.45; }
.research-guide-summary { color:var(--soft); font-size:13px; line-height:1.85; }
.research-guide-question { margin-top:18px; padding:14px 0; border-top:1px solid var(--line); border-bottom:1px solid var(--line); }
.research-guide-question>span { color:var(--accent); font-size:11px; }
.research-guide-question p { margin-top:7px; color:var(--soft); font-size:12px; line-height:1.8; }
.research-guide-tags { display:flex; flex-wrap:wrap; gap:6px; margin:16px 0 22px; }
.research-guide-tags span { padding:4px 8px; border:1px solid var(--line); border-radius:999px; color:var(--muted); font-size:10px; }
.research-guide-open { display:flex; justify-content:space-between; width:100%; min-height:46px; margin-top:auto; }
.project-guide-callout { margin-top:22px; padding:24px 26px; border:1px solid color-mix(in srgb, var(--accent) 42%, var(--line)); border-radius:16px; background:var(--raised); display:flex; justify-content:space-between; align-items:center; gap:24px; flex-wrap:wrap; }
.project-guide-callout-copy { flex:1 1 360px; min-width:0; }
.project-guide-callout-eyebrow { display:block; color:var(--accent); font-size:10px; letter-spacing:.14em; margin-bottom:8px; }
.project-guide-callout-copy h3 { margin:0 0 8px; font-family:var(--serif); font-size:clamp(19px,2vw,23px); font-weight:400; line-height:1.45; }
.project-guide-callout-copy p { margin:0; color:var(--soft); font-size:13px; line-height:1.85; max-width:68ch; }
.project-guide-callout-actions { display:flex; flex-wrap:wrap; gap:10px; align-items:center; flex-shrink:0; }
.research-guides-note { margin-top:18px; color:var(--muted); font-size:12px; line-height:1.8; }
.research-evidence { position:relative; margin-top:26px; padding-top:20px; border-top:1px solid var(--line); }
.research-evidence h4 { font-size:14px; font-weight:500; color:var(--soft); }
.research-evidence ul { padding-left:18px; margin:14px 0 0; display:grid; gap:14px; }
.research-evidence li { color:var(--muted); font-size:13px; }
.research-evidence a { color:var(--accent); font-size:14px; line-height:1.7; overflow-wrap:anywhere; }
.research-evidence a:hover { text-decoration:underline; text-underline-offset:4px; }
.research-evidence small { display:block; margin-top:4px; font-size:12px; color:var(--muted); }
.research-static article { padding:24px 0; border-bottom:1px solid var(--line); }
.research-static h3,.research-static h4 { margin:18px 0; }
.research-static p,.research-static dd { font-size:15px; line-height:1.8; color:var(--soft); margin:10px 0; }
.research-static dt { margin-top:14px; font-size:14px; color:var(--accent); }
.physics-resources-section { border-top:1px solid var(--line); }
.physics-resource-controls { display:flex; flex-wrap:wrap; gap:8px; margin:28px 0 14px; }
.physics-resource-controls button { min-height:44px; border:1px solid var(--line); padding:10px 16px; background:transparent; color:var(--soft); border-radius:12px; font-size:14px; }
.physics-resource-controls button.selected { background:var(--raised); color:var(--text); border-color:var(--accent); }
.physics-resource-count { font-size:13px; color:var(--muted); margin-bottom:18px; }
.physics-resource-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:20px; }
.physics-resource-card { min-width:0; border:1px solid var(--line); background:var(--surface); border-radius:20px; padding:24px; }
.physics-resource-card>span { color:var(--muted); font-size:12px; }
.physics-resource-card h3 { margin:12px 0 14px; font-size:20px; font-weight:400; overflow-wrap:anywhere; }
.physics-resource-card h3 a { color:var(--accent); display:inline-block; padding:4px 0; min-height:44px; }
.physics-resource-card h3 a:hover { text-decoration:underline; text-underline-offset:4px; }
.physics-resource-card p { color:var(--soft); font-size:14px; line-height:1.85; }
.physics-resource-note { font-size:13px; color:var(--muted); line-height:1.8; margin-top:24px; }
.physics-resource-note.is-stale { color:var(--warning); font-weight:600; }
@media(max-width:1100px) { .physics-resource-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media(max-width:650px) { .public-section,.public-footer,.research-strip { width:calc(100% - 36px); } }
@media(max-width:650px) { .physics-resource-grid { grid-template-columns:1fr; } .physics-resource-card { padding:20px; } .research-explainer dd { font-size:14px; } }
.related-papers { margin-top:24px; max-width:100%; flex-wrap:wrap; gap:4px 8px; white-space:normal; text-align:center; }
.publication-controls { gap:20px; flex-wrap:wrap; }
.publication-controls .segmented { flex-wrap:wrap; gap:4px; }
.publication-controls .segmented button { white-space:normal; }
.publication-options { display:flex; gap:20px; flex-wrap:wrap; align-items:center; margin:20px 0; color:var(--muted); font-size:14px; }
.publication-options label { display:flex; gap:10px; align-items:center; }
.publication-options select { color:var(--text); background:var(--surface); border:1px solid var(--line); border-radius:12px; padding:10px 12px; }
.publication-options p { margin-left:auto; }
.paper-heading { display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
.paper-status { font-size:12px; color:var(--soft); border:1px solid var(--line); padding:2px 8px; border-radius:999px; }
.paper-summary { color:var(--soft); font-size:14px; line-height:1.8; margin:12px 0; }
.paper-doi { color:var(--accent); font-size:14px; overflow-wrap:anywhere; }
.paper-verification { font-size:12px; color:var(--muted); margin-top:12px; }
.paper-verification.is-stale { color:var(--warning); font-weight:600; }
.paper-actions { display:flex; flex-wrap:wrap; gap:16px; margin-top:14px; font-size:14px; color:var(--accent); }
.paper-actions button { color:inherit; background:transparent; border:0; padding:0; cursor:pointer; font:inherit; }
.citation-status { color:var(--success); font-size:14px; }

.lab-public { background:var(--bg); color:var(--text); position:relative; overflow:hidden; font-family:var(--font); }
.public-section,.public-footer,.research-strip { width:min(1280px,calc(100% - 96px)); margin-inline:auto; }
.research-strip { border-top:1px solid var(--line); border-bottom:1px solid var(--line); display:flex; justify-content:space-between; gap:20px; padding:24px 0; color:var(--muted); font-size:12px; }.research-strip span:first-child { color:var(--accent); }
.public-section { padding:96px 0; scroll-margin-top:80px; }.section-top { display:flex; justify-content:space-between; align-items:flex-end; gap:28px; margin-bottom:36px; }.eyebrow { font-size:12px; letter-spacing:.14em; margin-bottom:16px; }h2 { font-size:clamp(28px,3.1vw,40px); font-weight:400; line-height:1.45; letter-spacing:-.03em; }.section-top>p,.section-description { font-size:14px; line-height:1.9; color:var(--muted); }
.research-layout { display:grid; grid-template-columns:1fr 1.1fr; gap:64px; }.research-tabs { display:flex; flex-direction:column; }.research-tabs button { display:flex; align-items:center; gap:24px; padding:28px 4px; border:0; border-bottom:1px solid var(--line); background:transparent; text-align:left; color:var(--muted); font-size:14px; cursor:pointer; }.research-tabs strong { font-size:20px; font-weight:400; flex:1; }.research-tabs button.active { color:var(--accent); }.research-tabs button.active strong { color:var(--text); }.research-tabs button.active>span:last-child { transform:rotate(45deg); }.research-detail { background:var(--surface); border:1px solid var(--line); border-radius:20px; padding:44px 36px; position:relative; overflow:hidden; }.research-detail .eyebrow { max-width:75%; color:var(--accent); position:relative; }.research-detail h3 { font-size:24px; font-weight:400; margin:28px 0 16px; position:relative; }.research-detail p { color:var(--soft); font-size:15px; line-height:1.9; position:relative; max-width:440px; }.research-symbol { position:absolute; right:26px; top:-10px; font-size:140px; font-weight:300; line-height:1; color:var(--accent); opacity:.12; }.topic-tags { display:flex; flex-wrap:wrap; gap:8px; margin-top:28px; }.topic-tags span { border:1px solid var(--line); border-radius:999px; padding:5px 12px; color:var(--muted); font-size:12px; }
.publications-section { border-top:1px solid var(--line); }.publications-section .section-top { margin-bottom:14px; }.publication-controls { display:flex; gap:16px; justify-content:space-between; align-items:center; margin:32px 0 12px; }.segmented button { border:0; background:transparent; color:var(--muted); padding:9px 15px; border-radius:8px; font-size:13px; min-height:40px; cursor:pointer; }.segmented button.selected { background:var(--raised); color:var(--text); }.paper-search input { width:260px; border:1px solid var(--line); border-radius:12px; background:var(--surface); padding:12px 16px; color:var(--text); font-size:13px; }.public-paper { display:grid; grid-template-columns:82px 1fr 80px; gap:28px; padding:32px 0; border-bottom:1px solid var(--line); }.paper-year { font-size:28px; font-weight:300; color:var(--muted); line-height:1.25; }.paper-year small { display:block; font-size:12px; margin-top:10px; letter-spacing:.04em; }.paper-tag { color:var(--accent); font-size:12px; }.paper-content h3 { font-size:20px; line-height:1.5; font-weight:400; margin:10px 0; max-width:840px; }.paper-content h3 a:hover { color:var(--accent); }.paper-authors,.paper-journal { font-size:12px; color:var(--muted); line-height:1.8; }.paper-journal { color:var(--soft); margin-top:5px; }.paper-empty { padding:44px 0; color:var(--muted); }
.about-section { display:grid; grid-template-columns:1fr 1fr; gap:96px; }.about-section>div>p { font-size:15px; line-height:1.95; color:var(--muted); max-width:450px; margin-top:24px; }.about-details>div { display:flex; flex-direction:column; gap:12px; border-bottom:1px solid var(--line); padding:20px 0; }.about-details>div:first-child { padding-top:0; }.about-details>div>span { font-size:12px; color:var(--muted); }.about-details strong,.about-details a { font-size:17px; font-weight:400; }.about-details small { font-size:12px; color:var(--muted); }.about-details a { color:var(--accent); }.about-details>p { font-size:12px!important; }
.academic-partner p { margin:0; font-size:14px; line-height:1.8; color:var(--soft); }.academic-partner .partner-topics { color:var(--muted); }.academic-partner a { font-size:14px; }
.collaboration-section { display:grid; grid-template-columns:1.15fr 1fr; gap:72px; border-top:1px solid var(--line); }.collaboration-section h2 { font-size:30px; }.collaboration-section p { font-size:14px; color:var(--muted); margin:18px 0 28px; line-height:1.8; }.collaboration-section .button { gap:28px; }.hub-module-list>span { display:flex; gap:20px; align-items:center; padding:20px 0; border-bottom:1px solid var(--line); font-size:15px; }.hub-module-list i { font-size:12px; color:var(--muted); font-style:normal; }.hub-module-list small { margin-left:auto; font-size:11px; letter-spacing:.08em; color:var(--muted); }.hub-module-list>p { font-size:12px; }
.public-footer { display:flex; align-items:center; justify-content:space-between; gap:24px; padding:32px 0; border-top:1px solid var(--line); color:var(--muted); font-size:12px; }.public-footer>span:first-child { font-size:15px; color:var(--text); letter-spacing:.05em; }.public-footer small { display:block; font-size:12px; color:var(--muted); margin-top:8px; }
.paper-list-footer { display:flex; flex-wrap:wrap; align-items:center; gap:14px; margin-top:28px; }
.physics-resources-actions { margin-top:22px; }
.home-events-strip { margin-top:44px; padding:26px 28px; border:1px solid var(--line); border-radius:16px; background:var(--surface); }
.home-events-head { display:flex; flex-wrap:wrap; align-items:flex-end; justify-content:space-between; gap:16px; margin-bottom:18px; }
.home-events-head h3 { margin:4px 0 0; font-family:var(--serif, Georgia, serif); font-size:clamp(19px,1.9vw,23px); font-weight:400; color:var(--text); }
.home-events-links { display:flex; flex-wrap:wrap; gap:10px; }
.home-events-list { list-style:none; margin:0; padding:0; display:grid; gap:12px; }
.home-event-item { display:grid; grid-template-columns:108px minmax(0,1fr) auto; align-items:baseline; gap:12px 18px; padding-top:12px; border-top:1px solid var(--line); font-size:14px; }
.home-event-date { font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:12px; color:var(--accent); }
.home-event-name { color:var(--text); text-decoration:none; }
.home-event-name:hover { color:var(--accent); text-decoration:underline; }
.home-event-city { font-size:12px; color:var(--muted); }
.about-actions-block { border-bottom:0 !important; padding-bottom:0 !important; }
.about-cta-row { display:flex; flex-wrap:wrap; gap:12px; margin-top:6px; }
@media(max-width:700px) { .home-events-strip { padding:20px 18px; } .home-event-item { grid-template-columns:1fr; gap:4px; } }.public-footer a:hover { color:var(--accent); }.sr-only { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; }a,button,input { outline-offset:5px; }a:focus-visible,button:focus-visible,input:focus-visible { outline:2px solid var(--focus); }.button:disabled { opacity:.5; cursor:not-allowed; }
@media(max-width:1000px) { .research-guide-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .public-section,.public-footer,.research-strip { width:calc(100% - 56px); }.research-layout { gap:28px; }.about-section,.collaboration-section { gap:40px; } }
@media(max-width:700px) { .research-guide-grid { grid-template-columns:1fr; } .research-guide-card { padding:22px; } .topic-guide-entry { padding:16px; } .public-section,.public-footer,.research-strip { width:calc(100% - 36px); }.research-strip { flex-wrap:wrap; justify-content:flex-start; gap:14px 20px; font-size:10px; padding:20px 0; }.public-section { padding:56px 0; }.section-top { align-items:flex-start; flex-direction:column; gap:16px; }.section-top h2 { font-size:27px; }.section-top>p br { display:none; }.research-layout,.about-section,.collaboration-section { grid-template-columns:1fr; gap:28px; }.research-tabs strong { font-size:18px; }.research-tabs button { padding:22px 0; }.research-detail { padding:28px 24px; }.research-detail h3 { font-size:22px; }.research-detail p { font-size:14px; }.publication-controls { flex-direction:column; align-items:stretch; }.paper-search input { width:100%; box-sizing:border-box; }.segmented { align-self:flex-start; }.segmented button { padding:8px 12px; }.public-paper { grid-template-columns:50px 1fr; gap:16px; }.paper-year { font-size:22px; }.paper-content h3 { font-size:17px; }.public-footer { flex-wrap:wrap; gap:20px; }.public-footer>span:nth-child(2) { order:3; flex-basis:100%; }.collaboration-section h2 { font-size:26px; } }

/* High-fidelity Scientific Atelier pass: keep the existing application routes,
   navigation and content, but bring the entire public page into the reference's
   warm paper / engineering-blueprint visual language. */
.lab-public.worldline-theme{
  /* Match the reference image's cool ink-and-navy palette rather than the
     default rust accent; preserve the theme switcher's behavior elsewhere. */
  --accent: #263f5a;
  --accent-ink: #f8f6ef;
  --text: #202a36;
  --muted: #5B6875;
  --soft: #526170;
  --line: #c8cdd1;
  --bg: #f6f4ee;
  --surface: #fbfaf6;
  --raised: #e7e9e9;
  --panel: #f7f5ef;
  --panel-solid: #f7f5ef;
  --atelier-paper: color-mix(in srgb, var(--bg) 92%, #f8f7f6);
  background-color: var(--atelier-paper);
  background-image:
    radial-gradient(ellipse at 12% 9%, color-mix(in srgb, #d2c7b1 12%, transparent), transparent 32%),
    radial-gradient(ellipse at 87% 18%, color-mix(in srgb, var(--accent) 5%, transparent), transparent 38%);
  background-size: auto, auto;
}
.lab-public.worldline-theme .research-strip{
  width: min(1280px, calc(100% - 64px));
  padding: 22px 0;
  border-top: 0;
  border-bottom: 1px solid color-mix(in srgb, var(--text) 24%, transparent);
  font-family: var(--serif, Georgia, serif);
  font-size: 12px;
  letter-spacing: .09em;
}
.lab-public.worldline-theme .public-section{
  position: relative;
  width: min(1280px, calc(100% - 64px));
  padding: clamp(68px, 8vw, 112px) 0;
  border-bottom: 1px solid color-mix(in srgb, var(--text) 18%, transparent);
  scroll-margin-top: 30px;
}
.lab-public.worldline-theme .public-section::before{
  content: "";
  position: absolute;
  left: calc((min(1280px, 100vw - 64px) - 100vw) / 2);
  right: calc((min(1280px, 100vw - 64px) - 100vw) / 2);
  top: 0;
  bottom: 0;
  z-index: -1;
  pointer-events: none;
  background-image: none;
  background-size: auto;
  opacity: .45;
}
.lab-public.worldline-theme .section-top{ margin-bottom: 42px; }
.lab-public.worldline-theme .eyebrow{ font-size: 10px; letter-spacing: .22em; color: var(--accent); }
.lab-public.worldline-theme h2, .lab-public.worldline-theme .section-top h2, .lab-public.worldline-theme .about-section h2, .lab-public.worldline-theme .collaboration-section h2{
  font-family: var(--serif, Georgia, serif);
  font-size: clamp(30px, 3.5vw, 48px);
  line-height: 1.13;
  letter-spacing: -.04em;
  color: var(--text);
}
.lab-public.worldline-theme .section-top > p, .lab-public.worldline-theme .section-description{ max-width: 440px; font-family: var(--serif, Georgia, serif); font-size: 14px; }
.lab-public.worldline-theme .research-layout{ gap: clamp(28px, 5vw, 76px); }
.lab-public.worldline-theme .research-tabs button{ padding: 25px 4px; border-bottom-color: color-mix(in srgb, var(--text) 20%, transparent); }
.lab-public.worldline-theme .research-tabs strong{ font-family: var(--serif, Georgia, serif); font-size: clamp(18px, 1.65vw, 24px); }
.lab-public.worldline-theme .research-detail, .lab-public.worldline-theme .research-guide-card, .lab-public.worldline-theme .physics-resource-card, .lab-public.worldline-theme .topic-guide-entry, .lab-public.worldline-theme .academic-partner{
  border-radius: 2px;
  box-shadow: none;
}
.lab-public.worldline-theme .research-detail, .lab-public.worldline-theme .research-guide-card, .lab-public.worldline-theme .physics-resource-card{
  background: color-mix(in srgb, var(--atelier-paper) 76%, var(--surface));
  border-color: color-mix(in srgb, var(--text) 24%, transparent);
}
.lab-public.worldline-theme .research-detail{ padding: clamp(26px, 3.2vw, 44px); }
.lab-public.worldline-theme .research-symbol{ font-family: var(--serif, Georgia, serif); font-size: 132px; opacity: .09; }
.lab-public.worldline-theme .topic-guide-entry{ background: transparent; border-color: color-mix(in srgb, var(--text) 35%, transparent); }
.lab-public.worldline-theme .topic-guide-arrow{ border-radius: 2px; }
.lab-public.worldline-theme .research-guide-grid{ gap: 0; border-top: 1px solid color-mix(in srgb, var(--text) 25%, transparent); border-left: 1px solid color-mix(in srgb, var(--text) 25%, transparent); }
.lab-public.worldline-theme .research-guide-card{ border: 0; border-right: 1px solid color-mix(in srgb, var(--text) 25%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--text) 25%, transparent); padding: clamp(22px, 2.5vw, 34px); }
.lab-public.worldline-theme .research-guide-symbol{ opacity: .2; }
.lab-public.worldline-theme .research-guide-open{ align-self: flex-start; border-radius: 2px; margin-top: 14px; }
.lab-public.worldline-theme .publications-section{ border-top: 0; }
.lab-public.worldline-theme .publication-controls{ border-top: 1px solid color-mix(in srgb, var(--text) 22%, transparent); padding-top: 20px; }
.lab-public.worldline-theme .segmented button, .lab-public.worldline-theme .paper-search input, .lab-public.worldline-theme .publication-options select{ border-radius: 2px; }
.lab-public.worldline-theme .paper-search input{ background: transparent; border-color: color-mix(in srgb, var(--text) 32%, transparent); }
.lab-public.worldline-theme .public-paper{ grid-template-columns: 82px minmax(0, 1fr) 56px; gap: 26px; border-bottom-color: color-mix(in srgb, var(--text) 20%, transparent); }
.lab-public.worldline-theme .paper-year{ font-family: var(--serif, Georgia, serif); }
.lab-public.worldline-theme .paper-content h3{ font-family: var(--serif, Georgia, serif); font-size: clamp(19px, 1.8vw, 24px); line-height: 1.35; }
.lab-public.worldline-theme .paper-summary{ max-width: 780px; }
.lab-public.worldline-theme .physics-resource-grid{ gap: 0; border-top: 1px solid color-mix(in srgb, var(--text) 24%, transparent); border-left: 1px solid color-mix(in srgb, var(--text) 24%, transparent); }
.lab-public.worldline-theme .physics-resource-card{ border: 0; border-right: 1px solid color-mix(in srgb, var(--text) 24%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--text) 24%, transparent); padding: 26px; }
.lab-public.worldline-theme .physics-resource-card h3{ font-family: var(--serif, Georgia, serif); }
.lab-public.worldline-theme .about-section{ gap: clamp(36px, 7vw, 100px); }
.lab-public.worldline-theme .about-details > div{ border-bottom-color: color-mix(in srgb, var(--text) 22%, transparent); }
.lab-public.worldline-theme .collaboration-section{ background: color-mix(in srgb, var(--accent) 5%, transparent); }
.lab-public.worldline-theme .hub-module-list > span{ border-bottom-color: color-mix(in srgb, var(--text) 22%, transparent); }
.lab-public.worldline-theme .public-footer{
  width: min(1280px, calc(100% - 64px));
  border-top: 0;
  background-image: linear-gradient(color-mix(in srgb, var(--text) 24%, transparent), color-mix(in srgb, var(--text) 24%, transparent));
  background-size: 100% 1px;
  background-repeat: no-repeat;
  padding: 28px 0 38px;
}
@media (max-width: 760px) {
  .lab-public.worldline-theme .research-strip, .lab-public.worldline-theme .public-section, .lab-public.worldline-theme .public-footer{ width: calc(100% - 36px); }
  .lab-public.worldline-theme .research-strip{ padding: 18px 0; letter-spacing: .03em; }
  .lab-public.worldline-theme .public-section{ padding: 62px 0; }
  .lab-public.worldline-theme .section-top{ gap: 14px; margin-bottom: 28px; }
  .lab-public.worldline-theme .section-top h2, .lab-public.worldline-theme h2, .lab-public.worldline-theme .about-section h2, .lab-public.worldline-theme .collaboration-section h2{ font-size: clamp(29px, 7vw, 38px); }
  .lab-public.worldline-theme .research-guide-grid, .lab-public.worldline-theme .physics-resource-grid{ grid-template-columns: 1fr; }
  .lab-public.worldline-theme .research-guide-card{ padding: 24px; }
  .lab-public.worldline-theme .public-paper{ grid-template-columns: 46px minmax(0, 1fr); gap: 14px; }
  .lab-public.worldline-theme .paper-year{ font-size: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .lab-public.worldline-theme .topic-guide-entry{ transition: none; }
}

.archive-inline-link { color: var(--accent); font-weight: 500; text-decoration: none; }
.archive-inline-link:hover { text-decoration: underline; }
.home-clear-filters-btn { margin-left: 8px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--line); background: transparent; color: var(--accent); font-size: 12px; cursor: pointer; }
.home-clear-filters-btn:hover { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 8%, transparent); }
.home-clear-filters-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.publications-header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

@media print {
  .publication-controls,
  .publication-options {
    display: none !important;
  }
  .lab-public {
    background: #fff !important;
    color: #111 !important;
  }
  .public-section {
    break-inside: avoid-page;
    padding: 20px 0 !important;
  }
  .public-paper,
  .research-guide-card,
  .physics-resource-card {
    break-inside: avoid;
  }
}
.paper-actions button.is-copied {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--raised);
  font-weight: 600;
}

.recent-milestones-strip { margin: 0 0 22px; padding: 14px 18px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); }
.recent-milestones-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 10px; }
.recent-milestones-eyebrow { font-size: 11px; letter-spacing: .1em; color: var(--accent); font-weight: 600; }
.recent-milestones-more { font-size: 12px; color: var(--accent); text-decoration: none; white-space: nowrap; }
.recent-milestones-more:hover { text-decoration: underline; }
.recent-milestones-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.recent-milestone-item { display: grid; grid-template-columns: 88px minmax(0, 1fr) auto; gap: 10px; align-items: baseline; font-size: 13px; padding-top: 8px; border-top: 1px dashed var(--line); }
.recent-milestone-item:first-child { padding-top: 0; border-top: none; }
.recent-milestone-date { font-family: var(--mono, monospace); font-size: 12px; color: var(--muted); }
.recent-milestone-title { color: var(--text); text-decoration: none; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.recent-milestone-title:hover { color: var(--accent); text-decoration: underline; }
.recent-milestone-venue { font-size: 11.5px; color: var(--muted); white-space: nowrap; }
@media (max-width: 720px) {
  .recent-milestone-item { grid-template-columns: 1fr; gap: 2px; }
  .recent-milestone-title { white-space: normal; }
}
</style>
