<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { getFocusableElements, trapDialogTabKey } from '../utils/focusTrap'
import {
  convertCrossSection,
  convertDecayWidth,
  convertEnergyScale,
  formatSci,
  parseArxivInput,
} from '../utils/hepUnits'

const isOpen = ref(false)
const activeTab = ref('units')
const drawerRef = ref(null)
let previouslyFocused = null
const isBrowser = typeof document !== 'undefined'

// Energy converter state
const energyValue = ref('125.1')
const energyUnit = ref('GeV')
const energyResult = computed(() => convertEnergyScale(energyValue.value, energyUnit.value))

// Decay width converter state
const widthValue = ref('4.07')
const widthUnit = ref('MeV')
const widthResult = computed(() => convertDecayWidth(widthValue.value, widthUnit.value))

// Cross-section converter state
const xsecValue = ref('1')
const xsecUnit = ref('pb')
const xsecResult = computed(() => convertCrossSection(xsecValue.value, xsecUnit.value))

// arXiv quick helper state
const arxivInput = ref('2506.10673')
const parsedArxiv = computed(() => parseArxivInput(arxivInput.value))
const copiedBib = ref(false)

function openDrawer(event) {
  previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null
  const tab = event?.detail?.tab
  if (tab === 'units' || tab === 'arxiv') activeTab.value = tab
  isOpen.value = true
  nextTick(() => {
    const focusables = getFocusableElements(drawerRef.value)
    focusables[0]?.focus?.()
  })
}

function closeDrawer() {
  isOpen.value = false
  nextTick(() => {
    previouslyFocused?.focus?.()
    previouslyFocused = null
  })
}

function onKeydown(event) {
  if (!isOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeDrawer()
    return
  }
  if (event.key === 'Tab') {
    trapDialogTabKey(event, drawerRef.value)
  }
}

async function copyBibtexStub() {
  if (!parsedArxiv.value) return
  try {
    await navigator.clipboard.writeText(parsedArxiv.value.bibtexStub)
    copiedBib.value = true
    setTimeout(() => { copiedBib.value = false }, 2000)
  } catch {
    copiedBib.value = false
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('labhub:open-hep-tools', openDrawer)
    window.addEventListener('keydown', onKeydown)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('labhub:open-hep-tools', openDrawer)
    window.removeEventListener('keydown', onKeydown)
  }
})
</script>

<template>
  <Teleport to="body" :disabled="!isBrowser">
    <div
      v-if="isOpen"
      class="hep-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="高能物理快捷工具抽屉"
      @click.self="closeDrawer"
    >
      <aside ref="drawerRef" class="hep-drawer">
        <header class="drawer-head">
          <div>
            <span class="drawer-eyebrow">HEP WORKSPACE UTILITY · ℏ = c = kB = 1</span>
            <h2>高能物理快捷计算抽屉</h2>
          </div>
          <button type="button" class="drawer-close" aria-label="关闭工具抽屉" @click="closeDrawer">×</button>
        </header>

        <div class="drawer-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'units'"
            :class="{ active: activeTab === 'units' }"
            @click="activeTab = 'units'"
          >
            自然单位换算
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'arxiv'"
            :class="{ active: activeTab === 'arxiv' }"
            @click="activeTab = 'arxiv'"
          >
            arXiv 速查与 BibTeX
          </button>
        </div>

        <div v-if="activeTab === 'units'" class="drawer-body">
          <section class="calc-card">
            <h3>能标 / 质量换算</h3>
            <div class="input-row">
              <input v-model="energyValue" type="number" step="any" min="0" aria-label="能量数值" />
              <select v-model="energyUnit" aria-label="能量单位">
                <option value="eV">eV</option>
                <option value="keV">keV</option>
                <option value="MeV">MeV</option>
                <option value="GeV">GeV</option>
                <option value="TeV">TeV</option>
              </select>
            </div>
            <dl v-if="energyResult" class="result-grid">
              <div><dt>GeV</dt><dd>{{ formatSci(energyResult.GeV) }}</dd></div>
              <div><dt>eV</dt><dd>{{ formatSci(energyResult.eV) }}</dd></div>
              <div><dt>逆长度 (fm⁻¹)</dt><dd>{{ formatSci(energyResult.invFm) }}</dd></div>
              <div><dt>康普顿波长 ℏc/E (fm)</dt><dd>{{ formatSci(energyResult.wavelengthFm) }}</dd></div>
              <div><dt>角频率 E/ℏ (s⁻¹)</dt><dd>{{ formatSci(energyResult.freqPerSec) }}</dd></div>
              <div><dt>等效温度 E/kB (K)</dt><dd>{{ formatSci(energyResult.tempK) }}</dd></div>
            </dl>
          </section>

          <section class="calc-card">
            <h3>衰变宽度 Γ → 寿命 τ 与衰变长度 cτ</h3>
            <div class="input-row">
              <input v-model="widthValue" type="number" step="any" min="0" aria-label="衰变宽度数值" />
              <select v-model="widthUnit" aria-label="衰变宽度单位">
                <option value="eV">eV</option>
                <option value="keV">keV</option>
                <option value="MeV">MeV</option>
                <option value="GeV">GeV</option>
              </select>
            </div>
            <dl v-if="widthResult" class="result-grid">
              <div><dt>静止寿命 τ (s)</dt><dd>{{ formatSci(widthResult.lifetimeSec) }}</dd></div>
              <div><dt>cτ (m)</dt><dd>{{ formatSci(widthResult.ctauM) }}</dd></div>
              <div><dt>cτ (mm)</dt><dd>{{ formatSci(widthResult.ctauMm) }}</dd></div>
              <div><dt>cτ (fm)</dt><dd>{{ formatSci(widthResult.ctauFm) }}</dd></div>
            </dl>
          </section>

          <section class="calc-card">
            <h3>散射截面换算（(ℏc)² = 0.389379 GeV²·mb）</h3>
            <div class="input-row">
              <input v-model="xsecValue" type="number" step="any" min="0" aria-label="截面数值" />
              <select v-model="xsecUnit" aria-label="截面单位">
                <option value="pb">pb</option>
                <option value="fb">fb</option>
                <option value="GeV^-2">GeV⁻²</option>
                <option value="cm^2">cm²</option>
              </select>
            </div>
            <dl v-if="xsecResult" class="result-grid">
              <div><dt>GeV⁻²</dt><dd>{{ formatSci(xsecResult.gevInv2) }}</dd></div>
              <div><dt>pb</dt><dd>{{ formatSci(xsecResult.pb) }}</dd></div>
              <div><dt>fb</dt><dd>{{ formatSci(xsecResult.fb) }}</dd></div>
              <div><dt>cm²</dt><dd>{{ formatSci(xsecResult.cm2) }}</dd></div>
            </dl>
          </section>
        </div>

        <div v-else class="drawer-body">
          <section class="calc-card">
            <h3>输入 arXiv 编号或链接</h3>
            <input
              v-model="arxivInput"
              type="text"
              class="full-input"
              placeholder="例如 2506.10673 或 https://arxiv.org/abs/2506.10673"
              aria-label="arXiv 编号或链接"
            />
            <div v-if="parsedArxiv" class="arxiv-result">
              <div class="arxiv-links">
                <a :href="parsedArxiv.absUrl" target="_blank" rel="noopener noreferrer">arXiv 摘要 ↗</a>
                <a :href="parsedArxiv.pdfUrl" target="_blank" rel="noopener noreferrer">PDF 全文 ↗</a>
                <a :href="parsedArxiv.inspireSearchUrl" target="_blank" rel="noopener noreferrer">INSPIRE-HEP ↗</a>
              </div>
              <pre class="bib-preview">{{ parsedArxiv.bibtexStub }}</pre>
              <button type="button" class="copy-btn" @click="copyBibtexStub">
                {{ copiedBib ? '已复制 BibTeX 骨架' : '复制 BibTeX 骨架' }}
              </button>
            </div>
            <p v-else class="hint-text">请输入合法的 arXiv 编号（如 2506.10673 或 hep-ph/0404175）。</p>
          </section>
        </div>
      </aside>
    </div>
  </Teleport>
</template>

<style scoped>
.hep-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10060;
  background: rgb(8 14 24 / 48%);
  backdrop-filter: blur(6px);
  display: flex;
  justify-content: flex-end;
}

.hep-drawer {
  width: min(460px, 100vw);
  height: 100%;
  background: var(--surface, #ffffff);
  color: var(--text, #162231);
  border-left: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: -16px 0 40px rgb(0 0 0 / 22%);
}

.drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.16));
}

.drawer-eyebrow {
  display: block;
  font-family: var(--font-mono, monospace);
  font-size: 10.5px;
  letter-spacing: 0.12em;
  color: var(--accent, #245787);
  margin-bottom: 4px;
}

.drawer-head h2 {
  margin: 0;
  font-size: 17px;
}

.drawer-close {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  background: transparent;
  color: var(--muted);
  font-size: 20px;
  cursor: pointer;
}

.drawer-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 12px 20px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.14));
}

.drawer-tabs button {
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  cursor: pointer;
}

.drawer-tabs button.active {
  border-color: var(--accent, #245787);
  color: var(--accent, #245787);
  background: color-mix(in srgb, var(--accent, #245787) 10%, transparent);
  font-weight: 600;
}

.drawer-body {
  padding: 16px 20px 28px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.calc-card {
  padding: 14px 16px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.18));
  border-radius: 12px;
  background: var(--panel, rgba(244, 246, 250, 0.5));
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.calc-card h3 {
  margin: 0;
  font-size: 14px;
}

.input-row {
  display: grid;
  grid-template-columns: 1fr 96px;
  gap: 8px;
}

.input-row input,
.input-row select,
.full-input {
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  background: var(--surface, #ffffff);
  color: var(--text);
  font-size: 13.5px;
  font-family: var(--font-mono, monospace);
}

.result-grid {
  margin: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 12px;
}

.result-grid dt {
  font-size: 11.5px;
  color: var(--muted);
}

.result-grid dd {
  margin: 2px 0 0;
  font-family: var(--font-mono, monospace);
  font-size: 13px;
  font-weight: 600;
}

.arxiv-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
}

.arxiv-links a {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  color: var(--accent, #245787);
  font-size: 12.5px;
  text-decoration: none;
}

.bib-preview {
  margin: 0 0 10px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--surface, #ffffff);
  border: 1px solid var(--line, rgba(41, 65, 93, 0.16));
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  overflow-x: auto;
}

.copy-btn {
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid var(--accent, #245787);
  background: var(--accent, #245787);
  color: #ffffff;
  font-size: 12.5px;
  cursor: pointer;
}

.hint-text {
  margin: 0;
  font-size: 12.5px;
  color: var(--muted);
}
</style>
