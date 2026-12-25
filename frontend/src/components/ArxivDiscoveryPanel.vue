<template>
  <section class="discovery-shell" aria-label="个性化 arXiv 文献推荐">
    <div class="discovery-header-card">
      <div class="discovery-header-top">
        <div class="discovery-title-group">
          <div class="discovery-eyebrow">
            <span class="badge cyan">智能方向匹配</span>
            <span v-if="sourceLabel" class="discovery-source-pill">{{ sourceLabel }}</span>
            <span v-if="fetchedTimeLabel" class="discovery-updated">更新于 {{ fetchedTimeLabel }}</span>
          </div>
          <h2>按你的研究方向推荐最新 arXiv 文献</h2>
          <p class="discovery-subtitle">
            选择感兴趣的高能物理方向、arXiv 学科分类与关键词，系统自动抓取近期预印本并按相关度排序。
          </p>
        </div>
        <div class="discovery-header-actions">
          <button
            type="button"
            class="button small secondary"
            :disabled="loading || saving"
            @click="toggleConfigPanel"
          >
            <AppIcon name="settings" :size="14" />
            <span>{{ showConfig ? '收起方向设置' : '设置感兴趣方向' }}</span>
          </button>
          <button
            type="button"
            class="button small primary"
            :disabled="loading || saving"
            @click="loadDiscovery(true)"
          >
            <AppIcon name="refresh" :size="14" />
            <span>{{ loading ? '抓取中…' : '刷新推荐' }}</span>
          </button>
        </div>
      </div>

      <div v-if="!showConfig && activeSummaryTags.length" class="active-interest-bar" role="group" aria-label="按关注标签快速筛选推荐文献">
        <span class="active-interest-label">当前关注（点击筛选）：</span>
        <button
          v-for="tag in activeSummaryTagsWithCounts"
          :key="tag.key"
          type="button"
          :class="['interest-pill', 'interactive', tag.kind, { active: isTagFilterActive(tag), empty: items.length > 0 && tag.count === 0 }]"
          :aria-pressed="isTagFilterActive(tag)"
          :title="isTagFilterActive(tag) ? `点击取消按「${tag.label}」筛选` : `点击仅看命中「${tag.label}」的推荐论文`"
          @click="toggleTagFilter(tag)"
        >
          <span>{{ tag.label }}</span>
          <span v-if="items.length" class="pill-count">{{ tag.count }}</span>
        </button>
        <button
          v-if="activeTagFilter"
          type="button"
          class="clear-tag-filter-btn"
          @click="activeTagFilter = null"
        >
          查看全部标签
        </button>
        <button
          v-if="dismissedCount > 0"
          type="button"
          class="reset-dismissed-btn"
          :disabled="resettingDismissed"
          @click="handleResetDismissed"
        >
          恢复 {{ dismissedCount }} 篇已屏蔽
        </button>
      </div>

      <Transition name="expand-spring">
        <div v-if="showConfig" class="interest-config-panel">
          <div class="config-block">
            <div class="config-block-head">
              <h3>1. 选择感兴趣的研究方向（可多选）</h3>
              <span class="config-hint">已选 {{ draft.directions.length }} / 8 个方向</span>
            </div>
            <div class="direction-grid">
              <button
                v-for="preset in presets"
                :key="preset.id"
                type="button"
                class="direction-card"
                :class="{ selected: draft.directions.includes(preset.id) }"
                :aria-pressed="draft.directions.includes(preset.id)"
                @click="toggleDirection(preset)"
              >
                <div class="direction-card-head">
                  <strong>{{ preset.label }}</strong>
                  <span class="direction-en">{{ preset.label_en }}</span>
                </div>
                <p class="direction-desc">{{ preset.description }}</p>
                <div class="direction-cats">
                  <span v-for="cat in preset.categories" :key="cat" class="mini-cat">{{ cat }}</span>
                </div>
              </button>
            </div>
          </div>

          <div class="config-block">
            <div class="config-block-head">
              <h3>2. arXiv 学科分类</h3>
              <span class="config-hint">选中方向时自动联动，也可自由增减</span>
            </div>
            <div class="category-chip-row">
              <button
                v-for="cat in commonCategories"
                :key="cat"
                type="button"
                class="category-chip"
                :class="{ selected: draft.categories.includes(cat) }"
                :aria-pressed="draft.categories.includes(cat)"
                @click="toggleCategory(cat)"
              >
                {{ cat }}
              </button>
            </div>
          </div>

          <div class="config-two-col">
            <div class="config-block">
              <div class="config-block-head">
                <h3>3. 自定义关注关键词（加权优先）</h3>
                <span class="config-hint">回车或逗号添加</span>
              </div>
              <div class="tag-input-row">
                <input
                  v-model="keywordInput"
                  type="text"
                  class="tag-text-input"
                  placeholder="例如 axion, SMEFT, LISA, dark photon"
                  maxlength="60"
                  @keydown.enter.prevent="addKeyword('keywords')"
                  @keydown="handleCommaKey($event, 'keywords')"
                  aria-label="添加关注关键词"
                />
                <button type="button" class="button small secondary" @click="addKeyword('keywords')">添加</button>
              </div>
              <div v-if="draft.keywords.length" class="custom-tag-list">
                <span v-for="kw in draft.keywords" :key="kw" class="custom-tag include">
                  {{ kw }}
                  <button type="button" class="tag-remove-btn" :aria-label="`移除关键词 ${kw}`" @click="removeTag('keywords', kw)">×</button>
                </span>
              </div>
            </div>

            <div class="config-block">
              <div class="config-block-head">
                <h3>4. 排除关键词（可选过滤）</h3>
                <span class="config-hint">命中标题或摘要时隐藏</span>
              </div>
              <div class="tag-input-row">
                <input
                  v-model="excludeInput"
                  type="text"
                  class="tag-text-input"
                  placeholder="例如 lattice, string theory"
                  maxlength="60"
                  @keydown.enter.prevent="addKeyword('exclude_keywords')"
                  @keydown="handleCommaKey($event, 'exclude_keywords')"
                  aria-label="添加排除关键词"
                />
                <button type="button" class="button small secondary" @click="addKeyword('exclude_keywords')">添加</button>
              </div>
              <div v-if="draft.exclude_keywords.length" class="custom-tag-list">
                <span v-for="kw in draft.exclude_keywords" :key="kw" class="custom-tag exclude">
                  {{ kw }}
                  <button type="button" class="tag-remove-btn" :aria-label="`移除排除词 ${kw}`" @click="removeTag('exclude_keywords', kw)">×</button>
                </span>
              </div>
            </div>
          </div>

          <div class="config-footer">
            <label class="max-results-picker">
              <span>每次推荐数量</span>
              <select v-model.number="draft.max_results">
                <option :value="10">10 篇</option>
                <option :value="15">15 篇</option>
                <option :value="20">20 篇</option>
                <option :value="30">30 篇</option>
              </select>
            </label>
            <div class="config-footer-actions">
              <button
                type="button"
                class="button small secondary"
                :disabled="saving"
                title="将当前方向与关键词配置导出为 JSON，便于与同组成员共享"
                @click="handleExportInterestsProfile"
              >
                导出配置
              </button>
              <button
                type="button"
                class="button small secondary"
                :disabled="saving"
                title="从团队共享的 JSON 文件导入方向与关键词配置"
                @click="triggerImportInterestsProfile"
              >
                导入配置
              </button>
              <input
                ref="importProfileInputRef"
                type="file"
                accept="application/json,.json"
                class="sr-only-file-input"
                aria-label="导入方向配置 JSON 文件"
                @change="handleImportInterestsProfile"
              />
              <button type="button" class="button small secondary" :disabled="saving" @click="handleResetDefaultDirections">
                恢复默认方向
              </button>
              <button v-if="preferences.configured" type="button" class="button small secondary" :disabled="saving" @click="handleCancelConfig">
                取消
              </button>
              <button
                type="button"
                class="button small primary"
                :disabled="saving || !canSaveInterests"
                @click="handleSaveInterests"
              >
                {{ saving ? '保存中…' : '保存方向并生成推荐' }}
              </button>
            </div>
          </div>
          <p v-if="configError" class="inline-error" role="alert">{{ configError }}</p>
        </div>
      </Transition>
    </div>

    <p v-if="notice" class="discovery-notice" role="status">
      <AppIcon name="info" :size="15" />
      <span>{{ notice }}</span>
    </p>

    <div v-if="lastDismissed" class="discovery-undo-banner" role="status" aria-live="polite">
      <span class="discovery-undo-text">
        已屏蔽 <strong>arXiv:{{ lastDismissed.paper.arxiv_id }}</strong>
        <span v-if="lastDismissed.paper.title" class="discovery-undo-title">（{{ lastDismissed.paper.title }}）</span>
      </span>
      <div class="discovery-undo-actions">
        <button
          type="button"
          class="button small secondary"
          :disabled="undoingDismiss"
          @click="handleUndoDismiss"
        >
          {{ undoingDismiss ? '撤销中…' : '撤销屏蔽' }}
        </button>
        <button
          type="button"
          class="discovery-undo-close"
          aria-label="关闭撤销提示"
          @click="clearUndoDismissBanner"
        >
          ×
        </button>
      </div>
    </div>

    <LoadingState v-if="loading && !items.length" message="正在按你的研究方向从 arXiv 筛选最新论文…" />

    <section v-else-if="loadError" class="empty-state discovery-empty">
      <AppIcon name="warning" :size="28" />
      <h2>暂时无法获取 arXiv 推荐</h2>
      <p>{{ loadError }}</p>
      <button type="button" class="button button-quiet" @click="loadDiscovery(true)">重试抓取</button>
    </section>

    <section v-else-if="!items.length" class="empty-state discovery-empty">
      <AppIcon name="file-text" :size="28" />
      <h2>当前条件下暂无匹配的新论文</h2>
      <p>可以放宽排除词、勾选更多 arXiv 分类，或恢复已屏蔽论文后重新刷新。</p>
      <div class="empty-actions">
        <button type="button" class="button small secondary" @click="showConfig = true">调整方向设置</button>
        <button v-if="dismissedCount > 0" type="button" class="button small secondary" @click="handleResetDismissed">
          恢复 {{ dismissedCount }} 篇已屏蔽
        </button>
      </div>
    </section>

    <template v-else>
      <div class="discovery-toolbar" role="region" aria-label="推荐结果筛选与排序">
        <div class="discovery-search-wrap">
          <AppIcon name="search" :size="14" />
          <input
            ref="resultSearchInputRef"
            v-model="resultSearch"
            type="search"
            class="discovery-search-input"
            placeholder="在推荐结果中搜索标题、作者、摘要或 arXiv 号（按 / 聚焦）…"
            aria-label="在推荐结果中搜索"
            @keydown.esc.stop="handleSearchInputEscape"
          />
          <button
            v-if="resultSearch"
            type="button"
            class="discovery-search-clear"
            aria-label="清空搜索词"
            @click="resultSearch = ''"
          >
            ×
          </button>
        </div>
        <div class="discovery-toolbar-controls">
          <div class="sort-pill-group" role="group" aria-label="排序方式">
            <button
              type="button"
              class="sort-pill"
              :class="{ active: sortBy === 'score' }"
              :aria-pressed="sortBy === 'score'"
              @click="sortBy = 'score'"
            >
              匹配优先
            </button>
            <button
              type="button"
              class="sort-pill"
              :class="{ active: sortBy === 'date' }"
              :aria-pressed="sortBy === 'date'"
              @click="sortBy = 'date'"
            >
              最新发布
            </button>
          </div>
          <div class="sort-pill-group recency-pill-group" role="group" aria-label="发布时间范围">
            <button
              v-for="opt in RECENCY_OPTIONS"
              :key="opt.days"
              type="button"
              class="sort-pill"
              :class="{ active: recencyDays === opt.days }"
              :aria-pressed="recencyDays === opt.days"
              @click="recencyDays = opt.days"
            >
              {{ opt.label }}
            </button>
          </div>
          <div class="sort-pill-group score-threshold-group" role="group" aria-label="最低匹配度筛选">
            <button
              v-for="opt in SCORE_THRESHOLD_OPTIONS"
              :key="opt.minScore"
              type="button"
              class="sort-pill"
              :class="{ active: minScoreFilter === opt.minScore }"
              :aria-pressed="minScoreFilter === opt.minScore"
              @click="minScoreFilter = opt.minScore"
            >
              {{ opt.label }}
            </button>
          </div>
          <label class="hide-in-feed-toggle">
            <input v-model="hideInFeed" type="checkbox" />
            <span>仅看组内未收录</span>
          </label>
          <button
            v-if="savedInItemsCount > 0 || savedOnlyFilter"
            type="button"
            class="sort-pill saved-only-pill"
            :class="{ active: savedOnlyFilter }"
            :aria-pressed="savedOnlyFilter"
            title="仅筛选已标记「稍后精读」的推荐论文"
            @click="savedOnlyFilter = !savedOnlyFilter"
          >
            稍后精读 ({{ savedInItemsCount }})
          </button>
          <button
            v-if="savedOnlyFilter && filteredItems.length > 0"
            type="button"
            class="button small secondary export-saved-bib-btn"
            title="将当前「稍后精读」清单导出为独立 .bib 引文文件"
            @click="handleExportSavedBibtex"
          >
            导出精读 .bib
          </button>
          <button
            v-if="savedOnlyFilter && filteredItems.length > 0"
            type="button"
            class="button small secondary export-saved-ris-btn"
            title="将当前「稍后精读」清单导出为独立 .ris 引文文件（兼容 EndNote / Zotero / Mendeley）"
            @click="handleExportSavedRis"
          >
            导出精读 .ris
          </button>
          <button
            v-if="savedOnlyFilter && filteredItems.length > 0"
            type="button"
            class="button small secondary copy-saved-digest-btn"
            title="复制当前「稍后精读」清单为 Markdown 阅读笔记"
            @click="handleCopySavedDigest"
          >
            {{ copiedSavedDigest ? '已复制精读清单' : '复制精读清单' }}
          </button>
          <button
            v-if="savedOnlyFilter && filteredItems.length > 0"
            type="button"
            class="button small secondary download-saved-digest-btn"
            title="将当前「稍后精读」清单下载为独立 .md 阅读笔记文件"
            @click="handleDownloadSavedDigest"
          >
            下载精读 .md
          </button>
          <button
            v-if="savedOnlyFilter && filteredItems.length > 0"
            type="button"
            class="button small secondary copy-saved-ids-btn"
            title="复制当前「稍后精读」清单中所有论文的 arXiv 编号"
            @click="handleCopySavedIds"
          >
            {{ copiedSavedIds ? '已复制精读编号' : '复制精读编号' }}
          </button>
          <button
            v-if="savedOnlyFilter && savedPaperIds.length > 0"
            type="button"
            class="clear-tag-filter-btn"
            title="清空本地「稍后精读」清单"
            @click="handleClearSavedReadingList"
          >
            清空精读
          </button>
          <span class="discovery-result-count">显示 {{ filteredItems.length }} / {{ items.length }} 篇</span>
          <button
            v-if="filteredItems.length"
            type="button"
            class="button small secondary expand-abstracts-btn"
            :aria-pressed="allFilteredAbstractsExpanded"
            :title="allFilteredAbstractsExpanded ? '收起当前筛选结果中的所有摘要' : '展开当前筛选结果中的所有摘要'"
            @click="toggleExpandAllAbstracts"
          >
            {{ allFilteredAbstractsExpanded ? '收起全部摘要' : '展开全部摘要' }}
          </button>
          <button
            v-if="filteredItems.length"
            type="button"
            class="button small secondary copy-digest-btn"
            title="复制当前筛选出的推荐论文为 Markdown 阅读清单"
            @click="handleCopyMarkdownDigest"
          >
            {{ copiedDigest ? '已复制清单' : '复制清单' }}
          </button>
          <button
            v-if="filteredItems.length"
            type="button"
            class="button small secondary download-digest-btn"
            title="下载当前筛选出的推荐论文为 .md 阅读清单文件"
            @click="handleDownloadMarkdownDigest"
          >
            下载 .md
          </button>
          <button
            v-if="filteredItems.length"
            type="button"
            class="button small secondary export-bib-btn"
            title="导出当前筛选出的所有推荐论文为 .bib 文件"
            @click="handleExportAllBibtex"
          >
            导出 .bib
          </button>
          <button
            v-if="filteredItems.length"
            type="button"
            class="button small secondary export-ris-btn"
            title="导出当前筛选出的所有推荐论文为 .ris 文件（兼容 EndNote / Zotero / Mendeley）"
            @click="handleExportAllRis"
          >
            导出 .ris
          </button>
        </div>
        <div
          v-if="availableCategoryOptions.length >= 2"
          class="category-pill-bar"
          role="group"
          aria-label="arXiv 学科分类快速筛选"
        >
          <span class="category-pill-label">学科分布：</span>
          <button
            type="button"
            class="sort-pill"
            :class="{ active: !selectedCategoryFilter }"
            :aria-pressed="!selectedCategoryFilter"
            @click="selectedCategoryFilter = ''"
          >
            全部 ({{ items.length }})
          </button>
          <button
            v-for="opt in availableCategoryOptions"
            :key="opt.category"
            type="button"
            class="sort-pill"
            :class="{ active: selectedCategoryFilter === opt.category }"
            :aria-pressed="selectedCategoryFilter === opt.category"
            @click="toggleCategoryFilter(opt.category)"
          >
            {{ opt.category }} <span class="category-pill-count">{{ opt.count }}</span>
          </button>
        </div>
      </div>

      <section v-if="!filteredItems.length" class="empty-state discovery-empty">
        <AppIcon name="search" :size="26" />
        <h2>当前筛选条件下暂无匹配论文</h2>
        <p>共获取到 {{ items.length }} 篇推荐文献，可清空搜索词、放宽时间/匹配度范围或取消标签/未收录筛选。</p>
        <button type="button" class="button small secondary" @click="resetResultFilters">重置列表筛选</button>
      </section>

      <template v-else>
      <div class="discovery-selection-bar" role="region" aria-label="推荐文献批量勾选操作">
        <label class="select-all-toggle">
          <input
            type="checkbox"
            :checked="allFilteredSelected"
            :indeterminate.prop="selectedPapers.length > 0 && !allFilteredSelected"
            @change="toggleSelectAllFiltered"
          />
          <span>{{ allFilteredSelected ? '取消全选' : '全选当前' }}</span>
        </label>
        <template v-if="selectedPapers.length">
          <span class="selection-count-badge">已选 {{ selectedPapers.length }} 篇</span>
          <button type="button" class="button small primary" @click="handleBatchShareSelected">
            批量分享到组内 ({{ selectedPapers.length }})
          </button>
          <button type="button" class="button small secondary" @click="handleBatchSaveSelected">
            批量加入精读 ({{ selectedPapers.length }})
          </button>
          <button
            v-if="selectedSavedCount > 0"
            type="button"
            class="button small secondary"
            @click="handleBatchUnsaveSelected"
          >
            批量移出精读 ({{ selectedSavedCount }})
          </button>
          <button type="button" class="button small secondary" @click="handleCopySelectedDigest">
            {{ copiedSelectedDigest ? '已复制选中清单' : '复制选中清单' }}
          </button>
          <button type="button" class="button small secondary" @click="handleDownloadSelectedMarkdownDigest">
            导出选中 .md
          </button>
          <button type="button" class="button small secondary" @click="handleCopySelectedArxivIds">
            {{ copiedSelectedIds ? '已复制 IDs' : '复制选中 IDs' }}
          </button>
          <button type="button" class="button small secondary" @click="handleCopySelectedBibtex">
            {{ copiedSelectedBibtex ? '已复制 BibTeX' : '复制选中 BibTeX' }}
          </button>
          <button type="button" class="button small secondary" @click="handleExportSelectedBibtex">
            导出选中 .bib
          </button>
          <button type="button" class="button small secondary" @click="handleExportSelectedRis">
            导出选中 .ris
          </button>
          <button type="button" class="button small secondary" @click="handleCopySelectedLatexEu">
            {{ copiedSelectedLatex ? '已复制 LaTeX' : '复制选中 LaTeX' }}
          </button>
          <button type="button" class="button small secondary" @click="handleExportSelectedLatexEu">
            导出选中 .tex
          </button>
          <button
            type="button"
            class="button small secondary danger-quiet"
            :disabled="batchDismissing"
            @click="handleBatchDismissSelected"
          >
            {{ batchDismissing ? '屏蔽中…' : `批量屏蔽 (${selectedPapers.length})` }}
          </button>
          <button type="button" class="clear-tag-filter-btn" @click="clearSelectedPapers">
            清空勾选
          </button>
        </template>
        <span v-else class="selection-hint">勾选单篇或多篇论文，可批量分享至课题组、导出精选 BibTeX / 清单或批量屏蔽</span>
      </div>

      <section class="discovery-list">
        <article v-for="paper in filteredItems" :key="paper.arxiv_id" class="discovery-paper-card" :class="{ 'is-selected': selectedIdSet.has(paper.arxiv_id) }">
        <div class="discovery-paper-meta">
          <div class="discovery-meta-left">
            <label class="paper-select-checkbox" :title="selectedIdSet.has(paper.arxiv_id) ? '取消勾选此论文' : '勾选此论文用于批量导出或屏蔽'">
              <input
                type="checkbox"
                :checked="selectedIdSet.has(paper.arxiv_id)"
                :aria-label="`勾选论文 ${paper.arxiv_id}`"
                @change="toggleSelectPaper(paper.arxiv_id)"
              />
            </label>
            <span class="score-badge" :class="scoreTier(paper.match_score)" :title="`方向与关键词综合匹配度 ${paper.match_score}%`">
              匹配 {{ paper.match_score }}%
            </span>
            <span class="meta-category">{{ paper.primary_category || 'arXiv' }}</span>
            <button
              type="button"
              class="meta-id meta-id-btn"
              :class="{ copied: copiedArxivId === paper.arxiv_id }"
              :title="`点击复制 arXiv 编号 ${paper.arxiv_id}`"
              :aria-label="`复制 arXiv 编号 ${paper.arxiv_id}`"
              @click="handleCopyArxivId(paper.arxiv_id)"
            >
              {{ copiedArxivId === paper.arxiv_id ? `已复制 ${paper.arxiv_id}` : `arXiv:${paper.arxiv_id}` }}
            </button>
            <span v-if="paper.published_date" class="meta-date">{{ paper.published_date }}</span>
            <span v-if="paper.already_in_feed" class="badge cyan">组内已收录</span>
          </div>
          <button
            type="button"
            class="dismiss-btn"
            title="不感兴趣，不再推荐这篇论文"
            :disabled="dismissingId === paper.arxiv_id"
            @click="handleDismiss(paper)"
          >
            <AppIcon name="close" :size="14" />
            <span>不感兴趣</span>
          </button>
        </div>

        <h3 class="discovery-paper-title">
          <a :href="resolveDiscoverySourceUrl(paper)" target="_blank" rel="noopener noreferrer" v-html="renderHighlightedText(paper.title, paper)"></a>
        </h3>

        <p v-if="paper.authors?.length" class="discovery-authors">
          {{ formatAuthors(paper.authors) }}
        </p>

        <div v-if="paper.matched_directions?.length || paper.matched_keywords?.length" class="match-reason-row">
          <button
            v-for="dir in paper.matched_directions"
            :key="`d-${dir}`"
            type="button"
            class="reason-chip direction interactive"
            :class="{ active: isTagFilterActive({ kind: 'direction', value: dir }) }"
            :aria-pressed="isTagFilterActive({ kind: 'direction', value: dir })"
            :title="`按「${dir}」筛选推荐结果`"
            @click="toggleTagFilter({ key: `d-label-${dir}`, kind: 'direction', value: dir, label: dir })"
          >
            {{ dir }}
          </button>
          <button
            v-for="kw in paper.matched_keywords"
            :key="`k-${kw}`"
            type="button"
            class="reason-chip keyword interactive"
            :class="{ active: isTagFilterActive({ kind: 'keyword', value: kw }) }"
            :aria-pressed="isTagFilterActive({ kind: 'keyword', value: kw })"
            :title="`按关键词「${kw}」筛选推荐结果`"
            @click="toggleTagFilter({ key: `k-${kw}`, kind: 'keyword', value: kw, label: `#${kw}` })"
          >
            #{{ kw }}
          </button>
        </div>

        <p
          v-if="paper.abstract"
          class="discovery-abstract"
          :class="{ collapsed: !expandedAbstracts[paper.arxiv_id] }"
          v-html="renderHighlightedText(paper.abstract, paper)"
        ></p>

        <div class="discovery-card-actions">
          <button
            v-if="paper.abstract && paper.abstract.length > 220"
            type="button"
            class="action-link-btn"
            @click="toggleAbstract(paper.arxiv_id)"
          >
            {{ expandedAbstracts[paper.arxiv_id] ? '收起摘要' : '展开摘要' }}
          </button>
          <div class="discovery-card-cta">
            <a
              class="button small secondary"
              :href="resolveDiscoverySourceUrl(paper)"
              target="_blank"
              rel="noopener noreferrer"
            >
              arXiv 原文
            </a>
            <a
              class="button small secondary"
              :href="resolveDiscoveryPdfUrl(paper)"
              target="_blank"
              rel="noopener noreferrer"
            >
              PDF
            </a>
            <a
              v-if="buildArxivHtmlUrl(paper.arxiv_id)"
              class="button small secondary"
              :href="buildArxivHtmlUrl(paper.arxiv_id)"
              target="_blank"
              rel="noopener noreferrer"
              title="在 arXiv HTML 网页版阅读公式与全文（支持移动端自适应）"
            >
              HTML
            </a>
            <a
              v-if="buildAlphaXivUrl(paper.arxiv_id)"
              class="button small secondary"
              :href="buildAlphaXivUrl(paper.arxiv_id)"
              target="_blank"
              rel="noopener noreferrer"
              title="在 alphaXiv 打开该论文的 AI 解读与社区讨论页"
            >
              alphaXiv
            </a>
            <a
              v-if="buildInspireSearchUrl(paper.arxiv_id)"
              class="button small secondary"
              :href="buildInspireSearchUrl(paper.arxiv_id)"
              target="_blank"
              rel="noopener noreferrer"
              title="在 INSPIRE-HEP 检索该论文的引用数与期刊信息"
            >
              INSPIRE
            </a>
            <button
              type="button"
              class="button small secondary"
              :class="{ 'is-reading-saved': isPaperSaved(paper.arxiv_id) }"
              :aria-pressed="isPaperSaved(paper.arxiv_id)"
              title="标记为稍后精读（本地持久化保存，可快速筛选）"
              @click="toggleSavePaper(paper)"
            >
              {{ isPaperSaved(paper.arxiv_id) ? '已收藏精读' : '稍后精读' }}
            </button>
            <button type="button" class="button small secondary" @click="handleCopyBibtex(paper)">
              {{ copiedBibtexId === paper.arxiv_id ? '已复制 BibTeX' : '复制 BibTeX' }}
            </button>
            <button type="button" class="button small secondary" @click="handleCopyRis(paper)">
              {{ copiedRisId === paper.arxiv_id ? '已复制 RIS' : '复制 RIS' }}
            </button>
            <button type="button" class="button small secondary" @click="handleCopyLatexEu(paper)">
              {{ copiedLatexId === paper.arxiv_id ? '已复制 LaTeX' : '复制 LaTeX' }}
            </button>
            <button
              type="button"
              class="button small secondary"
              :class="{ 'is-zotero-pushed': isZoteroPushed(paper) }"
              @click="$emit('push-zotero', paper)"
            >
              {{ isZoteroPushed(paper) ? '已存 Zotero' : '存入 Zotero' }}
            </button>
            <button type="button" class="button small secondary" @click="$emit('discuss-paper', paper)">
              AI 伴读
            </button>
            <button type="button" class="button small primary" @click="$emit('share-paper', paper)">
              {{ paper.already_in_feed ? '再次分享到组内' : '推荐给课题组' }}
            </button>
          </div>
        </div>
      </article>
      </section>
      </template>
    </template>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { arxivApi } from '../api/client'
import { notify } from '../composables/feedback'
import { renderLatex } from '../utils/latex'
import {
  ARXIV_COMMON_CATEGORIES,
  ARXIV_DIRECTION_PRESETS,
  DEFAULT_ARXIV_INTERESTS,
  buildArxivBibtex,
  buildArxivBibtexCollection,
  buildArxivLatexEu,
  buildArxivLatexEuCollection,
  buildInspireSearchUrl,
  buildAlphaXivUrl,
  buildArxivHtmlUrl,
  buildArxivIdsList,
  buildArxivRis,
  buildArxivRisCollection,
  loadSavedDiscoveryIds,
  toggleSavedDiscoveryId,
  batchSaveDiscoveryIds,
  batchRemoveSavedDiscoveryIds,
  clearSavedDiscoveryIds,
  buildArxivMarkdownDigest,
  matchesDiscoveryTagFilter,
  isWithinRecencyWindow,
  highlightMatchedTermsHtml,
  serializeArxivInterestsProfile,
  parseArxivInterestsProfile,
} from '../utils/arxivDiscoveryPresets'
import { DEMO_FROZEN_TIME_MS } from '../utils/schedule'
import AppIcon from './AppIcon.vue'
import LoadingState from './LoadingState.vue'

const props = defineProps({
  pushedZoteroKeys: {
    type: Object,
    default: () => new Set(),
  },
})

const emit = defineEmits(['share-paper', 'batch-share-papers', 'discuss-paper', 'push-zotero'])

function isZoteroPushed(paper) {
  if (!paper || !props.pushedZoteroKeys || typeof props.pushedZoteroKeys.has !== 'function') return false
  return props.pushedZoteroKeys.has(String(paper.arxiv_id || paper.doi || paper.id || ''))
}

const presets = ref([...ARXIV_DIRECTION_PRESETS])
const commonCategories = ref([...ARXIV_COMMON_CATEGORIES])
const preferences = ref({
  directions: ['dark_matter', 'collider_higgs'],
  categories: ['hep-ph', 'hep-ex', 'astro-ph.CO'],
  keywords: [],
  exclude_keywords: [],
  max_results: 15,
  configured: false,
  updated_at: null,
})

const draft = reactive({
  directions: ['dark_matter', 'collider_higgs'],
  categories: ['hep-ph', 'hep-ex', 'astro-ph.CO'],
  keywords: [],
  exclude_keywords: [],
  max_results: 15,
})

const items = ref([])
const loading = ref(false)
const saving = ref(false)
const loadError = ref('')
const configError = ref('')
const notice = ref('')
const source = ref('')
const cached = ref(false)
const fetchedAt = ref('')
const dismissedCount = ref(0)
const dismissingId = ref('')
const resettingDismissed = ref(false)
const lastDismissed = ref(null)
const undoingDismiss = ref(false)
let undoDismissTimer = null
const showConfig = ref(false)
const keywordInput = ref('')
const excludeInput = ref('')
const importProfileInputRef = ref(null)
const expandedAbstracts = ref({})
const RECENCY_OPTIONS = [
  { days: 0, label: '全部时间' },
  { days: 7, label: '近 7 天' },
  { days: 30, label: '近 30 天' },
]
const SCORE_THRESHOLD_OPTIONS = [
  { minScore: 0, label: '全部匹配' },
  { minScore: 35, label: '≥35%' },
  { minScore: 55, label: '≥55%' },
  { minScore: 75, label: '≥75%' },
]

const resultSearch = ref('')
const sortBy = ref('score')
const recencyDays = ref(0)
const minScoreFilter = ref(0)
const selectedCategoryFilter = ref('')
const hideInFeed = ref(false)
const savedOnlyFilter = ref(false)
const savedPaperIds = ref(loadSavedDiscoveryIds())
const activeTagFilter = ref(null)
const resultSearchInputRef = ref(null)
const copiedArxivId = ref('')
let copiedArxivIdTimer = null
const copiedBibtexId = ref('')
const copiedLatexId = ref('')
let copiedLatexTimer = null
let copiedBibtexTimer = null
const copiedRisId = ref('')
let copiedRisTimer = null
const copiedDigest = ref(false)
let copiedDigestTimer = null
const selectedIds = ref([])
const batchDismissing = ref(false)
const copiedSelectedDigest = ref(false)
let copiedSelectedDigestTimer = null
const copiedSelectedIds = ref(false)
let copiedSelectedIdsTimer = null
const copiedSelectedBibtex = ref(false)
let copiedSelectedBibtexTimer = null
const copiedSelectedLatex = ref(false)
let copiedSelectedLatexTimer = null
const copiedSavedDigest = ref(false)
let copiedSavedDigestTimer = null
const copiedSavedIds = ref(false)
let copiedSavedIdsTimer = null

let discoveryRequestId = 0

function syncDraftFromPreferences(prefs) {
  draft.directions = [...(prefs?.directions || [])]
  draft.categories = [...(prefs?.categories || [])]
  draft.keywords = [...(prefs?.keywords || [])]
  draft.exclude_keywords = [...(prefs?.exclude_keywords || [])]
  draft.max_results = Number(prefs?.max_results) || 15
}

function handleCancelConfig() {
  syncDraftFromPreferences(preferences.value)
  keywordInput.value = ''
  excludeInput.value = ''
  configError.value = ''
  showConfig.value = false
}

function toggleConfigPanel() {
  if (showConfig.value) {
    handleCancelConfig()
  } else {
    syncDraftFromPreferences(preferences.value)
    configError.value = ''
    showConfig.value = true
  }
}

function handleResetDefaultDirections() {
  syncDraftFromPreferences(DEFAULT_ARXIV_INTERESTS)
  keywordInput.value = ''
  excludeInput.value = ''
  configError.value = ''
}

function safeDiscoveryHttpUrl(url) {
  if (typeof url !== 'string') return ''
  const trimmed = url.trim()
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return ''
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : ''
  } catch {
    return ''
  }
}

function resolveDiscoverySourceUrl(paper) {
  const safe = safeDiscoveryHttpUrl(paper?.source_url)
  if (safe) return safe
  return paper?.arxiv_id ? `https://arxiv.org/abs/${encodeURIComponent(paper.arxiv_id)}` : ''
}

function resolveDiscoveryPdfUrl(paper) {
  const safe = safeDiscoveryHttpUrl(paper?.pdf_url)
  if (safe) return safe
  return paper?.arxiv_id ? `https://arxiv.org/pdf/${encodeURIComponent(paper.arxiv_id)}.pdf` : ''
}

function renderHighlightedText(text, paper) {
  const rendered = renderLatex(text || '')
  const terms = [
    ...(Array.isArray(paper?.matched_keywords) ? paper.matched_keywords : []),
  ]
  const q = String(resultSearch.value || '').trim()
  if (q.length >= 2) terms.push(q)
  return highlightMatchedTermsHtml(rendered, terms)
}

function handleExportInterestsProfile() {
  const payload = serializeArxivInterestsProfile(draft)
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'buaa-hep-arxiv-interests.json'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  notify('已导出当前研究方向配置 JSON', 'success')
}

function triggerImportInterestsProfile() {
  importProfileInputRef.value?.click()
}

async function handleImportInterestsProfile(event) {
  const file = event?.target?.files?.[0]
  if (!file) return
  try {
    if (file.size > 128 * 1024) {
      configError.value = '配置文件过大（需不超过 128 KB）。'
      return
    }
    const text = await file.text()
    const result = parseArxivInterestsProfile(text)
    if (!result.ok) {
      configError.value = result.error
      return
    }
    syncDraftFromPreferences(result.profile)
    keywordInput.value = ''
    excludeInput.value = ''
    configError.value = ''
    notify('已导入研究方向配置，点击「保存方向并生成推荐」生效', 'success')
  } catch {
    configError.value = '读取配置文件失败，请检查文件权限或格式。'
  } finally {
    if (event?.target) event.target.value = ''
  }
}

function isTagFilterActive(tag) {
  if (!activeTagFilter.value || !tag) return false
  return activeTagFilter.value.kind === tag.kind
    && String(activeTagFilter.value.value || '').toLowerCase() === String(tag.value || '').toLowerCase()
}

function toggleTagFilter(tag) {
  if (!tag || !tag.kind || !tag.value) return
  if (isTagFilterActive(tag)) {
    activeTagFilter.value = null
  } else {
    activeTagFilter.value = { key: tag.key, kind: tag.kind, value: tag.value, label: tag.label }
  }
}

const availableCategoryOptions = computed(() => {
  const counts = new Map()
  for (const paper of items.value) {
    const cat = String(paper?.primary_category || '').trim()
    if (!cat) continue
    counts.set(cat, (counts.get(cat) || 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => (b.count - a.count) || a.category.localeCompare(b.category))
})

function toggleCategoryFilter(category) {
  if (!category) return
  selectedCategoryFilter.value = selectedCategoryFilter.value === category ? '' : category
}

function normalizeCardArxivId(raw) {
  return String(raw || '').trim().replace(/^arxiv:/i, '').replace(/v\d+$/i, '')
}

const savedPaperIdSet = computed(() => new Set(savedPaperIds.value))

const savedInItemsCount = computed(() => {
  const set = savedPaperIdSet.value
  if (!set.size) return 0
  return items.value.filter((paper) => set.has(normalizeCardArxivId(paper?.arxiv_id))).length
})

function isPaperSaved(arxivId) {
  const norm = normalizeCardArxivId(arxivId)
  return Boolean(norm && savedPaperIdSet.value.has(norm))
}

function toggleSavePaper(paper) {
  const res = toggleSavedDiscoveryId(savedPaperIds.value, paper?.arxiv_id)
  savedPaperIds.value = res.ids
  if (!res.saved && savedOnlyFilter.value && savedInItemsCount.value === 0) {
    savedOnlyFilter.value = false
  }
  notify(res.saved ? `已加入稍后精读清单（arXiv:${paper?.arxiv_id || ''}）` : `已移出稍后精读清单（arXiv:${paper?.arxiv_id || ''}）`)
}

function handleBatchSaveSelected() {
  const list = selectedPapers.value
  if (!list.length) return
  const res = batchSaveDiscoveryIds(savedPaperIds.value, list.map((p) => p?.arxiv_id))
  savedPaperIds.value = res.ids
  notify(
    res.addedCount > 0
      ? `已将 ${res.addedCount} 篇论文加入稍后精读清单`
      : '所选论文均已在稍后精读清单中',
    res.addedCount > 0 ? 'success' : 'info',
  )
}

const selectedSavedCount = computed(() => {
  const set = savedPaperIdSet.value
  if (!set.size) return 0
  return selectedPapers.value.filter((p) => set.has(normalizeCardArxivId(p?.arxiv_id))).length
})

function handleBatchUnsaveSelected() {
  const list = selectedPapers.value
  if (!list.length) return
  const res = batchRemoveSavedDiscoveryIds(savedPaperIds.value, list.map((p) => p?.arxiv_id))
  savedPaperIds.value = res.ids
  if (savedOnlyFilter.value && savedInItemsCount.value === 0) {
    savedOnlyFilter.value = false
  }
  notify(
    res.removedCount > 0
      ? `已将 ${res.removedCount} 篇论文移出稍后精读清单`
      : '所选论文均不在稍后精读清单中',
    res.removedCount > 0 ? 'info' : 'info',
  )
}

function handleExportSavedBibtex() {
  const list = filteredItems.value.filter((paper) => isPaperSaved(paper?.arxiv_id))
  if (!list.length) return
  const content = buildArxivBibtexCollection(list)
  if (!content) return
  const dateTag = new Date().toISOString().slice(0, 10)
  const blob = new Blob([content], { type: 'application/x-bibtex;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = `arxiv-reading-list-${dateTag}.bib`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    notify(`已导出 ${list.length} 篇稍后精读论文的 BibTeX 文件`, 'success')
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

function handleExportSavedRis() {
  const list = filteredItems.value.filter((paper) => isPaperSaved(paper?.arxiv_id))
  if (!list.length) return
  const content = buildArxivRisCollection(list)
  if (!content) return
  const dateTag = new Date().toISOString().slice(0, 10)
  triggerTextDownload(content, `arxiv-reading-list-${dateTag}.ris`, 'application/x-research-info-systems;charset=utf-8')
  notify(`已导出 ${list.length} 篇稍后精读论文的 RIS 引文`, 'success')
}

async function handleCopySavedDigest() {
  const list = filteredItems.value.filter((paper) => isPaperSaved(paper?.arxiv_id))
  if (!list.length) return
  const digest = buildArxivMarkdownDigest(list, {
    heading: `稍后精读清单（${list.length} 篇）`,
  })
  if (!digest) return
  try {
    await copyPlainText(digest)
    copiedSavedDigest.value = true
    if (copiedSavedDigestTimer) clearTimeout(copiedSavedDigestTimer)
    copiedSavedDigestTimer = setTimeout(() => {
      copiedSavedDigest.value = false
      copiedSavedDigestTimer = null
    }, 2000)
    notify(`已复制 ${list.length} 篇稍后精读论文的 Markdown 清单`, 'success')
  } catch {
    notify('复制精读清单失败，请检查浏览器剪贴板权限', 'error')
  }
}

function handleDownloadSavedDigest() {
  const list = filteredItems.value.filter((paper) => isPaperSaved(paper?.arxiv_id))
  if (!list.length) return
  const digest = buildArxivMarkdownDigest(list, {
    heading: `稍后精读清单（${list.length} 篇）`,
  })
  if (!digest) return
  const dateTag = new Date().toISOString().slice(0, 10)
  triggerTextDownload(digest, `arxiv-reading-list-${dateTag}.md`, 'text/markdown;charset=utf-8')
  notify(`已下载 ${list.length} 篇稍后精读论文的 Markdown 清单`, 'success')
}

async function handleCopySavedIds() {
  const list = filteredItems.value.filter((paper) => isPaperSaved(paper?.arxiv_id))
  if (!list.length) return
  const idsText = buildArxivIdsList(list)
  if (!idsText) return
  try {
    await copyPlainText(idsText)
    copiedSavedIds.value = true
    if (copiedSavedIdsTimer) clearTimeout(copiedSavedIdsTimer)
    copiedSavedIdsTimer = setTimeout(() => {
      copiedSavedIds.value = false
      copiedSavedIdsTimer = null
    }, 2000)
    notify(`已复制 ${idsText.split('\n').length} 条稍后精读 arXiv 编号`, 'success')
  } catch {
    notify('复制精读编号失败，请检查浏览器剪贴板权限', 'error')
  }
}

function handleClearSavedReadingList() {
  savedPaperIds.value = clearSavedDiscoveryIds()
  savedOnlyFilter.value = false
  notify('已清空本地稍后精读清单', 'info')
}

function resetResultFilters() {
  resultSearch.value = ''
  recencyDays.value = 0
  minScoreFilter.value = 0
  selectedCategoryFilter.value = ''
  hideInFeed.value = false
  savedOnlyFilter.value = false
  activeTagFilter.value = null
}

const recencyReferenceMs = computed(() => {
  if (source.value === 'demo') return DEMO_FROZEN_TIME_MS
  const parsed = fetchedAt.value ? Date.parse(fetchedAt.value) : Number.NaN
  return Number.isFinite(parsed) ? parsed : Date.now()
})

const filteredItems = computed(() => {
  const q = resultSearch.value.trim().toLowerCase()
  const refMs = recencyReferenceMs.value
  const list = items.value.filter((paper) => {
    if (hideInFeed.value && paper.already_in_feed) return false
    if (savedOnlyFilter.value && !isPaperSaved(paper.arxiv_id)) return false
    if (selectedCategoryFilter.value && String(paper.primary_category || '').trim() !== selectedCategoryFilter.value) {
      return false
    }
    if (minScoreFilter.value > 0 && (Number(paper.match_score) || 0) < minScoreFilter.value) {
      return false
    }
    if (recencyDays.value > 0 && !isWithinRecencyWindow(paper.published_date, recencyDays.value, refMs)) {
      return false
    }
    if (activeTagFilter.value && !matchesDiscoveryTagFilter(paper, activeTagFilter.value)) {
      return false
    }
    if (!q) return true
    const haystack = [
      paper.title,
      paper.abstract,
      paper.arxiv_id,
      paper.primary_category,
      ...(paper.authors || []),
      ...(paper.matched_directions || []),
      ...(paper.matched_keywords || []),
    ].join(' ').toLowerCase()
    return haystack.includes(q)
  })
  return [...list].sort((a, b) => {
    if (sortBy.value === 'date') {
      const dateCmp = String(b.published_date || '').localeCompare(String(a.published_date || ''))
      if (dateCmp !== 0) return dateCmp
      return (b.match_score || 0) - (a.match_score || 0)
    }
    if ((b.match_score || 0) !== (a.match_score || 0)) {
      return (b.match_score || 0) - (a.match_score || 0)
    }
    return String(b.published_date || '').localeCompare(String(a.published_date || ''))
  })
})

async function handleCopyBibtex(paper) {
  const bibtex = buildArxivBibtex(paper)
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(bibtex)
    } else {
      const ta = document.createElement('textarea')
      ta.value = bibtex
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    copiedBibtexId.value = paper.arxiv_id
    if (copiedBibtexTimer) clearTimeout(copiedBibtexTimer)
    copiedBibtexTimer = setTimeout(() => {
      copiedBibtexId.value = ''
    }, 2200)
    notify(`已复制 arXiv:${paper.arxiv_id} 的 BibTeX 引用`)
  } catch {
    notify('复制 BibTeX 失败，请检查浏览器剪贴板权限', 'error')
  }
}

async function handleCopyRis(paper) {
  const ris = buildArxivRis(paper)
  if (!ris) return
  try {
    await copyPlainText(ris)
    copiedRisId.value = paper.arxiv_id
    if (copiedRisTimer) clearTimeout(copiedRisTimer)
    copiedRisTimer = setTimeout(() => {
      copiedRisId.value = ''
    }, 2200)
    notify(`已复制 arXiv:${paper.arxiv_id} 的 RIS 引用`)
  } catch {
    notify('复制 RIS 失败，请检查浏览器剪贴板权限', 'error')
  }
}

async function handleCopyLatexEu(paper) {
  const tex = buildArxivLatexEu(paper)
  if (!tex) return
  try {
    await copyPlainText(tex)
    copiedLatexId.value = paper.arxiv_id
    if (copiedLatexTimer) clearTimeout(copiedLatexTimer)
    copiedLatexTimer = setTimeout(() => {
      copiedLatexId.value = ''
      copiedLatexTimer = null
    }, 2200)
    notify(`已复制 arXiv:${paper.arxiv_id} 的 INSPIRE-HEP LaTeX (EU) 引用`)
  } catch {
    notify('复制 LaTeX 失败，请检查浏览器剪贴板权限', 'error')
  }
}

async function copyPlainText(text) {
  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  document.execCommand('copy')
  document.body.removeChild(ta)
}

function triggerTextDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function handleCopyArxivId(arxivId) {
  const cleanId = String(arxivId || '').trim()
  if (!cleanId) return
  try {
    await copyPlainText(cleanId)
    copiedArxivId.value = cleanId
    if (copiedArxivIdTimer) clearTimeout(copiedArxivIdTimer)
    copiedArxivIdTimer = setTimeout(() => {
      copiedArxivId.value = ''
      copiedArxivIdTimer = null
    }, 2000)
    notify(`已复制 arXiv 编号 ${cleanId}`)
  } catch {
    notify('复制 arXiv 编号失败，请检查浏览器剪贴板权限', 'error')
  }
}

async function handleCopyMarkdownDigest() {
  const list = filteredItems.value
  if (!list.length) return
  const markdown = buildArxivMarkdownDigest(list)
  if (!markdown) return
  try {
    await copyPlainText(markdown)
    copiedDigest.value = true
    if (copiedDigestTimer) clearTimeout(copiedDigestTimer)
    copiedDigestTimer = setTimeout(() => {
      copiedDigest.value = false
    }, 2200)
    notify(`已复制 ${list.length} 篇推荐论文的 Markdown 阅读清单`)
  } catch {
    notify('复制 Markdown 清单失败，请检查浏览器剪贴板权限', 'error')
  }
}

function handleDownloadMarkdownDigest() {
  const list = filteredItems.value
  if (!list.length) return
  const markdown = buildArxivMarkdownDigest(list)
  if (!markdown) return
  const dateStamp = new Date().toISOString().slice(0, 10)
  triggerTextDownload(markdown, `buaa-hep-arxiv-digest-${dateStamp}.md`, 'text/markdown;charset=utf-8')
  notify(`已下载 ${list.length} 篇推荐论文的 Markdown 阅读清单`)
}

function handleSearchInputEscape() {
  if (resultSearch.value) {
    resultSearch.value = ''
  } else {
    resultSearchInputRef.value?.blur?.()
  }
}

function handleDiscoveryKeydown(event) {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
  const target = event.target
  const tagName = target?.tagName?.toLowerCase?.() || ''
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select' || target?.isContentEditable) return
  if (!resultSearchInputRef.value) return
  event.preventDefault()
  resultSearchInputRef.value.focus()
}

const selectedIdSet = computed(() => new Set(selectedIds.value))

const selectedPapers = computed(() => {
  const idSet = selectedIdSet.value
  if (!idSet.size) return []
  return filteredItems.value.filter((paper) => idSet.has(paper.arxiv_id))
})

const allFilteredSelected = computed(() => {
  if (!filteredItems.value.length) return false
  const idSet = selectedIdSet.value
  return filteredItems.value.every((paper) => idSet.has(paper.arxiv_id))
})

function toggleSelectPaper(arxivId) {
  if (!arxivId) return
  if (selectedIdSet.value.has(arxivId)) {
    selectedIds.value = selectedIds.value.filter((id) => id !== arxivId)
  } else {
    selectedIds.value = [...selectedIds.value, arxivId]
  }
}

function toggleSelectAllFiltered() {
  if (allFilteredSelected.value) {
    const visibleSet = new Set(filteredItems.value.map((p) => p.arxiv_id))
    selectedIds.value = selectedIds.value.filter((id) => !visibleSet.has(id))
  } else {
    const merged = new Set(selectedIds.value)
    for (const paper of filteredItems.value) {
      if (paper?.arxiv_id) merged.add(paper.arxiv_id)
    }
    selectedIds.value = Array.from(merged)
  }
}

function clearSelectedPapers() {
  selectedIds.value = []
}

function pruneSelectionToItems() {
  const valid = new Set(items.value.map((p) => p.arxiv_id))
  selectedIds.value = selectedIds.value.filter((id) => valid.has(id))
}

function handleBatchShareSelected() {
  const list = selectedPapers.value
  if (!list.length) return
  emit('batch-share-papers', list.map((p) => ({ ...p })))
  clearSelectedPapers()
}

async function handleCopySelectedDigest() {
  const list = selectedPapers.value
  if (!list.length) return
  const digest = buildArxivMarkdownDigest(list)
  if (!digest) return
  try {
    await copyPlainText(digest)
    copiedSelectedDigest.value = true
    if (copiedSelectedDigestTimer) clearTimeout(copiedSelectedDigestTimer)
    copiedSelectedDigestTimer = setTimeout(() => {
      copiedSelectedDigest.value = false
      copiedSelectedDigestTimer = null
    }, 2000)
    notify(`已复制选中的 ${list.length} 篇文献 Markdown 清单`, 'success')
  } catch {
    notify('复制失败，请检查浏览器剪贴板权限', 'error')
  }
}

function handleDownloadSelectedMarkdownDigest() {
  const list = selectedPapers.value
  if (!list.length) return
  const digest = buildArxivMarkdownDigest(list)
  if (!digest) return
  triggerTextDownload(digest, `arxiv-selected-${list.length}.md`, 'text/markdown;charset=utf-8')
  notify(`已导出选中的 ${list.length} 篇文献 Markdown 清单`, 'success')
}

async function handleCopySelectedArxivIds() {
  const list = selectedPapers.value
  if (!list.length) return
  const idsText = buildArxivIdsList(list)
  if (!idsText) return
  try {
    await copyPlainText(idsText)
    copiedSelectedIds.value = true
    if (copiedSelectedIdsTimer) clearTimeout(copiedSelectedIdsTimer)
    copiedSelectedIdsTimer = setTimeout(() => {
      copiedSelectedIds.value = false
      copiedSelectedIdsTimer = null
    }, 2000)
    notify(`已复制 ${idsText.split('\n').length} 条 arXiv 编号`, 'success')
  } catch {
    notify('复制失败，请检查浏览器剪贴板权限', 'error')
  }
}

async function handleCopySelectedBibtex() {
  const list = selectedPapers.value
  if (!list.length) return
  const content = buildArxivBibtexCollection(list)
  if (!content) return
  try {
    await copyPlainText(content)
    copiedSelectedBibtex.value = true
    if (copiedSelectedBibtexTimer) clearTimeout(copiedSelectedBibtexTimer)
    copiedSelectedBibtexTimer = setTimeout(() => {
      copiedSelectedBibtex.value = false
      copiedSelectedBibtexTimer = null
    }, 2000)
    notify(`已复制选中的 ${list.length} 篇 BibTeX 引用`, 'success')
  } catch {
    notify('复制失败，请检查浏览器剪贴板权限', 'error')
  }
}

function handleExportSelectedBibtex() {
  const list = selectedPapers.value
  if (!list.length) return
  const content = buildArxivBibtexCollection(list)
  if (!content) return
  const blob = new Blob([content], { type: 'application/x-bibtex;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `arxiv-selected-${list.length}.bib`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  notify(`已导出选中的 ${list.length} 篇 BibTeX`, 'success')
}

function handleExportSelectedRis() {
  const list = selectedPapers.value
  if (!list.length) return
  const content = buildArxivRisCollection(list)
  if (!content) return
  triggerTextDownload(content, `arxiv-selected-${list.length}.ris`, 'application/x-research-info-systems;charset=utf-8')
  notify(`已导出选中的 ${list.length} 篇 RIS 引文`, 'success')
}

async function handleCopySelectedLatexEu() {
  const list = selectedPapers.value
  if (!list.length) return
  const content = buildArxivLatexEuCollection(list)
  if (!content) return
  try {
    await copyPlainText(content)
    copiedSelectedLatex.value = true
    if (copiedSelectedLatexTimer) clearTimeout(copiedSelectedLatexTimer)
    copiedSelectedLatexTimer = setTimeout(() => {
      copiedSelectedLatex.value = false
      copiedSelectedLatexTimer = null
    }, 2000)
    notify(`已复制选中的 ${list.length} 篇 INSPIRE-HEP LaTeX (EU) 引用`, 'success')
  } catch {
    notify('复制失败，请检查浏览器剪贴板权限', 'error')
  }
}

function handleExportSelectedLatexEu() {
  const list = selectedPapers.value
  if (!list.length) return
  const content = buildArxivLatexEuCollection(list)
  if (!content) return
  triggerTextDownload(content, `arxiv-selected-${list.length}-inspire-eu.tex`, 'application/x-tex;charset=utf-8')
  notify(`已导出选中的 ${list.length} 篇 INSPIRE-HEP LaTeX (EU) 参考文献`, 'success')
}

function handleExportAllRis() {
  const list = filteredItems.value
  if (!list.length) return
  const content = buildArxivRisCollection(list)
  if (!content) return
  triggerTextDownload(content, `arxiv-recommendations-${list.length}.ris`, 'application/x-research-info-systems;charset=utf-8')
  notify(`已导出 ${list.length} 篇推荐文献 RIS 引文`, 'success')
}

async function handleBatchDismissSelected() {
  const targets = selectedPapers.value.map((p) => p.arxiv_id).filter(Boolean)
  if (!targets.length || batchDismissing.value) return
  batchDismissing.value = true
  try {
    const results = await Promise.allSettled(targets.map((id) => arxivApi.dismissDiscovery(id)))
    const succeeded = new Set()
    results.forEach((res, idx) => {
      if (res.status === 'fulfilled') succeeded.add(targets[idx])
    })
    if (succeeded.size) {
      items.value = items.value.filter((item) => !succeeded.has(item.arxiv_id))
      selectedIds.value = selectedIds.value.filter((id) => !succeeded.has(id))
      dismissedCount.value += succeeded.size
      clearUndoDismissBanner()
    }
    const failedCount = targets.length - succeeded.size
    if (failedCount === 0) {
      notify(`已批量屏蔽 ${succeeded.size} 篇论文`, 'success')
    } else if (succeeded.size > 0) {
      notify(`已屏蔽 ${succeeded.size} 篇，另有 ${failedCount} 篇屏蔽失败`, 'warning')
    } else {
      notify('批量屏蔽失败，请稍后重试', 'error')
    }
  } finally {
    batchDismissing.value = false
  }
}

function handleExportAllBibtex() {
  const list = filteredItems.value
  if (!list.length) return
  const content = buildArxivBibtexCollection(list)
  if (!content) return
  const dateTag = new Date().toISOString().slice(0, 10)
  const blob = new Blob([content], { type: 'application/x-bibtex;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = `arxiv-recommendations-${dateTag}.bib`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    notify(`已导出 ${list.length} 篇推荐论文的 BibTeX 文件`)
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

const canSaveInterests = computed(() => {
  return draft.directions.length > 0 || draft.categories.length > 0 || draft.keywords.length > 0
})

const activeSummaryTags = computed(() => {
  const tags = []
  const presetMap = new Map(presets.value.map((p) => [p.id, p]))
  for (const dirId of preferences.value.directions || []) {
    const p = presetMap.get(dirId)
    if (p) tags.push({ key: `d-${dirId}`, label: p.label, value: p.label, kind: 'direction' })
  }
  for (const cat of (preferences.value.categories || []).slice(0, 5)) {
    tags.push({ key: `c-${cat}`, label: cat, value: cat, kind: 'category' })
  }
  for (const kw of (preferences.value.keywords || []).slice(0, 5)) {
    tags.push({ key: `k-${kw}`, label: `#${kw}`, value: kw, kind: 'keyword' })
  }
  return tags
})

const activeSummaryTagsWithCounts = computed(() => {
  const list = items.value
  return activeSummaryTags.value.map((tag) => ({
    ...tag,
    count: list.reduce((acc, paper) => acc + (matchesDiscoveryTagFilter(paper, tag) ? 1 : 0), 0),
  }))
})

const sourceLabel = computed(() => {
  if (source.value === 'demo') return 'Demo 智能匹配演示'
  if (source.value === 'arxiv-rss') return 'arXiv 每日 RSS'
  if (source.value === 'arxiv-api') return 'arXiv 实时检索'
  if (source.value === 'cache' || cached.value) return 'arXiv 缓存加速'
  return ''
})

const fetchedTimeLabel = computed(() => {
  if (!fetchedAt.value) return ''
  const d = new Date(fetchedAt.value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
})

function toggleDirection(preset) {
  const idx = draft.directions.indexOf(preset.id)
  if (idx >= 0) {
    draft.directions.splice(idx, 1)
  } else if (draft.directions.length < 8) {
    draft.directions.push(preset.id)
    for (const cat of preset.categories || []) {
      if (!draft.categories.includes(cat) && draft.categories.length < 10) {
        draft.categories.push(cat)
      }
    }
  }
}

function toggleCategory(cat) {
  const idx = draft.categories.indexOf(cat)
  if (idx >= 0) {
    draft.categories.splice(idx, 1)
  } else if (draft.categories.length < 10) {
    draft.categories.push(cat)
  }
}

function addKeyword(targetKey) {
  const inputRef = targetKey === 'keywords' ? keywordInput : excludeInput
  const raw = String(inputRef.value || '')
  const parts = raw.split(/[,，;\n]+/).map((s) => s.trim()).filter(Boolean)
  if (!parts.length) return
  const list = draft[targetKey]
  const existing = new Set(list.map((s) => s.toLowerCase()))
  for (const part of parts) {
    const cleaned = part.slice(0, 60)
    if (!cleaned || existing.has(cleaned.toLowerCase()) || list.length >= 20) continue
    existing.add(cleaned.toLowerCase())
    list.push(cleaned)
  }
  inputRef.value = ''
}

function handleCommaKey(event, targetKey) {
  if (event.key === ',' || event.key === '，') {
    event.preventDefault()
    addKeyword(targetKey)
  }
}

function removeTag(targetKey, value) {
  draft[targetKey] = draft[targetKey].filter((item) => item !== value)
}

function scoreTier(score) {
  if (score >= 78) return 'tier-high'
  if (score >= 52) return 'tier-mid'
  return 'tier-base'
}

function formatAuthors(authors) {
  if (!Array.isArray(authors) || !authors.length) return ''
  if (authors.length <= 4) return authors.join(', ')
  return `${authors.slice(0, 4).join(', ')} 等 ${authors.length} 位作者`
}

const allFilteredAbstractsExpanded = computed(() => {
  if (!filteredItems.value.length) return false
  return filteredItems.value.every((paper) => Boolean(expandedAbstracts.value[paper.arxiv_id]))
})

function toggleAbstract(arxivId) {
  expandedAbstracts.value[arxivId] = !expandedAbstracts.value[arxivId]
}

function toggleExpandAllAbstracts() {
  if (!filteredItems.value.length) return
  const shouldExpand = !allFilteredAbstractsExpanded.value
  const next = { ...expandedAbstracts.value }
  for (const paper of filteredItems.value) {
    if (paper?.arxiv_id) next[paper.arxiv_id] = shouldExpand
  }
  expandedAbstracts.value = next
}

function clearUndoDismissBanner() {
  lastDismissed.value = null
  if (undoDismissTimer) {
    clearTimeout(undoDismissTimer)
    undoDismissTimer = null
  }
}

async function loadDiscovery(forceRefresh = false) {
  const reqId = ++discoveryRequestId
  clearUndoDismissBanner()
  loading.value = true
  loadError.value = ''
  try {
    const res = await arxivApi.discover(forceRefresh ? { refresh: 1 } : {})
    if (reqId !== discoveryRequestId) return
    if (Array.isArray(res?.presets) && res.presets.length) presets.value = res.presets
    if (Array.isArray(res?.common_categories) && res.common_categories.length) commonCategories.value = res.common_categories
    if (res?.preferences) {
      preferences.value = res.preferences
      syncDraftFromPreferences(res.preferences)
      if (!res.preferences.configured && !items.value.length) {
        showConfig.value = true
      }
    }
    items.value = Array.isArray(res?.items) ? res.items : []
    pruneSelectionToItems()
    if (selectedCategoryFilter.value && !items.value.some((p) => String(p?.primary_category || '').trim() === selectedCategoryFilter.value)) {
      selectedCategoryFilter.value = ''
    }
    dismissedCount.value = Number(res?.dismissed_count || 0)
    source.value = res?.source || ''
    cached.value = Boolean(res?.cached)
    fetchedAt.value = res?.fetched_at || ''
    notice.value = res?.notice || ''
  } catch (err) {
    if (reqId === discoveryRequestId) {
      loadError.value = err?.message || '请稍后重试'
    }
  } finally {
    if (reqId === discoveryRequestId) loading.value = false
  }
}

async function handleSaveInterests() {
  addKeyword('keywords')
  addKeyword('exclude_keywords')
  configError.value = ''
  if (!canSaveInterests.value) {
    configError.value = '请至少选择一个研究方向、arXiv 分类或自定义关键词'
    return
  }
  saving.value = true
  try {
    const res = await arxivApi.updateInterests({
      directions: draft.directions,
      categories: draft.categories,
      keywords: draft.keywords,
      exclude_keywords: draft.exclude_keywords,
      max_results: draft.max_results,
    })
    if (res?.preferences) {
      preferences.value = res.preferences
      syncDraftFromPreferences(res.preferences)
    }
    showConfig.value = false
    activeTagFilter.value = null
    notify('研究方向偏好已保存，正在为你生成最新 arXiv 推荐')
    await loadDiscovery(false)
  } catch (err) {
    configError.value = err?.message || '保存方向偏好失败'
  } finally {
    saving.value = false
  }
}

async function handleDismiss(paper) {
  if (!paper?.arxiv_id) return
  dismissingId.value = paper.arxiv_id
  try {
    await arxivApi.dismissDiscovery(paper.arxiv_id)
    const idx = items.value.findIndex((item) => item.arxiv_id === paper.arxiv_id)
    items.value = items.value.filter((item) => item.arxiv_id !== paper.arxiv_id)
    selectedIds.value = selectedIds.value.filter((id) => id !== paper.arxiv_id)
    dismissedCount.value += 1
    lastDismissed.value = { paper, index: idx >= 0 ? idx : 0 }
    if (undoDismissTimer) clearTimeout(undoDismissTimer)
    undoDismissTimer = setTimeout(() => {
      lastDismissed.value = null
      undoDismissTimer = null
    }, 12000)
    notify(`已屏蔽 arXiv:${paper.arxiv_id}，可在上方点击撤销`)
  } catch (err) {
    notify(err?.message || '操作失败', 'error')
  } finally {
    dismissingId.value = ''
  }
}

async function handleUndoDismiss() {
  const entry = lastDismissed.value
  if (!entry?.paper?.arxiv_id || undoingDismiss.value) return
  undoingDismiss.value = true
  try {
    await arxivApi.undismissDiscovery(entry.paper.arxiv_id)
    const exists = items.value.some((item) => item.arxiv_id === entry.paper.arxiv_id)
    if (!exists) {
      const next = items.value.slice()
      const insertAt = Math.min(Math.max(0, entry.index), next.length)
      next.splice(insertAt, 0, entry.paper)
      items.value = next
    }
    dismissedCount.value = Math.max(0, dismissedCount.value - 1)
    clearUndoDismissBanner()
    notify(`已撤销屏蔽 arXiv:${entry.paper.arxiv_id}`)
  } catch (err) {
    notify(err?.message || '撤销屏蔽失败', 'error')
  } finally {
    undoingDismiss.value = false
  }
}

async function handleResetDismissed() {
  resettingDismissed.value = true
  try {
    await arxivApi.clearDismissedDiscovery()
    dismissedCount.value = 0
    clearUndoDismissBanner()
    notify('已恢复所有屏蔽记录，正在重新加载推荐')
    await loadDiscovery(false)
  } catch (err) {
    notify(err?.message || '恢复失败', 'error')
  } finally {
    resettingDismissed.value = false
  }
}

onMounted(() => {
  loadDiscovery(false)
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleDiscoveryKeydown)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleDiscoveryKeydown)
  }
  if (copiedArxivIdTimer) {
    clearTimeout(copiedArxivIdTimer)
    copiedArxivIdTimer = null
  }
  if (copiedBibtexTimer) {
    clearTimeout(copiedBibtexTimer)
    copiedBibtexTimer = null
  }
  if (copiedRisTimer) {
    clearTimeout(copiedRisTimer)
    copiedRisTimer = null
  }
  if (copiedDigestTimer) {
    clearTimeout(copiedDigestTimer)
    copiedDigestTimer = null
  }
  if (copiedSelectedDigestTimer) {
    clearTimeout(copiedSelectedDigestTimer)
    copiedSelectedDigestTimer = null
  }
  if (copiedSelectedIdsTimer) {
    clearTimeout(copiedSelectedIdsTimer)
    copiedSelectedIdsTimer = null
  }
  if (copiedSelectedBibtexTimer) {
    clearTimeout(copiedSelectedBibtexTimer)
    copiedSelectedBibtexTimer = null
  }
  if (copiedLatexTimer) {
    clearTimeout(copiedLatexTimer)
    copiedLatexTimer = null
  }
  if (copiedSelectedLatexTimer) {
    clearTimeout(copiedSelectedLatexTimer)
    copiedSelectedLatexTimer = null
  }
  if (copiedSavedDigestTimer) {
    clearTimeout(copiedSavedDigestTimer)
    copiedSavedDigestTimer = null
  }
  if (copiedSavedIdsTimer) {
    clearTimeout(copiedSavedIdsTimer)
    copiedSavedIdsTimer = null
  }
  if (undoDismissTimer) {
    clearTimeout(undoDismissTimer)
    undoDismissTimer = null
  }
})
</script>

<style scoped>
.discovery-shell {
  display: grid;
  gap: 18px;
  margin-top: 18px;
}

.discovery-header-card {
  padding: 20px 22px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--panel);
  display: grid;
  gap: 14px;
}

.discovery-header-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.discovery-title-group {
  display: grid;
  gap: 6px;
  max-width: 680px;
}

.discovery-eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.discovery-source-pill,
.discovery-updated {
  font-size: 11.5px;
  color: var(--muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.discovery-title-group h2 {
  margin: 0;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.discovery-subtitle {
  margin: 0;
  font-size: 13.5px;
  color: var(--muted);
  line-height: 1.6;
}

.discovery-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.discovery-header-actions .button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.active-interest-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}

.active-interest-label {
  font-size: 12px;
  color: var(--muted);
}

.interest-pill {
  font-size: 12px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--text);
}

.interest-pill.direction {
  border-color: color-mix(in srgb, var(--accent) 42%, var(--line));
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
  font-weight: 500;
}

.interest-pill.category {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
}

.interest-pill.keyword {
  color: var(--muted);
}

.interest-pill.interactive {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease, transform 0.12s ease;
}

.interest-pill.interactive:hover {
  border-color: color-mix(in srgb, var(--accent) 55%, var(--line));
  transform: translateY(-1px);
}

.interest-pill.interactive.active {
  border-color: var(--accent);
  background: var(--accent);
  color: #fff;
  font-weight: 600;
}

.interest-pill.interactive.empty:not(.active) {
  opacity: 0.62;
}

.pill-count {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  padding: 0 5px;
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 14%, transparent);
}

.clear-tag-filter-btn {
  border: none;
  background: transparent;
  color: var(--accent);
  font-size: 12px;
  cursor: pointer;
  padding: 2px 6px;
  text-decoration: underline;
}

.clear-tag-filter-btn:hover {
  opacity: 0.85;
}

.reset-dismissed-btn {
  margin-left: auto;
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
  text-decoration: underline;
  padding: 2px 4px;
}

.reset-dismissed-btn:hover {
  color: var(--accent);
}

.interest-config-panel {
  display: grid;
  gap: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}

.config-block {
  display: grid;
  gap: 10px;
}

.config-block-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.config-block-head h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.config-hint {
  font-size: 12px;
  color: var(--muted);
}

.direction-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 10px;
}

.direction-card {
  text-align: left;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--text);
  cursor: pointer;
  display: grid;
  gap: 6px;
  transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;
}

.direction-card:hover {
  border-color: color-mix(in srgb, var(--accent) 55%, var(--line));
  transform: translateY(-1px);
}

.direction-card.selected {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, var(--surface));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 30%, transparent);
}

.direction-card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.direction-card-head strong {
  font-size: 13.5px;
}

.direction-en {
  font-size: 11px;
  color: var(--muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.direction-desc {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.5;
}

.direction-cats {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.mini-cat {
  font-size: 10.5px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--panel);
  border: 1px solid var(--line);
  color: var(--muted);
}

.category-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.category-chip {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
}

.category-chip.selected {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 14%, var(--surface));
  color: var(--accent);
  font-weight: 600;
}

.config-two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.tag-input-row {
  display: flex;
  gap: 8px;
}

.tag-text-input {
  flex: 1;
  min-width: 0;
}

.custom-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.custom-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12px;
  border: 1px solid var(--line);
}

.custom-tag.include {
  background: color-mix(in srgb, var(--accent) 10%, var(--surface));
  border-color: color-mix(in srgb, var(--accent) 35%, var(--line));
}

.custom-tag.exclude {
  background: color-mix(in srgb, #ef4444 10%, var(--surface));
  border-color: color-mix(in srgb, #ef4444 35%, var(--line));
}

.tag-remove-btn {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
  padding: 0 2px;
}

.config-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 8px;
  border-top: 1px solid var(--line);
}

.max-results-picker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--muted);
}

.max-results-picker select {
  width: auto;
  min-width: 92px;
}

.config-footer-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.discovery-notice {
  margin: 0;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--muted);
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.discovery-empty {
  margin-top: 4px;
}

.empty-actions {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}

.discovery-list {
  display: grid;
  gap: 14px;
}

.discovery-paper-card {
  padding: 20px 22px;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--panel);
  display: grid;
  gap: 10px;
}

.discovery-paper-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.discovery-meta-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--muted);
}

.score-badge {
  font-size: 11.5px;
  font-weight: 600;
  padding: 2px 9px;
  border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.score-badge.tier-high {
  background: color-mix(in srgb, #10b981 18%, transparent);
  color: #10b981;
  border: 1px solid color-mix(in srgb, #10b981 40%, transparent);
}

.score-badge.tier-mid {
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 36%, transparent);
}

.score-badge.tier-base {
  background: var(--surface);
  color: var(--muted);
  border: 1px solid var(--line);
}

.meta-category,
.meta-id,
.meta-date {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
}

.dismiss-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 8px;
  cursor: pointer;
}

.dismiss-btn:hover {
  border-color: var(--line);
  background: var(--surface);
  color: var(--text);
}

.discovery-paper-title {
  margin: 0;
  font-size: 17px;
  line-height: 1.45;
  font-weight: 600;
}

.discovery-paper-title a {
  color: inherit;
  text-decoration: none;
}

.discovery-paper-title a:hover {
  color: var(--accent);
}

.discovery-authors {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}

.match-reason-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.reason-chip {
  font-size: 11.5px;
  padding: 2px 8px;
  border-radius: 6px;
}

.reason-chip.interactive {
  border: 1px solid transparent;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
}

.reason-chip.interactive:hover {
  border-color: color-mix(in srgb, var(--accent) 48%, var(--line));
}

.reason-chip.interactive.active {
  border-color: var(--accent);
  background: var(--accent);
  color: #fff;
}

.reason-chip.direction {
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
  font-weight: 500;
}

.reason-chip.keyword {
  background: var(--surface);
  border: 1px solid var(--line);
  color: var(--muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.discovery-abstract {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.68;
  color: var(--text);
  opacity: 0.9;
}

.discovery-abstract.collapsed {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.discovery-card-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 8px;
  border-top: 1px solid var(--line);
}

.action-link-btn {
  border: none;
  background: transparent;
  color: var(--accent);
  font-size: 12.5px;
  cursor: pointer;
  padding: 4px 0;
}

.discovery-card-cta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-left: auto;
}

@media (max-width: 720px) {
  .config-two-col {
    grid-template-columns: 1fr;
  }

  .discovery-header-card,
  .discovery-paper-card {
    padding: 16px;
  }

  .discovery-card-cta {
    width: 100%;
    margin-left: 0;
  }
}

.discovery-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 14px;
  background: var(--glass-surface-bg, rgba(255, 255, 255, 0.72));
  border: 1px solid var(--glass-border-color, rgba(148, 163, 184, 0.24));
}

.discovery-search-wrap {
  flex: 1 1 240px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 10px;
  background: var(--input-bg, rgba(15, 23, 42, 0.04));
  border: 1px solid var(--glass-border-color, rgba(148, 163, 184, 0.24));
}

.discovery-search-input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  color: inherit;
  font-size: 0.875rem;
  outline: none;
}

.discovery-search-clear {
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.65;
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  padding: 0 4px;
}

.discovery-toolbar-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.sort-pill-group {
  display: inline-flex;
  padding: 2px;
  border-radius: 999px;
  background: var(--input-bg, rgba(15, 23, 42, 0.05));
  border: 1px solid var(--glass-border-color, rgba(148, 163, 184, 0.24));
}

.sort-pill {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 0.8rem;
  padding: 4px 10px;
  border-radius: 999px;
  cursor: pointer;
  opacity: 0.75;
  transition: background 0.16s ease, opacity 0.16s ease;
}

.sort-pill.active {
  background: var(--accent, #2563eb);
  color: #fff;
  opacity: 1;
}

.hide-in-feed-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.82rem;
  cursor: pointer;
  user-select: none;
}

.discovery-result-count {
  font-size: 0.8rem;
  opacity: 0.72;
  white-space: nowrap;
}

.meta-id-btn {
  appearance: none;
  border: 1px dashed transparent;
  background: transparent;
  padding: 1px 6px;
  border-radius: 6px;
  cursor: pointer;
  font: inherit;
  color: inherit;
  transition: border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease;
}

.meta-id-btn:hover,
.meta-id-btn:focus-visible {
  border-color: color-mix(in srgb, var(--accent) 45%, transparent);
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  color: var(--accent);
}

.meta-id-btn.copied {
  border-color: color-mix(in srgb, #10b981 55%, transparent);
  background: color-mix(in srgb, #10b981 12%, transparent);
  color: #059669;
}

.export-bib-btn {
  white-space: nowrap;
}

.is-zotero-pushed {
  border-color: var(--accent, #2563eb);
  color: var(--accent, #2563eb);
}

.discovery-undo-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding: 0.6rem 0.9rem;
  margin-bottom: 0.85rem;
  border-radius: 10px;
  border: 1px solid rgba(59, 130, 246, 0.28);
  background: rgba(59, 130, 246, 0.08);
  font-size: 0.85rem;
}

.discovery-undo-text {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.25rem;
  min-width: 0;
  flex: 1 1 220px;
}

.discovery-undo-title {
  opacity: 0.8;
  max-width: 36ch;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.discovery-undo-actions {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
}

.discovery-undo-close {
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.65;
  font-size: 1.1rem;
  line-height: 1;
  cursor: pointer;
  padding: 0.15rem 0.35rem;
}

.discovery-undo-close:hover {
  opacity: 1;
}
.sr-only-file-input {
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

.discovery-paper-title :deep(mark.discovery-hit),
.discovery-abstract :deep(mark.discovery-hit) {
  background: rgba(56, 189, 248, 0.22);
  color: inherit;
  padding: 0 3px;
  border-radius: 4px;
  box-decoration-break: clone;
}
.discovery-selection-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  padding: 10px 14px;
  margin-bottom: 12px;
  border-radius: 12px;
  background: rgba(148, 163, 184, 0.08);
  border: 1px solid rgba(148, 163, 184, 0.18);
  font-size: 12.5px;
}

.select-all-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font-weight: 500;
}

.selection-count-badge {
  font-weight: 600;
  color: var(--accent, #38bdf8);
}

.selection-hint {
  opacity: 0.72;
  font-size: 12px;
}

.paper-select-checkbox {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  margin-right: 2px;
}

.discovery-paper-card.is-selected {
  border-color: rgba(56, 189, 248, 0.55);
  box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.22);
}

.category-pill-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding-top: 8px;
  border-top: 1px dashed var(--line);
}

.category-pill-label {
  font-size: 12px;
  color: var(--muted);
  margin-right: 2px;
}

.category-pill-count {
  opacity: 0.72;
  font-size: 11px;
  margin-left: 2px;
}

.expand-abstracts-btn {
  white-space: nowrap;
}

.discovery-card-cta .is-reading-saved {
  border-color: var(--accent, #2563eb);
  color: var(--accent, #2563eb);
  font-weight: 600;
}
</style>
