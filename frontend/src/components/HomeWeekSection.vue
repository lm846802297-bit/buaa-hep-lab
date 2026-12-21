<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import { monday } from '../utils/scheduleCore'

const props = defineProps({
  today: { type: String, required: true },
  focus: { type: String, required: true },
  week: { type: Array, required: true },
  weekReady: { type: Boolean, default: false },
  weekUnavailable: { type: Boolean, default: false },
  weekEvents: { type: Array, default: () => [] },
  weekTalks: { type: Number, default: 0 },
  daysEvents: { type: Function, required: true },
  weekday: { type: Function, required: true },
  getHoliday: { type: Function, required: true },
  calendarLink: { type: Function, required: true },
  homeWeekDrag: { type: Object, required: true },
})

const emit = defineEmits(['go-this-week'])

const emptyWeekExpanded = ref(false)
const isEmptyWeek = computed(() => props.weekReady && props.weekEvents.length === 0)
const showWeekGrid = computed(() => !isEmptyWeek.value || emptyWeekExpanded.value)
watch(() => props.week[0], () => { emptyWeekExpanded.value = false })

const showPastDays = ref(false)
const selectedRailDay = ref(props.today)
const focusedDay = ref(null)
let focusTimer = null

const isCurrentWeek = computed(() => monday(props.focus) === monday(props.today))
const pastDays = computed(() => isCurrentWeek.value ? props.week.filter(day => day < props.today) : [])
const pastDaysCount = computed(() => pastDays.value.length)
const pastEventsCount = computed(() => pastDays.value.reduce((sum, d) => sum + props.daysEvents(d).length, 0))
const pastDaysRangeText = computed(() => {
  if (!pastDaysCount.value) return ''
  const first = props.weekday(pastDays.value[0])
  const last = props.weekday(pastDays.value[pastDays.value.length - 1])
  const range = pastDaysCount.value === 1 ? first : `${first}至${last}`
  const eventText = pastEventsCount.value > 0 ? ` · 含 ${pastEventsCount.value} 场安排` : ''
  return `${range} · ${pastDaysCount.value}天${eventText}`
})

watch(() => props.focus, newFocus => {
  showPastDays.value = false
  focusedDay.value = null
  selectedRailDay.value = (monday(newFocus) === monday(props.today)) ? props.today : props.week[0]
})

function focusDay(day, { expandPast = false } = {}) {
  selectedRailDay.value = day
  if (expandPast && isCurrentWeek.value && day < props.today) {
    showPastDays.value = true
  }
  focusedDay.value = day
  if (focusTimer) clearTimeout(focusTimer)
  focusTimer = setTimeout(() => {
    focusedDay.value = null
  }, 1500)
  nextTick(() => {
    const el = document.getElementById(`forecast-day-${day}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  })
}

function selectRailDay(day) {
  selectedRailDay.value = day
}

function onRailDayClick(day) {
  focusDay(day, { expandPast: true })
}

function onDayClick(e) {
  if (props.homeWeekDrag.isDragging.value || Math.abs(props.homeWeekDrag.dragOffset.value) > 12) {
    e.preventDefault()
    e.stopPropagation()
  }
}

onBeforeUnmount(() => {
  if (focusTimer) clearTimeout(focusTimer)
})

defineExpose({ focusDay, selectRailDay })
</script>

<template>
  <section class="home-week" aria-label="每周科研日程">
    <header class="home-section-heading">
      <div>
        <span class="eyebrow">YOUR WEEK, AT A GLANCE</span>
        <h2>{{ monday(focus) === monday(today) ? '本周日程' : '每周日程' }}<span>{{ weekReady ? `${weekEvents.length} 场安排 · ${weekTalks} 场报告` : '组会与报告' }}</span></h2>
      </div>
      <div class="home-week-controls">
        <slot name="reminders" />
        <button type="button" class="icon-button" aria-label="上一周" title="上一周（亦可按住日程左右拖动）" @click="homeWeekDrag.slidePrev()"><AppIcon name="left" :size="17" /></button>
        <button type="button" class="button small ghost" @click="emit('go-this-week')">本周</button>
        <button type="button" class="icon-button" aria-label="下一周" title="下一周（亦可按住日程左右拖动）" @click="homeWeekDrag.slideNext()"><AppIcon name="right" :size="17" /></button>
      </div>
    </header>
    <p class="home-week-range">{{ week[0] }} — {{ week[6] }} · 北京时间</p>
    <div v-if="isEmptyWeek || weekUnavailable" class="home-week-summary">
      <p role="status">{{ weekUnavailable ? '部分日程暂时无法读取，请打开完整日程查看。' : '所选周暂无安排。' }}</p>
      <button v-if="isEmptyWeek" type="button" class="button small ghost" :aria-expanded="showWeekGrid" aria-controls="home-week-days" @click="emptyWeekExpanded = !emptyWeekExpanded">
        {{ showWeekGrid ? '收起七天日历' : '展开七天日历' }}
      </button>
      <router-link :to="calendarLink(week[0])" class="button small ghost">查看完整日程</router-link>
    </div>
    <div
      v-show="showWeekGrid"
      id="home-week-days"
      :ref="homeWeekDrag.containerRef"
      class="home-week-slider-wrapper"
      :class="{ 'is-dragging': homeWeekDrag.isDragging.value }"
      @pointerdown="homeWeekDrag.onPointerDown"
      @wheel="homeWeekDrag.onWheel"
      @click.capture="homeWeekDrag.handleCaptureClick"
    >
      <div
        v-if="homeWeekDrag.isDragging.value"
        class="home-week-drag-indicator left"
        :class="{ active: homeWeekDrag.dragDirection.value === 'prev' && homeWeekDrag.isThresholdMet.value }"
        :style="{ opacity: Math.min(1, Math.max(0, homeWeekDrag.dragOffset.value / 35)) }"
      >
        <AppIcon name="left" :size="15" />
        <span>{{ homeWeekDrag.isThresholdMet.value && homeWeekDrag.dragDirection.value === 'prev' ? '释放查看上周' : '上一周' }}</span>
      </div>

      <div
        v-if="homeWeekDrag.isDragging.value"
        class="home-week-drag-indicator right"
        :class="{ active: homeWeekDrag.dragDirection.value === 'next' && homeWeekDrag.isThresholdMet.value }"
        :style="{ opacity: Math.min(1, Math.max(0, -homeWeekDrag.dragOffset.value / 35)) }"
      >
        <span>{{ homeWeekDrag.isThresholdMet.value && homeWeekDrag.dragDirection.value === 'next' ? '释放查看下周' : '下一周' }}</span>
        <AppIcon name="right" :size="15" />
      </div>

      <div
        :ref="homeWeekDrag.trackRef"
        class="home-week-slider-track"
        :style="homeWeekDrag.trackStyle.value"
      >
        <!-- 手机端 7 日横向快速导航条 -->
        <div class="home-week-mobile-rail" aria-label="周日程快速跳转">
          <div class="mobile-rail-track">
            <button
              v-for="day in week"
              :key="'rail-' + day"
              type="button"
              class="rail-item"
              :class="{ 'is-today': day === today, active: selectedRailDay === day }"
              :aria-label="`${day} ${weekday(day)}`"
              @click="onRailDayClick(day)"
            >
              <span class="r-name">{{ weekday(day).slice(-1) }}</span>
              <span class="r-num">{{ day.slice(8) }}</span>
              <span v-if="daysEvents(day).length" class="r-dot"></span>
            </button>
          </div>
        </div>

        <!-- 手机端 已过日程折叠开关（仅在本周且已过天数大于0时显示） -->
        <button
          v-if="isCurrentWeek && pastDaysCount > 0"
          type="button"
          class="past-days-toggle-btn"
          :class="{ expanded: showPastDays }"
          :aria-expanded="showPastDays"
          @click="showPastDays = !showPastDays"
        >
          <div class="toggle-left">
            <AppIcon name="clock" :size="14" />
            <span>{{ showPastDays ? '收起已过日程' : '查看已过日程' }} ({{ pastDaysRangeText }})</span>
          </div>
          <AppIcon name="down" :size="14" class="toggle-arrow" />
        </button>

        <div class="forecast-week-grid">
          <router-link
            v-for="day in week"
            :id="'forecast-day-' + day"
            :key="day"
            :to="calendarLink(day)"
            class="forecast-day"
            :class="{
              today: day === today,
              scheduled: daysEvents(day).length,
              'is-past-day': isCurrentWeek && day < today,
              'show-past': showPastDays,
              'is-focused': focusedDay === day
            }"
            :aria-label="`${day} ${weekday(day)}，查看日程`"
            @click="onDayClick($event)"
          >
            <span class="day-name">{{ weekday(day) }}</span><span class="day-number">{{ day.slice(8) }}<span v-if="day === today" class="today-dot"></span></span>
            <div class="day-markers" aria-hidden="true"><span v-for="e in daysEvents(day).slice(0, 3)" :key="`${e.type}-${e.id}`" :class="e.type"></span></div>
            <span class="day-summary" :class="{ 'is-holiday': !daysEvents(day).length && getHoliday(day) }">{{ !weekReady ? '—' : daysEvents(day).length ? `${daysEvents(day).length} 场安排` : (getHoliday(day) || '暂无安排') }}</span>
          </router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.home-week-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}
.home-week-summary p {
  margin: 0;
  color: var(--soft);
  font-size: 13px;
}
.home-week-slider-wrapper {
  position: relative;
  overflow: hidden;
  border-radius: 16px;
  touch-action: pan-y;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
}
.home-week-slider-wrapper.is-dragging {
  cursor: grabbing;
}
.home-week-slider-wrapper.is-dragging * {
  pointer-events: none;
}
.home-week-slider-track {
  will-change: transform, opacity;
}
.home-week-mobile-rail {
  display: none;
}
.past-days-toggle-btn {
  display: none;
}
.home-week-drag-indicator {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 10;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 13px;
  border-radius: 999px;
  background: var(--panel-solid, rgba(16, 13, 35, 0.92));
  border: 1px solid var(--line, rgba(255, 255, 255, 0.22));
  color: var(--soft);
  font-size: 12.5px;
  font-weight: 600;
  pointer-events: none;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition: color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}
.home-week-drag-indicator.left {
  left: 14px;
}
.home-week-drag-indicator.right {
  right: 14px;
}
.home-week-drag-indicator.active {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--raised, rgba(18, 14, 38, 0.98));
  box-shadow: 0 0 20px color-mix(in srgb, var(--accent, #b89bf8) 45%, transparent);
  transform: translateY(-50%) scale(1.08);
}
@media (max-width: 768px) {
  .home-week-drag-indicator {
    padding: 6px 10px;
    font-size: 11.5px;
  }
  .home-week-drag-indicator.left {
    left: 8px;
  }
  .home-week-drag-indicator.right {
    right: 8px;
  }
  .home-week-mobile-rail {
    display: block;
    margin-bottom: 10px;
    padding: 4px;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }
  .mobile-rail-track {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }
  .rail-item {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 7px 2px 9px;
    border-radius: 10px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--soft);
    cursor: pointer;
    transition: all 0.18s ease;
    -webkit-tap-highlight-color: transparent;
  }
  .rail-item:active {
    transform: scale(0.94);
  }
  .rail-item .r-name {
    font-size: 10.5px;
    color: var(--muted);
    font-weight: 500;
    line-height: 1;
  }
  .rail-item .r-num {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }
  .rail-item.is-today {
    background: var(--accent);
    color: var(--accent-ink);
  }
  .rail-item.is-today .r-name,
  .rail-item.is-today .r-num {
    color: var(--accent-ink);
  }
  .rail-item.active:not(.is-today) {
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.18);
    color: var(--text);
  }
  .rail-item .r-dot {
    position: absolute;
    bottom: 3px;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--accent);
  }
  .rail-item.is-today .r-dot {
    background: var(--accent-ink);
  }
  .past-days-toggle-btn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-bottom: 10px;
    padding: 9px 13px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.04);
    color: var(--soft);
    font-size: 12.5px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .past-days-toggle-btn:active {
    transform: scale(0.99);
    background: rgba(255, 255, 255, 0.08);
  }
  .past-days-toggle-btn .toggle-left {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .past-days-toggle-btn .toggle-arrow {
    transition: transform 0.2s ease;
    color: var(--muted);
  }
  .past-days-toggle-btn.expanded .toggle-arrow {
    transform: rotate(180deg);
  }
  .forecast-day.is-past-day {
    display: none;
  }
  .forecast-day.is-past-day.show-past {
    display: flex;
  }
  .forecast-day.is-focused {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 30%, transparent);
  }
  .forecast-week-grid {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .forecast-day {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px;
    min-height: 0;
    border-radius: 14px;
    gap: 10px;
  }
  .forecast-day:active {
    transform: scale(0.99);
  }
  .forecast-day.today {
    border-color: color-mix(in srgb, var(--accent) 55%, transparent);
    background: color-mix(in srgb, var(--accent) 12%, var(--glass));
  }
  .forecast-day .day-name {
    min-width: 34px;
    font-size: 13px;
    font-weight: 600;
    color: var(--soft);
  }
  .forecast-day .day-number {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 18px;
    font-weight: 700;
    min-width: 44px;
    margin: 0;
  }
  .forecast-day .today-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
    display: inline-block;
  }
  .forecast-day .day-markers {
    margin: 0;
    flex-shrink: 0;
    display: flex;
    gap: 4px;
  }
  .forecast-day .day-summary {
    margin-left: auto;
    font-size: 12.5px;
    text-align: right;
  }
  .forecast-day .day-summary.is-holiday {
    color: var(--accent);
    font-weight: 600;
  }
}
</style>
