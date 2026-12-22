import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

const { getEmailsMock, batchCreateMock, extractMock, aiReadyMock, notifyMock } = vi.hoisted(() => ({
  getEmailsMock: vi.fn(),
  batchCreateMock: vi.fn(),
  extractMock: vi.fn(),
  aiReadyMock: vi.fn(),
  notifyMock: vi.fn(),
}))

vi.mock('../api/client', () => ({
  mailboxApi: { getEmails: getEmailsMock },
  noticeApi: { batchCreate: batchCreateMock },
}))

vi.mock('../services/aiService', () => ({
  extractNoticesFromEmailsWithAi: extractMock,
  isAiAssistantReady: aiReadyMock,
}))

vi.mock('./feedback', () => ({
  notify: notifyMock,
}))

import { runNoticeBatchImport, runNoticeScan } from './noticeScanRunner'

function makeState() {
  let controller = null
  return {
    isNoticeScanning: ref(false),
    showNoticeScanModal: ref(false),
    noticeScanProgress: ref(''),
    noticeScanError: ref(''),
    noticeScanReport: ref(null),
    noticeScanCandidates: ref([]),
    noticeScanSelectedIndices: ref(new Set()),
    hasUnreadNoticeResults: ref(false),
    noticeScanImporting: ref(false),
    setAbortController: (c) => { controller = c },
    getAbortController: () => controller,
  }
}

describe('composables/noticeScanRunner', () => {
  beforeEach(() => {
    getEmailsMock.mockReset()
    batchCreateMock.mockReset()
    extractMock.mockReset()
    aiReadyMock.mockReset()
    notifyMock.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('blocks scan when AI assistant is not ready and deduplicates by UID/title on success', async () => {
    const state = makeState()
    aiReadyMock.mockReturnValueOnce(false)
    expect(await runNoticeScan(state, [])).toBe(false)
    expect(notifyMock).toHaveBeenCalled()

    aiReadyMock.mockReturnValueOnce(true)
    getEmailsMock.mockResolvedValueOnce({ items: [{ uid: 'u1', subject: 's1' }] })
    extractMock.mockResolvedValueOnce([
      { title: '2026年秋季学期选课通知', source_uid: 'u-existing', content: 'A' },
      { title: '2026年博士生资格考试安排', source_uid: 'u-new', content: 'B' },
      null,
    ])

    const ok = await runNoticeScan(state, [{ source_email_uid: 'u-existing', title: 'Old' }, null])
    expect(ok).toBe(true)
    expect(state.noticeScanCandidates.value).toHaveLength(2)
    expect(state.noticeScanCandidates.value[0].isDuplicate).toBe(true)
    expect(state.noticeScanCandidates.value[1].isDuplicate).toBe(false)
    expect(Array.from(state.noticeScanSelectedIndices.value)).toEqual([1])
    expect(state.hasUnreadNoticeResults.value).toBe(true)
    expect(state.isNoticeScanning.value).toBe(false)
  })

  it('imports only selected candidates and handles AbortError/non-Error failures safely', async () => {
    const state = makeState()
    aiReadyMock.mockReturnValueOnce(true)
    getEmailsMock.mockRejectedValueOnce(Object.assign(new Error('aborted'), { name: 'AbortError' }))
    expect(await runNoticeScan(state, null)).toBe(false)
    expect(state.noticeScanProgress.value).toContain('已停止')
    expect(state.getAbortController()).toBeNull()

    state.noticeScanCandidates.value = [
      { title: 'Notice A', content: 'Body A', source_uid: 'u1' },
      { title: 'Notice B', content: 'Body B', source_uid: 'u2' },
    ]
    state.noticeScanSelectedIndices.value = new Set([1])
    batchCreateMock.mockResolvedValueOnce({ created: 1 })
    const onSuccess = vi.fn()
    expect(await runNoticeBatchImport(state, onSuccess)).toBe(true)
    expect(batchCreateMock).toHaveBeenCalledWith([
      expect.objectContaining({ title: 'Notice B', source_email_uid: 'u2' }),
    ])
    expect(onSuccess).toHaveBeenCalledWith({ created: 1 })
    expect(state.noticeScanImporting.value).toBe(false)
  })
})
