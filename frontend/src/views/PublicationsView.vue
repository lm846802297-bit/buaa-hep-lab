<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PublicPageChrome from '../components/PublicPageChrome.vue'
import PublicationStatsCharts from '../components/PublicationStatsCharts.vue'
import { publications, publicationCategories } from '../content/lab'
import { publicBrandIdentity } from '../content/brandIdentity'
import { publicationCategoryLabelsEn } from '../content/publicI18n'
import { usePublicLocale } from '../composables/usePublicLocale'
import { formatPhysicsTitleTokens } from '../utils/physicsTypography'
import {
  citationText,
  filterPublications,
  matchesAuthorFilter,
  publicationArxivIds,
  publicationBibtex,
  publicationCslJson,
  publicationCsv,
  publicationLatexEu,
  publicationMarkdown,
  publicationRis,
  singlePublicationBibtex,
  singlePublicationCslJson,
  singlePublicationLatexEu,
  singlePublicationLatexUs,
} from '../utils/publications'
import { publicationReviewStatus } from '../utils/publicationReview'
import { syncPublicHeadMeta } from '../utils/publicHeadMeta'
import { hasQueryKeys, readQueryParam, replaceUrlPreservingState, useOptionalRoute } from '../utils/publicRouteQuery'

const { isEn, locale, t } = usePublicLocale()
const route = useOptionalRoute()

const filter = ref('all')
const authorFilter = ref('all')
const statusFilter = ref('all')
const featuredOnly = ref(false)
const viewMode = ref('detailed')
const query = ref('')
const selectedYear = ref('all')
const sortOrder = ref('newest')
const copyMessage = ref('')
const reviewNow = ref(new Date())

const years = [...new Set(publications.map(p => p.year))].sort((a, b) => Number(b) - Number(a))
const yearSpan = computed(() => {
  if (!years.length) return '—'
  const minYear = years[years.length - 1]
  const maxYear = years[0]
  return minYear === maxYear ? String(maxYear) : `${minYear}–${maxYear}`
})

const publishedCount = computed(() => publications.filter(p => p.status === 'published').length)
const preprintCount = computed(() => publications.filter(p => p.status !== 'published').length)
const featuredCount = computed(() => publications.filter(p => p.featured).length)

const categoryTabs = computed(() => [
  { id: 'all', label: t('home.allPapers') },
  ...publicationCategories.map(item => ({
    id: item.id,
    label: isEn.value ? (publicationCategoryLabelsEn[item.id] || item.label) : item.label,
  })),
])

const authorCounts = {
  all: publications.length,
  xpwang: publications.filter(paper => matchesAuthorFilter(paper, 'xpwang')).length,
  jialiu: publications.filter(paper => matchesAuthorFilter(paper, 'jialiu')).length,
  both: publications.filter(paper => matchesAuthorFilter(paper, 'both')).length,
}

const authorTabs = computed(() => [
  { id: 'all', label: `${t('publicationsPage.authorAll')} (${authorCounts.all})` },
  { id: 'xpwang', label: `${t('publicationsPage.authorXpWang')} (${authorCounts.xpwang})` },
  { id: 'jialiu', label: `${t('publicationsPage.authorJiaLiu')} (${authorCounts.jialiu})` },
  { id: 'both', label: `${t('publicationsPage.authorCoauthored')} (${authorCounts.both})` },
])

const authorScopedPapers = computed(() => (
  authorFilter.value === 'all'
    ? publications
    : publications.filter(paper => matchesAuthorFilter(paper, authorFilter.value))
))

const statusTabs = computed(() => [
  { id: 'all', label: t('home.allStatuses') },
  { id: 'published', label: t('home.statusPublished') },
  { id: 'preprint', label: t('home.statusPreprint') },
])

const publicationReviews = computed(() => Object.fromEntries(
  publications.map(paper => [paper.id, publicationReviewStatus(paper.last_verified_at, reviewNow.value, undefined, locale.value)]),
))

const visiblePapers = computed(() => filterPublications(publications, {
  category: filter.value,
  author: authorFilter.value,
  query: query.value,
  year: selectedYear.value,
  sort: sortOrder.value,
  status: statusFilter.value,
  featuredOnly: featuredOnly.value,
}))

function categoryTagLabel(paper) {
  if (!isEn.value) return paper.tag
  return publicationCategoryLabelsEn[paper.category] || paper.tag
}

const copiedActionKey = ref('')
const previewBibtexId = ref('')
const previewCitationFormat = ref('bibtex')
let copiedActionTimer = null

function toggleBibtexPreview(paperId) {
  if (previewBibtexId.value === paperId) {
    previewBibtexId.value = ''
    return
  }
  previewBibtexId.value = paperId
  previewCitationFormat.value = 'bibtex'
}

function safeHttpsUrl(url) {
  const s = String(url || '').trim()
  return /^https:\/\//i.test(s) ? s : ''
}

function activePreviewText(paper) {
  if (previewCitationFormat.value === 'latex-eu') return singlePublicationLatexEu(paper)
  if (previewCitationFormat.value === 'latex-us') return singlePublicationLatexUs(paper)
  if (previewCitationFormat.value === 'csl-json') return singlePublicationCslJson(paper)
  return singlePublicationBibtex(paper)
}

function markCopiedAction(key) {
  copiedActionKey.value = key
  if (copiedActionTimer) clearTimeout(copiedActionTimer)
  copiedActionTimer = setTimeout(() => { copiedActionKey.value = '' }, 2200)
}

async function copyCitation(paper) {
  try {
    await navigator.clipboard.writeText(citationText(paper, locale.value))
    copyMessage.value = `${t('home.copiedCitation')}${paper.id}`
    markCopiedAction(`${paper.id}:citation`)
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}

async function copyBibtex(paper) {
  try {
    await navigator.clipboard.writeText(singlePublicationBibtex(paper))
    copyMessage.value = `${t('home.copiedBibtex')}${paper.id}`
    markCopiedAction(`${paper.id}:bibtex`)
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}

async function copyLatexEu(paper) {
  try {
    await navigator.clipboard.writeText(singlePublicationLatexEu(paper))
    copyMessage.value = `${t('publicationsPage.copiedLatexEu')}${paper.id}`
    markCopiedAction(`${paper.id}:latex-eu`)
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}

async function copyActivePreview(paper) {
  const fmt = previewCitationFormat.value
  try {
    await navigator.clipboard.writeText(activePreviewText(paper))
    if (fmt === 'latex-eu') {
      copyMessage.value = `${t('publicationsPage.copiedLatexEu')}${paper.id}`
    } else if (fmt === 'latex-us') {
      copyMessage.value = `${t('publicationsPage.copiedLatexUs')}${paper.id}`
    } else if (fmt === 'csl-json') {
      copyMessage.value = `${isEn.value ? 'Copied CSL-JSON: ' : '已复制 CSL-JSON：'}${paper.id}`
    } else {
      copyMessage.value = `${t('home.copiedBibtex')}${paper.id}`
    }
    markCopiedAction(`${paper.id}:preview-${fmt}`)
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}

function downloadBibtex() {
  const entries = publicationBibtex(visiblePapers.value)
  const url = URL.createObjectURL(new Blob([entries], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'buaa-hep-publications.bib'
  link.click()
  URL.revokeObjectURL(url)
}

function downloadRis() {
  if (!visiblePapers.value.length) return
  const entries = publicationRis(visiblePapers.value)
  const url = URL.createObjectURL(new Blob([entries], { type: 'application/x-research-info-systems;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'buaa-hep-publications.ris'
  link.click()
  URL.revokeObjectURL(url)
}

function downloadCsv() {
  if (!visiblePapers.value.length) return
  const csv = publicationCsv(visiblePapers.value)
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'buaa-hep-publications.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function downloadLatexEu() {
  if (!visiblePapers.value.length) return
  const entries = publicationLatexEu(visiblePapers.value)
  const url = URL.createObjectURL(new Blob([entries], { type: 'application/x-tex;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'buaa-hep-publications-inspire-eu.tex'
  link.click()
  URL.revokeObjectURL(url)
}

function downloadCslJson() {
  if (!visiblePapers.value.length) return
  const payload = publicationCslJson(visiblePapers.value)
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/vnd.citationstyles.csl+json;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'buaa-hep-publications.csl.json'
  link.click()
  URL.revokeObjectURL(url)
}

const activeFilterChips = computed(() => {
  const chips = []
  if (filter.value !== 'all') {
    const cat = publicationCategories.find(c => c.id === filter.value)
    const label = isEn.value
      ? (publicationCategoryLabelsEn[filter.value] || cat?.label || filter.value)
      : (cat?.label || filter.value)
    chips.push({
      id: 'category',
      label: isEn.value ? `Area: ${label}` : `方向：${label}`,
      clear: () => { filter.value = 'all' },
    })
  }
  if (authorFilter.value !== 'all') {
    const map = {
      xpwang: t('publicationsPage.authorXpWang'),
      jialiu: t('publicationsPage.authorJiaLiu'),
      both: t('publicationsPage.authorCoauthored'),
    }
    chips.push({
      id: 'author',
      label: isEn.value ? `Author: ${map[authorFilter.value] || authorFilter.value}` : `成员：${map[authorFilter.value] || authorFilter.value}`,
      clear: () => { authorFilter.value = 'all' },
    })
  }
  if (statusFilter.value !== 'all') {
    const label = statusFilter.value === 'published' ? t('home.statusPublished') : t('home.statusPreprint')
    chips.push({
      id: 'status',
      label: isEn.value ? `Status: ${label}` : `状态：${label}`,
      clear: () => { statusFilter.value = 'all' },
    })
  }
  if (featuredOnly.value) {
    chips.push({
      id: 'featured',
      label: t('publicationsPage.featuredOnly'),
      clear: () => { featuredOnly.value = false },
    })
  }
  if (selectedYear.value !== 'all') {
    chips.push({
      id: 'year',
      label: isEn.value ? `Year: ${selectedYear.value}` : `年份：${selectedYear.value}`,
      clear: () => { selectedYear.value = 'all' },
    })
  }
  if (query.value.trim()) {
    chips.push({
      id: 'query',
      label: isEn.value ? `Query: "${query.value.trim()}"` : `关键词：“${query.value.trim()}”`,
      clear: () => { query.value = '' },
    })
  }
  return chips
})

async function copyFilteredBibtex() {
  if (!visiblePapers.value.length) return
  try {
    await navigator.clipboard.writeText(publicationBibtex(visiblePapers.value))
    copyMessage.value = `${t('publicationsPage.copiedFilteredBib')}${visiblePapers.value.length}${t('publicationsPage.copiedFilteredBibUnit')}`
    markCopiedAction('filtered:bibtex')
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}

async function copyFilteredLatexEu() {
  if (!visiblePapers.value.length) return
  try {
    await navigator.clipboard.writeText(publicationLatexEu(visiblePapers.value))
    copyMessage.value = `${t('publicationsPage.copiedFilteredLatexEu')}${visiblePapers.value.length}${t('publicationsPage.copiedFilteredLatexEuUnit')}`
    markCopiedAction('filtered:latex-eu')
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}

async function copyFilteredMarkdown() {
  if (!visiblePapers.value.length) return
  try {
    await navigator.clipboard.writeText(publicationMarkdown(visiblePapers.value, locale.value))
    copyMessage.value = `${t('publicationsPage.copiedFilteredMarkdown')}${visiblePapers.value.length}${t('publicationsPage.copiedFilteredMarkdownUnit')}`
    markCopiedAction('filtered:markdown')
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}

async function copyFilteredArxivIds() {
  if (!visiblePapers.value.length) return
  try {
    await navigator.clipboard.writeText(publicationArxivIds(visiblePapers.value))
    copyMessage.value = `${t('publicationsPage.copiedFilteredIds')}${visiblePapers.value.length}${t('publicationsPage.copiedFilteredIdsUnit')}`
    markCopiedAction('filtered:ids')
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}

function resetFilters() {
  filter.value = 'all'
  authorFilter.value = 'all'
  statusFilter.value = 'all'
  featuredOnly.value = false
  query.value = ''
  selectedYear.value = 'all'
  sortOrder.value = 'newest'
}

function handleSelectJournal(journalName) {
  query.value = journalName
}

function updateTitle() {
  if (typeof document === 'undefined') return
  const brand = isEn.value ? t('brand.name') : publicBrandIdentity.name
  syncPublicHeadMeta({
    path: '/publications',
    title: `${t('publicationsPage.pageTitle')} | ${brand}`,
    description: t('publicationsPage.intro'),
    locale: locale.value,
  })
}

const validCategoryIds = new Set(['all', ...publicationCategories.map(item => item.id)])
const validAuthorValues = new Set(['all', 'xpwang', 'jialiu', 'both'])
const validYearValues = new Set(['all', ...years.map(y => String(y))])
const validStatusValues = new Set(['all', 'published', 'preprint'])
const validSortValues = new Set(['newest', 'oldest', 'title'])

function applyPublicationsQuery(source) {
  const catParam = readQueryParam(source, 'category') || readQueryParam(source, 'topic')
  const authorParam = readQueryParam(source, 'author')
  const yearParam = readQueryParam(source, 'year')
  const statusParam = readQueryParam(source, 'status')
  const featuredParam = readQueryParam(source, 'featured')
  const sortParam = readQueryParam(source, 'sort')
  const qParam = readQueryParam(source, 'q')
  filter.value = catParam && validCategoryIds.has(catParam) ? catParam : 'all'
  authorFilter.value = authorParam && validAuthorValues.has(authorParam) ? authorParam : 'all'
  selectedYear.value = yearParam && validYearValues.has(yearParam) ? yearParam : 'all'
  statusFilter.value = statusParam && validStatusValues.has(statusParam) ? statusParam : 'all'
  featuredOnly.value = featuredParam === '1' || featuredParam === 'true'
  sortOrder.value = sortParam && validSortValues.has(sortParam) ? sortParam : 'newest'
  query.value = qParam || ''
}

if (hasQueryKeys(route?.query)) {
  applyPublicationsQuery(route.query)
}

function syncPublicationsUrl() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return
  const params = new URLSearchParams()
  if (filter.value !== 'all') params.set('category', filter.value)
  if (authorFilter.value !== 'all') params.set('author', authorFilter.value)
  if (selectedYear.value !== 'all') params.set('year', String(selectedYear.value))
  if (statusFilter.value !== 'all') params.set('status', statusFilter.value)
  if (featuredOnly.value) params.set('featured', '1')
  if (sortOrder.value !== 'newest') params.set('sort', sortOrder.value)
  if (query.value.trim()) params.set('q', query.value.trim())
  const qs = params.toString()
  const nextUrl = `${window.location.pathname}${qs ? '?' + qs : ''}${window.location.hash || ''}`
  replaceUrlPreservingState(nextUrl)
}

async function copyFilterLink() {
  if (typeof window === 'undefined') return
  syncPublicationsUrl()
  try {
    await navigator.clipboard.writeText(window.location.href)
    copyMessage.value = isEn.value ? 'Copied shareable filter URL' : '已复制当前筛选链接'
  } catch {
    copyMessage.value = t('home.copyFailed')
  }
}

function handlePopState() {
  if (typeof window === 'undefined') return
  applyPublicationsQuery(new URLSearchParams(window.location.search))
}

onMounted(() => {
  updateTitle()
  if (hasQueryKeys(route?.query)) {
    applyPublicationsQuery(route.query)
  } else if (typeof window !== 'undefined' && window.location.search) {
    applyPublicationsQuery(new URLSearchParams(window.location.search))
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', handlePopState)
  }
})

onBeforeUnmount(() => {
  if (copiedActionTimer) clearTimeout(copiedActionTimer)
  if (typeof window !== 'undefined') {
    window.removeEventListener('popstate', handlePopState)
  }
})

if (route) {
  watch(() => route.fullPath, () => {
    applyPublicationsQuery(route.query)
  })
}
watch([filter, authorFilter, selectedYear, statusFilter, featuredOnly, sortOrder, query], syncPublicationsUrl)
watch(locale, updateTitle)
</script>

<template>
  <main class="publications-page">
    <PublicPageChrome active="publications" />

    <nav class="breadcrumb" :aria-label="isEn ? 'Breadcrumb' : '面包屑'">
      <router-link to="/">{{ isEn ? t('brand.name') : publicBrandIdentity.name }}</router-link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ t('publicationsPage.heading') }}</span>
    </nav>

    <header class="page-hero">
      <p class="eyebrow">{{ t('publicationsPage.eyebrow') }}</p>
      <h1 id="main-heading" tabindex="-1">{{ t('publicationsPage.heading') }}</h1>
      <p class="hero-lead">{{ t('publicationsPage.intro') }}</p>

      <div class="pub-stats" role="list">
        <div class="stat-item" role="listitem">
          <strong>{{ publications.length }}</strong>
          <span>{{ t('publicationsPage.statTotal') }}</span>
        </div>
        <div class="stat-item" role="listitem">
          <strong>{{ publishedCount }}</strong>
          <span>{{ t('publicationsPage.statPublished') }}</span>
        </div>
        <div class="stat-item" role="listitem">
          <strong>{{ preprintCount }}</strong>
          <span>{{ t('publicationsPage.statPreprint') }}</span>
        </div>
        <div class="stat-item" role="listitem">
          <strong>{{ yearSpan }}</strong>
          <span>{{ t('publicationsPage.statSpan') }}</span>
        </div>
      </div>

      <div class="hero-toolbar">
        <button
          type="button"
          class="button primary"
          :disabled="!visiblePapers.length"
          @click="downloadBibtex"
        >
          {{ t('publicationsPage.downloadFilteredBib') }} <span aria-hidden="true">↓</span>
        </button>
        <button
          type="button"
          class="button secondary"
          :class="{ 'is-copied': copiedActionKey === 'filtered:bibtex' }"
          :disabled="!visiblePapers.length"
          @click="copyFilteredBibtex"
        >
          {{ copiedActionKey === 'filtered:bibtex' ? (isEn ? 'Copied BibTeX ✓' : '已复制 BibTeX ✓') : t('publicationsPage.copyFilteredBib') }}
        </button>
        <button
          type="button"
          class="button secondary copy-filtered-latex-btn"
          :class="{ 'is-copied': copiedActionKey === 'filtered:latex-eu' }"
          :disabled="!visiblePapers.length"
          @click="copyFilteredLatexEu"
        >
          {{ copiedActionKey === 'filtered:latex-eu' ? (isEn ? 'Copied LaTeX ✓' : '已复制 LaTeX ✓') : t('publicationsPage.copyFilteredLatexEu') }}
        </button>
        <button
          type="button"
          class="button secondary"
          :disabled="!visiblePapers.length"
          @click="downloadLatexEu"
        >
          {{ t('publicationsPage.downloadFilteredLatexEu') }} <span aria-hidden="true">↓</span>
        </button>
        <button
          type="button"
          class="button secondary copy-filtered-md-btn"
          :class="{ 'is-copied': copiedActionKey === 'filtered:markdown' }"
          :disabled="!visiblePapers.length"
          @click="copyFilteredMarkdown"
        >
          {{ copiedActionKey === 'filtered:markdown' ? (isEn ? 'Copied Markdown ✓' : '已复制 Markdown ✓') : t('publicationsPage.copyFilteredMarkdown') }}
        </button>
        <button
          type="button"
          class="button secondary copy-filtered-ids-btn"
          :class="{ 'is-copied': copiedActionKey === 'filtered:ids' }"
          :disabled="!visiblePapers.length"
          @click="copyFilteredArxivIds"
        >
          {{ copiedActionKey === 'filtered:ids' ? (isEn ? 'Copied IDs ✓' : '已复制编号 ✓') : t('publicationsPage.copyFilteredIds') }}
        </button>
        <button
          type="button"
          class="button secondary"
          :disabled="!visiblePapers.length"
          @click="downloadRis"
        >
          {{ isEn ? 'Download RIS (.ris)' : '导出 RIS (.ris)' }} <span aria-hidden="true">↓</span>
        </button>
        <button
          type="button"
          class="button secondary"
          :disabled="!visiblePapers.length"
          @click="downloadCsv"
        >
          {{ isEn ? 'Download CSV (.csv)' : '导出 CSV (.csv)' }} <span aria-hidden="true">↓</span>
        </button>
        <button
          type="button"
          class="button secondary"
          :disabled="!visiblePapers.length"
          @click="downloadCslJson"
        >
          {{ isEn ? 'Download CSL-JSON (.json)' : '导出 CSL-JSON (.json)' }} <span aria-hidden="true">↓</span>
        </button>
        <button
          type="button"
          class="button secondary"
          @click="copyFilterLink"
        >
          {{ isEn ? 'Copy Filter Link' : '复制筛选链接' }}
        </button>
        <a href="/rss.xml" class="button secondary" target="_blank" rel="noopener noreferrer">
          {{ t('publicationsPage.subscribeRss') }} <span aria-hidden="true">↗</span>
        </a>
      </div>
      <p class="verification-banner">{{ t('publicationsPage.verificationBanner') }}</p>
    </header>

    <PublicationStatsCharts
      :publications="authorScopedPapers"
      :categories="publicationCategories"
      :selected-year="selectedYear"
      :selected-category="filter"
      :active-query="query"
      @select-year="selectedYear = $event"
      @select-category="filter = $event"
      @select-journal="handleSelectJournal"
    />

    <section class="archive-controls" :aria-label="t('publicationsPage.categoryAria')">
      <div class="segmented" role="group" :aria-label="t('publicationsPage.categoryAria')">
        <button
          v-for="item in categoryTabs"
          :key="item.id"
          type="button"
          :aria-pressed="filter === item.id"
          :class="{ selected: filter === item.id }"
          @click="filter = item.id"
        >
          {{ item.label }}
        </button>
      </div>

      <div class="author-pills" role="group" :aria-label="t('publicationsPage.authorAria')">
        <button
          v-for="item in authorTabs"
          :key="item.id"
          type="button"
          :aria-pressed="authorFilter === item.id"
          :class="{ selected: authorFilter === item.id }"
          @click="authorFilter = item.id"
        >
          {{ item.label }}
        </button>
      </div>

      <div class="filter-row">
        <label class="paper-search">
          <span class="sr-only">{{ t('home.searchSrLabel') }}</span>
          <input
            v-model="query"
            type="search"
            :placeholder="t('home.searchPlaceholder')"
            @keydown.escape="query = ''"
          />
        </label>

        <div class="status-pills" role="group" :aria-label="t('publicationsPage.statusAria')">
          <button
            v-for="item in statusTabs"
            :key="item.id"
            type="button"
            :aria-pressed="statusFilter === item.id"
            :class="{ selected: statusFilter === item.id }"
            @click="statusFilter = item.id"
          >
            {{ item.label }}
          </button>
          <button
            type="button"
            class="featured-toggle-btn"
            :aria-pressed="featuredOnly"
            :class="{ selected: featuredOnly }"
            @click="featuredOnly = !featuredOnly"
          >
            {{ t('publicationsPage.featuredOnly') }} ({{ featuredCount }})
          </button>
        </div>

        <div class="status-pills density-toggle" role="group" :aria-label="t('publicationsPage.viewModeAria')">
          <button
            type="button"
            :aria-pressed="viewMode === 'detailed'"
            :class="{ selected: viewMode === 'detailed' }"
            @click="viewMode = 'detailed'"
          >
            {{ t('publicationsPage.viewDetailed') }}
          </button>
          <button
            type="button"
            :aria-pressed="viewMode === 'compact'"
            :class="{ selected: viewMode === 'compact' }"
            @click="viewMode = 'compact'"
          >
            {{ t('publicationsPage.viewCompact') }}
          </button>
        </div>

        <label class="select-control">
          <span>{{ t('home.yearLabel') }}</span>
          <select v-model="selectedYear" :aria-label="t('home.yearSelectAria')">
            <option value="all">{{ t('home.allYears') }}</option>
            <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
          </select>
        </label>

        <label class="select-control">
          <span>{{ t('home.sortLabel') }}</span>
          <select v-model="sortOrder" :aria-label="t('home.sortSelectAria')">
            <option value="newest">{{ t('home.sortNewest') }}</option>
            <option value="oldest">{{ t('home.sortOldest') }}</option>
            <option value="title">{{ isEn ? 'Title A–Z' : '按标题 A–Z' }}</option>
          </select>
        </label>

        <p class="result-count" role="status" aria-live="polite">
          {{ t('home.showingPrefix') }} {{ visiblePapers.length }} / {{ publications.length }} {{ t('home.showingUnit') }}
        </p>
      </div>

      <div v-if="activeFilterChips.length" class="active-filter-bar" role="region" :aria-label="isEn ? 'Active filters' : '当前生效筛选条件'">
        <span class="active-filter-label">{{ isEn ? 'Active filters:' : '当前筛选：' }}</span>
        <button
          v-for="chip in activeFilterChips"
          :key="chip.id"
          type="button"
          class="active-filter-chip"
          :aria-label="isEn ? `Remove filter ${chip.label}` : `移除筛选 ${chip.label}`"
          @click="chip.clear()"
        >
          <span>{{ chip.label }}</span>
          <span class="chip-close" aria-hidden="true">×</span>
        </button>
        <button type="button" class="active-filter-clear" @click="resetFilters">
          {{ isEn ? 'Clear all' : '清除全部' }}
        </button>
      </div>

      <p v-if="copyMessage" class="citation-status" role="status" aria-live="polite">{{ copyMessage }}</p>
    </section>

    <section class="paper-list" :class="{ 'is-compact': viewMode === 'compact' }" :aria-label="t('publicationsPage.heading')">
      <article v-for="paper in visiblePapers" :key="paper.id" class="public-paper">
        <div class="paper-year">
          {{ paper.year }}
          <small>{{ paper.primary_class || 'hep-ph' }}</small>
        </div>
        <div class="paper-content">
          <div class="paper-heading">
            <span class="paper-tag">{{ categoryTagLabel(paper) }}</span>
            <span class="paper-status">
              {{ paper.status === 'published' ? t('home.statusPublished') : t('home.statusPreprint') }}
            </span>
            <span v-if="paper.featured" class="paper-featured-badge">
              {{ t('publicationsPage.featuredBadge') }}
            </span>
          </div>
          <h2>
            <a :href="paper.source_url" target="_blank" rel="noopener noreferrer"><template v-for="(seg, idx) in formatPhysicsTitleTokens(paper.title)" :key="idx"><sub v-if="seg.tag === 'sub'">{{ seg.text }}</sub><sup v-else-if="seg.tag === 'sup'">{{ seg.text }}</sup><template v-else>{{ seg.text }}</template></template></a>
          </h2>
          <p class="paper-authors">{{ paper.authors.join(' · ') }}</p>
          <p v-if="viewMode !== 'compact' && (isEn ? paper.summaryEn : paper.summary)" class="paper-summary"><template v-for="(seg, idx) in formatPhysicsTitleTokens(isEn ? paper.summaryEn : paper.summary)" :key="idx"><sub v-if="seg.tag === 'sub'">{{ seg.text }}</sub><sup v-else-if="seg.tag === 'sup'">{{ seg.text }}</sup><template v-else>{{ seg.text }}</template></template></p>
          <p class="paper-journal">{{ paper.journal || t('home.preprintNote') }}</p>
          <a
            v-if="paper.doi"
            :href="`https://doi.org/${paper.doi}`"
            target="_blank"
            rel="noopener noreferrer"
            class="paper-doi"
          >
            DOI: {{ paper.doi }}
          </a>
          <p
            class="paper-verification"
            :class="{ 'is-stale': publicationReviews[paper.id].status !== 'current' }"
          >
            arXiv:{{ paper.id }} · {{ publicationReviews[paper.id].label }}
          </p>
          <div class="paper-actions">
            <a :href="paper.source_url" target="_blank" rel="noopener noreferrer" :aria-label="`arXiv ${paper.id}`">arXiv ↗</a>
            <a :href="`https://arxiv.org/pdf/${paper.id}`" target="_blank" rel="noopener noreferrer" :aria-label="`PDF ${paper.id}`">PDF ↗</a>
            <a :href="`https://www.alphaxiv.org/abs/${paper.id}`" target="_blank" rel="noopener noreferrer" :aria-label="`alphaXiv ${paper.id}`">alphaXiv ↗</a>
            <a :href="paper.inspire_url" target="_blank" rel="noopener noreferrer" :aria-label="`INSPIRE ${paper.id}`">INSPIRE ↗</a>
            <a v-if="safeHttpsUrl(paper.code_url)" :href="safeHttpsUrl(paper.code_url)" target="_blank" rel="noopener noreferrer" class="open-science-link">{{ t('publicationsPage.openScienceCode') }} ↗</a>
            <a v-if="safeHttpsUrl(paper.hepdata_url)" :href="safeHttpsUrl(paper.hepdata_url)" target="_blank" rel="noopener noreferrer" class="open-science-link">{{ t('publicationsPage.openScienceHepdata') }} ↗</a>
            <a v-if="safeHttpsUrl(paper.slides_url)" :href="safeHttpsUrl(paper.slides_url)" target="_blank" rel="noopener noreferrer" class="open-science-link">{{ t('publicationsPage.openScienceSlides') }} ↗</a>
            <a v-if="safeHttpsUrl(paper.model_url)" :href="safeHttpsUrl(paper.model_url)" target="_blank" rel="noopener noreferrer" class="open-science-link">{{ t('publicationsPage.openScienceModel') }} ↗</a>
            <button type="button" :class="{ 'is-copied': copiedActionKey === `${paper.id}:citation` }" @click="copyCitation(paper)">{{ copiedActionKey === `${paper.id}:citation` ? (isEn ? 'Copied ✓' : '已复制 ✓') : t('home.copyCitation') }}</button>
            <button type="button" :class="{ 'is-copied': copiedActionKey === `${paper.id}:bibtex` }" @click="copyBibtex(paper)">{{ copiedActionKey === `${paper.id}:bibtex` ? (isEn ? 'Copied BibTeX ✓' : '已复制 BibTeX ✓') : t('home.copyBibtex') }}</button>
            <button type="button" :class="{ 'is-copied': copiedActionKey === `${paper.id}:latex-eu` }" @click="copyLatexEu(paper)">{{ copiedActionKey === `${paper.id}:latex-eu` ? (isEn ? 'Copied LaTeX ✓' : '已复制 LaTeX ✓') : t('publicationsPage.copyLatexEu') }}</button>
            <button
              type="button"
              class="bibtex-preview-btn"
              :aria-expanded="previewBibtexId === paper.id"
              :aria-controls="`bibtex-preview-${paper.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`"
              @click="toggleBibtexPreview(paper.id)"
            >{{ previewBibtexId === paper.id ? t('publicationsPage.hideCitation') : t('publicationsPage.previewCitation') }}</button>
          </div>
          <div
            v-if="previewBibtexId === paper.id"
            :id="`bibtex-preview-${paper.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`"
            class="paper-citation-drawer"
          >
            <div class="citation-preview-tabs" role="tablist" :aria-label="isEn ? 'Citation format' : '引用格式'">
              <button
                type="button"
                role="tab"
                :aria-selected="previewCitationFormat === 'bibtex'"
                :class="{ selected: previewCitationFormat === 'bibtex' }"
                @click="previewCitationFormat = 'bibtex'"
              >BibTeX</button>
              <button
                type="button"
                role="tab"
                :aria-selected="previewCitationFormat === 'latex-eu'"
                :class="{ selected: previewCitationFormat === 'latex-eu' }"
                @click="previewCitationFormat = 'latex-eu'"
              >LaTeX (EU)</button>
              <button
                type="button"
                role="tab"
                :aria-selected="previewCitationFormat === 'latex-us'"
                :class="{ selected: previewCitationFormat === 'latex-us' }"
                @click="previewCitationFormat = 'latex-us'"
              >LaTeX (US)</button>
              <button
                type="button"
                role="tab"
                :aria-selected="previewCitationFormat === 'csl-json'"
                :class="{ selected: previewCitationFormat === 'csl-json' }"
                @click="previewCitationFormat = 'csl-json'"
              >CSL-JSON</button>
              <button
                type="button"
                class="citation-preview-copy"
                :class="{ 'is-copied': copiedActionKey === `${paper.id}:preview-${previewCitationFormat}` }"
                @click="copyActivePreview(paper)"
              >{{ copiedActionKey === `${paper.id}:preview-${previewCitationFormat}` ? (isEn ? 'Copied ✓' : '已复制 ✓') : t('publicationsPage.copyActiveCitation') }}</button>
            </div>
            <pre class="paper-bibtex-preview" tabindex="0"><code>{{ activePreviewText(paper) }}</code></pre>
          </div>
        </div>
      </article>

      <div v-if="!visiblePapers.length" class="paper-empty">
        <p>{{ t('home.noPapers') }}</p>
        <button type="button" class="button secondary" @click="resetFilters">
          {{ t('publicationsPage.resetFilters') }}
        </button>
      </div>
    </section>

    <footer class="page-footer">
      <p>{{ t('home.publicationsDesc') }}</p>
      <router-link to="/" class="button secondary">{{ t('nav.backHomeShort') }}</router-link>
    </footer>
  </main>
</template>

<style scoped>
.publications-page {
  width: min(1120px, calc(100% - 48px));
  margin: 0 auto;
  padding: 16px 0 84px;
  color: var(--text);
}

.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-bottom: 32px;
  color: var(--muted);
  font-size: 13px;
}

.breadcrumb a {
  color: var(--accent);
}

.page-hero {
  padding-bottom: 34px;
  border-bottom: 1px solid var(--line);
}

.eyebrow {
  color: var(--accent);
  font-size: 11px;
  letter-spacing: 0.14em;
}

.page-hero h1 {
  margin: 14px 0 18px;
  font-family: var(--serif);
  font-size: clamp(34px, 5vw, 54px);
  font-weight: 400;
  letter-spacing: -0.035em;
}

.hero-lead {
  max-width: 780px;
  color: var(--soft);
  font-size: 15px;
  line-height: 1.9;
}

.pub-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin: 26px 0 22px;
}

.stat-item {
  padding: 16px 18px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.stat-item strong {
  font-family: var(--serif);
  font-size: 26px;
  font-weight: 400;
  color: var(--text);
}

.stat-item span {
  font-size: 12px;
  color: var(--muted);
}

.hero-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.verification-banner {
  margin-top: 18px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.archive-controls {
  padding: 26px 0 18px;
  border-bottom: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.segmented {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.segmented button,
.status-pills button {
  min-height: 38px;
  padding: 7px 14px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: transparent;
  color: var(--soft);
  font-size: 13px;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}

.segmented button.selected,
.status-pills button.selected {
  background: var(--raised);
  border-color: var(--accent);
  color: var(--text);
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: center;
}

.paper-search {
  flex: 1 1 240px;
  min-width: 200px;
}

.paper-search input {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  padding: 10px 14px;
  color: var(--text);
  font-size: 13px;
}

.author-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.author-pills button {
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--muted);
  padding: 7px 13px;
  border-radius: 999px;
  font-size: 12.5px;
  min-height: 36px;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.author-pills button.selected {
  background: color-mix(in srgb, var(--accent) 12%, var(--surface));
  color: var(--accent);
  border-color: var(--accent);
  font-weight: 500;
}

.paper-featured-badge {
  font-size: 11px;
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
  padding: 2px 9px;
  border-radius: 999px;
}

.status-pills {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
}

.select-control {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--muted);
}

.select-control select {
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 8px 12px;
  font-size: 13px;
}

.result-count {
  margin-left: auto;
  color: var(--muted);
  font-size: 13px;
}

.active-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
}

.active-filter-label {
  font-size: 0.78rem;
  color: var(--muted);
}

.active-filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--accent) 42%, var(--line));
  background: color-mix(in srgb, var(--accent) 10%, var(--surface));
  color: var(--ink);
  font-size: 0.78rem;
  cursor: pointer;
}

.active-filter-chip:hover {
  border-color: var(--accent);
}

.chip-close {
  font-weight: 700;
  color: var(--accent);
}

.active-filter-clear {
  margin-left: auto;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--muted);
  font-size: 0.78rem;
  cursor: pointer;
}

.active-filter-clear:hover {
  color: var(--ink);
  border-color: var(--accent);
}

.citation-status {
  color: var(--success, var(--accent));
  font-size: 13px;
}

.paper-list {
  display: flex;
  flex-direction: column;
}

.public-paper {
  display: grid;
  grid-template-columns: 82px minmax(0, 1fr);
  gap: 24px;
  padding: 28px 0;
  border-bottom: 1px solid var(--line);
}

.paper-year {
  font-size: 28px;
  font-weight: 300;
  color: var(--muted);
  line-height: 1.25;
}

.paper-year small {
  display: block;
  margin-top: 10px;
  font-size: 11.5px;
  letter-spacing: 0.04em;
}

.paper-heading {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.paper-tag {
  color: var(--accent);
  font-size: 12px;
}

.paper-status {
  font-size: 11px;
  color: var(--soft);
  border: 1px solid var(--line);
  padding: 2px 9px;
  border-radius: 999px;
}

.paper-content h2 {
  margin: 10px 0;
  font-size: 20px;
  font-weight: 400;
  line-height: 1.5;
}

.paper-content h2 a {
  color: var(--text);
  text-decoration: none;
}

.paper-content h2 a:hover {
  color: var(--accent);
}

.paper-authors {
  font-size: 13px;
  color: var(--muted);
  line-height: 1.75;
}

.paper-summary {
  margin: 12px 0;
  color: var(--soft);
  font-size: 14px;
  line-height: 1.8;
}

.paper-journal {
  margin-top: 6px;
  font-size: 13px;
  color: var(--soft);
}

.paper-doi {
  display: inline-block;
  margin-top: 6px;
  color: var(--accent);
  font-size: 13px;
  overflow-wrap: anywhere;
}

.paper-verification {
  margin-top: 10px;
  font-size: 12px;
  color: var(--muted);
}

.paper-verification.is-stale {
  color: var(--warning);
  font-weight: 600;
}

.paper-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 14px;
  font-size: 13px;
  color: var(--accent);
}

.paper-actions a {
  color: inherit;
  text-decoration: none;
}

.paper-actions a:hover,
.paper-actions button:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.paper-actions button {
  color: inherit;
  background: transparent;
  border: 0;
  padding: 0;
  cursor: pointer;
  font: inherit;
}

.paper-empty {
  padding: 48px 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  color: var(--muted);
}

.page-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
  padding-top: 28px;
}

.page-footer p {
  max-width: 720px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

@media (max-width: 760px) {
  .publications-page {
    width: calc(100% - 36px);
    padding-top: 12px;
  }

  .pub-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .public-paper {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .result-count {
    margin-left: 0;
    width: 100%;
  }
}
@media print {
  .breadcrumb, .hero-actions, .archive-controls, .active-filter-bar, .citation-status, .paper-actions button, .paper-bibtex-preview, .page-footer { display: none !important; }
  .publications-page { width: 100%; max-width: none; padding: 0; color: #111; background: #fff; }
  .public-paper { break-inside: avoid; border: 1px solid #ccc; background: #fff; }
}

.paper-bibtex-preview {
  margin: 12px 0 0;
  padding: 12px 14px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  border-radius: 10px;
  background: var(--bg, #f4f1e9);
  color: var(--text);
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
  line-height: 1.55;
  overflow-x: auto;
  white-space: pre;
}

.publications-page button:focus-visible,
.publications-page a:focus-visible,
.publications-page input:focus-visible,
.publications-page select:focus-visible {
  outline: 2px solid var(--accent, #254e7a);
  outline-offset: 2px;
}

.paper-list.is-compact .public-paper {
  padding: 14px 18px;
  gap: 14px;
}

.paper-list.is-compact .paper-content h2 {
  font-size: 15.5px;
  margin: 4px 0;
}

.paper-list.is-compact .paper-verification {
  display: none;
}

.paper-list.is-compact .paper-actions {
  margin-top: 6px;
}
.paper-actions button.is-copied {
  border-color: var(--accent, #254e7a);
  color: var(--accent, #254e7a);
  background: var(--raised, rgba(37, 78, 122, 0.08));
  font-weight: 600;
}

.paper-actions a.open-science-link {
  border-color: var(--accent, #254e7a);
  color: var(--accent, #254e7a);
  font-weight: 600;
}

.paper-citation-drawer {
  margin-top: 10px;
}

.citation-preview-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.citation-preview-tabs button {
  padding: 4px 10px;
  font-size: 12px;
  border-radius: 6px;
  border: 1px solid var(--border, rgba(24, 34, 48, 0.16));
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.citation-preview-tabs button.selected {
  border-color: var(--accent, #254e7a);
  background: var(--raised, rgba(37, 78, 122, 0.1));
  color: var(--accent, #254e7a);
  font-weight: 600;
}

.citation-preview-tabs .citation-preview-copy {
  margin-left: auto;
}

@media (prefers-reduced-motion: reduce) {
  .publications-page *,
  .publications-page *::before,
  .publications-page *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
</style>
