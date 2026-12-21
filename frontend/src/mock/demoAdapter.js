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
let demoDataPromise = null
let forceResetPending = false

function seedDemoStorageWithData(demoData, force = false) {
  if (typeof localStorage === 'undefined' || !demoData) return
  const isCurrentVersion = localStorage.getItem(STORAGE_KEYS.VERSION) === 'buaa-hep-1'
  if (!isCurrentVersion || force) {
    localStorage.setItem(STORAGE_KEYS.VERSION, 'buaa-hep-1')
    localStorage.setItem(STORAGE_KEYS.SEMINARS, JSON.stringify(demoData.DEMO_SEMINARS))
    localStorage.setItem(STORAGE_KEYS.PAPERS, JSON.stringify(demoData.DEMO_ARXIV_PAPERS))
    localStorage.setItem(STORAGE_KEYS.NOTICES, JSON.stringify(demoData.DEMO_NOTICES))
    localStorage.setItem(STORAGE_KEYS.RESOURCES_CATEGORIES, JSON.stringify(demoData.DEMO_RESOURCES_CATEGORIES))
    localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(demoData.DEMO_BOOKS))
    localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(demoData.DEMO_LIBRARY_PAPERS))
    localStorage.setItem(STORAGE_KEYS.PENDING_IMPORTS, JSON.stringify(demoData.DEMO_PENDING_IMPORTS))
    localStorage.setItem(STORAGE_KEYS.TALKS, JSON.stringify(demoData.DEMO_TALKS))
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(demoData.DEMO_SITE_CONFIG))
    localStorage.setItem(STORAGE_KEYS.EMAILS, JSON.stringify(demoData.DEMO_EMAILS))
    localStorage.setItem(STORAGE_KEYS.FEEDBACK, JSON.stringify(demoData.DEMO_FEEDBACK_ITEMS))
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(demoData.DEMO_FAVORITES))
    localStorage.setItem(STORAGE_KEYS.MAILBOX_CONFIG, JSON.stringify({
      has_config: true,
      email_address: 'lab_demo@example.edu',
      protocol: 'imap',
      server_host: 'mail.example.edu',
      server_port: 993,
      use_ssl: true,
      username: 'lab_demo',
      has_password: true,
      updated_at: '2026-09-01T00:00:00Z'
    }))
    localStorage.setItem(STORAGE_KEYS.SMTP_CONFIG, JSON.stringify({
      has_config: true,
      host: 'mail.example.edu',
      port: 465,
      use_ssl: true,
      username: 'lab_demo',
      from_email: 'lab_demo@example.edu',
      from_name: '前沿科研课题组',
      has_password: true,
      use_imap_password: true,
      updated_at: '2026-09-01T00:00:00Z'
    }))
  } else if (!localStorage.getItem(STORAGE_KEYS.FAVORITES)) {
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(demoData.DEMO_FAVORITES))
  }
}

async function loadDemoData() {
  if (demoDataCache) return demoDataCache
  if (!demoDataPromise) {
    demoDataPromise = import('./demoData').then((mod) => {
      demoDataCache = mod
      return mod
    })
  }
  return demoDataPromise
}

async function ensureDemoStorageInitialized() {
  const demoData = await loadDemoData()
  const shouldForce = forceResetPending
  forceResetPending = false
  seedDemoStorageWithData(demoData, shouldForce)
  return demoData
}

// 标记或立即重置持久化演示数据（首次请求时按需加载 demoData）
export function initDemoStorage(force = false) {
  if (typeof localStorage === 'undefined') return
  if (force) {
    forceResetPending = true
    localStorage.removeItem(STORAGE_KEYS.VERSION)
  }
  if (demoDataCache) {
    const shouldForce = force || forceResetPending
    forceResetPending = false
    seedDemoStorageWithData(demoDataCache, shouldForce)
  }
}

export async function resetDemoStorage() {
  initDemoStorage(true)
  const demoData = await ensureDemoStorageInitialized()
  localStorage.removeItem('demo_arxiv_interests')
  localStorage.removeItem('demo_arxiv_dismissed')
  localStorage.setItem('labhub_user', JSON.stringify(demoData.DEMO_MEMBERS[0]))
  localStorage.setItem('labhub_token', 'demo_jwt_token_laborbit_experience')
  window.location.reload()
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
  if (!config.data) return {}
  if (typeof config.data === 'object' && !(config.data instanceof FormData)) return config.data
  try {
    return JSON.parse(config.data)
  } catch (e) {
    return {}
  }
}

/**
 * 自定义演示适配器
 */
export async function demoAxiosAdapter(config) {
  const demoData = await ensureDemoStorageInitialized()
  const {
    DEMO_MEMBERS,
    DEMO_SITE_CONFIG,
    DEMO_SEMINARS,
    DEMO_ARXIV_PAPERS,
    DEMO_NOTICES,
    DEMO_RESOURCES_CATEGORIES,
    DEMO_BOOKS,
    DEMO_LIBRARY_PAPERS,
    DEMO_PENDING_IMPORTS,
    DEMO_TALKS,
    DEMO_EMAILS,
    DEMO_FEEDBACK_ITEMS,
    DEMO_FAVORITES
  } = demoData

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
    const papers = getStored(STORAGE_KEYS.PAPERS, DEMO_ARXIV_PAPERS)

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
      demoData: { DEMO_MEMBERS },
      discoveryPresets,
    })
    if (arxivExtendedRes) return arxivExtendedRes
  }

  // 7. 学术资源分类管理 (Resources Categories — 删除分类时同步迁移关联书籍)
  if (cleanUrl === '/api/resources/categories' || cleanUrl.startsWith('/api/resources/categories/')) {
    let categories = getStored(STORAGE_KEYS.RESOURCES_CATEGORIES, DEMO_RESOURCES_CATEGORIES)
    let books = getStored(STORAGE_KEYS.BOOKS, DEMO_BOOKS)

    if (cleanUrl === '/api/resources/categories') {
      if (method === 'get') return respond(categories)
      if (method === 'post') {
        const newCat = { id: Date.now(), name: body.name || '新分类', is_default: false }
        categories.push(newCat)
        setStored(STORAGE_KEYS.RESOURCES_CATEGORIES, categories)
        return respond(newCat)
      }
    }

    if (cleanUrl.startsWith('/api/resources/categories/') && method === 'delete') {
      const catName = decodeURIComponent(cleanUrl.replace('/api/resources/categories/', '')).trim()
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
    demoData: {
      DEMO_MEMBERS,
      DEMO_SITE_CONFIG,
      DEMO_SEMINARS,
      DEMO_ARXIV_PAPERS,
      DEMO_NOTICES,
      DEMO_BOOKS,
      DEMO_LIBRARY_PAPERS,
      DEMO_PENDING_IMPORTS,
      DEMO_TALKS,
      DEMO_EMAILS,
      DEMO_FEEDBACK_ITEMS,
      DEMO_FAVORITES
    }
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
