import { computed, ref } from 'vue'
import { publicI18n, SUPPORTED_LOCALES } from '../content/publicI18n'

const LOCALE_STORAGE_KEY = 'buaa_hep_public_locale'

function normalizeLocale(value) {
  if (typeof value !== 'string') return null
  const lower = value.trim().toLowerCase()
  if (lower === 'en' || lower.startsWith('en-')) return 'en'
  if (lower === 'zh' || lower.startsWith('zh-')) return 'zh'
  return null
}

function readInitialLocale() {
  if (typeof window === 'undefined') return 'zh'
  try {
    const params = new URLSearchParams(window.location.search)
    const fromQuery = normalizeLocale(params.get('lang'))
    if (fromQuery) return fromQuery
  } catch {}
  try {
    const saved = normalizeLocale(window.localStorage?.getItem(LOCALE_STORAGE_KEY))
    if (saved) return saved
  } catch {}
  return 'zh'
}

const currentLocale = ref(readInitialLocale())
const searchModalOpen = ref(false)

function applyLocaleToDocument(locale) {
  if (typeof document === 'undefined' || !document.documentElement) return
  try {
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN'
    document.documentElement.dataset.publicLocale = locale
  } catch {}
}

export function setPublicLocale(nextLocale) {
  const normalized = normalizeLocale(nextLocale)
  if (!normalized || !SUPPORTED_LOCALES.includes(normalized)) return currentLocale.value
  currentLocale.value = normalized
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(LOCALE_STORAGE_KEY, normalized)
    } catch {}
  }
  applyLocaleToDocument(normalized)
  return normalized
}

export function togglePublicLocale() {
  return setPublicLocale(currentLocale.value === 'zh' ? 'en' : 'zh')
}

export function resetPublicLocaleForTest(locale = 'zh') {
  currentLocale.value = normalizeLocale(locale) || 'zh'
  applyLocaleToDocument(currentLocale.value)
}

export function openPublicSearch() {
  searchModalOpen.value = true
}

export function closePublicSearch() {
  searchModalOpen.value = false
}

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
