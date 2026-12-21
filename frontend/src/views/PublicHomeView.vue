<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, nextTick, watch } from 'vue'
import { usePublicHomeLocale } from '../composables/usePublicHomeLocale'
import { publicBrandIdentity } from '../content/brandIdentity'
import PublicHomeHero from '../components/WorldlinePublicHomeHero.vue'
import { lab, advisorProfile, collaborators, directions, featuredPublications, totalPublicationsCount, publicationCategories, publicResources, publicResourceCheckedAt } from '../content/publicHomeData'
import { isHubEnabled, getHubExternalUrl } from '../utils/siteMode'
import { filterPublications } from '../utils/publicationFilter'
import { publicationReviewStatus } from '../utils/publicationReview'

const { isEn, locale, t } = usePublicHomeLocale()
const hubEnabled = computed(() => isHubEnabled())
const hubExternalUrl = computed(() => getHubExternalUrl())

const filter = ref('all')
const query = ref('')
const selectedYear = ref('all')
const sortOrder = ref('newest')
const copyMessage = ref('')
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

async function copyPaperField(paper, kind) {
  try {
    const mod = await import('../utils/publications')
    const text = kind === 'citation' ? mod.citationText(paper, locale.value) : mod.singlePublicationBibtex(paper)
    await navigator.clipboard.writeText(text)
    copyMessage.value = `${t(kind === 'citation' ? 'home.copiedCitation' : 'home.copiedBibtex')}${paper.id}`
    markCopiedAction(`${paper.id}:${kind}`)
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}
const copyCitation = (paper) => copyPaperField(paper, 'citation')
const copyBibtex = (paper) => copyPaperField(paper, 'bibtex')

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
            <a :href="item.source_url" target="_blank" rel="noopener noreferrer" class="recent-milestone-title">{{ item.title }}</a>
            <span class="recent-milestone-venue">{{ item.journal || `arXiv:${item.id}` }}</span>
          </li>
        </ul>
      </div>
      <div class="publication-controls"><div class="segmented" :aria-label="t('publicationsPage.categoryAria')"><button v-for="item in localizedCategories" :key="item.id" type="button" :aria-pressed="filter === item.id" :class="{ selected: filter === item.id }" @click="filter = item.id">{{ item.label }}</button></div><label class="paper-search"><span class="sr-only">{{ t('home.searchSrLabel') }}</span><input v-model="query" type="search" :placeholder="t('home.searchPlaceholder')" @keydown.escape="query = ''"/></label></div>
      <div class="publication-options"><label>{{ t('home.yearLabel') }} <select v-model="selectedYear" :aria-label="t('home.yearSelectAria')"><option value="all">{{ t('home.allYears') }}</option><option v-for="year in years" :key="year" :value="year">{{ year }}</option></select></label><label>{{ t('home.sortLabel') }} <select v-model="sortOrder" :aria-label="t('home.sortSelectAria')"><option value="newest">{{ t('home.sortNewest') }}</option><option value="oldest">{{ t('home.sortOldest') }}</option></select></label><p role="status" aria-live="polite">{{ t('home.showingPrefix') }} {{ visiblePapers.length }} / {{ featuredPublications.length }} {{ t('home.showingUnit') }}<button v-if="visiblePapers.length && (filter !== 'all' || selectedYear !== 'all' || query.trim())" type="button" class="home-clear-filters-btn" @click="query = ''; filter = 'all'; selectedYear = 'all'">{{ t('home.clearFilters') }}</button> · <router-link to="/publications" class="archive-inline-link">{{ isEn ? `All ${totalPublicationsCount} papers` : `全部 ${totalPublicationsCount} 篇论文` }} →</router-link></p></div>
      <p v-if="copyMessage" class="citation-status" role="status" aria-live="polite">{{ copyMessage }}</p>
      <div class="paper-list">
        <article v-for="paper in visiblePapers" :key="paper.id" class="public-paper">
          <div class="paper-year">{{ paper.year }}<small>{{ paper.primary_class || 'hep-ph' }}</small></div>
          <div class="paper-content"><div class="paper-heading"><span class="paper-tag">{{ paperTagLabel(paper) }}</span><span class="paper-status">{{ paper.status === 'published' ? t('home.statusPublished') : t('home.statusPreprint') }}</span></div>
            <h3><a :href="paper.source_url" target="_blank" rel="noopener noreferrer">{{ paper.title }}</a></h3>
            <p class="paper-authors">{{ paper.authors.join(' · ') }}</p>
            <p v-if="isEn ? paper.summaryEn : paper.summary" class="paper-summary">{{ isEn ? paper.summaryEn : paper.summary }}</p>
            <p class="paper-journal">{{ paper.journal || t('home.preprintNote') }}</p>
            <a v-if="paper.doi" :href="`https://doi.org/${paper.doi}`" target="_blank" rel="noopener noreferrer" class="paper-doi">DOI: {{ paper.doi }}</a>
            <p class="paper-verification" :class="{ 'is-stale': publicationReviews[paper.id].status !== 'current' }">arXiv:{{ paper.id }} · {{ publicationReviews[paper.id].label }}</p>
            <div class="paper-actions"><a :href="paper.source_url" target="_blank" rel="noopener noreferrer" :aria-label="`arXiv ${paper.id}`">arXiv ↗</a><a :href="`https://arxiv.org/pdf/${paper.id}`" target="_blank" rel="noopener noreferrer" :aria-label="`PDF ${paper.id}`">PDF ↗</a><a :href="paper.inspire_url" target="_blank" rel="noopener noreferrer" :aria-label="`INSPIRE ${paper.id}`">INSPIRE ↗</a><button type="button" :class="{ 'is-copied': copiedActionKey === `${paper.id}:citation` }" @click="copyCitation(paper)" :aria-label="`${t('home.copyCitation')} ${paper.id}`">{{ copiedActionKey === `${paper.id}:citation` ? (isEn ? 'Copied ✓' : '已复制 ✓') : t('home.copyCitation') }}</button><button type="button" :class="{ 'is-copied': copiedActionKey === `${paper.id}:bibtex` }" @click="copyBibtex(paper)" :aria-label="`${t('home.copyBibtex')} ${paper.id}`">{{ copiedActionKey === `${paper.id}:bibtex` ? (isEn ? 'Copied BibTeX ✓' : '已复制 BibTeX ✓') : t('home.copyBibtex') }}</button></div>
          </div>
        </article>
        <div v-if="!visiblePapers.length" class="paper-empty">{{ t('home.noPapers') }}<button type="button" class="button ghost" @click="query = ''; filter = 'all'; selectedYear = 'all'">{{ t('home.clearFilters') }}</button></div>
      </div>
    </section>

    <section id="physics-resources" class="public-section physics-resources-section" aria-labelledby="physics-resources-title">
      <div class="section-top"><div><span class="eyebrow">04 / PHYSICS RESOURCES</span><h2 id="physics-resources-title">{{ t('home.resourcesTitle') }}</h2></div><p>{{ t('home.resourcesLeadLine1') }}<br>{{ t('home.resourcesLeadLine2') }}</p></div>
      <p class="section-description">{{ t('home.resourcesDesc') }}</p>
      <div class="physics-resource-controls" role="group" :aria-label="t('nav.resources')"><button type="button" :aria-pressed="resourceCategory === 'all'" :class="{ selected: resourceCategory === 'all' }" @click="resourceCategory = 'all'">{{ t('home.allResources') }}</button><button v-for="category in resourceCategories" :key="category" type="button" :aria-pressed="resourceCategory === category" :class="{ selected: resourceCategory === category }" @click="resourceCategory = category">{{ resourceCategoryLabel(category) }}</button></div>
      <p class="physics-resource-count" role="status" aria-live="polite">{{ t('home.resourcesCountPrefix') }} {{ visibleResources.length }} / {{ publicResources.length }} {{ t('home.resourcesCountUnit') }}</p>
      <div class="physics-resource-grid"><article v-for="resource in visibleResources" :key="resource.id" class="physics-resource-card"><span>{{ resourceCategoryLabel(resource.category) }}</span><h3><a :href="resource.url" target="_blank" rel="noopener noreferrer" :aria-label="resource.name + (isEn ? ' (new tab)' : '（新标签页）')">{{ resource.name }} <span aria-hidden="true">↗</span></a></h3><p>{{ resourceDesc(resource) }}</p></article></div>
      <p class="physics-resource-note" :class="{ 'is-stale': resourceReview.status !== 'current' }">{{ t('home.resourcesCheckedPrefix') }}{{ publicResourceCheckedAt }} · {{ resourceReview.status === 'current' ? t('home.resourcesCheckedCurrent') : resourceReview.label }}{{ t('home.resourcesNoteTail') }}</p>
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
        <p>{{ t('home.moreMembersNote') }}</p>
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
@media(max-width:1100px) {
  .public-header { gap:12px; }
  .public-header nav { gap:11px; font-size:12px; white-space:nowrap; }
  .public-brand { gap:9px; }
  .public-brand strong { font-size:16px; letter-spacing:.03em; }
}
@media(max-width:900px) {
  .public-header { flex-wrap:wrap; padding:14px 0; }
  .public-header .menu-toggle { display:flex; font-size:13px; min-height:44px; }
  #public-navigation { display:none; order:5; width:100%; flex-wrap:wrap; gap:12px 22px; padding:8px 0 14px; }
  #public-navigation.open { display:flex; }
  .public-header .nav-hub { border-left:1px solid var(--text); padding:0 15px; }
  .public-hero { grid-template-columns:minmax(0,1fr) minmax(0,.92fr); min-height:570px; padding:44px 0; }
  .blueprint-gear-large { width:240px; }
}
@media(max-width:650px) {
  .public-header,.public-hero,.public-section,.public-footer,.research-strip { width:calc(100% - 36px); }
  .public-header { gap:10px; }
  .public-header .public-brand { max-width:calc(100% - 130px); }
  .public-brand .brand-mark { width:34px; height:34px; }
  .public-brand strong { font-size:14px; }
  .public-brand small { font-size:9px; }
  .public-header .menu-toggle { margin-left:auto; }
  .public-hero { display:flex; flex-direction:column; align-items:stretch; gap:18px; min-height:0; padding:48px 0 34px; }
  .hero-copy { position:relative; z-index:1; }
  h1.hero-title { font-size:clamp(39px,11vw,58px); line-height:1.02; }
  .hero-eyebrow { font-size:9px; letter-spacing:.1em; }
  .hero-intro { font-size:14px; line-height:1.8; }
  .hero-actions { gap:8px; margin:22px 0 26px; }
  .hero-actions a { min-height:44px; padding:10px 12px; gap:10px; font-size:12px; }
  .hero-affiliation>span:first-child { font-size:8px; }
  .collision-figure { margin:0 -6px; }
  .collision-figure figcaption { padding:0 10px; font-size:9px; line-height:1.5; }
  .equation-top { top:4px; right:2%; font-size:12px; }
  .equation-side,.coordinate-right { display:none; }
  .equation-bottom { bottom:10%; left:4%; font-size:16px; }
  .coordinate-left { display:none; }
  .blueprint-gear-large { width:190px; left:-100px; top:-10px; }
  .blueprint-gear-small { width:150px; left:auto; right:4%; bottom:-35px; }
}
@media(max-width:650px) { .physics-resource-grid { grid-template-columns:1fr; } .physics-resource-card { padding:20px; } .research-explainer dd { font-size:14px; } }
.related-papers { margin-top:24px; max-width:100%; flex-wrap:wrap; gap:4px 8px; white-space:normal; text-align:center; }
.topic-detail-link { margin:24px 0 0 8px; min-height:44px; display:inline-flex; align-items:center; gap:10px; }
@media(max-width:650px) { .topic-detail-link { margin-left:0; } }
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
.public-header,.public-hero,.public-section,.public-footer,.research-strip { width:min(1280px,calc(100% - 96px)); margin-inline:auto; }
.public-header { min-height:76px; display:flex; align-items:center; justify-content:space-between; gap:12px; border-bottom:1px solid var(--line); position:relative; z-index:5; background:color-mix(in srgb,var(--bg) 88%,transparent); }
.public-brand { display:flex; align-items:center; gap:14px; text-decoration:none; }
.brand-mark { width:42px; height:42px; color:var(--accent); stroke:currentColor; stroke-width:1; }
.public-brand strong { display:block; font-size:20px; font-weight:500; letter-spacing:.08em; }.public-brand small { display:block; font-size:11px; color:var(--muted); letter-spacing:.08em; margin-top:4px; }
nav { display:flex; align-items:center; gap:28px; font-size:13px; } nav>a { padding:12px 0; color:var(--soft); } nav>a:hover { color:var(--accent); }
.public-header .nav-hub { display:inline-flex; align-items:center; gap:12px; min-height:40px; padding:0 15px; border:1px solid var(--text); border-radius:6px; background:var(--text); color:var(--bg); text-decoration:none; white-space:nowrap; transition:transform .2s ease,background .2s ease,border-color .2s ease; }
.public-header .nav-hub:hover { transform:translateY(-1px); background:var(--accent); border-color:var(--accent); color:var(--accent-ink,var(--bg)); }
.public-header .nav-hub span { margin:0; font-size:16px; }
.menu-toggle { display:none; }
.public-hero { isolation:isolate; position:relative; display:grid; grid-template-columns:minmax(0,1.02fr) minmax(0,1fr); align-items:center; min-height:690px; gap:10px; padding:58px 0 48px; }
.public-hero::before { content:""; position:absolute; z-index:-2; top:0; bottom:0; left:50%; width:100vw; transform:translateX(-50%); pointer-events:none; background-image:radial-gradient(ellipse at 72% 46%,color-mix(in srgb,var(--accent) 13%,transparent),transparent 58%),radial-gradient(ellipse at 18% 22%,color-mix(in srgb,var(--muted) 8%,transparent),transparent 46%); background-size:auto,auto; opacity:.82; mask-image:linear-gradient(to bottom,transparent 0%,#000 10%,#000 88%,transparent 100%); }
.public-hero::after { content:""; position:absolute; z-index:-1; pointer-events:none; left:-9vw; top:0; width:50vw; height:100%; opacity:.28; background:radial-gradient(circle at 32% 20%,transparent 0 75px,color-mix(in srgb,var(--muted) 70%,transparent) 76px 77px,transparent 78px),radial-gradient(circle at 32% 20%,transparent 0 105px,color-mix(in srgb,var(--muted) 55%,transparent) 106px 107px,transparent 108px),radial-gradient(circle at 75% 83%,transparent 0 54px,color-mix(in srgb,var(--muted) 65%,transparent) 55px 56px,transparent 57px),radial-gradient(circle at 75% 83%,transparent 0 75px,color-mix(in srgb,var(--muted) 45%,transparent) 76px 77px,transparent 78px); }
.hero-blueprint-decor { position:absolute; z-index:-1; inset:0; overflow:hidden; pointer-events:none; color:var(--muted); }
.blueprint-gear { position:absolute; opacity:.23; stroke:currentColor; }
.blueprint-gear-large { width:310px; left:-115px; top:-24px; transform:rotate(-8deg); }
.blueprint-gear-small { width:220px; left:37%; bottom:-95px; transform:rotate(13deg); }
.blueprint-equation { position:absolute; font-family:var(--serif,var(--font)); color:var(--muted); opacity:.72; pointer-events:none; }
.equation-top { top:28px; right:4%; font-size:clamp(13px,1.6vw,24px); font-style:italic; }
.equation-side { top:24%; right:0; font-family:var(--font); font-size:9px; line-height:1.9; letter-spacing:.22em; writing-mode:vertical-rl; }
.equation-bottom { bottom:15%; left:13%; font-size:clamp(16px,2vw,28px); font-style:italic; }
.blueprint-coordinate { position:absolute; font-size:8px; line-height:2; letter-spacing:.15em; opacity:.72; }
.coordinate-left { left:0; bottom:7%; max-width:100px; }
.coordinate-right { right:0; bottom:7%; max-width:110px; text-align:left; }
.hero-eyebrow { color:var(--accent); font-size:10px; letter-spacing:.17em; text-transform:uppercase; display:flex; align-items:center; gap:10px; margin-bottom:24px; }.status-dot { width:6px; height:6px; flex-shrink:0; background:var(--accent); border-radius:50%; box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 12%,transparent); }.eyebrow-rule { width:34px; height:1px; background:currentColor; margin-left:10px; }
h1.hero-title { font-family:var(--serif,Georgia,serif); font-size:clamp(42px,5.2vw,82px); font-weight:400; line-height:.99; letter-spacing:-.055em; margin:0 0 24px; color:var(--text); }
h1.hero-title span { color:var(--accent); }
.hero-intro { max-width:490px; color:var(--soft); font-size:15px; line-height:1.85; }
.hero-actions { display:flex; flex-wrap:wrap; gap:10px; margin:28px 0 36px; }.hero-actions a { gap:18px; min-height:48px; }
.hero-affiliation { display:flex; flex-direction:column; gap:8px; font-size:12px; color:var(--soft); }.hero-affiliation>span:first-child { font-size:9px; color:var(--muted); letter-spacing:.19em; }.hero-affiliation small { color:var(--muted); font-size:11px; }
.collision-figure { margin:0 -20px 0 -8px; color:var(--accent); position:relative; isolation:isolate; filter:drop-shadow(0 12px 26px color-mix(in srgb,var(--accent) 10%,transparent)); }
.collision-figure::before { content:""; position:absolute; z-index:0; inset:5%; border-radius:50%; background:radial-gradient(circle,color-mix(in srgb,var(--accent) 14%,transparent),transparent 68%); }
.detector-photo { position:absolute; z-index:1; inset:4%; width:92%; height:92%; object-fit:cover; border-radius:50%; opacity:.92; mix-blend-mode:multiply; filter:saturate(.82) contrast(1.08); mask-image:radial-gradient(circle,#000 0 66%,transparent 79%); }
.collision-figure>svg { display:block; width:100%; overflow:visible; position:relative; z-index:2; }
.collision-figure figcaption a { color:var(--muted); text-decoration:underline; text-decoration-color:color-mix(in srgb,var(--muted) 45%,transparent); text-underline-offset:3px; }
.collision-figure figcaption a:hover { color:var(--accent); }
.detector-rings { stroke:currentColor; stroke-opacity:.28; stroke-width:.8; }
.detector-segments { opacity:.9; }
.collision-tracks { stroke:color-mix(in srgb,var(--accent) 78%,#4c91c7); stroke-width:1.45; filter:drop-shadow(0 0 2px color-mix(in srgb,var(--accent) 26%,transparent)); }
.collision-tracks path:nth-child(3n) { stroke:#d49a4e; stroke-width:1.3; opacity:.9; }.collision-tracks path:nth-child(2n) { opacity:.66; }
.track-hits { filter:drop-shadow(0 0 4px currentColor); }
.collision-core { fill:#fff3d6; stroke:#dba45b; stroke-width:5; paint-order:stroke; filter:drop-shadow(0 0 9px #efb65e); animation:collision-core-pulse 3.2s ease-in-out infinite; transform-origin:300px 300px; }
@keyframes collision-core-pulse { 0%,100% { opacity:.84; transform:scale(.82); } 50% { opacity:1; transform:scale(1.12); } }
.collision-annotations { font-family:var(--font); font-size:18px; }.collision-annotations text:last-child { font-size:7px; letter-spacing:.8px; opacity:.6; }
.collision-figure figcaption { font-size:10px; line-height:1.6; letter-spacing:.02em; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px 14px; color:var(--muted); padding:0 28px; }
.research-strip { border-top:1px solid var(--line); border-bottom:1px solid var(--line); display:flex; justify-content:space-between; gap:20px; padding:24px 0; color:var(--muted); font-size:12px; }.research-strip span:first-child { color:var(--accent); }
.public-section { padding:96px 0; scroll-margin-top:80px; }.section-top { display:flex; justify-content:space-between; align-items:flex-end; gap:28px; margin-bottom:36px; }.eyebrow { font-size:10px; letter-spacing:.17em; margin-bottom:16px; }h2 { font-size:clamp(28px,3.1vw,40px); font-weight:400; line-height:1.45; letter-spacing:-.03em; }.section-top>p,.section-description { font-size:14px; line-height:1.9; color:var(--muted); }
.research-layout { display:grid; grid-template-columns:1fr 1.1fr; gap:64px; }.research-tabs { display:flex; flex-direction:column; }.research-tabs button { display:flex; align-items:center; gap:24px; padding:28px 4px; border:0; border-bottom:1px solid var(--line); background:transparent; text-align:left; color:var(--muted); font-size:14px; cursor:pointer; }.research-tabs strong { font-size:20px; font-weight:400; flex:1; }.research-tabs button.active { color:var(--accent); }.research-tabs button.active strong { color:var(--text); }.research-tabs button.active>span:last-child { transform:rotate(45deg); }.research-detail { background:var(--surface); border:1px solid var(--line); border-radius:20px; padding:44px 36px; position:relative; overflow:hidden; }.research-detail .eyebrow { max-width:75%; color:var(--accent); position:relative; }.research-detail h3 { font-size:24px; font-weight:400; margin:28px 0 16px; position:relative; }.research-detail p { color:var(--soft); font-size:15px; line-height:1.9; position:relative; max-width:440px; }.research-symbol { position:absolute; right:26px; top:-10px; font-size:140px; font-weight:300; line-height:1; color:var(--accent); opacity:.12; }.topic-tags { display:flex; flex-wrap:wrap; gap:8px; margin-top:28px; }.topic-tags span { border:1px solid var(--line); border-radius:999px; padding:5px 12px; color:var(--muted); font-size:11px; }
.publications-section { border-top:1px solid var(--line); }.publications-section .section-top { margin-bottom:14px; }.publication-controls { display:flex; gap:16px; justify-content:space-between; align-items:center; margin:32px 0 12px; }.segmented button { border:0; background:transparent; color:var(--muted); padding:9px 15px; border-radius:8px; font-size:13px; min-height:40px; cursor:pointer; }.segmented button.selected { background:var(--raised); color:var(--text); }.paper-search input { width:260px; border:1px solid var(--line); border-radius:12px; background:var(--surface); padding:12px 16px; color:var(--text); font-size:13px; }.public-paper { display:grid; grid-template-columns:82px 1fr 80px; gap:28px; padding:32px 0; border-bottom:1px solid var(--line); }.paper-year { font-size:28px; font-weight:300; color:var(--muted); line-height:1.25; }.paper-year small { display:block; font-size:10px; margin-top:12px; letter-spacing:.05em; }.paper-tag { color:var(--accent); font-size:11px; }.paper-content h3 { font-size:20px; line-height:1.5; font-weight:400; margin:10px 0; max-width:840px; }.paper-content h3 a:hover { color:var(--accent); }.paper-authors,.paper-journal { font-size:12px; color:var(--muted); line-height:1.8; }.paper-journal { color:var(--soft); margin-top:5px; }.paper-link { font-size:12px; color:var(--accent); display:flex; align-items:center; gap:14px; }.paper-empty { padding:44px 0; color:var(--muted); }
.about-section { display:grid; grid-template-columns:1fr 1fr; gap:96px; }.about-section>div>p { font-size:15px; line-height:1.95; color:var(--muted); max-width:450px; margin-top:24px; }.about-details>div { display:flex; flex-direction:column; gap:12px; border-bottom:1px solid var(--line); padding:20px 0; }.about-details>div:first-child { padding-top:0; }.about-details>div>span { font-size:11px; color:var(--muted); }.about-details strong,.about-details a { font-size:17px; font-weight:400; }.about-details small { font-size:12px; color:var(--muted); }.about-details a { color:var(--accent); }.about-details>p { font-size:12px!important; }
.academic-partner p { margin:0; font-size:14px; line-height:1.8; color:var(--soft); }.academic-partner .partner-topics { color:var(--muted); }.academic-partner a { font-size:14px; }
.collaboration-section { display:grid; grid-template-columns:1.15fr 1fr; gap:72px; border-top:1px solid var(--line); }.collaboration-section h2 { font-size:30px; }.collaboration-section p { font-size:14px; color:var(--muted); margin:18px 0 28px; line-height:1.8; }.collaboration-section .button { gap:28px; }.hub-module-list>span { display:flex; gap:20px; align-items:center; padding:20px 0; border-bottom:1px solid var(--line); font-size:15px; }.hub-module-list i { font-size:11px; color:var(--muted); font-style:normal; }.hub-module-list small { margin-left:auto; font-size:9px; letter-spacing:.1em; color:var(--muted); }.hub-module-list>p { font-size:11px; }
.public-footer { display:flex; align-items:center; justify-content:space-between; gap:24px; padding:32px 0; border-top:1px solid var(--line); color:var(--muted); font-size:11px; }.public-footer>span:first-child { font-size:15px; color:var(--text); letter-spacing:.05em; }.public-footer small { display:block; font-size:10px; color:var(--muted); margin-top:8px; }.public-footer a:hover { color:var(--accent); }.sr-only { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; }a,button,input { outline-offset:5px; }a:focus-visible,button:focus-visible,input:focus-visible { outline:2px solid var(--focus); }.button:disabled { opacity:.5; cursor:not-allowed; }
@media(min-width:1600px) { .public-hero { min-height:760px; } }
@media(max-width:1000px) { .research-guide-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .public-header,.public-hero,.public-section,.public-footer,.research-strip { width:calc(100% - 56px); }.public-hero { min-height:620px; }nav { gap:20px; }.research-layout { gap:28px; }.about-section,.collaboration-section { gap:40px; }.public-hero h1 { font-size:44px; } }
@media(max-width:700px) { .research-guide-grid { grid-template-columns:1fr; } .research-guide-card { padding:22px; } .topic-guide-entry { padding:16px; } .public-header,.public-hero,.public-section,.public-footer,.research-strip { width:calc(100% - 36px); }.public-header { min-height:84px; flex-wrap:wrap; gap:10px; }.public-brand strong { font-size:16px; }.public-brand small { font-size:10px; }.brand-mark { width:34px; height:34px; }.menu-toggle { display:flex; font-size:12px; min-height:40px; padding:8px 12px; }nav { display:none; width:100%; padding-bottom:20px; flex-wrap:wrap; gap:12px 22px; }nav.open { display:flex; }.public-header .nav-hub { border-left:1px solid var(--line); padding-left:15px; }.public-hero { grid-template-columns:1fr; padding-top:48px; gap:16px; min-height:0; }.public-hero h1 { font-size:clamp(33px,8vw,48px); }.hero-eyebrow { font-size:9px; letter-spacing:.08em; }.hero-actions { gap:4px; margin:28px 0 32px; }.hero-actions a { gap:12px; padding-inline:14px; font-size:12px; }.hero-intro { font-size:14px; }.collision-figure { width:min(100%,430px); margin-inline:auto; }.research-strip { flex-wrap:wrap; justify-content:flex-start; gap:14px 20px; font-size:10px; padding:20px 0; }.public-section { padding:56px 0; }.section-top { align-items:flex-start; flex-direction:column; gap:16px; }.section-top h2 { font-size:27px; }.section-top>p br { display:none; }.research-layout,.about-section,.collaboration-section { grid-template-columns:1fr; gap:28px; }.research-tabs strong { font-size:18px; }.research-tabs button { padding:22px 0; }.research-detail { padding:28px 24px; }.research-detail h3 { font-size:22px; }.research-detail p { font-size:14px; }.publication-controls { flex-direction:column; align-items:stretch; }.paper-search input { width:100%; box-sizing:border-box; }.segmented { align-self:flex-start; }.segmented button { padding:8px 12px; }.public-paper { grid-template-columns:50px 1fr; gap:16px; }.paper-year { font-size:22px; }.paper-content h3 { font-size:17px; }.paper-link { grid-column:2; padding:4px 0; }.public-footer { flex-wrap:wrap; gap:20px; }.public-footer>span:nth-child(2) { order:3; flex-basis:100%; }.collaboration-section h2 { font-size:26px; } }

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
.lab-public.worldline-theme .public-header{
  width: min(100% - 64px, 1512px);
  min-height: 76px;
  border-bottom-color: color-mix(in srgb, var(--text) 25%, transparent);
  background: color-mix(in srgb, var(--atelier-paper) 88%, transparent);
  backdrop-filter: blur(8px);
}
.lab-public.worldline-theme .public-brand strong{ font-family: var(--serif, Georgia, serif); letter-spacing: -.025em; font-size: 18px; }
.lab-public.worldline-theme .public-brand small{ letter-spacing: .035em; }
.lab-public.worldline-theme .public-header nav{ gap: clamp(8px, 1.05vw, 18px); white-space: nowrap; }
.lab-public.worldline-theme .public-header nav > a:not(.nav-hub){ font-family: var(--serif, Georgia, serif); font-size: 14px; color: var(--text); }
.lab-public.worldline-theme .public-header nav > a:not(.nav-hub):hover{ text-decoration: underline; text-underline-offset: 7px; }
.lab-public.worldline-theme .public-header .nav-hub{
  border-radius: 3px;
  min-height: 42px;
  padding-inline: 18px;
  box-shadow: 0 3px 0 color-mix(in srgb, var(--text) 14%, transparent);
  font-family: var(--serif, Georgia, serif);
}
.lab-public.worldline-theme .public-hero{
  width: 100%;
  max-width: none;
  min-height: min(820px, calc(100svh - 76px));
  box-sizing: border-box;
  grid-template-columns: minmax(0, 1.04fr) minmax(0, .96fr);
  gap: 0;
  padding: clamp(54px, 7vh, 92px) max(32px, calc((100vw - 1280px) / 2)) clamp(52px, 6vh, 78px);
  align-items: center;
  overflow: hidden;
  border-bottom: 1px solid color-mix(in srgb, var(--text) 24%, transparent);
}
.lab-public.worldline-theme .public-hero::before{
  z-index: -3;
  opacity: .76;
  background-image:
    radial-gradient(ellipse at 72% 46%, color-mix(in srgb, var(--accent) 10%, transparent), transparent 55%);
  background-size: auto;
  mask-image: linear-gradient(to bottom, #000 0%, #000 86%, transparent 100%);
}
.lab-public.worldline-theme .public-hero::after{
  z-index: -2;
  left: -3vw;
  width: 49vw;
  opacity: .42;
  background:
    radial-gradient(circle at 32% 20%, transparent 0 75px, color-mix(in srgb, var(--muted) 70%, transparent) 76px 77px, transparent 78px),
    radial-gradient(circle at 32% 20%, transparent 0 105px, color-mix(in srgb, var(--muted) 55%, transparent) 106px 107px, transparent 108px),
    radial-gradient(circle at 75% 83%, transparent 0 54px, color-mix(in srgb, var(--muted) 65%, transparent) 55px 56px, transparent 57px),
    radial-gradient(circle at 75% 83%, transparent 0 75px, color-mix(in srgb, var(--muted) 45%, transparent) 76px 77px, transparent 78px);
}
.lab-public.worldline-theme .hero-blueprint-decor{ z-index: 1; overflow: visible; }
.lab-public.worldline-theme .blueprint-gear-large{ width: clamp(250px, 28vw, 430px); left: -150px; top: -55px; opacity: .32; }
.lab-public.worldline-theme .blueprint-gear-small{ width: clamp(180px, 19vw, 290px); left: 40%; bottom: -110px; opacity: .3; }
.lab-public.worldline-theme .blueprint-equation{ text-shadow: 0 1px 0 var(--atelier-paper); }
.lab-public.worldline-theme .equation-top{ top: 30px; right: 3%; font-size: clamp(15px, 1.65vw, 25px); }
.lab-public.worldline-theme .equation-bottom{ bottom: 14%; left: 8%; font-size: clamp(19px, 2.1vw, 31px); }
.lab-public.worldline-theme .coordinate-left{ left: max(22px, calc((100vw - 1280px) / 2 - 105px)); bottom: 15%; max-width: 125px; }
.lab-public.worldline-theme .coordinate-right{ right: 2%; bottom: 11%; max-width: 110px; }
.lab-public.worldline-theme .hero-copy{ position: relative; z-index: 3; max-width: 690px; padding-right: clamp(16px, 3vw, 44px); }
.lab-public.worldline-theme .hero-eyebrow{ color: var(--text); font-size: 10px; letter-spacing: .24em; margin-bottom: 28px; }
.lab-public.worldline-theme .status-dot{ border-radius: 0; width: 32px; height: 1px; box-shadow: none; }
.lab-public.worldline-theme .eyebrow-rule{ display: none; }
.lab-public.worldline-theme h1.hero-title{
  font-size: clamp(54px, 6.1vw, 98px);
  line-height: .94;
  letter-spacing: -.065em;
  margin-bottom: 26px;
  color: color-mix(in srgb, var(--text) 94%, #101010);
  text-wrap: balance;
}
.lab-public.worldline-theme h1.hero-title span{ color: var(--accent); }
.lab-public.worldline-theme .hero-intro{ max-width: 500px; font-family: var(--serif, Georgia, serif); font-size: clamp(15px, 1.12vw, 18px); line-height: 1.65; color: var(--text); }
.lab-public.worldline-theme .hero-actions{ gap: 12px; margin: 26px 0 42px; }
.lab-public.worldline-theme .hero-actions a{ border-radius: 2px; min-height: 50px; padding-inline: 20px; font-family: var(--serif, Georgia, serif); font-size: 14px; }
.lab-public.worldline-theme .hero-actions .button.primary{ box-shadow: 0 4px 0 color-mix(in srgb, var(--text) 12%, transparent); }
.lab-public.worldline-theme .hero-affiliation{ border-top: 1px solid color-mix(in srgb, var(--text) 22%, transparent); padding-top: 16px; max-width: 490px; }
.lab-public.worldline-theme .hero-affiliation > span:first-child{ letter-spacing: .2em; font-size: 9px; }
.lab-public.worldline-theme .collision-figure{
  position: absolute;
  z-index: 2;
  inset: 0 0 0 auto;
  width: min(63%, 1080px);
  height: 100%;
  margin: 0;
  overflow: hidden;
  filter: none;
}
.lab-public.worldline-theme .collision-figure::before{
  z-index: 2;
  inset: 0;
  border-radius: 0;
  background:
    linear-gradient(90deg, var(--atelier-paper) 0%, color-mix(in srgb, var(--atelier-paper) 82%, transparent) 7%, color-mix(in srgb, var(--atelier-paper) 32%, transparent) 23%, transparent 49%),
    linear-gradient(0deg, color-mix(in srgb, var(--atelier-paper) 82%, transparent) 0%, transparent 20%, transparent 86%, color-mix(in srgb, var(--atelier-paper) 35%, transparent) 100%),
    repeating-linear-gradient(0deg, transparent 0 5px, color-mix(in srgb, var(--text) 5%, transparent) 5px 6px);
}
.lab-public.worldline-theme .detector-photo{
  z-index: 1;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 53% 48%;
  border-radius: 0;
  opacity: .94;
  mix-blend-mode: multiply;
  filter: saturate(.78) contrast(1.05);
  mask-image: linear-gradient(90deg, transparent 0%, #000 19%, #000 100%);
}
.lab-public.worldline-theme .collision-figure > svg{
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  z-index: 3;
  opacity: .78;
}
.lab-public.worldline-theme .detector-rings{ stroke-opacity: .34; stroke-width: .7; }
.lab-public.worldline-theme .detector-segments{ opacity: .58; }
.lab-public.worldline-theme .collision-tracks{ stroke-width: 1.05; }
.lab-public.worldline-theme .collision-core{ r: 8px; }
.lab-public.worldline-theme .collision-figure figcaption{
  position: absolute;
  z-index: 4;
  right: 30px;
  bottom: 24px;
  left: 22%;
  padding: 10px 0 0;
  border-top: 1px solid color-mix(in srgb, var(--text) 30%, transparent);
  font-size: 9px;
  color: var(--text);
  letter-spacing: .035em;
  text-shadow: 0 1px 4px var(--atelier-paper);
}
.lab-public.worldline-theme .collision-figure figcaption a{ color: var(--text); }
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
@media (min-width: 1600px) {
  .lab-public.worldline-theme .public-hero{ min-height: min(900px, calc(100svh - 76px)); }
}
@media (max-width: 1100px) {
  .lab-public.worldline-theme .public-hero{ padding-inline: 32px; min-height: 700px; }
  .lab-public.worldline-theme .hero-copy{ max-width: 56%; }
  .lab-public.worldline-theme h1.hero-title{ font-size: clamp(50px, 6.3vw, 72px); }
  .lab-public.worldline-theme .collision-figure{ width: 62%; }
  .lab-public.worldline-theme .coordinate-left{ left: 20px; }
  .lab-public.worldline-theme .public-header{ width: calc(100% - 48px); }
}
@media (max-width: 760px) {
  .lab-public.worldline-theme .public-header{ width: calc(100% - 36px); }
  .lab-public.worldline-theme .public-hero{
    width: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    padding: 52px 18px 0;
    gap: 0;
  }
  .lab-public.worldline-theme .hero-copy{ max-width: 100%; padding: 0 6px; }
  .lab-public.worldline-theme .hero-eyebrow{ margin-bottom: 22px; }
  .lab-public.worldline-theme h1.hero-title{ font-size: clamp(46px, 10vw, 72px); }
  .lab-public.worldline-theme .hero-intro{ max-width: 540px; }
  .lab-public.worldline-theme .hero-actions{ margin: 22px 0 28px; gap: 8px; }
  .lab-public.worldline-theme .hero-affiliation{ margin-bottom: 24px; }
  .lab-public.worldline-theme .collision-figure{
    position: relative;
    inset: auto;
    width: calc(100% + 36px);
    height: clamp(320px, 78vw, 480px);
    margin: 0 -18px;
  }
  .lab-public.worldline-theme .collision-figure::before{
    background: linear-gradient(180deg, var(--atelier-paper), transparent 23%, transparent 82%, color-mix(in srgb, var(--atelier-paper) 70%, transparent));
  }
  .lab-public.worldline-theme .detector-photo{ mask-image: linear-gradient(180deg, transparent 0%, #000 15%, #000 100%); object-position: 50% 50%; }
  .lab-public.worldline-theme .collision-figure > svg{ opacity: .58; }
  .lab-public.worldline-theme .collision-figure figcaption{
    left: 12px;
    right: 12px;
    bottom: 88px;
    box-sizing: border-box;
    display: grid;
    gap: 5px;
    padding: 9px 10px;
    border: 1px solid color-mix(in srgb, #263f5a 22%, transparent);
    background: rgb(247 245 239 / 94%);
    color: #263f5a;
    font-size: 10px;
    line-height: 1.5;
    letter-spacing: .01em;
    text-shadow: none;
    backdrop-filter: blur(6px);
  }
  .lab-public.worldline-theme .collision-figure figcaption a{ color: #263f5a; text-decoration: underline; text-underline-offset: 2px; }
  .lab-public.worldline-theme .blueprint-gear-large{ left: -180px; top: -50px; }
  .lab-public.worldline-theme .blueprint-gear-small{ left: auto; right: -70px; bottom: 22%; }
  .lab-public.worldline-theme .equation-top{ right: 16px; top: 16px; font-size: 13px; }
  .lab-public.worldline-theme .equation-side, .lab-public.worldline-theme .coordinate-right{ display: none; }
  .lab-public.worldline-theme .equation-bottom{ left: 12px; bottom: 32%; font-size: 18px; }
  .lab-public.worldline-theme .coordinate-left{ left: 12px; bottom: 31%; max-width: 88px; font-size: 7px; }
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
  .lab-public.worldline-theme .collision-core{ animation: none; }
  .lab-public.worldline-theme .public-header .nav-hub, .lab-public.worldline-theme .topic-guide-entry{ transition: none; }
}


/* Hero visual modes are independent of the selected page skin. */
.hero-visual-controls {
  position: absolute; z-index: 6; top: 18px; right: 18px;
  display: flex; flex-wrap: wrap; gap: 4px; max-width: calc(100% - 36px);
  padding: 5px; border: 1px solid color-mix(in srgb, var(--line) 80%, transparent);
  background: color-mix(in srgb, var(--surface) 88%, transparent); backdrop-filter: blur(10px);
}
.hero-visual-controls button {
  min-height: 30px; padding: 5px 9px; border: 1px solid transparent;
  background: transparent; color: var(--text); font: inherit; font-size: 10px; line-height: 1.2; cursor: pointer;
}
.hero-visual-controls button.active,
.hero-visual-controls button[aria-pressed="true"] {
  border-color: var(--accent); background: var(--accent); color: var(--accent-ink, var(--bg));
}
.hero-visual-controls button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }

/* Reference-inspired full-width homepage composition. This layout belongs
   only to the Worldline public skin; other skins keep their own geometry. */
.lab-public.worldline-theme.hero-visual-blueprint .public-hero {
  isolation: isolate;
  min-height: min(860px, calc(100svh - 76px));
  grid-template-columns: minmax(0, 1fr);
  padding-top: clamp(64px, 8vh, 96px);
  padding-bottom: clamp(58px, 7vh, 88px);
  background: var(--atelier-paper, #f8f7f6);
  background-image:
    linear-gradient(90deg, rgb(255 255 255 / 72%) 0%, rgb(255 255 255 / 45%) 33%, transparent 64%);
}
.lab-public.worldline-theme.hero-visual-blueprint .public-hero::before {
  z-index: -1;
  opacity: .8;
  background-image:
    radial-gradient(ellipse at 73% 47%, rgb(66 111 145 / 12%), transparent 56%);
  background-size: auto;
  mask-image: none;
}
.lab-public.worldline-theme.hero-visual-blueprint .public-hero::after {
  z-index: 0;
  left: 0;
  width: 48%;
  opacity: .55;
  background:
    radial-gradient(circle at 7% 18%, transparent 0 66px, rgb(39 57 75 / 36%) 67px 68px, transparent 69px),
    radial-gradient(circle at 7% 18%, transparent 0 91px, rgb(39 57 75 / 26%) 92px 93px, transparent 94px),
    radial-gradient(circle at 83% 85%, transparent 0 48px, rgb(39 57 75 / 35%) 49px 50px, transparent 51px),
    radial-gradient(circle at 83% 85%, transparent 0 74px, rgb(39 57 75 / 22%) 75px 76px, transparent 77px);
}
.lab-public.worldline-theme.hero-visual-blueprint .hero-copy {
  z-index: 4;
  width: min(54%, 760px);
  max-width: 760px;
  padding-right: clamp(20px, 4vw, 58px);
}
.lab-public.worldline-theme.hero-visual-blueprint h1.hero-title {
  max-width: 820px;
  font-size: clamp(58px, 6.8vw, 108px);
  line-height: .9;
  letter-spacing: -.07em;
}
.lab-public.worldline-theme.hero-visual-blueprint h1.hero-title span {
  color: #172b43;
}
.lab-public.worldline-theme.hero-visual-blueprint .hero-intro {
  max-width: 480px;
  color: #26364a;
}
.lab-public.worldline-theme.hero-visual-blueprint .collision-figure {
  width: 66%;
  z-index: 2;
}
.lab-public.worldline-theme.hero-visual-blueprint .collision-figure::before {
  background:
    linear-gradient(90deg, #f5f2e9 0%, rgb(245 242 233 / 92%) 8%, rgb(245 242 233 / 60%) 23%, rgb(245 242 233 / 10%) 45%, transparent 60%),
    linear-gradient(0deg, rgb(245 242 233 / 85%) 0%, transparent 19%, transparent 82%, rgb(245 242 233 / 28%) 100%),
    repeating-linear-gradient(0deg, transparent 0 5px, rgb(39 57 75 / 5%) 5px 6px);
}
.lab-public.worldline-theme.hero-visual-blueprint .detector-photo {
  opacity: .98;
  mix-blend-mode: multiply;
  filter: saturate(.84) contrast(1.04);
  mask-image: linear-gradient(90deg, transparent 0%, #000 18%, #000 100%);
}
.lab-public.worldline-theme.hero-visual-blueprint .collision-figure > svg {
  opacity: .88;
}
.lab-public.worldline-theme.hero-visual-blueprint .hero-blueprint-decor {
  z-index: 3;
  pointer-events: none;
}
.lab-public.worldline-theme.hero-visual-blueprint .hero-visual-controls {
  /* Keep the mode selector below the decorative equation in the hero. */
  top: 64px;
  right: 22px;
}
.lab-public.worldline-theme.hero-visual-blueprint .collision-figure figcaption {
  left: 26%;
  right: 24px;
  bottom: 18px;
  padding: 8px 10px;
  border-top: 1px solid rgb(23 43 67 / 42%);
  background: rgb(245 242 233 / 70%);
  color: #172b43;
  text-shadow: none;
  backdrop-filter: blur(4px);
}
.lab-public.worldline-theme.hero-visual-blueprint .collision-figure figcaption a {
  color: #172b43;
}
@media (max-width: 900px) {
  .lab-public.worldline-theme.hero-visual-blueprint .public-hero {
    min-height: 690px;
    padding-top: 58px;
  }
  .lab-public.worldline-theme.hero-visual-blueprint .hero-copy {
    width: 58%;
  }
  .lab-public.worldline-theme.hero-visual-blueprint h1.hero-title {
    font-size: clamp(48px, 7.2vw, 74px);
  }
  .lab-public.worldline-theme.hero-visual-blueprint .collision-figure {
    width: 68%;
  }
  .lab-public.worldline-theme.hero-visual-blueprint .hero-visual-controls {
    top: 56px;
  }
}
@media (max-width: 650px) {
  .lab-public.worldline-theme.hero-visual-blueprint .public-hero {
    min-height: 0;
    padding-top: 44px;
    background-image:
      repeating-linear-gradient(0deg, transparent 0 5px, rgb(39 57 75 / 5%) 5px 6px),
      repeating-linear-gradient(90deg, transparent 0 5px, rgb(39 57 75 / 5%) 5px 6px);
  }
  .lab-public.worldline-theme.hero-visual-blueprint .hero-copy {
    width: 100%;
    padding-right: 0;
  }
  .lab-public.worldline-theme.hero-visual-blueprint h1.hero-title {
    font-size: clamp(45px, 11vw, 64px);
    line-height: .98;
  }
  .lab-public.worldline-theme.hero-visual-blueprint .collision-figure {
    position: relative;
    inset: auto;
    width: 100%;
    height: auto;
    min-height: 0;
    aspect-ratio: 1 / 1;
    margin: 8px 0 0;
  }
  .lab-public.worldline-theme.hero-visual-blueprint .detector-photo {
    mask-image: none;
  }
  .lab-public.worldline-theme.hero-visual-blueprint .collision-figure figcaption {
    left: 10px;
    right: 10px;
    bottom: 10px;
    font-size: 9px;
  }
  .lab-public.worldline-theme.hero-visual-blueprint .hero-visual-controls {
    top: 8px;
    right: 8px;
  }
}

.lab-public.hero-visual-photo .collision-figure::before { display: none; }
.lab-public.hero-visual-photo .collision-figure > svg { opacity: 0; }
.lab-public.hero-visual-photo .detector-photo {
  inset: 0; width: 100%; height: 100%; border-radius: inherit; opacity: 1;
  mix-blend-mode: normal; filter: none; mask-image: none;
}
.lab-public.hero-visual-terminal .collision-figure::before {
  z-index: 2; border-radius: inherit;
  background: linear-gradient(135deg, rgb(4 15 29 / 74%), rgb(7 33 54 / 24%) 55%, rgb(4 15 29 / 64%));
}
/* The terminal mode uses a real ATLAS event display. Do not draw decorative
   synthetic tracks over scientific event data. */
.lab-public.hero-visual-terminal .collision-figure > svg { z-index: 3; opacity: 0; }
.lab-public.hero-visual-terminal .detector-photo { mix-blend-mode: normal; filter: contrast(1.04) saturate(1.08); mask-image: none; }
.lab-public.hero-visual-terminal .detector-rings { stroke: #86d8e8; stroke-opacity: .58; }
.lab-public.hero-visual-terminal .detector-segments { stroke: #6cbdd7; opacity: .85; }
.lab-public.hero-visual-terminal .collision-tracks { stroke: #9cecff; filter: drop-shadow(0 0 3px rgb(86 218 255 / 55%)); }
.lab-public.hero-visual-terminal .collision-tracks path:nth-child(3n) { stroke: #e8b66b; }
.lab-public.hero-visual-terminal .collision-annotations { fill: #d5f4ff; }
.lab-public.hero-visual-terminal .collision-figure figcaption {
  left: 12px; right: 12px; bottom: 12px; padding: 10px 12px;
  border: 1px solid rgb(134 216 232 / 40%); background: rgb(4 15 29 / 88%);
  color: #e2f6ff; text-shadow: none;
}
.lab-public.hero-visual-terminal .collision-figure figcaption a { color: #a6e7f7; }
.hero-image-enter-active, .hero-image-leave-active { transition: opacity .22s ease; }
.hero-image-enter-from, .hero-image-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .hero-image-enter-active, .hero-image-leave-active { transition: none; }
}
@media (max-width: 760px) {
  .hero-visual-controls { top: 10px; right: 10px; gap: 2px; padding: 4px; }
  .hero-visual-controls button { min-height: 28px; padding: 5px 7px; font-size: 9px; }
  .lab-public.hero-visual-terminal .collision-figure figcaption { bottom: 10px; }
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
  .public-header,
  .public-search-btn,
  .public-locale-toggle,
  .publication-controls,
  .publication-options,
  .paper-copy-btn,
  .paper-bib-btn,
  .skip-link,
  .nav-menu-toggle {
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
