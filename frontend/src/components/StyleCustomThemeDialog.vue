<script setup>
import { reactive, computed, watch, onBeforeUnmount } from 'vue'
import BaseDialog from './BaseDialog.vue'
import ThinHoundCheckbox from './ThinHoundCheckbox.vue'
import { notify } from '../composables/feedback'
import { useThemeStyle } from '../composables/useThemeStyle'

const props = defineProps({
  open: { type: Boolean, default: false }
})

const emit = defineEmits(['close'])

const {
  currentColorScheme,
  currentBgType,
  customColorScheme,
  customPresetTemplates,
  setColorScheme,
  saveCustomColorScheme,
  deriveThemePalette,
  applyPreviewPaletteToDOM,
  applyThemeToDOM
} = useThemeStyle()

const themeSnapshot = reactive({
  scheme: 'classic-cyan',
  customScheme: null,
  isSaved: false
})

const customThemeForm = reactive({
  name: customColorScheme.value?.name || '自定义配色',
  primaryColor: customColorScheme.value?.primaryColor || '#38bdf8',
  baseColor: customColorScheme.value?.baseColor || '#071326',
  panelColor: customColorScheme.value?.panelHex || '#0d203d',
  autoDerive: customColorScheme.value?.autoDerive !== false
})

function isValidHex(hex) {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim())
}

const previewPalette = computed(() => {
  return deriveThemePalette(
    isValidHex(customThemeForm.primaryColor) ? customThemeForm.primaryColor : '#38bdf8',
    isValidHex(customThemeForm.baseColor) ? customThemeForm.baseColor : '#071326',
    customThemeForm.autoDerive ? null : (isValidHex(customThemeForm.panelColor) ? customThemeForm.panelColor : null)
  )
})

function initCustomThemeModal() {
  themeSnapshot.scheme = currentColorScheme.value
  themeSnapshot.customScheme = customColorScheme.value ? { ...customColorScheme.value } : null
  themeSnapshot.isSaved = false

  customThemeForm.name = customColorScheme.value?.name || '自定义配色'
  customThemeForm.primaryColor = customColorScheme.value?.primaryColor || '#38bdf8'
  customThemeForm.baseColor = customColorScheme.value?.baseColor || '#071326'
  customThemeForm.panelColor = customColorScheme.value?.panelHex || '#0d203d'
  customThemeForm.autoDerive = customColorScheme.value?.autoDerive !== false

  if (previewPalette.value) {
    applyPreviewPaletteToDOM(previewPalette.value)
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) initCustomThemeModal()
  },
  { immediate: true }
)

function restoreSnapshotIfUnsaved() {
  if (!themeSnapshot.isSaved) {
    if (themeSnapshot.scheme === 'custom' && themeSnapshot.customScheme) {
      saveCustomColorScheme(themeSnapshot.customScheme)
    }
    applyThemeToDOM(themeSnapshot.scheme, currentBgType.value)
  }
}

function closeCustomThemeModal() {
  restoreSnapshotIfUnsaved()
  emit('close')
}

onBeforeUnmount(() => {
  restoreSnapshotIfUnsaved()
})

function applyPresetTemplate(tpl) {
  customThemeForm.name = tpl.name
  customThemeForm.primaryColor = tpl.primaryColor
  customThemeForm.baseColor = tpl.baseColor
  customThemeForm.panelColor = tpl.panelHex || '#0d203d'
  customThemeForm.autoDerive = true
}

watch(previewPalette, (newVal) => {
  if (props.open && newVal) {
    applyPreviewPaletteToDOM(newVal)
  }
})

const previewDialogStyle = computed(() => {
  if (!previewPalette.value) return {}
  const p = previewPalette.value
  return {
    '--panel-solid': p.panelHex,
    '--panel': p.panelColor,
    '--surface': p.surfaceColor,
    '--line': p.lineColor,
    '--accent': p.primaryColor,
    '--accent-strong': p.accentStrong,
    '--accent-ink': p.accentInk,
    '--focus': p.primaryColor,
    '--raised': p.raised,
    '--glass': p.glass,
    '--bg': p.baseColor,
    backgroundColor: `${p.panelHex} !important`,
    borderColor: `${p.lineColor} !important`,
    boxShadow: `0 28px 80px rgba(0, 0, 0, 0.7), 0 0 28px ${p.lineColor}`
  }
})

watch(() => customThemeForm.autoDerive, (val) => {
  if (!val && (!customThemeForm.panelColor || !isValidHex(customThemeForm.panelColor))) {
    customThemeForm.panelColor = previewPalette.value?.panelHex || '#0d203d'
  }
})

function handleSaveAndApplyCustomTheme() {
  const finalPrimary = customThemeForm.primaryColor.trim()
  const finalBase = customThemeForm.baseColor.trim()
  if (!isValidHex(finalPrimary) || !isValidHex(finalBase)) {
    notify('请输入有效的 16 进制颜色代码（如 #38bdf8）')
    return
  }
  if (!customThemeForm.autoDerive && !isValidHex(customThemeForm.panelColor.trim())) {
    notify('请输入有效的面板色 16 进制代码（如 #0d203d）')
    return
  }

  const ok = saveCustomColorScheme({
    name: customThemeForm.name.trim() || '自定义配色',
    primaryColor: finalPrimary,
    baseColor: finalBase,
    panelColor: customThemeForm.autoDerive ? null : customThemeForm.panelColor.trim(),
    panelHex: customThemeForm.autoDerive ? previewPalette.value.panelHex : customThemeForm.panelColor.trim(),
    autoDerive: customThemeForm.autoDerive
  })

  if (ok) {
    themeSnapshot.isSaved = true
    setColorScheme('custom')
    applyThemeToDOM('custom', currentBgType.value)
    notify(`自定义配色「${customThemeForm.name.trim() || '自定义配色'}」已保存并应用`)
    emit('close')
  } else {
    notify('保存配色方案失败')
  }
}

function handleResetCustomTheme() {
  const defaultTpl = customPresetTemplates?.[0]
  if (defaultTpl) {
    applyPresetTemplate(defaultTpl)
  }
}
</script>

<template>
    <BaseDialog
      :open="open"
      title="自定义界面配色方案"
      :wide="true"
      :frame-style="previewDialogStyle"
      @close="closeCustomThemeModal"
    >
      <div class="custom-theme-dialog-content">
        <p class="muted" style="font-size: 13px; margin-bottom: 16px; line-height: 1.6;">
          选择或输入心仪的主强调色与背景基底色，系统将自动计算前景色对比度、悬停高亮、边框微光及层叠面板半透明质感，确保全界面无障碍可读与视觉和谐。
        </p>

        <!-- 灵感预设模板快选 -->
        <div class="custom-templates-section">
          <div class="custom-subheading">灵感预设模板</div>
          <div class="custom-templates-grid">
            <button
              v-for="tpl in customPresetTemplates"
              :key="tpl.id"
              type="button"
              class="custom-tpl-btn"
              :class="{ 'is-selected': customThemeForm.primaryColor.toLowerCase() === tpl.primaryColor.toLowerCase() && customThemeForm.baseColor.toLowerCase() === tpl.baseColor.toLowerCase() }"
              @click="applyPresetTemplate(tpl)"
            >
              <div class="custom-tpl-preview">
                <span class="custom-tpl-dot" :style="{ backgroundColor: tpl.baseColor }"></span>
                <span class="custom-tpl-dot" :style="{ backgroundColor: tpl.primaryColor }"></span>
              </div>
              <span class="custom-tpl-name">{{ tpl.name }}</span>
            </button>
          </div>
        </div>

        <!-- 配色表单与实时预览两列布局 -->
        <div class="custom-form-and-preview-grid">
          <!-- 左列：参数配置 -->
          <div class="custom-config-col">
            <div class="custom-subheading">调色参数配置</div>

            <label class="custom-input-label">
              <span>方案名称</span>
              <input
                v-model="customThemeForm.name"
                type="text"
                maxlength="20"
                placeholder="例如：极光深蓝"
                class="custom-name-input"
              />
            </label>

            <div class="color-picker-item">
              <label class="color-picker-label">
                <span class="color-picker-title">主交互强调色（Primary Accent）</span>
                <span class="color-picker-desc">用于按钮高亮、选中态、状态圆点、边框微光</span>
              </label>
              <div class="color-input-combo">
                <input
                  type="color"
                  class="native-color-picker"
                  :value="isValidHex(customThemeForm.primaryColor) ? customThemeForm.primaryColor : '#38bdf8'"
                  @input="customThemeForm.primaryColor = $event.target.value"
                  aria-label="主题强调色选择器"
                />
                <input
                  type="text"
                  class="hex-text-input"
                  v-model="customThemeForm.primaryColor"
                  placeholder="#38bdf8"
                  maxlength="7"
                  aria-label="主题强调色十六进制值"
                />
              </div>
            </div>

            <div class="color-picker-item">
              <label class="color-picker-label">
                <span class="color-picker-title">深色背景底色（Base Background）</span>
                <span class="color-picker-desc">全站最底层基底深色，建议使用低明度低饱和深色</span>
              </label>
              <div class="color-input-combo">
                <input
                  type="color"
                  class="native-color-picker"
                  :value="isValidHex(customThemeForm.baseColor) ? customThemeForm.baseColor : '#071326'"
                  @input="customThemeForm.baseColor = $event.target.value"
                  aria-label="全局背景底色选择器"
                />
                <input
                  type="text"
                  class="hex-text-input"
                  v-model="customThemeForm.baseColor"
                  placeholder="#071326"
                  maxlength="7"
                  aria-label="全局背景底色十六进制值"
                />
              </div>
            </div>

            <ThinHoundCheckbox
              v-model="customThemeForm.autoDerive"
              :size="18"
              class="custom-checkbox-row"
            >
              <span>智能推导卡片面板与浮层表面色（推荐开启）</span>
            </ThinHoundCheckbox>

            <div v-if="!customThemeForm.autoDerive" class="color-picker-item" style="margin-top: 6px;">
              <label class="color-picker-label">
                <span class="color-picker-title">容器卡片表面色（Panel Surface）</span>
                <span class="color-picker-desc">用于卡片容器、导航顶栏、输入框背景</span>
              </label>
              <div class="color-input-combo">
                <input
                  type="color"
                  class="native-color-picker"
                  :value="isValidHex(customThemeForm.panelColor) ? customThemeForm.panelColor : '#0d203d'"
                  @input="customThemeForm.panelColor = $event.target.value"
                  aria-label="浮层面板底色选择器"
                />
                <input
                  type="text"
                  class="hex-text-input"
                  v-model="customThemeForm.panelColor"
                  placeholder="#0d203d"
                  maxlength="7"
                  aria-label="浮层面板底色十六进制值"
                />
              </div>
            </div>
          </div>

          <!-- 右列：实时组件效果预览 -->
          <div class="custom-preview-col">
            <div class="custom-subheading">实时组件效果预览</div>
            <div
              class="custom-live-preview-box"
              :style="{
                backgroundColor: previewPalette.baseColor,
                borderColor: previewPalette.lineColor
              }"
            >
              <!-- 预览卡片 -->
              <div
                class="preview-mockup-panel"
                :style="{
                  backgroundColor: previewPalette.panelColor,
                  borderColor: previewPalette.lineColor
                }"
              >
                <div class="preview-mockup-header">
                  <span
                    class="preview-mockup-title"
                    :style="{ color: '#f8fafc' }"
                  >
                    {{ customThemeForm.name || '自定义配色' }}
                  </span>
                  <span
                    class="preview-mockup-badge"
                    :style="{
                      backgroundColor: previewPalette.raised,
                      borderColor: previewPalette.lineColor,
                      color: previewPalette.primaryColor
                    }"
                  >
                    实时演示
                  </span>
                </div>

                <p class="preview-mockup-desc" :style="{ color: '#94a3b8' }">
                  智能计算保证高亮元素上的文字具备极高对比度，面板半透明融合背景光影。
                </p>

                <div class="preview-mockup-elements">
                  <button
                    type="button"
                    class="preview-mockup-btn-primary"
                    :style="{
                      backgroundColor: previewPalette.primaryColor,
                      color: previewPalette.accentInk
                    }"
                  >
                    主要操作
                  </button>
                  <button
                    type="button"
                    class="preview-mockup-btn-secondary"
                    :style="{
                      backgroundColor: previewPalette.surfaceColor,
                      borderColor: previewPalette.lineColor,
                      color: previewPalette.primaryColor
                    }"
                  >
                    次要按钮
                  </button>
                </div>

                <div
                  class="preview-mockup-subbox"
                  :style="{
                    backgroundColor: previewPalette.surfaceColor,
                    borderColor: previewPalette.lineColor
                  }"
                >
                  <div
                    class="preview-subbox-indicator"
                    :style="{ backgroundColor: previewPalette.primaryColor }"
                  ></div>
                  <span :style="{ color: '#cbd5e1', fontSize: '12px' }">
                    对比度优化反色：{{ previewPalette.accentInk }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 弹窗底部操作栏 -->
        <div class="custom-dialog-actions">
          <button
            type="button"
            class="button secondary"
            @click="handleResetCustomTheme"
          >
            恢复推荐默认
          </button>
          <div class="dialog-action-right">
            <button
              type="button"
              class="button secondary"
              @click="closeCustomThemeModal"
            >
              取消
            </button>
            <button
              type="button"
              class="button primary"
              @click="handleSaveAndApplyCustomTheme"
            >
              保存并应用
            </button>
          </div>
        </div>
      </div>
    </BaseDialog>
</template>

<style scoped>
/* 自定义界面配色弹窗 */
.custom-theme-dialog-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.custom-subheading {
  font-size: 13px;
  font-weight: 600;
  color: var(--soft);
  margin-bottom: 8px;
  letter-spacing: 0.02em;
}

.custom-templates-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: 8px;
}

.custom-tpl-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--line);
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  text-align: left;
}

.custom-tpl-btn:hover {
  border-color: var(--accent);
  background: var(--raised);
  transform: translateY(-1px);
}

.custom-tpl-btn.is-selected {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent), 0 0 12px -2px var(--accent);
  background: var(--raised);
}

.custom-tpl-preview {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
}

.custom-tpl-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
}

.custom-tpl-name {
  font-size: 12px;
  font-weight: 500;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.custom-form-and-preview-grid {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 20px;
  align-items: start;
}

@media (max-width: 720px) {
  .custom-form-and-preview-grid {
    grid-template-columns: 1fr;
  }
}

.custom-config-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.custom-input-label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: var(--soft);
}

.custom-name-input {
  width: 100%;
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--text);
  font-size: 13px;
  box-sizing: border-box;
}

.custom-name-input:focus,
.hex-text-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--raised);
}

.color-picker-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.color-picker-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.color-picker-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--text);
}

.color-picker-desc {
  font-size: 11px;
  color: var(--muted);
  line-height: 1.4;
}

.color-input-combo {
  display: flex;
  align-items: center;
  gap: 8px;
}

.native-color-picker {
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  width: 44px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  overflow: hidden;
  flex-shrink: 0;
}

.native-color-picker::-webkit-color-swatch-wrapper {
  padding: 2px;
}

.native-color-picker::-webkit-color-swatch {
  border: none;
  border-radius: 6px;
}

.hex-text-input {
  flex: 1;
  padding: 8px 12px;
  border-radius: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 13px;
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--text);
  box-sizing: border-box;
}

.custom-checkbox-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--soft);
  cursor: pointer;
  user-select: none;
  margin-top: 4px;
}

.custom-checkbox-row input[type="checkbox"] {
  cursor: pointer;
  accent-color: var(--accent);
  width: 16px;
  height: 16px;
}

.custom-preview-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.custom-live-preview-box {
  padding: 18px;
  border-radius: 12px;
  border: 1px solid;
  min-height: 240px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.preview-mockup-panel {
  width: 100%;
  padding: 16px;
  border-radius: 10px;
  border: 1px solid;
  box-shadow: 0 8px 24px -4px rgba(0, 0, 0, 0.4);
  box-sizing: border-box;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.preview-mockup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.preview-mockup-title {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.preview-mockup-badge {
  font-size: 11px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 100px;
  border: 1px solid;
}

.preview-mockup-desc {
  font-size: 12px;
  line-height: 1.5;
  margin: 0 0 14px 0;
}

.preview-mockup-elements {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.preview-mockup-btn-primary {
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  border: none;
  cursor: default;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
}

.preview-mockup-btn-secondary {
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  border: 1px solid;
  cursor: default;
}

.preview-mockup-subbox {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid;
}

.preview-subbox-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.custom-dialog-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
  margin-top: 8px;
  flex-wrap: wrap;
}

.dialog-action-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.custom-tpl-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>
