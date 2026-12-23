import { DEMO_MEMBERS } from './demoMembers.js'
import { isDemoMode } from './isDemoFlag.js'

export { isDemoMode }

/**
 * 初始化演示环境：自动注入体验凭据，免密直通主看板
 * 默认进入管理员（李华 - 导师）视角
 */
export function initDemoAuth() {
  if (!isDemoMode() || typeof localStorage === 'undefined') return

  try {
    const existingToken = localStorage.getItem('labhub_token')
    if (!existingToken || existingToken.startsWith('demo_')) {
      const defaultUser = DEMO_MEMBERS[0]
      localStorage.setItem('labhub_token', 'demo_jwt_token_laborbit_experience')
      if (!localStorage.getItem('labhub_user') || existingToken !== 'demo_jwt_token_laborbit_experience') {
        localStorage.setItem('labhub_user', JSON.stringify(defaultUser))
      }
    }
  } catch {}
}

/**
 * 演示模式下切换体验身份（管理员 vs 普通成员）
 */
export function switchDemoRole(role = 'admin') {
  let targetUser = null
  if (role === 'admin' || role === 'teacher') {
    targetUser = DEMO_MEMBERS.find(m => m.role === 'admin') || DEMO_MEMBERS[0]
  } else {
    targetUser = DEMO_MEMBERS.find(m => m.role === 'member') || DEMO_MEMBERS[1]
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem('labhub_user', JSON.stringify(targetUser))
      localStorage.setItem('labhub_token', 'demo_jwt_token_laborbit_experience')
    } catch {}
  }
  return targetUser
}
