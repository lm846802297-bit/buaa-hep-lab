import { applyViewMode } from '../composables/useAdminMode'
import { isDemoMode } from '../mock/isDemoFlag'

const API_BASE_URL = import.meta.env.VITE_API_URL || ''
const DEFAULT_TIMEOUT_MS = 15000
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/
const HTTP_SCHEME_RE = /^https?:\/\//i

function readStoredToken() {
  if (typeof localStorage === 'undefined') return null
  try {
    return localStorage.getItem('labhub_token') || localStorage.getItem('laborbit_token')
  } catch {
    return null
  }
}

export function shouldAttachAuthHeader(baseURL, url) {
  const rawUrl = String(url || '').trim()
  if (!rawUrl || CONTROL_CHAR_RE.test(rawUrl) || /^\/\//.test(rawUrl)) return false
  if (SCHEME_RE.test(rawUrl)) {
    if (!HTTP_SCHEME_RE.test(rawUrl)) return false
    try {
      const targetOrigin = new URL(rawUrl).origin
      const baseStr = String(baseURL || '').trim()
      if (baseStr && HTTP_SCHEME_RE.test(baseStr)) {
        try {
          if (new URL(baseStr).origin === targetOrigin) return true
        } catch { /* ignore */ }
      }
      if (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null') {
        return window.location.origin === targetOrigin
      }
      return false
    } catch {
      return false
    }
  }
  return true
}

export function buildRequestUrl(baseURL, url, params) {
  const rawUrl = String(url || '').trim()
  if (CONTROL_CHAR_RE.test(rawUrl)) {
    throw new Error('无效的请求地址')
  }
  if (/^\/\//.test(rawUrl) || (SCHEME_RE.test(rawUrl) && !HTTP_SCHEME_RE.test(rawUrl))) {
    throw new Error('不允许的请求协议')
  }
  const isAbsolute = HTTP_SCHEME_RE.test(rawUrl)
  const base = String(baseURL || '').trim().replace(/\/$/, '')
  if (base && (CONTROL_CHAR_RE.test(base) || /^\/\//.test(base) || (SCHEME_RE.test(base) && !HTTP_SCHEME_RE.test(base)))) {
    throw new Error('不允许的请求协议')
  }
  let full = isAbsolute || !base ? rawUrl : `${base}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`

  if (params && typeof params === 'object') {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue
      if (Array.isArray(value)) {
        for (const item of value) {
          if (item !== undefined && item !== null) search.append(key, String(item))
        }
      } else {
        search.append(key, String(value))
      }
    }
    const qs = search.toString()
    if (qs) {
      full += (full.includes('?') ? '&' : '?') + qs
    }
  }
  return full
}

function handleApiError(error) {
  const status = error?.response?.status
  if (status === 401) {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem('laborbit_token')
        localStorage.removeItem('laborbit_user')
        localStorage.removeItem('labhub_token')
        localStorage.removeItem('labhub_user')
      } catch { /* ignore */ }
    }
    if (
      typeof window !== 'undefined' &&
      window.location.pathname !== import.meta.env.BASE_URL &&
      !window.location.pathname.includes('/login') &&
      !window.location.pathname.includes('/quick-share')
    ) {
      window.location.href = '/login'
    }
  }
  const detail = error?.response?.data?.detail
  const message = typeof detail === 'string'
    ? detail
    : detail?.message || (Array.isArray(detail) ? '请检查输入内容和日期格式。' : error?.message || '请求失败')
  const wrapped = new Error(message)
  wrapped.status = status
  wrapped.detail = detail
  return Promise.reject(wrapped)
}

async function request(config) {
  const method = String(config.method || 'get').toLowerCase()
  const headers = { ...(config.headers || {}) }
  const hasAuthHeader = Object.keys(headers).some((k) => k.toLowerCase() === 'authorization')
  const token = readStoredToken()
  if (token && !hasAuthHeader && shouldAttachAuthHeader(API_BASE_URL, config.url)) {
    headers.Authorization = `Bearer ${token}`
  }

  try {
    if (isDemoMode()) {
      const { demoAxiosAdapter } = await import('../mock/demoAdapter')
      const demoRes = await demoAxiosAdapter({
        ...config,
        method,
        headers,
      })
      return demoRes?.data
    }

    const fullUrl = buildRequestUrl(API_BASE_URL, config.url, config.params)
    const timeoutMs = Number(config.timeout) > 0 ? Number(config.timeout) : DEFAULT_TIMEOUT_MS
    const controller = new AbortController()
    const externalSignal = config.signal
    const onExternalAbort = () => controller.abort()
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort()
      else externalSignal.addEventListener('abort', onExternalAbort, { once: true })
    }
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)

    const fetchInit = {
      method: method.toUpperCase(),
      headers,
      signal: controller.signal,
    }

    const data = config.data
    if (data !== undefined && data !== null && method !== 'get' && method !== 'head') {
      if (
        (typeof FormData !== 'undefined' && data instanceof FormData) ||
        (typeof Blob !== 'undefined' && data instanceof Blob) ||
        (typeof URLSearchParams !== 'undefined' && data instanceof URLSearchParams) ||
        typeof data === 'string'
      ) {
        fetchInit.body = data
      } else {
        if (!headers['Content-Type'] && !headers['content-type']) {
          headers['Content-Type'] = 'application/json'
        }
        fetchInit.body = JSON.stringify(data)
      }
    }

    let response
    try {
      response = await fetch(fullUrl, fetchInit)
    } catch (err) {
      if (timedOut) {
        throw new Error('请求超时，请稍后重试')
      }
      throw err
    } finally {
      clearTimeout(timer)
      if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort)
    }

    if (config.responseType === 'blob') {
      if (!response.ok) {
        let errData = null
        try { errData = await response.json() } catch { /* ignore */ }
        throw { response: { status: response.status, data: errData }, message: `Request failed with status code ${response.status}` }
      }
      return await response.blob()
    }

    const contentType = response.headers?.get('content-type') || ''
    let payload = null
    if (response.status !== 204) {
      if (contentType.includes('application/json')) {
        payload = await response.json().catch(() => null)
      } else {
        const text = await response.text()
        try {
          payload = text ? JSON.parse(text) : null
        } catch {
          payload = text
        }
      }
    }

    if (!response.ok) {
      throw { response: { status: response.status, data: payload }, message: `Request failed with status code ${response.status}` }
    }
    return payload
  } catch (error) {
    return handleApiError(error)
  }
}

const api = {
  request,
  get: (url, config = {}) => request({ ...config, method: 'get', url }),
  delete: (url, config = {}) => request({ ...config, method: 'delete', url }),
  post: (url, data, config = {}) => request({ ...config, method: 'post', url, data }),
  put: (url, data, config = {}) => request({ ...config, method: 'put', url, data }),
  patch: (url, data, config = {}) => request({ ...config, method: 'patch', url, data }),
}

export const authApi = {
  login: (email, password) => api.post('/api/auth/login', { email, password }),
  register: (name, nickname, email, password, invite_code, identity = 'student') =>
    api.post('/api/auth/register', { name, nickname, email, password, invite_code, identity }),
  getMe: async () => {
    const res = await api.get('/api/auth/me')
    return applyViewMode(res)
  },
  heartbeat: () => api.post('/api/auth/heartbeat'),
  getMembers: () => api.get('/api/auth/members'),
  setMemberRole: (userId, role) => api.patch(`/api/auth/members/${userId}/role`, { role }),
  setMemberIdentity: (userId, identity) => api.patch(`/api/auth/members/${userId}/identity`, { identity }),
  setSeminarPermission: (id, can_manage_seminars) => api.patch(`/api/auth/members/${id}/seminar-permission`, { can_manage_seminars }),
  createMember: data => api.post('/api/auth/members', data),
  deleteMember: userId => api.delete(`/api/auth/members/${userId}`),
  // 邀请码管理（管理员专属）
  getInviteCodes: () => api.get('/api/auth/invite-codes'),
  createInviteCode: (code, note, registration_role, registration_identity) => api.post('/api/auth/invite-codes', { code, note, registration_role, registration_identity }),
  updateInviteCode: (id, registration_role, registration_identity) => api.patch(`/api/auth/invite-codes/${id}`, { registration_role, registration_identity }),
  deleteInviteCode: (id) => api.delete(`/api/auth/invite-codes/${id}`),
  toggleInviteCode: (id) => api.patch(`/api/auth/invite-codes/${id}/toggle`),
  completeTutorial: () => api.post('/api/auth/complete-tutorial'),
}

export const systemApi = {
  getStatus: () => api.get('/api/system/status'),
  setup: (data) => api.post('/api/system/setup', data),
  getSettings: () => api.get('/api/system/settings'),
  updateSettings: (data) => api.put('/api/system/settings', data),
}

export const accountApi = {
  profile: data => api.put('/api/account/profile', data),
  credentials: data => api.put('/api/account/credentials', data),
  avatar: file => { const data = new FormData(); data.append('file', file); return api.post('/api/account/avatar', data) },
  getHomeLayout: () => api.get('/api/account/home-layout'),
  saveHomeLayout: data => api.put('/api/account/home-layout', data),
  resetHomeLayout: () => api.delete('/api/account/home-layout'),
}

export const arxivApi = {
  preview: (url_or_id) => api.post('/api/arxiv/preview', { url_or_id }, { timeout: 25000 }),
  recommend: (data) => api.post('/api/arxiv/recommend', data),
  updateVisibility: (id, data) => api.put(`/api/arxiv/${id}/visibility`, data),
  update: (id, data) => api.put(`/api/arxiv/${id}`, data),
  getFeed: (scope = 'all') => api.get(`/api/arxiv/feed?scope=${encodeURIComponent(scope)}`),
  toggleRead: (paper_id) => api.post(`/api/arxiv/${paper_id}/read-toggle`),
  toggleLike: (paper_id) => api.post(`/api/arxiv/${paper_id}/like`),
  deletePaper: (paper_id) => api.delete(`/api/arxiv/${paper_id}`),
  addComment: (paper_id, content) => api.post(`/api/arxiv/${paper_id}/comments`, { content }),
  deleteComment: (comment_id) => api.delete(`/api/arxiv/comments/${comment_id}`),
  getComments: (paper_id, since_id = 0) => api.get(`/api/arxiv/${paper_id}/comments`, { params: since_id ? { since_id } : {} }),
  getUnreadSummary: () => api.get('/api/arxiv/unread-summary'),
  saveTranslation: (id, data) => api.post(`/api/arxiv/${id}/translate`, data),
  markFeedViewed: () => api.post('/api/arxiv/mark-viewed'),
  markAllRead: () => api.post('/api/arxiv/mark-all-read'),
  getInterests: () => api.get('/api/arxiv/interests'),
  updateInterests: (data) => api.put('/api/arxiv/interests', data),
  discover: (params = {}) => api.get('/api/arxiv/discover', { params, timeout: 25000 }),
  dismissDiscovery: (arxiv_id) => api.post('/api/arxiv/discover/dismiss', { arxiv_id }),
  undismissDiscovery: (arxiv_id) => api.delete(`/api/arxiv/discover/dismiss/${encodeURIComponent(arxiv_id)}`),
  clearDismissedDiscovery: () => api.delete('/api/arxiv/discover/dismiss'),
}

export const seminarApi = {
  upcoming: () => api.get('/api/seminars/mine/upcoming'),
  reminders: () => api.get('/api/seminars/reminders'),
  abstract: (id, abstract, topic) => api.put(`/api/seminars/${id}/abstract`, { abstract, topic }),
  topic: (id, topic) => api.put(`/api/seminars/${id}/topic`, { topic }),
  getSettings: () => api.get('/api/seminars/settings'),
  updateSettings: (data) => api.put('/api/seminars/settings', data),
  getAssociationStats: () => api.get('/api/seminars/admin/association-stats'),
  batchMatchPresenters: () => api.post('/api/seminars/admin/batch-match-presenters'),
  batchLocation: (location, scope = 'upcoming') => api.post('/api/seminars/batch-location', { location, scope }),
  postponeCascade: (id, days) => api.post(`/api/seminars/${id}/postpone-cascade`, { days }),
  checkArxivPresented: (arxivId, currentSeminarId = null) => api.get('/api/seminars/check-arxiv-presented', {
    params: { arxiv_id: arxivId, current_seminar_id: currentSeminarId }
  }),
  getMyUpcomingPresentations: (all = false) => api.get('/api/seminars/mine/upcoming-presentations', { params: all ? { all: 1 } : {} }),
  linkPaperToPresentation: (data) => api.post('/api/seminars/link-presentation-paper', data),
  submitPresentationArxiv: (seminarId, data) => api.put(`/api/seminars/${seminarId}/presentation-arxiv`, data),
  submitPresentationShare: (seminarId, data) => api.put(`/api/seminars/${seminarId}/presentation-share`, data),
  importSchedule: rows => api.post('/api/seminars/import', { rows }),
  parseImportFile: (file, sheetName = '') => {
    const data = new FormData()
    data.append('file', file)
    const url = '/api/seminars/parse-import-file' + (sheetName ? `?sheet_name=${encodeURIComponent(sheetName)}` : '')
    return api.post(url, data, { timeout: 35000 })
  },
  parseImportText: (text) => api.post('/api/seminars/parse-import-text', { text }),
  reschedule: (changes) => api.post('/api/seminars/reschedule', { changes }),
  getSeminars: () => api.get('/api/seminars'),
  createSeminar: (data) => api.post('/api/seminars', data, { timeout: 35000 }),
  updateSeminar: (id, data) => api.put(`/api/seminars/${id}`, data, { timeout: 35000 }),
  deleteSeminar: (id) => api.delete(`/api/seminars/${id}`),
  toggleInterest: (type, id) => api.post('/api/seminars/interest-toggle', { item_type: type, item_id: id }),
}

export const resourceApi = {
  uploadPdf: file => { const data = new FormData(); data.append('file', file); return api.post('/api/resources/pdf', data, { timeout: 60000 }) },
  getCategories: () => api.get('/api/resources/categories'),
  createCategory: (name) => api.post('/api/resources/categories', { name }),
  deleteCategory: (name) => api.delete(`/api/resources/categories/${encodeURIComponent(name)}`),
  getBooks: (category, q = '') => api.get('/api/resources/books', { params: { ...(category ? { category } : {}), ...(q ? { q } : {}) } }),
  createBook: (data) => api.post('/api/resources/books', data),
  updateBook: (id, data) => api.put(`/api/resources/books/${id}`, data),
  deleteBook: (id) => api.delete(`/api/resources/books/${id}`),
}

export default api

export const personalApi = {
  favorites: () => api.get('/api/favorites'),
  save: (kind, target) => api.put(`/api/favorites/${encodeURIComponent(kind)}/${encodeURIComponent(target)}`),
  remove: (kind, target) => api.delete(`/api/favorites/${encodeURIComponent(kind)}/${encodeURIComponent(target)}`),
  submitFeedback: data => api.post('/api/feedback', data),
  feedback: () => api.get('/api/feedback'),
  myFeedback: () => api.get('/api/feedback/mine'),
  unreadFeedback: () => api.get('/api/feedback/unread'),
  replyFeedback: (id, data) => api.post(`/api/feedback/${id}/replies`, data),
  readReply: id => api.put(`/api/feedback/replies/${id}/read`),
  resolve: (id, resolved) => api.patch(`/api/feedback/${id}`, { resolved }),
}

export const libraryApi = {
  list: (q = '', source = 'all') => api.get('/api/library', { params: { q, source } }),
  refresh: id => api.post(`/api/library/${id}/refresh`, null, { timeout: 25000 }),
  delete: id => api.delete(`/api/library/${id}`),
  remove: id => api.delete(`/api/library/${id}`),
}
export const talkApi = {
  list: () => api.get('/api/talks'),
  parse: data => api.post('/api/talks/parse-email', data),
  create: data => api.post('/api/talks', data),
  update: (id, data) => api.put(`/api/talks/${id}`, data),
  remove: id => api.delete(`/api/talks/${id}`),
  scrapeUrl: (url) => api.post('/api/talks/scrape-url', { url }, { timeout: 35000 }),
}
export const fileApi = {
  upload: file => { const data = new FormData(); data.append('file', file); return api.post('/api/files', data, { timeout: 60000 }) },
  read: url => api.get(url, { responseType: 'blob' }),
}
export const mailboxApi = {
  getConfig: () => api.get('/api/mailbox/config'),
  saveConfig: data => api.post('/api/mailbox/config', data),
  testConfig: data => api.post('/api/mailbox/test', data, { timeout: 15000 }),
  deleteConfig: () => api.delete('/api/mailbox/config'),
  getSmtpConfig: () => api.get('/api/mailbox/smtp-config'),
  saveSmtpConfig: data => api.post('/api/mailbox/smtp-config', data),
  testSmtp: data => api.post('/api/mailbox/test-smtp', data, { timeout: 15000 }),
  sendSeminarNotice: data => api.post('/api/mailbox/send-seminar-notice', data, { timeout: 45000 }),
  getSentEmails: () => api.get('/api/mailbox/sent-emails'),
  getSentEmailDetail: id => api.get(`/api/mailbox/sent-emails/${id}`),
  getEmails: (params = {}) => api.get('/api/mailbox/emails', { params, timeout: 60000 }),
  getEmailDetail: id => api.get(`/api/mailbox/emails/${id}`),
  fetchEmailAttachments: id => api.post(`/api/mailbox/emails/${id}/fetch-attachments`, {}, { timeout: 60000 }),
  clearEmails: () => api.delete('/api/mailbox/emails'),
  deleteEmail: id => api.delete(`/api/mailbox/emails/${id}`),
  syncStream: (onProgress, onDone, onError) => {
    const controller = new AbortController()
    import('./mailboxStream')
      .then(({ openMailboxSyncStream }) => {
        if (!controller.signal.aborted) {
          openMailboxSyncStream(API_BASE_URL, onProgress, onDone, onError, controller)
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          onError?.(err)
        }
      })
    return () => controller.abort()
  }
}

export const noticeApi = {
  list: (params = {}) => api.get('/api/notices', { params }),
  get: (id) => api.get(`/api/notices/${id}`),
  create: (data) => api.post('/api/notices', data),
  batchCreate: (notices) => api.post('/api/notices/batch', { notices }),
  update: (id, data) => api.put(`/api/notices/${id}`, data),
  delete: (id) => api.delete(`/api/notices/${id}`),
  rate: (id, rating) => api.post(`/api/notices/${id}/rate`, { rating }),
}

export const scheduleImportApi = {
  listPending: () => api.get('/api/schedule-imports/pending'),
  createPending: (data) => api.post('/api/schedule-imports/pending', data),
  resolvePending: (id, data) => api.post(`/api/schedule-imports/${id}/resolve`, data),
  deletePending: (id) => api.delete(`/api/schedule-imports/${id}`),
  scrapeUrl: (url) => api.post('/api/schedule-imports/scrape-url', { url }, { timeout: 35000 }),
}

export const zoteroApi = {
  getConfig: () => api.get('/api/zotero/config'),
  saveConfig: (data) => api.put('/api/zotero/config', data),
  clearConfig: () => api.delete('/api/zotero/config'),
  getCollections: () => api.get('/api/zotero/collections'),
  pushPaper: (data) => api.post('/api/zotero/push', data, { timeout: 35000 }),
}


