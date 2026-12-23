const NOTICES_READ_EVENT = 'labhub-notices-read'
const ARXIV_UNREAD_EVENT = 'laborbit-arxiv-unread-updated'
const RESOURCE_UNREAD_EVENT = 'resource-unread-updated'

let arxivUnreadModPromise = null
function loadArxivUnreadMod() {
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

export function mountDesktopNavbarRuntime({
  unreadNoticesCount,
  unreadArxivCount,
  hasDirectArxiv,
  unreadResourceCount,
  refreshUser,
  initNewUserGuides,
}) {
  let alive = true

  function handleResourceUnreadState(e) {
    unreadResourceCount.value = Number(e?.detail?.count || 0)
  }

  function handleArxivUnreadState(e) {
    if (e?.detail) {
      unreadArxivCount.value = Number(e.detail.unreadCount || 0)
      hasDirectArxiv.value = Boolean(e.detail.hasDirect)
      return
    }
    loadArxivUnreadMod().then((mod) => {
      if (!alive) return
      const summary = mod?.getCachedArxivUnread?.()
      if (!summary) return
      unreadArxivCount.value = Number(summary.unreadCount || 0)
      hasDirectArxiv.value = Boolean(summary.hasDirect)
    })
  }

  async function refreshUnreadArxivState() {
    try {
      const mod = await loadArxivUnreadMod()
      if (!alive || !mod) return
      const summary = await mod.refreshArxivUnread()
      if (!alive) return
      unreadArxivCount.value = Number(summary.unreadCount || 0)
      hasDirectArxiv.value = Boolean(summary.hasDirect)
    } catch {}
  }

  async function refreshUnreadNotices() {
    try {
      const [{ noticeApi }, mod] = await Promise.all([
        import('../api/client'),
        import('./noticeUnread'),
      ])
      const list = await noticeApi.list({ active_only: true })
      if (alive && Array.isArray(list) && mod?.getUnreadNoticesCount) {
        unreadNoticesCount.value = mod.getUnreadNoticesCount(list)
      }
    } catch {}
  }

  function refreshResourceUnread() {
    import('../composables/resourceUnread')
      .then((mod) => mod?.refreshResourceUnread?.())
      .catch(() => {})
  }

  refreshUser()
  refreshUnreadNotices()
  loadArxivUnreadMod().then((mod) => {
    if (!alive) return
    const initialArxiv = mod?.getCachedArxivUnread?.()
    if (initialArxiv) {
      unreadArxivCount.value = initialArxiv.unreadCount
      hasDirectArxiv.value = initialArxiv.hasDirect
    }
    refreshUnreadArxivState()
  })
  refreshResourceUnread()
  initNewUserGuides()

  window.addEventListener('account-updated', refreshUser)
  window.addEventListener(NOTICES_READ_EVENT, refreshUnreadNotices)
  window.addEventListener('notices-updated', refreshUnreadNotices)
  window.addEventListener(ARXIV_UNREAD_EVENT, handleArxivUnreadState)
  window.addEventListener('arxiv-feed-updated', refreshUnreadArxivState)
  window.addEventListener(RESOURCE_UNREAD_EVENT, handleResourceUnreadState)

  return {
    refreshUnreadNotices,
    refreshResourceUnread,
    dispose() {
      alive = false
      window.removeEventListener('account-updated', refreshUser)
      window.removeEventListener(NOTICES_READ_EVENT, refreshUnreadNotices)
      window.removeEventListener('notices-updated', refreshUnreadNotices)
      window.removeEventListener(ARXIV_UNREAD_EVENT, handleArxivUnreadState)
      window.removeEventListener('arxiv-feed-updated', refreshUnreadArxivState)
      window.removeEventListener(RESOURCE_UNREAD_EVENT, handleResourceUnreadState)
    },
  }
}

export function mountMobileNavbarRuntime({
  unreadArxivCount,
  hasDirectArxiv,
  unreadResourceCount,
  preferredCategory,
}) {
  let alive = true

  function refreshResourceUnread() {
    import('../composables/resourceUnread')
      .then(async (mod) => {
        const res = await mod?.refreshResourceUnread?.()
        if (alive && res) {
          unreadResourceCount.value = Number(res.unreadCount || 0)
          preferredCategory.value = res.preferredCategory || ''
        }
      })
      .catch(() => {})
  }

  function handleArxivUnreadState(e) {
    if (e?.detail) {
      unreadArxivCount.value = Number(e.detail.unreadCount || 0)
      hasDirectArxiv.value = Boolean(e.detail.hasDirect)
      return
    }
    loadArxivUnreadMod().then((mod) => {
      if (!alive) return
      const summary = mod?.getCachedArxivUnread?.()
      if (!summary) return
      unreadArxivCount.value = Number(summary.unreadCount || 0)
      hasDirectArxiv.value = Boolean(summary.hasDirect)
    })
  }

  async function refreshUnreadArxivState() {
    try {
      const mod = await loadArxivUnreadMod()
      if (!alive || !mod) return
      const summary = await mod.refreshArxivUnread()
      if (!alive) return
      unreadArxivCount.value = Number(summary.unreadCount || 0)
      hasDirectArxiv.value = Boolean(summary.hasDirect)
    } catch {}
  }

  function handleResourceUnreadState(e) {
    if (e?.detail) {
      unreadResourceCount.value = Number(e.detail.count || 0)
      preferredCategory.value = e.detail.category || ''
    }
  }

  loadArxivUnreadMod().then((mod) => {
    if (!alive) return
    const initialArxiv = mod?.getCachedArxivUnread?.()
    if (initialArxiv) {
      unreadArxivCount.value = initialArxiv.unreadCount
      hasDirectArxiv.value = initialArxiv.hasDirect
    }
    refreshUnreadArxivState()
  })
  refreshResourceUnread()

  window.addEventListener(ARXIV_UNREAD_EVENT, handleArxivUnreadState)
  window.addEventListener('arxiv-feed-updated', refreshUnreadArxivState)
  window.addEventListener(RESOURCE_UNREAD_EVENT, handleResourceUnreadState)

  return {
    refreshResourceUnread,
    dispose() {
      alive = false
      window.removeEventListener(ARXIV_UNREAD_EVENT, handleArxivUnreadState)
      window.removeEventListener('arxiv-feed-updated', refreshUnreadArxivState)
      window.removeEventListener(RESOURCE_UNREAD_EVENT, handleResourceUnreadState)
    },
  }
}

const PEEK_STORAGE_KEY = 'labhub_sidebar_peeked'
const PIN_GUIDE_STORAGE_KEY = 'labhub_pin_guided'

export function createNavbarGuideController({ props, isHovered, isPeeking, showPinGuide }) {
  let leaveTimer = null
  let peekTimer = null
  let peekRetractTimer = null

  function checkPinGuideState() {
    if (typeof window === 'undefined') return
    let hasPinGuided = false
    try { hasPinGuided = typeof localStorage !== 'undefined' && localStorage.getItem(PIN_GUIDE_STORAGE_KEY) === 'true' } catch {}
    showPinGuide.value = !hasPinGuided && !props.pinned
  }

  function initNewUserGuides() {
    if (typeof window === 'undefined') return
    checkPinGuideState()
    if (window.innerWidth <= 768 || props.pinned) return
    let hasPeeked = false
    try { hasPeeked = typeof localStorage !== 'undefined' && localStorage.getItem(PEEK_STORAGE_KEY) === 'true' } catch {}
    if (!hasPeeked) {
      peekTimer = setTimeout(() => {
        if (!isHovered.value && !props.pinned) {
          isPeeking.value = true
          peekRetractTimer = setTimeout(() => {
            isPeeking.value = false
            try { localStorage.setItem(PEEK_STORAGE_KEY, 'true') } catch {}
          }, 1800)
        } else {
          try { localStorage.setItem(PEEK_STORAGE_KEY, 'true') } catch {}
        }
      }, 600)
    }
  }

  function handleMouseEnter() {
    if (peekRetractTimer) {
      clearTimeout(peekRetractTimer)
      peekRetractTimer = null
    }
    isPeeking.value = false
    try { localStorage.setItem(PEEK_STORAGE_KEY, 'true') } catch {}
    if (leaveTimer) {
      clearTimeout(leaveTimer)
      leaveTimer = null
    }
    isHovered.value = true
    checkPinGuideState()
  }

  function handleMouseLeave() {
    if (leaveTimer) clearTimeout(leaveTimer)
    leaveTimer = setTimeout(() => {
      isHovered.value = false
    }, 220)
  }

  function markPinned() {
    isPeeking.value = false
    showPinGuide.value = false
    try { localStorage.setItem(PIN_GUIDE_STORAGE_KEY, 'true') } catch {}
  }

  function dispose() {
    if (leaveTimer) clearTimeout(leaveTimer)
    if (peekTimer) clearTimeout(peekTimer)
    if (peekRetractTimer) clearTimeout(peekRetractTimer)
    leaveTimer = null
    peekTimer = null
    peekRetractTimer = null
  }

  return { checkPinGuideState, initNewUserGuides, handleMouseEnter, handleMouseLeave, markPinned, dispose }
}
