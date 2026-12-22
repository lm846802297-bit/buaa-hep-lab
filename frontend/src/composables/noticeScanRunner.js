import { mailboxApi, noticeApi } from '../api/client'
import { normalizeNoticeTitle } from '../utils/noticeValidity'
import { notify } from './feedback'

/**
 * 延迟加载的 AI 邮件通知扫描与批量入库执行器
 * 由 useNoticeScanState 按需动态导入，避免把扫描查重逻辑与 noticeValidity 打入工作台首屏包
 */
export async function runNoticeScan(state, existingNotices = []) {
  const { extractNoticesFromEmailsWithAi, isAiAssistantReady } = await import('../services/aiService')
  if (!isAiAssistantReady()) {
    notify('请先在个人中心配置并测试 AI 大模型助手。', 'error')
    return false
  }

  if (state.isNoticeScanning.value) {
    state.showNoticeScanModal.value = true
    return true
  }

  state.isNoticeScanning.value = true
  state.noticeScanProgress.value = '正在读取最近一周已同步邮件…'
  state.noticeScanError.value = ''
  state.noticeScanReport.value = null
  state.noticeScanCandidates.value = []
  state.noticeScanSelectedIndices.value = new Set()
  state.hasUnreadNoticeResults.value = false

  const controller = new AbortController()
  state.setAbortController(controller)

  try {
    const emailRes = await mailboxApi.getEmails({ limit: 100 })
    const emailList = Array.isArray(emailRes) ? emailRes : (Array.isArray(emailRes?.items) ? emailRes.items : [])

    if (emailList.length === 0) {
      state.noticeScanProgress.value = '暂未找到已同步的邮件。建议先前往学术邮箱点击“同步最近7天邮件”。'
      state.isNoticeScanning.value = false
      return true
    }

    state.noticeScanProgress.value = `获取到 ${emailList.length} 封候选邮件，AI 正在后台分析甄别教务与公共事务通知…`

    const rawExtracted = await extractNoticesFromEmailsWithAi(emailList, {
      signal: controller.signal,
      onProgress: (p) => {
        if (!p || typeof p !== 'object') return
        state.noticeScanProgress.value = `正在深度分析邮件 (批次 ${p.currentBatch}/${p.totalBatches}，已分析 ${p.processedEmails}/${p.totalEmails} 封)…`
      }
    })
    const extracted = Array.isArray(rawExtracted)
      ? rawExtracted.filter(item => item && typeof item === 'object')
      : []

    if (extracted.length === 0) {
      state.noticeScanProgress.value = '最近一周邮件中未检测到教务或公共事务通知（报告与研讨会已自动归入学术日程）。'
      state.isNoticeScanning.value = false
      return true
    }

    const safeExisting = Array.isArray(existingNotices)
      ? existingNotices.filter(n => n && typeof n === 'object')
      : []
    const existingUids = new Set(
      safeExisting.map(n => String(n.source_email_uid || '').trim()).filter(Boolean)
    )
    const existingTitles = new Set(
      safeExisting.map(n => normalizeNoticeTitle(n.title)).filter(t => t.length >= 4)
    )

    const checkedSet = new Set()
    state.noticeScanCandidates.value = extracted.map((item, idx) => {
      const uid = String(item.source_uid || '').trim()
      const normTitle = normalizeNoticeTitle(item.title)
      const isUidDuplicate = Boolean(uid && existingUids.has(uid))
      const isTitleDuplicate = Boolean(normTitle.length >= 4 && existingTitles.has(normTitle))
      const isDuplicate = isUidDuplicate || isTitleDuplicate

      if (!isDuplicate) {
        checkedSet.add(idx)
      }

      return {
        ...item,
        isDuplicate,
        duplicateReason: isUidDuplicate ? '邮件UID已入库' : isTitleDuplicate ? '已有类似标题通知' : ''
      }
    })

    state.noticeScanSelectedIndices.value = checkedSet
    state.noticeScanProgress.value = `扫描完成，共识别出 ${extracted.length} 条教务与事务通知。`

    if (!state.showNoticeScanModal.value && state.noticeScanCandidates.value.length > 0) {
      state.hasUnreadNoticeResults.value = true
    }

    return true
  } catch (err) {
    if (err?.name === 'AbortError') {
      state.noticeScanProgress.value = '已停止后台扫描。'
    } else {
      console.error('AI 扫描邮件通知异常:', err)
      state.noticeScanError.value = err?.message || '网络请求超时'
      state.noticeScanProgress.value = `扫描中断: ${state.noticeScanError.value}`
    }
    return false
  } finally {
    state.isNoticeScanning.value = false
    state.setAbortController(null)
  }
}

export async function runNoticeBatchImport(state, onSuccess) {
  const candidates = Array.isArray(state.noticeScanCandidates.value) ? state.noticeScanCandidates.value : []
  const selected = state.noticeScanSelectedIndices.value instanceof Set ? state.noticeScanSelectedIndices.value : new Set()
  const chosen = candidates.filter((item, idx) => item && selected.has(idx))
  if (chosen.length === 0) {
    notify('请至少勾选一条要导入的通知', 'error')
    return false
  }

  state.noticeScanImporting.value = true
  try {
    const payloadNotices = chosen.map(item => ({
      title: item.title,
      content: item.content,
      category: item.category,
      importance: item.importance,
      start_date: item.start_date,
      end_date: item.end_date,
      attachments: item.attachments || '[]',
      source_email_uid: item.source_uid,
      source_email_subject: item.source_subject,
      source_email_sender: item.source_sender
    }))

    const result = await noticeApi.batchCreate(payloadNotices)
    state.noticeScanReport.value = result
    if (typeof onSuccess === 'function') {
      await onSuccess(result)
    }
    return true
  } catch (err) {
    console.error('批量入库失败:', err)
    notify(err?.message || '导入失败，请稍后重试。', 'error')
    return false
  } finally {
    state.noticeScanImporting.value = false
  }
}
