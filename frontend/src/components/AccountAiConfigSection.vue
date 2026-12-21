<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import { notify } from '../composables/feedback'
import {
  AI_STORAGE_KEY,
  PRESET_PROVIDERS,
  isAiAssistantReady,
  isAiConnectivityPassed,
  loadAiConfig,
  normalizeModelItem,
  saveAiConfig,
  setAiConnectivityPassed,
} from '../services/aiConfigState'

const aiReady = ref(false)
const connectivityPassed = ref(false)
const testing = ref(false)
const saving = ref(false)
const statusError = ref('')
const statusSuccess = ref('')

const form = reactive({
  provider: 'deepseek',
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
  apiKey: '',
})

const selectedPreset = computed(() => (
  PRESET_PROVIDERS.find(p => p.id === form.provider) || PRESET_PROVIDERS[0]
))

const presetModels = computed(() => selectedPreset.value?.models || [])

function syncFromStorage() {
  const cfg = loadAiConfig()
  form.provider = cfg.provider || 'deepseek'
  form.baseUrl = cfg.baseUrl || ''
  form.model = cfg.model || ''
  form.apiKey = cfg.apiKey || ''
  connectivityPassed.value = isAiConnectivityPassed()
  aiReady.value = isAiAssistantReady()
}

function handleProviderChange() {
  const preset = PRESET_PROVIDERS.find(p => p.id === form.provider)
  if (preset && preset.id !== 'custom') {
    form.baseUrl = preset.baseUrl
    if (preset.defaultModel) form.model = preset.defaultModel
  }
  statusError.value = ''
  statusSuccess.value = ''
}

function buildConfigPayload() {
  const baseUrl = String(form.baseUrl || '').trim()
  const model = String(form.model || '').trim()
  const apiKey = String(form.apiKey || '').trim()
  const preset = PRESET_PROVIDERS.find(p => p.id === form.provider)
  const existingModels = Array.isArray(preset?.models) && preset.models.length
    ? preset.models.map(normalizeModelItem)
    : []
  const models = model && !existingModels.some(m => m.id === model)
    ? [normalizeModelItem(model), ...existingModels]
    : existingModels

  return {
    ...loadAiConfig(),
    provider: form.provider,
    baseUrl,
    model,
    apiKey,
    models: models.length ? models : [normalizeModelItem(model || 'deepseek-chat')],
  }
}

function validateForm() {
  const baseUrl = String(form.baseUrl || '').trim()
  const model = String(form.model || '').trim()
  const apiKey = String(form.apiKey || '').trim()
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
    return '请输入有效的 http:// 或 https:// 接口地址 (Base URL)'
  }
  if (!model) {
    return '请填写或选择模型名称 (Model ID)'
  }
  if (form.provider !== 'ollama' && !apiKey) {
    return '请输入对应的 API Key（仅保存在当前浏览器本地，不上传服务器）'
  }
  return ''
}

function handleSaveAiConfig() {
  statusError.value = ''
  statusSuccess.value = ''
  const err = validateForm()
  if (err) {
    statusError.value = err
    notify(err, 'warning')
    return
  }
  saving.value = true
  try {
    const payload = buildConfigPayload()
    saveAiConfig(payload)
    setAiConnectivityPassed(false)
    syncFromStorage()
    statusSuccess.value = '已保存本地配置，请点击「测试连通性并启用」以激活邮件抽取与文献翻译功能。'
    notify('AI 本地配置已保存，请测试连通性以启用')
  } finally {
    saving.value = false
  }
}

async function handleTestAndEnable() {
  statusError.value = ''
  statusSuccess.value = ''
  const err = validateForm()
  if (err) {
    statusError.value = err
    notify(err, 'warning')
    return
  }
  testing.value = true
  try {
    const payload = buildConfigPayload()
    saveAiConfig(payload)
    const { testAiConnection } = await import('../services/aiService')
    const result = await testAiConnection(payload)
    if (result?.ok) {
      setAiConnectivityPassed(true)
      syncFromStorage()
      statusSuccess.value = result.message || '连通性验证通过，已激活邮件日程抽取与 arXiv 翻译能力。'
      notify('AI 接口连通性测试通过，已启用')
    } else {
      setAiConnectivityPassed(false)
      syncFromStorage()
      statusError.value = result?.message || '连通性测试未通过，请检查 Base URL、模型名称与 API Key'
      notify(statusError.value, 'error')
    }
  } catch (e) {
    setAiConnectivityPassed(false)
    syncFromStorage()
    statusError.value = e?.message || '连通性测试失败，请检查网络连接或跨域配置'
    notify(statusError.value, 'error')
  } finally {
    testing.value = false
  }
}

function handleClearAiConfig() {
  try {
    localStorage.removeItem(AI_STORAGE_KEY)
  } catch (_) {}
  setAiConnectivityPassed(false)
  syncFromStorage()
  statusError.value = ''
  statusSuccess.value = '已清除当前浏览器的本地 AI 配置。'
  notify('已清除本地 AI 配置')
}

onMounted(() => {
  syncFromStorage()
  if (typeof window !== 'undefined') {
    window.addEventListener('labhub-ai-config-changed', syncFromStorage)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('labhub-ai-config-changed', syncFromStorage)
  }
})
</script>

<template>
  <section id="section-ai-config" class="panel account-section ai-config-account-section">
    <div class="section-title-row">
      <div>
        <h2>AI 辅助解析接口设置（可选 · 本地 BYOK）</h2>
        <p class="muted" style="font-size: 13px; margin: 4px 0 0;">
          用于激活工作台中的「学术邮箱日程/通知提取」「智能粘贴解析」与「arXiv 文献中文翻译」。凭证仅保存在当前浏览器本地 <code>localStorage</code>，不会上传至平台服务器；网页版 AI 助手（alphaXiv / ChatGPT）无需此配置。
        </p>
      </div>
      <div class="zotero-status-badge" :class="{ 'is-connected': aiReady }">
        <AppIcon :name="aiReady ? 'check' : 'sparkles'" :size="14" />
        <span>{{ aiReady ? '已验证并启用' : (connectivityPassed ? '待完善配置' : '未启用（按需配置）') }}</span>
      </div>
    </div>

    <form class="form-grid zotero-form-grid" @submit.prevent="handleTestAndEnable">
      <label class="field">
        <span class="label-text">模型服务商预设</span>
        <select v-model="form.provider" class="input" @change="handleProviderChange">
          <option v-for="item in PRESET_PROVIDERS" :key="item.id" :value="item.id">
            {{ item.name }}
          </option>
        </select>
        <small v-if="selectedPreset?.hint" class="muted">{{ selectedPreset.hint }}</small>
      </label>

      <label class="field">
        <span class="label-text">接口地址 (OpenAI 兼容 Base URL)</span>
        <input
          v-model="form.baseUrl"
          type="url"
          class="input"
          placeholder="例如 https://api.deepseek.com/v1"
          autocomplete="off"
        />
      </label>

      <label class="field">
        <span class="label-text">模型名称 (Model ID)</span>
        <input
          v-model="form.model"
          type="text"
          class="input"
          list="account-ai-preset-models"
          placeholder="例如 deepseek-chat 或 gpt-4o-mini"
          autocomplete="off"
        />
        <datalist id="account-ai-preset-models">
          <option v-for="m in presetModels" :key="m.id" :value="m.id">{{ m.name }}</option>
        </datalist>
      </label>

      <label class="field">
        <span class="label-text">API Key（本地加密隔离，不落库）</span>
        <input
          v-model="form.apiKey"
          type="password"
          class="input"
          autocomplete="new-password"
          :placeholder="form.provider === 'ollama' ? 'Ollama 本地模式无需 API Key' : '粘贴您的个人 API Key'"
        />
      </label>

      <p v-if="statusError" class="inline-error" role="alert">{{ statusError }}</p>
      <p v-if="statusSuccess" class="ai-status-ok" role="status">{{ statusSuccess }}</p>

      <div class="form-actions zotero-form-actions">
        <button
          type="submit"
          class="button primary"
          :disabled="testing || saving"
        >
          {{ testing ? '测试连通性中…' : '测试连通性并启用' }}
        </button>

        <button
          type="button"
          class="button secondary"
          :disabled="testing || saving"
          @click="handleSaveAiConfig"
        >
          仅保存草稿
        </button>

        <button
          type="button"
          class="button secondary danger-text"
          :disabled="testing || saving"
          @click="handleClearAiConfig"
        >
          清除本地配置
        </button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.ai-status-ok {
  grid-column: 1 / -1;
  margin: 0;
  font-size: 13px;
  color: var(--success, #1f7a4c);
}
</style>
