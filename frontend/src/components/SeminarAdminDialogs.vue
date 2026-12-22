<script setup>
import { computed, ref, watch } from 'vue'
import { seminarApi } from '../api/client'
import { addDays, effectiveSeminarStatus } from '../utils/schedule'
import BaseDialog from './BaseDialog.vue'
import AppIcon from './AppIcon.vue'
import LoadingState from './LoadingState.vue'
import WaveInput from './WaveInput.vue'
import SlidingSegmented from './SlidingSegmented.vue'
import { notify } from '../composables/feedback'

const props = defineProps({
  associationOpen: { type: Boolean, default: false },
  batchLocationOpen: { type: Boolean, default: false },
  postponeOpen: { type: Boolean, default: false },
  postponeTarget: { type: Object, default: null },
  seminars: { type: Array, default: () => [] }
})

const emit = defineEmits([
  'close-association',
  'close-batch-location',
  'close-postpone',
  'changed'
])

// 1. 管理员：人员关联检测与批量匹配
const associationStats = ref(null)
const loadingStats = ref(false)
const matchingPresenters = ref(false)

async function refreshAssociationStats() {
  loadingStats.value = true
  try {
    const data = await seminarApi.getAssociationStats()
    associationStats.value = data
  } catch (e) {
    notify(e.message || '获取人员关联统计失败', 'error')
  } finally {
    loadingStats.value = false
  }
}

async function handleBatchMatch() {
  matchingPresenters.value = true
  try {
    const res = await seminarApi.batchMatchPresenters()
    notify(res.message || `已关联 ${res.matched_users} 位成员（主讲 ${res.matched_presenter_slots} 次，arXiv 分享 ${res.matched_presentation_slots} 次）`)
    await refreshAssociationStats()
    emit('changed')
  } catch (e) {
    notify(e.message || '批量匹配失败', 'error')
  } finally {
    matchingPresenters.value = false
  }
}

watch(
  () => props.associationOpen,
  (isOpen) => {
    if (isOpen) refreshAssociationStats()
  },
  { immediate: true }
)

// 2. 批量设置会议号
const batchLocationForm = ref({ location: '', scope: 'upcoming' })
const savingBatchLocation = ref(false)

watch(
  () => props.batchLocationOpen,
  (isOpen) => {
    if (isOpen) {
      batchLocationForm.value = { location: '', scope: 'upcoming' }
    }
  },
  { immediate: true }
)

async function handleSaveBatchLocation() {
  if (!batchLocationForm.value.location.trim()) {
    notify('请输入会议号或地点', 'error')
    return
  }
  savingBatchLocation.value = true
  try {
    const res = await seminarApi.batchLocation(batchLocationForm.value.location.trim(), batchLocationForm.value.scope)
    notify(res.message || '固定会议号已成功应用')
    emit('close-batch-location')
    emit('changed')
  } catch (e) {
    notify(e.message || '应用会议号失败', 'error')
  } finally {
    savingBatchLocation.value = false
  }
}

// 3. 推迟组会并顺延此后组会
const postponeDays = ref(7)
const savingPostpone = ref(false)

watch(
  () => [props.postponeOpen, props.postponeTarget],
  ([isOpen]) => {
    if (isOpen) {
      postponeDays.value = 7
    }
  },
  { immediate: true }
)

const affectedPostponeSeminars = computed(() => {
  if (!props.postponeTarget) return []
  const targetDate = props.postponeTarget.date
  const days = Number(postponeDays.value) || 0
  return props.seminars
    .filter(s => effectiveSeminarStatus(s) === 'upcoming' && s.date >= targetDate)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(s => {
      const origDate = s.date
      let newDate = origDate
      try {
        newDate = addDays(origDate, days)
      } catch {}
      return { ...s, origDate, newDate }
    })
})

async function handleConfirmPostpone() {
  if (!props.postponeTarget) return
  savingPostpone.value = true
  try {
    const res = await seminarApi.postponeCascade(props.postponeTarget.id, Number(postponeDays.value))
    notify(res.message || `已顺延 ${res.affected_count} 场组会`)
    emit('close-postpone')
    emit('changed')
  } catch (e) {
    notify(e.message || '顺延组会失败', 'error')
  } finally {
    savingPostpone.value = false
  }
}
</script>

<template>
  <!-- 管理员专属：人员关联检测与批量匹配弹窗 -->
  <BaseDialog :open="associationOpen" title="组会日程人员关联检测" :wide="true" @close="emit('close-association')">
    <div v-if="loadingStats && !associationStats" class="dialog-loading">
      <LoadingState message="正在分析日程人员与已注册用户关联状态..." />
    </div>
    <div v-else-if="associationStats" class="association-modal-body">
      <div class="stats-cards-grid">
        <div class="stats-card">
          <span class="stats-number">{{ associationStats.registered_users_count }}</span>
          <span class="stats-label">已注册用户</span>
        </div>
        <div class="stats-card">
          <span class="stats-number">{{ associationStats.total_schedules }}</span>
          <span class="stats-label">总组会场次</span>
        </div>
        <div class="stats-card">
          <span class="stats-number">{{ associationStats.associated_presenter_slots }} / {{ associationStats.total_presenter_slots }}</span>
          <span class="stats-label">主讲人已关联 / 总席位</span>
        </div>
        <div class="stats-card">
          <span class="stats-number">{{ associationStats.associated_presentation_slots }} / {{ associationStats.total_presentation_slots }}</span>
          <span class="stats-label">arXiv分享已关联 / 总席位</span>
        </div>
      </div>

      <div v-if="associationStats.matchable_slots > 0" class="matchable-alert-box">
        <div class="matchable-alert-text">
          <strong>检测到 {{ associationStats.matchable_slots }} 个可立即关联的排期席位！</strong>
          <p>系统中已存在同名已注册用户账号，点击按键即可一键完成绑定并开启到期提醒。</p>
        </div>
        <button type="button" class="button primary" :disabled="matchingPresenters" @click="handleBatchMatch">
          <AppIcon name="check" />{{ matchingPresenters ? '正在匹配…' : '一键匹配已注册用户' }}
        </button>
      </div>
      <div v-else class="matchable-good-box">
        <AppIcon name="check" :size="16" />
        <span>当前所有已注册的同名用户均已完成关联匹配。</span>
      </div>

      <div class="unregistered-section">
        <div class="unregistered-header">
          <h4>
            尚未注册本站的人员
            <span class="badge amber">{{ associationStats.unmatchable_names?.length || 0 }} 人 · {{ associationStats.unmatchable_slots }} 席位</span>
          </h4>
          <p class="muted">以下人员在排期中已安排汇报或文献分享，但姓名未匹配到注册账号。他们注册本站（或完善真实姓名）时系统将自动关联；管理员也可提醒他们注册。</p>
        </div>
        <div v-if="associationStats.unmatchable_names?.length" class="names-tags-cloud">
          <span v-for="name in associationStats.unmatchable_names" :key="name" class="name-tag">
            <AppIcon name="user" :size="12" />{{ name }}
          </span>
        </div>
        <p v-else class="all-registered-tip">排期中的所有成员均已完成账号关联！</p>
      </div>

      <div class="form-actions">
        <button type="button" class="button secondary" :disabled="loadingStats" @click="refreshAssociationStats">
          <AppIcon name="refresh" />刷新检测
        </button>
        <button type="button" class="button ghost" @click="emit('close-association')">关闭</button>
      </div>
    </div>
  </BaseDialog>

  <!-- 管理员/负责人：批量设置固定会议号弹窗 -->
  <BaseDialog :open="batchLocationOpen" title="批量设置组会会议号 / 地点" @close="emit('close-batch-location')">
    <form class="form-grid" @submit.prevent="handleSaveBatchLocation">
      <p class="muted">为排期设置固定的腾讯会议号或研讨室地点，支持批量应用给所有日程：</p>
      <WaveInput
        v-model="batchLocationForm.location"
        label="会议号 / 研讨地点 *"
        required
        placeholder="如：腾讯会议 892-123-456 或 物理楼 302"
        clearable
      />
      <div class="scope-radio-group">
        <span class="field-label">应用范围</span>
        <label class="radio-item">
          <input type="radio" v-model="batchLocationForm.scope" value="upcoming" />
          <span>仅全部待举行日程（推荐，不改变历史归档）</span>
        </label>
        <label class="radio-item">
          <input type="radio" v-model="batchLocationForm.scope" value="unset_only" />
          <span>仅未设置/地点待定的日程</span>
        </label>
        <label class="radio-item">
          <input type="radio" v-model="batchLocationForm.scope" value="all" />
          <span>全部组会日程（包括已结束的历史组会）</span>
        </label>
      </div>
      <div class="form-actions">
        <button class="button secondary" type="button" :disabled="savingBatchLocation" @click="emit('close-batch-location')">取消</button>
        <button class="button primary" type="submit" :disabled="savingBatchLocation">
          {{ savingBatchLocation ? '正在应用…' : '确认应用' }}
        </button>
      </div>
    </form>
  </BaseDialog>

  <!-- 管理员/负责人：推迟并顺延此后组会弹窗 -->
  <BaseDialog :open="postponeOpen" title="推迟并顺延此后组会" :wide="true" @close="emit('close-postpone')">
    <div v-if="postponeTarget" class="postpone-modal-body">
      <div class="postpone-target-info">
        <div class="eyebrow">选定待推迟组会</div>
        <h3>{{ postponeTarget.topic }}</h3>
        <p class="mono accent">{{ postponeTarget.date }} · {{ postponeTarget.time }} · 主讲：{{ postponeTarget.presenter_name || '无' }}</p>
      </div>

      <div class="postpone-controls">
        <span class="field-label">推迟周期</span>
        <SlidingSegmented class="segmented">
          <button type="button" :class="{ active: postponeDays === 7 }" @click="postponeDays = 7">+1 周 (7天)</button>
          <button type="button" :class="{ active: postponeDays === 14 }" @click="postponeDays = 14">+2 周 (14天)</button>
          <button type="button" :class="{ active: postponeDays === 21 }" @click="postponeDays = 21">+3 周 (21天)</button>
          <button type="button" :class="{ active: ![7, 14, 21].includes(postponeDays) }" @click="postponeDays = 28">+4 周</button>
        </SlidingSegmented>
        <label class="custom-days-input">
          <span>或自定义天数：</span>
          <input type="number" v-model.number="postponeDays" min="1" max="365" class="postpone-days-num" />
          <span>天</span>
        </label>
      </div>

      <div class="cascade-preview-box">
        <div class="preview-title-row">
          <h4>受影响日程预览（共 {{ affectedPostponeSeminars.length }} 场待举行组会依次顺延 {{ postponeDays }} 天）</h4>
        </div>
        <div class="preview-scroll-list">
          <div v-for="item in affectedPostponeSeminars" :key="item.id" class="preview-item-row">
            <div class="preview-dates">
              <span class="mono muted">{{ item.origDate }}</span>
              <span class="date-arrow">→</span>
              <span class="mono accent bold">{{ item.newDate }}</span>
            </div>
            <div class="preview-content">
              <span class="speaker-tag">{{ item.presenter_name || '文献分享' }}</span>
              <span class="topic-text">{{ item.topic }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="form-actions">
        <button class="button secondary" type="button" :disabled="savingPostpone" @click="emit('close-postpone')">取消</button>
        <button class="button primary" type="button" :disabled="savingPostpone || !affectedPostponeSeminars.length" @click="handleConfirmPostpone">
          {{ savingPostpone ? '正在顺延…' : `确认顺延 (${affectedPostponeSeminars.length} 场)` }}
        </button>
      </div>
    </div>
  </BaseDialog>
</template>

<style scoped>
.association-modal-body { display: grid; gap: 18px; }
.stats-cards-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.stats-card { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; align-items: center; text-align: center; }
.stats-number { font-size: 18px; font-weight: 700; color: var(--text); }
.stats-label { font-size: 12px; color: var(--muted); margin-top: 4px; }
.matchable-alert-box { display: flex; align-items: center; justify-content: space-between; gap: 16px; background: rgba(46, 125, 243, 0.08); border: 1px solid rgba(46, 125, 243, 0.25); border-radius: 12px; padding: 14px 18px; }
.matchable-alert-text strong { font-size: 14px; color: var(--accent); }
.matchable-alert-text p { font-size: 12px; color: var(--soft); margin-top: 4px; }
.matchable-good-box { display: flex; align-items: center; gap: 8px; background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.2); border-radius: 10px; padding: 12px 16px; color: var(--success); font-size: 13px; }
.unregistered-section { border-top: 1px solid var(--line); padding-top: 16px; }
.unregistered-header h4 { display: flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 600; color: var(--text); }
.unregistered-header p { font-size: 12px; color: var(--muted); margin-top: 4px; margin-bottom: 12px; }
.names-tags-cloud { display: flex; flex-wrap: wrap; gap: 8px; max-height: 180px; overflow-y: auto; padding: 4px 0; }
.name-tag { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; background: var(--surface); border: 1px solid var(--line); border-radius: 6px; font-size: 12px; color: var(--text); }
.all-registered-tip { color: var(--success); font-size: 13px; padding: 8px 0; }
.dialog-loading { padding: 30px 0; }
@media (max-width: 768px) {
  .stats-cards-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .matchable-alert-box { flex-direction: column; align-items: stretch; }
}

.scope-radio-group { display: flex; flex-direction: column; gap: 8px; margin: 10px 0; }
.radio-item { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text); cursor: pointer; }
.radio-item input { accent-color: var(--accent); width: 16px; height: 16px; }
.radio-item input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.postpone-modal-body { display: grid; gap: 16px; }
.postpone-target-info { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; }
.postpone-target-info h3 { font-size: 15px; margin: 6px 0; color: var(--text); }
.postpone-controls { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.custom-days-input { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--soft); margin-left: auto; }
.postpone-days-num { width: 70px; padding: 6px 8px; text-align: center; }
.cascade-preview-box { border: 1px solid var(--line); border-radius: 10px; background: var(--surface); overflow: hidden; }
.preview-title-row { padding: 10px 14px; background: rgba(0, 0, 0, 0.1); border-bottom: 1px solid var(--line); }
.preview-title-row h4 { font-size: 13px; color: var(--muted); }
.preview-scroll-list { max-height: 220px; overflow-y: auto; padding: 8px 14px; display: grid; gap: 8px; }
.preview-item-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 6px 0; border-bottom: 1px solid rgba(255, 255, 255, 0.04); font-size: 13px; }
.preview-item-row:last-child { border-bottom: 0; }
.preview-dates { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.date-arrow { color: var(--accent); font-weight: bold; }
.preview-content { display: flex; align-items: center; gap: 8px; min-width: 0; }
.speaker-tag { background: var(--raised); color: var(--accent); padding: 2px 6px; border-radius: 4px; font-size: 11px; flex-shrink: 0; }
.topic-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text); }
</style>
