import { ref } from 'vue'
import { personalApi, resourceApi } from '../api/client'

export const RESOURCE_UNREAD_EVENT = 'resource-unread-updated'
const FORBIDDEN_RECORD_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

const unreadResourceCount = ref(0)
const unreadBookIds = ref(new Set())
const preferredCategory = ref('')

function safeStorageGet(key) {
  if (typeof localStorage === 'undefined') return null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function countDistinctUnread(unreadSet) {
  const distinct = new Set()
  for (const id of unreadSet) {
    distinct.add(String(id))
  }
  return distinct.size
}

function getViewedKey() {
  const token = safeStorageGet('laborbit_token') || safeStorageGet('labhub_token') || 'guest'
  const user = safeStorageGet('laborbit_user') || safeStorageGet('labhub_user') || ''
  let id = 'guest'
  try {
    const parsed = JSON.parse(user)
    if (parsed && typeof parsed === 'object' && parsed.id !== undefined && parsed.id !== null) {
      id = String(parsed.id)
    }
  } catch {}
  return `laborbit_resource_viewed_records_${id}_${token.slice(-8)}`
}

function getViewedRecords() {
  if (typeof window === 'undefined') return Object.create(null)
  try {
    const parsed = JSON.parse(safeStorageGet(getViewedKey()) || '{}')
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return Object.create(null)
    }
    const clean = Object.create(null)
    for (const [k, v] of Object.entries(parsed)) {
      if (!FORBIDDEN_RECORD_KEYS.has(k) && typeof v === 'string') {
        clean[k] = v
      }
    }
    return clean
  } catch {
    return Object.create(null)
  }
}

function saveViewedRecords(records) {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(getViewedKey(), JSON.stringify(records))
  } catch {}
}

export function computeUnreadBooks(books = [], favorites = []) {
  const safeBooks = Array.isArray(books) ? books : []
  const safeFavorites = Array.isArray(favorites) ? favorites : []
  const favMap = new Map()
  for (const f of safeFavorites) {
    if (f && typeof f === 'object' && f.kind === 'book' && f.target !== undefined && f.target !== null) {
      favMap.set(String(f.target), f.saved_at || f.created_at || null)
    }
  }

  const records = getViewedRecords()
  const unreadSet = new Set()
  let firstCategory = ''

  for (const b of safeBooks) {
    if (!b || typeof b !== 'object' || b.id === undefined || b.id === null) continue
    const bookIdStr = String(b.id)
    if (!favMap.has(bookIdStr)) continue

    // 仅当卡片存在明确的 updated_at 时才参与更新判断
    if (!b.updated_at) continue

    const updateTime = new Date(b.updated_at).getTime()
    if (isNaN(updateTime)) continue

    const lastViewed = !FORBIDDEN_RECORD_KEYS.has(bookIdStr) && Object.prototype.hasOwnProperty.call(records, bookIdStr)
      ? records[bookIdStr]
      : null
    if (lastViewed) {
      const viewedTime = new Date(lastViewed).getTime()
      if (!isNaN(viewedTime) && updateTime > viewedTime + 500) {
        unreadSet.add(b.id)
        unreadSet.add(bookIdStr)
        if (!firstCategory && b.category) firstCategory = b.category
      }
    } else {
      // 用户未曾查阅过更新，与收藏时间/创建时间对比
      const savedAt = favMap.get(bookIdStr)
      const baseTime = savedAt ? new Date(savedAt).getTime() : (b.created_at ? new Date(b.created_at).getTime() : 0)
      if (!isNaN(baseTime) && updateTime > baseTime + 1000) {
        unreadSet.add(b.id)
        unreadSet.add(bookIdStr)
        if (!firstCategory && b.category) firstCategory = b.category
      }
    }
  }

  return {
    unreadCount: countDistinctUnread(unreadSet),
    unreadSet,
    preferredCategory: firstCategory
  }
}

export function useResourceUnread() {
  async function refresh() {
    try {
      const token = safeStorageGet('laborbit_token') || safeStorageGet('labhub_token')
      if (!token) {
        unreadResourceCount.value = 0
        unreadBookIds.value = new Set()
        preferredCategory.value = ''
        return
      }

      const [favData, booksData] = await Promise.all([
        personalApi.favorites().catch(() => []),
        resourceApi.getBooks().catch(() => [])
      ])

      const { unreadCount, unreadSet, preferredCategory: cat } = computeUnreadBooks(booksData, favData)
      unreadResourceCount.value = unreadCount
      unreadBookIds.value = unreadSet
      preferredCategory.value = cat

      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent(RESOURCE_UNREAD_EVENT, {
          detail: {
            count: unreadCount,
            category: cat
          }
        }))
      }
    } catch {}
  }

  function markBookAsViewed(bookId) {
    if (bookId === undefined || bookId === null) return
    const strId = String(bookId)
    const numId = Number(bookId)
    if (!unreadBookIds.value.has(strId) && !unreadBookIds.value.has(numId)) {
      return
    }

    // 从未读集合中移除
    unreadBookIds.value.delete(strId)
    if (!Number.isNaN(numId)) unreadBookIds.value.delete(numId)
    unreadResourceCount.value = countDistinctUnread(unreadBookIds.value)

    // 记录最新查阅时间戳
    if (!FORBIDDEN_RECORD_KEYS.has(strId)) {
      const records = getViewedRecords()
      records[strId] = new Date().toISOString()
      saveViewedRecords(records)
    }

    if (unreadResourceCount.value === 0) {
      preferredCategory.value = ''
    }

    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(RESOURCE_UNREAD_EVENT, {
        detail: {
          count: unreadResourceCount.value,
          category: preferredCategory.value
        }
      }))
    }
  }

  function isBookUnread(bookId) {
    if (bookId === undefined || bookId === null) return false
    const strId = String(bookId)
    const numId = Number(bookId)
    return unreadBookIds.value.has(strId) || (!Number.isNaN(numId) && unreadBookIds.value.has(numId))
  }

  return {
    unreadResourceCount,
    unreadBookIds,
    preferredCategory,
    refresh,
    markBookAsViewed,
    isBookUnread
  }
}

const defaultUnreadInstance = useResourceUnread()

export function refreshResourceUnread() {
  return defaultUnreadInstance.refresh()
}

export function hasAnyResourceUnread() {
  return defaultUnreadInstance.unreadResourceCount.value > 0
}
