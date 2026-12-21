const CATEGORY_LABELS = {
  academic: '学术讲座',
  admin: '教务通知',
  deadline: '截止日期',
  general: '事务通知',
  notice: '事务通知',
}

const IMPORTANCE_LABELS = {
  urgent: '紧急',
  high: '重要',
  normal: '常规',
  low: '参考',
}

export function csvCell(value) {
  const raw = String(value ?? '').replace(/\r\n|\r|\n/g, ' ').trim()
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return `"${safe.replace(/"/g, '""')}"`
}

function noticeCategoryLabel(category) {
  const key = String(category || '').trim().toLowerCase()
  return CATEGORY_LABELS[key] || (String(category || '').trim() || '事务通知')
}

function noticeImportanceLabel(importance) {
  const key = String(importance || '').trim().toLowerCase()
  return IMPORTANCE_LABELS[key] || '常规'
}

function noticeStatusLabel(item, todayStr = '') {
  const endDate = String(item?.end_date || '').trim()
  if (!endDate || !todayStr) return '有效中'
  return endDate >= todayStr ? '有效中' : '已过期'
}

export function noticesCsv(items, options = {}) {
  const list = Array.isArray(items) ? items : []
  const todayStr = String(options.todayStr || '').trim()
  const header = ['标题', '分类', '重要程度', '生效日期', '截止日期', '状态', '来源发件人', '邮件主题', '详细内容']
  const rows = list.map((item) => [
    item?.title || '',
    noticeCategoryLabel(item?.category),
    noticeImportanceLabel(item?.importance),
    item?.start_date || '',
    item?.end_date || '',
    noticeStatusLabel(item, todayStr),
    item?.source_email_sender || '',
    item?.source_email_subject || '',
    item?.content || '',
  ].map(csvCell).join(','))
  return `\uFEFF${[header.map(csvCell).join(','), ...rows].join('\r\n')}`
}

export function noticesMarkdown(items, options = {}) {
  const list = Array.isArray(items) ? items : []
  const todayStr = String(options.todayStr || '').trim()
  const scopeLabel = String(options.scopeLabel || '全部').trim()
  const categoryLabel = String(options.categoryLabel || '全部').trim()

  if (list.length === 0) {
    return '# 通知中心导出清单\n\n暂无符合条件的通知条目。\n'
  }

  const lines = [
    '# 通知中心导出清单',
    '',
    `- 筛选范围：${scopeLabel} · ${categoryLabel}`,
    `- 导出条目：${list.length} 条`,
    '',
  ]

  list.forEach((item, idx) => {
    const title = String(item?.title || '未命名通知').replace(/\r\n|\r|\n/g, ' ').trim()
    const cat = noticeCategoryLabel(item?.category)
    const imp = noticeImportanceLabel(item?.importance)
    const status = noticeStatusLabel(item, todayStr)
    const dateRange = item?.start_date || item?.end_date
      ? `${item?.start_date || '即日起'} ~ ${item?.end_date || '长期有效'}`
      : '长期有效'

    lines.push(`## ${idx + 1}. ${title}`)
    lines.push(`- 分类：${cat} ｜ 重要程度：${imp} ｜ 状态：${status}`)
    lines.push(`- 有效期：${dateRange}`)
    if (item?.source_email_sender || item?.source_email_subject) {
      const srcParts = [
        item?.source_email_sender ? `发件人：${String(item.source_email_sender).trim()}` : '',
        item?.source_email_subject ? `主题：${String(item.source_email_subject).trim()}` : '',
      ].filter(Boolean)
      lines.push(`- 邮件来源：${srcParts.join(' ｜ ')}`)
    }
    const content = String(item?.content || '').trim()
    if (content) {
      lines.push('')
      lines.push(content)
    }
    lines.push('')
  })

  return lines.join('\n')
}
