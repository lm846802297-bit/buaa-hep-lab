<script setup>
import { defineAsyncComponent } from 'vue'
import AppIcon from './AppIcon.vue'

const HomeWidgetRenderer = defineAsyncComponent(() => import('./widgets/HomeWidgetRenderer.vue'))

defineProps({
  isPointerDragging: { type: Boolean, default: false },
  dragItem: { type: Object, default: null },
  dragPointerPos: { type: Object, required: true },
  dragCardRect: { type: Object, required: true },
  isOverDeleteZone: { type: Boolean, default: false },
  widgetCommonProps: { type: Object, required: true },
})

const emit = defineEmits(['delete-zone-el'])

function setDeleteZoneEl(el) {
  emit('delete-zone-el', el || null)
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isPointerDragging && dragItem"
      class="bento-drag-floating-card"
      :class="[`widget-kind-${dragItem.widgetId}`, `widget-size-${dragItem.size}`]"
      :style="{
        left: `${dragPointerPos.x - dragCardRect.offsetX}px`,
        top: `${dragPointerPos.y - dragCardRect.offsetY}px`,
        width: `${dragCardRect.width}px`,
        height: `${dragCardRect.height}px`
      }"
    >
      <HomeWidgetRenderer
        :widget-id="dragItem.widgetId"
        :size="dragItem.size"
        :is-edit-mode="false"
        v-bind="widgetCommonProps"
      />
    </div>
  </Teleport>

  <Teleport to="body">
    <Transition name="delete-zone-slide">
      <div
        v-if="isPointerDragging"
        :ref="setDeleteZoneEl"
        class="home-drag-delete-zone"
        :class="{ 'is-active': isOverDeleteZone }"
      >
        <span class="delete-icon">
          <AppIcon name="trash" :size="20" />
        </span>
        <span>{{ isOverDeleteZone ? '松开即删除此小组件' : '移到此处删除' }}</span>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 浮动跟随指针的 3D 卡片 */
.bento-drag-floating-card {
  position: fixed !important;
  z-index: 99999 !important;
  pointer-events: none !important;
  transform: scale(1.04) rotate(1.2deg);
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.55), 0 0 0 1.5px color-mix(in srgb, var(--accent, #b89bf8) 75%, transparent);
  border-radius: 16px;
  overflow: hidden;
  opacity: 0.95;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

/* 底部“移到此处删除”悬浮胶囊区 */
.home-drag-delete-zone {
  position: fixed;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 99998;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 28px;
  border-radius: 999px;
  background: rgba(30, 20, 30, 0.85);
  border: 1.5px dashed rgba(239, 68, 68, 0.45);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  color: #fca5a5;
  font-size: 14px;
  font-weight: 500;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
  transition: all 0.24s cubic-bezier(0.2, 0, 0, 1);
  pointer-events: auto;
  user-select: none;
}

.home-drag-delete-zone.is-active {
  background: rgba(220, 38, 38, 0.9);
  border-color: #ef4444;
  color: #ffffff;
  transform: translateX(-50%) scale(1.1);
  box-shadow: 0 16px 40px rgba(239, 68, 68, 0.5), 0 0 20px rgba(239, 68, 68, 0.35);
}

.home-drag-delete-zone .delete-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s ease;
}

.home-drag-delete-zone.is-active .delete-icon {
  transform: rotate(-10deg) scale(1.15);
}

/* 底部删除条的进出动画 */
.delete-zone-slide-enter-active,
.delete-zone-slide-leave-active {
  transition: opacity 0.25s ease, transform 0.25s cubic-bezier(0.2, 0, 0, 1);
}

.delete-zone-slide-enter-from,
.delete-zone-slide-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(40px);
}
</style>
