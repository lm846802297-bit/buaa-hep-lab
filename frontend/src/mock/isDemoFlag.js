function safeGet(storage, key) {
  try {
    return storage?.getItem?.(key) ?? null
  } catch {
    return null
  }
}

function safeSet(storage, key, value) {
  try {
    storage?.setItem?.(key, value)
  } catch {}
}

function safeRemove(storage, key) {
  try {
    storage?.removeItem?.(key)
  } catch {}
}

function clearLegacyDemoTokens(storage) {
  for (const [tokenKey, userKey] of [['labhub_token', 'labhub_user'], ['laborbit_token', 'laborbit_user']]) {
    if (safeGet(storage, tokenKey)?.startsWith('demo_')) {
      safeRemove(storage, tokenKey)
      safeRemove(storage, userKey)
    }
  }
}

export function isGitHubPagesHost(hostname) {
  const host = String(hostname || '').trim().toLowerCase().replace(/\.$/, '')
  return host === 'github.io' || host.endsWith('.github.io')
}

export function isDemoMode() {
  const storage = typeof localStorage !== 'undefined' ? localStorage : (typeof globalThis !== 'undefined' ? globalThis.localStorage : null)

  // 1. URL Query 显式控制（具有最高覆盖优先级，支持 search 与 hash 内部 query）
  if (typeof window !== 'undefined') {
    let demoParam = null
    try {
      if (window.location?.search) {
        const params = new URLSearchParams(window.location.search)
        demoParam = params.get('demo')
      }
      if (!demoParam && window.location?.hash && window.location.hash.includes('?')) {
        const hashQuery = window.location.hash.slice(window.location.hash.indexOf('?') + 1)
        const params = new URLSearchParams(hashQuery)
        demoParam = params.get('demo')
      }
      if (demoParam === '1' || demoParam === 'true') {
        safeSet(storage, 'labhub_force_demo', '1')
        return true
      }
      if (demoParam === '0' || demoParam === 'false') {
        safeSet(storage, 'labhub_force_demo', '0')
        clearLegacyDemoTokens(storage)
        return false
      }
    } catch {}
  }

  // 2. 本地持久化显式指定（最高优先级：'0' 为绝对禁止，'1' 为绝对开启）
  const persistedFlag = safeGet(storage, 'labhub_force_demo')
  if (persistedFlag === '0') return false
  if (persistedFlag === '1') return true

  // 3. 部署环境与域名判断：GitHub Pages 域名天然为演示体验模式
  if (typeof window !== 'undefined') {
    if (isGitHubPagesHost(window.location?.hostname)) return true
  }

  // 4. 构建环境变量（仅在未被本地明确关闭时生效，如 build:demo）
  if (import.meta.env?.VITE_DEMO_MODE === 'true') return true

  // 5. 其余任何情况（标准本地或云服务器生产部署），绝对处于真实部署模式！
  // 若存在历史遗留的 demo_ token，顺手清理，杜绝状态污染
  clearLegacyDemoTokens(storage)

  return false
}
