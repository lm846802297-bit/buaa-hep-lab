import { reactive } from 'vue'
export const feedback = reactive({ toasts: [], confirmation: null })
export const MAX_FEEDBACK_TOASTS = 20
let sequence = 0
const toastTimers = new Map()

export function notify(message, type = 'success') {
  const id = ++sequence
  const safeType = typeof type === 'string' && type.trim() ? type.trim() : 'success'
  const safeMessage = String(message ?? '')
  feedback.toasts.push({ id, message: safeMessage, type: safeType })
  while (feedback.toasts.length > MAX_FEEDBACK_TOASTS) {
    const oldest = feedback.toasts.shift()
    if (oldest) {
      const oldestTimer = toastTimers.get(oldest.id)
      if (oldestTimer) {
        clearTimeout(oldestTimer)
        toastTimers.delete(oldest.id)
      }
    }
  }
  const timer = setTimeout(() => dismissToast(id), safeType === 'error' ? 9000 : 5000)
  toastTimers.set(id, timer)
  return id
}

export function dismissToast(id) {
  const timer = toastTimers.get(id)
  if (timer) {
    clearTimeout(timer)
    toastTimers.delete(id)
  }
  feedback.toasts = feedback.toasts.filter(t => t.id !== id)
}

export function confirmAction(message, { title = '确认操作', confirmLabel = '确认', danger = false } = {}) {
  feedback.confirmation?.resolve(false)
  return new Promise(resolve => {
    feedback.confirmation = {
      message: String(message ?? ''),
      title: String(title ?? '确认操作'),
      confirmLabel: String(confirmLabel ?? '确认'),
      danger: Boolean(danger),
      resolve,
    }
  })
}

export function answerConfirmation(answer) {
  const current = feedback.confirmation
  feedback.confirmation = null
  current?.resolve(Boolean(answer))
}
