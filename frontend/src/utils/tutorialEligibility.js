let checkedTutorialToken = null
let tutorialCheckToken = null
let tutorialCheckPromise = null

export function resetTutorialEligibilityForTest() {
  checkedTutorialToken = null
  tutorialCheckToken = null
  tutorialCheckPromise = null
}

function tutorialIsCompleted(user) {
  if (!user || typeof user !== 'object') return false
  const value = user.tutorial_completed ?? user.is_tutorial_completed
  return value === true || value === 1 || value === '1'
}

function cachedTutorialBelongsToUser(cachedUser, user) {
  if (!cachedUser || typeof cachedUser !== 'object' || Array.isArray(cachedUser) || !user || typeof user !== 'object') return false
  if (cachedUser.id != null && user.id != null) {
    return String(cachedUser.id) === String(user.id)
  }
  return Boolean(
    cachedUser.email &&
    user.email &&
    String(cachedUser.email).trim().toLowerCase() === String(user.email).trim().toLowerCase()
  )
}

export async function runTutorialEligibilityCheck(token, openTutorial) {
  if (!token || typeof openTutorial !== 'function') return
  if (checkedTutorialToken === token) return
  if (tutorialCheckPromise && tutorialCheckToken === token) return tutorialCheckPromise

  const promise = (async () => {
    try {
      const { authApi } = await import('../api/client')
      const user = await authApi.getMe()
      const currentToken = typeof localStorage !== 'undefined'
        ? (localStorage.getItem('labhub_token') || localStorage.getItem('laborbit_token'))
        : null
      if (!user || currentToken !== token) return

      checkedTutorialToken = token
      if (tutorialIsCompleted(user)) return

      let cachedUser = null
      try {
        cachedUser = typeof localStorage !== 'undefined'
          ? JSON.parse(localStorage.getItem('labhub_user') || localStorage.getItem('laborbit_user') || 'null')
          : null
      } catch {}
      if (tutorialIsCompleted(cachedUser) && cachedTutorialBelongsToUser(cachedUser, user)) {
        try {
          await authApi.completeTutorial()
        } catch {}
        return
      }

      openTutorial({ role: user.role, mandatory: true })
    } catch {}
  })()

  tutorialCheckToken = token
  tutorialCheckPromise = promise
  try {
    await promise
  } finally {
    if (tutorialCheckToken === token && tutorialCheckPromise === promise) {
      tutorialCheckToken = null
      tutorialCheckPromise = null
    }
  }
}
