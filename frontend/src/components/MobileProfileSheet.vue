<script setup>
import { useRouter } from 'vue-router'
import AppIcon from './AppIcon.vue'
import UserAvatar from './UserAvatar.vue'
import { confirmAction } from '../composables/feedback'

defineProps({
  user: { type: Object, default: null },
  roleLabel: { type: String, default: '组员' },
})

const emit = defineEmits(['close', 'open-palette', 'open-hep-tools'])

const router = useRouter()

function navigateTo(path) {
  emit('close')
  router.push(path)
}

async function logout() {
  emit('close')
  if (!await confirmAction('确定要退出登录吗？', { title: '退出登录', confirmLabel: '确认退出', danger: true })) return
  for (const key of ['laborbit_token', 'laborbit_user', 'labhub_token', 'labhub_user']) {
    try {
      localStorage.removeItem(key)
    } catch {
      // Ignore storage access errors in restricted browser contexts
    }
  }
  router.push('/login')
}
</script>

<template>
  <div class="mobile-profile-overlay" @click="emit('close')">
    <div class="mobile-profile-sheet" @click.stop>
      <div class="sheet-drag-handle" aria-hidden="true"></div>

      <header class="sheet-header">
        <div class="sheet-user-avatar">
          <UserAvatar :user="user" />
        </div>
        <div class="sheet-user-meta">
          <div class="sheet-user-name-row">
            <h3 class="sheet-user-name">{{ user?.nickname || user?.real_name || user?.name || '未知用户' }}</h3>
            <span class="sheet-role-badge" :class="user?.role">{{ roleLabel }}</span>
          </div>
          <span class="sheet-user-email mono">{{ user?.email || '—' }}</span>
        </div>
        <button type="button" class="sheet-close-btn" aria-label="关闭" @click="emit('close')">
          <AppIcon name="close" :size="18" />
        </button>
      </header>

      <div class="sheet-nav-list">
        <button type="button" class="sheet-nav-item" @click="emit('open-palette')">
          <span class="sheet-tool-glyph" aria-hidden="true">⌘</span>
          <span>快捷命令面板</span>
          <AppIcon name="right" :size="16" class="nav-arrow" />
        </button>
        <button type="button" class="sheet-nav-item" @click="emit('open-hep-tools', 'units')">
          <span class="sheet-tool-glyph" aria-hidden="true">GeV</span>
          <span>高能物理单位换算 / arXiv 速查</span>
          <AppIcon name="right" :size="16" class="nav-arrow" />
        </button>
        <button type="button" class="sheet-nav-item" @click="navigateTo('/library')">
          <AppIcon name="book-open" :size="18" />
          <span>文献库</span>
          <AppIcon name="right" :size="16" class="nav-arrow" />
        </button>
        <button type="button" class="sheet-nav-item" @click="navigateTo('/favorites')">
          <AppIcon name="star" :size="18" />
          <span>我的收藏</span>
          <AppIcon name="right" :size="16" class="nav-arrow" />
        </button>
        <button type="button" class="sheet-nav-item" @click="navigateTo('/account')">
          <AppIcon name="user" :size="18" />
          <span>账户与身份设置</span>
          <AppIcon name="right" :size="16" class="nav-arrow" />
        </button>
        <button type="button" class="sheet-nav-item" @click="navigateTo('/style')">
          <AppIcon name="style" :size="18" />
          <span>外观与风格</span>
          <AppIcon name="right" :size="16" class="nav-arrow" />
        </button>
        <button type="button" class="sheet-nav-item" @click="navigateTo(user?.role === 'admin' ? '/admin/feedback' : '/feedback')">
          <AppIcon name="warning" :size="18" />
          <span>{{ user?.role === 'admin' ? '反馈管理' : '问题与意见反馈' }}</span>
          <AppIcon name="right" :size="16" class="nav-arrow" />
        </button>
      </div>

      <div class="sheet-footer">
        <button type="button" class="sheet-logout-btn" @click="logout">
          <AppIcon name="external" :size="16" />
          <span>退出登录</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mobile-profile-overlay {
  display: none;
}

@media (max-width: 768px) {
  /* 个人中心抽屉蒙层 */
  .mobile-profile-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    z-index: 1050;
    background: rgba(1, 4, 10, 0.72);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }

  .mobile-profile-sheet {
    width: 100%;
    background: #0c081e;
    border-top: 1px solid rgba(184, 155, 248, 0.2);
    border-radius: 24px 24px 0 0;
    padding: 12px 20px calc(24px + env(safe-area-inset-bottom, 0px));
    box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.7);
    max-height: 85vh;
    max-height: 85dvh;
    overflow-y: auto;
    transform: translateZ(0);
    -webkit-transform: translateZ(0);
  }

  .sheet-drag-handle {
    width: 36px;
    height: 4px;
    background: rgba(184, 155, 248, 0.3);
    border-radius: 999px;
    margin: 0 auto 16px;
  }

  .sheet-header {
    display: flex;
    align-items: center;
    gap: 14px;
    padding-bottom: 18px;
    border-bottom: 1px solid rgba(184, 155, 248, 0.14);
  }

  .sheet-user-avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: var(--accent);
    color: var(--accent-ink);
    display: grid;
    place-items: center;
    font-size: 20px;
    font-weight: 700;
    overflow: hidden;
    flex-shrink: 0;
  }

  .sheet-user-meta {
    flex: 1;
    min-width: 0;
  }

  .sheet-user-name-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .sheet-user-name {
    font-size: 17px;
    font-weight: 600;
    color: #ffffff;
    margin: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sheet-role-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 6px;
    background: rgba(208, 231, 232, 0.15);
    color: var(--soft);
  }

  .sheet-role-badge.teacher {
    background: rgba(243, 216, 162, 0.2);
    color: #f3d8a2;
    border: 1px solid rgba(243, 216, 162, 0.35);
  }

  .sheet-user-email {
    font-size: 12px;
    color: var(--muted);
    display: block;
    margin-top: 3px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sheet-close-btn {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: rgba(184, 155, 248, 0.08);
    border: 0;
    color: var(--soft);
    display: grid;
    place-items: center;
    cursor: pointer;
  }

  .sheet-nav-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 0;
  }

  .sheet-nav-item {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 48px;
    padding: 10px 14px;
    border-radius: 12px;
    background: transparent;
    border: 0;
    color: var(--text);
    font-size: 14.5px;
    cursor: pointer;
    text-align: left;
    transition: background 0.18s ease;
    -webkit-tap-highlight-color: transparent;
  }

  .sheet-nav-item:active {
    background: rgba(184, 155, 248, 0.12);
  }

  .sheet-nav-item .nav-arrow {
    margin-left: auto;
    color: var(--muted);
    opacity: 0.6;
  }

  .sheet-footer {
    padding-top: 10px;
    border-top: 1px solid rgba(184, 155, 248, 0.12);
  }

  .sheet-logout-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    min-height: 44px;
    border-radius: 12px;
    background: rgba(255, 194, 196, 0.12);
    border: 1px solid rgba(255, 194, 196, 0.25);
    color: var(--danger, #ffc2c4);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.18s ease;
  }

  .sheet-logout-btn:active {
    background: rgba(255, 194, 196, 0.22);
  }

  /* 抽屉弹出动效 */
  .mobile-drawer-enter-active,
  .mobile-drawer-leave-active {
    transition: opacity 0.25s ease;
  }

  .mobile-drawer-enter-active .mobile-profile-sheet,
  .mobile-drawer-leave-active .mobile-profile-sheet {
    transition: transform 0.28s cubic-bezier(0.32, 0.72, 0, 1);
  }

  .mobile-drawer-enter-from,
  .mobile-drawer-leave-to {
    opacity: 0;
  }

  .mobile-drawer-enter-from .mobile-profile-sheet,
  .mobile-drawer-leave-to .mobile-profile-sheet {
    transform: translateY(100%);
  }

  /* 曜石碳灰风格还原 (Obsidian Gray) - 系统默认 */
  [data-color-scheme="obsidian-gray"] .mobile-profile-overlay {
    background: rgba(4, 7, 13, 0.72) !important;
  }
  [data-color-scheme="obsidian-gray"] .mobile-profile-sheet {
    background: #111723 !important;
    border-top: 1px solid rgba(148, 163, 184, 0.22) !important;
    box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.75) !important;
  }
  [data-color-scheme="obsidian-gray"] .sheet-drag-handle {
    background: rgba(148, 163, 184, 0.3) !important;
  }
  [data-color-scheme="obsidian-gray"] .sheet-header {
    border-bottom: 1px solid rgba(148, 163, 184, 0.14) !important;
  }
  [data-color-scheme="obsidian-gray"] .sheet-close-btn {
    background: rgba(148, 163, 184, 0.08) !important;
  }
  [data-color-scheme="obsidian-gray"] .sheet-nav-item:active {
    background: rgba(148, 163, 184, 0.12) !important;
  }
  [data-color-scheme="obsidian-gray"] .sheet-footer {
    border-top: 1px solid rgba(148, 163, 184, 0.12) !important;
  }

  /* 星云紫风格还原 (Nebula Purple) */
  [data-color-scheme="nebula-purple"] .mobile-profile-overlay {
    background: rgba(3, 2, 10, 0.72) !important;
  }
  [data-color-scheme="nebula-purple"] .mobile-profile-sheet {
    background: #120e26 !important;
    border-top: 1px solid rgba(184, 155, 248, 0.25) !important;
    box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.75) !important;
  }
  [data-color-scheme="nebula-purple"] .sheet-drag-handle {
    background: rgba(184, 155, 248, 0.35) !important;
  }
  [data-color-scheme="nebula-purple"] .sheet-header {
    border-bottom: 1px solid rgba(184, 155, 248, 0.16) !important;
  }
  [data-color-scheme="nebula-purple"] .sheet-close-btn {
    background: rgba(184, 155, 248, 0.1) !important;
  }
  [data-color-scheme="nebula-purple"] .sheet-nav-item:active {
    background: rgba(184, 155, 248, 0.14) !important;
  }
  [data-color-scheme="nebula-purple"] .sheet-footer {
    border-top: 1px solid rgba(184, 155, 248, 0.14) !important;
  }

  /* 水波云雾风格还原 (Vanta Fog / Clouds Static / Classic Cyan) */
  [data-color-scheme="classic-cyan"] .mobile-profile-overlay,
  [data-theme-style="vanta-fog"] .mobile-profile-overlay {
    background: rgba(4, 16, 21, 0.68) !important;
  }
  [data-color-scheme="classic-cyan"] .mobile-profile-sheet,
  [data-theme-style="vanta-fog"] .mobile-profile-sheet {
    background: #142f38 !important;
    border-top: 1px solid rgba(218, 238, 235, 0.22) !important;
    box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.6) !important;
  }
  [data-color-scheme="classic-cyan"] .sheet-drag-handle,
  [data-theme-style="vanta-fog"] .sheet-drag-handle {
    background: rgba(218, 238, 235, 0.3) !important;
  }
  [data-color-scheme="classic-cyan"] .sheet-header,
  [data-theme-style="vanta-fog"] .sheet-header {
    border-bottom: 1px solid rgba(218, 238, 235, 0.14) !important;
  }
  [data-color-scheme="classic-cyan"] .sheet-close-btn,
  [data-theme-style="vanta-fog"] .sheet-close-btn {
    background: rgba(218, 238, 235, 0.08) !important;
  }
  [data-color-scheme="classic-cyan"] .sheet-nav-item:active,
  [data-theme-style="vanta-fog"] .sheet-nav-item:active {
    background: rgba(218, 238, 235, 0.12) !important;
  }
  [data-color-scheme="classic-cyan"] .sheet-footer,
  [data-theme-style="vanta-fog"] .sheet-footer {
    border-top: 1px solid rgba(218, 238, 235, 0.12) !important;
  }

  /* 自定义配色方案适配 */
  [data-color-scheme="custom"] .mobile-profile-sheet {
    background: var(--panel-solid) !important;
    border-top: 1px solid color-mix(in srgb, var(--accent) 22%, transparent) !important;
  }
  [data-color-scheme="custom"] .sheet-drag-handle {
    background: color-mix(in srgb, var(--accent) 30%, transparent) !important;
  }
  [data-color-scheme="custom"] .sheet-header {
    border-bottom: 1px solid var(--line) !important;
  }
  [data-color-scheme="custom"] .sheet-close-btn {
    background: var(--raised) !important;
  }
  [data-color-scheme="custom"] .sheet-nav-item:active {
    background: var(--raised) !important;
  }
  [data-color-scheme="custom"] .sheet-footer {
    border-top: 1px solid var(--line) !important;
  }
}
.sheet-tool-glyph { width:18px; text-align:center; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11px; font-weight:700; color:var(--accent, #b89bf8); }
.sheet-close-btn:focus-visible, .sheet-nav-item:focus-visible, .sheet-logout-btn:focus-visible { outline:2px solid var(--accent, #b89bf8); outline-offset:2px; }
@media (prefers-reduced-motion: reduce) { .mobile-profile-sheet, .sheet-nav-item { transition:none !important; animation:none !important; } }
@media print { .mobile-profile-overlay { display:none !important; } }
</style>
