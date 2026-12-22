<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import BaseDialog from './BaseDialog.vue'
import AttachmentLink from './AttachmentLink.vue'
import AppIcon from './AppIcon.vue'
import { renderLatex } from '../utils/latex'
import { paperLabel, paperRead, paperAlphaXivUrl, getPresentationArxivList, extractAllArxivIds } from '../utils/papers'
import { effectiveSeminarStatus, isSeminarCompleted, statusLabel } from '../utils/schedule'
import { notify } from '../composables/feedback'

const props = defineProps({
  item: { type: Object, default: null },
  canManageSeminars: { type: Boolean, default: false },
  canEditTopic: { type: Function, required: true },
  canEditPresentation: { type: Function, required: true },
  canEditAbstract: { type: Function, required: true },
  canEditSeminar: { type: Function, required: true },
})

const emit = defineEmits([
  'close',
  'open-topic',
  'open-presentation-edit',
  'open-abstract',
  'download-ics',
  'open-postpone',
  'open-edit',
  'complete',
  'remove',
])

const copiedLatex = ref(false)
const copiedBibtex = ref(false)
let copiedLatexTimer = null
let copiedBibtexTimer = null

const seminarArxivIds = computed(() => {
  if (!props.item) return []
  const ids = []
  const seen = new Set()
  const pushId = (raw) => {
    const clean = String(raw || '').trim()
    if (clean && !seen.has(clean)) {
      seen.add(clean)
      ids.push(clean)
    }
  }
  if (props.item.paper?.arxiv_id) pushId(props.item.paper.arxiv_id)
  if (Array.isArray(props.item.presentations)) {
    for (const p of props.item.presentations) {
      for (const id of extractAllArxivIds(p?.arxiv_id)) pushId(id)
    }
  }
  return ids
})

async function handleCopyArxivLatex() {
  if (!props.item || !seminarArxivIds.value.length) return
  try {
    const { seminarArxivLatexEu } = await import('../utils/seminarExport')
    const tex = seminarArxivLatexEu(props.item)
    if (!tex) return
    if (!navigator?.clipboard?.writeText) {
      notify('当前浏览器不支持自动复制，请手动复制链接', 'error')
      return
    }
    await navigator.clipboard.writeText(tex)
    copiedLatex.value = true
    clearTimeout(copiedLatexTimer)
    copiedLatexTimer = setTimeout(() => { copiedLatex.value = false }, 2200)
    notify(`已复制本场组会 ${seminarArxivIds.value.length} 篇文献的 INSPIRE-HEP LaTeX 引用`)
  } catch (e) {
    notify(e?.message || '复制 INSPIRE-HEP LaTeX 引用失败', 'error')
  }
}

async function handleCopyArxivBibtex() {
  if (!props.item || !seminarArxivIds.value.length) return
  try {
    const { seminarArxivBibtex } = await import('../utils/seminarExport')
    const bib = seminarArxivBibtex(props.item)
    if (!bib) return
    if (!navigator?.clipboard?.writeText) {
      notify('当前浏览器不支持自动复制，请手动复制链接', 'error')
      return
    }
    await navigator.clipboard.writeText(bib)
    copiedBibtex.value = true
    clearTimeout(copiedBibtexTimer)
    copiedBibtexTimer = setTimeout(() => { copiedBibtex.value = false }, 2200)
    notify(`已复制本场组会 ${seminarArxivIds.value.length} 篇文献的 BibTeX 引用`)
  } catch (e) {
    notify(e?.message || '复制 BibTeX 引用失败', 'error')
  }
}

onBeforeUnmount(() => {
  clearTimeout(copiedLatexTimer)
  clearTimeout(copiedBibtexTimer)
})
</script>

<template>
  <BaseDialog :open="!!item" :drawer="true" :title="item?.topic || '组会详情'" @close="emit('close')">
    <template v-if="item">
      <div class="detail-meta">
        <span class="badge cyan"><AppIcon name="calendar" :size="14" />{{ item.date }}</span>
        <span class="badge"><AppIcon name="clock" :size="14" />{{ item.time }}</span>
        <span :class="['badge', isSeminarCompleted(item) ? 'success' : 'cyan']">{{ statusLabel(item) }}</span>
      </div>
      <div class="detail-block topic-detail-block">
        <div class="topic-header-row">
          <h3>汇报主题</h3>
          <button
            v-if="canEditTopic(item) && item.status !== 'cancelled'"
            class="button small secondary edit-topic-button"
            type="button"
            @click="emit('open-topic', item)"
          >
            <AppIcon name="edit" :size="12" />编辑标题
          </button>
        </div>
        <h2 class="seminar-detail-topic academic" v-html="renderLatex(item.topic || '工作汇报（待定）')"></h2>
      </div>
      <div class="detail-block">
        <h3>主讲与地点</h3>
        <p class="presenter-info-row">
          <AppIcon name="user" :size="16" />
          <span>{{ item.presenter_name || '无主讲人（仅 arXiv 文献分享）' }}</span>
          <span v-if="item.presenter_id" class="badge cyan-subtle"><AppIcon name="check" :size="11" />已关联</span>
          <span v-else-if="item.presenter_name" class="badge gray-subtle">未关联账号</span>
        </p>
        <p><AppIcon name="location" :size="16" />{{ item.location }}</p>
      </div>
      <div v-if="item.paper" class="detail-block paper-block">
        <span class="badge cyan">关联文献</span>
        <h3 class="academic" v-html="renderLatex(item.paper.title)"></h3>
        <p class="mono">{{ paperLabel(item.paper) }} · {{ item.paper.primary_category || 'General' }}</p>
        <p v-html="renderLatex(item.paper.abstract)"></p>
        <div class="paper-block-actions">
          <a class="button small secondary" :href="paperRead(item.paper)" target="_blank" rel="noopener noreferrer">阅读原文 <AppIcon name="external" /></a>
          <a v-if="paperAlphaXivUrl(item.paper)" class="button small secondary" :href="paperAlphaXivUrl(item.paper)" target="_blank" rel="noopener noreferrer" title="在 alphaXiv 阅读并讨论该论文">alphaXiv ↗</a>
        </div>
      </div>
      <div class="detail-block">
        <div class="topic-header-row">
          <h3>arXiv 文献分享 · {{ item.presentations?.length || 0 }} 人</h3>
          <div v-if="seminarArxivIds.length > 0" class="seminar-citation-actions">
            <button
              type="button"
              class="button small secondary seminar-latex-copy-btn"
              @click="handleCopyArxivLatex"
            >
              <AppIcon :name="copiedLatex ? 'check' : 'copy'" :size="12" />
              {{ copiedLatex ? '已复制 LaTeX' : `复制 INSPIRE LaTeX (${seminarArxivIds.length})` }}
            </button>
            <button
              type="button"
              class="button small secondary seminar-bibtex-copy-btn"
              @click="handleCopyArxivBibtex"
            >
              <AppIcon :name="copiedBibtex ? 'check' : 'copy'" :size="12" />
              {{ copiedBibtex ? '已复制 BibTeX' : `复制 BibTeX (${seminarArxivIds.length})` }}
            </button>
          </div>
        </div>
        <article v-for="(presentation, i) in item.presentations" :key="i" class="presentation-detail">
          <div class="presentation-header-row">
            <div class="presentation-user-info">
              <strong>{{ presentation.presenter_name }}</strong>
              <span v-if="presentation.presenter_id" class="badge cyan-subtle"><AppIcon name="check" :size="11" />已关联</span>
              <span v-else class="badge gray-subtle">未关联账号</span>
            </div>
            <button
              v-if="canEditPresentation(presentation) && item.status !== 'cancelled'"
              class="button small secondary edit-share-button"
              type="button"
              @click="emit('open-presentation-edit', item, presentation)"
            >
              <AppIcon name="edit" :size="12" />编辑我的分享
            </button>
          </div>
          <div class="presentation-links">
            <template v-if="getPresentationArxivList(presentation.arxiv_id).length > 0">
              <span
                v-for="aid in getPresentationArxivList(presentation.arxiv_id)"
                :key="aid"
                class="arxiv-link-pair"
              >
                <a
                  :href="`https://arxiv.org/abs/${aid}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="arxiv-link"
                >arXiv:{{ aid }} ↗</a>
                <a
                  :href="`https://www.alphaxiv.org/abs/${aid}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="alphaxiv-mini-link"
                  title="在 alphaXiv 阅读并讨论该论文"
                >alphaXiv ↗</a>
              </span>
            </template>
            <span v-else class="badge amber">待补充 arXiv 链接</span>
            <AttachmentLink v-if="presentation.slides_url" :url="presentation.slides_url" />
            <span v-else class="muted">未提供 Slides</span>
          </div>
        </article>
        <p v-if="!item.presentations?.length" class="muted">本次未安排文献分享</p>
      </div>
      <div class="detail-block">
        <h3>主讲摘要</h3>
        <p class="seminar-abstract" v-html="renderLatex(item.abstract || '待主讲人补充')"></p>
        <div class="presentation-header-row">
          <button type="button" v-if="canEditAbstract(item)" class="button secondary" @click="emit('open-abstract', item)">{{ item.abstract ? '编辑摘要' : '填写摘要' }}</button>
          <span v-if="item.presenter_id" class="badge cyan-subtle"><AppIcon name="check" :size="11" />主讲人已关联系统账户</span>
          <p v-else-if="item.presenter_name" class="muted">尚未关联主讲人账号，无法提醒。</p>
        </div>
      </div>
      <div class="detail-grid">
        <div class="detail-block">
          <h3>课件</h3>
          <AttachmentLink v-if="item.slides_url" :url="item.slides_url" />
          <p v-else class="muted">暂未上传课件</p>
        </div>
        <div class="detail-block">
          <h3>纪要与预习</h3>
          <p v-if="item.notes" class="seminar-notes" v-html="renderLatex(item.notes)"></p>
          <p v-else class="muted">暂未记录</p>
        </div>
      </div>
      <div class="form-actions">
        <button type="button" class="button ghost add-calendar-btn" @click="emit('download-ics', item)"><AppIcon name="calendar" />加入日历</button>
        <button type="button" v-if="canManageSeminars && effectiveSeminarStatus(item) === 'upcoming'" class="button secondary" @click="emit('open-postpone', item)"><AppIcon name="clock" />顺延此后组会</button>
        <button type="button" v-if="canEditSeminar(item)" class="button secondary" @click="emit('open-edit', item)">编辑</button>
        <button type="button" v-if="canManageSeminars && effectiveSeminarStatus(item) === 'upcoming'" class="button primary" @click="emit('complete', item)"><AppIcon name="check" />标记完成</button>
        <button type="button" v-if="canManageSeminars" class="button danger delete-seminar-btn" aria-label="删除组会" title="删除组会" @click="emit('remove', item)"><AppIcon name="close" /></button>
      </div>
    </template>
  </BaseDialog>
</template>

<style scoped>
.detail-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 25px;
}
.detail-block {
  padding: 17px 0;
  border-top: 1px solid var(--line);
}
.detail-block h3 {
  font-size: 12px;
  color: var(--muted);
  font-weight: 500;
  margin-bottom: 10px;
}
.detail-block > p {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--soft);
  font-size: 13px;
  margin-top: 7px;
}
.paper-block h3 {
  color: var(--text);
  font-size: 17px;
  margin-top: 10px;
}
.paper-block > p {
  display: block;
  line-height: 1.8;
}
.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 25px;
}
.topic-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}
.topic-header-row h3 {
  margin: 0;
}
.seminar-citation-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.edit-topic-button,
.seminar-latex-copy-btn,
.seminar-bibtex-copy-btn {
  font-size: 11px;
  padding: 3px 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.seminar-detail-topic {
  font-size: 17px;
  font-weight: 600;
  line-height: 1.45;
  color: var(--text);
  margin: 0;
  word-break: break-word;
}
.presentation-detail {
  display: grid;
  gap: 8px;
  padding: 14px 0;
  border-bottom: 1px solid var(--line);
  font-size: 13px;
}
.presentation-detail:last-child {
  border: 0;
}
.presentation-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.presentation-user-info,
.presenter-info-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.presentation-links {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 4px;
}
.arxiv-link-pair {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.arxiv-link {
  color: var(--accent);
  font-weight: 600;
  font-size: 12px;
  text-decoration: none;
}
.arxiv-link:hover {
  text-decoration: underline;
}
.alphaxiv-mini-link {
  font-size: 11px;
  color: var(--muted);
  text-decoration: none;
  padding: 1px 6px;
  border: 1px solid var(--line);
  border-radius: 999px;
}
.alphaxiv-mini-link:hover {
  color: var(--accent);
  border-color: var(--accent);
}
.badge.cyan-subtle {
  font-size: 11px;
  color: var(--accent);
  background: rgba(46, 125, 243, 0.1);
  border: 1px solid rgba(46, 125, 243, 0.25);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 6px;
}
.badge.gray-subtle {
  font-size: 11px;
  color: var(--muted);
  background: rgba(150, 150, 150, 0.1);
  border: 1px solid rgba(150, 150, 150, 0.2);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 6px;
}
.edit-share-button {
  font-size: 11px;
  padding: 3px 8px;
}
.seminar-notes {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.75;
}
.delete-seminar-btn {
  padding: 10px 14px;
  width: 44px;
  min-width: 44px;
  justify-content: center;
}
.seminar-latex-copy-btn:focus-visible,
.seminar-bibtex-copy-btn:focus-visible,
.arxiv-link:focus-visible,
.alphaxiv-mini-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
@media (max-width: 768px) {
  .detail-grid {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
.paper-block-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
</style>
