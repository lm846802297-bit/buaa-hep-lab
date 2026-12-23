/**
 * LabOrbit 客户端 Mock 适配器
 * 用于 GitHub Pages 纯静态展示环境，拦截所有 /api/* 请求，在浏览器本地模拟持久化与完整交互体验
 * Wave 54: 演示数据集 demoData 改为按需动态加载，避免把静态演示数据与论文子集打入工作台默认首屏包
 */

import { DEMO_BASE_DATE_STR } from './demoConstants'

const DEMO_TODAY = DEMO_BASE_DATE_STR || '2026-09-10'

const STORAGE_KEYS = {
  VERSION: 'laborbit_demo_version_v5',
  SEMINARS: 'laborbit_demo_seminars',
  PAPERS: 'laborbit_demo_papers',
  NOTICES: 'laborbit_demo_notices',
  RESOURCES_CATEGORIES: 'laborbit_demo_resources_categories',
  BOOKS: 'laborbit_demo_books',
  LIBRARY: 'laborbit_demo_library',
  PENDING_IMPORTS: 'laborbit_demo_pending_imports',
  TALKS: 'laborbit_demo_talks',
  SETTINGS: 'laborbit_demo_settings',
  EMAILS: 'laborbit_demo_emails',
  MAILBOX_CONFIG: 'laborbit_demo_mailbox_config',
  SMTP_CONFIG: 'laborbit_demo_smtp_config',
  FEEDBACK: 'laborbit_demo_feedback',
  FAVORITES: 'laborbit_demo_favorites'
}

let demoDataCache = null
let demoSeedFn = null
let demoDataPromise = null
let forceResetPending = false

async function loadDemoData() {
  if (demoDataCache) return demoDataCache
  if (!demoDataPromise) {
    demoDataPromise = Promise.all([import('./demoData'), import('./demoSeed')]).then(([mod, seedMod]) => {
      demoDataCache = mod
      demoSeedFn = seedMod.seedDemoStorageWithData
      return mod
    })
  }
  return demoDataPromise
}

async function ensureDemoStorageInitialized() {
  const demoData = await loadDemoData()
  const shouldForce = forceResetPending
  forceResetPending = false
  demoSeedFn?.(STORAGE_KEYS, demoData, shouldForce)
  return demoData
}

// 标记或立即重置持久化演示数据（首次请求时按需加载 demoData）
export function initDemoStorage(force = false) {
  if (typeof localStorage === 'undefined') return
  if (force) {
    forceResetPending = true
    try { localStorage.removeItem(STORAGE_KEYS.VERSION) } catch {}
  }
  if (demoDataCache && demoSeedFn) {
    const shouldForce = force || forceResetPending
    forceResetPending = false
    demoSeedFn(STORAGE_KEYS, demoDataCache, shouldForce)
  }
}

export async function resetDemoStorage() {
  initDemoStorage(true)
  const demoData = await ensureDemoStorageInitialized()
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem('demo_arxiv_interests')
      localStorage.removeItem('demo_arxiv_dismissed')
      localStorage.removeItem('laborbit_arxiv_discovery_saved_v1')
      localStorage.setItem('labhub_user', JSON.stringify(demoData.DEMO_MEMBERS[0]))
      localStorage.setItem('labhub_token', 'demo_jwt_token_laborbit_experience')
    } catch {}
  }
  if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
    window.location.reload()
  }
}

function getStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch (e) {
    return fallback
  }
}

function setStored(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch (e) {
    console.warn('Demo storage quota exceeded:', e)
  }
}

function parseJsonBody(config) {
  if (!config?.data) return {}
  const isFormData = typeof FormData !== 'undefined' && config.data instanceof FormData
  if (typeof config.data === 'object' && !Array.isArray(config.data) && !isFormData) return config.data
  if (typeof config.data !== 'string') return {}
  try {
    const parsed = JSON.parse(config.data)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch (e) {
    return {}
  }
}

/**
 * 自定义演示适配器
 */
export async function demoAxiosAdapter(config) {
  const demoData = await ensureDemoStorageInitialized()

  const fullUrl = (config.url || '').replace(/^\/api/, '/api')
  const [cleanUrl, queryString] = fullUrl.split('?')
  const queryParams = new URLSearchParams(queryString || '')
  const getParam = (key) => {
    if (config.params && config.params[key] !== undefined) return config.params[key]
    return queryParams.get(key)
  }

  const method = (config.method || 'get').toLowerCase()
  const body = parseJsonBody(config)

  // 模拟稍微真实的微小延迟 (20ms ~ 50ms)
  await new Promise(r => setTimeout(r, 30))

  const respond = (data, status = 200) => ({
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: { 'content-type': 'application/json' },
    config
  })

  // 4. arXiv 文献订阅流与按方向推荐 (Arxiv Papers & Discovery)
  if (cleanUrl.startsWith('/api/arxiv')) {
    const papers = getStored(STORAGE_KEYS.PAPERS, demoData.DEMO_ARXIV_PAPERS)

    if (cleanUrl === '/api/arxiv/unread-summary') {
      return respond({ unreadCount: 0, hasDirect: false })
    }
    if (cleanUrl === '/api/arxiv/mark-viewed' || cleanUrl === '/api/arxiv/mark-all-read') {
      return respond({ ok: true })
    }
    if (cleanUrl.match(/\/api\/arxiv\/\d+\/translate/) && method === 'post') {
      return respond({ ok: true, message: '翻译已保存' })
    }
    if (cleanUrl.startsWith('/api/arxiv/feed')) {
      return respond(papers)
    }

    const discoveryPresets = (cleanUrl === '/api/arxiv/interests' || cleanUrl.startsWith('/api/arxiv/discover'))
      ? await import('../utils/arxivDiscoveryPresets')
      : null
    const { handleExtendedArxivDemoRoute } = await import('./demoExtendedHandlers')
    const arxivExtendedRes = handleExtendedArxivDemoRoute({
      cleanUrl, method, body, respond, STORAGE_KEYS, getStored, setStored, DEMO_TODAY, papers,
      demoData: { DEMO_MEMBERS: demoData.DEMO_MEMBERS },
      discoveryPresets,
    })
    if (arxivExtendedRes) return arxivExtendedRes
  }

  // 7. 学术资源分类管理 (Resources Categories — 删除分类时同步迁移关联书籍)
  if (cleanUrl === '/api/resources/categories' || cleanUrl.startsWith('/api/resources/categories/')) {
    let categories = getStored(STORAGE_KEYS.RESOURCES_CATEGORIES, demoData.DEMO_RESOURCES_CATEGORIES)
    let books = getStored(STORAGE_KEYS.BOOKS, demoData.DEMO_BOOKS)

    if (cleanUrl === '/api/resources/categories') {
      if (method === 'get') return respond(categories)
      if (method === 'post') {
        const cleanName = String(body.name || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 60) || '新分类'
        const newCat = { id: Date.now(), name: cleanName, is_default: false }
        categories.push(newCat)
        setStored(STORAGE_KEYS.RESOURCES_CATEGORIES, categories)
        return respond(newCat)
      }
    }

    if (cleanUrl.startsWith('/api/resources/categories/') && method === 'delete') {
      let catName = ''
      try {
        catName = decodeURIComponent(cleanUrl.replace('/api/resources/categories/', '')).trim()
      } catch {
        return respond({ detail: '分类名称编码无效' }, 400)
      }
      const targetCat = categories.find(c => c.name === catName)
      if (!targetCat) return respond({ detail: '分类不存在' }, 404)
      if (targetCat.is_default) return respond({ detail: '系统内置分类不允许删除' }, 400)
      let reassignedCount = 0
      books = books.map(b => {
        if (b.category === catName) {
          reassignedCount += 1
          return { ...b, category: '教材' }
        }
        return b
      })
      categories = categories.filter(c => c.name !== catName)
      setStored(STORAGE_KEYS.BOOKS, books)
      setStored(STORAGE_KEYS.RESOURCES_CATEGORIES, categories)
      return respond({ success: true, message: '分类已删除', reassigned_count: reassignedCount, fallback_category: '教材' })
    }
  }

  // 8–14. 按需动态加载扩展演示路由（资料书籍、组会、文献库、通知、邮箱、反馈、日程导入、报告、收藏、账户、Zotero 等）
  const { handleExtendedDemoRoute } = await import('./demoExtendedHandlers')
  const extendedRes = handleExtendedDemoRoute({
    cleanUrl, method, body, getParam, respond, STORAGE_KEYS, getStored, setStored, DEMO_TODAY,
    demoData,
  })
  if (extendedRes) return extendedRes

  // 13. 通用兜底响应：防止未处理的接口报错中断页面
  console.log(`[DemoMode] Mock hit generic fallback: ${method.toUpperCase()} ${cleanUrl}`)
  return respond({
    success: true,
    message: 'Demo Mock Handled',
    list: [],
    total: 0
  })
}
