<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PublicPageChrome from '../components/PublicPageChrome.vue'
import { directions, publicContentIndexCheckedAt, publicPeople, publications } from '../content/lab'
import { publicBrandIdentity } from '../content/brandIdentity'
import { directionTranslationsEn, peopleTranslationsEn } from '../content/publicI18n'
import { researchTopicBenchmarks } from '../content/researchTopicBenchmarks'
import { usePublicLocale } from '../composables/usePublicLocale'
import { publicationReviewStatus } from '../utils/publicationReview'
import { syncPublicHeadMeta } from '../utils/publicHeadMeta'

const { isEn, locale, t } = usePublicLocale()

function safeHttpsUrl(url) {
  const s = String(url || '').trim()
  return /^https:\/\//i.test(s) ? s : ''
}

const people = computed(() => publicPeople
  .filter(person => person.visibility === 'public')
  .map(person => {
    const en = isEn.value ? peopleTranslationsEn[person.id] : null
    if (!en) return person
    return {
      ...person,
      groupRole: en.groupRole || person.groupRole,
      institution: en.institution || person.institution,
      title: en.title || person.title,
      field: en.field || person.field,
      intro: en.intro || person.intro,
      topics: en.topics || person.topics,
    }
  }))

const inquirySteps = computed(() => t('peoplePage.inquirySteps') || [])
const copiedOrcid = ref('')
let copiedOrcidTimer = null

async function copyOrcid(orcid) {
  if (!orcid || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(String(orcid))
    copiedOrcid.value = String(orcid)
    if (copiedOrcidTimer) clearTimeout(copiedOrcidTimer)
    copiedOrcidTimer = setTimeout(() => { copiedOrcid.value = '' }, 2200)
  } catch {
    copiedOrcid.value = ''
  }
}
const reviewStatus = person => publicationReviewStatus(person.last_verified_at, undefined, undefined, locale.value)
function mentorPaperCount(person) {
  const key = String(person.english || '').trim().toLowerCase()
  if (!key) return 0
  return publications.filter(pub => (pub.authors || []).some(a => String(a).toLowerCase().includes(key))).length
}

function mentorPublicationsLink(person) {
  const key = String(person.english || '').trim().toLowerCase()
  if (key.includes('xiao-ping wang')) return '/publications?author=xpwang'
  if (key.includes('jia liu')) return '/publications?author=jialiu'
  return `/publications?q=${encodeURIComponent(person.english || '')}`
}

const totalPaperCount = publications.length
const publishedPaperCount = publications.filter(p => p.status === 'published').length
const featuredPaperCount = publications.filter(p => p.featured).length
const sortedYears = [...new Set(publications.map(p => Number(p.year)).filter(Number.isFinite))].sort((a, b) => a - b)
const yearSpanLabel = sortedYears.length ? `${sortedYears[0]}–${sortedYears[sortedYears.length - 1]}` : '—'

const directionFootprints = computed(() => directions.map(dir => {
  const en = directionTranslationsEn[dir.id] || {}
  const bench = researchTopicBenchmarks[dir.id] || {}
  const count = publications.filter(pub => (pub.categories || []).includes(dir.id)).length
  return {
    id: dir.id,
    number: dir.number,
    symbol: dir.symbol,
    title: isEn.value ? (en.title || dir.title) : dir.title,
    count,
    topicTo: `/research/${dir.id}`,
    papersTo: `/publications?category=${dir.id}`,
    guideTo: `/guide?track=${bench.guideTrackId || 'dm-direct-detection'}`,
  }
}))

function updateTitle() {
  if (typeof document === 'undefined') return
  const brand = isEn.value ? t('brand.name') : publicBrandIdentity.name
  syncPublicHeadMeta({
    path: '/people',
    title: `${t('peoplePage.pageTitle')} | ${brand}`,
    description: t('peoplePage.intro'),
    locale: locale.value,
  })
}

onMounted(updateTitle)
onBeforeUnmount(() => {
  if (copiedOrcidTimer) clearTimeout(copiedOrcidTimer)
})
watch(locale, updateTitle)
</script>

<template>
  <main class="people-page">
    <PublicPageChrome active="people" />

    <nav class="breadcrumb" :aria-label="isEn ? 'Breadcrumb' : '面包屑'">
      <router-link to="/">{{ isEn ? t('brand.name') : publicBrandIdentity.name }}</router-link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ t('peoplePage.heading') }}</span>
    </nav>

    <header class="page-hero">
      <p class="eyebrow">{{ t('peoplePage.eyebrow') }}</p>
      <h1 id="main-heading" tabindex="-1">{{ t('peoplePage.heading') }}</h1>
      <p>{{ t('peoplePage.intro') }}</p>
      <p class="review-note">{{ t('peoplePage.checkedPrefix') }}{{ publicContentIndexCheckedAt }}</p>
    </header>

    <section class="people-grid" :aria-label="isEn ? 'Verified public profiles' : '已确认公开的人员资料'">
      <article v-for="person in people" :key="person.id" class="person-card">
        <p class="person-role">{{ person.groupRole }}</p>
        <h2>{{ person.name }} <span>{{ person.english }}</span></h2>
        <p class="person-title">{{ person.title }} · {{ person.institution }}</p>
        <p class="person-field">{{ person.field }}</p>
        <p class="person-intro">{{ person.intro }}</p>
        <ul class="topic-list"><li v-for="topic in person.topics" :key="topic">{{ topic }}</li></ul>
        <p class="person-review" :class="{ 'is-stale': reviewStatus(person).status !== 'current' }">{{ reviewStatus(person).label }}</p>
        <div class="person-links">
          <a class="source-link" :href="person.source_url" target="_blank" rel="noopener noreferrer">{{ t('peoplePage.officialHomepage') }} ↗</a>
          <a v-if="person.inspire_url" class="source-link academic-id-link" :href="person.inspire_url" target="_blank" rel="noopener noreferrer">{{ t('peoplePage.inspireProfile') }} ↗</a>
          <a v-if="person.orcid" class="source-link academic-id-link" :href="`https://orcid.org/${person.orcid}`" target="_blank" rel="noopener noreferrer" :aria-label="`${t('peoplePage.orcidProfile')} ${person.orcid}`">ORCID: {{ person.orcid }} ↗</a>
          <button
            v-if="person.orcid"
            type="button"
            class="copy-orcid-btn"
            :aria-label="isEn ? `Copy ORCID ${person.orcid}` : `复制 ORCID ${person.orcid}`"
            aria-live="polite"
            @click="copyOrcid(person.orcid)"
          >
            {{ copiedOrcid === person.orcid ? (isEn ? 'Copied ORCID' : '已复制 ORCID') : (isEn ? 'Copy ORCID' : '复制 ORCID') }}
          </button>
          <a v-if="safeHttpsUrl(person.scholar_url)" class="source-link academic-id-link" :href="safeHttpsUrl(person.scholar_url)" target="_blank" rel="noopener noreferrer">{{ t('peoplePage.scholarProfile') }} ↗</a>
          <a v-if="safeHttpsUrl(person.github_url)" class="source-link academic-id-link" :href="safeHttpsUrl(person.github_url)" target="_blank" rel="noopener noreferrer">{{ t('peoplePage.githubProfile') }} ↗</a>
          <a v-if="safeHttpsUrl(person.cv_url)" class="source-link academic-id-link" :href="safeHttpsUrl(person.cv_url)" target="_blank" rel="noopener noreferrer">{{ t('peoplePage.cvLink') }} ↗</a>
                    <router-link v-if="mentorPaperCount(person) > 0" class="source-link academic-id-link" :to="mentorPublicationsLink(person)">
            {{ isEn ? `Verified Papers (${mentorPaperCount(person)})` : `全部核验论文 (${mentorPaperCount(person)})` }} →
          </router-link>
        </div>
      </article>
    </section>

    <section class="group-footprint" aria-labelledby="footprint-heading">
      <p class="eyebrow">{{ t('peoplePage.footprintEyebrow') }}</p>
      <h2 id="footprint-heading">{{ t('peoplePage.footprintHeading') }}</h2>
      <p class="footprint-intro">{{ t('peoplePage.footprintIntro') }}</p>

      <dl class="footprint-metrics">
        <div class="footprint-metric">
          <dt>{{ t('peoplePage.statTotal') }}</dt>
          <dd>{{ totalPaperCount }}</dd>
        </div>
        <div class="footprint-metric">
          <dt>{{ t('peoplePage.statPublished') }}</dt>
          <dd>{{ publishedPaperCount }}</dd>
        </div>
        <div class="footprint-metric">
          <dt>{{ t('peoplePage.statFeatured') }}</dt>
          <dd>{{ featuredPaperCount }}</dd>
        </div>
        <div class="footprint-metric">
          <dt>{{ t('peoplePage.statSpan') }}</dt>
          <dd>{{ yearSpanLabel }}</dd>
        </div>
      </dl>

      <div class="footprint-directions">
        <article v-for="item in directionFootprints" :key="item.id" class="footprint-dir-card">
          <div class="footprint-dir-head">
            <span class="footprint-dir-code">{{ item.number }} · {{ item.symbol }}</span>
            <span class="footprint-dir-count">{{ item.count }} {{ t('peoplePage.dirPapersSuffix') }}</span>
          </div>
          <h3>{{ item.title }}</h3>
          <div class="footprint-dir-links">
            <router-link :to="item.topicTo">{{ t('peoplePage.dirTopicCta') }} →</router-link>
            <router-link :to="item.papersTo">{{ t('peoplePage.dirPapersCta') }} →</router-link>
            <router-link :to="item.guideTo">{{ t('peoplePage.dirGuideCta') }} →</router-link>
          </div>
        </article>
      </div>
    </section>

    <section class="inquiry-section" aria-labelledby="inquiry-heading">
      <p class="eyebrow">{{ t('peoplePage.inquiryEyebrow') }}</p>
      <h2 id="inquiry-heading">{{ t('peoplePage.inquiryHeading') }}</h2>
      <p class="inquiry-intro">{{ t('peoplePage.inquiryIntro') }}</p>
      <ol class="inquiry-steps">
        <li v-for="(step, idx) in inquirySteps" :key="step.title">
          <span class="step-index">{{ String(idx + 1).padStart(2, '0') }}</span>
          <div>
            <h3>{{ step.title }}</h3>
            <p>{{ step.detail }}</p>
          </div>
        </li>
      </ol>
      <div class="inquiry-actions">
        <a href="/#research-guides" class="button primary">{{ t('peoplePage.browseGuides') }} <span aria-hidden="true">↗</span></a>
        <router-link to="/publications" class="button secondary">{{ t('peoplePage.browsePapers') }} <span aria-hidden="true">→</span></router-link>
      </div>
    </section>

    <aside class="directory-policy">
      <h2>{{ t('peoplePage.policyHeading') }}</h2>
      <p>{{ t('peoplePage.policyBody') }}</p>
      <h3 class="roster-taxonomy-heading">{{ t('peoplePage.rosterTaxonomyTitle') }}</h3>
      <p class="roster-taxonomy-body">{{ t('peoplePage.rosterTaxonomyBody') }}</p>
    </aside>

    <footer class="page-footer">
      <router-link to="/" class="button secondary">{{ t('nav.backHomeShort') }}</router-link>
    </footer>
  </main>
</template>

<style scoped>
.people-page { width:min(1080px,calc(100% - 48px)); margin:0 auto; padding:16px 0 80px; color:var(--text); }
.breadcrumb { display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-bottom:32px; color:var(--muted); font-size:13px; }.breadcrumb a { color:var(--accent); }
.page-hero { max-width:800px; padding:0 0 34px; border-bottom:1px solid var(--line); }.eyebrow { color:var(--accent); font-size:11px; letter-spacing:.14em; }.page-hero h1 { margin:14px 0 18px; font-family:var(--serif); font-size:clamp(34px,5vw,54px); font-weight:400; letter-spacing:-.035em; }.page-hero>p:not(.eyebrow) { max-width:740px; color:var(--soft); font-size:15px; line-height:1.9; }.page-hero .review-note { margin-top:14px; color:var(--muted); font-size:12px; }
.people-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px; padding-top:30px; }.person-card { min-width:0; padding:28px; border:1px solid var(--line); border-radius:16px; background:var(--surface); }.person-role { color:var(--accent); font-size:12px; letter-spacing:.04em; }.person-card h2 { margin:12px 0 8px; font-family:var(--serif); font-size:27px; font-weight:400; }.person-card h2 span { display:block; margin-top:4px; color:var(--muted); font-family:var(--font); font-size:14px; font-weight:400; }.person-title,.person-field { color:var(--muted); font-size:13px; line-height:1.7; }.person-field { margin-top:8px; color:var(--soft); }.person-intro { margin-top:18px; color:var(--soft); font-size:14px; line-height:1.9; }.topic-list { display:flex; flex-wrap:wrap; gap:7px; padding:0; margin:18px 0 0; list-style:none; }.topic-list li { padding:5px 9px; border:1px solid var(--line); border-radius:999px; color:var(--muted); font-size:11px; }.person-review { margin-top:20px; color:var(--muted); font-size:12px; }.person-review.is-stale { color:var(--warning); font-weight:600; }.source-link { display:inline-block; margin-top:12px; color:var(--accent); font-size:13px; }
.group-footprint { margin-top:34px; padding:30px; border:1px solid var(--line); border-radius:16px; background:var(--surface); }
.group-footprint h2 { margin:10px 0 12px; font-family:var(--serif); font-size:clamp(22px,3vw,30px); font-weight:400; }
.footprint-intro { max-width:740px; color:var(--soft); font-size:14px; line-height:1.85; }
.footprint-metrics { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; margin:20px 0 0; }
.footprint-metric { padding:14px 16px; border:1px solid var(--line); border-radius:12px; background:var(--panel); }
.footprint-metric dt { color:var(--muted); font-size:12px; }
.footprint-metric dd { margin:6px 0 0; font-family:var(--serif); font-size:26px; color:var(--text); }
.footprint-directions { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px; margin-top:18px; }
.footprint-dir-card { padding:16px; border:1px solid var(--line); border-radius:12px; background:var(--panel); display:flex; flex-direction:column; gap:10px; }
.footprint-dir-head { display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:12px; }
.footprint-dir-code { color:var(--accent); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; }
.footprint-dir-count { color:var(--muted); }
.footprint-dir-card h3 { margin:0; font-size:15px; font-weight:500; line-height:1.45; }
.footprint-dir-links { display:flex; flex-wrap:wrap; gap:8px 14px; font-size:12.5px; }
.footprint-dir-links a { color:var(--accent); text-decoration:none; }
.footprint-dir-links a:hover { text-decoration:underline; }
.inquiry-section { margin-top:42px; padding:32px; border:1px solid var(--line); border-radius:16px; background:var(--surface); }
.inquiry-section h2 { margin:10px 0 14px; font-family:var(--serif); font-size:clamp(24px,3vw,32px); font-weight:400; }
.inquiry-intro { max-width:740px; color:var(--soft); font-size:14px; line-height:1.85; }
.inquiry-steps { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; list-style:none; padding:0; margin:24px 0 0; }
.inquiry-steps li { display:flex; flex-direction:column; gap:10px; padding:18px; border:1px solid var(--line); border-radius:12px; background:var(--panel); }
.step-index { color:var(--accent); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:12px; letter-spacing:.08em; }
.inquiry-steps h3 { margin:0 0 6px; font-size:15px; font-weight:500; }
.inquiry-steps p { margin:0; color:var(--soft); font-size:13px; line-height:1.8; }
.inquiry-actions { display:flex; flex-wrap:wrap; gap:12px; margin-top:24px; }
.directory-policy { margin-top:34px; padding:22px 24px; border-left:3px solid var(--accent); background:var(--panel); }.directory-policy h2 { margin-bottom:8px; font-size:18px; font-weight:500; }.directory-policy p { color:var(--muted); font-size:13px; line-height:1.9; }.page-footer { padding-top:26px; }
@media(max-width:820px) { .inquiry-steps { grid-template-columns:1fr; } .footprint-metrics { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media(max-width:680px) { .people-page { width:calc(100% - 36px); padding-top:12px; }.breadcrumb { margin-bottom:24px; }.people-grid { grid-template-columns:1fr; gap:14px; }.person-card,.group-footprint,.inquiry-section { padding:22px; } }
.person-links { display:flex; flex-wrap:wrap; gap:10px 16px; align-items:center; margin-top:12px; }
.person-links .source-link { margin-top:0; }
.academic-id-link { font-size:12.5px; opacity:0.92; }
.copy-orcid-btn { padding:2px 9px; border:1px solid var(--line); border-radius:999px; background:transparent; color:var(--accent); font-size:11.5px; cursor:pointer; transition:border-color .16s ease, background-color .16s ease; }
.copy-orcid-btn:hover { border-color:var(--accent); background:color-mix(in srgb,var(--accent) 10%,transparent); }
@media print {
  .breadcrumb, .copy-orcid-btn, .inquiry-actions, .page-footer { display:none !important; }
  .people-page { width:100%; max-width:none; padding:0; color:#111; background:#fff; }
  .person-card, .inquiry-section { break-inside:avoid; background:#fff; border-color:#ccc; }
}

.people-page button:focus-visible,
.people-page a:focus-visible {
  outline: 2px solid var(--accent, #254e7a);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .people-page *,
  .people-page *::before,
  .people-page *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
</style>
