import { accountApi } from '../api/client'

export async function runHomeGridCloudSync({
  uploadLocalIfCloudEmpty = false,
  hasCustomLayout,
  slot1Config,
  rightGridConfig,
  DEFAULT_SLOT1_LAYOUT,
  DEFAULT_RIGHT_GRID_LAYOUT,
  HOME_CUSTOM_LAYOUT_ACTIVE_KEY,
  HOME_GRID_STORAGE_KEY,
  HOME_GRID_CHANGED_EVENT,
  applyParsedLayout,
}) {
  try {
    const res = await accountApi.getHomeLayout()
    if (res && res.has_custom_layout && res.layout && typeof res.layout === 'object') {
      hasCustomLayout.value = true
      const sanitized = applyParsedLayout(res.layout) || {
        slot1: slot1Config.value,
        rightGrid: rightGridConfig.value,
      }
      try {
        localStorage.setItem(HOME_CUSTOM_LAYOUT_ACTIVE_KEY, 'true')
        localStorage.setItem(HOME_GRID_STORAGE_KEY, JSON.stringify(sanitized))
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          window.dispatchEvent(new CustomEvent(HOME_GRID_CHANGED_EVENT, { detail: sanitized }))
        }
      } catch {}
      return { slot1: slot1Config.value, rightGrid: rightGridConfig.value }
    } else if (res && !res.has_custom_layout) {
      if (uploadLocalIfCloudEmpty && hasCustomLayout.value) {
        await accountApi.saveHomeLayout({
          slot1: slot1Config.value,
          rightGrid: rightGridConfig.value,
          updatedAt: Date.now(),
        })
      } else if (!uploadLocalIfCloudEmpty && hasCustomLayout.value) {
        hasCustomLayout.value = false
        slot1Config.value = JSON.parse(JSON.stringify(DEFAULT_SLOT1_LAYOUT))
        rightGridConfig.value = JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT))
        try {
          localStorage.removeItem(HOME_CUSTOM_LAYOUT_ACTIVE_KEY)
          localStorage.removeItem(HOME_GRID_STORAGE_KEY)
          if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            window.dispatchEvent(new CustomEvent(HOME_GRID_CHANGED_EVENT, {
              detail: { slot1: slot1Config.value, rightGrid: rightGridConfig.value },
            }))
          }
        } catch {}
      }
    }
  } catch {
    // 静默降级：网络故障或离线环境不阻断页面渲染
  }
  return null
}
