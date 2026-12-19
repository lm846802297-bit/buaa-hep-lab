// Deployment mode helper for decoupling the public portal from the authenticated /hub workspace.
// Defaults to enabled (true) so existing integrated deployments keep full functionality.
// Set VITE_ENABLE_HUB=false to deploy a pure static public-only website with zero backend calls.

export function parseBooleanFlag(value, defaultValue = true) {
  if (value === undefined || value === null || value === '') return defaultValue
  const normalized = String(value).trim().toLowerCase()
  if (['false', '0', 'no', 'off'].includes(normalized)) return false
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true
  return defaultValue
}

export function isHubEnabled(env = import.meta.env) {
  return parseBooleanFlag(env?.VITE_ENABLE_HUB, true)
}

export function getHubExternalUrl(env = import.meta.env) {
  const raw = env?.VITE_HUB_EXTERNAL_URL
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : ''
  } catch {
    return ''
  }
}
