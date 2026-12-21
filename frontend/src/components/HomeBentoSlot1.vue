<script setup>
import { computed, defineAsyncComponent } from 'vue'

const HomeWidgetRenderer = defineAsyncComponent(() => import('./widgets/HomeWidgetRenderer.vue'))

const props = defineProps({
  slot1Config: { type: Object, required: true },
  isHomeEditMode: { type: Boolean, default: false },
  isPointerDragging: { type: Boolean, default: false },
  dragItemId: { type: [String, Number, null], default: null },
  widgetCommonProps: { type: Object, required: true },
})

const emit = defineEmits(['card-pointer-down', 'open-add-drawer', 'mark-arxiv'])

const slot1LeftItem = computed(() => {
  if (props.slot1Config.type !== 'medium-wide') return null
  const items = props.slot1Config.items || []
  return items.find((it) => (typeof it.slot1Index === 'number' ? it.slot1Index : items.indexOf(it)) === 0) || null
})

const slot1RightItem = computed(() => {
  if (props.slot1Config.type !== 'medium-wide') return null
  const items = props.slot1Config.items || []
  return items.find((it) => (typeof it.slot1Index === 'number' ? it.slot1Index : items.indexOf(it)) === 1) || null
})
</script>

<template>
  <div
    class="home-custom-slot1-wrapper"
    :class="{
      'is-medium-wide-layout': slot1Config.type === 'medium-wide',
      'is-wide-layout': slot1Config.type === 'wide'
    }"
  >
    <template v-if="slot1Config.type === 'wide' && slot1Config.items.length > 0">
      <div
        v-for="item in slot1Config.items"
        :key="item.id"
        class="custom-slot1-item slot1-wide"
        :class="{
          'is-draggable': isHomeEditMode,
          'is-currently-dragged': isPointerDragging && dragItemId === item.id
        }"
        @pointerdown="emit('card-pointer-down', $event, item, true)"
      >
        <HomeWidgetRenderer
          :widget-id="item.widgetId"
          :size="item.size"
          :is-edit-mode="isHomeEditMode"
          v-bind="widgetCommonProps"
          @mark-arxiv="emit('mark-arxiv')"
        />
      </div>
    </template>

    <template v-else-if="slot1Config.type === 'medium-wide' && (slot1LeftItem || slot1RightItem)">
      <div
        v-if="slot1LeftItem"
        :key="slot1LeftItem.id"
        class="custom-slot1-item slot1-medium-wide slot1-col-1"
        :class="{
          'is-draggable': isHomeEditMode,
          'is-currently-dragged': isPointerDragging && dragItemId === slot1LeftItem.id
        }"
        @pointerdown="emit('card-pointer-down', $event, slot1LeftItem, true)"
      >
        <HomeWidgetRenderer
          :widget-id="slot1LeftItem.widgetId"
          :size="slot1LeftItem.size"
          :is-edit-mode="isHomeEditMode"
          v-bind="widgetCommonProps"
          @mark-arxiv="emit('mark-arxiv')"
        />
      </div>
      <div
        v-else-if="isHomeEditMode"
        class="slot1-empty-half-slot slot1-col-1"
        title="点击添加第 1 个中宽小组件"
        @click="emit('open-add-drawer', 0)"
      >
        <span class="empty-cell-plus">+</span>
        <span class="empty-cell-label">添加中宽小组件</span>
      </div>
      <div
        v-else
        class="slot1-empty-spacer slot1-col-1"
      ></div>

      <div
        v-if="slot1RightItem"
        :key="slot1RightItem.id"
        class="custom-slot1-item slot1-medium-wide slot1-col-2"
        :class="{
          'is-draggable': isHomeEditMode,
          'is-currently-dragged': isPointerDragging && dragItemId === slot1RightItem.id
        }"
        @pointerdown="emit('card-pointer-down', $event, slot1RightItem, true)"
      >
        <HomeWidgetRenderer
          :widget-id="slot1RightItem.widgetId"
          :size="slot1RightItem.size"
          :is-edit-mode="isHomeEditMode"
          v-bind="widgetCommonProps"
          @mark-arxiv="emit('mark-arxiv')"
        />
      </div>
      <div
        v-else-if="isHomeEditMode"
        class="slot1-empty-half-slot slot1-col-2"
        title="点击添加第 2 个中宽小组件"
        @click="emit('open-add-drawer', 1)"
      >
        <span class="empty-cell-plus">+</span>
        <span class="empty-cell-label">添加中宽小组件</span>
      </div>
    </template>

    <div v-else-if="isHomeEditMode" class="slot1-empty-state">
      <span class="empty-hint">1 号位已留白（可添加全宽或两个半宽卡片）</span>
      <button type="button" class="btn-slot1-add" @click="emit('open-add-drawer', 0)">添加 1 号位小组件</button>
    </div>
  </div>
</template>

<style scoped>
.custom-slot1-item.is-draggable :deep(*) {
  pointer-events: none;
}

.home-custom-slot1-wrapper {
  margin-top: 16px;
  width: 100%;
}

.home-custom-slot1-wrapper.is-medium-wide-layout {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 16px !important;
  align-items: stretch !important;
}

.home-custom-slot1-wrapper.is-wide-layout {
  display: block !important;
  width: 100% !important;
}

.custom-slot1-item {
  width: 100%;
  position: relative;
  transition: transform 0.28s cubic-bezier(0.2, 0, 0, 1), box-shadow 0.2s ease, opacity 0.2s ease;
  user-select: none;
  -webkit-user-select: none;
}

.slot1-col-1 {
  grid-column: 1;
}

.slot1-col-2 {
  grid-column: 2;
}

.slot1-empty-spacer {
  min-height: 140px;
  visibility: hidden;
  pointer-events: none;
}

.slot1-empty-half-slot {
  border: 1.5px dashed rgba(255, 255, 255, 0.2);
  border-radius: 16px;
  min-height: 140px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.02);
  color: var(--soft);
  transition: all 0.2s ease;
}

.slot1-empty-half-slot:hover {
  background: color-mix(in srgb, var(--accent, #b89bf8) 12%, transparent);
  border-color: color-mix(in srgb, var(--accent, #b89bf8) 50%, transparent);
  color: var(--accent, #b89bf8);
}

.empty-cell-label {
  font-size: 13px;
  color: inherit;
}

.custom-slot1-item.is-draggable {
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.custom-slot1-item.is-draggable:active {
  cursor: grabbing;
}

.custom-slot1-item.is-currently-dragged {
  opacity: 0.35 !important;
  filter: grayscale(0.6);
  pointer-events: none;
  outline: 2px dashed var(--accent, #b89bf8);
  outline-offset: -2px;
  border-radius: 16px;
}

.slot1-empty-state {
  padding: 24px;
  border: 1px dashed rgba(255, 255, 255, 0.18);
  border-radius: 16px;
  text-align: center;
  color: var(--text-secondary, #94a3b8);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.02);
}

.btn-slot1-add {
  padding: 6px 14px;
  font-size: 12.5px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--accent, #b89bf8) 20%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent, #b89bf8) 45%, transparent);
  color: var(--accent, #b89bf8);
  cursor: pointer;
  transition: background 0.18s ease;
}

.btn-slot1-add:hover {
  background: color-mix(in srgb, var(--accent, #b89bf8) 35%, transparent);
  color: #ffffff;
}

@media (max-width: 768px) {
  .home-custom-slot1-wrapper.is-medium-wide-layout {
    grid-template-columns: 1fr !important;
  }
  .home-custom-slot1-wrapper.is-medium-wide-layout .slot1-col-1,
  .home-custom-slot1-wrapper.is-medium-wide-layout .slot1-col-2 {
    grid-column: auto !important;
  }
  .home-custom-slot1-wrapper.is-medium-wide-layout .slot1-empty-spacer {
    display: none !important;
  }
}
</style>
