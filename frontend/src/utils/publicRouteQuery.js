import { inject } from 'vue'
import { routeLocationKey } from 'vue-router'

const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/

export function useOptionalRoute() {
  try {
    return inject(routeLocationKey, null) ?? null
  } catch {
    return null
  }
}

export function readQueryParam(source, key) {
  if (!source) return ''
  if (typeof source.get === 'function') {
    const val = source.get(key)
    return val == null ? '' : String(val)
  }
  const raw = source[key]
  if (Array.isArray(raw)) return raw[0] == null ? '' : String(raw[0])
  return raw == null ? '' : String(raw)
}

export function hasQueryKeys(queryObj) {
  return Boolean(queryObj && typeof queryObj === 'object' && Object.keys(queryObj).length > 0)
}

export function isSafeRelativeAppUrl(nextUrl) {
  if (typeof nextUrl !== 'string' || !nextUrl) return false
  if (CONTROL_CHAR_RE.test(nextUrl)) return false
  if (!nextUrl.startsWith('/') || nextUrl.startsWith('//') || nextUrl.includes('\\')) return false
  return true
}

export function replaceUrlPreservingState(nextUrl) {
  if (typeof window === 'undefined' || !window.history?.replaceState) return false
  if (!isSafeRelativeAppUrl(nextUrl)) return false
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash || ''}`
  if (nextUrl === currentUrl) return false
  try {
    window.history.replaceState(window.history.state ?? null, '', nextUrl)
    return true
  } catch {
    return false
  }
}
