import { shallowRef } from 'vue'

export const publicHomeEnMessages = shallowRef(null)
let enMessagesPromise = null

export function registerPublicHomeEnMessages(messages) {
  if (messages && typeof messages === 'object' && !Array.isArray(messages)) {
    publicHomeEnMessages.value = messages
  }
}

export function ensurePublicHomeEnMessages() {
  if (publicHomeEnMessages.value) {
    return Promise.resolve(publicHomeEnMessages.value)
  }
  if (!enMessagesPromise) {
    enMessagesPromise = import('../content/publicHomeI18nEn.js')
      .then((mod) => {
        if (mod?.publicHomeI18nEn && typeof mod.publicHomeI18nEn === 'object' && !Array.isArray(mod.publicHomeI18nEn)) {
          publicHomeEnMessages.value = mod.publicHomeI18nEn
        }
        return publicHomeEnMessages.value
      })
      .catch(() => {
        enMessagesPromise = null
        return null
      })
  }
  return enMessagesPromise
}
