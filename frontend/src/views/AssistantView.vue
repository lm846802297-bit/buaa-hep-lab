<script setup>
import { ref, computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import { notify } from '../composables/feedback.js'
import { cleanArxivId } from '../utils/arxivHtml.js'

defineOptions({
  name: 'AssistantView'
})

const CHATGPT_WEB_URL = 'https://chatgpt.com/'
const ALPHAXIV_WEB_URL = 'https://www.alphaxiv.org/'

const route = useRoute()

const arxivInput = ref('')
const paperContext = ref(null)
const embeddedAlphaxivUrl = ref(ALPHAXIV_WEB_URL)
const embedReloadKey = ref(0)
const copiedLink = ref(false)
const statusMessage = ref('')

let copyFeedbackTimer = null
let statusTimer = null

function clearPendingTimers() {
  if (copyFeedbackTimer) {
    clearTimeout(copyFeedbackTimer)
    copyFeedbackTimer = null
  }
  if (statusTimer) {
    clearTimeout(statusTimer)
    statusTimer = null
  }
}

onBeforeUnmount(() => {
  clearPendingTimers()
})

const normalizedArxivId = computed(() => cleanArxivId(arxivInput.value) || '')
const alphaxivTargetUrl = computed(() =>
  normalizedArxivId.value ? `https://www.alphaxiv.org/abs/${normalizedArxivId.value}` : ALPHAXIV_WEB_URL
)
const isViewingPaper = computed(() => embeddedAlphaxivUrl.value !== ALPHAXIV_WEB_URL)

function setStatus(msg) {
  statusMessage.value = msg
  if (statusTimer) clearTimeout(statusTimer)
  statusTimer = setTimeout(() => {
    statusMessage.value = ''
    statusTimer = null
  }, 2600)
}

function loadAlphaxivInWorkbench(url = alphaxivTargetUrl.value) {
  embeddedAlphaxivUrl.value = url || ALPHAXIV_WEB_URL
  embedReloadKey.value += 1
}

function openArxivInEmbed() {
  const id = normalizedArxivId.value
  if (!id) {
    if (arxivInput.value.trim()) {
      notify('请输入有效的 arXiv 编号（如 2401.12345）', 'warning')
      return
    }
    loadAlphaxivInWorkbench(ALPHAXIV_WEB_URL)
    setStatus('已加载 alphaXiv 首页。')
    return
  }
  loadAlphaxivInWorkbench(`https://www.alphaxiv.org/abs/${id}`)
  setStatus(`已在页内打开 arXiv:${id}。`)
}

function reloadAlphaxivEmbed() {
  embedReloadKey.value += 1
  setStatus('已刷新 alphaXiv 页面。')
}

function resetAlphaxivEmbedHome() {
  arxivInput.value = ''
  paperContext.value = null
  loadAlphaxivInWorkbench(ALPHAXIV_WEB_URL)
  setStatus('已返回 alphaXiv 首页。')
}

function clearArxivInput() {
  arxivInput.value = ''
}

function dismissPaperContext() {
  paperContext.value = null
}

async function copyCurrentAlphaxivUrl() {
  const url = embeddedAlphaxivUrl.value
  if (!url) return
  if (typeof navigator === 'undefined' || !navigator?.clipboard?.writeText) {
    notify('当前浏览器不支持自动复制，请手动复制链接', 'warning')
    return
  }
  return navigator.clipboard.writeText(url)
    .then(() => {
      copiedLink.value = true
      if (copyFeedbackTimer) clearTimeout(copyFeedbackTimer)
      copyFeedbackTimer = setTimeout(() => {
        copiedLink.value = false
        copyFeedbackTimer = null
      }, 2000)
      setStatus('已复制当前 alphaXiv 链接。')
    })
    .catch(() => {
      notify('复制链接失败，请手动复制', 'error')
    })
}

function openChatGptCompanionWindow(url = CHATGPT_WEB_URL) {
  if (typeof window === 'undefined') return
  const width = Math.min(580, Math.max(420, Math.round((window.screen?.availWidth || 1440) * 0.38)))
  const height = Math.min(900, Math.max(660, (window.screen?.availHeight || 900) - 80))
  const left = Math.max(0, (window.screen?.availWidth || 1440) - width - 16)
  const top = 40
  window.open(url, '_blank', `popup=yes,width=${width},height=${height},left=${left},top=${top},noopener,noreferrer`)
  setStatus('已在右侧伴随小窗打开 ChatGPT。')
}

function syncArxivContextFromRoute() {
  const queryPaperId = cleanArxivId(route.query.paperId || route.query.discussArxiv) || ''
  if (!queryPaperId) return
  arxivInput.value = queryPaperId
  try {
    const raw =
      typeof sessionStorage !== 'undefined'
        ? (sessionStorage.getItem('labhub_pending_discuss_paper') || sessionStorage.getItem('laborbit_pending_discuss_paper'))
        : null
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && cleanArxivId(parsed.arxivId) === queryPaperId) {
        paperContext.value = parsed
      }
    }
  } catch {
    // ignore malformed session payload
  }
  loadAlphaxivInWorkbench(`https://www.alphaxiv.org/abs/${queryPaperId}`)
}

watch(() => [route.query.paperId, route.query.discussArxiv], () => {
  syncArxivContextFromRoute()
})

onMounted(() => {
  syncArxivContextFromRoute()
})
</script>

<template>
  <div class="assistant-minimal-page assistant-main-pane">
    <header id="tour-assistant-copilot" class="assistant-header panel-solid-surface">
      <div class="toolbar-brand">
        <span class="toolbar-title">AI 助手</span>
        <span class="toolbar-badge">alphaXiv 页内</span>
      </div>

      <form class="toolbar-search" @submit.prevent="openArxivInEmbed">
        <label class="sr-only" for="assistant-arxiv-id">arXiv 论文编号</label>
        <input
          id="assistant-arxiv-id"
          v-model="arxivInput"
          type="text"
          class="arxiv-bar-input"
          placeholder="输入 arXiv 编号（如 2401.12345）回车直达论文"
          @keydown.esc="clearArxivInput"
        />
        <button type="submit" class="button small secondary">打开</button>
        <button
          v-if="isViewingPaper"
          type="button"
          class="button small ghost"
          @click="resetAlphaxivEmbedHome"
        >
          首页
        </button>
      </form>

      <div class="toolbar-actions">
        <button
          type="button"
          class="button small ghost icon-action-btn"
          title="复制当前 alphaXiv 链接"
          @click="copyCurrentAlphaxivUrl"
        >
          <AppIcon :name="copiedLink ? 'check' : 'copy'" :size="14" />
          <span class="action-label">{{ copiedLink ? '已复制' : '复制' }}</span>
        </button>
        <button
          type="button"
          class="button small ghost icon-action-btn"
          title="刷新 alphaXiv 页内视图"
          @click="reloadAlphaxivEmbed"
        >
          <AppIcon name="refresh" :size="14" />
          <span class="action-label">刷新</span>
        </button>
        <a
          :href="embeddedAlphaxivUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="button small ghost assistant-link-btn"
          title="在新标签页打开当前 alphaXiv 页面"
        >
          <AppIcon name="external" :size="14" />
          <span class="action-label">新标签</span>
        </a>

        <span class="toolbar-divider" aria-hidden="true"></span>

        <button
          type="button"
          class="button small primary"
          title="OpenAI 安全策略限制 iframe 嵌入，点击在右侧独立小窗打开 ChatGPT 网页版"
          @click="openChatGptCompanionWindow()"
        >
          <AppIcon name="sparkle" :size="14" />
          ChatGPT 伴随小窗
        </button>
        <a
          :href="CHATGPT_WEB_URL"
          target="_blank"
          rel="noopener noreferrer"
          class="button small ghost assistant-link-btn"
          aria-label="在新标签页打开 ChatGPT 网页版"
          title="在新标签页打开 ChatGPT 网页版"
        >
          <AppIcon name="external" :size="14" />
        </a>
      </div>
    </header>

    <div v-if="paperContext?.title && normalizedArxivId" class="paper-context-strip panel-solid-surface">
      <span class="paper-context-text">
        已联动论文：<strong>{{ paperContext.title }}</strong>（arXiv:{{ normalizedArxivId }}）
      </span>
      <div class="paper-context-actions">
        <a
          :href="`https://arxiv.org/abs/${normalizedArxivId}`"
          target="_blank"
          rel="noopener noreferrer"
          class="button small ghost assistant-link-btn"
        >
          arXiv 原文
        </a>
        <button
          type="button"
          class="button small ghost"
          aria-label="关闭论文联动提示"
          @click="dismissPaperContext"
        >
          <AppIcon name="close" :size="13" />
        </button>
      </div>
    </div>

    <section
      id="tour-assistant-workspace"
      class="alphaxiv-embed-card panel-solid-surface"
      aria-label="alphaXiv 页内工作区"
    >
      <div class="alphaxiv-frame-shell">
        <iframe
          :key="`${embeddedAlphaxivUrl}-${embedReloadKey}`"
          :src="embeddedAlphaxivUrl"
          title="alphaXiv 工作台页内工作区"
          class="alphaxiv-embed-frame"
          referrerpolicy="no-referrer-when-downgrade"
          allowfullscreen
        ></iframe>
      </div>
      <div class="embed-statusbar">
        <span class="embed-hint">
          alphaXiv 直接在工作台内使用（若跨站登录受限请点「新标签」）；ChatGPT 因 OpenAI 限制页内嵌入，点右上角「ChatGPT 伴随小窗」并排使用。
        </span>
        <span class="status-live" aria-live="polite">{{ statusMessage }}</span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.assistant-minimal-page {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 1520px;
  margin: 0 auto;
  padding: 6px 4px 12px;
}

.assistant-main-pane {
  overflow: visible;
  position: relative;
}

.panel-solid-surface {
  background: var(--panel-solid, #0c0a1a);
  isolation: isolate;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.22));
  border-radius: 14px;
  box-shadow: var(--shadow-sm, 0 8px 24px rgba(0, 0, 0, 0.08));
}

.assistant-header {
  position: relative;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  flex-wrap: wrap;
}

.toolbar-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.toolbar-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.01em;
}

.toolbar-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent, #22d3ee) 14%, transparent);
  color: var(--accent, #22d3ee);
  border: 1px solid color-mix(in srgb, var(--accent, #22d3ee) 32%, transparent);
}

.toolbar-search {
  flex: 1 1 280px;
  max-width: 480px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.arxiv-bar-input {
  flex: 1;
  min-width: 0;
  padding: 6px 10px;
  border-radius: 9px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.28));
  background: var(--input-bg, rgba(15, 23, 42, 0.06));
  color: var(--ink);
  font-size: 13px;
}

.toolbar-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.toolbar-divider {
  width: 1px;
  height: 18px;
  background: var(--border, rgba(148, 163, 184, 0.28));
  margin: 0 2px;
}

.assistant-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  text-decoration: none;
}

.icon-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.paper-context-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 14px;
  font-size: 12.5px;
  color: var(--ink);
}

.paper-context-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.paper-context-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.alphaxiv-embed-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
}

.alphaxiv-frame-shell {
  width: 100%;
  height: calc(100dvh - 156px);
  min-height: 640px;
  background: #ffffff;
}

.alphaxiv-embed-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: #ffffff;
}

.embed-statusbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 14px;
  border-top: 1px solid var(--border, rgba(148, 163, 184, 0.18));
  font-size: 11.5px;
  color: var(--muted);
}

.embed-hint {
  line-height: 1.45;
}

.status-live {
  color: var(--accent, #22d3ee);
  font-weight: 500;
  white-space: nowrap;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.assistant-minimal-page :is(a, button, input):focus-visible {
  outline: 2px solid var(--accent, #22d3ee);
  outline-offset: 2px;
}

@media (max-width: 820px) {
  .assistant-header {
    padding: 10px 12px;
  }

  .toolbar-search {
    order: 3;
    flex-basis: 100%;
    max-width: none;
  }

  .action-label {
    display: none;
  }

  .alphaxiv-frame-shell {
    height: calc(100dvh - 205px);
    min-height: 520px;
  }

  .embed-statusbar {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .assistant-minimal-page * {
    transition: none !important;
    animation: none !important;
  }
}

@media print {
  .assistant-minimal-page {
    display: none !important;
  }
}
</style>
