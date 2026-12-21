<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import PublicPageChrome from '../components/PublicPageChrome.vue'
import { publicEvents, publicSeminarSeries } from '../content/lab'
import { hepEvents, hepEventSources } from '../content/hepEvents'
import { publicBrandIdentity } from '../content/brandIdentity'
import { usePublicLocale } from '../composables/usePublicLocale'
import { publicationReviewStatus } from '../utils/publicationReview'
import { syncPublicHeadMeta } from '../utils/publicHeadMeta'
import { hasQueryKeys, readQueryParam, replaceUrlPreservingState, useOptionalRoute } from '../utils/publicRouteQuery'
import {
  buildCuratedHepIcsCalendar,
  buildGoogleCalendarUrl,
  buildPublicIcsCalendar,
  curatedHepEventsCsv,
  curatedHepEventsMarkdown,
  hepEventCountdown,
  listPublicArchivedEvents,
  listPublicUpcomingEvents,
} from '../utils/publicEvents'

const { isEn, locale, t } = usePublicLocale()
const route = useOptionalRoute()

const now = ref(new Date())
function safeHttpsUrl(url) {
  const s = String(url || '').trim()
  return /^https:\/\//i.test(s) ? s : ''
}

const globalHepAggregators = [
  { id: 'inspire-seminars', name: 'INSPIRE Seminars', url: 'https://inspirehep.net/seminars' },
  { id: 'inspire-conf', name: 'INSPIRE Conferences', url: 'https://inspirehep.net/conferences' },
  { id: 'cern-indico', name: 'CERN Indico', url: 'https://indico.cern.ch/' },
  { id: 'ihep-indico', name: 'IHEP Indico', url: 'https://indico.ihep.ac.cn/category/208/' },
]

const upcoming = computed(() => listPublicUpcomingEvents(publicEvents, now.value))
const archived = computed(() => listPublicArchivedEvents(publicEvents, now.value))
const series = computed(() => publicSeminarSeries.filter(item =>
  item.visibility === 'public' && publicationReviewStatus(item.last_verified_at, now.value).status === 'current'))

// Read-only curated HEP community directory filters (strictly separated from internal seminars).
const hepScope = ref('upcoming')
const hepRegion = ref('all')
const hepType = ref('all')
const hepQuery = ref('')
const copiedFilterLink = ref(false)
const copiedMarkdown = ref(false)

const todayIso = computed(() => now.value.toISOString().slice(0, 10))

const enHepEventsModule = shallowRef(null)
async function ensureEnHepEvents() {
  if (enHepEventsModule.value) return enHepEventsModule.value
  const mod = await import('../content/hepEventsEn')
  enHepEventsModule.value = mod
  return mod
}
watch(isEn, enabled => { if (enabled) void ensureEnHepEvents() }, { immediate: true })

const displayHepSources = computed(() => {
  const fn = isEn.value ? enHepEventsModule.value?.localizeHepSourceEn : null
  return fn ? hepEventSources.map(fn) : hepEventSources
})

function matchesHepRegion(evRegion, selectedRegion) {
  if (selectedRegion === 'all') return true
  if (selectedRegion === 'domestic') {
    return evRegion === 'mainland' || evRegion === 'hmt' || evRegion === 'domestic'
  }
  return evRegion === selectedRegion
}

const filteredHepEvents = computed(() => {
  const q = hepQuery.value.trim().toLowerCase()
  const localizeFn = isEn.value ? enHepEventsModule.value?.localizeHepEventEn : null
  return hepEvents
    .filter(ev => {
      const endDate = ev.end || ev.start || ''
      if (hepScope.value === 'upcoming' && endDate < todayIso.value) return false
      if (hepScope.value === 'archive' && endDate >= todayIso.value) return false
      if (!matchesHepRegion(ev.region, hepRegion.value)) return false
      if (hepType.value !== 'all' && ev.type !== hepType.value) return false
      if (q) {
        const localized = localizeFn ? localizeFn(ev) : ev
        const hay = [
          ev.name,
          ev.city,
          ev.speaker,
          ev.platform,
          ev.start,
          ...(ev.topics || []),
          localized.name,
          localized.city,
          localized.speaker,
          localized.platform,
          ...(localized.topics || []),
        ].filter(Boolean).join(' ').toLowerCase()
        const tokens = q.split(/\s+/).filter(Boolean)
        if (!tokens.every(tok => hay.includes(tok))) return false
      }
      return true
    })
    .sort((a, b) => {
      if (hepScope.value === 'archive') {
        return String(b.start || '').localeCompare(String(a.start || ''))
      }
      return String(a.start || '').localeCompare(String(b.start || ''))
    })
    .map(ev => (localizeFn ? localizeFn(ev) : ev))
})

function eventReview(event) { return publicationReviewStatus(event.last_verified_at, now.value, undefined, locale.value) }

function formatTime(value, timezone = 'Asia/Shanghai') {
  try {
    return new Intl.DateTimeFormat(isEn.value ? 'en-US' : 'zh-CN', {
      timeZone: timezone,
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))
  } catch {
    return t('eventsPage.timePending')
  }
}

function statusLabel(event) {
  if (event.status === 'cancelled') return t('eventsPage.statusCancelled')
  if (event.status === 'completed' || new Date(event.end_at).getTime() < now.value.getTime()) return t('eventsPage.statusCompleted')
  return t('eventsPage.statusConfirmed')
}

function hepTypeLabel(type) {
  const map = {
    conference: t('eventsPage.communityTypeConference'),
    workshop: t('eventsPage.communityTypeWorkshop'),
    school: t('eventsPage.communityTypeSchool'),
    talk: t('eventsPage.communityTypeTalk'),
  }
  return map[type] || type
}

function hepFormatLabel(format) {
  if (format === 'hybrid') return t('eventsPage.formatHybrid')
  if (format === 'online') return t('eventsPage.formatOnline')
  if (format === 'onsite') return t('eventsPage.formatOnsite')
  return format || ''
}

function hepDeadlineKindLabel(kind) {
  if (kind === 'abstract') return isEn.value ? 'Abstract' : '摘要投稿'
  if (kind === 'application') return isEn.value ? 'Application' : '申请'
  if (kind === 'registration') return isEn.value ? 'Registration' : '注册'
  return kind || ''
}

function hepScopeLabel(scope) {
  if (scope === 'upcoming') return t('eventsPage.communityScopeUpcoming')
  if (scope === 'archive') return t('eventsPage.communityScopeArchive')
  return t('eventsPage.communityScopeAll')
}

function hepRegionLabel(region) {
  if (region === 'domestic') return t('eventsPage.communityDomestic')
  if (region === 'international') return t('eventsPage.communityInternational')
  return t('eventsPage.communityAllRegions')
}

const activeEventFilterChips = computed(() => {
  const chips = []
  if (hepScope.value !== 'upcoming') {
    chips.push({
      key: 'scope',
      label: `${isEn.value ? 'Scope' : '时间'}: ${hepScopeLabel(hepScope.value)}`,
      clear: () => { hepScope.value = 'upcoming' },
    })
  }
  if (hepRegion.value !== 'all') {
    chips.push({
      key: 'region',
      label: `${isEn.value ? 'Region' : '地区'}: ${hepRegionLabel(hepRegion.value)}`,
      clear: () => { hepRegion.value = 'all' },
    })
  }
  if (hepType.value !== 'all') {
    chips.push({
      key: 'type',
      label: `${isEn.value ? 'Type' : '类型'}: ${hepTypeLabel(hepType.value)}`,
      clear: () => { hepType.value = 'all' },
    })
  }
  if (hepQuery.value.trim()) {
    chips.push({
      key: 'query',
      label: `${isEn.value ? 'Search' : '检索'}: “${hepQuery.value.trim()}”`,
      clear: () => { hepQuery.value = '' },
    })
  }
  return chips
})

function isTopicQueryActive(topic) {
  const normTopic = String(topic || '').trim().toLowerCase()
  return Boolean(normTopic) && hepQuery.value.trim().toLowerCase() === normTopic
}

function toggleTopicFilter(topic) {
  const value = String(topic || '').trim()
  if (!value) return
  hepQuery.value = isTopicQueryActive(value) ? '' : value
}

function hepDateRange(ev) {
  if (!ev.start) return ''
  if (!ev.end || ev.end === ev.start) return ev.start
  return `${ev.start} – ${ev.end}`
}

function resetHepFilters() {
  hepScope.value = 'all'
  hepRegion.value = 'all'
  hepType.value = 'all'
  hepQuery.value = ''
}

function resetHepFiltersToDefault() {
  hepScope.value = 'upcoming'
  hepRegion.value = 'all'
  hepType.value = 'all'
  hepQuery.value = ''
}

function downloadCalendar() {
  const content = buildPublicIcsCalendar(publicEvents, now.value)
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'buaa-hep-public-events.ics'
  link.click()
  URL.revokeObjectURL(url)
}

function downloadCuratedCalendar() {
  const content = buildCuratedHepIcsCalendar(filteredHepEvents.value, now.value)
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'buaa-hep-community-events.ics'
  link.click()
  URL.revokeObjectURL(url)
}

function downloadCuratedCsv() {
  const content = curatedHepEventsCsv(filteredHepEvents.value)
  if (!content) return
  const url = URL.createObjectURL(new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'buaa-hep-community-events.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function downloadSingleHepEvent(ev) {
  const content = buildCuratedHepIcsCalendar([ev], now.value)
  const slug = String(ev.id || ev.name || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'event'
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `buaa-hep-${slug}.ics`
  link.click()
  URL.revokeObjectURL(url)
}

function updateTitle() {
  if (typeof document === 'undefined') return
  const brand = isEn.value ? t('brand.name') : publicBrandIdentity.name
  syncPublicHeadMeta({
    path: '/events',
    title: `${t('eventsPage.pageTitle')} | ${brand}`,
    description: t('eventsPage.intro'),
    locale: locale.value,
  })
}

const validScopes = new Set(['upcoming', 'all', 'archive'])
const validRegions = new Set(['all', 'domestic', 'international'])
const validTypes = new Set(['all', 'conference', 'workshop', 'school', 'talk'])

function hepCountdownLabel(ev) {
  const info = hepEventCountdown(ev, todayIso.value)
  if (!info || info.state === 'past') return ''
  if (info.state === 'ongoing') return isEn.value ? 'Ongoing' : '进行中'
  if (info.state === 'today') return isEn.value ? 'Starts today' : '今天开始'
  return isEn.value ? `In ${info.days}d` : `距开始 ${info.days} 天`
}

let copiedFilterLinkTimer = null
let copiedMarkdownTimer = null

function applyEventsQuery(source) {
  const scopeParam = readQueryParam(source, 'scope')
  const regionParam = readQueryParam(source, 'region')
  const typeParam = readQueryParam(source, 'type')
  const qParam = readQueryParam(source, 'q')
  hepScope.value = scopeParam && validScopes.has(scopeParam) ? scopeParam : (qParam ? 'all' : 'upcoming')
  hepRegion.value = regionParam && validRegions.has(regionParam) ? regionParam : 'all'
  hepType.value = typeParam && validTypes.has(typeParam) ? typeParam : 'all'
  hepQuery.value = qParam || ''
}

if (hasQueryKeys(route?.query)) {
  applyEventsQuery(route.query)
}

async function copyEventsFilterLink() {
  if (typeof window === 'undefined') return
  syncEventsUrl()
  try {
    await navigator.clipboard.writeText(window.location.href)
    copiedFilterLink.value = true
    if (copiedFilterLinkTimer) clearTimeout(copiedFilterLinkTimer)
  if (copiedMarkdownTimer) clearTimeout(copiedMarkdownTimer)
    copiedFilterLinkTimer = setTimeout(() => { copiedFilterLink.value = false }, 2200)
  } catch {
    copiedFilterLink.value = false
  }
}

async function copyCuratedMarkdown() {
  if (typeof navigator === 'undefined' || !navigator.clipboard || filteredHepEvents.value.length === 0) return
  const text = curatedHepEventsMarkdown(filteredHepEvents.value, locale.value)
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    copiedMarkdown.value = true
    if (copiedMarkdownTimer) clearTimeout(copiedMarkdownTimer)
    copiedMarkdownTimer = setTimeout(() => { copiedMarkdown.value = false }, 2200)
  } catch {
    copiedMarkdown.value = false
  }
}

function syncEventsUrl() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return
  const params = new URLSearchParams()
  if (hepScope.value !== 'upcoming') params.set('scope', hepScope.value)
  if (hepRegion.value !== 'all') params.set('region', hepRegion.value)
  if (hepType.value !== 'all') params.set('type', hepType.value)
  if (hepQuery.value.trim()) params.set('q', hepQuery.value.trim())
  const qs = params.toString()
  const nextUrl = `${window.location.pathname}${qs ? '?' + qs : ''}${window.location.hash || ''}`
  replaceUrlPreservingState(nextUrl)
}

function handlePopState() {
  if (typeof window === 'undefined') return
  applyEventsQuery(new URLSearchParams(window.location.search))
}

onMounted(() => {
  updateTitle()
  if (hasQueryKeys(route?.query)) {
    applyEventsQuery(route.query)
  } else if (typeof window !== 'undefined' && window.location.search) {
    applyEventsQuery(new URLSearchParams(window.location.search))
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', handlePopState)
  }
})

onBeforeUnmount(() => {
  if (copiedFilterLinkTimer) clearTimeout(copiedFilterLinkTimer)
  if (typeof window !== 'undefined') {
    window.removeEventListener('popstate', handlePopState)
  }
})

if (route) {
  watch(() => route.fullPath, () => {
    applyEventsQuery(route.query)
  })
}
watch([hepScope, hepRegion, hepType, hepQuery], syncEventsUrl)
watch(locale, updateTitle)
</script>

<template>
  <main class="events-page">
    <PublicPageChrome active="events" />

    <nav class="breadcrumb" :aria-label="isEn ? 'Breadcrumb' : '面包屑'">
      <router-link to="/">{{ isEn ? t('brand.name') : publicBrandIdentity.name }}</router-link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ t('eventsPage.heading') }}</span>
    </nav>

    <header class="page-hero">
      <p class="eyebrow">{{ t('eventsPage.eyebrow') }}</p>
      <h1 id="main-heading" tabindex="-1">{{ t('eventsPage.heading') }}</h1>
      <p>{{ t('eventsPage.intro') }}</p>
      <div class="hero-actions">
        <button type="button" class="button primary" :disabled="upcoming.length === 0" @click="downloadCalendar">
          {{ t('eventsPage.downloadIcs') }} <span aria-hidden="true">↓</span>
        </button>
        <button
          type="button"
          class="button secondary"
          :disabled="filteredHepEvents.length === 0"
          @click="downloadCuratedCalendar"
        >
          {{ t('eventsPage.communityDownloadIcs') }} <span aria-hidden="true">↓</span>
        </button>
        <button
          type="button"
          class="button secondary"
          :disabled="filteredHepEvents.length === 0"
          @click="downloadCuratedCsv"
        >
          {{ t('eventsPage.communityDownloadCsv') }} <span aria-hidden="true">↓</span>
        </button>
        <button
          type="button"
          class="button secondary"
          aria-live="polite"
          :disabled="filteredHepEvents.length === 0"
          @click="copyCuratedMarkdown"
        >
          {{ copiedMarkdown ? t('eventsPage.communityCopiedMarkdown') : t('eventsPage.communityCopyMarkdown') }}
        </button>
        <button
          type="button"
          class="button secondary"
          aria-live="polite"
          @click="copyEventsFilterLink"
        >
          {{ copiedFilterLink ? (isEn ? 'Copied Filter Link' : '已复制筛选链接') : (isEn ? 'Copy Filter Link' : '复制筛选链接') }}
        </button>
      </div>
    </header>

    <section class="events-section" aria-labelledby="series-heading">
      <p class="eyebrow">01 / SERIES</p>
      <h2 id="series-heading">{{ t('eventsPage.seriesHeading') }}</h2>
      <div v-if="series.length" class="series-grid">
        <article v-for="item in series" :key="item.id" class="series-card">
          <h3>{{ item.title }}</h3>
          <p>{{ item.description }}</p>
          <a v-if="item.source_url" :href="item.source_url" target="_blank" rel="noopener noreferrer">{{ t('eventsPage.communityOrganizer') }} ↗</a>
        </article>
      </div>
      <p v-else class="empty-state">{{ t('eventsPage.seriesEmpty') }}</p>
    </section>

    <section class="events-section" aria-labelledby="upcoming-heading">
      <p class="eyebrow">02 / UPCOMING</p>
      <h2 id="upcoming-heading">{{ t('eventsPage.upcomingHeading') }}</h2>
      <div v-if="upcoming.length" class="event-list">
        <article v-for="event in upcoming" :key="event.id" class="event-card">
          <div class="event-time">
            <strong>{{ formatTime(event.start_at, event.timezone) }}</strong>
            <span>{{ formatTime(event.end_at, event.timezone) }}</span>
          </div>
          <div class="event-main">
            <p class="event-series">{{ event.series_title || t('eventsPage.heading') }}</p>
            <h3>{{ event.title }}</h3>
            <p v-if="event.speaker" class="event-speaker">{{ event.speaker }}</p>
            <p v-if="event.abstract" class="event-abstract">{{ event.abstract }}</p>
            <p v-if="event.location" class="event-location">{{ event.location }}</p>
            <div class="event-material-links">
              <a v-if="event.source_url" :href="event.source_url" target="_blank" rel="noopener noreferrer">{{ t('eventsPage.communityOrganizer') }} ↗</a>
              <a v-if="safeHttpsUrl(event.slides_url)" :href="safeHttpsUrl(event.slides_url)" target="_blank" rel="noopener noreferrer" class="event-material-badge">{{ t('eventsPage.materialSlides') }} ↗</a>
              <a v-if="safeHttpsUrl(event.video_url)" :href="safeHttpsUrl(event.video_url)" target="_blank" rel="noopener noreferrer" class="event-material-badge">{{ t('eventsPage.materialVideo') }} ↗</a>
              <a v-if="safeHttpsUrl(event.indico_url)" :href="safeHttpsUrl(event.indico_url)" target="_blank" rel="noopener noreferrer" class="event-material-badge">{{ t('eventsPage.materialIndico') }} ↗</a>
              <a v-if="safeHttpsUrl(event.paper_url)" :href="safeHttpsUrl(event.paper_url)" target="_blank" rel="noopener noreferrer" class="event-material-badge">{{ t('eventsPage.materialPaper') }} ↗</a>
            </div>
            <p class="event-review" :class="{ 'is-stale': eventReview(event).status !== 'current' }">{{ eventReview(event).label }}</p>
          </div>
        </article>
      </div>
      <p v-else class="empty-state">{{ t('eventsPage.upcomingEmpty') }}</p>
    </section>

    <section v-if="archived.length" class="events-section" aria-labelledby="archive-heading">
      <p class="eyebrow">02B / GROUP ARCHIVE</p>
      <h2 id="archive-heading">{{ t('eventsPage.archiveHeading') }}</h2>
      <div class="event-list">
        <article v-for="event in archived" :key="event.id" class="event-card archived">
          <div class="event-time">
            <strong>{{ formatTime(event.start_at, event.timezone) }}</strong>
            <span>{{ statusLabel(event) }}</span>
          </div>
          <div class="event-main">
            <h3>{{ event.title }}</h3>
            <p v-if="event.speaker" class="event-speaker">{{ event.speaker }}</p>
            <p v-if="event.abstract" class="event-abstract">{{ event.abstract }}</p>
            <div class="event-material-links">
              <a v-if="event.source_url" :href="event.source_url" target="_blank" rel="noopener noreferrer">{{ t('eventsPage.communityOrganizer') }} ↗</a>
              <a v-if="safeHttpsUrl(event.slides_url)" :href="safeHttpsUrl(event.slides_url)" target="_blank" rel="noopener noreferrer" class="event-material-badge">{{ t('eventsPage.materialSlides') }} ↗</a>
              <a v-if="safeHttpsUrl(event.video_url)" :href="safeHttpsUrl(event.video_url)" target="_blank" rel="noopener noreferrer" class="event-material-badge">{{ t('eventsPage.materialVideo') }} ↗</a>
              <a v-if="safeHttpsUrl(event.indico_url)" :href="safeHttpsUrl(event.indico_url)" target="_blank" rel="noopener noreferrer" class="event-material-badge">{{ t('eventsPage.materialIndico') }} ↗</a>
              <a v-if="safeHttpsUrl(event.paper_url)" :href="safeHttpsUrl(event.paper_url)" target="_blank" rel="noopener noreferrer" class="event-material-badge">{{ t('eventsPage.materialPaper') }} ↗</a>
            </div>
            <p class="event-review" :class="{ 'is-stale': eventReview(event).status !== 'current' }">{{ eventReview(event).label }}</p>
          </div>
        </article>
      </div>
    </section>

    <section class="events-section community-directory" aria-labelledby="community-heading">
      <p class="eyebrow">{{ t('eventsPage.communityEyebrow') }}</p>
      <h2 id="community-heading">{{ t('eventsPage.communityHeading') }}</h2>
      <p class="section-intro">{{ t('eventsPage.communityIntro') }}</p>

      <div class="hep-aggregators-bar" role="region" :aria-label="t('eventsPage.aggregatorsTitle')">
        <span class="hep-aggregators-label">{{ t('eventsPage.aggregatorsHint') }}</span>
        <div class="hep-aggregators-links">
          <a
            v-for="agg in globalHepAggregators"
            :key="agg.id"
            :href="agg.url"
            target="_blank"
            rel="noopener noreferrer"
            class="hep-aggregator-pill"
          >{{ agg.name }} ↗</a>
        </div>
      </div>

      <div class="community-controls">
        <div class="pill-group" role="group" :aria-label="t('eventsPage.communityHeading')">
          <button type="button" :aria-pressed="hepScope === 'upcoming'" :class="{ selected: hepScope === 'upcoming' }" @click="hepScope = 'upcoming'">{{ t('eventsPage.communityScopeUpcoming') }}</button>
          <button type="button" :aria-pressed="hepScope === 'all'" :class="{ selected: hepScope === 'all' }" @click="hepScope = 'all'">{{ t('eventsPage.communityScopeAll') }}</button>
          <button type="button" :aria-pressed="hepScope === 'archive'" :class="{ selected: hepScope === 'archive' }" @click="hepScope = 'archive'">{{ t('eventsPage.communityScopeArchive') }}</button>
        </div>

        <div class="pill-group" role="group" :aria-label="t('eventsPage.communityAllRegions')">
          <button type="button" :aria-pressed="hepRegion === 'all'" :class="{ selected: hepRegion === 'all' }" @click="hepRegion = 'all'">{{ t('eventsPage.communityAllRegions') }}</button>
          <button type="button" :aria-pressed="hepRegion === 'domestic'" :class="{ selected: hepRegion === 'domestic' }" @click="hepRegion = 'domestic'">{{ t('eventsPage.communityDomestic') }}</button>
          <button type="button" :aria-pressed="hepRegion === 'international'" :class="{ selected: hepRegion === 'international' }" @click="hepRegion = 'international'">{{ t('eventsPage.communityInternational') }}</button>
        </div>

        <div class="filter-bar">
          <select v-model="hepType" :aria-label="t('eventsPage.communityAllTypes')">
            <option value="all">{{ t('eventsPage.communityAllTypes') }}</option>
            <option value="conference">{{ t('eventsPage.communityTypeConference') }}</option>
            <option value="workshop">{{ t('eventsPage.communityTypeWorkshop') }}</option>
            <option value="school">{{ t('eventsPage.communityTypeSchool') }}</option>
            <option value="talk">{{ t('eventsPage.communityTypeTalk') }}</option>
          </select>

          <input
            v-model="hepQuery"
            type="search"
            class="community-search"
            :placeholder="t('eventsPage.communitySearchPlaceholder')"
            :aria-label="t('eventsPage.communitySearchPlaceholder')"
            @keydown.escape="hepQuery = ''"
          />

          <p class="community-count" role="status" aria-live="polite">
            {{ t('eventsPage.communityShowing') }} {{ filteredHepEvents.length }} / {{ hepEvents.length }} {{ t('eventsPage.communityUnit') }}
          </p>
        </div>

        <div
          v-if="activeEventFilterChips.length"
          class="active-filter-bar"
          role="region"
          :aria-label="isEn ? 'Active event filters' : '当前生效筛选条件'"
        >
          <button
            v-for="chip in activeEventFilterChips"
            :key="chip.key"
            type="button"
            class="active-filter-chip"
            :aria-label="isEn ? `Remove filter ${chip.label}` : `移除筛选 ${chip.label}`"
            @click="chip.clear()"
          >
            <span>{{ chip.label }}</span>
            <span aria-hidden="true">×</span>
          </button>
          <button type="button" class="clear-filters-btn" @click="resetHepFiltersToDefault">
            {{ isEn ? 'Clear all' : '清除全部' }}
          </button>
        </div>
      </div>

      <div v-if="filteredHepEvents.length" class="event-list">
        <article v-for="ev in filteredHepEvents" :key="ev.id" class="event-card hep-card">
          <div class="event-time">
            <strong>{{ hepDateRange(ev) }}</strong>
            <span v-if="ev.localStart">{{ ev.localStart }} ({{ ev.timeZone || 'Local' }})</span>
            <span v-else-if="ev.timeZone">{{ ev.timeZone }}</span>
            <span class="badge-row">
              <span class="event-badge">{{ hepTypeLabel(ev.type) }}</span>
              <span v-if="ev.format" class="event-badge muted">{{ hepFormatLabel(ev.format) }}</span>
              <span v-if="hepCountdownLabel(ev)" class="event-badge countdown">{{ hepCountdownLabel(ev) }}</span>
            </span>
          </div>
          <div class="event-main">
            <h3>
              <a :href="ev.url" target="_blank" rel="noopener noreferrer">{{ ev.name }} ↗</a>
            </h3>
            <p v-if="ev.city" class="event-location">{{ ev.city }}</p>
            <p v-if="ev.speaker" class="event-speaker">{{ ev.speaker }}</p>
            <p v-if="ev.platform" class="event-abstract">{{ ev.platform }}</p>
            <p v-if="ev.fundingNote" class="event-note">{{ ev.fundingNote }}</p>
            <div v-if="ev.deadlines && ev.deadlines.length" class="deadline-list">
              <span v-for="(d, idx) in ev.deadlines" :key="idx" class="deadline-chip">
                {{ t('eventsPage.communityDeadline') }} ({{ hepDeadlineKindLabel(d.kind) }}): {{ d.date }}
              </span>
            </div>
            <div v-if="ev.topics && ev.topics.length" class="topic-chips">
              <button
                v-for="topic in ev.topics"
                :key="topic"
                type="button"
                class="topic-chip-btn"
                :class="{ active: isTopicQueryActive(topic) }"
                :aria-pressed="isTopicQueryActive(topic)"
                @click="toggleTopicFilter(topic)"
              >{{ topic }}</button>
            </div>
            <p class="event-review">
              <a :href="ev.url" target="_blank" rel="noopener noreferrer">{{ t('eventsPage.communityOrganizer') }} ↗</a>
              <button type="button" class="event-ics-btn" @click="downloadSingleHepEvent(ev)">
                {{ isEn ? '+ Add .ics' : '+ 导出 .ics' }}
              </button>
              <a
                v-if="buildGoogleCalendarUrl(ev)"
                :href="buildGoogleCalendarUrl(ev)"
                target="_blank"
                rel="noopener noreferrer"
                class="event-gcal-link"
              >
                {{ isEn ? '+ Google Calendar ↗' : '+ Google 日历 ↗' }}
              </a>
              <span v-if="ev.checkedOn"> · {{ t('eventsPage.communityVerified') }}: {{ ev.checkedOn }}</span>
            </p>
          </div>
        </article>
      </div>
      <div v-else class="empty-state">
        <p>{{ t('eventsPage.communityEmpty') }}</p>
        <button type="button" class="button secondary" @click="resetHepFilters">{{ t('eventsPage.communityClear') }}</button>
      </div>

      <div class="sources-box">
        <h3>{{ t('eventsPage.communitySourcesTitle') }}</h3>
        <ul>
          <li v-for="src in displayHepSources" :key="src.url">
            <a :href="src.url" target="_blank" rel="noopener noreferrer">{{ src.label }} ↗</a>
          </li>
        </ul>
      </div>
    </section>

    <footer class="page-footer">
      <p>{{ t('eventsPage.footerPolicy') }}</p>
      <router-link to="/" class="button secondary">{{ t('nav.backHomeShort') }}</router-link>
    </footer>
  </main>
</template>

<style scoped>
.events-page { width:min(1080px,calc(100% - 48px)); margin:0 auto; padding:16px 0 80px; color:var(--text); }
.breadcrumb { display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:32px; color:var(--muted); font-size:13px; }.breadcrumb a { color:var(--accent); }
.page-hero { padding-bottom:36px; border-bottom:1px solid var(--line); }.eyebrow { color:var(--accent); font-size:11px; letter-spacing:.14em; }.page-hero h1 { margin:14px 0 18px; font-family:var(--serif); font-size:clamp(36px,5vw,56px); font-weight:400; }.page-hero>p:not(.eyebrow) { max-width:780px; margin-bottom:24px; color:var(--soft); font-size:15px; line-height:1.9; }
.hero-actions { display:flex; flex-wrap:wrap; gap:12px; align-items:center; }
.events-section { padding:36px 0; border-bottom:1px solid var(--line); }.events-section h2 { margin:10px 0 18px; font-family:var(--serif); font-size:clamp(25px,3vw,34px); font-weight:400; }
.section-intro { max-width:820px; margin-bottom:22px; color:var(--soft); font-size:14px; line-height:1.85; }
.empty-state { padding:24px; border:1px dashed var(--line); border-radius:12px; color:var(--muted); font-size:14px; line-height:1.9; display:flex; flex-direction:column; align-items:flex-start; gap:12px; }
.series-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; }.series-card { padding:22px; border:1px solid var(--line); border-radius:14px; background:var(--surface); }.series-card h3 { font-size:18px; font-weight:500; }.series-card p { margin:12px 0; color:var(--soft); font-size:14px; line-height:1.8; }.series-card a,.event-main>a { color:var(--accent); font-size:13px; }
.community-controls { display:flex; flex-direction:column; gap:12px; margin-bottom:22px; }
.pill-group { display:flex; flex-wrap:wrap; gap:8px; }
.pill-group button { min-height:36px; padding:6px 14px; border:1px solid var(--line); border-radius:999px; background:transparent; color:var(--soft); font-size:13px; cursor:pointer; }
.pill-group button.selected { background:var(--raised); border-color:var(--accent); color:var(--text); }
.filter-bar { display:flex; flex-wrap:wrap; gap:12px; align-items:center; }
.filter-bar select,.community-search { padding:9px 12px; border:1px solid var(--line); border-radius:10px; background:var(--surface); color:var(--text); font-size:13px; }
.community-search { flex:1 1 240px; min-width:200px; }
.community-count { margin-left:auto; color:var(--muted); font-size:13px; }
.event-list { display:grid; gap:14px; }.event-card { display:grid; grid-template-columns:minmax(180px, .32fr) 1fr; gap:24px; padding:24px; border:1px solid var(--line); border-radius:14px; background:var(--surface); }.event-card.archived { opacity:.9; }.event-time { display:flex; flex-direction:column; gap:8px; color:var(--muted); font-size:13px; line-height:1.7; }.event-time strong { color:var(--text); font-weight:500; }
.badge-row { display:flex; flex-wrap:wrap; gap:6px; margin-top:4px; }
.event-badge { padding:2px 8px; border:1px solid var(--accent); border-radius:999px; color:var(--accent); font-size:11px; }
.event-badge.muted { border-color:var(--line); color:var(--muted); }
.event-badge.countdown { border-color:color-mix(in srgb, var(--accent) 46%, var(--line)); background:color-mix(in srgb, var(--accent) 10%, transparent); color:var(--accent); font-family:var(--font-mono, monospace); font-weight:600; }
.event-main { min-width:0; overflow-wrap:anywhere; }
.event-main h3 { margin:0 0 10px; font-size:19px; font-weight:500; line-height:1.5; }
.event-main h3 a { color:var(--text); text-decoration:none; }
.event-main h3 a:hover { color:var(--accent); }
.event-series { color:var(--accent); font-size:11px; letter-spacing:.05em; margin-bottom:6px; }.event-speaker,.event-location { margin-top:6px; color:var(--muted); font-size:13px; }.event-abstract,.event-note { margin:10px 0; color:var(--soft); font-size:13px; line-height:1.8; }
.deadline-list,.topic-chips { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
.deadline-chip { padding:3px 9px; border-radius:6px; background:var(--raised); color:var(--text); font-size:11px; }
.topic-chip-btn { padding:3px 9px; border:1px solid var(--line); border-radius:999px; background:transparent; color:var(--muted); font-size:11px; cursor:pointer; transition:border-color .16s ease, color .16s ease, background-color .16s ease; }
.topic-chip-btn:hover, .topic-chip-btn.active { border-color:var(--accent); color:var(--accent); background:color-mix(in srgb,var(--accent) 10%,transparent); }
.active-filter-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding-top:4px; }
.active-filter-chip { display:inline-flex; align-items:center; gap:6px; padding:4px 10px; border:1px solid color-mix(in srgb,var(--accent) 55%,var(--line)); border-radius:999px; background:color-mix(in srgb,var(--accent) 10%,transparent); color:var(--text); font-size:12px; cursor:pointer; }
.active-filter-chip:hover { border-color:var(--accent); }
.clear-filters-btn { padding:4px 10px; border:1px dashed var(--line); border-radius:999px; background:transparent; color:var(--muted); font-size:12px; cursor:pointer; }
.clear-filters-btn:hover { border-color:var(--accent); color:var(--accent); }
.event-review { margin-top:12px; color:var(--muted); font-size:12px; }.event-review a { color:var(--accent); text-decoration:none; }.event-review a:hover { text-decoration:underline; }.event-review.is-stale { color:var(--warning); font-weight:600; }
.sources-box { margin-top:28px; padding:22px 24px; border:1px solid var(--line); border-radius:14px; background:var(--panel); }
.sources-box h3 { margin:0 0 12px; font-size:15px; font-weight:500; }
.sources-box ul { display:flex; flex-wrap:wrap; gap:10px 20px; list-style:none; padding:0; margin:0; }
.sources-box a { color:var(--accent); font-size:13px; text-decoration:none; }
.sources-box a:hover { text-decoration:underline; }
.page-footer { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:20px; padding-top:26px; }.page-footer p { max-width:700px; color:var(--muted); font-size:12px; line-height:1.8; }
@media(max-width:680px) { .events-page { width:calc(100% - 36px); padding-top:12px; }.breadcrumb { margin-bottom:24px; }.series-grid { grid-template-columns:1fr; }.event-card { grid-template-columns:1fr; gap:14px; padding:20px; }.event-main h3 { font-size:17px; }.community-count { margin-left:0; width:100%; } }
@media print {
  .breadcrumb, .hero-actions, .community-controls, .active-filter-bar, .event-ics-btn, .event-gcal-link, .sources-box, .page-footer { display: none !important; }
  .events-page { width: 100%; max-width: none; padding: 0; color: #111; background: #fff; }
  .event-row, .event-card { break-inside: avoid; background: #fff; border-color: #ccc; }
}
.event-ics-btn { margin-left:10px; padding:2px 8px; border:1px solid var(--line); border-radius:999px; background:transparent; color:var(--accent); font-size:11.5px; cursor:pointer; transition:border-color .16s ease,background-color .16s ease; }
.event-ics-btn:hover { border-color:var(--accent); background:color-mix(in srgb,var(--accent) 10%,transparent); }
.event-gcal-link { display:inline-block; margin-left:8px; padding:2px 8px; border:1px solid var(--line); border-radius:999px; color:var(--accent); font-size:11.5px; text-decoration:none; transition:border-color .16s ease,background-color .16s ease; }
.event-gcal-link:hover { border-color:var(--accent); background:color-mix(in srgb,var(--accent) 10%,transparent); text-decoration:none; }

.events-page button:focus-visible,
.events-page a:focus-visible,
.events-page input:focus-visible,
.events-page select:focus-visible {
  outline: 2px solid var(--accent, #254e7a);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .events-page *,
  .events-page *::before,
  .events-page *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}

.event-material-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.event-material-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 6px;
  border: 1px solid var(--accent, #254e7a);
  color: var(--accent, #254e7a);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.hep-aggregators-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: 14px 0 18px;
  padding: 12px 16px;
  border: 1px solid var(--line, rgba(24, 34, 48, 0.14));
  border-radius: 12px;
  background: var(--surface, #fff);
}

.hep-aggregators-label {
  font-size: 12.5px;
  color: var(--muted);
}

.hep-aggregators-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.hep-aggregator-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--line, rgba(24, 34, 48, 0.16));
  color: var(--accent, #254e7a);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.hep-aggregator-pill:hover {
  border-color: var(--accent, #254e7a);
  background: var(--raised, rgba(37, 78, 122, 0.08));
}
</style>