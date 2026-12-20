<script setup>
import { ref, computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import { notify, confirmAction } from '../composables/feedback.js'
import { cleanArxivId } from '../utils/arxivHtml.js'

defineOptions({
  name: 'AssistantView'
})

const CHATGPT_WEB_URL = 'https://chatgpt.com/'
const ALPHAXIV_WEB_URL = 'https://www.alphaxiv.org/'
const HISTORY_STORAGE_KEY = 'labhub_web_ai_prompt_history'
const MAX_HISTORY_ITEMS = 12
const MAX_CHATGPT_QUERY_CHARS = 1600

const route = useRoute()

const WEB_AI_TOOLS = [
  {
    id: 'chatgpt',
    name: 'ChatGPT 网页版',
    badge: '理论推导 · 论文精读',
    url: CHATGPT_WEB_URL,
    hostLabel: 'chatgpt.com',
    description: '免 API 密钥配置，直接打开 ChatGPT 网页版，用于高能物理公式推导、量纲与对称性校验、arXiv 文献伴读及英文学术写作润色。',
    capabilities: [
      '理论物理与粒子唯象公式推导与量纲检查',
      'arXiv 论文核心假设、近似条件与结论梳理',
      'LaTeX 段落润色、摘要精简与审稿意见回复'
    ],
    primaryActionLabel: '直接打开 ChatGPT 网页版',
    launchWithPromptLabel: '右侧伴随小窗打开 ChatGPT'
  },
  {
    id: 'alphaxiv',
    name: 'alphaXiv 网页版',
    badge: 'arXiv 精读 · 论文讨论',
    url: ALPHAXIV_WEB_URL,
    hostLabel: 'www.alphaxiv.org',
    description: '免 API 密钥配置，直接打开 alphaXiv 网页版，支持 arXiv 论文交互式全文阅读、AI 伴读解析、公式与图表拆解及公开学术社区讨论。',
    capabilities: [
      '输入 arXiv 编号即可一键直达对应论文的 alphaXiv 交互阅读与讨论页',
      '结合论文原文开展公式拆解、假设核验、关键图表梳理与批注讨论',
      '浏览高能物理前沿预印本的社区点评与关联文献线索'
    ],
    primaryActionLabel: '新标签打开 alphaXiv',
    launchWithPromptLabel: '工作台页内加载 alphaXiv'
  }
]

const PROMPT_TEMPLATES = {
  chatgpt: [
    {
      id: 'cg-arxiv-read',
      title: 'arXiv 论文精读与假设核查',
      summary: '拆解核心模型、有效拉氏量、近似条件与实验限制',
      build: (paper) => {
        const header = paper?.arxivId
          ? `请精读 arXiv:${paper.arxivId}（https://arxiv.org/abs/${paper.arxivId}）${paper.title ? `《${paper.title}》` : ''}：`
          : '请精读以下高能理论 / 粒子唯象论文（请在此补充 arXiv 编号或摘要）：'
        const abstractLine = paper?.abstract ? `\n\n论文摘要参考：\n${paper.abstract}` : ''
        return `${header}${abstractLine}\n\n请按以下结构逐项分析：\n1. 核心物理问题与模型设定（规范群、新增粒子与拉格朗日量结构）；\n2. 关键理论假设、近似展开阶数及适用截断能标；\n3. 主要解析/数值结论与现有实验限制（LHC / 直接探测 / 宇宙学）；\n4. 值得进一步核验或可能存在薄弱点的推导细节。`
      }
    },
    {
      id: 'cg-derivation',
      title: '公式推导与量纲/对称性校验',
      summary: '核查符号、归一化因子、质量量纲与极限行为',
      build: () =>
        '请帮我逐步核查以下高能物理公式推导，重点检查：\n1. 每一项在自然单位制（ℏ = c = 1）下的质量量纲是否一致；\n2. 因子 2、π、对称因子及指标缩并符号是否有误；\n3. 在零耦合 / 解耦 / 非相对论极限下是否退化到已知结果。\n\n[请在此粘贴拉格朗日量或推导步骤]'
    },
    {
      id: 'cg-latex-polish',
      title: '英文 LaTeX 学术润色与审稿回复',
      summary: '保持物理术语严谨，优化 PRD / JHEP / EPJC 表达',
      build: () =>
        '请以高能物理理论期刊（PRD / JHEP）的学术写作风格润色以下英文段落，保持所有 LaTeX 数学公式与物理符号原样不变，不改动核心定量结论，并列出主要修改原因：\n\n[请在此粘贴英文 LaTeX 段落或审稿意见]'
    },
    {
      id: 'cg-pheno-bounds',
      title: '唯象参数空间与实验限制梳理',
      summary: '对比直接探测、对撞机与精密测量约束',
      build: () =>
        '针对以下粒子物理新物理模型，请梳理当前主要实验限制（包括 LHC 对撞机搜寻、暗物质直接/间接探测、电弱精密测量或中微子实验）及其对应的参数空间敏感区间，并标明需要重点核对的实验合作组与基准通道：\n\n[请在此描述模型粒子谱与耦合参数]'
    }
  ],
  alphaxiv: [
    {
      id: 'ax-paper-deep',
      title: 'alphaXiv 论文全文精读与公式拆解',
      summary: '直达 alphaXiv 论文页，逐节梳理模型与关键推导',
      build: (paper) => {
        const ref = paper?.arxivId
          ? `请结合 alphaXiv 页面（https://www.alphaxiv.org/abs/${paper.arxivId}）精读 arXiv:${paper.arxivId}${paper.title ? `《${paper.title}》` : ''}：`
          : '请结合当前打开的 alphaXiv 论文原文进行逐节精读：'
        return `${ref}\n1. 用简明语言概括本文要解决的高能物理核心问题与创新点；\n2. 逐项拆解核心拉格朗日量、关键近似条件与主要解析公式的物理含义；\n3. 解读核心结果图/表中的实验排除线或参数空间敏感区间；\n4. 指出文中值得进一步核验的假设或开放问题。`
      }
    },
    {
      id: 'ax-derivation-check',
      title: '关键推导步骤与图表细节追问',
      summary: '针对论文中的某条公式或图表向 alphaXiv 提问',
      build: (paper) => {
        const ref = paper?.arxivId ? `在 arXiv:${paper.arxivId} 中，` : '在当前论文中，'
        return `${ref}请帮我定位并详细解释以下公式/图表背后的推导细节：\n1. 写出从前一步方程过渡到该结论的中间代数步骤；\n2. 说明所采用的归一化约定、重整化方案或截断条件；\n3. 与经典基准模型或前期文献结果做定量对比。\n\n[请在此补充具体章节、公式编号或图号]`
      }
    },
    {
      id: 'ax-discussion-note',
      title: '组会汇报提纲与讨论问题整理',
      summary: '提炼论文汇报结构与组会问答切入点',
      build: (paper) => {
        const ref = paper?.arxivId ? `基于 arXiv:${paper.arxivId}${paper.title ? `《${paper.title}》` : ''}，` : '基于当前阅读的预印本论文，'
        return `${ref}请帮我整理一份 15 分钟组会文献汇报提纲：\n1. 研究动机与实验/理论背景（2-3 分钟）；\n2. 模型框架与核心计算方法（5 分钟）；\n3. 关键数值图表与物理解释（5 分钟）；\n4. 提出 3 个适合组会深入探讨的批判性问题与后续研究思路。`
      }
    },
    {
      id: 'ax-related-work',
      title: '关联文献脉络与实验约束对比',
      summary: '梳理同方向前期工作差异与后续检验通道',
      build: (paper) => {
        const ref = paper?.arxivId ? `围绕 arXiv:${paper.arxivId}，` : '围绕当前论文的研究主题，'
        return `${ref}请对比该工作与同领域代表性前期研究的核心差异：\n1. 在理论机制或有效场论算符选取上有何突破；\n2. 与最新 LHC / 暗物质直接探测 / 中微子 / 精密测量实验限制的兼容情况；\n3. 未来对撞机或高精度实验中最有希望区分该模型的观测量。`
      }
    }
  ]
}

const activeTemplateTab = ref('chatgpt')
const promptText = ref('')
const arxivInput = ref('')
const paperContext = ref(null)
const copiedState = ref(false)
const statusMessage = ref('')
const promptHistory = ref([])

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
const alphaxivTargetUrl = computed(() => normalizedArxivId.value ? `https://www.alphaxiv.org/abs/${normalizedArxivId.value}` : ALPHAXIV_WEB_URL)
const showAlphaxivEmbed = ref(true)
const expandAlphaxivEmbed = ref(false)
const embedReloadKey = ref(0)
const embeddedAlphaxivUrl = ref(ALPHAXIV_WEB_URL)
const embedSectionRef = ref(null)
const activeTemplates = computed(() => PROMPT_TEMPLATES[activeTemplateTab.value] || PROMPT_TEMPLATES.chatgpt)
const promptCharCount = computed(() => promptText.value.trim().length)

function setStatus(msg) {
  statusMessage.value = msg
  if (statusTimer) clearTimeout(statusTimer)
  statusTimer = setTimeout(() => {
    statusMessage.value = ''
    statusTimer = null
  }, 3200)
}

function loadHistory() {
  try {
    if (typeof localStorage === 'undefined') return []
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : []
  } catch {
    return []
  }
}

function persistHistory(items) {
  promptHistory.value = items.slice(0, MAX_HISTORY_ITEMS)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(promptHistory.value))
    }
  } catch {
    // ignore storage quota errors
  }
}

function recordPromptHistory(targetTool, text) {
  const clean = text.trim()
  if (!clean) return
  const next = [
    {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      tool: targetTool,
      text: clean,
      arxivId: normalizedArxivId.value || '',
      updatedAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    },
    ...promptHistory.value.filter(item => item.text !== clean)
  ].slice(0, MAX_HISTORY_ITEMS)
  persistHistory(next)
}

async function copyPromptToClipboard(text) {
  const payload = String(text || '').trim()
  if (!payload) return false
  if (typeof navigator === 'undefined' || !navigator?.clipboard?.writeText) {
    notify('当前浏览器环境不支持自动复制，请手动复制提示词', 'warning')
    return false
  }
  return navigator.clipboard.writeText(payload)
    .then(() => {
      copiedState.value = true
      if (copyFeedbackTimer) clearTimeout(copyFeedbackTimer)
      copyFeedbackTimer = setTimeout(() => {
        copiedState.value = false
        copyFeedbackTimer = null
      }, 2000)
      return true
    })
    .catch(() => {
      notify('复制到剪贴板失败，请手动选中复制', 'error')
      return false
    })
}

function openExternalWebUrl(url) {
  if (typeof window === 'undefined') return
  window.open(url, '_blank', 'noopener,noreferrer')
}

function openChatGptCompanionWindow(url = CHATGPT_WEB_URL) {
  if (typeof window === 'undefined') return
  const width = Math.min(580, Math.max(420, Math.round((window.screen?.availWidth || 1440) * 0.38)))
  const height = Math.min(900, Math.max(660, (window.screen?.availHeight || 900) - 80))
  const left = Math.max(0, (window.screen?.availWidth || 1440) - width - 16)
  const top = 40
  window.open(url, '_blank', `popup=yes,width=${width},height=${height},left=${left},top=${top},noopener,noreferrer`)
}

function loadAlphaxivInWorkbench(url = alphaxivTargetUrl.value) {
  embeddedAlphaxivUrl.value = url || ALPHAXIV_WEB_URL
  showAlphaxivEmbed.value = true
  embedReloadKey.value += 1
  if (embedSectionRef.value && typeof embedSectionRef.value.scrollIntoView === 'function') {
    embedSectionRef.value.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function resetAlphaxivEmbedHome() {
  loadAlphaxivInWorkbench(ALPHAXIV_WEB_URL)
  setStatus('已在工作台页内切换到 alphaXiv 首页。')
}

async function handleCopyOnly() {
  const text = promptText.value.trim()
  if (!text) {
    notify('请先输入或选择一个科研提示词模板', 'warning')
    return
  }
  const ok = await copyPromptToClipboard(text)
  if (ok) {
    recordPromptHistory(activeTemplateTab.value, text)
    notify('提示词已复制到剪贴板')
    setStatus('已复制提示词，可直接粘贴至 ChatGPT 或 alphaXiv 网页版。')
  }
}

async function launchChatGptWithPrompt(useCompanion = true) {
  const launcher = useCompanion ? openChatGptCompanionWindow : openExternalWebUrl
  const modeText = useCompanion ? '右侧伴随小窗' : '新标签页'
  const text = promptText.value.trim()
  if (!text) {
    launcher(CHATGPT_WEB_URL)
    setStatus(`已在${modeText}打开 ChatGPT 网页版。`)
    return
  }
  recordPromptHistory('chatgpt', text)
  const copied = await copyPromptToClipboard(text)
  if (text.length <= MAX_CHATGPT_QUERY_CHARS) {
    const targetUrl = `${CHATGPT_WEB_URL}?q=${encodeURIComponent(text)}`
    launcher(targetUrl)
    notify(copied ? `已自动带入提示词并在${modeText}打开 ChatGPT（同时已复制备份）` : `已带入提示词并在${modeText}打开 ChatGPT`)
    setStatus(`已通过网页参数带入提示词至 ChatGPT（${modeText}）。`)
  } else {
    launcher(CHATGPT_WEB_URL)
    notify(copied ? `提示词较长，已复制到剪贴板并在${modeText}打开 ChatGPT，粘贴即可发送` : `已在${modeText}打开 ChatGPT，请手动粘贴提示词`)
    setStatus(`提示词较长，已复制并打开 ChatGPT（${modeText}）。`)
  }
}

async function launchAlphaxivWithPrompt() {
  const targetUrl = alphaxivTargetUrl.value
  const text = promptText.value.trim()
  loadAlphaxivInWorkbench(targetUrl)
  if (!text) {
    setStatus(normalizedArxivId.value ? `已在工作台页内加载 alphaXiv 论文页（arXiv:${normalizedArxivId.value}）。` : '已在工作台页内加载 alphaXiv 网页版。')
    return
  }
  recordPromptHistory('alphaxiv', text)
  const copied = await copyPromptToClipboard(text)
  notify(copied ? '提示词已复制到剪贴板，已在工作台页内加载 alphaXiv（直接粘贴提问即可）' : '已在工作台页内加载 alphaXiv，请手动粘贴提示词')
  setStatus(normalizedArxivId.value ? `已复制提示词并在页内加载 alphaXiv（arXiv:${normalizedArxivId.value}）。` : '已复制提示词并在页内加载 alphaXiv。')
}

function applyTemplate(tpl) {
  const paper = normalizedArxivId.value
    ? {
        arxivId: normalizedArxivId.value,
        title: paperContext.value?.title || '',
        authors: paperContext.value?.authors || '',
        abstract: paperContext.value?.abstract || ''
      }
    : null
  promptText.value = tpl.build(paper)
  setStatus(`已载入模板「${tpl.title}」。`)
}

function buildArxivPromptNow(targetTab = 'chatgpt') {
  const id = normalizedArxivId.value
  if (!id) {
    notify('请输入有效的 arXiv 编号（例如 2401.12345）', 'warning')
    return
  }
  activeTemplateTab.value = targetTab
  const template = targetTab === 'alphaxiv' ? PROMPT_TEMPLATES.alphaxiv[0] : PROMPT_TEMPLATES.chatgpt[0]
  applyTemplate(template)
}

function clearPrompt() {
  promptText.value = ''
  setStatus('已清空提示词编辑区。')
}

function restoreHistoryItem(item) {
  promptText.value = item.text
  if (item.tool === 'alphaxiv' || item.tool === 'chatgpt') {
    activeTemplateTab.value = item.tool
  }
  if (item.arxivId) {
    arxivInput.value = item.arxivId
  }
  setStatus('已从本地草稿恢复提示词。')
}

function removeHistoryItem(id) {
  persistHistory(promptHistory.value.filter(item => item.id !== id))
}

async function clearHistory() {
  if (!promptHistory.value.length) return
  const ok = await confirmAction('确定要清空所有本地提示词草稿记录吗？', {
    title: '清空本地草稿',
    confirmLabel: '确认清空',
    danger: true
  })
  if (!ok) return
  persistHistory([])
  notify('已清空本地提示词草稿记录')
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
  embeddedAlphaxivUrl.value = `https://www.alphaxiv.org/abs/${queryPaperId}`
  showAlphaxivEmbed.value = true
  if (!promptText.value.trim()) {
    applyTemplate(PROMPT_TEMPLATES.alphaxiv[0])
  }
}

watch(() => [route.query.paperId, route.query.discussArxiv], () => {
  syncArxivContextFromRoute()
})

onMounted(() => {
  promptHistory.value = loadHistory()
  syncArxivContextFromRoute()
})
</script>

<template>
  <div class="assistant-web-page assistant-main-pane">
    <header id="tour-assistant-copilot" class="assistant-header panel-solid-surface">
      <div class="assistant-header-copy">
        <div class="assistant-eyebrow-row">
          <span class="assistant-eyebrow">WEB AI LAUNCHPAD</span>
          <span class="assistant-mode-pill">仅网页版 · ChatGPT &amp; alphaXiv</span>
        </div>
        <h1 class="assistant-title">AI 科研助手</h1>
        <p class="assistant-subtitle">
          无需配置任何 API 密钥或第三方模型接口，直接通过网页版使用 ChatGPT 与 alphaXiv 完成理论推导、arXiv 交互式精读与学术论文讨论。
        </p>
      </div>
      <div class="assistant-header-actions">
        <button
          type="button"
          class="button primary"
          @click="launchAlphaxivWithPrompt()"
        >
          <AppIcon name="book-open" :size="15" />
          页内使用 alphaXiv
        </button>
        <button
          type="button"
          class="button secondary"
          @click="launchChatGptWithPrompt(true)"
        >
          <AppIcon name="external" :size="15" />
          ChatGPT 伴随小窗
        </button>
      </div>
    </header>

    <section class="web-tools-grid" aria-label="已接入的网页版 AI 工具">
      <article
        v-for="tool in WEB_AI_TOOLS"
        :key="tool.id"
        class="web-tool-card panel-solid-surface"
        :data-ai-tool="tool.id"
      >
        <div class="tool-card-top">
          <div class="tool-card-title-wrap">
            <span class="tool-icon-badge" aria-hidden="true">
              <AppIcon :name="tool.id === 'alphaxiv' ? 'book-open' : 'sparkle'" :size="18" />
            </span>
            <div>
              <h2 class="tool-name">{{ tool.name }}</h2>
              <span class="tool-host">{{ tool.hostLabel }}</span>
            </div>
          </div>
          <span class="tool-role-badge">{{ tool.badge }}</span>
        </div>

        <p class="tool-desc">{{ tool.description }}</p>

        <ul class="tool-capability-list">
          <li v-for="cap in tool.capabilities" :key="cap">{{ cap }}</li>
        </ul>

        <div class="tool-card-actions">
          <a
            :href="tool.id === 'alphaxiv' ? alphaxivTargetUrl : tool.url"
            target="_blank"
            rel="noopener noreferrer"
            class="button primary assistant-link-btn"
          >
            <AppIcon name="external" :size="14" />
            {{ tool.primaryActionLabel }}
          </a>
          <button
            type="button"
            class="button secondary"
            @click="tool.id === 'alphaxiv' ? launchAlphaxivWithPrompt() : launchChatGptWithPrompt()"
          >
            <AppIcon name="send" :size="14" />
            {{ tool.launchWithPromptLabel }}
          </button>
        </div>
      </article>
    </section>

    <section
      ref="embedSectionRef"
      class="alphaxiv-embed-card panel-solid-surface"
      aria-label="alphaXiv 工作台内嵌工作区"
    >
      <div class="embed-toolbar">
        <div class="embed-toolbar-copy">
          <div class="embed-title-row">
            <h2 class="embed-title">alphaXiv 页内阅读与讨论区</h2>
            <span class="embed-live-badge">页内直嵌</span>
          </div>
          <p class="embed-url-line">
            当前页面：<code>{{ embeddedAlphaxivUrl }}</code>
          </p>
        </div>
        <div class="embed-toolbar-actions">
          <button type="button" class="button small secondary" @click="loadAlphaxivInWorkbench(alphaxivTargetUrl)">
            {{ normalizedArxivId ? `页内加载 arXiv:${normalizedArxivId}` : '刷新页内视图' }}
          </button>
          <button
            v-if="embeddedAlphaxivUrl !== ALPHAXIV_WEB_URL"
            type="button"
            class="button small ghost"
            @click="resetAlphaxivEmbedHome"
          >
            回到首页
          </button>
          <button type="button" class="button small ghost" @click="expandAlphaxivEmbed = !expandAlphaxivEmbed">
            {{ expandAlphaxivEmbed ? '标准高度' : '加高视图' }}
          </button>
          <button type="button" class="button small ghost" @click="showAlphaxivEmbed = !showAlphaxivEmbed">
            {{ showAlphaxivEmbed ? '收起' : '展开' }}
          </button>
          <a
            :href="embeddedAlphaxivUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="button small ghost assistant-link-btn"
          >
            <AppIcon name="external" :size="14" />
            新标签打开
          </a>
        </div>
      </div>

      <div v-if="showAlphaxivEmbed" :class="['alphaxiv-frame-shell', { expanded: expandAlphaxivEmbed }]">
        <iframe
          :key="`${embeddedAlphaxivUrl}-${embedReloadKey}`"
          :src="embeddedAlphaxivUrl"
          title="alphaXiv 工作台页内工作区"
          class="alphaxiv-embed-frame"
          referrerpolicy="no-referrer-when-downgrade"
          loading="lazy"
          allowfullscreen
        ></iframe>
      </div>
      <p class="embed-footnote">
        提示：alphaXiv 支持直接在工作台页内阅读与互动；若浏览器拦截跨站登录 Cookie，可点右上角「新标签打开」。ChatGPT 网页版因 OpenAI 强制安全策略（<code>frame-ancestors 'self'</code>）禁止第三方页内 iframe，建议使用上方「右侧伴随小窗」与工作台并排操作。
      </p>
    </section>

    <section id="tour-assistant-workspace" class="composer-card panel-solid-surface" aria-label="科研提示词工作台">
      <div class="composer-header">
        <div>
          <h2 class="composer-title">科研提示词工作台</h2>
          <p class="composer-desc">
            在本地整理公式、arXiv 编号或阅读问题后，一键带入 ChatGPT 网页版或直达 alphaXiv 论文页，不经由任何站内 API 转发。
          </p>
        </div>
        <div class="template-tabs" role="tablist" aria-label="提示词模板分组">
          <button
            type="button"
            role="tab"
            :aria-selected="activeTemplateTab === 'chatgpt'"
            :class="['tab-pill', { active: activeTemplateTab === 'chatgpt' }]"
            @click="activeTemplateTab = 'chatgpt'"
          >
            ChatGPT 模板
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="activeTemplateTab === 'alphaxiv'"
            :class="['tab-pill', { active: activeTemplateTab === 'alphaxiv' }]"
            @click="activeTemplateTab = 'alphaxiv'"
          >
            alphaXiv 模板
          </button>
        </div>
      </div>

      <div class="arxiv-context-bar">
        <label class="arxiv-label" for="assistant-arxiv-id">arXiv 文献联动（可选）</label>
        <div class="arxiv-input-row">
          <input
            id="assistant-arxiv-id"
            v-model="arxivInput"
            type="text"
            class="arxiv-input"
            placeholder="输入 arXiv 编号（如 2401.12345）或从文献推荐页一键带入"
            @keydown.enter.prevent="buildArxivPromptNow(activeTemplateTab)"
          />
          <button type="button" class="button small secondary" @click="buildArxivPromptNow('chatgpt')">
            生成精读提示词
          </button>
          <button type="button" class="button small secondary" @click="buildArxivPromptNow('alphaxiv')">
            生成 alphaXiv 伴读词
          </button>
          <a
            v-if="normalizedArxivId"
            :href="alphaxivTargetUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="button small secondary assistant-link-btn"
          >
            alphaXiv 论文页
          </a>
          <a
            v-if="normalizedArxivId"
            :href="`https://arxiv.org/abs/${normalizedArxivId}`"
            target="_blank"
            rel="noopener noreferrer"
            class="button small ghost assistant-link-btn"
          >
            arXiv 原文
          </a>
        </div>
        <p v-if="paperContext?.title && normalizedArxivId" class="arxiv-loaded-hint">
          已载入论文上下文：<strong>{{ paperContext.title }}</strong>（arXiv:{{ normalizedArxivId }}）
        </p>
      </div>

      <div class="template-chips-grid">
        <button
          v-for="tpl in activeTemplates"
          :key="tpl.id"
          type="button"
          class="template-chip"
          @click="applyTemplate(tpl)"
        >
          <span class="template-chip-title">{{ tpl.title }}</span>
          <span class="template-chip-summary">{{ tpl.summary }}</span>
        </button>
      </div>

      <div class="prompt-editor-wrap">
        <label class="sr-only" for="assistant-prompt-textarea">科研提示词内容</label>
        <textarea
          id="assistant-prompt-textarea"
          v-model="promptText"
          class="prompt-textarea"
          rows="7"
          placeholder="输入公式推导问题、arXiv 摘要、英文段落或数值复现需求……按 Esc 可快速清空"
          @keydown.esc="clearPrompt"
        ></textarea>
        <div class="editor-footer">
          <span class="char-counter">{{ promptCharCount }} 字 · 仅本地编辑，不向任何 API 发送数据</span>
          <div class="editor-actions">
            <button type="button" class="button small ghost" :disabled="!promptCharCount" @click="clearPrompt">
              清空
            </button>
            <button type="button" class="button small secondary" :disabled="!promptCharCount" @click="handleCopyOnly">
              <AppIcon :name="copiedState ? 'check' : 'copy'" :size="14" />
              {{ copiedState ? '已复制' : '仅复制提示词' }}
            </button>
            <button type="button" class="button small primary" @click="launchChatGptWithPrompt(true)">
              <AppIcon name="external" :size="14" />
              ChatGPT 伴随小窗
            </button>
            <button type="button" class="button small secondary" @click="launchAlphaxivWithPrompt">
              <AppIcon name="book-open" :size="14" />
              复制并在页内加载 alphaXiv
            </button>
          </div>
        </div>
        <p class="status-live" aria-live="polite">{{ statusMessage }}</p>
      </div>
    </section>

    <section
      v-if="promptHistory.length"
      id="tour-assistant-sidebar"
      class="history-card panel-solid-surface"
      aria-label="最近本地提示词草稿"
    >
      <div class="history-header">
        <div>
          <h2 class="history-title">最近本地提示词草稿</h2>
          <p class="history-desc">仅缓存在当前浏览器本地，方便重复打开 ChatGPT 或 alphaXiv 时复用。</p>
        </div>
        <button type="button" class="button small ghost" @click="clearHistory">
          清空草稿
        </button>
      </div>
      <div class="history-list">
        <div v-for="item in promptHistory" :key="item.id" class="history-item">
          <button type="button" class="history-restore-btn" @click="restoreHistoryItem(item)">
            <span class="history-meta">
              <span class="history-tool-tag">{{ item.tool === 'alphaxiv' ? 'alphaXiv' : 'ChatGPT' }}</span>
              <span v-if="item.arxivId" class="history-arxiv-tag">arXiv:{{ item.arxivId }}</span>
              <span class="history-time">{{ item.updatedAt }}</span>
            </span>
            <span class="history-snippet">{{ item.text }}</span>
          </button>
          <button
            type="button"
            class="icon-button history-delete-btn"
            aria-label="删除此条草稿"
            @click="removeHistoryItem(item.id)"
          >
            <AppIcon name="trash" :size="14" />
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.assistant-main-pane {
  max-width: 1120px;
  margin: 0 auto;
  padding: 20px 20px 44px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  overflow: visible;
}

.panel-solid-surface {
  background: var(--panel-solid, #0c0a1a);
  border: 1px solid var(--border, rgba(148, 163, 184, 0.22));
  border-radius: 16px;
  isolation: isolate;
}

.assistant-header {
  position: relative;
  z-index: 50;
  padding: 22px 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.assistant-header-copy {
  flex: 1 1 420px;
  min-width: 0;
}

.assistant-eyebrow-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}

.assistant-eyebrow {
  font-size: 11px;
  letter-spacing: 0.12em;
  font-weight: 700;
  color: var(--accent, #254e7a);
}

.assistant-mode-pill {
  font-size: 12px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 999px;
  color: var(--accent, #254e7a);
  background: color-mix(in srgb, var(--accent, #254e7a) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent, #254e7a) 28%, transparent);
}

.assistant-title {
  margin: 0 0 6px;
  font-size: 24px;
  line-height: 1.25;
  color: var(--text, #1d2b3a);
}

.assistant-subtitle {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--muted, #5c6b7a);
}

.assistant-header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.assistant-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  text-decoration: none;
}

.web-tools-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.web-tool-card {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.tool-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.tool-card-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}

.tool-icon-badge {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--accent, #254e7a);
  background: color-mix(in srgb, var(--accent, #254e7a) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent, #254e7a) 24%, transparent);
  flex-shrink: 0;
}

.tool-name {
  margin: 0;
  font-size: 18px;
  color: var(--text, #1d2b3a);
}

.tool-host {
  font-size: 12px;
  color: var(--muted, #5c6b7a);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.tool-role-badge {
  font-size: 12px;
  padding: 3px 10px;
  border-radius: 999px;
  color: var(--text, #1d2b3a);
  background: color-mix(in srgb, var(--border, #94a3b8) 22%, transparent);
}

.tool-desc {
  margin: 0;
  font-size: 14px;
  line-height: 1.65;
  color: var(--muted, #5c6b7a);
}

.tool-capability-list {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--text, #1d2b3a);
}

.tool-card-actions {
  margin-top: auto;
  padding-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.composer-card {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.composer-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.composer-title {
  margin: 0 0 4px;
  font-size: 18px;
  color: var(--text, #1d2b3a);
}

.composer-desc {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--muted, #5c6b7a);
}

.template-tabs {
  display: inline-flex;
  gap: 6px;
  padding: 4px;
  border-radius: 10px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.25));
  background: color-mix(in srgb, var(--border, #94a3b8) 12%, transparent);
}

.tab-pill {
  border: none;
  background: transparent;
  color: var(--muted, #5c6b7a);
  font-size: 13px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 7px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}

.tab-pill.active {
  color: var(--accent, #254e7a);
  background: var(--panel-solid, #ffffff);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.arxiv-context-bar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px dashed var(--border, rgba(148, 163, 184, 0.35));
}

.arxiv-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text, #1d2b3a);
}

.arxiv-input-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.arxiv-input {
  flex: 1 1 240px;
  min-width: 0;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.35));
  background: var(--surface, transparent);
  color: var(--text, #1d2b3a);
  font-size: 13.5px;
}

.arxiv-loaded-hint {
  margin: 0;
  font-size: 12.5px;
  color: var(--muted, #5c6b7a);
}

.template-chips-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.template-chip {
  text-align: left;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.28));
  background: transparent;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.template-chip:hover {
  border-color: var(--accent, #254e7a);
  background: color-mix(in srgb, var(--accent, #254e7a) 6%, transparent);
}

.template-chip-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text, #1d2b3a);
}

.template-chip-summary {
  font-size: 12.5px;
  color: var(--muted, #5c6b7a);
}

.prompt-editor-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.prompt-textarea {
  width: 100%;
  box-sizing: border-box;
  resize: vertical;
  min-height: 150px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.35));
  background: var(--surface, transparent);
  color: var(--text, #1d2b3a);
  font-size: 14px;
  line-height: 1.65;
  font-family: inherit;
}

.editor-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.char-counter {
  font-size: 12px;
  color: var(--muted, #5c6b7a);
}

.editor-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.status-live {
  margin: 0;
  min-height: 18px;
  font-size: 12.5px;
  color: var(--accent, #254e7a);
}

.history-card {
  padding: 18px 22px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.history-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.history-title {
  margin: 0 0 2px;
  font-size: 16px;
  color: var(--text, #1d2b3a);
}

.history-desc {
  margin: 0;
  font-size: 12.5px;
  color: var(--muted, #5c6b7a);
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.history-item {
  display: flex;
  align-items: stretch;
  gap: 8px;
}

.history-restore-btn {
  flex: 1 1 auto;
  min-width: 0;
  text-align: left;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.25));
  background: transparent;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.history-restore-btn:hover {
  border-color: var(--accent, #254e7a);
}

.history-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--muted, #5c6b7a);
}

.history-tool-tag {
  font-weight: 700;
  color: var(--accent, #254e7a);
}

.history-arxiv-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.history-snippet {
  font-size: 13px;
  color: var(--text, #1d2b3a);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-delete-btn {
  flex-shrink: 0;
  align-self: center;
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

.assistant-main-pane button:focus-visible,
.assistant-main-pane a:focus-visible,
.assistant-main-pane input:focus-visible,
.assistant-main-pane textarea:focus-visible {
  outline: 2px solid var(--accent, #254e7a);
  outline-offset: 2px;
}

.alphaxiv-embed-card {
  padding: 18px 20px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.embed-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.embed-toolbar-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.embed-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.embed-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--text, #1d2b3a);
}

.embed-live-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent, #254e7a) 14%, transparent);
  color: var(--accent, #254e7a);
}

.embed-url-line {
  margin: 0;
  font-size: 12px;
  color: var(--muted, #5c6b7a);
  word-break: break-all;
}

.embed-toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.alphaxiv-frame-shell {
  width: 100%;
  height: 680px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.28));
  background: #ffffff;
}

.alphaxiv-frame-shell.expanded {
  height: 84vh;
  min-height: 760px;
}

.alphaxiv-embed-frame {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}

.embed-footnote {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: var(--muted, #5c6b7a);
}

@media (max-width: 820px) {
  .assistant-main-pane {
    padding: 14px 12px 32px;
  }

  .web-tools-grid,
  .template-chips-grid {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tab-pill,
  .template-chip,
  .history-restore-btn {
    transition: none !important;
  }
}

@media print {
  .assistant-header-actions,
  .tool-card-actions,
  .template-tabs,
  .arxiv-context-bar,
  .template-chips-grid,
  .editor-actions,
  .history-card,
  .alphaxiv-embed-card {
    display: none !important;
  }
}
</style>
