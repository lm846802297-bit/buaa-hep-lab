import { ref } from 'vue'

// 单例模块级响应式状态，跨路由持久化
const isNoticeScanning = ref(false)
const noticeScanProgress = ref('')
const noticeScanCandidates = ref([])
const noticeScanSelectedIndices = ref(new Set())
const noticeScanReport = ref(null)
const showNoticeScanModal = ref(false)
const noticeScanImporting = ref(false)
const hasUnreadNoticeResults = ref(false)
const noticeScanError = ref('')

let scanAbortController = null

function createRunnerContext() {
  return {
    isNoticeScanning,
    noticeScanProgress,
    noticeScanCandidates,
    noticeScanSelectedIndices,
    noticeScanReport,
    showNoticeScanModal,
    noticeScanImporting,
    hasUnreadNoticeResults,
    noticeScanError,
    setAbortController: (controller) => {
      scanAbortController = controller
    },
  }
}

export function useNoticeScanState() {
  /**
   * 启动 AI 扫描最近一周邮件（按需懒加载执行器，减小工作台首屏包体积）
   * @param {Array} existingNotices - 当前系统中已存在的通知列表，用于精确查重
   */
  async function startNoticeScan(existingNotices = []) {
    const { runNoticeScan } = await import('./noticeScanRunner')
    return runNoticeScan(createRunnerContext(), existingNotices)
  }

  /**
   * 取消当前进行中的后台扫描
   */
  function cancelNoticeScan() {
    if (scanAbortController) {
      scanAbortController.abort()
      scanAbortController = null
    }
    isNoticeScanning.value = false
    noticeScanProgress.value = '已停止后台扫描。'
  }

  function openNoticeScanModal() {
    showNoticeScanModal.value = true
    hasUnreadNoticeResults.value = false
  }

  function closeNoticeScanModal() {
    showNoticeScanModal.value = false
  }

  function dismissNoticeScanBanner() {
    hasUnreadNoticeResults.value = false
  }

  function toggleSelectCandidate(idx) {
    const set = new Set(noticeScanSelectedIndices.value)
    if (set.has(idx)) {
      set.delete(idx)
    } else {
      set.add(idx)
    }
    noticeScanSelectedIndices.value = set
  }

  function selectAllCandidates() {
    const set = new Set()
    noticeScanCandidates.value.forEach((item, idx) => {
      if (!item.isDuplicate) set.add(idx)
    })
    noticeScanSelectedIndices.value = set
  }

  function deselectAllCandidates() {
    noticeScanSelectedIndices.value = new Set()
  }

  /**
   * 执行批量入库导入（按需懒加载执行器）
   */
  async function confirmNoticeBatchImport(onSuccess) {
    const { runNoticeBatchImport } = await import('./noticeScanRunner')
    return runNoticeBatchImport(createRunnerContext(), onSuccess)
  }

  function resetNoticeScan() {
    cancelNoticeScan()
    noticeScanCandidates.value = []
    noticeScanSelectedIndices.value = new Set()
    noticeScanReport.value = null
    noticeScanProgress.value = ''
    hasUnreadNoticeResults.value = false
  }

  return {
    isNoticeScanning,
    noticeScanProgress,
    noticeScanCandidates,
    noticeScanSelectedIndices,
    noticeScanReport,
    showNoticeScanModal,
    noticeScanImporting,
    hasUnreadNoticeResults,
    noticeScanError,
    startNoticeScan,
    cancelNoticeScan,
    openNoticeScanModal,
    closeNoticeScanModal,
    dismissNoticeScanBanner,
    toggleSelectCandidate,
    selectAllCandidates,
    deselectAllCandidates,
    confirmNoticeBatchImport,
    resetNoticeScan
  }
}
