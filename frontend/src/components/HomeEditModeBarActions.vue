<script setup>
import AppIcon from './AppIcon.vue'

const emit = defineEmits(['open-add', 'reset-layout', 'finish'])
</script>

<template>
  <div class="edit-bar-info">
    <span class="edit-pill">桌面排版编辑模式</span>
    <span class="edit-hint">按住卡片可自由拖拽换位</span>
  </div>
  <div class="edit-bar-actions">
    <button type="button" class="edit-btn add-btn" @click="emit('open-add')">
      <AppIcon name="plus" :size="15" />
      <span>添加卡片</span>
    </button>
    <button type="button" class="edit-btn reset-btn" title="一键清除自定义，恢复最理想的经典尺寸与排版" @click="emit('reset-layout')">
      <AppIcon name="refresh" :size="14" />
      <span>恢复经典排版</span>
    </button>
    <button type="button" class="edit-btn finish-btn" @click="emit('finish')">
      <AppIcon name="check" :size="15" />
      <span>完成</span>
    </button>
  </div>
</template>

<style scoped>
.edit-bar-info {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.edit-pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-ink);
  font-size: 12px;
  font-weight: 700;
}
.edit-hint {
  font-size: 12.5px;
  color: var(--soft);
}
.edit-bar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.edit-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;
}
.edit-btn.add-btn {
  background: color-mix(in srgb, var(--accent) 18%, transparent);
  border-color: color-mix(in srgb, var(--accent) 45%, transparent);
  color: var(--accent);
}
.edit-btn.add-btn:hover {
  background: color-mix(in srgb, var(--accent) 28%, transparent);
}
.edit-btn.reset-btn {
  color: var(--soft);
}
.edit-btn.reset-btn:hover {
  color: var(--text);
  background: rgba(255, 255, 255, 0.14);
}
.edit-btn.finish-btn {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-ink);
}
.edit-btn.finish-btn:hover {
  filter: brightness(1.06);
}
@media (max-width: 768px) {
  .edit-bar-actions {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
