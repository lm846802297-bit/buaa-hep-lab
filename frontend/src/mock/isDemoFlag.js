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
        storage?.setItem('labhub_force_demo', '1')
        return true
      }
      if (demoParam === '0' || demoParam === 'false') {
        storage?.setItem('labhub_force_demo', '0')
        for (const [tokenKey, userKey] of [['labhub_token', 'labhub_user'], ['laborbit_token', 'laborbit_user']]) {
          if (storage?.getItem(tokenKey)?.startsWith('demo_')) {
            storage?.removeItem(tokenKey)
            storage?.removeItem(userKey)
          }
        }
        return false
      }
    } catch {}
  }

  // 2. 本地持久化显式指定（最高优先级：'0' 为绝对禁止，'1' 为绝对开启）
  if (storage?.getItem('labhub_force_demo') === '0') return false
  if (storage?.getItem('labhub_force_demo') === '1') return true

  // 3. 部署环境与域名判断：GitHub Pages 域名天然为演示体验模式
  if (typeof window !== 'undefined') {
    const host = window.location.hostname || ''
    if (host.endsWith('github.io') || host.includes('github.io')) return true
  }

  // 4. 构建环境变量（仅在未被本地明确关闭时生效，如 build:demo）
  if (import.meta.env?.VITE_DEMO_MODE === 'true') return true

  // 5. 其余任何情况（标准本地或云服务器生产部署），绝对处于真实部署模式！
  // 若存在历史遗留的 demo_ token，顺手清理，杜绝状态污染
  for (const [tokenKey, userKey] of [['labhub_token', 'labhub_user'], ['laborbit_token', 'laborbit_user']]) {
    if (storage?.getItem(tokenKey)?.startsWith('demo_')) {
      storage?.removeItem(tokenKey)
      storage?.removeItem(userKey)
    }
  }

  return false
}
