<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from './AppIcon.vue'

const route = useRoute()

const tabs = [
  { to: '/arxiv', label: '文献推荐流', icon: 'feed-paper', desc: '每日新文与组内讨论' },
  { to: '/library', label: '组内文献库', icon: 'paper-library', desc: '已归档检索与引用导出' },
  { to: '/favorites', label: '我的收藏', icon: 'bookmark', desc: '个人收藏文献与资料' },
]

const currentPath = computed(() => route.path || '')
</script>

<template>
  <nav class="literature-nav-strip" aria-label="文献工作流导航">
    <div class="lit-nav-tabs">
      <router-link
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        class="lit-nav-tab"
        :class="{ active: currentPath === tab.to }"
        :aria-current="currentPath === tab.to ? 'page' : undefined"
        :title="tab.desc"
      >
        <AppIcon :name="tab.icon" :size="15" aria-hidden="true" />
        <span>{{ tab.label }}</span>
      </router-link>
    </div>
    <router-link to="/seminars" class="lit-nav-seminar-link" title="前往组会与学术日程排期">
      <AppIcon name="schedule" :size="14" aria-hidden="true" />
      <span>组会排期 ↗</span>
    </router-link>
  </nav>
</template>

<style scoped>
.literature-nav-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  padding: 8px 12px;
  border-radius: 14px;
  border: 1px solid var(--line, rgba(148, 163, 184, 0.24));
  background: var(--panel, rgba(255, 255, 255, 0.65));
}

.lit-nav-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.lit-nav-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  color: var(--ink-muted, var(--muted, #475569));
  text-decoration: none;
  border: 1px solid transparent;
  transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.lit-nav-tab:hover {
  color: var(--ink, #0f172a);
  background: rgba(148, 163, 184, 0.14);
}

.lit-nav-tab.active {
  color: var(--accent, #0284c7);
  background: rgba(2, 132, 199, 0.1);
  border-color: rgba(2, 132, 199, 0.28);
  font-weight: 600;
}

.lit-nav-seminar-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink-muted, var(--muted, #475569));
  border: 1px dashed var(--line, rgba(148, 163, 184, 0.35));
  text-decoration: none;
  transition: color 0.16s ease, border-color 0.16s ease, background-color 0.16s ease;
}

.lit-nav-seminar-link:hover {
  color: var(--accent, #0284c7);
  border-color: rgba(2, 132, 199, 0.45);
  background: rgba(2, 132, 199, 0.06);
}

.lit-nav-tab:focus-visible,
.lit-nav-seminar-link:focus-visible {
  outline: 2px solid var(--accent, #0284c7);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .lit-nav-tab,
  .lit-nav-seminar-link {
    transition: none;
  }
}

@media print {
  .literature-nav-strip {
    display: none !important;
  }
}
</style>
