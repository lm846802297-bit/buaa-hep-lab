import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  closeTutorial,
  currentStepIndex,
  currentSubStepIndex,
  isMandatory,
  openTutorial,
  registerTutorialSubStepResolver,
  setUserRole,
  showTutorial,
  useTutorialState,
  userRole,
} from './tutorialState'

describe('composables/tutorialState', () => {
  afterEach(() => {
    closeTutorial()
    registerTutorialSubStepResolver(null)
    setUserRole('student')
    vi.unstubAllGlobals()
  })

  it('blocks opening on /login or /setup and handles null/control-char role inputs safely', () => {
    vi.stubGlobal('window', { location: { pathname: '/login', hash: '' } })
    openTutorial({ role: 'teacher', mandatory: true })
    expect(showTutorial.value).toBe(false)

    vi.stubGlobal('window', { location: { pathname: '/hub', hash: '' } })
    openTutorial(null)
    expect(showTutorial.value).toBe(true)
    expect(userRole.value).toBe('student')
    expect(isMandatory.value).toBe(false)

    setUserRole('admin\r\n')
    expect(userRole.value).toBe('student')
    setUserRole('teacher')
    expect(userRole.value).toBe('teacher')
  })

  it('supports custom sub-step resolver and falls back to home_pin_sidebar at step 0/0', () => {
    const state = useTutorialState()
    currentStepIndex.value = 0
    currentSubStepIndex.value = 0
    expect(state.currentSubStep.value).toEqual({ id: 'home_pin_sidebar' })

    registerTutorialSubStepResolver(() => ({ id: 'custom_step' }))
    expect(state.currentSubStep.value).toEqual({ id: 'custom_step' })

    registerTutorialSubStepResolver('not-a-function')
    expect(state.currentSubStep.value).toEqual({ id: 'home_pin_sidebar' })
  })
})
