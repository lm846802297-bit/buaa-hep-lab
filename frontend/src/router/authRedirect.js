const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const AUTH_LOOP_PATH_RE = /^\/(?:login|setup)(?:[/?#]|$)/i

/**
 * Validates post-login / auth-guard redirect targets so external URLs,
 * protocol-relative paths (`//evil.com`), backslash tricks (`/\evil.com`),
 * control characters, and `/login` or `/setup` loops cannot hijack navigation.
 */
export function sanitizeAuthRedirect(raw, fallback = '/hub') {
  const candidate = Array.isArray(raw) ? raw[0] : raw
  if (typeof candidate !== 'string') return fallback
  if (CONTROL_CHAR_RE.test(candidate)) return fallback
  const trimmed = candidate.trim()
  if (!trimmed) return fallback
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback
  }
  if (AUTH_LOOP_PATH_RE.test(trimmed)) return fallback
  return trimmed
}
