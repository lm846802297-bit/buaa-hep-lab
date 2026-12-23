import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('./arxivUnread', () => ({
  getCachedArxivUnread: vi.fn(() => ({ unreadCount: 1, hasDirect: false })),
  refreshArxivUnread: vi.fn(async () => ({ unreadCount: 3, hasDirect: true })),
  markArxivFeedViewed: vi.fn(async () => true),
}))
vi.mock('../api/client', () => ({
  noticeApi: { list: vi.fn(async () => [{ id: 1 }, { id: 2 }]) },
}))
vi.mock('./noticeUnread', () => ({
  getUnreadNoticesCount: vi.fn((list) => list.length),
}))
vi.mock('../composables/resourceUnread', () => ({
  refreshResourceUnread: vi.fn(async () => ({ unreadCount: 4, preferredCategory: 'books' })),
}))

import {
  triggerMarkArxivFeedViewed,
  mountDesktopNavbarRuntime,
  mountMobileNavbarRuntime,
  createNavbarGuideController,
} from './navbarRuntime.js'

describe('navbarRuntime', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('mounts desktop and mobile navbar runtimes, reacts to events, and disposes listeners', async () => {
    const listeners = new Map()
    vi.stubGlobal('window', {
      addEventListener: vi.fn((t, fn) => listeners.set(t, fn)),
      removeEventListener: vi.fn((t) => listeners.delete(t)),
    })

    const unreadNoticesCount = { value: 0 }
    const unreadArxivCount = { value: 0 }
    const hasDirectArxiv = { value: false }
    const unreadResourceCount = { value: 0 }
    const refreshUser = vi.fn()
    const initNewUserGuides = vi.fn()

    const desktop = mountDesktopNavbarRuntime({
      unreadNoticesCount,
      unreadArxivCount,
      hasDirectArxiv,
      unreadResourceCount,
      refreshUser,
      initNewUserGuides,
    })

    await new Promise((r) => setTimeout(r, 20))
    expect(refreshUser).toHaveBeenCalledTimes(1)
    expect(initNewUserGuides).toHaveBeenCalledTimes(1)
    expect(unreadNoticesCount.value).toBe(2)
    expect(unreadArxivCount.value).toBe(3)
    expect(hasDirectArxiv.value).toBe(true)

    listeners.get('resource-unread-updated')?.({ detail: { count: 7 } })
    expect(unreadResourceCount.value).toBe(7)
    desktop.dispose()
    expect(listeners.size).toBe(0)

    const preferredCategory = { value: '' }
    const mobile = mountMobileNavbarRuntime({
      unreadArxivCount,
      hasDirectArxiv,
      unreadResourceCount,
      preferredCategory,
    })
    await new Promise((r) => setTimeout(r, 20))
    expect(unreadResourceCount.value).toBe(4)
    expect(preferredCategory.value).toBe('books')
    expect(await triggerMarkArxivFeedViewed()).toBe(true)
    mobile.dispose()
    expect(listeners.size).toBe(0)
  })

  it('guards throwing localStorage in navbar guide controller and handles hover/peek/pin timers', () => {
    vi.useFakeTimers()
    vi.stubGlobal('window', { innerWidth: 1280 })
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(() => { throw new Error('SecurityError') }),
      setItem: vi.fn(() => { throw new Error('SecurityError') }),
    })

    const isHovered = { value: false }
    const isPeeking = { value: false }
    const showPinGuide = { value: false }
    const ctrl = createNavbarGuideController({
      props: { pinned: false },
      isHovered,
      isPeeking,
      showPinGuide,
    })

    expect(() => ctrl.initNewUserGuides()).not.toThrow()
    expect(showPinGuide.value).toBe(true)

    vi.advanceTimersByTime(600)
    expect(isPeeking.value).toBe(true)
    vi.advanceTimersByTime(1800)
    expect(isPeeking.value).toBe(false)

    ctrl.handleMouseEnter()
    expect(isHovered.value).toBe(true)
    ctrl.handleMouseLeave()
    vi.advanceTimersByTime(220)
    expect(isHovered.value).toBe(false)

    ctrl.markPinned()
    expect(showPinGuide.value).toBe(false)
    ctrl.dispose()
  })
})
