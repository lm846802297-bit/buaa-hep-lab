<script setup>
import { paperLabel, paperSource, paperRead, paperReadLabel, paperAlphaXivUrl } from '../utils/papers'
import { renderLatex } from '../utils/latex'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import LiteratureNavStrip from '../components/LiteratureNavStrip.vue'
import { buildSeminarScheduleQuery } from '../utils/seminarHandoff'
import FavoriteButton from '../components/FavoriteButton.vue'
import LoadingState from '../components/LoadingState.vue'
import AttachmentLink from '../components/AttachmentLink.vue'
import { useFavorites } from '../composables/favorites'
import { resourceApi } from '../api/client'
import WaveInput from '../components/WaveInput.vue'
import SlidingSegmented from '../components/SlidingSegmented.vue'
import { compareTitle } from '../utils/titleSort'
import { libraryPaperBibtex, libraryPaperLatexEu } from '../utils/libraryExport'
import { favoritesBibtex, favoritesCsv, favoritesLatexEu, favoritesMarkdown, favoritesPaperItems, favoritesRis } from '../utils/favoritesExport'

const router = useRouter()
const { entries, error, load } = useFavorites()
const query = ref(''), kind = ref('all'), loading = ref(true)
const customCategories = ref([])

function normalizeUrl(url) {
  if (!url) return ''
  url = url.trim()
  if (url.startsWith('/') || /^https?:\/\//i.test(url)) {
    return url
  }
  return 'https://' + url
}

function getResourceLinks(item) {
  if (!item) return []
  if (item.category === '网站') {
    let siteUrl = item.download_url || item.tutorial_url || item.github_url || ''
    if (!siteUrl && item.title && (item.title.includes('http://') || item.title.includes('https://') || item.title.includes('.org') || item.title.includes('.com') || item.title.includes('.cn') || item.title.includes('.net') || item.title.includes('.edu'))) {
      siteUrl = item.title
    }
    const finalUrl = normalizeUrl(siteUrl)
    return finalUrl ? [{ url: finalUrl, label: '跳转' }] : []
  }
  return [
    { url: item.tutorial_url, label: '讲义' },
    { url: item.exercise_url, label: '习题' },
    { url: item.github_url, label: '代码' },
    { url: item.download_url, label: '下载' }
  ].filter(link => Boolean(link.url && link.url !== '#'))
}

const categoryOptions = computed(() => {
  const standard = [
    { id: 'all', name: '全部' },
    { id: 'paper', name: '文献' },
    { id: '教材', name: '教材' },
    { id: '工具', name: '工具' },
    { id: '网站', name: '网站' },
  ]
  const baseIds = new Set(['all', 'paper', '教材', '工具', '网站'])
  const extras = new Set()
  customCategories.value.forEach(cat => {
    if (cat && !baseIds.has(cat)) extras.add(cat)
  })
  const list = Array.isArray(entries.value) ? entries.value : []
  list.forEach(e => {
    if (e.kind === 'book' && e.item?.category && !baseIds.has(e.item.category)) {
      extras.add(e.item.category)
    }
  })
  const dynamicList = Array.from(extras).map(cat => ({ id: cat, name: cat }))
  return [...standard, ...dynamicList]
})

const shown = computed(() => {
  const list = Array.isArray(entries.value) ? entries.value : []
  const filtered = list.filter(e => {
    if (kind.value !== 'all') {
      if (kind.value === 'paper') {
        if (e.kind !== 'paper') return false
      } else {
        if (e.kind !== 'book' || (e.item?.category || '教材') !== kind.value) return false
      }
    }
    const q = query.value.trim().toLowerCase()
    if (!q) return true
    const authors = Array.isArray(e.item?.authors) ? e.item.authors.join(' ') : (e.item?.authors || '')
    return `${e.item?.title || ''} ${authors} ${e.item?.arxiv_id || ''} ${e.item?.category || ''}`.toLowerCase().includes(q)
  })

  // 按标题首字母/首字排序
  return [...filtered].sort((a, b) => compareTitle(a.item?.title, b.item?.title))
})

async function refresh() {
  loading.value = true
  try {
    await Promise.all([
      load(true),
      resourceApi.getCategories().then(res => {
        if (Array.isArray(res)) customCategories.value = res.map(c => typeof c === 'string' ? c : c.name)
      }).catch(() => {})
    ])
  } catch {} finally {
    loading.value = false
  }
}

const exportNotice = ref('')
const copiedPaperTarget = ref('')
const copiedLatexTarget = ref('')
let exportNoticeTimer = null
let copiedPaperTimer = null
let copiedLatexTimer = null

const shownPaperCount = computed(() => favoritesPaperItems(shown.value).length)

function setExportNotice(msg) {
  exportNotice.value = msg
  if (exportNoticeTimer) clearTimeout(exportNoticeTimer)
  exportNoticeTimer = setTimeout(() => {
    exportNotice.value = ''
    exportNoticeTimer = null
  }, 1800)
}

function downloadTextFile(filename, content, mimeType) {
  if (!content) return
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

function handleDownloadBibtex() {
  const text = favoritesBibtex(shown.value)
  if (!text) return
  downloadTextFile('buaa-hep-favorites.bib', text, 'application/x-bibtex;charset=utf-8')
  setExportNotice(`已导出 ${shownPaperCount.value} 篇文献 BibTeX`)
}

function handleDownloadLatexEu() {
  const text = favoritesLatexEu(shown.value)
  if (!text) return
  downloadTextFile('buaa-hep-favorites-eu.tex', text, 'application/x-tex;charset=utf-8')
  setExportNotice(`已导出 ${shownPaperCount.value} 篇文献 INSPIRE LaTeX (EU)`)
}

function handleDownloadRis() {
  const text = favoritesRis(shown.value)
  if (!text) return
  downloadTextFile('buaa-hep-favorites.ris', text, 'application/x-research-info-systems;charset=utf-8')
  setExportNotice(`已导出 ${shownPaperCount.value} 篇文献 RIS`)
}

function handleDownloadCsv() {
  const text = favoritesCsv(shown.value)
  if (!text) return
  downloadTextFile('buaa-hep-favorites.csv', `\uFEFF${text}`, 'text/csv;charset=utf-8')
  setExportNotice(`已导出 ${shown.value.length} 项收藏 CSV`)
}

async function handleCopyMarkdown() {
  const text = favoritesMarkdown(shown.value)
  if (!text) return
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    }
    setExportNotice(`已复制 ${shown.value.length} 项 Markdown 清单`)
  } catch {
    setExportNotice('复制失败，请检查剪贴板权限')
  }
}

async function handleCopyPaperBibtex(entry) {
  const bib = libraryPaperBibtex(entry?.item)
  if (!bib) return
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(bib)
    }
    copiedPaperTarget.value = String(entry.target || '')
    if (copiedPaperTimer) clearTimeout(copiedPaperTimer)
    copiedPaperTimer = setTimeout(() => {
      copiedPaperTarget.value = ''
      copiedPaperTimer = null
    }, 1800)
  } catch {
    setExportNotice('复制 BibTeX 失败')
  }
}

async function handleCopyPaperLatexEu(entry) {
  const tex = libraryPaperLatexEu(entry?.item)
  if (!tex) return
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(tex)
    }
    copiedLatexTarget.value = String(entry.target || '')
    if (copiedLatexTimer) clearTimeout(copiedLatexTimer)
    copiedLatexTimer = setTimeout(() => {
      copiedLatexTarget.value = ''
      copiedLatexTimer = null
    }, 1800)
  } catch {
    setExportNotice('复制 LaTeX 失败')
  }
}

function handleScheduleFavoriteForSeminar(entry) {
  const q = buildSeminarScheduleQuery({ ...(entry?.item || {}), target: entry?.target })
  if (!q) {
    setExportNotice('该文献缺少有效 arXiv 编号')
    return
  }
  router.push({ path: '/seminars', query: q })
}

onMounted(refresh)
onBeforeUnmount(() => {
  if (exportNoticeTimer) clearTimeout(exportNoticeTimer)
  if (copiedPaperTimer) clearTimeout(copiedPaperTimer)
  if (copiedLatexTimer) clearTimeout(copiedLatexTimer)
})
const date = value => new Date(`${value}Z`).toLocaleDateString('zh-CN')
</script>

<template>
  <div class="personal-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">PERSONAL COLLECTION</p>
        <h1>我的收藏</h1>
      </div>
    </header>

    <LiteratureNavStrip />

    <div class="collection-tools">
      <SlidingSegmented class="segmented category-segmented" aria-label="收藏分类">
        <button type="button" 
          v-for="option in categoryOptions" 
          :key="option.id" 
          :class="{ active: kind === option.id }" 
          :aria-pressed="kind === option.id" 
          @click="kind = option.id"
        >
          {{ option.name }}
        </button>
      </SlidingSegmented>
      <WaveInput 
        id="favorites-query"
        v-model="query" 
        type="search" 
        label="搜索标题、作者或编号…" 
        wrapper-class="favorites-wave-box"
        clearable
        @clear="query = ''"
      />
    </div>

    <LoadingState v-if="loading" message="正在读取收藏" />
    <div v-else-if="error" class="error-banner">{{ error }} <button type="button" class="button secondary" @click="refresh">重试</button></div>
    <template v-else>
      <div class="favorites-toolbar">
        <p class="muted">{{ shown.length }} 项收藏 · 仅自己可见<span v-if="exportNotice" class="export-status" role="status" aria-live="polite"> · {{ exportNotice }}</span></p>
        <div v-if="shown.length" class="favorite-actions">
          <button v-if="shownPaperCount" type="button" class="button small secondary" @click="handleDownloadBibtex">导出 BibTeX ({{ shownPaperCount }})</button>
          <button v-if="shownPaperCount" type="button" class="button small secondary" @click="handleDownloadLatexEu">导出 .tex</button>
          <button v-if="shownPaperCount" type="button" class="button small secondary" @click="handleDownloadRis">导出 RIS</button>
          <button type="button" class="button small secondary" @click="handleDownloadCsv">导出 CSV</button>
          <button type="button" class="button small secondary" @click="handleCopyMarkdown">复制 Markdown</button>
        </div>
      </div>
      <div v-if="!shown.length" class="panel collection-empty">
        <h2>{{ (entries?.length || 0) ? '该分类下没有匹配的收藏' : '收藏从一颗星开始' }}</h2>
        <p>在文献或资料库卡片右上角点击星号，即可保存到这里。</p>
        <div class="empty-actions">
          <router-link class="button secondary" to="/arxiv">浏览文献推荐</router-link>
          <router-link class="button secondary" to="/resources">浏览资料整合</router-link>
        </div>
      </div>
      <div class="collection-grid">
        <article v-for="entry in shown" :key="`${entry.kind}:${entry.target}`" class="panel collection-card">
          <FavoriteButton :kind="entry.kind" :target="entry.target" class="card-star" />
          <div class="collection-meta">
            <span :class="['badge', entry.kind === 'paper' ? 'cyan' : 'amber']">
              {{ entry.kind === 'paper' ? '文献' : (entry.item?.category || '资料') }}
            </span>
            <span>{{ entry.item?.primary_category || (entry.kind === 'paper' ? 'arXiv' : '') }}</span>
          </div>
          <h2 v-html="renderLatex(entry.item?.title)"></h2>
          <p class="muted">{{ Array.isArray(entry.item?.authors) ? entry.item.authors.join(' · ') : entry.item?.authors }}</p>
          <p class="collection-description" v-html="renderLatex(entry.item?.abstract || entry.item?.description || '暂无简介')"></p>
          <div class="collection-links" v-if="entry.kind === 'paper'">
            <a class="button small secondary" :href="paperRead(entry.item)" target="_blank" rel="noopener noreferrer">{{ paperReadLabel(entry.item) }}</a>
            <a v-if="paperAlphaXivUrl(entry.item)" class="button small secondary" :href="paperAlphaXivUrl(entry.item)" target="_blank" rel="noopener noreferrer" title="在 alphaXiv 打开精读与公开讨论">alphaXiv ↗</a>
            <button type="button" class="button small secondary" @click="handleCopyPaperBibtex(entry)">{{ copiedPaperTarget === String(entry.target || '') ? '已复制 BibTeX' : '复制 BibTeX' }}</button>
            <button type="button" class="button small secondary" @click="handleCopyPaperLatexEu(entry)">{{ copiedLatexTarget === String(entry.target || '') ? '已复制 LaTeX' : '复制 LaTeX' }}</button>
            <button v-if="entry.item?.arxiv_id || entry.target" type="button" class="button small secondary schedule-seminar-btn" @click="handleScheduleFavoriteForSeminar(entry)">安排组会分享</button>
            <a :href="paperSource(entry.item)" target="_blank" rel="noopener noreferrer">{{ paperLabel(entry.item) }}</a>
          </div>
          <div class="collection-links" v-else>
            <AttachmentLink
              v-for="(link, idx) in getResourceLinks(entry.item)"
              :key="idx"
              :url="link.url"
              :label="link.label"
            />
            <router-link to="/resources">查看资料详情 →</router-link>
          </div>
          <small class="muted">收藏于 {{ date(entry.saved_at) }}</small>
        </article>
      </div>
    </template>
  </div>
</template>

<style scoped>
.collection-tools {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  margin: 12px 0 20px;
}

.collection-tools :deep(.favorites-wave-box) {
  margin: 12px 0 2px !important;
  flex: 0 1 340px;
  min-width: 240px;
  max-width: 380px;
}

.collection-tools :deep(.favorites-wave-box input) {
  width: 100% !important;
  max-width: none !important;
  box-sizing: border-box;
}

.category-segmented {
  overflow-x: auto;
  overflow-y: hidden;
  max-width: 100%;
  padding-bottom: 2px;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.category-segmented::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}
.favorites-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.favorites-toolbar p {
  margin: 0;
}

.favorite-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.export-status {
  color: var(--accent, #254e7a);
  font-weight: 500;
}

.empty-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-top: 14px;
}

@media (max-width: 768px) {
  .collection-tools,
  :deep(.collection-tools) {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: stretch;
    margin: 8px 0 16px;
  }
  .category-segmented {
    width: 100%;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
    flex-wrap: nowrap;
  }
  .category-segmented::-webkit-scrollbar {
    display: none;
  }
  .category-segmented button {
    flex-shrink: 0;
    white-space: nowrap;
  }
  .collection-tools :deep(.favorites-wave-box) {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    margin: 16px 0 4px !important;
  }
  .collection-tools :deep(.favorites-wave-box input) {
    width: 100% !important;
    max-width: none !important;
  }
  .empty-actions {
    flex-direction: column;
    gap: 8px;
  }
}


button:focus-visible,
a:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--accent, #254e7a);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

@media print {
  .favorites-toolbar,
  .favorite-actions,
  button {
    display: none !important;
  }
}
</style>
