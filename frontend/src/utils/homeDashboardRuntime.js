const ARXIV_UNREAD_EVENT = 'laborbit-arxiv-unread-updated'

let arxivUnreadModPromise = null
export function loadArxivUnreadMod() {
  if (!arxivUnreadModPromise) {
    arxivUnreadModPromise = import('./arxivUnread').catch(() => {
      arxivUnreadModPromise = null
      return null
    })
  }
  return arxivUnreadModPromise
}

export function triggerMarkArxivFeedViewed() {
  return loadArxivUnreadMod().then((mod) => mod?.markArxivFeedViewed?.()).catch(() => {})
}

export async function loadHomeDashboardFeeds({ data, state, loadClient = () => import('../api/client'), isAlive, onAfterLoad }) {
  const { arxivApi, libraryApi, resourceApi, seminarApi, talkApi } = await loadClient()
  if (!isAlive()) return
  const api = {
    papers: () => arxivApi.getFeed('all'),
    seminars: seminarApi.getSeminars,
    library: () => libraryApi.list('', 'all'),
    books: resourceApi.getBooks,
    talks: talkApi.list,
  }
  await Promise.all(Object.keys(api).map(async (key) => {
    state[key] = 'loading'
    try {
      const res = await api[key]()
      if (!isAlive()) return
      if (!Array.isArray(res)) throw new Error('Invalid response')
      data[key] = res
      state[key] = 'ready'
    } catch {
      if (isAlive()) state[key] = 'error'
    }
  }))
  onAfterLoad?.()
}

export function mountHomeDashboardRuntime({
  data,
  state,
  mailboxEmails,
  weather,
  weatherAbortCtrl = null,
  unreadArxivCount,
  hasDirectArxiv,
  holidayLookup,
  homeConferencesMod,
  siteConfig,
  shanghaiToday,
  syncHomeGridLayoutFromCloud,
  loadClient = () => import('../api/client'),
  loadHolidays,
  loadConferences,
  loadWeather,
  onAfterLoad,
  onWeatherUpdated,
  isAlive,
}) {
  const activeWeatherCtrl = weatherAbortCtrl || new AbortController()

  function handleArxivUnreadState(e) {
    if (e?.detail) {
      unreadArxivCount.value = Number(e.detail.unreadCount || 0)
      hasDirectArxiv.value = Boolean(e.detail.hasDirect)
      return
    }
    loadArxivUnreadMod().then((mod) => {
      const summary = mod?.getCachedArxivUnread?.()
      if (!isAlive() || !summary) return
      unreadArxivCount.value = Number(summary.unreadCount || 0)
      hasDirectArxiv.value = Boolean(summary.hasDirect)
    })
  }

  loadHomeDashboardFeeds({ data, state, loadClient, isAlive, onAfterLoad })
  loadHolidays().then(({ getHoliday: lookup }) => { if (isAlive()) holidayLookup.value = lookup }).catch(() => {})
  loadConferences().then((mod) => { if (isAlive()) homeConferencesMod.value = mod }).catch(() => {})
  syncHomeGridLayoutFromCloud()
  window.addEventListener(ARXIV_UNREAD_EVENT, handleArxivUnreadState)

  loadArxivUnreadMod().then(async (mod) => {
    if (!isAlive() || !mod) return
    const initialArxiv = mod.getCachedArxivUnread()
    unreadArxivCount.value = initialArxiv.unreadCount
    hasDirectArxiv.value = initialArxiv.hasDirect
    const s = await mod.refreshArxivUnread()
    if (!isAlive() || !s) return
    unreadArxivCount.value = s.unreadCount
    hasDirectArxiv.value = s.hasDirect
  }).catch(() => {})

  loadClient()
    .then(({ mailboxApi }) => mailboxApi.getEmails({ refresh: false }))
    .then((res) => {
      if (isAlive() && Array.isArray(res)) mailboxEmails.value = res
    })
    .catch(() => {})

  loadWeather()
    .then(({ fetchHomeWeather }) => fetchHomeWeather({
      institution: siteConfig.institution,
      todayStr: shanghaiToday(),
      signal: activeWeatherCtrl?.signal,
    }))
    .then((result) => {
      if (!isAlive() || !result) return
      weather.value = result
      onWeatherUpdated?.()
    })
    .catch(() => {})

  return {
    reloadFeeds: () => loadHomeDashboardFeeds({ data, state, loadClient, isAlive, onAfterLoad }),
    dispose() {
      activeWeatherCtrl?.abort()
      window.removeEventListener(ARXIV_UNREAD_EVENT, handleArxivUnreadState)
    },
  }
}

export function createHomeBentoPointerDownHandler({
  isHomeEditMode,
  isAlive,
  getController,
  ensureController,
}) {
  return function onCardPointerDown(e, item, isSlot1 = false) {
    if (!isHomeEditMode.value || e.button !== 0) return
    const existing = getController()
    if (existing) {
      existing.onCardPointerDown(e, item, isSlot1)
      return
    }
    if (e.target.closest('button')) return
    let releasedBeforeLoad = false
    const markReleased = () => { releasedBeforeLoad = true }
    window.addEventListener('pointerup', markReleased, { once: true })
    window.addEventListener('pointercancel', markReleased, { once: true })
    const snapshotEvent = {
      button: e.button,
      target: e.target,
      currentTarget: e.currentTarget,
      clientX: e.clientX,
      clientY: e.clientY,
      preventDefault: () => e.preventDefault(),
    }
    ensureController()
      .then((ctrl) => {
        if (isAlive() && isHomeEditMode.value && !releasedBeforeLoad && ctrl) {
          ctrl.onCardPointerDown(snapshotEvent, item, isSlot1)
        }
      })
      .finally(() => {
        window.removeEventListener('pointerup', markReleased)
        window.removeEventListener('pointercancel', markReleased)
      })
  }
}
