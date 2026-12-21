import { computed } from 'vue'
import { registerPublicHomeEnMessages } from './publicHomeEnRegistry.js'
import { publicI18n } from '../content/publicI18n'
import {
  currentLocale,
  searchModalOpen,
  setPublicLocale,
  togglePublicLocale,
  resetPublicLocaleForTest,
  openPublicSearch,
  closePublicSearch,
} from './publicLocaleState'

export {
  setPublicLocale,
  togglePublicLocale,
  resetPublicLocaleForTest,
  openPublicSearch,
  closePublicSearch,
}

registerPublicHomeEnMessages(publicI18n.en)

export function usePublicLocale() {
  const locale = currentLocale
  const isEn = computed(() => currentLocale.value === 'en')
  const messages = computed(() => publicI18n[currentLocale.value] || publicI18n.zh)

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
