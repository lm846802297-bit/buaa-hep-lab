<script setup>
import { ref, watch } from 'vue'
import { mailboxApi } from '../api/client'
import BaseDialog from './BaseDialog.vue'
import AppIcon from './AppIcon.vue'
import ThinHoundCheckbox from './ThinHoundCheckbox.vue'
import SlidingSegmented from './SlidingSegmented.vue'
import { notify, confirmAction } from '../composables/feedback'

const props = defineProps({
  open: { type: Boolean, default: false },
  isAdmin: { type: Boolean, default: false },
  config: { type: Object, required: true },
  currentUser: { type: Object, default: null }
})

const emit = defineEmits(['close', 'config-saved', 'config-deleted'])

const configTab = ref('incoming') // 'incoming' | 'outgoing'

const smtpConfig = ref({
  has_config: false,
  host: '',
  port: 465,
  use_ssl: true,
  username: '',
  from_email: '',
  from_name: '',
  has_password: false,
  use_imap_password: false,
  has_imap_password: false,
  imap_email: '',
  updated_at: ''
})

const smtpForm = ref({
  host: '',
  port: 465,
  use_ssl: true,
  username: '',
  password: '',
  use_imap_password: true,
  from_email: '',
  from_name: ''
})
const editingSmtpPassword = ref(false)
const testingSmtpConn = ref(false)
const smtpTestResult = ref(null)
const savingSmtp = ref(false)

const configForm = ref({
  email_address: '',
  protocol: 'imap',
  server_host: '',
  server_port: 993,
  use_ssl: true,
  username: '',
  password: ''
})
const editingIncomingPassword = ref(false)
const testingConn = ref(false)
const testResult = ref(null)
const savingConfig = ref(false)
const deletingConfig = ref(false)

const presets = [
  {
    name: '163 网易',
    domain: '@163.com',
    imapHost: 'imap.163.com',
    popHost: 'pop.163.com',
    imapPort: 993,
    popPort: 995
  },
  {
    name: 'QQ 邮箱',
    domain: '@qq.com',
    imapHost: 'imap.qq.com',
    popHost: 'pop.qq.com',
    imapPort: 993,
    popPort: 995
  },
  {
    name: '自定义',
    domain: '',
    imapHost: '',
    popHost: '',
    imapPort: 993,
    popPort: 995
  }
]
const activePreset = ref('自定义')

const smtpPresets = [
  {
    name: '163 网易',
    domain: '@163.com',
    host: 'smtp.163.com',
    port: 465,
    use_ssl: true
  },
  {
    name: 'QQ 邮箱',
    domain: '@qq.com',
    host: 'smtp.qq.com',
    port: 465,
    use_ssl: true
  },
  {
    name: '自定义',
    domain: '',
    host: '',
    port: 465,
    use_ssl: true
  }
]
const activeSmtpPreset = ref('自定义')

function applySmtpPreset(p) {
  activeSmtpPreset.value = p.name
  if (p.name === '自定义') return
  smtpForm.value.host = p.host
  smtpForm.value.port = p.port
  smtpForm.value.use_ssl = p.use_ssl
  if (p.domain && !smtpForm.value.from_email.includes('@')) {
    smtpForm.value.from_email = (smtpForm.value.from_email || '') + p.domain
  }
  if (!smtpForm.value.username) {
    smtpForm.value.username = smtpForm.value.from_email
  }
}

function applyPreset(p) {
  activePreset.value = p.name
  if (p.name === '自定义') return
  const isPop = configForm.value.protocol === 'pop3'
  configForm.value.server_host = isPop ? p.popHost : p.imapHost
  configForm.value.server_port = isPop ? p.popPort : p.imapPort
  configForm.value.use_ssl = true
  if (p.domain && !configForm.value.email_address.includes('@')) {
    configForm.value.email_address = (configForm.value.email_address || '') + p.domain
  }
  if (!configForm.value.username) {
    configForm.value.username = configForm.value.email_address
  }
}

function onProtocolChange(newProto) {
  configForm.value.protocol = newProto
  const preset = presets.find(p => p.name === activePreset.value)
  if (preset && preset.name !== '自定义') {
    configForm.value.server_host = newProto === 'pop3' ? preset.popHost : preset.imapHost
    configForm.value.server_port = newProto === 'pop3' ? preset.popPort : preset.imapPort
  } else {
    configForm.value.server_port = newProto === 'pop3' ? 995 : 993
  }
}

function onEmailBlur() {
  if (configForm.value.email_address) {
    const email = configForm.value.email_address.trim()
    if (!configForm.value.username) {
      configForm.value.username = email
    }
    const lower = email.toLowerCase()
    for (const p of presets) {
      if (p.domain && lower.endsWith(p.domain)) {
        applyPreset(p)
        break
      }
    }
  }
}

async function loadSmtpConfig() {
  if (!props.isAdmin) return
  try {
    const res = await mailboxApi.getSmtpConfig()
    smtpConfig.value = res
    editingSmtpPassword.value = false
    if (res.has_config) {
      smtpForm.value = {
        host: res.host || '',
        port: res.port || 465,
        use_ssl: res.use_ssl !== false,
        username: res.username || '',
        password: '',
        use_imap_password: res.use_imap_password ?? Boolean(res.has_imap_password),
        from_email: res.from_email || res.username || '',
        from_name: res.from_name || props.currentUser?.real_name || props.currentUser?.name || ''
      }
      const matched = smtpPresets.find(p => p.domain && res.username?.toLowerCase().endsWith(p.domain))
      activeSmtpPreset.value = matched ? matched.name : '自定义'
    } else {
      const defaultEmail = props.currentUser?.email || props.config?.email_address || ''
      smtpForm.value = {
        host: '',
        port: 465,
        use_ssl: true,
        username: defaultEmail,
        password: '',
        use_imap_password: Boolean(props.config?.has_config || res.has_imap_password),
        from_email: defaultEmail,
        from_name: props.currentUser?.real_name || props.currentUser?.name || ''
      }
      if (defaultEmail) {
        const matched = smtpPresets.find(p => p.domain && defaultEmail.toLowerCase().endsWith(p.domain))
        activeSmtpPreset.value = matched ? matched.name : '自定义'
      } else {
        activeSmtpPreset.value = '自定义'
      }
    }
  } catch (e) {
    console.warn('加载 SMTP 配置失败:', e)
  }
}

async function initModalForms() {
  testResult.value = null
  smtpTestResult.value = null
  editingIncomingPassword.value = false
  editingSmtpPassword.value = false
  configTab.value = 'incoming'

  if (props.config?.has_config) {
    configForm.value = {
      email_address: props.config.email_address || '',
      protocol: props.config.protocol || 'imap',
      server_host: props.config.server_host || '',
      server_port: props.config.server_port || 993,
      use_ssl: props.config.use_ssl !== false,
      username: props.config.username || '',
      password: ''
    }
    const currentAddr = (props.config.email_address || '').toLowerCase()
    const matched = presets.find(p => p.domain && currentAddr.endsWith(p.domain))
    activePreset.value = matched ? matched.name : '自定义'
  } else {
    const defaultEmail = props.currentUser?.email || ''
    configForm.value = {
      email_address: defaultEmail,
      protocol: 'imap',
      server_host: '',
      server_port: 993,
      use_ssl: true,
      username: defaultEmail,
      password: ''
    }
    if (defaultEmail) {
      const matched = presets.find(p => p.domain && defaultEmail.toLowerCase().endsWith(p.domain))
      activePreset.value = matched ? matched.name : '自定义'
    } else {
      activePreset.value = '自定义'
    }
  }

  if (props.isAdmin) {
    await loadSmtpConfig()
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) initModalForms()
  },
  { immediate: true }
)

async function handleTestSmtpConnection() {
  smtpTestResult.value = null
  testingSmtpConn.value = true
  try {
    const res = await mailboxApi.testSmtp({
      host: smtpForm.value.host,
      port: Number(smtpForm.value.port),
      use_ssl: Boolean(smtpForm.value.use_ssl),
      username: smtpForm.value.username,
      password: smtpForm.value.password || '',
      use_imap_password: Boolean(smtpForm.value.use_imap_password),
      from_email: smtpForm.value.from_email
    })
    smtpTestResult.value = res
  } catch (e) {
    smtpTestResult.value = { success: false, message: e.message || 'SMTP 测试连接失败，请检查填写参数与授权码' }
  } finally {
    testingSmtpConn.value = false
  }
}

async function handleSaveSmtpConfig() {
  if (!smtpForm.value.host || !smtpForm.value.username || !smtpForm.value.from_email) {
    notify('请完整填写 SMTP 服务器地址、用户名与发件人邮箱', 'error')
    return
  }
  if (!smtpForm.value.use_imap_password && !smtpConfig.value.has_password && !smtpForm.value.password) {
    notify('首次设置独立发件服务必须提供客户端专用授权码', 'error')
    return
  }
  savingSmtp.value = true
  try {
    const res = await mailboxApi.saveSmtpConfig({
      host: smtpForm.value.host,
      port: Number(smtpForm.value.port),
      use_ssl: Boolean(smtpForm.value.use_ssl),
      username: smtpForm.value.username,
      password: smtpForm.value.password || undefined,
      use_imap_password: Boolean(smtpForm.value.use_imap_password),
      from_email: smtpForm.value.from_email,
      from_name: smtpForm.value.from_name
    })
    smtpConfig.value = res
    editingSmtpPassword.value = false
    smtpForm.value.password = ''
    notify('SMTP 发信配置已成功保存！')
    emit('close')
  } catch (e) {
    notify(e.message || '保存 SMTP 配置失败', 'error')
  } finally {
    savingSmtp.value = false
  }
}

async function handleTestConnection() {
  testResult.value = null
  testingConn.value = true
  try {
    const res = await mailboxApi.testConfig({
      email_address: configForm.value.email_address,
      protocol: configForm.value.protocol,
      server_host: configForm.value.server_host,
      server_port: Number(configForm.value.server_port),
      use_ssl: Boolean(configForm.value.use_ssl),
      username: configForm.value.username,
      password: configForm.value.password || ''
    })
    testResult.value = res
  } catch (e) {
    testResult.value = { success: false, message: e.message || '连接测试异常，请检查填写参数' }
  } finally {
    testingConn.value = false
  }
}

async function handleSaveConfig() {
  if (!configForm.value.email_address || !configForm.value.server_host || !configForm.value.username) {
    notify('请完整填写邮箱地址、服务器与用户名', 'error')
    return
  }
  if (!props.config?.has_config && !configForm.value.password) {
    notify('首次设置邮箱必须提供客户端专用授权码', 'error')
    return
  }

  savingConfig.value = true
  try {
    const res = await mailboxApi.saveConfig({
      email_address: configForm.value.email_address,
      protocol: configForm.value.protocol,
      server_host: configForm.value.server_host,
      server_port: Number(configForm.value.server_port),
      use_ssl: Boolean(configForm.value.use_ssl),
      username: configForm.value.username,
      password: configForm.value.password || undefined
    })
    editingIncomingPassword.value = false
    configForm.value.password = ''
    notify('邮箱配置已成功保存！')
    emit('config-saved', res)
    emit('close')
  } catch (e) {
    notify(e.message || '保存配置失败', 'error')
  } finally {
    savingConfig.value = false
  }
}

async function handleDeleteConfig() {
  const ok = await confirmAction('确定要解绑当前邮箱吗？解绑后将清除本地邮件缓存。', {
    title: '解绑邮箱',
    confirmLabel: '确认解绑',
    danger: true
  })
  if (!ok) return
  deletingConfig.value = true
  try {
    await mailboxApi.deleteConfig()
    notify('邮箱配置已成功解除绑定')
    emit('config-deleted')
    emit('close')
  } catch (e) {
    notify(e.message || '解绑失败', 'error')
  } finally {
    deletingConfig.value = false
  }
}
</script>

<template>
  <BaseDialog
    :open="open"
    :title="isAdmin ? '配置个人学术邮箱与发信服务' : '配置个人学术邮箱'"
    :busy="savingConfig || testingConn || deletingConfig || savingSmtp || testingSmtpConn"
    @close="emit('close')"
  >
    <!-- 管理员专享 Tab 切换 -->
    <SlidingSegmented v-if="isAdmin" class="segmented config-tab-segmented">
      <button
        type="button"
        :class="{ active: configTab === 'incoming' }"
        @click="configTab = 'incoming'"
      >
        接收服务 (IMAP / POP3)
      </button>
      <button
        type="button"
        :class="{ active: configTab === 'outgoing' }"
        @click="configTab = 'outgoing'"
      >
        发送服务 (SMTP - 管理员专属)
      </button>
    </SlidingSegmented>

    <!-- 1. 接收配置表单 (IMAP/POP3) -->
    <form v-if="configTab === 'incoming'" class="mail-config-form" @submit.prevent="handleSaveConfig">
      <!-- 常用服务预设 -->
      <div class="form-group">
        <label class="form-label">快速预设模板</label>
        <div class="presets-row">
          <button
            v-for="p in presets"
            :key="p.name"
            type="button"
            class="preset-btn"
            :class="{ active: activePreset === p.name }"
            @click="applyPreset(p)"
          >
            {{ p.name }}
          </button>
        </div>
      </div>

      <!-- 协议选择 -->
      <div class="form-group">
        <label class="form-label">接收协议</label>
        <SlidingSegmented class="segmented proto-segmented">
          <button
            type="button"
            :class="{ active: configForm.protocol === 'imap' }"
            @click="onProtocolChange('imap')"
          >
            IMAP（推荐，支持实时同步与邮件状态）
          </button>
          <button
            type="button"
            :class="{ active: configForm.protocol === 'pop3' }"
            @click="onProtocolChange('pop3')"
          >
            POP3
          </button>
        </SlidingSegmented>
      </div>

      <!-- 邮箱地址与用户名 -->
      <div class="form-row">
        <label>
          邮箱地址
          <input
            v-model="configForm.email_address"
            type="text"
            placeholder="如：user@example.edu"
            required
            @blur="onEmailBlur"
          />
          <small class="muted field-hint">
            请输入完整的机构或个人邮箱地址
          </small>
        </label>
        <label>
          登录用户名
          <input
            v-model="configForm.username"
            type="text"
            placeholder="通常为完整邮箱地址"
            required
          />
          <small class="muted field-hint">
            大部分机构邮箱登录名通常为完整邮箱地址
          </small>
        </label>
      </div>

      <!-- 客户端专用授权码 -->
      <div class="form-group">
        <label class="form-label">客户端专用授权码</label>

        <!-- 已保存状态：不可查看明文，仅提供修改按钮 -->
        <div v-if="config.has_password && !editingIncomingPassword" class="saved-secret-box">
          <div class="saved-secret-info">
            <span class="status-dot green"></span>
            <span class="saved-secret-text">已安全保存客户端授权码（不可查看）</span>
          </div>
          <button
            type="button"
            class="button small secondary"
            @click="editingIncomingPassword = true"
          >
            修改授权码
          </button>
        </div>

        <!-- 输入或修改状态 -->
        <div v-else class="secret-edit-wrap">
          <input
            v-model="configForm.password"
            type="password"
            autocomplete="new-password"
            autocorrect="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder="请输入客户端专用授权码"
            :required="!config.has_password"
            aria-label="收信邮箱客户端专用授权码"
          />
          <button
            v-if="config.has_password"
            type="button"
            class="button small ghost"
            @click="editingIncomingPassword = false; configForm.password = ''"
          >
            取消
          </button>
        </div>

        <small class="muted field-hint">
          各类学术机构与公共邮箱均使用客户端专用授权码或密码进行认证。授权码一旦输入即安全加密存储，不支持查看，仅支持重新输入修改。
        </small>
      </div>

      <!-- 服务器与端口 -->
      <div class="form-row">
        <label>
          {{ configForm.protocol.toUpperCase() }} 服务器地址
          <input
            v-model="configForm.server_host"
            type="text"
            placeholder="如：imap.example.edu"
            required
          />
          <small class="muted field-hint">
            机构邮箱请向管理员咨询 IMAP/POP3 服务器地址及端口
          </small>
        </label>
        <label>
          端口号
          <input
            v-model.number="configForm.server_port"
            type="number"
            placeholder="993"
            required
          />
          <small class="muted field-hint">
            默认端口：IMAP <strong>993</strong> / POP3 <strong>995</strong>
          </small>
        </label>
      </div>

      <!-- SSL 安全传输开关 -->
      <div class="ssl-checkbox-wrap">
        <ThinHoundCheckbox v-model="configForm.use_ssl" :size="18" class="checkbox-label">
          <span>启用 SSL / TLS 安全加密连接（推荐默认开启）</span>
        </ThinHoundCheckbox>
      </div>

      <!-- 连接测试反馈信息 -->
      <div v-if="testResult" class="test-feedback-box" :class="testResult.success ? 'success' : 'error'">
        <AppIcon :name="testResult.success ? 'check' : 'warning'" :size="16" />
        <span>{{ testResult.message }}</span>
      </div>

      <!-- 弹窗底部操作栏 -->
      <div class="form-actions config-actions">
        <button
          v-if="config.has_config"
          type="button"
          class="button danger ghost unbind-btn"
          :disabled="deletingConfig || savingConfig || testingConn"
          @click="handleDeleteConfig"
        >
          {{ deletingConfig ? '正在解除…' : '解除绑定' }}
        </button>

        <button
          type="button"
          class="button secondary"
          :disabled="testingConn || savingConfig"
          @click="handleTestConnection"
        >
          <AppIcon name="clock" :size="15" />
          <span>{{ testingConn ? '正在测试连接…' : '测试连接' }}</span>
        </button>

        <button
          type="submit"
          class="button primary"
          :disabled="savingConfig || testingConn"
        >
          {{ savingConfig ? '正在保存…' : '保存配置' }}
        </button>
      </div>
    </form>

    <!-- 2. 发件配置表单 (SMTP 管理员专属) -->
    <form v-else-if="configTab === 'outgoing' && isAdmin" class="mail-config-form" @submit.prevent="handleSaveSmtpConfig">
      <!-- 常用服务预设 -->
      <div class="form-group">
        <label class="form-label">快速预设模板</label>
        <div class="presets-row">
          <button
            v-for="p in smtpPresets"
            :key="p.name"
            type="button"
            class="preset-btn"
            :class="{ active: activeSmtpPreset === p.name }"
            @click="applySmtpPreset(p)"
          >
            {{ p.name }}
          </button>
        </div>
      </div>

      <!-- 服务器与端口 -->
      <div class="form-row">
        <label>
          SMTP 服务器地址
          <input
            v-model="smtpForm.host"
            type="text"
            placeholder="如：smtp.example.edu 或 smtp.163.com"
            required
          />
          <small class="muted field-hint">
            机构邮箱请向管理员咨询发信 SMTP 地址及端口
          </small>
        </label>
        <label>
          端口号
          <input
            v-model.number="smtpForm.port"
            type="number"
            placeholder="465"
            required
          />
          <small class="muted field-hint">
            默认端口：SSL/TLS <strong>465</strong>，STARTTLS <strong>587</strong>
          </small>
        </label>
      </div>

      <!-- SSL 开关 -->
      <div class="ssl-checkbox-wrap">
        <ThinHoundCheckbox v-model="smtpForm.use_ssl" :size="18" class="checkbox-label">
          <span>启用 SSL / TLS 安全加密（465 端口默认推荐开启）</span>
        </ThinHoundCheckbox>
      </div>

      <!-- SMTP 登录用户名 -->
      <div class="form-group">
        <label>
          SMTP 登录用户名
          <input
            v-model="smtpForm.username"
            type="text"
            placeholder="如：user@example.edu"
            required
          />
          <small class="muted field-hint">
            通常为发件人邮箱完整账号
          </small>
        </label>
      </div>

      <!-- 发信客户端授权码 -->
      <div class="form-group">
        <!-- 选项：复用接收服务 (IMAP) 客户端专用授权码 -->
        <div v-if="config.has_config || smtpConfig.has_imap_password" class="use-imap-option">
          <ThinHoundCheckbox v-model="smtpForm.use_imap_password" :size="18" class="checkbox-label imap-sync-checkbox">
            <span>使用与接收服务 (IMAP) 相同的客户端授权码（推荐）</span>
          </ThinHoundCheckbox>
          <div v-if="smtpForm.use_imap_password" class="imap-sync-tip">
            <AppIcon name="check" :size="15" />
            <span>已绑定接收服务 ({{ config.email_address || smtpConfig.imap_email }}) 的客户端授权码，发件与连通测试将直接复用该授权码，无需重复输入。</span>
          </div>
        </div>

        <!-- 独立客户端授权码配置 (当未勾选复用 IMAP 时展示) -->
        <div v-if="!smtpForm.use_imap_password" class="custom-secret-section">
          <label class="form-label">发信客户端专用授权码</label>

          <!-- 已保存状态：不可查看明文，仅提供修改按钮 -->
          <div v-if="smtpConfig.has_password && !editingSmtpPassword" class="saved-secret-box">
            <div class="saved-secret-info">
              <span class="status-dot green"></span>
              <span class="saved-secret-text">已安全保存客户端发信授权码（不可查看）</span>
            </div>
            <button
              type="button"
              class="button small secondary"
              @click="editingSmtpPassword = true"
            >
              修改授权码
            </button>
          </div>

          <!-- 输入或修改状态 -->
          <div v-else class="secret-edit-wrap">
            <input
              v-model="smtpForm.password"
              type="password"
              autocomplete="new-password"
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
              placeholder="请输入发信专用客户端授权码"
              :required="!smtpConfig.has_password && !smtpForm.use_imap_password"
              aria-label="发信邮箱客户端专用授权码"
            />
            <button
              v-if="smtpConfig.has_password"
              type="button"
              class="button small ghost"
              @click="editingSmtpPassword = false; smtpForm.password = ''"
            >
              取消
            </button>
          </div>

          <small class="muted field-hint">
            请填写邮箱客户端专用授权码（非网页端登录密码）。客户端授权码一旦输入即安全加密存储，不支持明文查看，仅支持重新输入修改。
          </small>
        </div>
      </div>

      <!-- 发件人信息 -->
      <div class="form-row">
        <label>
          发件人邮箱地址 (From Email)
          <input
            v-model="smtpForm.from_email"
            type="email"
            placeholder="如：user@example.edu"
            required
          />
          <small class="muted field-hint">
            通知邮件实际发出的发件人地址
          </small>
        </label>
        <label>
          发件人显示姓名 (From Name)
          <input
            v-model="smtpForm.from_name"
            type="text"
            placeholder="如：学术助理"
          />
          <small class="muted field-hint">
            通知邮件发送人显示名称（默认管理员真实姓名）
          </small>
        </label>
      </div>

      <!-- 连接测试反馈 -->
      <div v-if="smtpTestResult" class="test-feedback-box" :class="smtpTestResult.success ? 'success' : 'error'">
        <AppIcon :name="smtpTestResult.success ? 'check' : 'warning'" :size="16" />
        <span>{{ smtpTestResult.message }}</span>
      </div>

      <!-- 底部操作按钮 -->
      <div class="form-actions config-actions">
        <button
          type="button"
          class="button secondary"
          :disabled="testingSmtpConn || savingSmtp"
          @click="handleTestSmtpConnection"
        >
          <AppIcon name="clock" :size="15" />
          <span>{{ testingSmtpConn ? '正在测试发信连接…' : '测试发信连接' }}</span>
        </button>

        <button
          type="submit"
          class="button primary"
          :disabled="savingSmtp || testingSmtpConn"
        >
          {{ savingSmtp ? '正在保存…' : '保存 SMTP 配置' }}
        </button>
      </div>
    </form>
  </BaseDialog>
</template>

<style scoped>
.mail-config-form {
  display: grid;
  gap: 18px;
}

.form-group {
  display: grid;
  gap: 8px;
}

.form-label {
  font-size: 13px;
  color: var(--muted);
  font-weight: 500;
}

.presets-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.preset-btn {
  background: var(--raised);
  border: 1px solid var(--line);
  color: var(--muted);
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.18s ease;
}

.preset-btn:hover,
.preset-btn:focus-visible {
  color: var(--text);
  border-color: var(--accent);
}

.preset-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.preset-btn.active {
  background: var(--raised);
  border-color: var(--accent);
  color: var(--accent);
  font-weight: 500;
}

.proto-segmented {
  width: 100%;
}

.proto-segmented button {
  flex: 1;
  text-align: center;
}

.saved-secret-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 10px;
}

.saved-secret-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text);
}

.saved-secret-text {
  font-weight: 500;
}

.secret-edit-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.secret-edit-wrap input {
  flex: 1;
}

.use-imap-option {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 12px 14px;
  display: grid;
  gap: 8px;
}

.imap-sync-checkbox {
  font-weight: 600;
  color: var(--text);
}

.imap-sync-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--accent);
  padding-left: 24px;
  line-height: 1.45;
}

.custom-secret-section {
  display: grid;
  gap: 8px;
  margin-top: 10px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.status-dot.green {
  background: #10b981;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.5);
}

.field-hint {
  display: block;
  margin-top: 6px;
  font-size: 12px;
}

.ssl-checkbox-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.checkbox-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  cursor: pointer;
}

.test-feedback-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 10px;
  font-size: 13px;
  line-height: 1.5;
}

.test-feedback-box.success {
  background: rgba(76, 144, 107, 0.15);
  border: 1px solid rgba(175, 226, 196, 0.3);
  color: var(--success);
}

.test-feedback-box.error {
  background: var(--danger-bg);
  border: 1px solid rgba(255, 194, 196, 0.25);
  color: var(--danger);
}

.config-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
}

.unbind-btn {
  margin-right: auto;
}

.config-tab-segmented {
  width: 100%;
  margin-bottom: 18px;
}

.config-tab-segmented button {
  flex: 1;
  text-align: center;
  padding: 8px 12px;
  font-size: 13.5px;
}

[data-theme-style="vanta-fog"] .preset-btn.active {
  background: rgba(174, 222, 211, 0.18) !important;
  border-color: var(--accent, #c5e6df) !important;
  color: var(--accent, #c5e6df) !important;
}

[data-theme-style="vanta-fog"] .use-imap-option {
  background: rgba(174, 222, 211, 0.08) !important;
  border: 1px solid rgba(174, 222, 211, 0.25) !important;
}
</style>
