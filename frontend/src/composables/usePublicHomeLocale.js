import { computed, watch } from 'vue'
import { publicHomeI18nZh } from '../content/publicHomeI18nZh.js'
import {
  publicHomeEnMessages,
  ensurePublicHomeEnMessages,
} from './publicHomeEnRegistry.js'
import {
  currentLocale,
  searchModalOpen,
  setPublicLocale,
  togglePublicLocale,
  resetPublicLocaleForTest,
  openPublicSearch,
  closePublicSearch,
} from './publicLocaleState.js'

export {
  setPublicLocale,
  togglePublicLocale,
  resetPublicLocaleForTest,
  openPublicSearch,
  closePublicSearch,
}

watch(
  currentLocale,
  (locale) => {
    if (locale === 'en' && !publicHomeEnMessages.value) {
      ensurePublicHomeEnMessages()
    }
  },
  { immediate: true },
)

export function usePublicHomeLocale() {
  const locale = currentLocale
  const isEn = computed(() => currentLocale.value === 'en')
  const messages = computed(() => (
    currentLocale.value === 'en' && publicHomeEnMessages.value
      ? publicHomeEnMessages.value
      : publicHomeI18nZh
  ))

  function t(path, fallback = '') {
    const segments = String(path || '').split('.')
    let cursor = messages.value
    for (const seg of segments) {
      if (cursor && typeof cursor === 'object' && seg in cursor) {
        cursor = cursor[seg]
      } else {
        return fallback || path
      }
    }
    return cursor
  }

  return {
    locale,
    isEn,
    messages,
    t,
    setLocale: setPublicLocale,
    toggleLocale: togglePublicLocale,
    searchModalOpen,
    openPublicSearch,
    closePublicSearch,
  }
}
