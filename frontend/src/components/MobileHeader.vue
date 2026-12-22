<script setup>
import { computed, defineAsyncComponent, onMounted, onBeforeUnmount, ref } from 'vue'
import { useRoute } from 'vue-router'
const UserAvatar = defineAsyncComponent(() => import('./UserAvatar.vue'))
import { useSiteConfig } from '../composables/useSiteConfig'

const MobileProfileSheet = defineAsyncComponent(() => import('./MobileProfileSheet.vue'))

const { siteConfig } = useSiteConfig()
const route = useRoute()

const showMenu = ref(false)
const user = ref(null)

const pageTitles = {
  '/hub': '工作台',
  '/arxiv': '文献推荐',
  '/quick-share': '推荐文献',
  '/seminars': '学术日程',
  '/mailbox': '学术邮箱',
  '/resources': '资料库',
  '/library': '文献库',
  '/favorites': '我的收藏',
  '/account': '账户设置',
  '/style': '个性风格',
  '/feedback': '意见反馈',
  '/admin/feedback': '反馈管理'
}

const currentTitle = computed(() => {
  for (const [path, title] of Object.entries(pageTitles)) {
    if (path === '/hub' && route.path === '/hub') return title
    if (path !== '/hub' && route.path.startsWith(path)) return title
  }
  return '科研协作'
})

const roleLabel = computed(() => ({ teacher: '导师', admin: '管理员' }[user.value?.role] || '组员'))

async function refreshUser() {
  try {
    const { authApi } = await import('../api/client')
    user.value = await authApi.getMe()
  } catch {}
}

onMounted(() => {
  refreshUser()
  window.addEventListener('account-updated', refreshUser)
})

onBeforeUnmount(() => {
  window.removeEventListener('account-updated', refreshUser)
})

function openWorkspacePalette() {
  showMenu.value = false
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('labhub:open-workspace-palette'))
  }
}

function openHepTools(tab = 'units') {
  showMenu.value = false
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('labhub:open-hep-tools', { detail: { tab } }))
  }
}
</script>

<template>
  <Teleport to="body">
    <header class="mobile-header">
      <div class="mobile-header-inner">
        <router-link to="/hub" class="mobile-brand" aria-label="返回工作台">
          <span class="brand-badge">{{ siteConfig.labShortName || 'Orbit' }}</span>
          <span class="brand-title">{{ currentTitle }}</span>
        </router-link>

        <div class="mobile-header-actions">
          <button
            type="button"
            class="mobile-tool-btn"
            aria-label="打开快捷命令面板"
            title="快捷命令面板"
            @click="openWorkspacePalette"
          >
            <span aria-hidden="true">⌘</span>
          </button>
          <button
            type="button"
            class="mobile-tool-btn"
            aria-label="打开高能物理单位换算工具"
            title="高能物理换算"
            @click="openHepTools('units')"
          >
            <span class="tool-badge-text" aria-hidden="true">GeV</span>
          </button>
          <button
            type="button"
            class="mobile-avatar-btn"
            :aria-label="user ? `${user.name} · ${roleLabel}` : '个人中心'"
            @click="showMenu = !showMenu"
          >
            <UserAvatar :user="user" />
          </button>
        </div>
      </div>
    </header>

    <Transition name="mobile-drawer">
      <MobileProfileSheet
        v-if="showMenu"
        :user="user"
        :role-label="roleLabel"
        @close="showMenu = false"
        @open-palette="openWorkspacePalette"
        @open-hep-tools="openHepTools"
      />
    </Transition>
  </Teleport>
</template>

<style scoped>
.mobile-header {
  display: none;
}

@media (max-width: 768px) {
  .mobile-header {
    display: block;
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    width: 100%;
    z-index: 980;
    transform: translateZ(0);
    -webkit-transform: translateZ(0);
    background: rgba(10, 6, 20, 0.94);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border-bottom: 1px solid rgba(184, 155, 248, 0.16);
    padding-top: env(safe-area-inset-top, 0px);
    user-select: none;
    -webkit-user-select: none;
  }

  .mobile-header-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 52px;
    padding: 0 16px;
    max-width: 768px;
    margin: 0 auto;
  }

  .mobile-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    text-decoration: none;
    color: var(--text, #ffffff);
  }

  .brand-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: rgba(184, 155, 248, 0.18);
    color: var(--accent, #b89bf8);
    border: 1px solid rgba(184, 155, 248, 0.35);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    padding: 2px 7px;
    border-radius: 6px;
  }

  .brand-title {
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--text, #ffffff);
  }

  .mobile-avatar-btn {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 1.5px solid rgba(184, 155, 248, 0.3);
    background: var(--surface);
    color: var(--text);
    display: grid;
    place-items: center;
    cursor: pointer;
    padding: 0;
    overflow: hidden;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    -webkit-tap-highlight-color: transparent;
  }

  .mobile-avatar-btn:active {
    transform: scale(0.94);
  }

  /* 曜石碳灰风格还原 (Obsidian Gray) - 系统默认 */
  [data-color-scheme="obsidian-gray"] .mobile-header {
    background: rgba(9, 13, 22, 0.94) !important;
    border-bottom: 1px solid rgba(148, 163, 184, 0.18) !important;
  }
  [data-color-scheme="obsidian-gray"] .brand-badge {
    background: rgba(148, 163, 184, 0.14) !important;
    color: var(--accent, #94a3b8) !important;
    border: 1px solid rgba(148, 163, 184, 0.3) !important;
  }
  [data-color-scheme="obsidian-gray"] .mobile-avatar-btn {
    border: 1.5px solid rgba(148, 163, 184, 0.3) !important;
  }

  /* 星云紫风格还原 (Nebula Purple) */
  [data-color-scheme="nebula-purple"] .mobile-header {
    background: rgba(12, 8, 30, 0.94) !important;
    border-bottom: 1px solid rgba(184, 155, 248, 0.22) !important;
  }
  [data-color-scheme="nebula-purple"] .brand-badge {
    background: rgba(184, 155, 248, 0.16) !important;
    color: var(--accent, #b89bf8) !important;
    border: 1px solid rgba(184, 155, 248, 0.35) !important;
  }
  [data-color-scheme="nebula-purple"] .mobile-avatar-btn {
    border: 1.5px solid rgba(184, 155, 248, 0.35) !important;
  }

  /* 水波云雾风格还原 (Vanta Fog / Clouds Static / Classic Cyan) */
  [data-color-scheme="classic-cyan"] .mobile-header,
  [data-theme-style="vanta-fog"] .mobile-header {
    background: rgba(8, 31, 40, 0.92) !important;
    border-bottom: 1px solid rgba(218, 238, 235, 0.16) !important;
  }
  [data-color-scheme="classic-cyan"] .brand-badge,
  [data-theme-style="vanta-fog"] .brand-badge {
    background: rgba(197, 230, 223, 0.18) !important;
    color: var(--accent, #c5e6df) !important;
    border: 1px solid rgba(197, 230, 223, 0.35) !important;
  }
  [data-color-scheme="classic-cyan"] .mobile-avatar-btn,
  [data-theme-style="vanta-fog"] .mobile-avatar-btn {
    border: 1.5px solid rgba(197, 230, 223, 0.3) !important;
  }

  /* 自定义配色方案适配 */
  [data-color-scheme="custom"] .mobile-header {
    background: color-mix(in srgb, var(--bg, #090d16) 94%, transparent) !important;
    border-bottom: 1px solid var(--line) !important;
  }
  [data-color-scheme="custom"] .brand-badge {
    background: color-mix(in srgb, var(--accent) 18%, transparent) !important;
    color: var(--accent) !important;
    border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent) !important;
  }
  [data-color-scheme="custom"] .mobile-avatar-btn {
    border: 1.5px solid color-mix(in srgb, var(--accent) 30%, transparent) !important;
  }
}
.mobile-header-actions { display:flex; align-items:center; gap:8px; }
.mobile-tool-btn { min-width:34px; height:34px; padding:0 8px; border-radius:10px; border:1px solid rgba(184,155,248,0.22); background:rgba(255,255,255,0.06); color:inherit; font-size:12px; font-weight:600; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; }
.tool-badge-text { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11px; letter-spacing:0.02em; }
.mobile-tool-btn:focus-visible, .mobile-avatar-btn:focus-visible { outline:2px solid var(--accent, #b89bf8); outline-offset:2px; }
@media (prefers-reduced-motion: reduce) { .mobile-header { transition:none !important; animation:none !important; } }
@media print { .mobile-header { display:none !important; } }
</style>
