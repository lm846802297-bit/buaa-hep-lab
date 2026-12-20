import { inject } from 'vue'
import { routeLocationKey } from 'vue-router'

export function useOptionalRoute() {
  try {
    return inject(routeLocationKey, null)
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

export function replaceUrlPreservingState(nextUrl) {
  if (typeof window === 'undefined' || !window.history?.replaceState) return false
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash || ''}`
  if (nextUrl === currentUrl) return false
  window.history.replaceState(window.history.state ?? null, '', nextUrl)
  return true
}
