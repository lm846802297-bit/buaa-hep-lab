import { computed } from 'vue'
import { publicHomeI18n } from '../content/publicHomeI18n.js'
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

export function usePublicHomeLocale() {
  const locale = currentLocale
  const isEn = computed(() => currentLocale.value === 'en')
  const messages = computed(() => publicHomeI18n[currentLocale.value] || publicHomeI18n.zh)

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
