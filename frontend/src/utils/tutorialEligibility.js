let checkedTutorialToken = null
let tutorialCheckToken = null
let tutorialCheckPromise = null

function tutorialIsCompleted(user) {
  const value = user?.tutorial_completed ?? user?.is_tutorial_completed
  return value === true || value === 1 || value === '1'
}

function cachedTutorialBelongsToUser(cachedUser, user) {
  if (!cachedUser || !user) return false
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
  if (!token) return
  if (checkedTutorialToken === token) return
  if (tutorialCheckPromise && tutorialCheckToken === token) return tutorialCheckPromise

  const promise = (async () => {
    try {
      const { authApi } = await import('../api/client')
      const user = await authApi.getMe()
      const currentToken = localStorage.getItem('labhub_token') || localStorage.getItem('laborbit_token')
      if (!user || currentToken !== token) return

      checkedTutorialToken = token
      if (tutorialIsCompleted(user)) return

      let cachedUser = null
      try {
        cachedUser = JSON.parse(localStorage.getItem('labhub_user') || localStorage.getItem('laborbit_user') || 'null')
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
