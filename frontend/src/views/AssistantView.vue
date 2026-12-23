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
const ZOOM_LEVELS = [75, 85, 90, 100, 110, 125, 140, 150]
const ZOOM_STORAGE_KEY = 'labhub_alphaxiv_zoom_pct'

const route = useRoute()

const arxivInput = ref('')
const paperContext = ref(null)
const embeddedAlphaxivUrl = ref(ALPHAXIV_WEB_URL)
const embedReloadKey = ref(0)
const copiedLink = ref(false)
const statusMessage = ref('')
const isExpanded = ref(false)
const zoomPercent = ref(100)

let copyFeedbackTimer = null
let statusTimer = null
let previousBodyOverflow = ''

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

function restoreBodyOverflow() {
  if (typeof document !== 'undefined' && document.body) {
    document.body.style.overflow = previousBodyOverflow
  }
}

function handleGlobalKeydown(e) {
  if (e?.key === 'Escape' && isExpanded.value) {
    isExpanded.value = false
    setStatus('已还原窗口大小。')
    return
  }
  if (e && (e.ctrlKey || e.metaKey) && !e.altKey) {
    if (e.key === '=' || e.key === '+') {
      e.preventDefault()
      zoomIn()
    } else if (e.key === '-') {
      e.preventDefault()
      zoomOut()
    } else if (e.key === '0') {
      e.preventDefault()
      resetZoom()
    }
  }
}

watch(isExpanded, (expanded) => {
  if (typeof document === 'undefined' || !document.body) return
  if (expanded) {
    previousBodyOverflow = document.body.style.overflow || ''
    document.body.style.overflow = 'hidden'
  } else {
    restoreBodyOverflow()
  }
})

onBeforeUnmount(() => {
  clearPendingTimers()
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleGlobalKeydown)
  }
  if (isExpanded.value) {
    restoreBodyOverflow()
  }
})

const normalizedArxivId = computed(() => cleanArxivId(arxivInput.value) || '')
const alphaxivTargetUrl = computed(() =>
  normalizedArxivId.value ? `https://www.alphaxiv.org/abs/${normalizedArxivId.value}` : ALPHAXIV_WEB_URL
)
const isViewingPaper = computed(() => embeddedAlphaxivUrl.value !== ALPHAXIV_WEB_URL)
const canZoomOut = computed(() => zoomPercent.value > ZOOM_LEVELS[0])
const canZoomIn = computed(() => zoomPercent.value < ZOOM_LEVELS[ZOOM_LEVELS.length - 1])
const iframeZoomStyle = computed(() => {
  if (zoomPercent.value === 100) return {}
  const scale = zoomPercent.value / 100
  const invPct = `${(100 / scale).toFixed(4)}%`
  return {
    width: invPct,
    height: invPct,
    transform: `scale(${scale})`,
    transformOrigin: '0 0'
  }
})

function persistZoom(pct) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ZOOM_STORAGE_KEY, String(pct))
    }
  } catch {
    // ignore storage quota / privacy errors
  }
}

function zoomOut() {
  const idx = ZOOM_LEVELS.indexOf(zoomPercent.value)
  const next = idx > 0 ? ZOOM_LEVELS[idx - 1] : ZOOM_LEVELS[0]
  if (next === zoomPercent.value) return
  zoomPercent.value = next
  persistZoom(next)
  setStatus(`已缩放至 ${next}%。`)
}

function zoomIn() {
  const idx = ZOOM_LEVELS.indexOf(zoomPercent.value)
  const next = idx >= 0 && idx < ZOOM_LEVELS.length - 1 ? ZOOM_LEVELS[idx + 1] : ZOOM_LEVELS[ZOOM_LEVELS.length - 1]
  if (next === zoomPercent.value) return
  zoomPercent.value = next
  persistZoom(next)
  setStatus(`已缩放至 ${next}%。`)
}

function resetZoom() {
  if (zoomPercent.value === 100) return
  zoomPercent.value = 100
  persistZoom(100)
  setStatus('已恢复 100% 原始比例。')
}

function toggleExpandedWindow() {
  isExpanded.value = !isExpanded.value
  setStatus(isExpanded.value ? '已放大 alphaXiv 窗口（按 Esc 还原）。' : '已还原窗口大小。')
}

function setStatus(msg) {
  statusMessage.value = msg
  if (statusTimer) clearTimeout(statusTimer)
  statusTimer = setTimeout(() => {
    statusMessage.value = ''
    statusTimer = null
  }, 2600)
}

function safeExternalHttpsUrl(url, fallback) {
  if (typeof url !== 'string') return fallback
  const trimmed = url.trim()
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return fallback
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' ? parsed.toString() : fallback
  } catch {
    return fallback
  }
}

function loadAlphaxivInWorkbench(url = alphaxivTargetUrl.value) {
  embeddedAlphaxivUrl.value = safeExternalHttpsUrl(url, ALPHAXIV_WEB_URL)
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

function openAlphaxivCompanionWindow(url = embeddedAlphaxivUrl.value || ALPHAXIV_WEB_URL) {
  if (typeof window === 'undefined') return
  const targetUrl = safeExternalHttpsUrl(url, ALPHAXIV_WEB_URL)
  const availW = window.screen?.availWidth || 1440
  const availH = window.screen?.availHeight || 900
  const width = Math.min(1220, Math.max(760, Math.round(availW * 0.72)))
  const height = Math.min(920, Math.max(660, availH - 72))
  const left = Math.max(0, Math.round((availW - width) / 2))
  const top = 36
  window.open(targetUrl, '_blank', `popup=yes,width=${width},height=${height},left=${left},top=${top},noopener,noreferrer`)
  setStatus('已在独立窗口打开 alphaXiv（支持正常登录与持久会话）。')
}

function openChatGptCompanionWindow(url = CHATGPT_WEB_URL) {
  if (typeof window === 'undefined') return
  const targetUrl = safeExternalHttpsUrl(url, CHATGPT_WEB_URL)
  const width = Math.min(580, Math.max(420, Math.round((window.screen?.availWidth || 1440) * 0.38)))
  const height = Math.min(900, Math.max(660, (window.screen?.availHeight || 900) - 80))
  const left = Math.max(0, (window.screen?.availWidth || 1440) - width - 16)
  const top = 40
  window.open(targetUrl, '_blank', `popup=yes,width=${width},height=${height},left=${left},top=${top},noopener,noreferrer`)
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
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = Number(localStorage.getItem(ZOOM_STORAGE_KEY))
      if (ZOOM_LEVELS.includes(saved)) {
        zoomPercent.value = saved
      }
    }
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleGlobalKeydown)
  }
  syncArxivContextFromRoute()
})
</script>

<template>
  <div :class="['assistant-minimal-page', 'assistant-main-pane', { 'is-expanded': isExpanded }]">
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
        <div class="zoom-control-group" role="group" aria-label="alphaXiv 页面缩放">
          <button
            type="button"
            class="button small ghost zoom-step-btn"
            :disabled="!canZoomOut"
            aria-label="缩小页面"
            title="缩小页面"
            @click="zoomOut"
          >
            −
          </button>
          <button
            type="button"
            class="button small ghost zoom-reset-btn"
            :title="zoomPercent === 100 ? '当前 100%' : '点击复位为 100%'"
            @click="resetZoom"
          >
            {{ zoomPercent }}%
          </button>
          <button
            type="button"
            class="button small ghost zoom-step-btn"
            :disabled="!canZoomIn"
            aria-label="放大页面"
            title="放大页面"
            @click="zoomIn"
          >
            +
          </button>
        </div>

        <button
          type="button"
          class="button small ghost icon-action-btn expand-window-btn"
          :class="{ 'is-active': isExpanded }"
          :aria-pressed="isExpanded"
          :title="isExpanded ? '还原窗口大小（Esc）' : '放大窗口至铺满视口（Esc 还原）'"
          @click="toggleExpandedWindow"
        >
          <svg
            v-if="!isExpanded"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="15 3 21 3 21 9" />
            <polyline points="9 21 3 21 3 15" />
            <line x1="21" y1="3" x2="14" y2="10" />
            <line x1="3" y1="21" x2="10" y2="14" />
          </svg>
          <svg
            v-else
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="4 14 10 14 10 20" />
            <polyline points="20 10 14 10 14 4" />
            <line x1="14" y1="10" x2="21" y2="3" />
            <line x1="3" y1="21" x2="10" y2="14" />
          </svg>
          <span class="action-label">{{ isExpanded ? '还原' : '放大窗口' }}</span>
        </button>

        <span class="toolbar-divider" aria-hidden="true"></span>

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
        <button
          type="button"
          class="button small secondary icon-action-btn"
          title="浏览器禁止跨站 iframe 承载 OAuth 登录；点击在顶层独立窗口打开 alphaXiv 以正常登录和使用"
          @click="openAlphaxivCompanionWindow()"
        >
          <AppIcon name="user" :size="14" />
          <span class="action-label">登录 / 独立窗</span>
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
          :style="iframeZoomStyle"
          title="alphaXiv 工作台页内工作区"
          class="alphaxiv-embed-frame"
          referrerpolicy="no-referrer-when-downgrade"
          allowfullscreen
        ></iframe>
      </div>
      <div class="embed-statusbar">
        <span class="embed-hint">
          alphaXiv 页内支持免登录速览；因浏览器安全策略禁止跨站 iframe 承载 OAuth 登录，如需登录或互动请点「登录 / 独立窗」或「新标签」（若页内已跳转被拦截，点「刷新」即可恢复）。ChatGPT 点右上角「ChatGPT 伴随小窗」并排使用。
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

.zoom-control-group {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.28));
  border-radius: 9px;
  overflow: hidden;
  background: var(--input-bg, rgba(15, 23, 42, 0.04));
}

.zoom-step-btn {
  min-width: 26px;
  padding: 4px 7px;
  border-radius: 0;
  font-weight: 600;
  line-height: 1;
}

.zoom-reset-btn {
  min-width: 44px;
  padding: 4px 6px;
  border-radius: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  border-left: 1px solid var(--border, rgba(148, 163, 184, 0.2));
  border-right: 1px solid var(--border, rgba(148, 163, 184, 0.2));
}

.expand-window-btn.is-active {
  color: var(--accent, #22d3ee);
  background: color-mix(in srgb, var(--accent, #22d3ee) 12%, transparent);
}

.assistant-minimal-page.is-expanded {
  position: fixed;
  inset: 0;
  z-index: 1200;
  max-width: none;
  width: 100vw;
  height: 100dvh;
  margin: 0;
  padding: 8px;
  gap: 8px;
  background: var(--bg, #f4f1e9);
}

.assistant-minimal-page.is-expanded .alphaxiv-embed-card {
  flex: 1 1 auto;
  min-height: 0;
}

.assistant-minimal-page.is-expanded .alphaxiv-frame-shell {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
}

.assistant-minimal-page.is-expanded .embed-statusbar {
  padding: 4px 12px;
}

.alphaxiv-frame-shell {
  position: relative;
  overflow: hidden;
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
