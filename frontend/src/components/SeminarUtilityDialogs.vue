<script setup>
import { ref, watch } from 'vue'
import BaseDialog from './BaseDialog.vue'
import AppIcon from './AppIcon.vue'
import { seminarApi } from '../api/client'
import { renderLatex, hasLatex } from '../utils/latex'
import { notify } from '../composables/feedback'

const props = defineProps({
  topicItem: { type: Object, default: null },
  abstractItem: { type: Object, default: null },
  showSettings: { type: Boolean, default: false },
  initialReminderSettings: {
    type: Object,
    default: () => ({ abstract_reminder_days: 7, arxiv_reminder_days: 7 }),
  },
  showChanges: { type: Boolean, default: false },
  conflicts: { type: Array, default: () => [] },
  draftList: { type: Array, default: () => [] },
  seminars: { type: Array, default: () => [] },
})

const emit = defineEmits([
  'close-topic',
  'close-abstract',
  'close-settings',
  'close-changes',
  'topic-saved',
  'abstract-saved',
  'settings-saved',
  'reset-one',
  'persist-changes',
])

const topicText = ref('')
const topicError = ref('')
const savingTopic = ref(false)

const abstractTopic = ref('')
const abstractText = ref('')
const abstractError = ref('')
const savingAbstract = ref(false)

const reminderSettings = ref({ abstract_reminder_days: 7, arxiv_reminder_days: 7 })
const savingSettings = ref(false)

watch(
  () => props.topicItem,
  (item) => {
    if (item) {
      topicText.value = item.topic || ''
      topicError.value = ''
    }
  },
  { immediate: true }
)

watch(
  () => props.abstractItem,
  (item) => {
    if (item) {
      abstractTopic.value = item.topic || ''
      abstractText.value = item.abstract || ''
      abstractError.value = ''
    }
  },
  { immediate: true }
)

watch(
  () => [props.showSettings, props.initialReminderSettings],
  ([open, initial]) => {
    if (open && initial) {
      reminderSettings.value = {
        abstract_reminder_days: Number(initial.abstract_reminder_days) || 7,
        arxiv_reminder_days: Number(initial.arxiv_reminder_days) || 7,
      }
    }
  },
  { immediate: true, deep: true }
)

async function saveTopic() {
  if (!props.topicItem || !topicText.value.trim()) return
  savingTopic.value = true
  topicError.value = ''
  try {
    const targetId = props.topicItem.id
    await seminarApi.topic(targetId, topicText.value.trim())
    emit('topic-saved', targetId)
    notify('汇报标题已更新')
  } catch (e) {
    topicError.value = e.message || '更新标题失败'
  } finally {
    savingTopic.value = false
  }
}

async function saveAbstract() {
  if (!props.abstractItem) return
  savingAbstract.value = true
  abstractError.value = ''
  try {
    const targetId = props.abstractItem.id
    await seminarApi.abstract(targetId, abstractText.value, abstractTopic.value.trim())
    emit('abstract-saved', targetId)
    notify('主讲摘要与标题已保存')
  } catch (e) {
    abstractError.value = e.message
  } finally {
    savingAbstract.value = false
  }
}

async function saveSettings() {
  savingSettings.value = true
  try {
    const payload = {
      abstract_reminder_days: Number(reminderSettings.value.abstract_reminder_days),
      arxiv_reminder_days: Number(reminderSettings.value.arxiv_reminder_days),
    }
    await seminarApi.updateSettings(payload)
    emit('settings-saved', payload)
    notify('提醒设置已更新')
  } catch (e) {
    notify(e.message, 'error')
  } finally {
    savingSettings.value = false
  }
}
</script>

<template>
  <div>
    <BaseDialog :open="!!topicItem" title="修改汇报标题" :busy="savingTopic" @close="emit('close-topic')">
      <form class="form-grid" @submit.prevent="saveTopic">
        <p class="muted">
          为 <strong>{{ topicItem?.date }}</strong> 组会修改主讲汇报标题：
        </p>
        <label>
          汇报标题 / 主题 *
          <input
            v-model="topicText"
            type="text"
            required
            maxlength="300"
            placeholder="请输入汇报主题（支持 LaTeX 公式，如 $H_0$）"
          />
        </label>
        <div v-if="hasLatex(topicText)" class="abstract-preview-wrap">
          <div class="abstract-preview-label">LaTeX 实时渲染预览：</div>
          <div class="abstract-preview-content seminar-abstract" v-html="renderLatex(topicText)"></div>
        </div>
        <p v-if="topicError" class="error-banner">{{ topicError }}</p>
        <div class="form-actions">
          <button type="button" class="button secondary" :disabled="savingTopic" @click="emit('close-topic')">取消</button>
          <button type="submit" class="button primary" :disabled="savingTopic || !topicText.trim()">保存标题</button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog
      :open="!!abstractItem"
      :title="abstractItem?.abstract ? '编辑主讲摘要与标题' : '填写主讲摘要与标题'"
      :busy="savingAbstract"
      @close="emit('close-abstract')"
    >
      <form class="form-grid" @submit.prevent="saveAbstract">
        <label>
          汇报标题 / 主题 *
          <input
            v-model="abstractTopic"
            type="text"
            required
            maxlength="300"
            placeholder="请输入汇报主题（支持 LaTeX 公式）"
          />
        </label>
        <div v-if="hasLatex(abstractTopic)" class="abstract-preview-wrap">
          <div class="abstract-preview-label">标题 LaTeX 实时渲染预览：</div>
          <div class="abstract-preview-content seminar-abstract" v-html="renderLatex(abstractTopic)"></div>
        </div>
        <label>
          主讲摘要
          <textarea v-model="abstractText" rows="8" required maxlength="20000" placeholder="请输入主讲摘要（支持 LaTeX 公式）..." />
        </label>
        <div v-if="hasLatex(abstractText)" class="abstract-preview-wrap">
          <div class="abstract-preview-label">摘要 LaTeX 实时渲染预览：</div>
          <div class="abstract-preview-content seminar-abstract" v-html="renderLatex(abstractText)"></div>
        </div>
        <p v-if="abstractError" class="error-banner">{{ abstractError }}</p>
        <div class="form-actions">
          <button type="button" class="button secondary" :disabled="savingAbstract" @click="emit('close-abstract')">取消</button>
          <button type="submit" class="button primary" :disabled="savingAbstract || !abstractText.trim() || !abstractTopic.trim()">保存内容</button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog :open="showSettings" title="组会提醒时间设置" :busy="savingSettings" @close="emit('close-settings')">
      <form class="form-grid" @submit.prevent="saveSettings">
        <p class="muted">设置系统在组会临近前多少天，向对应成员弹出站内待办提醒（默认 7 天）：</p>
        <div class="form-row">
          <label>主讲摘要提前提醒天数
            <input v-model.number="reminderSettings.abstract_reminder_days" type="number" min="1" max="60" required />
          </label>
          <label>arXiv 分享提前提醒天数
            <input v-model.number="reminderSettings.arxiv_reminder_days" type="number" min="1" max="60" required />
          </label>
        </div>
        <div class="form-actions">
          <button class="button secondary" type="button" :disabled="savingSettings" @click="emit('close-settings')">取消</button>
          <button class="button primary" type="submit" :disabled="savingSettings">保存设置</button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog :open="showChanges" :title="conflicts.length ? '改期冲突核对' : '改期草稿'" :wide="true" @close="emit('close-changes')">
      <p v-if="conflicts.length" class="error-banner">其他人已修改部分日程，冲突项不会被保存。请恢复或重新选择日期。</p>
      <div class="change-list">
        <article v-for="change in draftList" :key="change.id">
          <div>
            <strong>{{ seminars.find(item => item.id === change.id)?.topic || `组会 #${change.id}` }}</strong>
            <p class="mono muted">{{ change.expected_date }} → <span class="accent">{{ change.date }}</span></p>
            <p v-if="conflicts.find(item => item.id === change.id)" class="conflict-note">当前：{{ conflicts.find(item => item.id === change.id).current_date || '记录已删除' }}</p>
          </div>
          <button type="button" class="button small ghost" @click="emit('reset-one', change)"><AppIcon name="undo" />恢复</button>
        </article>
      </div>
      <div class="form-actions">
        <button type="button" class="button secondary" @click="emit('close-changes')">返回轨道</button>
        <button type="button" v-if="!conflicts.length" class="button primary" @click="emit('close-changes'); emit('persist-changes')">确认保存</button>
      </div>
    </BaseDialog>
  </div>
</template>

<style scoped>
.abstract-preview-wrap {
  margin-top: -6px;
  margin-bottom: 10px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px dashed var(--accent);
  border-radius: 8px;
}
.abstract-preview-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--accent);
  margin-bottom: 6px;
  letter-spacing: 0.03em;
}
.abstract-preview-content {
  font-size: 13px;
  line-height: 1.7;
  color: var(--text);
  margin-bottom: 0 !important;
}
.change-list {
  display: grid;
  gap: 10px;
}
.change-list article {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  padding: 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 10px;
}
.change-list strong {
  font-size: 13px;
}
.change-list p {
  margin-top: 3px;
  font-size: 12px;
}
.conflict-note {
  color: var(--danger) !important;
}
</style>
