<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { routerKey } from 'vue-router'
import { usePublicLocale } from '../composables/usePublicLocale'
import { countPublicSearchByGroups, searchPublicCorpus, splitSearchHighlights } from '../utils/publicSearch'
import { trapDialogTabKey } from '../utils/focusTrap'
import { extractCommandArxivId, extractCommandDoi } from '../utils/commandPaletteResolver'

const { locale, t, searchModalOpen, openPublicSearch, closePublicSearch } = usePublicLocale()
const router = inject(routerKey, null)

const query = ref('')
const selectedScope = ref('all')
const activeIndex = ref(0)
const inputEl = ref(null)
const dialogEl = ref(null)
let previouslyFocused = null

const scopeCounts = computed(() => countPublicSearchByGroups(query.value, { locale: locale.value }))

const searchScopes = computed(() => {
  const en = locale.value === 'en'
  const byGroup = scopeCounts.value.byGroup
  const sumGroups = groups => groups.reduce((acc, g) => acc + (byGroup[g] || 0), 0)
  return [
    { id: 'all', label: en ? 'All' : '全部', groups: null, count: scopeCounts.value.total },
    { id: 'publication', label: en ? 'Papers' : '论文', groups: ['publication'], count: sumGroups(['publication']) },
    { id: 'direction', label: en ? 'Topics & Guides' : '方向与路线', groups: ['direction', 'guide', 'page'], count: sumGroups(['direction', 'guide', 'page']) },
    { id: 'event', label: en ? 'Events' : '学术活动', groups: ['event'], count: sumGroups(['event']) },
    { id: 'facility', label: en ? 'Facilities & Terms' : '装置与术语', groups: ['facility', 'glossary'], count: sumGroups(['facility', 'glossary']) },
    { id: 'resource', label: en ? 'Tools & People' : '工具与成员', groups: ['resource', 'person'], count: sumGroups(['resource', 'person']) },
  ]
})

const quickQueries = computed(() => (locale.value === 'en'
  ? ['Dark Matter', 'CEνNS', 'LLP', 'Axion', 'LISA', 'ICHEP', 'MadGraph']
  : ['暗物质', 'CEνNS', 'LLP', '轴子', '相变引力波', 'ICHEP', 'MadGraph']))

const activeScopeGroups = computed(
  () => searchScopes.value.find(scope => scope.id === selectedScope.value)?.groups || null,
)

const results = computed(() => searchPublicCorpus(query.value, {
  locale: locale.value,
  limit: 16,
  groups: activeScopeGroups.value,
}))

const detectedArxivId = computed(() => extractCommandArxivId(query.value))
const detectedDoi = computed(() => (detectedArxivId.value ? '' : extractCommandDoi(query.value)))
const trimmedQuery = computed(() => query.value.trim())

function openDetectedArxivInTools() {
  if (!detectedArxivId.value) return
  const target = {
    path: '/tools',
    query: { tab: 'arxiv', arxiv: detectedArxivId.value },
    hash: '#hep-calculator',
  }
  closePublicSearch()
  if (router?.push) {
    router.push(target)
  } else if (typeof window !== 'undefined') {
    window.location.assign(`/tools?tab=arxiv&arxiv=${encodeURIComponent(detectedArxivId.value)}#hep-calculator`)
  }
}

function applyQuickQuery(term) {
  query.value = term
  activeIndex.value = 0
  inputEl.value?.focus()
}

function selectScope(scopeId, focusInput = true) {
  selectedScope.value = scopeId
  activeIndex.value = 0
  if (focusInput) inputEl.value?.focus()
}

function clearQuery() {
  query.value = ''
  activeIndex.value = 0
  inputEl.value?.focus()
}

function onScopeTabKeydown(event, idx) {
  const scopes = searchScopes.value
  const map = {
    ArrowRight: (idx + 1) % scopes.length,
    ArrowLeft: (idx + scopes.length - 1) % scopes.length,
    Home: 0,
    End: scopes.length - 1,
  }
  const nextIdx = map[event.key]
  if (nextIdx === undefined) return
  event.preventDefault()
  selectScope(scopes[nextIdx].id, false)
  nextTick(() => {
    const tabs = dialogEl.value?.querySelectorAll('.search-scope-tab')
    tabs?.[nextIdx]?.focus?.()
  })
}

watch(searchModalOpen, async open => {
  if (open) {
    previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null
    activeIndex.value = 0
    await nextTick()
    inputEl.value?.focus()
  } else {
    query.value = ''
    selectedScope.value = 'all'
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus()
    }
    previouslyFocused = null
  }
})

watch(query, () => {
  activeIndex.value = 0
})

watch(results, list => {
  if (activeIndex.value >= list.length) activeIndex.value = 0
})

watch(activeIndex, async idx => {
  if (!searchModalOpen.value || !isBrowser) return
  await nextTick()
  const activeEl = dialogEl.value?.querySelectorAll('.public-search-item')?.[idx]
  activeEl?.scrollIntoView?.({ block: 'nearest' })
})

function groupLabel(group) {
  return t(`searchModal.groups.${group}`, group)
}

const copiedActionKey = ref('')
let copiedActionTimer = null

function markCopiedAction(key) {
  copiedActionKey.value = key
  if (copiedActionTimer) clearTimeout(copiedActionTimer)
  copiedActionTimer = setTimeout(() => {
    if (copiedActionKey.value === key) copiedActionKey.value = ''
    copiedActionTimer = null
  }, 2000)
}

function searchPaperAlphaXivUrl(paper) {
  const id = String(paper?.id || '').trim()
  return id ? `https://www.alphaxiv.org/abs/${encodeURIComponent(id)}` : ''
}

async function copySearchPaperCitation(paper, format) {
  if (!paper || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    const mod = await import('../utils/publications')
    const text = format === 'latex'
      ? mod.singlePublicationLatexEu(paper)
      : mod.singlePublicationBibtex(paper)
    await navigator.clipboard.writeText(text)
    markCopiedAction(`${format}:${paper.id}`)
  } catch {
    copiedActionKey.value = ''
  }
}

async function copyDetectedArxivStub(format) {
  const id = detectedArxivId.value
  if (!id || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    const { parseArxivInput } = await import('../utils/hepUnits')
    const parsed = parseArxivInput(id)
    if (!parsed) return
    const text = format === 'latex' ? parsed.inspireLatexStub : parsed.bibtexStub
    await navigator.clipboard.writeText(text)
    markCopiedAction(`resolver:${format}:${id}`)
  } catch {
    copiedActionKey.value = ''
  }
}

function safeExternalUrl(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return ''
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : ''
  } catch {
    return ''
  }
}

function safeInternalPath(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return ''
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) return ''
  return trimmed
}

function selectResult(item) {
  if (!item) return
  closePublicSearch()
  if (item.external) {
    const target = safeExternalUrl(item.to)
    if (target && typeof window !== 'undefined') window.open(target, '_blank', 'noopener,noreferrer')
    return
  }
  if (router) {
    router.push(item.to)
  } else if (typeof window !== 'undefined') {
    const targetPath = safeInternalPath(item.to)
    if (targetPath) window.location.href = targetPath
  }
}

function onGlobalKeydown(event) {
  if (!searchModalOpen.value) return
  if (event.key === 'Tab') {
    trapDialogTabKey(event, dialogEl.value)
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    closePublicSearch()
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (results.value.length) activeIndex.value = (activeIndex.value + 1) % results.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (results.value.length) activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length
  } else if (event.key === 'Enter' && results.value[activeIndex.value]) {
    const target = event.target
    const isInput = target === inputEl.value
    const isResultItem = Boolean(target?.classList?.contains('public-search-item'))
    if (isInput || isResultItem) {
      event.preventDefault()
      selectResult(results.value[activeIndex.value])
    }
  }
}

const isBrowser = typeof document !== 'undefined'

onMounted(() => {
  if (typeof window !== 'undefined') window.addEventListener('keydown', onGlobalKeydown)
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') window.removeEventListener('keydown', onGlobalKeydown)
  if (copiedActionTimer) {
    clearTimeout(copiedActionTimer)
    copiedActionTimer = null
  }
})
</script>

<template>
  <Teleport to="body" :disabled="!isBrowser">
    <div
      v-if="searchModalOpen"
      class="public-search-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="t('searchModal.title')"
      @click.self="closePublicSearch"
    >
      <div ref="dialogEl" class="public-search-dialog">
        <div class="public-search-header">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input
            ref="inputEl"
            v-model="query"
            type="search"
            role="combobox"
            aria-autocomplete="list"
            :aria-expanded="results.length > 0"
            aria-controls="public-search-listbox"
            :aria-activedescendant="results.length ? `public-search-option-${activeIndex}` : undefined"
            class="public-search-input"
            :placeholder="t('searchModal.placeholder')"
            :aria-label="t('searchModal.placeholder')"
          />
          <button
            v-if="query.trim()"
            type="button"
            class="search-clear-btn"
            :aria-label="locale === 'en' ? 'Clear search query' : '清空检索词'"
            @click="clearQuery"
          >
            {{ locale === 'en' ? 'Clear' : '清空' }}
          </button>
          <button
            type="button"
            class="public-search-close"
            :aria-label="t('searchModal.closeLabel')"
            @click="closePublicSearch"
          >
            ×
          </button>
        </div>

        <div
          class="public-search-scopes"
          role="tablist"
          :aria-label="locale === 'en' ? 'Filter search by category' : '按类别筛选全站检索'"
        >
          <button
            v-for="(scope, sIdx) in searchScopes"
            :key="scope.id"
            type="button"
            role="tab"
            class="search-scope-tab"
            :class="{ 'is-selected': selectedScope === scope.id, 'is-zero': query.trim() && scope.count === 0 }"
            :aria-selected="selectedScope === scope.id"
            :tabindex="selectedScope === scope.id ? 0 : -1"
            @click="selectScope(scope.id)"
            @keydown="onScopeTabKeydown($event, sIdx)"
          >
            <span>{{ scope.label }}</span>
            <span v-if="query.trim()" class="scope-count">{{ scope.count }}</span>
          </button>
        </div>

        <div class="public-search-body">
          <div v-if="!query.trim()" class="public-search-starter">
            <p class="public-search-hint">{{ t('searchModal.emptyPrompt') }}</p>
            <div class="search-quick-chips" role="group" :aria-label="locale === 'en' ? 'Suggested searches' : '快捷搜索示例'">
              <button
                v-for="term in quickQueries"
                :key="term"
                type="button"
                class="search-quick-chip"
                @click="applyQuickQuery(term)"
              >
                {{ term }}
              </button>
            </div>
          </div>
          <div
            v-if="detectedArxivId || detectedDoi"
            class="public-search-hep-resolver"
            role="region"
            :aria-label="locale === 'en' ? 'Direct HEP paper actions' : 'HEP 文献编号直达'"
          >
            <div class="hep-resolver-head">
              <span class="hep-resolver-badge">{{ detectedArxivId ? `arXiv:${detectedArxivId}` : `DOI:${detectedDoi}` }}</span>
              <span class="hep-resolver-label">{{ locale === 'en' ? 'Direct HEP lookup' : 'HEP 文献直达' }}</span>
            </div>
            <div class="hep-resolver-actions">
              <template v-if="detectedArxivId">
                <a
                  :href="`https://arxiv.org/abs/${detectedArxivId}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="hep-resolver-link"
                >arXiv ↗</a>
                <a
                  :href="`https://arxiv.org/pdf/${detectedArxivId}.pdf`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="hep-resolver-link"
                >PDF ↗</a>
                <a
                  :href="`https://www.alphaxiv.org/abs/${detectedArxivId}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="hep-resolver-link"
                >alphaXiv ↗</a>
                <a
                  :href="`https://inspirehep.net/literature?q=${encodeURIComponent(`eprint:${detectedArxivId}`)}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="hep-resolver-link"
                >INSPIRE-HEP ↗</a>
                <button
                  type="button"
                  class="hep-resolver-link hep-resolver-btn"
                  @click="copyDetectedArxivStub('bibtex')"
                >{{ copiedActionKey === `resolver:bibtex:${detectedArxivId}` ? (locale === 'en' ? 'Copied BibTeX' : '已复制 BibTeX') : 'BibTeX' }}</button>
                <button
                  type="button"
                  class="hep-resolver-link hep-resolver-btn"
                  @click="copyDetectedArxivStub('latex')"
                >{{ copiedActionKey === `resolver:latex:${detectedArxivId}` ? (locale === 'en' ? 'Copied LaTeX' : '已复制 LaTeX') : 'LaTeX (EU)' }}</button>
                <button
                  type="button"
                  class="hep-resolver-link hep-resolver-btn"
                  @click="openDetectedArxivInTools"
                >{{ locale === 'en' ? 'Parse in /tools' : '在 /tools 解析' }}</button>
              </template>
              <template v-else-if="detectedDoi">
                <a
                  :href="`https://doi.org/${encodeURI(detectedDoi)}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="hep-resolver-link"
                >doi.org ↗</a>
                <a
                  :href="`https://inspirehep.net/literature?q=${encodeURIComponent(`doi:${detectedDoi}`)}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="hep-resolver-link"
                >INSPIRE-HEP ↗</a>
              </template>
            </div>
          </div>
          <ul v-if="results.length" id="public-search-listbox" class="public-search-list" role="listbox">
            <li
              v-for="(item, idx) in results"
              :id="`public-search-option-${idx}`"
              :key="item.id"
              class="public-search-row"
              role="option"
              :aria-selected="idx === activeIndex"
            >
              <button
                type="button"
                class="public-search-item"
                :class="{ 'is-active': idx === activeIndex }"
                @mouseenter="activeIndex = idx"
                @click="selectResult(item)"
              >
                <div class="item-meta">
                  <span class="item-group">{{ groupLabel(item.group) }}</span>
                  <span v-if="item.badge" class="item-badge">{{ item.badge }}</span>
                </div>
                <strong class="item-title">
                  <template v-for="(seg, sIdx) in splitSearchHighlights(item.title, query)" :key="sIdx">
                    <mark v-if="seg.match" class="search-hl">{{ seg.text }}</mark>
                    <template v-else>{{ seg.text }}</template>
                  </template>
                  <span v-if="item.external" aria-hidden="true">↗</span>
                </strong>
                <span class="item-subtitle">
                  <template v-for="(seg, sIdx) in splitSearchHighlights(item.subtitle, query)" :key="sIdx">
                    <mark v-if="seg.match" class="search-hl">{{ seg.text }}</mark>
                    <template v-else>{{ seg.text }}</template>
                  </template>
                </span>
              </button>
              <div
                v-if="item.group === 'publication' && item.paper"
                class="public-search-item-actions"
                :aria-label="locale === 'en' ? 'Quick paper citation actions' : '论文快捷引用操作'"
              >
                <button
                  type="button"
                  class="public-search-quick-btn"
                  @click.stop="copySearchPaperCitation(item.paper, 'bibtex')"
                >{{ copiedActionKey === `bibtex:${item.paper.id}` ? (locale === 'en' ? 'Copied BibTeX' : '已复制 BibTeX') : 'BibTeX' }}</button>
                <button
                  type="button"
                  class="public-search-quick-btn"
                  @click.stop="copySearchPaperCitation(item.paper, 'latex')"
                >{{ copiedActionKey === `latex:${item.paper.id}` ? (locale === 'en' ? 'Copied LaTeX' : '已复制 LaTeX') : 'LaTeX (EU)' }}</button>
                <a
                  v-if="searchPaperAlphaXivUrl(item.paper)"
                  :href="searchPaperAlphaXivUrl(item.paper)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="public-search-quick-btn"
                  @click.stop
                >alphaXiv ↗</a>
              </div>
            </li>
          </ul>
          <div v-else class="public-search-empty-wrap">
            <p class="public-search-empty">{{ t('searchModal.noResults') }}</p>
            <button
              v-if="selectedScope !== 'all'"
              type="button"
              class="search-reset-scope-btn"
              @click="selectScope('all')"
            >
              {{ locale === 'en' ? 'Search across all categories' : '在全部分类中重新检索' }}
            </button>
            <div v-if="trimmedQuery.length >= 3" class="public-search-external-fallback">
              <a
                :href="`https://inspirehep.net/literature?q=${encodeURIComponent(trimmedQuery)}`"
                target="_blank"
                rel="noopener noreferrer"
                class="hep-resolver-link"
              >{{ locale === 'en' ? 'Search INSPIRE-HEP ↗' : '在 INSPIRE-HEP 检索 ↗' }}</a>
              <a
                :href="`https://arxiv.org/search/?query=${encodeURIComponent(trimmedQuery)}&searchtype=all`"
                target="_blank"
                rel="noopener noreferrer"
                class="hep-resolver-link"
              >{{ locale === 'en' ? 'Search arXiv ↗' : '在 arXiv 检索 ↗' }}</a>
            </div>
          </div>
        </div>

        <div class="public-search-footer">
          <span>{{ t('searchModal.shortcutHint') }}</span>
          <span v-if="query.trim()" class="public-search-count" aria-live="polite">
            {{ locale === 'en' ? `${results.length} results` : `匹配 ${results.length} 条` }}
          </span>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.public-search-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10050;
  display: grid;
  place-items: start center;
  padding: min(12vh, 96px) 16px 24px;
  background: rgb(10 18 28 / 56%);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.public-search-dialog {
  width: min(680px, 100%);
  max-height: min(76vh, 620px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  border-radius: 18px;
  background: var(--panel-solid, var(--panel, #fffefa));
  color: var(--text, #202b38);
  box-shadow: 0 24px 64px rgb(0 0 0 / 28%);
}

.public-search-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.18));
}

.search-icon {
  color: var(--accent, #254e7a);
  font-size: 20px;
  line-height: 1;
}

.public-search-input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--text, #202b38);
  font-size: 15px;
  outline: none;
}

.public-search-close {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  border-radius: 8px;
  background: transparent;
  color: var(--muted, #5d6874);
  font-size: 20px;
  cursor: pointer;
}

.public-search-scopes {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.14));
}

.search-scope-tab {
  padding: 4px 10px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  border-radius: 999px;
  background: transparent;
  color: var(--muted, #5d6874);
  font-size: 11.5px;
  cursor: pointer;
  transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
}

.search-scope-tab:hover,
.search-scope-tab.is-selected {
  border-color: var(--accent, #254e7a);
  color: var(--accent, #254e7a);
  background: color-mix(in srgb, var(--accent, #254e7a) 10%, transparent);
}

.search-quick-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 6px 10px;
}

.search-quick-chip {
  padding: 3px 9px;
  border: 1px dashed var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 999px;
  background: transparent;
  color: var(--soft, #3d4956);
  font-size: 11.5px;
  cursor: pointer;
}

.search-quick-chip:hover {
  border-style: solid;
  border-color: var(--accent, #254e7a);
  color: var(--accent, #254e7a);
}

.search-hl {
  padding: 0 2px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--accent, #254e7a) 18%, transparent);
  color: inherit;
}

.public-search-empty-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.search-reset-scope-btn {
  margin-left: 6px;
  padding: 5px 11px;
  border: 1px solid var(--accent, #254e7a);
  border-radius: 8px;
  background: transparent;
  color: var(--accent, #254e7a);
  font-size: 12px;
  cursor: pointer;
}

.public-search-body {
  flex: 1;
  overflow-y: auto;
  padding: 10px 12px;
}

.public-search-hint,
.public-search-empty {
  margin: 4px 6px 10px;
  color: var(--muted, #5d6874);
  font-size: 12px;
  line-height: 1.7;
}

.public-search-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 4px;
}

.public-search-row {
  display: grid;
  gap: 0;
}

.public-search-item-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 0 12px 8px;
  margin-top: -2px;
}

.public-search-quick-btn {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 2px 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  border-radius: 999px;
  background: transparent;
  color: var(--accent, #254e7a);
  font-size: 11px;
  line-height: 1.3;
  text-decoration: none;
  cursor: pointer;
}

.public-search-quick-btn:hover,
.public-search-quick-btn:focus-visible {
  border-color: var(--accent, #254e7a);
  background: var(--raised, rgba(41, 65, 93, 0.08));
  outline: none;
}

.public-search-item {
  width: 100%;
  display: grid;
  gap: 3px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.public-search-item.is-active,
.public-search-item:hover {
  border-color: var(--accent, #254e7a);
  background: var(--raised, rgba(41, 65, 93, 0.06));
}

.item-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent, #254e7a);
}

.item-badge {
  padding: 1px 6px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  border-radius: 999px;
  color: var(--muted, #5d6874);
}

.item-title {
  font-size: 14px;
  font-weight: 500;
  line-height: 1.45;
}

.item-subtitle {
  color: var(--muted, #5d6874);
  font-size: 12px;
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.public-search-footer {
  padding: 10px 16px;
  border-top: 1px solid var(--line, rgba(41, 65, 93, 0.16));
  color: var(--muted, #5d6874);
  font-size: 11px;
  letter-spacing: 0.04em;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.search-clear-btn {
  padding: 4px 10px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  border-radius: 999px;
  background: transparent;
  color: var(--muted, #5d6874);
  font-size: 12px;
  cursor: pointer;
  flex-shrink: 0;
}

.search-clear-btn:hover {
  color: var(--text, #202b38);
  border-color: var(--accent, #254e7a);
}

.scope-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  margin-left: 5px;
  padding: 0 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent, #254e7a) 12%, transparent);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.search-scope-tab.is-selected .scope-count {
  background: color-mix(in srgb, var(--accent, #254e7a) 22%, transparent);
  color: var(--accent, #254e7a);
}

.search-scope-tab.is-zero {
  opacity: 0.56;
}

.public-search-dialog button:focus-visible,
.public-search-dialog input:focus-visible {
  outline: 2px solid var(--accent, #254e7a);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .public-search-dialog,
  .public-search-item,
  .search-scope-tab,
  .search-quick-chip {
    transition: none !important;
  }
}

@media print {
  .public-search-backdrop {
    display: none !important;
  }
}

.public-search-hep-resolver {
  margin: 4px 0 10px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--accent, #29415D) 30%, var(--line, #d7d2c6));
  background: color-mix(in srgb, var(--accent, #29415D) 6%, var(--surface, #f8f6f0));
  display: grid;
  gap: 8px;
}

.hep-resolver-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.hep-resolver-badge {
  font-family: var(--mono, ui-monospace, monospace);
  font-size: 12px;
  font-weight: 600;
  color: var(--accent, #29415D);
}

.hep-resolver-label {
  font-size: 11px;
  color: var(--muted, #5c6670);
}

.hep-resolver-actions,
.public-search-external-fallback {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.public-search-external-fallback {
  justify-content: center;
  margin-top: 10px;
}

.hep-resolver-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--line, #d7d2c6);
  background: var(--panel, #fff);
  color: var(--text, #16202a);
  font-size: 12px;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.hep-resolver-link:hover {
  border-color: var(--accent, #29415D);
  color: var(--accent, #29415D);
}

.hep-resolver-btn {
  font-family: inherit;
}

.hep-resolver-link:focus-visible {
  outline: 2px solid var(--accent, #29415D);
  outline-offset: 2px;
}

</style>
