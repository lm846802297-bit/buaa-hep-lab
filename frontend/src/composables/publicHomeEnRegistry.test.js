import { afterEach, describe, expect, it } from 'vitest'
import {
  ensurePublicHomeEnMessages,
  publicHomeEnMessages,
  registerPublicHomeEnMessages,
} from './publicHomeEnRegistry'

describe('composables/publicHomeEnRegistry', () => {
  afterEach(() => {
    publicHomeEnMessages.value = null
  })

  it('ignores non-plain objects and arrays when registering English messages', () => {
    registerPublicHomeEnMessages(null)
    registerPublicHomeEnMessages(['not', 'plain'])
    registerPublicHomeEnMessages('bad')
    expect(publicHomeEnMessages.value).toBeNull()

    const custom = { hero: { title: 'Beyond Gravity' } }
    registerPublicHomeEnMessages(custom)
    expect(publicHomeEnMessages.value).toBe(custom)
  })

  it('lazily loads the English bundle once via ensurePublicHomeEnMessages', async () => {
    publicHomeEnMessages.value = null
    const loaded = await ensurePublicHomeEnMessages()
    expect(loaded).toBeTruthy()
    expect(typeof loaded).toBe('object')
    expect(Array.isArray(loaded)).toBe(false)
    expect(await ensurePublicHomeEnMessages()).toBe(loaded)
  })
})
