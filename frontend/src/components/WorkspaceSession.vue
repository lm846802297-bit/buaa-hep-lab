<script setup>
import { onBeforeUnmount, onMounted } from 'vue'

let stopPresence = null
let alive = true

onMounted(() => {
  import('../composables/usePresence')
    .then(({ startPresenceSession }) => {
      if (!alive) return
      stopPresence = startPresenceSession()
    })
    .catch(() => {})
})

onBeforeUnmount(() => {
  alive = false
  stopPresence?.()
  stopPresence = null
})
</script>
<template><span hidden aria-hidden="true"></span></template>
