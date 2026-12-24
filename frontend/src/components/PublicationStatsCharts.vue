<script setup>
import { computed } from 'vue'
import { publicationCategoryLabelsEn } from '../content/publicI18n'
import { usePublicLocale } from '../composables/usePublicLocale'
import { extractJournalCounts } from '../utils/publications'

const props = defineProps({
  publications: { type: Array, required: true },
  categories: { type: Array, required: true },
  selectedYear: { type: [String, Number], default: 'all' },
  selectedCategory: { type: String, default: 'all' },
  activeQuery: { type: String, default: '' },
})

const emit = defineEmits(['select-year', 'select-category', 'select-journal'])
const { isEn, t } = usePublicLocale()

const yearlyStats = computed(() => {
  const map = new Map()
  for (const paper of props.publications) {
    const yr = String(paper.year || '')
    if (!yr) continue
    if (!map.has(yr)) map.set(yr, { year: yr, published: 0, preprint: 0, total: 0 })
    const row = map.get(yr)
    if (paper.status === 'published') row.published += 1
    else row.preprint += 1
    row.total += 1
  }
  return [...map.values()].sort((a, b) => Number(a.year) - Number(b.year))
})

const maxYearTotal = computed(() => Math.max(1, ...yearlyStats.value.map(item => item.total)))

const categoryStats = computed(() => {
  const counts = new Map()
  for (const paper of props.publications) {
    counts.set(paper.category, (counts.get(paper.category) || 0) + 1)
  }
  return props.categories.map(cat => ({
    id: cat.id,
    label: isEn.value ? (publicationCategoryLabelsEn[cat.id] || cat.label) : cat.label,
    count: counts.get(cat.id) || 0,
  })).sort((a, b) => b.count - a.count)
})

const maxCategoryCount = computed(() => Math.max(1, ...categoryStats.value.map(item => item.count)))

function toggleYear(year) {
  const next = String(props.selectedYear) === String(year) ? 'all' : year
  emit('select-year', next)
}

function toggleCategory(categoryId) {
  const next = props.selectedCategory === categoryId ? 'all' : categoryId
  emit('select-category', next)
}

const topJournals = computed(() => extractJournalCounts(props.publications, 8))

function isJournalActive(journalName) {
  return String(props.activeQuery || '').trim().toLowerCase() === journalName.toLowerCase()
}

function toggleJournal(journalName) {
  emit('select-journal', isJournalActive(journalName) ? '' : journalName)
}
</script>

<template>
  <section class="pub-charts" :aria-label="isEn ? 'Publication statistics' : '论文统计分布'">
    <div class="chart-card">
      <div class="chart-head">
        <div>
          <span class="chart-eyebrow">BY YEAR</span>
          <h2>{{ isEn ? 'Annual Output (Published vs. Preprint)' : '按年份分布（期刊发表 vs 预印本）' }}</h2>
        </div>
        <div class="chart-legend" aria-hidden="true">
          <span class="legend-item"><i class="swatch published"></i>{{ isEn ? 'Published' : '已发表' }}</span>
          <span class="legend-item"><i class="swatch preprint"></i>{{ isEn ? 'Preprint' : '预印本' }}</span>
        </div>
      </div>

      <div class="year-bars" role="group" :aria-label="isEn ? 'Filter publications by year' : '按年份筛选论文'">
        <button
          v-for="item in yearlyStats"
          :key="item.year"
          type="button"
          class="year-col"
          :class="{ 'is-selected': String(selectedYear) === String(item.year) }"
          :aria-pressed="String(selectedYear) === String(item.year)"
          :aria-label="isEn
            ? `${item.year}: ${item.total} papers (${item.published} published, ${item.preprint} preprint)`
            : `${item.year} 年：共 ${item.total} 篇（已发表 ${item.published} 篇，预印本 ${item.preprint} 篇）`"
          @click="toggleYear(item.year)"
        >
          <span class="bar-count">{{ item.total }}</span>
          <span class="bar-track" aria-hidden="true">
            <svg class="bar-svg" viewBox="0 0 36 100" preserveAspectRatio="none" aria-hidden="true">
              <rect
                v-if="item.preprint > 0"
                x="4"
                :y="100 - Math.round((item.total / maxYearTotal) * 92)"
                width="28"
                :height="Math.max(4, Math.round((item.preprint / maxYearTotal) * 92))"
                rx="4"
                class="svg-bar-preprint"
              />
              <rect
                v-if="item.published > 0"
                x="4"
                :y="100 - Math.round((item.published / maxYearTotal) * 92)"
                width="28"
                :height="Math.max(4, Math.round((item.published / maxYearTotal) * 92))"
                rx="4"
                class="svg-bar-published"
              />
            </svg>
          </span>
          <span class="bar-year">{{ item.year }}</span>
        </button>
      </div>
      <p class="chart-hint">{{ isEn ? 'Click a year bar to filter the list below (click again to clear).' : '点击年份柱条可联动筛选下方列表，再次点击取消。' }}</p>
    </div>

    <div class="chart-card">
      <div class="chart-head">
        <div>
          <span class="chart-eyebrow">BY TOPIC</span>
          <h2>{{ isEn ? 'Distribution by Research Area' : '按研究方向分布' }}</h2>
        </div>
        <span class="chart-total-badge">{{ publications.length }} {{ isEn ? 'verified' : '篇已核验' }}</span>
      </div>

      <div class="category-bars" role="group" :aria-label="isEn ? 'Filter publications by research area' : '按研究方向筛选论文'">
        <button
          v-for="item in categoryStats"
          :key="item.id"
          type="button"
          class="cat-row"
          :class="{ 'is-selected': selectedCategory === item.id }"
          :aria-pressed="selectedCategory === item.id"
          @click="toggleCategory(item.id)"
        >
          <span class="cat-label">{{ item.label }}</span>
          <span class="cat-track" aria-hidden="true">
            <span class="cat-fill" :style="{ width: `${Math.max(8, Math.round((item.count / maxCategoryCount) * 100))}%` }"></span>
          </span>
          <span class="cat-count">{{ item.count }}</span>
        </button>
      </div>
      <p class="chart-hint">{{ isEn ? 'Click a research area to filter publications.' : '点击研究方向条可一键筛选对应论文。' }}</p>
    </div>

    <div v-if="topJournals.length" class="chart-card journal-strip-card">
      <div class="chart-head">
        <div>
          <span class="chart-eyebrow">TOP JOURNALS</span>
          <h2>{{ t('publicationsPage.topJournals') }}</h2>
        </div>
        <p class="chart-hint">{{ t('publicationsPage.topJournalsHint') }}</p>
      </div>
      <div class="journal-pills" role="group" :aria-label="isEn ? 'Filter publications by journal' : '按期刊筛选论文'">
        <button
          v-for="item in topJournals"
          :key="item.journal"
          type="button"
          class="journal-pill"
          :class="{ 'is-selected': isJournalActive(item.journal) }"
          :aria-pressed="isJournalActive(item.journal)"
          @click="toggleJournal(item.journal)"
        >
          <span>{{ item.journal }}</span>
          <strong>{{ item.count }}</strong>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pub-charts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.chart-card {
  padding: 18px 20px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  border-radius: 16px;
  background: var(--surface, #ffffff);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.chart-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.chart-eyebrow {
  display: block;
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  letter-spacing: 0.14em;
  color: var(--accent, #245787);
  margin-bottom: 4px;
}

.chart-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.chart-legend {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--muted);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 3px;
}

.swatch.published {
  background: var(--accent, #245787);
}

.swatch.preprint {
  background: color-mix(in srgb, var(--accent, #245787) 34%, var(--line, #94a3b8));
}

.chart-total-badge {
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-family: var(--font-mono, monospace);
  color: var(--accent, #245787);
  background: color-mix(in srgb, var(--accent, #245787) 10%, transparent);
}

.year-bars {
  display: flex;
  align-items: flex-end;
  justify-content: flex-start;
  gap: 4px;
  min-height: 136px;
  padding: 6px 2px 4px;
  overflow-x: auto;
  scrollbar-width: thin;
}

.year-col {
  flex: 1 0 34px;
  max-width: 48px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 5px 2px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--text);
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.year-col:hover,
.year-col.is-selected {
  border-color: var(--accent, #245787);
  background: color-mix(in srgb, var(--accent, #245787) 8%, transparent);
}

.bar-count {
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  font-weight: 600;
  color: var(--text);
}

.bar-track {
  width: 20px;
  height: 84px;
  display: block;
}

.bar-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.svg-bar-published {
  fill: var(--accent, #245787);
}

.svg-bar-preprint {
  fill: color-mix(in srgb, var(--accent, #245787) 36%, var(--line, #94a3b8));
}

.bar-year {
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  color: var(--muted);
}

.category-bars {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cat-row {
  display: grid;
  grid-template-columns: minmax(110px, 160px) 1fr 28px;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px 8px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.cat-row:hover,
.cat-row.is-selected {
  border-color: var(--accent, #245787);
  background: color-mix(in srgb, var(--accent, #245787) 8%, transparent);
}

.cat-label {
  font-size: 13px;
  color: var(--soft, var(--text));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cat-track {
  height: 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--line, #cbd5e1) 45%, transparent);
  overflow: hidden;
}

.cat-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--accent, #245787);
  transition: width 0.24s ease;
}

.cat-count {
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  font-weight: 600;
  text-align: right;
  color: var(--text);
}

.chart-hint {
  margin: auto 0 0;
  font-size: 12px;
  color: var(--muted);
}

@media (max-width: 780px) {
  .pub-charts {
    grid-template-columns: 1fr;
  }
}

.journal-strip-card {
  grid-column: 1 / -1;
}

.journal-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.journal-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  background: var(--surface-alt, rgba(41, 65, 93, 0.04));
  color: var(--text);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease;
}

.journal-pill strong {
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  color: var(--accent, #245787);
}

.journal-pill:hover,
.journal-pill.is-selected {
  border-color: var(--accent, #245787);
  background: var(--accent, #245787);
  color: #fff;
}

.journal-pill:hover strong,
.journal-pill.is-selected strong {
  color: #fff;
}

.year-col:focus-visible,
.cat-row:focus-visible,
.journal-pill:focus-visible {
  outline: 2px solid var(--accent, #245787);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .year-col,
  .cat-row,
  .cat-fill,
  .journal-pill {
    transition: none;
  }
}

@media print {
  .pub-charts {
    gap: 10px;
  }
  .chart-card {
    break-inside: avoid;
    page-break-inside: avoid;
    box-shadow: none;
  }
  .chart-hint {
    display: none;
  }
}
</style>
