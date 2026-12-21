<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useNoticeScanState } from '../composables/useNoticeScanState'

const NoticeScanBannerPanel = defineAsyncComponent(() => import('./NoticeScanBannerPanel.vue'))

const {
  isNoticeScanning,
  hasUnreadNoticeResults,
  showNoticeScanModal,
} = useNoticeScanState()

const isVisible = computed(() => {
  if (showNoticeScanModal.value) return false
  return isNoticeScanning.value || hasUnreadNoticeResults.value
})
</script>

<template>
  <Transition name="scan-banner-slide">
    <NoticeScanBannerPanel v-if="isVisible" />
  </Transition>
</template>

<style scoped>
.scan-banner-slide-enter-active,
.scan-banner-slide-leave-active {
  transition: transform 0.28s cubic-bezier(0.2, 0, 0, 1), opacity 0.22s ease;
}

.scan-banner-slide-enter-from,
.scan-banner-slide-leave-to {
  transform: translateY(18px);
  opacity: 0;
}
</style>
