import { afterEach, describe, expect, it, vi } from 'vitest'
import { demoAxiosAdapter, initDemoStorage, resetDemoStorage } from './demoAdapter.js'

function createMemStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

describe('demoAdapter', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('handles arXiv feed, resource category lifecycle, malformed URI encoding, and storage reset safely', async () => {
    const store = createMemStorage()
    const reload = vi.fn()
    vi.stubGlobal('localStorage', store)
    vi.stubGlobal('window', { location: { reload } })

    initDemoStorage(true)
    const feed = await demoAxiosAdapter({ url: '/api/arxiv/feed', method: 'get' })
    expect(feed.status).toBe(200)
    expect(Array.isArray(feed.data)).toBe(true)

    const created = await demoAxiosAdapter({
      url: '/api/resources/categories',
      method: 'post',
      data: JSON.stringify({ name: '  测试\n分类  ' }),
    })
    expect(created.status).toBe(200)
    expect(created.data.name).toBe('测试 分类')

    const badDelete = await demoAxiosAdapter({
      url: '/api/resources/categories/%E0%A4%A',
      method: 'delete',
    })
    expect(badDelete.status).toBe(400)

    const delDefault = await demoAxiosAdapter({
      url: `/api/resources/categories/${encodeURIComponent('教材')}`,
      method: 'delete',
    })
    expect(delDefault.status).toBe(400)

    const delCreated = await demoAxiosAdapter({
      url: `/api/resources/categories/${encodeURIComponent('测试 分类')}`,
      method: 'delete',
    })
    expect(delCreated.status).toBe(200)
    expect(delCreated.data.success).toBe(true)

    await resetDemoStorage()
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
