<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'

const props = defineProps({ user: Object })
const hasError = ref(false)
const privateUrl = ref('')
let revision = 0
function releasePrivateUrl() {
  if (privateUrl.value) URL.revokeObjectURL(privateUrl.value)
  privateUrl.value = ''
}

function safeAvatarUrl(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return ''
  if (trimmed.startsWith('/')) {
    return (!trimmed.startsWith('//') && !trimmed.includes('\\')) ? trimmed : ''
  }
  if (/^data:image\/(?:png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(trimmed)) return trimmed
  try {
    const parsed = new URL(trimmed)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'blob:') ? trimmed : ''
  } catch {
    return ''
  }
}

const avatarUrl = computed(() => {
  const av = props.user?.avatar
  if (!av) return ''
  if (typeof av === 'string' && av.startsWith('/api/files/')) return privateUrl.value
  return safeAvatarUrl(av)
})

watch(() => props.user?.avatar, async av => {
  const current = ++revision
  releasePrivateUrl()
  hasError.value = false
  if (!av?.startsWith('/api/files/')) return
  try {
    const { fileApi } = await import('../api/client')
    const blob = await fileApi.read(av)
    if (current === revision) privateUrl.value = URL.createObjectURL(blob)
  } catch { if (current === revision) hasError.value = true }
}, { immediate: true })
onBeforeUnmount(() => { revision++; releasePrivateUrl() })

function handleError() {
  hasError.value = true
}
</script>

<template>
  <img 
    v-if="avatarUrl && !hasError" 
    class="user-avatar-image" 
    :src="avatarUrl" 
    alt="用户头像" 
    loading="lazy" 
    @error="handleError" 
  />
  <span v-else>{{ (user?.nickname || user?.real_name || user?.name || '?').slice(0, 1) }}</span>
</template>

<style scoped>
.user-avatar-image {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}
</style>
