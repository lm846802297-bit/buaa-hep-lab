<script setup>
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import PublicPageChrome from '../components/PublicPageChrome.vue'
import { publicResources, publicContentIndexCheckedAt } from '../content/lab'
import { researchTopicResources } from '../content/researchTopicDetails'
import { syncPublicHeadMeta } from '../utils/publicHeadMeta'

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
      categoryLabel: isEn.value ? (en?.category || res.category) : res.category,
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
  const q = query.value.trim().toLowerCase()
  return mergedTools.value.filter(item => {
    if (categoryFilter.value !== 'all' && item.category !== categoryFilter.value) return false
    if (!q) return true
    return `${item.name} ${item.categoryLabel} ${item.description} ${item.url}`.toLowerCase().includes(q)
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

onMounted(() => {
  loadChecklistState()
  updateTitle()
})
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
      <h1>{{ t('toolsPage.heading') }}</h1>
      <p class="hero-lead">{{ t('toolsPage.intro') }}</p>
      <p class="checked-note">{{ t('toolsPage.checkedPrefix') }}{{ publicContentIndexCheckedAt }} · {{ t('toolsPage.disclaimer') }}</p>
    </header>

    <section class="tools-directory" :aria-label="t('toolsPage.directoryHeading')">
      <div class="section-head">
        <div>
          <p class="eyebrow">01 / CURATED HEP RESOURCES</p>
          <h2>{{ t('toolsPage.directoryHeading') }}</h2>
        </div>
        <span class="count-badge">{{ visibleTools.length }} / {{ mergedTools.length }}</span>
      </div>

      <div class="tools-controls">
        <label class="tool-search">
          <span class="sr-only">{{ t('toolsPage.searchPlaceholder') }}</span>
          <input
            v-model="query"
            type="search"
            :placeholder="t('toolsPage.searchPlaceholder')"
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

    <section class="checklist-section" :aria-label="t('toolsPage.checklistHeading')">
      <div class="section-head">
        <div>
          <p class="eyebrow">02 / REPRODUCIBILITY STANDARD</p>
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
      <router-link to="/" class="button secondary">{{ t('nav.backHomeShort') }}</router-link>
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
@media print {
  .breadcrumb, .tools-controls, .checklist-actions, .checklist-hint, .page-footer { display:none !important; }
  .tools-page { width:100%; max-width:none; padding:0; color:#111; background:#fff; }
  .tool-card, .checklist-item { break-inside:avoid; background:#fff; border-color:#ccc; }
}
</style>
