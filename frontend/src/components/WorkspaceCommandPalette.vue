<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useTutorial } from '../composables/useTutorial'
import { trapDialogTabKey } from '../utils/focusTrap'

const emit = defineEmits(['toggle-pin'])

let router = null
try {
  router = useRouter()
} catch {
  router = null
}

const { openTutorial } = useTutorial()
const isOpen = ref(false)
const query = ref('')
const activeIndex = ref(0)
const inputEl = ref(null)
const dialogEl = ref(null)
let previouslyFocused = null
const isBrowser = typeof document !== 'undefined'

const commands = [
  { id: 'nav-hub', group: '工作区模块', title: '工作台总览', subtitle: '/hub · 今日概览与日程摘要', to: '/hub', keywords: 'hub home workbench 工作台 首页' },
  { id: 'nav-notices', group: '工作区模块', title: '重要通知中心', subtitle: '/notices · 院系与课题组公告', to: '/notices', keywords: 'notices announcements 通知 公告' },
  { id: 'nav-arxiv', group: '工作区模块', title: 'arXiv 文献推荐流', subtitle: '/arxiv · 每日 hep-ph 预印本与讨论', to: '/arxiv', keywords: 'arxiv feed papers 文献 推荐 预印本' },
  { id: 'nav-seminars', group: '工作区模块', title: '学术日程与组会', subtitle: '/seminars · 组会排期与报告记录', to: '/seminars', keywords: 'seminars schedule 组会 报告 日程' },
  { id: 'nav-mailbox', group: '工作区模块', title: '学术邮箱与会议抓取', subtitle: '/mailbox · 邮件解析与日程同步', to: '/mailbox', keywords: 'mailbox email 邮箱 邮件' },
  { id: 'nav-library', group: '工作区模块', title: '课题组文献库', subtitle: '/library · 已保存文献与批注', to: '/library', keywords: 'library papers 文献库 论文' },
  { id: 'nav-resources', group: '工作区模块', title: '组内资料库', subtitle: '/resources · 讲义、教材与计算资源', to: '/resources', keywords: 'resources books 资料库 讲义 教材' },
  { id: 'nav-favorites', group: '工作区模块', title: '我的收藏夹', subtitle: '/favorites · 收藏的文献与资料', to: '/favorites', keywords: 'favorites bookmarks 收藏' },
  { id: 'nav-learning', group: '工作区模块', title: '高能物理学习导读', subtitle: '/learning · 理论基础与 FeynCalc 实践', to: '/learning', keywords: 'learning study smeft feyncalc 学习 导读' },
  { id: 'nav-assistant', group: '工作区模块', title: 'AI 科研助手', subtitle: '/assistant · 文献问答与公式整理', to: '/assistant', keywords: 'assistant ai chat 助手 问答' },
  { id: 'nav-style', group: '系统设置', title: '外观与主题风格', subtitle: '/style · 主题色板、背景与字体', to: '/style', keywords: 'style theme font 外观 主题 皮肤' },
  { id: 'nav-account', group: '系统设置', title: '账号与 Zotero 设置', subtitle: '/account · 个人资料与密钥管理', to: '/account', keywords: 'account profile zotero 账号 设置' },
  { id: 'nav-feedback', group: '系统设置', title: '问题反馈与建议', subtitle: '/feedback · 提交使用反馈', to: '/feedback', keywords: 'feedback bug 反馈' },
  { id: 'act-hep-units', group: '快捷操作', title: '打开高能物理自然单位换算器', subtitle: 'GeV / fm⁻¹ / s⁻¹ / K / pb / cτ 离线换算', action: 'hep-units', keywords: 'units gev pb fm lifetime width 单位 换算 工具' },
  { id: 'act-hep-arxiv', group: '快捷操作', title: '打开 arXiv ID 速查与 BibTeX 生成', subtitle: '快速解析编号并复制 BibTeX 骨架', action: 'hep-arxiv', keywords: 'arxiv bibtex quick lookup 编号 引用' },
  { id: 'act-pin', group: '快捷操作', title: '切换侧边栏固定 / 收起状态', subtitle: '调整左侧导航栏布局', action: 'toggle-pin', keywords: 'sidebar pin collapse 侧边栏 固定 收起' },
  { id: 'act-tutorial', group: '快捷操作', title: '重新打开系统新手引导', subtitle: '查看工作区模块操作指引', action: 'tutorial', keywords: 'tutorial guide help 新手 引导 帮助' },
  { id: 'nav-public', group: '公开门户', title: '返回引力之外公开官网首页', subtitle: '/ · 公开学术门户', to: '/', keywords: 'public home portal 官网 公开 门户' },
]

const filteredCommands = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return commands
  const tokens = q.split(/\s+/).filter(Boolean)
  return commands.filter(item => {
    const hay = `${item.title} ${item.subtitle} ${item.group} ${item.keywords}`.toLowerCase()
    return tokens.every(tok => hay.includes(tok))
  })
})

watch(isOpen, async open => {
  if (open) {
    previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null
    activeIndex.value = 0
    await nextTick()
    inputEl.value?.focus()
  } else {
    query.value = ''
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

function runCommand(cmd) {
  if (!cmd) return
  closePalette()
  if (cmd.to) {
    if (router) router.push(cmd.to)
    else if (typeof window !== 'undefined') window.location.href = cmd.to
    return
  }
  if (cmd.action === 'hep-units' && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('labhub:open-hep-tools', { detail: { tab: 'units' } }))
  } else if (cmd.action === 'hep-arxiv' && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('labhub:open-hep-tools', { detail: { tab: 'arxiv' } }))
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
            class="ws-palette-input"
            placeholder="跳转工作区模块或执行快捷工具（如 组会、单位换算、arXiv、主题）..."
            aria-label="搜索工作区模块与命令"
          />
          <button type="button" class="ws-palette-close" aria-label="关闭命令面板" @click="closePalette">×</button>
        </div>

        <ul v-if="filteredCommands.length" class="ws-palette-list" role="listbox">
          <li
            v-for="(cmd, idx) in filteredCommands"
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
        <p v-else class="ws-palette-empty">未找到匹配的工作区模块或快捷命令。</p>

        <div class="ws-palette-footer">
          <span>⌘K / Ctrl+K 呼出 · ↑↓ 选择 · Enter 执行 · ESC 关闭</span>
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
</style>
