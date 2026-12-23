<script setup>
import { ref, reactive, computed, onMounted, defineAsyncComponent } from 'vue'
import { authApi, accountApi, zoteroApi } from '../api/client'
import UserAvatar from '../components/UserAvatar.vue'
import LoadingState from '../components/LoadingState.vue'
import AppIcon from '../components/AppIcon.vue'
const ZoteroCollectionTree = defineAsyncComponent(() => import('../components/ZoteroCollectionTree.vue'))
const AccountAiConfigSection = defineAsyncComponent(() => import('../components/AccountAiConfigSection.vue'))
const AccountAdminPanels = defineAsyncComponent(() => import('../components/AccountAdminPanels.vue'))
import { notify, confirmAction } from '../composables/feedback'
import { useAdminMode, applyViewMode } from '../composables/useAdminMode'
import { useTutorialState } from '../composables/tutorialState'

const user = ref(null), loading = ref(true), error = ref(''), busy = ref(false)

const { currentMode: adminViewMode, isAdminMode, isUserMode, setAdminMode: saveAdminMode } = useAdminMode()
const { openTutorial } = useTutorialState()

function handleLaunchTutorial() {
  const currentRole = user.value?.role || 'member'
  openTutorial({ role: currentRole, mandatory: false })
}

const isActualAdmin = computed(() => {
  return Boolean(user.value && (user.value.actual_role === 'admin' || user.value.role === 'admin' || user.value.is_admin_account))
})

async function handleSwitchAdminMode(targetMode) {
  if (adminViewMode.value === targetMode) return
  saveAdminMode(targetMode)
  if (user.value) {
    user.value = applyViewMode({ ...user.value, role: 'admin' })
  }
  if (targetMode === 'admin') {
    notify('已切换为管理模式')
  } else {
    notify('已切换为用户模式')
  }
}

const realName = ref(''), nickname = ref(''), email = ref(''), identity = ref('student'), currentPassword = ref(''), newPassword = ref(''), confirmPassword = ref('')
function safeStorageSet(key, value) { try { localStorage.setItem(key, value) } catch {} }
function updated(data) { user.value = data; safeStorageSet('labhub_user', JSON.stringify(data)); window.dispatchEvent(new Event('account-updated')) }
async function load() { error.value = ''; loading.value = true; try { const data = await authApi.getMe(); user.value = data; realName.value = data.real_name || ''; nickname.value = data.nickname; email.value = data.email; identity.value = data.identity || 'student' } catch(e) { error.value = e.message } finally { loading.value = false } }

async function saveProfile() { busy.value = true; error.value = ''; try { updated(await accountApi.profile({ real_name: realName.value, nickname: nickname.value })); notify('资料已保存') } catch(e) { error.value = e.message } finally { busy.value = false } }
async function saveCredentials() {
  if (newPassword.value !== confirmPassword.value) { error.value = '两次输入的新密码不一致'; return }
  busy.value = true; error.value = ''
  try {
    const data = await accountApi.credentials({ current_password: currentPassword.value, ...(email.value.trim().toLowerCase() !== user.value.email ? {email: email.value} : {}), ...(newPassword.value ? {new_password: newPassword.value} : {}) })
    safeStorageSet('labhub_token', data.access_token); safeStorageSet('laborbit_token', data.access_token); updated(data.user)
    currentPassword.value = ''; newPassword.value = ''; confirmPassword.value = ''; notify('账户已更新，其他登录会话已失效')
  } catch(e) { error.value = e.message } finally { busy.value = false }
}
function compressAvatar(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const size = 256
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        if (file.size > 200 * 1024) return reject(new Error('头像文件大小不得超过 200 KB'))
        return resolve(file)
      }

      const minDim = Math.min(img.width, img.height)
      const sx = (img.width - minDim) / 2
      const sy = (img.height - minDim) / 2
      ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size)

      canvas.toBlob((blob) => {
        if (!blob) {
          if (file.size > 200 * 1024) return reject(new Error('头像文件大小不得超过 200 KB'))
          return resolve(file)
        }
        if (blob.size > 200 * 1024) {
          return reject(new Error('头像文件压缩后仍超过 200 KB，请选用较小图片'))
        }
        const compressedFile = new File([blob], 'avatar.jpg', { type: 'image/jpeg' })
        resolve(compressedFile)
      }, 'image/jpeg', 0.85)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      if (file.size > 200 * 1024) return reject(new Error('头像文件大小不得超过 200 KB'))
      resolve(file)
    }
    img.src = url
  })
}

async function uploadAvatar(event) {
  const file = event.target.files?.[0]; if (!file) return
  busy.value = true; error.value = ''
  try {
    const processedFile = await compressAvatar(file)
    if (processedFile.size > 200 * 1024) throw new Error('头像文件大小不得超过 200 KB')
    updated(await accountApi.avatar(processedFile))
    notify('头像已更新')
  } catch(e) {
    error.value = e.message
    notify(e.message, 'error')
  } finally {
    busy.value = false
    event.target.value = ''
  }
}

// Zotero 文献库直连设置
const zoteroConfig = ref({
  configured: false,
  user_id: '',
  default_collection: '',
  has_api_key: false
})
const zoteroForm = reactive({
  user_id: '',
  api_key: '',
  default_collection: ''
})
const zoteroCollections = ref([])
const zoteroLoading = ref(false)
const zoteroSaving = ref(false)
const zoteroClearing = ref(false)
const zoteroError = ref('')

async function loadZoteroConfig() {
  zoteroLoading.value = true
  zoteroError.value = ''
  try {
    const data = await zoteroApi.getConfig()
    if (data) {
      zoteroConfig.value = data
      zoteroForm.user_id = data.user_id || ''
      zoteroForm.default_collection = data.default_collection || ''
      if (data.configured) {
        await loadZoteroCollections()
      }
    }
  } catch (err) {
    // 静默降级
  } finally {
    zoteroLoading.value = false
  }
}

async function loadZoteroCollections() {
  try {
    const collections = await zoteroApi.getCollections()
    zoteroCollections.value = Array.isArray(collections) ? collections : []
  } catch (err) {
    console.warn('获取 Zotero 目录失败:', err)
  }
}

async function handleSaveZotero() {
  if (!zoteroForm.user_id || !zoteroForm.user_id.trim()) {
    notify('请输入 Zotero User ID', 'warning')
    return
  }
  if (!zoteroConfig.value.has_api_key && (!zoteroForm.api_key || !zoteroForm.api_key.trim())) {
    notify('首次绑定请输入 Zotero API Key', 'warning')
    return
  }

  zoteroSaving.value = true
  zoteroError.value = ''
  try {
    const res = await zoteroApi.saveConfig({
      user_id: zoteroForm.user_id.trim(),
      api_key: zoteroForm.api_key ? zoteroForm.api_key.trim() : undefined,
      default_collection: zoteroForm.default_collection || ''
    })
    zoteroConfig.value = {
      configured: true,
      user_id: res.user_id,
      default_collection: res.default_collection,
      has_api_key: true
    }
    zoteroForm.api_key = ''
    notify('Zotero 直连配置验证成功并已保存')
    await loadZoteroCollections()
  } catch (err) {
    zoteroError.value = err.message || 'Zotero 凭证验证失败，请检查 User ID 与 API Key 权限'
    notify(zoteroError.value, 'error')
  } finally {
    zoteroSaving.value = false
  }
}

async function handleRefreshZoteroCollections() {
  if (!zoteroConfig.value.configured) return
  zoteroLoading.value = true
  try {
    await loadZoteroCollections()
    notify('已成功刷新 Zotero 文献分类目录')
  } catch (err) {
    notify(err.message || '刷新分类目录失败', 'error')
  } finally {
    zoteroLoading.value = false
  }
}

async function handleClearZotero() {
  if (!await confirmAction('确定要清除已绑定的 Zotero API 配置吗？解绑后将恢复为本地 RIS 导出模式。', { title: '解绑 Zotero', confirmLabel: '确认解绑', danger: true })) return
  zoteroClearing.value = true
  try {
    await zoteroApi.clearConfig()
    zoteroConfig.value = {
      configured: false,
      user_id: '',
      default_collection: '',
      has_api_key: false
    }
    zoteroForm.user_id = ''
    zoteroForm.api_key = ''
    zoteroForm.default_collection = ''
    zoteroCollections.value = []
    notify('已成功解绑 Zotero 账户')
  } catch (err) {
    notify(err.message || '清除配置失败', 'error')
  } finally {
    zoteroClearing.value = false
  }
}

onMounted(() => {
  load()
  loadZoteroConfig()
})
</script>
<style scoped>
.account-page {
  width: 100%;
  max-width: 900px;
  min-width: 0;
  box-sizing: border-box;
}

.account-section {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.section-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  width: 100%;
  min-width: 0;
}


.account-shortcuts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
  margin-top: 14px;
  width: 100%;
  min-width: 0;
}

.account-shortcut-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  text-decoration: none;
  color: var(--text);
  transition: all 0.22s ease;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}

.account-shortcut-card:hover {
  background: var(--raised);
  border-color: rgba(184, 155, 248, 0.35);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}

.shortcut-icon-box {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 18px;
  flex-shrink: 0;
}

.shortcut-icon-box.cyan {
  background: rgba(184, 155, 248, 0.14);
  color: var(--accent);
  border: 1px solid rgba(184, 155, 248, 0.25);
}

.shortcut-icon-box.purple {
  background: rgba(184, 155, 248, 0.14);
  color: var(--accent);
  border: 1px solid rgba(184, 155, 248, 0.25);
}

.shortcut-icon-box.amber {
  background: rgba(243, 216, 162, 0.12);
  color: var(--warning);
  border: 1px solid rgba(243, 216, 162, 0.25);
}

.shortcut-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.shortcut-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
  overflow-wrap: anywhere;
}

.shortcut-desc {
  font-size: 12px;
  line-height: 1.4;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.shortcut-arrow {
  color: var(--muted);
  font-size: 16px;
  transition: transform 0.2s ease, color 0.2s ease;
  flex-shrink: 0;
}

.account-shortcut-card:hover .shortcut-arrow {
  transform: translateX(3px);
  color: var(--accent);
}

/* 界面风格切换卡片 */
.theme-settings-section {
  margin-top: 20px;
  width: 100%;
  min-width: 0;
}

.font-mode-segmented {
  display: inline-flex;
  padding: 3px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 9px;
  gap: 4px;
}

.font-mode-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  font-size: 12px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}

.font-mode-pill:hover {
  color: var(--text);
  background: rgba(255, 255, 255, 0.05);
}

.font-mode-pill.active {
  background: var(--raised, rgba(255, 255, 255, 0.12));
  color: var(--text);
  font-weight: 600;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
}


.anchor-pill:focus-visible,
.account-shortcut-card:focus-visible,
.font-mode-pill:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* 移动端全面自适应 */
@media (max-width: 768px) {
  .account-page {
    width: 100%;
    max-width: 100%;
  }

  .account-section {
    padding: 16px 14px !important;
  }

  .section-title-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .section-title-row > div {
    width: 100%;
    flex-wrap: wrap;
    justify-content: space-between;
  }

  :deep(.form-row),
  .form-row {
    grid-template-columns: 1fr !important;
    gap: 12px;
  }

  .account-shortcuts-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .account-shortcut-card {
    padding: 12px 14px;
  }

  :deep(.avatar-editor),
  .avatar-editor {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }

  .account-page > * {
    min-width: 0;
    max-width: 100%;
  }

  .form-actions button {
    width: 100%;
  }
}

/* ==========================================================================
   水波云雾风格还原 (Vanta Fog / Clouds Static)
   ========================================================================== */
[data-theme-style="vanta-fog"] .account-shortcut-card:hover {
  border-color: rgba(197, 230, 223, 0.35) !important;
}
[data-theme-style="vanta-fog"] .shortcut-icon-box.cyan {
  background: rgba(174, 222, 211, 0.12) !important;
  border: 1px solid rgba(174, 222, 211, 0.25) !important;
  color: var(--accent, #c5e6df) !important;
}

.admin-mode-status-banner {
  margin-top: 14px;
  padding: 10px 14px;
  border-radius: 8px;
  background: rgba(243, 216, 162, 0.1);
  border: 1px solid rgba(243, 216, 162, 0.25);
  color: var(--warning, #e6b85c);
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 10px;
  line-height: 1.5;
}

.account-nav-anchors {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-top: 12px;
}

.anchor-pill {
  min-height: 28px;
  padding: 3px 12px;
  font-size: 12px;
  border-radius: 999px;
  text-decoration: none;
  color: var(--soft);
}

.anchor-pill:hover {
  color: var(--text);
  border-color: var(--accent);
}

.anchor-pill.highlight-glass {
  border-color: rgba(184, 155, 248, 0.4);
  color: var(--accent);
  background: var(--glass);
}

.zotero-account-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.zotero-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--muted);
}

.zotero-status-badge.is-connected {
  background: rgba(34, 197, 94, 0.12);
  border-color: rgba(34, 197, 94, 0.35);
  color: #4ade80;
}

.zotero-form-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field-hint {
  display: block;
  font-size: 12px;
  color: var(--muted);
  margin-top: 4px;
  line-height: 1.4;
}

.field-hint a {
  color: var(--accent);
  text-decoration: underline;
}

.full-width-field {
  width: 100%;
}

.zotero-form-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 8px;
}

.danger-text {
  color: #f87171 !important;
}

.danger-text:hover {
  border-color: #ef4444 !important;
}


@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

@media print {
  .account-nav-anchors,
  .avatar-upload,
  .form-actions,
  .font-mode-pill,
  button {
    display: none !important;
  }

  .account-page {
    max-width: none;
    padding: 0;
  }

  .account-section {
    break-inside: avoid;
    box-shadow: none !important;
    border-color: #cbd5e1 !important;
  }
}
</style>
<template><div class="personal-page account-page"><header class="page-heading"><div><p class="eyebrow">YOUR ACCOUNT</p><h1>账户设置</h1></div><div class="account-nav-anchors"><a href="#section-profile" class="button secondary small anchor-pill">个人资料</a><a href="#section-security" class="button secondary small anchor-pill">邮箱密码</a><a href="#section-zotero" class="button secondary small anchor-pill">Zotero 直连</a><router-link to="/style" class="button secondary small anchor-pill highlight-glass">个性风格 →</router-link></div></header><LoadingState v-if="loading" /><p v-if="error" class="error-banner" role="alert">{{ error }} <button type="button" v-if="!user" class="button secondary" @click="load">重试</button></p><template v-if="user && !loading">
<section class="panel account-section"><h2>头像设置</h2><div class="avatar-editor"><div class="account-avatar"><UserAvatar :user="user" /></div><label class="button secondary avatar-upload">上传头像<input type="file" accept="image/png,image/jpeg,image/webp" aria-label="上传头像" :disabled="busy" @change="uploadAvatar" /></label><span class="muted">支持 PNG、JPEG 或 WebP，限制在 200 KB 以内（上传大图将自动压缩裁切）。</span></div></section>
<form id="section-profile" class="panel account-section form-grid" @submit.prevent="saveProfile"><h2>个人资料</h2><div class="form-row"><label>真实姓名（选填）<input v-model="realName" maxlength="100" autocomplete="name" /></label><label>昵称<input v-model="nickname" maxlength="50" placeholder="可选，用于页面显示" /></label><label>组内身份<input :value="identity === 'teacher' ? '导师 / PI' : '学生 / 组员'" disabled aria-label="组内身份由管理员设置" /></label></div><div class="form-actions"><button type="submit" class="button primary" :disabled="busy">保存资料</button></div></form>
<form id="section-security" class="panel account-section form-grid" @submit.prevent="saveCredentials"><h2>邮箱与密码</h2><label>登录邮箱<input v-model="email" type="email" required autocomplete="email" maxlength="100" /></label><label>当前密码<input v-model="currentPassword" type="password" required autocomplete="current-password" /></label><div class="form-row"><label>新密码<input v-model="newPassword" type="password" minlength="8" autocomplete="new-password" placeholder="不修改密码时留空" /></label><label>确认新密码<input v-model="confirmPassword" type="password" :required="!!newPassword" autocomplete="new-password" /></label></div><p class="muted">新密码至少 8 个字符。修改邮箱或密码需要验证当前密码。</p><div class="form-actions"><button type="submit" class="button primary" :disabled="busy">保存账户设置</button></div></form>
<section id="section-zotero" class="panel account-section zotero-account-section">
  <div class="section-title-row">
    <div>
      <h2>Zotero 文献库直连设置</h2>
      <p class="muted">
        绑定个人 Zotero Web API 凭证后，可直接在「文献推荐流」中一键将论文（包含元数据、官方 arXiv PDF 附件、推荐理由及精校中文翻译笔记）直推入您的 Zotero 云端文献库与分类目录。
      </p>
    </div>
    <div class="zotero-status-badge" :class="{ 'is-connected': zoteroConfig.configured }">
      <AppIcon :name="zoteroConfig.configured ? 'check' : 'database'" :size="14" />
      <span>{{ zoteroConfig.configured ? '已连接云端文献库' : '未连接 (本地 RIS 模式)' }}</span>
    </div>
  </div>

  <form class="form-grid zotero-form-grid" @submit.prevent="handleSaveZotero">
    <div class="form-row">
      <label>
        <span class="label-text">Zotero User ID (用户 ID)</span>
        <input
          v-model="zoteroForm.user_id"
          type="text"
          required
          autocomplete="off"
          placeholder="例如: 11280390"
        />
        <span class="field-hint">
          前往 <a href="https://www.zotero.org/settings/keys" target="_blank" rel="noopener noreferrer">Zotero Feeds/API 密钥管理页</a> 顶部可查看您的 User ID。
        </span>
      </label>

      <label>
        <span class="label-text">Zotero API Key (密钥)</span>
        <input
          v-model="zoteroForm.api_key"
          type="password"
          autocomplete="new-password"
          :placeholder="zoteroConfig.has_api_key ? '已保存密钥（留空保持不变）' : '粘贴您的 Personal API Key'"
        />
        <span class="field-hint">
          需勾选“Allow library access”并允许读取和修改个人文献库。
        </span>
      </label>
    </div>

    <div class="form-row">
      <div class="full-width-field">
        <ZoteroCollectionTree
          v-model="zoteroForm.default_collection"
          :collections="zoteroCollections"
          label="默认推送分类集合"
          :initially-expanded="false"
        />
        <span class="field-hint">
          推送到 Zotero 时默认预选的文献分类文件夹。在文献卡片推送弹窗中仍可随时临时切换。
        </span>
      </div>
    </div>

    <p v-if="zoteroError" class="inline-error" role="alert">{{ zoteroError }}</p>

    <div class="form-actions zotero-form-actions">
      <button
        type="submit"
        class="button primary"
        :disabled="zoteroSaving || zoteroLoading || !zoteroForm.user_id"
      >
        {{ zoteroSaving ? '验证并保存中…' : (zoteroConfig.configured ? '保存并更新配置' : '验证连接并保存') }}
      </button>

      <button
        v-if="zoteroConfig.configured"
        type="button"
        class="button secondary"
        :disabled="zoteroLoading"
        @click="handleRefreshZoteroCollections"
      >
        <AppIcon name="refresh" :size="14" />
        <span>刷新分类目录</span>
      </button>

      <button
        v-if="zoteroConfig.configured"
        type="button"
        class="button secondary danger-text"
        :disabled="zoteroClearing"
        @click="handleClearZotero"
      >
        {{ zoteroClearing ? '正在解除…' : '解除绑定' }}
      </button>
    </div>
  </form>
</section>
<AccountAiConfigSection />
<section class="panel account-section">
  <div class="section-title-row">
    <h2>常用快捷入口</h2>
    <span class="muted" style="font-size:12px;">快速前往文献收藏、个性风格与反馈中心</span>
  </div>
  <div class="account-shortcuts-grid">
    <router-link to="/favorites" class="account-shortcut-card">
      <div class="shortcut-icon-box cyan"><AppIcon name="star" :size="18" /></div>
      <div class="shortcut-info">
        <strong class="shortcut-title">我的收藏</strong>
        <span class="shortcut-desc muted">查看与检索个人星标收藏的学术论文与文献</span>
      </div>
      <span class="shortcut-arrow">→</span>
    </router-link>
    <router-link to="/style" class="account-shortcut-card">
      <div class="shortcut-icon-box purple"><AppIcon name="style" :size="18" /></div>
      <div class="shortcut-info">
        <strong class="shortcut-title">个性风格</strong>
        <span class="shortcut-desc muted">定制系统界面配色、卡片玻璃质感、背景动效与专属字体方案</span>
      </div>
      <span class="shortcut-arrow">→</span>
    </router-link>
    <router-link :to="user.role === 'admin' ? '/admin/feedback' : '/feedback'" class="account-shortcut-card">
      <div class="shortcut-icon-box amber"><AppIcon name="mail" :size="18" /></div>
      <div class="shortcut-info">
        <strong class="shortcut-title">{{ user.role === 'admin' ? '反馈管理' : '问题与意见反馈' }}</strong>
        <span class="shortcut-desc muted">{{ user.role === 'admin' ? '查看并处理组员提交的系统使用反馈' : '向团组提交系统使用建议或遇到功能问题' }}</span>
      </div>
      <span class="shortcut-arrow">→</span>
    </router-link>
    <button type="button" class="account-shortcut-card" style="text-align: left; background: none; border: none; font: inherit; cursor: pointer;" @click="handleLaunchTutorial">
      <div class="shortcut-icon-box emerald"><AppIcon name="layout" :size="18" /></div>
      <div class="shortcut-info">
        <strong class="shortcut-title">功能向导</strong>
        <span class="shortcut-desc muted">重新启动课题组协作平台全站功能指引（按当前身份定制）</span>
      </div>
      <span class="shortcut-arrow">→</span>
    </button>
  </div>
</section>

<section v-if="isActualAdmin" class="panel account-section theme-settings-section">
  <div class="section-title-row">
    <div>
      <h2>管理员视角模式</h2>
    </div>
    <div class="font-mode-segmented" role="tablist" aria-label="管理员视角模式选择">
      <button
        type="button"
        class="font-mode-pill"
        :class="{ active: adminViewMode === 'admin' }"
        role="tab"
        :aria-selected="adminViewMode === 'admin'"
        @click="handleSwitchAdminMode('admin')"
      >
        <AppIcon name="cpu" :size="13" />
        <span>管理模式</span>
      </button>
      <button
        type="button"
        class="font-mode-pill"
        :class="{ active: adminViewMode === 'user' }"
        role="tab"
        :aria-selected="adminViewMode === 'user'"
        @click="handleSwitchAdminMode('user')"
      >
        <AppIcon name="user" :size="13" />
        <span>用户模式</span>
      </button>
    </div>
  </div>
</section>
</template><AccountAdminPanels v-if="user?.role === 'admin'" :user="user" />
</div></template>
