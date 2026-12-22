<script setup>
import { ref, computed, watch } from 'vue'
import BaseDialog from './BaseDialog.vue'
import FileField from './FileField.vue'
import { resourceApi } from '../api/client'
import { notify } from '../composables/feedback'

const props = defineProps({
  showModal: { type: Boolean, default: false },
  editingBook: { type: Object, default: null },
  defaultCategory: { type: String, default: '教材' },
  categoryList: { type: Array, default: () => [] },
  showAddCategoryDialog: { type: Boolean, default: false },
})

const emit = defineEmits([
  'close-modal',
  'saved',
  'close-category-dialog',
  'category-added',
])

const saving = ref(false)
const uploading = ref(false)
const newCategoryName = ref('')
const categorySaving = ref(false)
const originalForm = ref(null)

const form = ref({
  title: '',
  authors: '',
  category: '教材',
  description: '',
  cover_url: '',
  tutorial_url: '',
  exercise_url: '',
  github_url: '',
  download_url: '',
})

const editingId = computed(() => props.editingBook?.id ?? null)

const isFormChanged = computed(() => {
  if (!editingId.value || !originalForm.value) return false
  return (
    form.value.title !== originalForm.value.title ||
    form.value.authors !== originalForm.value.authors ||
    form.value.category !== originalForm.value.category ||
    form.value.description !== originalForm.value.description ||
    form.value.cover_url !== originalForm.value.cover_url ||
    form.value.tutorial_url !== originalForm.value.tutorial_url ||
    form.value.exercise_url !== originalForm.value.exercise_url ||
    form.value.github_url !== originalForm.value.github_url ||
    form.value.download_url !== originalForm.value.download_url
  )
})

watch(
  () => [props.showModal, props.editingBook, props.defaultCategory],
  ([open, b, defCat]) => {
    if (!open) return
    if (b) {
      form.value = {
        title: b.title || '',
        authors: b.authors || '',
        category: b.category || '教材',
        description: b.description || '',
        cover_url: b.cover_url || '',
        tutorial_url: b.tutorial_url || '',
        exercise_url: b.exercise_url || '',
        github_url: b.github_url || '',
        download_url: b.download_url || '',
      }
      originalForm.value = { ...form.value }
    } else {
      originalForm.value = null
      form.value = {
        title: '',
        authors: '',
        category: defCat && defCat !== '全部' ? defCat : '教材',
        description: '',
        cover_url: '',
        tutorial_url: '',
        exercise_url: '',
        github_url: '',
        download_url: '',
      }
    }
  },
  { immediate: true }
)

watch(
  () => props.showAddCategoryDialog,
  (open) => {
    if (open) newCategoryName.value = ''
  }
)

const handleSave = async () => {
  if (form.value.category === '教材' && !form.value.authors.trim()) {
    notify('添加教材时必须填写作者', 'error')
    return
  }
  saving.value = true
  try {
    if (editingId.value) {
      await resourceApi.updateBook(editingId.value, form.value)
    } else {
      await resourceApi.createBook(form.value)
    }
    emit('saved')
    notify('资料已成功保存', 'success')
  } catch (e) {
    notify(e.message, 'error')
  } finally {
    saving.value = false
  }
}

const handleAddCategory = async () => {
  const name = newCategoryName.value.trim()
  if (!name) return
  categorySaving.value = true
  try {
    await resourceApi.createCategory(name)
    newCategoryName.value = ''
    emit('category-added', name)
    notify(`分类「${name}」已添加`, 'success')
  } catch (e) {
    notify(e.message, 'error')
  } finally {
    categorySaving.value = false
  }
}
</script>

<template>
  <div>
    <BaseDialog
      :open="showModal"
      :busy="saving || uploading"
      :title="editingId ? '编辑资料' : '添加资料'"
      @close="emit('close-modal')"
    >
      <form class="book-form" @submit.prevent="handleSave">
        <div class="category-selector-row">
          <span class="field-label">资料类型 *</span>
          <div class="category-pill-group">
            <label
              v-for="cat in categoryList"
              :key="cat.name"
              :class="['category-pill', { active: form.category === cat.name }]"
            >
              <input
                v-model="form.category"
                type="radio"
                :value="cat.name"
              />
              {{ cat.name }}
            </label>
          </div>
        </div>

        <label>
          名称 *
          <input v-model="form.title" required placeholder="如：引力透镜导论 / Astropy / NASA ADS" />
        </label>

        <label v-if="form.category === '教材'">
          作者 *
          <input v-model="form.authors" required placeholder="如：Massimo Meneghetti" />
        </label>
        <label v-else>
          作者 / 维护机构（选填）
          <input v-model="form.authors" placeholder="如开发团队或机构名称" />
        </label>

        <label>
          详细说明
          <textarea v-model="form.description" rows="3" placeholder="简要介绍该资料的用途或推荐理由" />
        </label>

        <div class="links-matrix-section">
          <p class="section-hint">外链矩阵（留空则卡片上不展示该按钮）：</p>
          <div class="link-inputs-grid">
            <label>
              讲义 / 在线文档链接
              <input v-model="form.tutorial_url" type="url" placeholder="https://..." />
            </label>
            <label>
              习题解答链接
              <input v-model="form.exercise_url" type="url" placeholder="https://..." />
            </label>
            <label>
              GitHub / 代码仓库链接
              <input v-model="form.github_url" type="url" placeholder="https://github.com/..." />
            </label>
          </div>
        </div>

        <FileField
          v-model="form.cover_url"
          label="封面图片（可选）"
          image-only
          @busy="uploading = $event"
        />

        <FileField
          v-model="form.download_url"
          allow-any
          :label="form.category === '网站' ? '网站网址或文件 (可选)' : '资料文件 / 下载链接 (可选)'"
          @busy="uploading = $event"
        />

        <div class="dialog-actions">
          <button type="button" class="button button-quiet" @click="emit('close-modal')">取消</button>
          <button type="submit" class="button button-primary" :disabled="saving || uploading">
            {{ editingId ? (isFormChanged ? '更新资料' : '保存资料') : '保存资料' }}
          </button>
        </div>
      </form>
    </BaseDialog>

    <BaseDialog
      :open="showAddCategoryDialog"
      title="新增资料分类"
      :busy="categorySaving"
      @close="emit('close-category-dialog')"
    >
      <form class="book-form" @submit.prevent="handleAddCategory">
        <label>
          分类名称 *
          <input
            v-model="newCategoryName"
            required
            maxlength="20"
            placeholder="例如：综述 / 数据库 / 巡天任务"
          />
        </label>
        <div class="dialog-actions">
          <button type="button" class="button button-quiet" @click="emit('close-category-dialog')">取消</button>
          <button type="submit" class="button button-primary" :disabled="categorySaving || !newCategoryName.trim()">添加分类</button>
        </div>
      </form>
    </BaseDialog>
  </div>
</template>

<style scoped>
.book-form {
  display: grid;
  gap: 14px;
}

.category-selector-row {
  display: grid;
  gap: 8px;
}

.field-label {
  font-size: 12.5px;
  color: var(--soft);
  font-weight: 600;
}

.category-pill-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.category-pill {
  display: inline-flex;
  align-items: center;
  padding: 6px 14px;
  border: 1px solid var(--line);
  border-radius: 9999px;
  font-size: 12.5px;
  cursor: pointer;
  background: var(--surface);
  color: var(--muted);
  transition: all 0.15s;
}

.category-pill input {
  display: none;
}

.category-pill.active {
  background: var(--accent);
  color: var(--accent-ink, #0b1e25);
  border-color: var(--accent);
  font-weight: 600;
}

.book-form label {
  display: grid;
  gap: 6px;
  color: var(--soft);
  font-size: 12.5px;
  font-weight: 500;
}

.links-matrix-section {
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  display: grid;
  gap: 10px;
}

.section-hint {
  font-size: 11.5px;
  color: var(--muted);
  margin: 0;
}

.link-inputs-grid {
  display: grid;
  gap: 10px;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}
</style>
