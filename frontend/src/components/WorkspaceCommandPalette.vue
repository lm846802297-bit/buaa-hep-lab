<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { routerKey } from 'vue-router'
import { useTutorialState } from '../composables/tutorialState'
import { trapDialogTabKey } from '../utils/focusTrap'
import { buildDynamicPaletteCommands, extractCommandArxivId } from '../utils/commandPaletteResolver'

const emit = defineEmits(['toggle-pin'])

const router = inject(routerKey, null)

const { openTutorial } = useTutorialState()
const isOpen = ref(false)
const query = ref('')
const activeIndex = ref(0)
const inputEl = ref(null)
const dialogEl = ref(null)
let previouslyFocused = null
const isBrowser = typeof document !== 'undefined'
const copiedArxivKind = ref('')
let copiedArxivTimer = null
let hepUnitsPromise = null

function loadHepUnits() {
  if (!hepUnitsPromise) {
    hepUnitsPromise = import('../utils/hepUnits')
  }
  return hepUnitsPromise
}

const commands = [
  { id: 'nav-hub', group: '工作区模块', title: '工作台总览', subtitle: '/hub · 今日概览与日程摘要', to: '/hub', keywords: 'hub home workbench 工作台 首页' },
  { id: 'nav-notices', group: '工作区模块', title: '重要通知中心', subtitle: '/notices · 院系与课题组公告', to: '/notices', keywords: 'notices announcements 通知 公告' },
  { id: 'nav-arxiv', group: '工作区模块', title: 'arXiv 文献推荐流', subtitle: '/arxiv · 每日 hep-ph 预印本与讨论', to: '/arxiv', keywords: 'arxiv feed papers 文献 推荐 预印本' },
  { id: 'nav-arxiv-discover', group: '工作区模块', title: '个性化 arXiv 文献推荐', subtitle: '/arxiv?scope=discover · 按研究方向智能匹配最新预印本', to: '/arxiv?scope=discover', keywords: 'arxiv discover recommend interest 个性化 推荐 方向 订阅 文献' },
  { id: 'nav-seminars', group: '工作区模块', title: '学术日程与组会', subtitle: '/seminars · 组会排期与报告记录', to: '/seminars', keywords: 'seminars schedule 组会 报告 日程' },
  { id: 'nav-mailbox', group: '工作区模块', title: '学术邮箱与会议抓取', subtitle: '/mailbox · 邮件解析与日程同步', to: '/mailbox', keywords: 'mailbox email 邮箱 邮件' },
  { id: 'nav-library', group: '工作区模块', title: '课题组文献库', subtitle: '/library · 已保存文献与批注', to: '/library', keywords: 'library papers 文献库 论文' },
  { id: 'nav-resources', group: '工作区模块', title: '组内资料库', subtitle: '/resources · 讲义、教材与计算资源', to: '/resources', keywords: 'resources books 资料库 讲义 教材' },
  { id: 'nav-favorites', group: '工作区模块', title: '我的收藏夹', subtitle: '/favorites · 收藏的文献与资料', to: '/favorites', keywords: 'favorites bookmarks 收藏' },
  { id: 'nav-learning', group: '工作区模块', title: '高能物理学习导读', subtitle: '/learning · 理论基础与 FeynCalc 实践', to: '/learning', keywords: 'learning study smeft feyncalc 学习 导读' },
  { id: 'nav-assistant', group: '工作区模块', title: 'AI 科研助手（网页版）', subtitle: '/assistant · ChatGPT 与 alphaXiv 网页版入口', to: '/assistant', keywords: 'assistant ai chatgpt alphaxiv 助手 网页版' },
  { id: 'nav-style', group: '系统设置', title: '外观与主题风格', subtitle: '/style · 主题色板、背景与字体', to: '/style', keywords: 'style theme font 外观 主题 皮肤' },
  { id: 'nav-account', group: '系统设置', title: '账号与 Zotero 设置', subtitle: '/account · 个人资料与密钥管理', to: '/account', keywords: 'account profile zotero 账号 设置' },
  { id: 'nav-feedback', group: '系统设置', title: '问题反馈与建议', subtitle: '/feedback · 提交使用反馈', to: '/feedback', keywords: 'feedback bug 反馈' },
  { id: 'learn-standard-model', group: '物理学习专题', title: '01 · 标准模型与电弱对称性破缺', subtitle: '/learning/standard-model · 规范群、拉格朗日量与树级质量', to: '/learning/standard-model', keywords: 'standard model sm higgs ewsb 标准模型 电弱 规范群' },
  { id: 'learn-amplitudes', group: '物理学习专题', title: '02 · 振幅、截面与衰变宽度', subtitle: '/learning/amplitudes · 相空间归一化与两体衰变基准', to: '/learning/amplitudes', keywords: 'amplitude cross section decay width 振幅 截面 衰变' },
  { id: 'learn-bsm', group: '物理学习专题', title: '03 · BSM 模型构建与一致性', subtitle: '/learning/bsm-consistency · Z₂ 实标量势有界性与格点相变', to: '/learning/bsm-consistency', keywords: 'bsm scalar stability vacuum 标量 稳定性 真空' },
  { id: 'learn-eft', group: '物理学习专题', title: '04 · SMEFT 与 UV–EFT 匹配', subtitle: '/learning/eft · 维六算符、Wilson 系数与截断有效性', to: '/learning/eft', keywords: 'smeft eft wilson matching rg 有效场论 匹配' },
  { id: 'learn-feyncalc', group: '物理学习专题', title: '05 · FeynCalc 与可复现计算', subtitle: '/learning/feyncalc · Dirac 迹校验与可复现工作流', to: '/learning/feyncalc', keywords: 'feyncalc dirac trace mathematica 符号计算 复现' },
  { id: 'learn-dm', group: '物理学习专题', title: '06 · 暗物质热退耦与非弹性直接探测', subtitle: '/learning/dark-matter-freezeout · Boltzmann 方程与核反冲 v_min', to: '/learning/dark-matter-freezeout', keywords: 'dark matter freezeout boltzmann inelastic recoil vmin 暗物质 热退耦 非弹性 反冲' },
  { id: 'learn-gw', group: '物理学习专题', title: '07 · 有限温有效势与一阶相变引力波', subtitle: '/learning/phase-transition-gw · Daisy 重求和、S₃/T 与 LISA 峰频', to: '/learning/phase-transition-gw', keywords: 'phase transition finite temperature daisy gravitational wave lisa 相变 有限温 引力波' },
  { id: 'act-hep-units', group: '物理计算抽屉', title: '打开自然单位与 LLP 衰变长度换算器', subtitle: 'GeV / fm⁻¹ / s⁻¹ / K / pb / cτ 离线换算', action: 'hep-units', keywords: 'units gev pb fm lifetime width ctau 单位 换算 工具' },
  { id: 'act-hep-kinematics', group: '物理计算抽屉', title: '打开两体衰变与暗物质核反冲计算器', subtitle: 'Källén 动量 p*、βγcτ 与弹性/非弹性 v_min（Xe/Ar/Ge/Si）', action: 'hep-kinematics', keywords: 'kinematics two body decay kallen llp dark matter recoil vmin inelastic 运动学 衰变 暗物质 反冲' },
  { id: 'act-hep-gw', group: '物理计算抽屉', title: '打开一阶相变引力波峰频估算器', subtitle: 'Caprini et al. 声波/湍流峰频与 LISA / 太极 / PTA 匹配', action: 'hep-gw', keywords: 'gw gravitational wave fopt phase transition lisa taiji pta 引力波 相变 峰频' },
  { id: 'act-hep-collider', group: '物理计算抽屉', title: '打开对撞机事例产额与 Asimov 显著性 Z_A', subtitle: 'Cowan–Cranmer–Gross–Vitells 精确显著性（含系统误差 δ_B）', action: 'hep-collider', keywords: 'collider asimov significance lhc cepc signal background 对撞机 显著性 事例' },
  { id: 'act-hep-cevns', group: '物理计算抽屉', title: '打开 CEνNS 相干中微子散射与轻 Z′ 计算器', subtitle: 'Helm 核形状因子、Ar/Xe/CsI/Ge 反冲谱与轻矢量媒介增强', action: 'hep-cevns', keywords: 'cevns neutrino coherent scattering helm zprime mediator relics coherent 中微子 相干散射 形状因子 反应堆' },
  { id: 'act-hep-axion', group: '物理计算抽屉', title: '打开轴子 / 超轻暗物质相干尺度与 Haloscope 计算器', subtitle: '康普顿频率、德布罗意波长、KSVZ/DFSZ 耦合与 Sikivie 腔功率', action: 'hep-axion', keywords: 'axion alp ultralight dark matter ksvz dfsz haloscope sikivie admx 轴子 超轻暗物质 谐振腔 量子传感' },
  { id: 'act-hep-arxiv', group: '物理计算抽屉', title: '打开 arXiv ID 速查与 BibTeX 生成', subtitle: '快速解析编号并复制 BibTeX 骨架', action: 'hep-arxiv', keywords: 'arxiv bibtex quick lookup 编号 引用' },
  { id: 'act-pin', group: '快捷操作', title: '切换侧边栏固定 / 收起状态', subtitle: '调整左侧导航栏布局', action: 'toggle-pin', keywords: 'sidebar pin collapse 侧边栏 固定 收起' },
  { id: 'act-tutorial', group: '快捷操作', title: '重新打开系统新手引导', subtitle: '查看工作区模块操作指引', action: 'tutorial', keywords: 'tutorial guide help 新手 引导 帮助' },
  { id: 'nav-public', group: '公开门户', title: '返回引力之外公开官网首页', subtitle: '/ · 公开学术门户', to: '/', keywords: 'public home portal 官网 公开 门户' },
  { id: 'nav-public-tools', group: '公开门户', title: '打开公开物理工具与复现清单', subtitle: '/tools · 离线计算器、工具目录与 8 项核查清单', to: '/tools', keywords: 'tools calculator checklist 工具 清单 计算器' },
  { id: 'nav-public-guide', group: '公开门户', title: '打开科研项目研究导航教学（5 方向 · 6 阶段实战）', subtitle: '/guide · 暗物质 / 对撞机 LLP / 相变引力波 / CEνNS 中微子 / 轴子精密测量端到端沙盒', to: '/guide', keywords: 'guide research project tutorial sandbox workflow cevns axion 科研 项目 导航 教学 沙盒 中微子 轴子' },
  { id: 'nav-public-pubs', group: '公开门户', title: '打开公开核验论文库与 BibTeX/RIS 导出', subtitle: '/publications · 108 篇核验论文（29 篇代表精选）与多格式引用导出', to: '/publications', keywords: 'publications bibtex ris papers 108 论文 成果' },
]

const detectedArxivId = computed(() => extractCommandArxivId(query.value))
const activeOptionId = computed(() => (
  filteredCommands.value.length ? `ws-palette-option-${activeIndex.value}` : undefined
))

async function copyTextSafe(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fallback below
    }
  }
  if (typeof document === 'undefined') return false
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.body.removeChild(area)
  return ok
}

async function copyArxivStub(kind) {
  const id = detectedArxivId.value
  if (!id) return
  const { buildArxivBibtexStub, buildArxivLatexEuStub } = await loadHepUnits()
  const payload = kind === 'latex-eu' ? buildArxivLatexEuStub(id) : buildArxivBibtexStub(id)
  const ok = await copyTextSafe(payload)
  if (!ok) return
  copiedArxivKind.value = kind
  if (copiedArxivTimer) clearTimeout(copiedArxivTimer)
  copiedArxivTimer = setTimeout(() => {
    copiedArxivKind.value = ''
    copiedArxivTimer = null
  }, 1800)
}

const filteredCommands = computed(() => {
  const raw = query.value.trim()
  if (!raw) return commands
  const q = raw.toLowerCase()
  const tokens = q.split(/\s+/).filter(Boolean)
  const staticMatches = commands.filter(item => {
    const hay = `${item.title} ${item.subtitle} ${item.group} ${item.keywords}`.toLowerCase()
    return tokens.every(tok => hay.includes(tok))
  })
  const dynamicMatches = buildDynamicPaletteCommands(raw, staticMatches.length)
  return dynamicMatches.length ? [...dynamicMatches, ...staticMatches] : staticMatches
})

watch(isOpen, async open => {
  if (open) {
    previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null
    activeIndex.value = 0
    await nextTick()
    inputEl.value?.focus()
  } else {
    query.value = ''
    copiedArxivKind.value = ''
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus()
    }
    previouslyFocused = null
  }
})

watch(filteredCommands, list => {
  if (activeIndex.value >= list.length) activeIndex.value = 0
})

function openPalette() {
  isOpen.value = true
}

function closePalette() {
  isOpen.value = false
}

function safeExternalUrl(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return ''
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : ''
  } catch {
    return ''
  }
}

function safeInternalPath(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return ''
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) return ''
  return trimmed
}

function runCommand(cmd) {
  if (!cmd) return
  closePalette()
  if (cmd.href) {
    const target = safeExternalUrl(cmd.href)
    if (target && typeof window !== 'undefined') {
      window.open(target, '_blank', 'noopener,noreferrer')
    }
    return
  }
  if (cmd.to) {
    if (router) router.push(cmd.to)
    else if (typeof window !== 'undefined') {
      const targetPath = safeInternalPath(typeof cmd.to === 'string' ? cmd.to : cmd.to?.path)
      if (targetPath) window.location.href = targetPath
    }
    return
  }
  if (cmd.action?.startsWith('hep-') && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('labhub:open-hep-tools', { detail: { tab: cmd.action.slice(4) } }))
  } else if (cmd.action === 'toggle-pin') {
    emit('toggle-pin')
  } else if (cmd.action === 'tutorial') {
    openTutorial({ mandatory: false })
  }
}

function onGlobalKeydown(event) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    isOpen.value = !isOpen.value
    return
  }
  if (!isOpen.value) return
  if (event.key === 'Tab') {
    trapDialogTabKey(event, dialogEl.value)
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    closePalette()
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (filteredCommands.value.length) activeIndex.value = (activeIndex.value + 1) % filteredCommands.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (filteredCommands.value.length) activeIndex.value = (activeIndex.value - 1 + filteredCommands.value.length) % filteredCommands.value.length
  } else if (event.key === 'Enter' && filteredCommands.value[activeIndex.value]) {
    event.preventDefault()
    runCommand(filteredCommands.value[activeIndex.value])
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onGlobalKeydown)
    window.addEventListener('labhub:open-workspace-palette', openPalette)
  }
})

onBeforeUnmount(() => {
  if (copiedArxivTimer) {
    clearTimeout(copiedArxivTimer)
    copiedArxivTimer = null
  }
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', onGlobalKeydown)
    window.removeEventListener('labhub:open-workspace-palette', openPalette)
  }
})
</script>

<template>
  <Teleport to="body" :disabled="!isBrowser">
    <div
      v-if="isOpen"
      class="ws-palette-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="工作区快捷命令面板"
      @click.self="closePalette"
    >
      <div ref="dialogEl" class="ws-palette-dialog">
        <div class="ws-palette-header">
          <span aria-hidden="true">⌘</span>
          <input
            ref="inputEl"
            v-model="query"
            type="search"
            role="combobox"
            aria-autocomplete="list"
            :aria-expanded="String(filteredCommands.length > 0)"
            aria-controls="ws-palette-listbox"
            :aria-activedescendant="activeOptionId"
            class="ws-palette-input"
            placeholder="跳转工作区模块、输入 arXiv 编号（如 2405.12345）或执行快捷工具…"
            aria-label="搜索工作区模块与命令"
          />
          <button type="button" class="ws-palette-close" aria-label="关闭命令面板" @click="closePalette">×</button>
        </div>

        <div v-if="detectedArxivId" class="ws-palette-arxiv-bar" role="region" aria-label="arXiv 快捷引文动作">
          <span class="ws-arxiv-tag">arXiv:{{ detectedArxivId }}</span>
          <div class="ws-arxiv-actions">
            <button
              type="button"
              class="ws-arxiv-btn"
              :class="{ 'is-copied': copiedArxivKind === 'bibtex' }"
              @click="copyArxivStub('bibtex')"
            >
              {{ copiedArxivKind === 'bibtex' ? '✓ 已复制 BibTeX' : 'BibTeX' }}
            </button>
            <button
              type="button"
              class="ws-arxiv-btn"
              :class="{ 'is-copied': copiedArxivKind === 'latex-eu' }"
              @click="copyArxivStub('latex-eu')"
            >
              {{ copiedArxivKind === 'latex-eu' ? '✓ 已复制 LaTeX (EU)' : 'LaTeX (EU)' }}
            </button>
            <a
              class="ws-arxiv-btn ws-arxiv-link"
              :href="`https://www.alphaxiv.org/abs/${detectedArxivId}`"
              target="_blank"
              rel="noopener noreferrer"
              @click="closePalette"
            >
              alphaXiv ↗
            </a>
          </div>
        </div>

        <ul v-if="filteredCommands.length" id="ws-palette-listbox" class="ws-palette-list" role="listbox">
          <li
            v-for="(cmd, idx) in filteredCommands"
            :id="`ws-palette-option-${idx}`"
            :key="cmd.id"
            role="option"
            :aria-selected="idx === activeIndex"
          >
            <button
              type="button"
              class="ws-palette-item"
              :class="{ 'is-active': idx === activeIndex }"
              @mouseenter="activeIndex = idx"
              @click="runCommand(cmd)"
            >
              <span class="cmd-group">{{ cmd.group }}</span>
              <strong class="cmd-title">{{ cmd.title }}</strong>
              <span class="cmd-sub">{{ cmd.subtitle }}</span>
            </button>
          </li>
        </ul>
        <p v-else class="ws-palette-empty" role="status" aria-live="polite">未找到匹配的工作区模块或快捷命令。</p>

        <div class="ws-palette-footer">
          <span aria-live="polite">共 {{ filteredCommands.length }} 项命令 · ⌘K / Ctrl+K 呼出 · ↑↓ 选择 · Enter 执行 · ESC 关闭</span>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.ws-palette-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10055;
  display: grid;
  place-items: start center;
  padding: min(12vh, 96px) 16px 24px;
  background: rgb(8 14 24 / 54%);
  backdrop-filter: blur(8px);
}

.ws-palette-dialog {
  width: min(620px, 100%);
  max-height: min(74vh, 560px);
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  background: var(--surface, #ffffff);
  color: var(--text, #162231);
  box-shadow: 0 24px 60px rgb(0 0 0 / 28%);
  overflow: hidden;
}

.ws-palette-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.16));
}

.ws-palette-input {
  flex: 1 1 auto;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font-size: 14.5px;
}

.ws-palette-close {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.2));
  background: transparent;
  color: var(--muted);
  font-size: 18px;
  cursor: pointer;
}

.ws-palette-arxiv-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.14));
  background: color-mix(in srgb, var(--accent, #245787) 6%, transparent);
}

.ws-arxiv-tag {
  font-size: 12px;
  font-family: var(--font-mono, monospace);
  font-weight: 600;
  color: var(--accent, #245787);
}

.ws-arxiv-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.ws-arxiv-btn {
  display: inline-flex;
  align-items: center;
  padding: 4px 9px;
  border-radius: 7px;
  border: 1px solid color-mix(in srgb, var(--accent, #245787) 32%, var(--line, rgba(41, 65, 93, 0.2)));
  background: var(--surface, #ffffff);
  color: var(--text, #162231);
  font-size: 11.5px;
  font-family: var(--font-mono, monospace);
  text-decoration: none;
  cursor: pointer;
}

.ws-arxiv-btn:hover,
.ws-arxiv-btn.is-copied {
  border-color: var(--accent, #245787);
  color: var(--accent, #245787);
  background: color-mix(in srgb, var(--accent, #245787) 10%, var(--surface, #ffffff));
}

.ws-palette-list {
  list-style: none;
  margin: 0;
  padding: 8px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ws-palette-item {
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ws-palette-item.is-active,
.ws-palette-item:hover {
  border-color: color-mix(in srgb, var(--accent, #245787) 40%, transparent);
  background: color-mix(in srgb, var(--accent, #245787) 10%, transparent);
}

.cmd-group {
  font-size: 10.5px;
  font-family: var(--font-mono, monospace);
  color: var(--accent, #245787);
}

.cmd-title {
  font-size: 14px;
}

.cmd-sub {
  font-size: 12px;
  color: var(--muted);
}

.ws-palette-empty {
  margin: 24px 16px;
  text-align: center;
  font-size: 13.5px;
  color: var(--muted);
}

.ws-palette-footer {
  padding: 10px 16px;
  border-top: 1px solid var(--line, rgba(41, 65, 93, 0.14));
  font-size: 11.5px;
  color: var(--muted);
}

.ws-palette-dialog button:focus-visible,
.ws-palette-dialog input:focus-visible {
  outline: 2px solid var(--accent, #245787);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .ws-palette-dialog,
  .ws-palette-item,
  .ws-palette-close {
    transition: none !important;
    animation: none !important;
  }
}

@media print {
  .ws-palette-backdrop {
    display: none !important;
  }
}
</style>
