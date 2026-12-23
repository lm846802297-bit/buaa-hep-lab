import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getMeMock = vi.fn()
const completeTutorialMock = vi.fn()

vi.mock('../api/client', () => ({
  authApi: {
    getMe: (...args) => getMeMock(...args),
    completeTutorial: (...args) => completeTutorialMock(...args),
  },
}))

import {
  resetTutorialEligibilityForTest,
  runTutorialEligibilityCheck,
} from './tutorialEligibility.js'

describe('tutorialEligibility', () => {
  beforeEach(() => {
    resetTutorialEligibilityForTest()
    getMeMock.mockReset()
    completeTutorialMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('opens mandatory tutorial for uncompleted user and deduplicates per token', async () => {
    vi.stubGlobal('localStorage', {
      getItem: (k) => (k === 'labhub_token' ? 'tok-1' : null),
    })
    getMeMock.mockResolvedValue({ id: 10, role: 'member', tutorial_completed: false })

    const openTutorial = vi.fn()
    await runTutorialEligibilityCheck('tok-1', openTutorial)
    await runTutorialEligibilityCheck('tok-1', openTutorial)
    expect(getMeMock).toHaveBeenCalledTimes(1)
    expect(openTutorial).toHaveBeenCalledWith({ role: 'member', mandatory: true })
  })

  it('syncs backend completion when matching cached user completed tutorial, but ignores array/mismatched cache', async () => {
    // Matching cached user
    vi.stubGlobal('localStorage', {
      getItem: (k) => {
        if (k === 'labhub_token') return 'tok-2'
        if (k === 'labhub_user') return JSON.stringify({ id: 20, tutorial_completed: 1 })
        return null
      },
    })
    getMeMock.mockResolvedValue({ id: 20, role: 'member', tutorial_completed: 0 })
    completeTutorialMock.mockResolvedValue({ ok: true })
    const openTutorial = vi.fn()
    await runTutorialEligibilityCheck('tok-2', openTutorial)
    expect(completeTutorialMock).toHaveBeenCalledTimes(1)
    expect(openTutorial).not.toHaveBeenCalled()

    // Array cached user should not suppress tutorial
    resetTutorialEligibilityForTest()
    vi.stubGlobal('localStorage', {
      getItem: (k) => {
        if (k === 'labhub_token') return 'tok-3'
        if (k === 'labhub_user') return '[]'
        return null
      },
    })
    getMeMock.mockResolvedValue({ id: 30, role: 'admin', tutorial_completed: false })
    await runTutorialEligibilityCheck('tok-3', openTutorial)
    expect(openTutorial).toHaveBeenCalledWith({ role: 'admin', mandatory: true })
  })
})
