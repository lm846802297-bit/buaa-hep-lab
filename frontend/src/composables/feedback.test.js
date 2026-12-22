import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_FEEDBACK_TOASTS,
  answerConfirmation,
  confirmAction,
  dismissToast,
  feedback,
  notify,
} from './feedback'

describe('composables/feedback', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    feedback.toasts = []
    feedback.confirmation = null
  })

  afterEach(() => {
    feedback.toasts = []
    feedback.confirmation = null
    vi.useRealTimers()
  })

  it('auto-dismisses toasts, clears timers on manual dismiss, and caps concurrent toasts', () => {
    const id = notify('Saved', 'success')
    expect(feedback.toasts).toHaveLength(1)
    dismissToast(id)
    expect(feedback.toasts).toHaveLength(0)

    for (let i = 0; i < MAX_FEEDBACK_TOASTS + 5; i++) {
      notify(`msg-${i}`, 'error')
    }
    expect(feedback.toasts).toHaveLength(MAX_FEEDBACK_TOASTS)
    expect(feedback.toasts[0].message).toBe('msg-5')

    vi.advanceTimersByTime(9000)
    expect(feedback.toasts).toHaveLength(0)
  })

  it('resolves prior pending confirmation as false when superseded and coerces answers to boolean', async () => {
    const p1 = confirmAction('First?', { danger: true })
    const p2 = confirmAction('Second?')
    await expect(p1).resolves.toBe(false)

    answerConfirmation(1)
    await expect(p2).resolves.toBe(true)
    expect(feedback.confirmation).toBeNull()
  })
})
