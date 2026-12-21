<script setup>
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  next: { type: Object, default: null },
  seminarsState: { type: String, default: 'loading' },
  weekday: { type: Function, required: true },
  weather: { type: Object, required: true },
  weatherLocation: { type: String, default: '学术园区' },
  papersCount: { type: String, default: '读取中…' },
  libraryCount: { type: String, default: '读取中…' },
  booksCount: { type: String, default: '读取中…' },
  unreadArxivCount: { type: Number, default: 0 },
  hasDirectArxiv: { type: Boolean, default: false },
})

const emit = defineEmits(['mark-arxiv'])

const quickLinks = computed(() => [
  { to: '/arxiv', icon: 'file-text', label: '文献推荐', note: '发现值得一起读的论文', count: props.papersCount },
  { to: '/mailbox', icon: 'envelope', label: '学术邮箱', note: '查收学术邮件与研讨通知', count: 'POP3 / IMAP' },
  { to: '/library', icon: 'book-open', label: '文献库', note: '让每次讨论留下记录', count: props.libraryCount },
  { to: '/resources', icon: 'database', label: '教材与资料', note: '常用专著、讲义与代码', count: props.booksCount },
  { to: '/learning', icon: 'book-open', label: '学习与计算', note: '7 篇理论专题、权威来源与复现记录', count: '7 篇专题' },
  { to: '/guide', icon: 'compass', label: '科研项目导航', note: '6 阶段实战路线、离线验证与研究档案', count: '3 条路线' },
])
</script>

<template>
  <router-link
    :to="next ? { path: '/seminars', query: { seminar: next.id } } : '/seminars'"
    class="glass-card next-meeting liquid-glass-card"
    :class="{ 'next-meeting-compact': seminarsState === 'ready' && !next }"
  >
    <div class="next-heading"><span><AppIcon name="calendar" :size="18" />下一场组会</span><AppIcon name="external" :size="18" /></div>
    <template v-if="seminarsState === 'ready' && next">
      <div class="next-date"><span>{{ next.date.slice(8) }}</span><div>{{ Number(next.date.slice(5, 7)) }} 月<small>{{ weekday(next.date) }} · {{ next.time }}</small></div></div>
      <h2>{{ next.topic }}</h2><p class="next-presenter">主讲 · {{ next.presenter_name }}</p>
      <div class="next-meta"><p><AppIcon name="location" :size="16" />{{ next.location || '地点待补充' }}</p><p><AppIcon name="user" :size="16" />文献分享 · {{ next.presentations?.map(p => p.presenter_name).join('、') || '暂未安排' }}</p></div>
    </template>
    <p v-else-if="seminarsState === 'ready'" class="next-empty-message">暂无已排定的组会</p>
    <div v-else class="next-empty"><AppIcon name="calendar" :size="36" /><h2>{{ seminarsState === 'loading' ? '正在读取排期' : '暂时无法读取' }}</h2><p>可进入组会页面查看</p></div>
    <span v-if="next || seminarsState !== 'ready'" class="next-bottom">查看组会议程<AppIcon name="right" :size="17" /></span>
  </router-link>
  <section
    class="glass-card weather-card liquid-glass-card"
    data-config='{"button":false}'
    aria-label="天气模块"
  >
    <div class="next-heading"><span>今日天气</span><span class="weather-place">{{ weatherLocation }} · {{ weather.label }}</span></div>
    <div class="weather-reading"><div><strong>{{ weather.temperature === null ? '—' : `${weather.temperature}°` }}</strong><span>{{ weather.temperature === null ? '无法获取实时数据' : `体感 ${weather.feels}°` }}</span></div><strong class="weather-range">{{ weather.low === null || weather.high === null ? '—' : `${weather.low}°—${weather.high}°` }}</strong></div>
    <div class="weather-meta"><span>湿度 {{ weather.humidity === null ? '—' : `${weather.humidity}%` }}</span><span>风速 {{ weather.wind === null ? '—' : `${weather.wind} km/h` }}</span><span>降水概率 {{ weather.rain === null ? '—' : `${weather.rain}%` }}</span></div>
  </section>
  <router-link
    v-for="item in quickLinks.slice(2)"
    :key="item.to"
    :to="item.to"
    class="glass-card quick-destination liquid-glass-card"
  >
    <div><span class="destination-label"><AppIcon :name="item.icon" :size="17" />{{ item.label }}</span><p>{{ item.note }}</p></div><span class="destination-count">{{ item.count }}<AppIcon name="external" :size="16" /></span>
  </router-link>
  <div class="secondary-quick-links">
    <router-link
      v-for="item in quickLinks.slice(0, 2)"
      :key="item.to"
      :to="item.to"
      class="glass-card quick-destination liquid-glass-card"
      @click="item.to === '/arxiv' && emit('mark-arxiv')"
    >
      <div><span class="destination-label"><AppIcon :name="item.icon" :size="17" />{{ item.label }}</span><p>{{ item.note }}</p></div><span class="destination-count"><span v-if="item.to === '/arxiv' && unreadArxivCount > 0" class="home-arxiv-badge" :class="{ 'is-gold': hasDirectArxiv, 'is-red': !hasDirectArxiv }">{{ unreadArxivCount > 99 ? '99+' : unreadArxivCount }}</span>{{ item.count }}<AppIcon name="external" :size="16" /></span>
    </router-link>
  </div>
</template>

<style scoped>
.next-meeting.next-meeting-compact {
  min-height: 0;
}
.next-empty-message {
  margin: 0;
  color: var(--soft);
  font-size: 14px;
}
.home-arxiv-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  color: #ffffff;
  margin-right: 6px;
}
.home-arxiv-badge.is-red {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  box-shadow: 0 2px 8px rgba(239, 68, 68, 0.45);
}
.home-arxiv-badge.is-gold {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  box-shadow: 0 2px 8px rgba(245, 158, 11, 0.5);
  color: #1c1917;
}
</style>
