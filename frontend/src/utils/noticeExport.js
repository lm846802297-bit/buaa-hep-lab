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

const FORMULA_PREFIX_RE = /^(?:[=+\-@\t\r]|[ \u00a0]+[=+\-@\t\r])/
const STRAY_CTRL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g
const ALL_CTRL_RE = /[\u0000-\u001f\u007f]+/g

function cleanSingleLine(value) {
  return String(value ?? '').replace(ALL_CTRL_RE, ' ').replace(/\s+/g, ' ').trim()
}

export function csvCell(value) {
  const cleaned = String(value ?? '')
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(STRAY_CTRL_RE, '')
  const hasLeadingTab = cleaned.startsWith('\t')
  const raw = hasLeadingTab ? cleaned.trimEnd() : cleaned.trim()
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw
  return `"${safe.replace(/"/g, '""')}"`
}

function noticeCategoryLabel(category) {
  const key = cleanSingleLine(category).toLowerCase()
  return CATEGORY_LABELS[key] || (cleanSingleLine(category) || '事务通知')
}

function noticeImportanceLabel(importance) {
  const key = cleanSingleLine(importance).toLowerCase()
  return IMPORTANCE_LABELS[key] || '常规'
}

function noticeStatusLabel(item, todayStr = '') {
  const endDate = cleanSingleLine(item?.end_date)
  if (!endDate || !todayStr) return '有效中'
  return endDate >= todayStr ? '有效中' : '已过期'
}

export function noticesCsv(items, options = {}) {
  const list = Array.isArray(items) ? items : []
  const todayStr = cleanSingleLine(options.todayStr)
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
  const todayStr = cleanSingleLine(options.todayStr)
  const scopeLabel = cleanSingleLine(options.scopeLabel) || '全部'
  const categoryLabel = cleanSingleLine(options.categoryLabel) || '全部'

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
    const title = cleanSingleLine(item?.title) || '未命名通知'
    const cat = noticeCategoryLabel(item?.category)
    const imp = noticeImportanceLabel(item?.importance)
    const status = noticeStatusLabel(item, todayStr)
    const startDate = cleanSingleLine(item?.start_date)
    const endDate = cleanSingleLine(item?.end_date)
    const dateRange = startDate || endDate
      ? `${startDate || '即日起'} ~ ${endDate || '长期有效'}`
      : '长期有效'

    lines.push(`## ${idx + 1}. ${title}`)
    lines.push(`- 分类：${cat} ｜ 重要程度：${imp} ｜ 状态：${status}`)
    lines.push(`- 有效期：${dateRange}`)
    const sender = cleanSingleLine(item?.source_email_sender)
    const subject = cleanSingleLine(item?.source_email_subject)
    if (sender || subject) {
      const srcParts = [
        sender ? `发件人：${sender}` : '',
        subject ? `主题：${subject}` : '',
      ].filter(Boolean)
      lines.push(`- 邮件来源：${srcParts.join(' ｜ ')}`)
    }
    const content = String(item?.content || '')
      .replace(/\r\n|\r/g, '\n')
      .replace(STRAY_CTRL_RE, '')
      .trim()
    if (content) {
      lines.push('')
      lines.push(content)
    }
    lines.push('')
  })

  return lines.join('\n')
}
