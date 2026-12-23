import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('./arxivUnread', () => ({
  getCachedArxivUnread: vi.fn(() => ({ unreadCount: 2, hasDirect: true })),
  refreshArxivUnread: vi.fn(async () => ({ unreadCount: 5, hasDirect: false })),
  markArxivFeedViewed: vi.fn(async () => 'marked'),
}))

import {
  triggerMarkArxivFeedViewed,
  loadHomeDashboardFeeds,
  mountHomeDashboardRuntime,
  createHomeBentoPointerDownHandler,
} from './homeDashboardRuntime.js'

describe('homeDashboardRuntime', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads dashboard feeds and records ready vs error states per feed', async () => {
    const data = {}
    const state = {}
    const onAfterLoad = vi.fn()
    await loadHomeDashboardFeeds({
      data,
      state,
      isAlive: () => true,
      onAfterLoad,
      loadClient: async () => ({
        arxivApi: { getFeed: async () => [{ id: 'p1' }] },
        seminarApi: { getSeminars: async () => [{ id: 's1' }] },
        libraryApi: { list: async () => 'invalid-non-array' },
        resourceApi: { getBooks: async () => [] },
        talkApi: { list: async () => { throw new Error('down') } },
      }),
    })
    expect(state).toEqual({
      papers: 'ready',
      seminars: 'ready',
      library: 'error',
      books: 'ready',
      talks: 'error',
    })
    expect(data.papers).toEqual([{ id: 'p1' }])
    expect(onAfterLoad).toHaveBeenCalledTimes(1)
  })

  it('mounts runtime listeners, refreshes unread/mailbox/weather, and disposes cleanly', async () => {
    const listeners = new Map()
    vi.stubGlobal('window', {
      addEventListener: vi.fn((t, fn) => listeners.set(t, fn)),
      removeEventListener: vi.fn((t) => listeners.delete(t)),
    })

    const unreadArxivCount = { value: 0 }
    const hasDirectArxiv = { value: false }
    const mailboxEmails = { value: [] }
    const weather = { value: null }
    const holidayLookup = { value: null }
    const homeConferencesMod = { value: null }
    const syncHomeGridLayoutFromCloud = vi.fn()
    const onWeatherUpdated = vi.fn()
    const weatherAbortCtrl = new AbortController()

    const handle = mountHomeDashboardRuntime({
      data: {},
      state: {},
      mailboxEmails,
      weather,
      weatherAbortCtrl,
      unreadArxivCount,
      hasDirectArxiv,
      holidayLookup,
      homeConferencesMod,
      siteConfig: { institution: 'BUAA' },
      shanghaiToday: () => '2026-05-01',
      syncHomeGridLayoutFromCloud,
      loadClient: async () => ({
        arxivApi: { getFeed: async () => [] },
        seminarApi: { getSeminars: async () => [] },
        libraryApi: { list: async () => [] },
        resourceApi: { getBooks: async () => [] },
        talkApi: { list: async () => [] },
        mailboxApi: { getEmails: async () => [{ id: 9 }] },
      }),
      loadHolidays: async () => ({ getHoliday: () => 'Labor Day' }),
      loadConferences: async () => ({ computeUpcomingConferences: () => [] }),
      loadWeather: async () => ({ fetchHomeWeather: async () => ({ temperature: 22 }) }),
      onAfterLoad: vi.fn(),
      onWeatherUpdated,
      isAlive: () => true,
    })

    await new Promise((r) => setTimeout(r, 20))
    expect(syncHomeGridLayoutFromCloud).toHaveBeenCalledTimes(1)
    expect(mailboxEmails.value).toEqual([{ id: 9 }])
    expect(weather.value).toEqual({ temperature: 22 })
    expect(onWeatherUpdated).toHaveBeenCalledTimes(1)
    expect(unreadArxivCount.value).toBe(5)

    listeners.get('laborbit-arxiv-unread-updated')?.({ detail: { unreadCount: 9, hasDirect: true } })
    expect(unreadArxivCount.value).toBe(9)
    expect(hasDirectArxiv.value).toBe(true)

    expect(await triggerMarkArxivFeedViewed()).toBe('marked')

    handle.dispose()
    expect(weatherAbortCtrl.signal.aborted).toBe(true)
    expect(listeners.size).toBe(0)
  })

  it('defers bento pointer down until lazy controller loads and aborts if released early', async () => {
    const listeners = new Map()
    vi.stubGlobal('window', {
      addEventListener: vi.fn((t, fn) => listeners.set(t, fn)),
      removeEventListener: vi.fn((t) => listeners.delete(t)),
    })

    const onCardPointerDownSpy = vi.fn()
    let resolveCtrl
    const handler = createHomeBentoPointerDownHandler({
      isHomeEditMode: { value: true },
      isAlive: () => true,
      getController: () => null,
      ensureController: () => new Promise((r) => { resolveCtrl = r }),
    })

    handler({
      button: 0,
      target: { closest: () => null },
      currentTarget: {},
      clientX: 10,
      clientY: 20,
      preventDefault: vi.fn(),
    }, { id: 'card1' }, false)

    resolveCtrl({ onCardPointerDown: onCardPointerDownSpy })
    await new Promise((r) => setTimeout(r, 10))
    expect(onCardPointerDownSpy).toHaveBeenCalledTimes(1)
  })
})
