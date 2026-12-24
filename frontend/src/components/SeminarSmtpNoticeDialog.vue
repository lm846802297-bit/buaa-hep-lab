<script setup>
import { computed, ref, watch } from 'vue'
import { mailboxApi } from '../api/client'
import { buildSeminarNoticeBody, parseExternalEmails, formatSeminarDateTime, formatNoticeBodyToHtml } from '../utils/smtpNotice'
import { effectiveSeminarStatus } from '../utils/schedule'
import BaseDialog from './BaseDialog.vue'
import AppIcon from './AppIcon.vue'
import ThinHoundCheckbox from './ThinHoundCheckbox.vue'
import { confirmAction, notify } from '../composables/feedback'

const props = defineProps({
  open: { type: Boolean, default: false },
  seminars: { type: Array, default: () => [] },
  nextSeminarItem: { type: Object, default: null },
  members: { type: Array, default: () => [] },
  currentUser: { type: Object, default: null }
})

const emit = defineEmits(['close'])

const sendingSeminarNotice = ref(false)
const selectedNoticeSeminarId = ref(null)
const noticeSubject = ref('')
const noticeBody = ref('')
const selectedMemberEmails = ref([])
const externalEmailsRaw = ref('')

const registeredMembersWithEmail = computed(() => {
  return props.members.filter(m => {
    if (!m.email || !m.email.includes('@')) return false
    const emailLower = m.email.trim().toLowerCase()
    const nameTrim = (m.real_name || m.name || '').trim()
    if (emailLower === 'admin@example.org' || nameTrim === '系统管理员') return false
    return true
  })
})

const parsedExternalEmails = computed(() => {
  return parseExternalEmails(externalEmailsRaw.value)
})

const allNoticeRecipients = computed(() => {
  const set = new Set([...selectedMemberEmails.value, ...parsedExternalEmails.value])
  return Array.from(set)
})

const selectableSeminars = computed(() => {
  return props.seminars.filter(s => effectiveSeminarStatus(s) === 'upcoming')
})

function populateNoticeTemplate(targetSeminar) {
  if (!targetSeminar) return
  const sharers = (targetSeminar.presentations || [])
    .map(p => p.presenter_name)
    .filter(Boolean)
    .join('，')
  const adminName = props.currentUser?.real_name || props.currentUser?.name || '管理员'
  const dateFormatted = formatSeminarDateTime(targetSeminar.date, targetSeminar.time)

  noticeSubject.value = dateFormatted ? `【组会通知】${dateFormatted}` : '【组会通知】'
  noticeBody.value = buildSeminarNoticeBody({
    dateStr: targetSeminar.date,
    timeStr: targetSeminar.time,
    location: targetSeminar.location,
    presenterName: targetSeminar.presenter_name,
    presentationsText: sharers,
    topic: targetSeminar.topic,
    abstract: targetSeminar.abstract,
    adminName
  })
}

function initNoticeForm() {
  const target = props.nextSeminarItem || props.seminars.find(s => s.status === 'upcoming') || props.seminars[0] || null
  selectedNoticeSeminarId.value = target?.id || null
  populateNoticeTemplate(target)
  selectedMemberEmails.value = registeredMembersWithEmail.value.map(m => m.email.toLowerCase())
  externalEmailsRaw.value = ''
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) initNoticeForm()
  },
  { immediate: true }
)

function handleNoticeSeminarChange() {
  const target = props.seminars.find(s => s.id === selectedNoticeSeminarId.value)
  if (target) {
    populateNoticeTemplate(target)
  }
}

function toggleAllMembers() {
  if (selectedMemberEmails.value.length === registeredMembersWithEmail.value.length) {
    selectedMemberEmails.value = []
  } else {
    selectedMemberEmails.value = registeredMembersWithEmail.value.map(m => m.email.toLowerCase())
  }
}

async function handleSendSeminarNotice() {
  if (!allNoticeRecipients.value.length) {
    notify('请至少勾选一位组员或输入有效的外部接收邮箱', 'error')
    return
  }
  if (!noticeSubject.value.trim()) {
    notify('请输入邮件主题', 'error')
    return
  }
  if (!noticeBody.value.trim()) {
    notify('请输入邮件正文', 'error')
    return
  }

  const confirmed = await confirmAction(
    `确定要向 ${allNoticeRecipients.value.length} 位收件人发送本次组会通知吗？\n\n主题：${noticeSubject.value.trim()}`,
    {
      title: '确认发送组会通知邮件',
      confirmLabel: '立即发送',
      danger: false
    }
  )
  if (!confirmed) return

  sendingSeminarNotice.value = true
  try {
    const rawBody = noticeBody.value.trim()
    const emailHtml = formatNoticeBodyToHtml(rawBody)
    const res = await mailboxApi.sendSeminarNotice({
      subject: noticeSubject.value.trim(),
      body: rawBody,
      body_text: rawBody,
      body_html: emailHtml,
      recipients: allNoticeRecipients.value,
      external_emails: allNoticeRecipients.value,
      seminar_id: selectedNoticeSeminarId.value || null
    })
    notify(res.message || '组会通知邮件已成功发出！可在【邮箱】查看发件归档。')
    emit('close')
  } catch (e) {
    notify(e.message || '发送组会通知失败，请先在邮箱设置中检查 SMTP 发信配置', 'error')
  } finally {
    sendingSeminarNotice.value = false
  }
}
</script>

<template>
  <BaseDialog
    :open="open"
    title="发送组会通知邮件"
    :wide="true"
    :busy="sendingSeminarNotice"
    @close="emit('close')"
  >
    <form class="seminar-notice-form" @submit.prevent="handleSendSeminarNotice">
      <!-- 关联排期选择与概览 -->
      <div class="notice-section glass-card">
        <div class="notice-section-header">
          <h4><AppIcon name="calendar" :size="16" /> 选择关联组会场次</h4>
          <span class="muted text-xs">正文模板将自动提取所选组会的主讲人、时间、地点与汇报主题</span>
        </div>

        <div class="form-row notice-seminar-picker">
          <label>
            组会场次
            <select v-model="selectedNoticeSeminarId" @change="handleNoticeSeminarChange">
              <option v-for="s in (selectableSeminars.length ? selectableSeminars : seminars)" :key="s.id" :value="s.id">
                {{ s.date }} {{ s.time || '' }} · {{ s.presenter_name || '无主讲人' }} ({{ s.topic || '工作汇报' }})
              </option>
            </select>
          </label>
        </div>
      </div>

      <!-- 收件人配置 -->
      <div class="notice-section glass-card">
        <div class="notice-section-header">
          <div class="header-with-actions">
            <h4><AppIcon name="user" :size="16" /> 收件人设置（共 {{ allNoticeRecipients.length }} 人）</h4>
            <div class="recipients-quick-actions">
              <button type="button" class="button small ghost" @click="toggleAllMembers">
                {{ selectedMemberEmails.length === registeredMembersWithEmail.length ? '取消全选组员' : '全选组员' }}
              </button>
            </div>
          </div>
          <span class="muted text-xs">支持已注册组员多选，以及通过下方输入框输入未注册本系统的外部邮箱</span>
        </div>

        <!-- 已注册组员勾选流 -->
        <div class="member-recipients-container">
          <label class="section-sublabel">
            已注册组员 (已选 {{ selectedMemberEmails.length }} / {{ registeredMembersWithEmail.length }} 人)：
          </label>
          <div class="member-checkboxes-grid">
            <label
              v-for="m in registeredMembersWithEmail"
              :key="m.id"
              class="member-checkbox-card"
              :class="{ checked: selectedMemberEmails.includes(m.email.toLowerCase()) }"
            >
              <ThinHoundCheckbox
                v-model="selectedMemberEmails"
                :value="m.email.toLowerCase()"
                :size="18"
              />
              <div class="member-card-info">
                <span class="member-name">{{ m.real_name || m.name }}</span>
                <span class="member-email mono">{{ m.email }}</span>
              </div>
            </label>
          </div>
        </div>

        <!-- 外部邮箱输入 -->
        <div class="external-recipients-container">
          <label class="section-sublabel">
            其他外部邮箱（支持逗号、分号或换行分隔多个地址）：
          </label>
          <textarea
            v-model="externalEmailsRaw"
            rows="2"
            class="external-email-input mono"
            placeholder="如：collaborator@example.edu, guest@univ.edu"
            aria-label="其他外部收件邮箱"
          ></textarea>
          <div v-if="parsedExternalEmails.length" class="parsed-external-hint">
            <span class="badge cyan-subtle">
              已识别 {{ parsedExternalEmails.length }} 个外部邮箱：{{ parsedExternalEmails.join(', ') }}
            </span>
          </div>
        </div>
      </div>

      <!-- 邮件内容拟定 -->
      <div class="notice-section glass-card">
        <div class="notice-section-header">
          <h4><AppIcon name="edit" :size="16" /> 邮件正文（可自由编辑，发送前请仔细核对）</h4>
          <button
            type="button"
            class="button small ghost"
            title="根据当前所选组会重新生成模板正文"
            @click="handleNoticeSeminarChange"
          >
            <AppIcon name="undo" :size="13" /> 重新填充模板
          </button>
        </div>

        <div class="form-group notice-subject-group">
          <label>
            邮件主题
            <input
              v-model="noticeSubject"
              type="text"
              required
              placeholder="邮件主题"
            />
          </label>
        </div>

        <div class="form-group">
          <label>
            邮件正文
            <textarea
              v-model="noticeBody"
              rows="14"
              required
              class="notice-body-textarea"
              placeholder="请输入邮件正文..."
            ></textarea>
          </label>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="form-actions notice-modal-actions">
        <button
          type="button"
          class="button secondary"
          :disabled="sendingSeminarNotice"
          @click="emit('close')"
        >
          取消
        </button>
        <button
          type="submit"
          class="button primary"
          :disabled="sendingSeminarNotice || !allNoticeRecipients.length"
        >
          <AppIcon name="paper" :size="16" />
          <span>{{ sendingSeminarNotice ? '正在发信…' : `确认向 ${allNoticeRecipients.length} 位收件人发送` }}</span>
        </button>
      </div>
    </form>
  </BaseDialog>
</template>

<style scoped>
.badge.cyan-subtle {
  font-size: 11px;
  color: var(--accent);
  background: rgba(46, 125, 243, 0.1);
  border: 1px solid rgba(46, 125, 243, 0.25);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 6px;
}

.seminar-notice-form {
  display: grid;
  gap: 16px;
}

.notice-section {
  padding: 16px;
  border-radius: 12px;
  display: grid;
  gap: 12px;
}

.notice-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--line);
}

.notice-section-header h4 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text);
}

.header-with-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.text-xs {
  font-size: 12px;
}

.section-sublabel {
  font-size: 12.5px;
  color: var(--soft);
  font-weight: 500;
  margin-bottom: 6px;
  display: block;
}

.member-checkboxes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 8px;
  max-height: 160px;
  overflow-y: auto;
  padding: 4px;
}

.member-checkbox-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--line);
  cursor: pointer;
  transition: all 0.15s ease;
  user-select: none;
}

.member-checkbox-card:hover,
.member-checkbox-card:focus-within {
  border-color: var(--accent);
  background: var(--raised);
}

.member-checkbox-card.checked {
  border-color: var(--accent);
  background: var(--raised);
}

.member-checkbox-card input[type="checkbox"] {
  accent-color: var(--accent);
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.member-card-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.member-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-email {
  font-size: 11px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.external-email-input {
  width: 100%;
  font-size: 13px;
  line-height: 1.5;
}

.parsed-external-hint {
  margin-top: 6px;
}

.notice-body-textarea {
  font-family: inherit;
  font-size: 13.5px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.notice-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 4px;
}

[data-theme-style="vanta-fog"] .member-checkbox-card:hover {
  border-color: rgba(174, 222, 211, 0.4) !important;
  background: rgba(218, 238, 235, 0.05) !important;
}

[data-theme-style="vanta-fog"] .member-checkbox-card.checked {
  background: rgba(174, 222, 211, 0.12) !important;
}
</style>
