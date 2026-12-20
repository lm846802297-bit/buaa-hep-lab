<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { routerKey } from 'vue-router'
import { usePublicLocale } from '../composables/usePublicLocale'
import { searchPublicCorpus } from '../utils/publicSearch'
import { trapDialogTabKey } from '../utils/focusTrap'

const { locale, t, searchModalOpen, openPublicSearch, closePublicSearch } = usePublicLocale()
const router = inject(routerKey, null)

const query = ref('')
const activeIndex = ref(0)
const inputEl = ref(null)
const dialogEl = ref(null)
let previouslyFocused = null

const results = computed(() => searchPublicCorpus(query.value, { locale: locale.value, limit: 16 }))

watch(searchModalOpen, async open => {
  if (open) {
    previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null
    activeIndex.value = 0
    await nextTick()
    inputEl.value?.focus()
  } else {
    query.value = ''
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

function selectResult(item) {
  if (!item) return
  closePublicSearch()
  if (item.external) {
    if (typeof window !== 'undefined') window.open(item.to, '_blank', 'noopener,noreferrer')
    return
  }
  if (router) {
    router.push(item.to)
  } else if (typeof window !== 'undefined') {
    window.location.href = item.to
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
    event.preventDefault()
    selectResult(results.value[activeIndex.value])
  }
}

const isBrowser = typeof document !== 'undefined'

onMounted(() => {
  if (typeof window !== 'undefined') window.addEventListener('keydown', onGlobalKeydown)
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') window.removeEventListener('keydown', onGlobalKeydown)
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
            class="public-search-input"
            :placeholder="t('searchModal.placeholder')"
            :aria-label="t('searchModal.placeholder')"
          />
          <button
            type="button"
            class="public-search-close"
            :aria-label="t('searchModal.closeLabel')"
            @click="closePublicSearch"
          >
            ×
          </button>
        </div>

        <div class="public-search-body">
          <p v-if="!query.trim()" class="public-search-hint">{{ t('searchModal.emptyPrompt') }}</p>
          <ul v-if="results.length" class="public-search-list" role="listbox">
            <li
              v-for="(item, idx) in results"
              :key="item.id"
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
                  {{ item.title }}
                  <span v-if="item.external" aria-hidden="true">↗</span>
                </strong>
                <span class="item-subtitle">{{ item.subtitle }}</span>
              </button>
            </li>
          </ul>
          <p v-else class="public-search-empty">{{ t('searchModal.noResults') }}</p>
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
</style>
