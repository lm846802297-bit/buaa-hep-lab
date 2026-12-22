/**
 * 用户作用域解析工具 (用于浏览器端 localStorage 按用户进行沙箱隔离)
 * 纯前端隔离：保持 100% 客户端本地持久化与大模型直连，不向服务器上传任何会话隐私。
 */

const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const FORBIDDEN_SCOPE_NAMES = new Set(['__proto__', 'constructor', 'prototype'])
export const MAX_USER_SCOPE_LENGTH = 128

function sanitizeScopeCandidate(candidate) {
  if (typeof candidate === 'number') {
    if (!Number.isFinite(candidate)) return ''
    return String(candidate)
  }
  if (typeof candidate !== 'string') return ''
  if (CONTROL_CHAR_RE.test(candidate)) return ''
  const trimmed = candidate.trim()
  if (!trimmed || trimmed.length > MAX_USER_SCOPE_LENGTH) return ''
  if (FORBIDDEN_SCOPE_NAMES.has(trimmed)) return ''
  return trimmed
}

/**
 * 解析当前用户存储作用域标识（用于本地 localStorage 按用户隔离）
 * 优先级：
 * 1. 显式传入的 userOrScope（字符串、数字或含 id/username/email 的对象）
 * 2. 当前浏览器中持久化的登录用户（laborbit_user / labhub_user）
 * 3. 若均不存在，返回 ''（空字符串，用于表示未登录/公共/默认环境，可向下兼容旧版全局键）
 *
 * @param {string|number|object|null|undefined} [userOrScope]
 * @returns {string} 干净的用户作用域字符串，如 '42'、'alice' 或 ''
 */
export function resolveUserScope(userOrScope) {
  if (userOrScope !== null && userOrScope !== undefined) {
    if (typeof userOrScope === 'string' || typeof userOrScope === 'number') {
      const clean = sanitizeScopeCandidate(userOrScope)
      if (clean) return clean
    } else if (typeof userOrScope === 'object' && !Array.isArray(userOrScope)) {
      const candidate = userOrScope.id ?? userOrScope.username ?? userOrScope.email
      const clean = sanitizeScopeCandidate(candidate)
      if (clean) return clean
    }
  }

  // 尝试从浏览器 localStorage 获取当前已登录用户
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem('laborbit_user') || localStorage.getItem('labhub_user')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const candidate = parsed.id ?? parsed.username ?? parsed.email
          const clean = sanitizeScopeCandidate(candidate)
          if (clean) return clean
        }
      }
    } catch (_) {}
  }

  return ''
}
