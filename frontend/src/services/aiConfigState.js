/**
 * 轻量级 AI 本地配置、就绪态、文献译文缓存与通知日期规范化模块
 * 从重型 aiService.js 拆分，供 arXiv / 邮箱 / 粘贴导入弹窗 / 全站检索等高频页面按需零开销读取状态，
 * 避免在用户未触发 AI 生成/提取前加载完整的提示词模板与大模型请求逻辑，并彻底消除与 siteSearchService 的循环依赖。
 */

import { shanghaiToday } from '../utils/schedule'

export const AI_STORAGE_KEY = 'laborbit_ai_config'
export const AI_CONNECTIVITY_KEY = 'laborbit_ai_connectivity_passed'
export const PAPER_TRANSLATIONS_STORAGE_KEY = 'laborbit_paper_translations'
export const MAX_PAPER_TRANSLATIONS = 200

const FORBIDDEN_RECORD_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const CONTROL_OR_SPACE_RE = /[\u0000-\u001f\u007f\s]/

export function isValidAiBaseUrl(baseUrl) {
  if (typeof baseUrl !== 'string') return false
  const trimmed = baseUrl.trim()
  if (!trimmed || CONTROL_OR_SPACE_RE.test(trimmed)) return false
  try {
    const parsed = new URL(trimmed)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname)
  } catch {
    return false
  }
}

/**
 * 获取连通性测试是否已通过
 */
export function isAiConnectivityPassed() {
  try {
    return localStorage.getItem(AI_CONNECTIVITY_KEY) === 'true'
  } catch (e) {
    return false
  }
}

function dispatchAiConfigChanged() {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      const createEvt = (name) => typeof CustomEvent === 'function' ? new CustomEvent(name) : { type: name }
      window.dispatchEvent(createEvt('labhub-ai-config-changed'))
      window.dispatchEvent(createEvt('laborbit-ai-config-changed'))
    } catch (_) {}
  }
}

/**
 * 设置连通性测试通过状态
 */
export function setAiConnectivityPassed(passed = true) {
  try {
    if (passed) {
      localStorage.setItem(AI_CONNECTIVITY_KEY, 'true')
    } else {
      localStorage.removeItem(AI_CONNECTIVITY_KEY)
    }
    dispatchAiConfigChanged()
  } catch (e) {}
}

/**
 * 检查 AI 助手是否已完整配置且连通性测试通过
 * 规则：
 * 1. 本地必须已保存有用户明确配置的 AI 参数（非纯默认占位对象）
 * 2. Base URL 必须有效填写
 * 3. 需 API Key 的服务商必须填写有效的非空 API Key
 * 4. 必须通过连通性测试 (isAiConnectivityPassed() === true)
 */
export function isAiAssistantReady() {
  try {
    if (typeof localStorage === 'undefined') return false
    const raw = localStorage.getItem(AI_STORAGE_KEY)
    if (!raw) return false
    const config = loadAiConfig()
    if (!config || !isValidAiBaseUrl(config.baseUrl)) return false
    if (config.provider !== 'ollama' && (!config.apiKey || !String(config.apiKey).trim())) {
      return false
    }
    return isAiConnectivityPassed()
  } catch (e) {
    return false
  }
}

export const PRESET_PROVIDERS = [
  {
    id: 'deepseek',
    name: 'DeepSeek (官方)',
    baseUrl: 'https://api.deepseek.com/v1',
    noApiKey: false,
    defaultModel: 'deepseek-chat',
    models: [
      {
        id: 'deepseek-chat',
        name: 'DeepSeek-V3 (通用对话)',
        contextWindow: 64000,
        supportsReasoningEffort: false,
        reasoningEffort: 'off'
      },
      {
        id: 'deepseek-reasoner',
        name: 'DeepSeek-R1 (深度推理)',
        contextWindow: 64000,
        supportsReasoningEffort: true,
        reasoningEffort: 'high'
      }
    ],
    hint: '性价比极高，中文学术理解与推理能力顶尖，官方原生支持浏览器跨域直连。'
  },
  {
    id: 'siliconflow',
    name: '硅基流动 (SiliconFlow)',
    baseUrl: 'https://api.siliconflow.cn/v1',
    noApiKey: false,
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    models: [
      {
        id: 'deepseek-ai/DeepSeek-V3',
        name: 'DeepSeek-V3 (硅基流动)',
        contextWindow: 64000,
        supportsReasoningEffort: false,
        reasoningEffort: 'off'
      },
      {
        id: 'deepseek-ai/DeepSeek-R1',
        name: 'DeepSeek-R1 (硅基流动)',
        contextWindow: 64000,
        supportsReasoningEffort: true,
        reasoningEffort: 'high'
      },
      {
        id: 'Qwen/Qwen2.5-72B-Instruct',
        name: '通义千问 Qwen2.5-72B',
        contextWindow: 32000,
        supportsReasoningEffort: false,
        reasoningEffort: 'off'
      },
      {
        id: 'Qwen/Qwen2.5-VL-72B-Instruct',
        name: '通义千问 Qwen2.5-VL-72B (多模态视觉)',
        contextWindow: 128000,
        supportsReasoningEffort: false,
        supportsVision: true,
        reasoningEffort: 'off'
      }
    ],
    hint: '国内高并发云原生平台，全面聚合主流开源模型，支持稳定直连。'
  },
  {
    id: 'openai',
    name: 'OpenAI (官方)',
    baseUrl: 'https://api.openai.com/v1',
    noApiKey: false,
    defaultModel: 'gpt-4o-mini',
    models: [
      {
        id: 'gpt-4o',
        name: 'GPT-4o (全能旗舰)',
        contextWindow: 128000,
        supportsReasoningEffort: false,
        supportsVision: true,
        reasoningEffort: 'off'
      },
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini (轻量极速)',
        contextWindow: 128000,
        supportsReasoningEffort: false,
        supportsVision: true,
        reasoningEffort: 'off'
      }
    ],
    hint: '国际主流通用大模型。注：在部分浏览器中直接请求官方域名可能受跨域策略或网络环境限制。'
  },
  {
    id: 'moonshot',
    name: '月之暗面 (Moonshot / Kimi)',
    baseUrl: 'https://api.moonshot.cn/v1',
    noApiKey: false,
    defaultModel: 'moonshot-v1-8k',
    models: [
      {
        id: 'moonshot-v1-8k',
        name: 'Kimi v1 (8k 上下文)',
        contextWindow: 8000,
        supportsReasoningEffort: false,
        reasoningEffort: 'off'
      },
      {
        id: 'moonshot-v1-32k',
        name: 'Kimi v1 (32k 长文本)',
        contextWindow: 32000,
        supportsReasoningEffort: false,
        reasoningEffort: 'off'
      }
    ],
    hint: '擅长超长上下文阅读与学术文献分析。'
  },
  {
    id: 'zhipu',
    name: '智谱 AI (GLM)',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    noApiKey: false,
    defaultModel: 'glm-4-flash',
    models: [
      {
        id: 'glm-4-flash',
        name: 'GLM-4-Flash (免费极速)',
        contextWindow: 128000,
        supportsReasoningEffort: false,
        reasoningEffort: 'off'
      },
      {
        id: 'glm-4',
        name: 'GLM-4 (清华智谱旗舰)',
        contextWindow: 128000,
        supportsReasoningEffort: false,
        reasoningEffort: 'off'
      },
      {
        id: 'glm-4v-plus',
        name: 'GLM-4V-Plus (智谱多模态旗舰)',
        contextWindow: 128000,
        supportsReasoningEffort: false,
        supportsVision: true,
        reasoningEffort: 'off'
      }
    ],
    hint: '清华系智谱开放平台，中文理解和代码能力出色。'
  },
  {
    id: 'ollama',
    name: 'Ollama (本地私有)',
    baseUrl: 'http://localhost:11434/v1',
    noApiKey: true,
    defaultModel: 'deepseek-r1:8b',
    models: [
      {
        id: 'deepseek-r1:8b',
        name: 'DeepSeek-R1 (8B 本地)',
        contextWindow: 32000,
        supportsReasoningEffort: true,
        reasoningEffort: 'high'
      },
      {
        id: 'qwen2.5:7b',
        name: 'Qwen 2.5 (7B 本地)',
        contextWindow: 32000,
        supportsReasoningEffort: false,
        reasoningEffort: 'off'
      },
      {
        id: 'llava:7b',
        name: 'LLaVA (7B 本地多模态视觉)',
        contextWindow: 32000,
        supportsReasoningEffort: false,
        supportsVision: true,
        reasoningEffort: 'off'
      }
    ],
    hint: '在本地或局域网工作站运行，完全免费且数据百分之百私密。无需 API Key。'
  },
  {
    id: 'custom',
    name: '自定义 (Custom)',
    baseUrl: '',
    noApiKey: false,
    defaultModel: '',
    models: [],
    hint: '支持任何符合 OpenAI Chat Completions 规范的 API 接口及反向代理端点。'
  }
]

export function normalizeModelItem(item) {
  if (!item || (typeof item !== 'string' && typeof item !== 'object')) {
    return null
  }
  if (typeof item === 'string') {
    const isReasoning = item.includes('reason') || item.includes('flash') || item.includes('r1') || item.includes('o1')
    const isVision = /(?:deepseek.*(?:-vl|_vl|\bvl\b|flash|v4)|gpt-4o|gpt-4-turbo|gpt-4-vision|vision|\bvl\b|qwen.*vl|glm-4v|internvl|minicpm-v|llava|claude-3|gemini|pixtral|qvq)/i.test(item)
    const isDeepSeekOfficialText = /^(?:deepseek-chat|deepseek-reasoner)$/i.test(item)
    return {
      id: item,
      name: item,
      contextWindow: 1000000,
      supportsReasoningEffort: isReasoning,
      supportsVision: isDeepSeekOfficialText ? false : isVision,
      reasoningEffort: 'off'
    }
  }
  const modelId = item.id || ''
  const modelName = item.name || modelId || ''
  const autoVision = /(?:deepseek.*(?:-vl|_vl|\bvl\b|flash|v4)|gpt-4o|gpt-4-turbo|gpt-4-vision|vision|\bvl\b|qwen.*vl|glm-4v|internvl|minicpm-v|llava|claude-3|gemini|pixtral|qvq)/i.test(`${modelId} ${modelName}`)
  const isDeepSeekOfficialText = /^(?:deepseek-chat|deepseek-reasoner)$/i.test(modelId)
  const isDeepSeekVl = /(?:deepseek.*(?:-vl|_vl|\bvl\b))/i.test(modelId)
  const supportsVision = isDeepSeekOfficialText
    ? false
    : isDeepSeekVl
      ? true
      : (item.supportsVision !== undefined ? Boolean(item.supportsVision) : autoVision)
  return {
    id: modelId,
    name: modelName,
    contextWindow: Number(item.contextWindow) || 1000000,
    supportsReasoningEffort: Boolean(item.supportsReasoningEffort),
    supportsVision,
    reasoningEffort: item.reasoningEffort || 'off'
  }
}

/**
 * 规范化并清洗 reasoning_effort 推理深度参数
 * 仅在具有有效推理档位（low, medium, high, max, minimal, xhigh）时返回对应字符串，
 * 若为 off, none 或未启用则返回 null（避免向 API 发送无效的 'off' 字段引发反序列化异常）
 */
export function sanitizeReasoningEffort(effort) {
  if (!effort) return null
  const normalized = String(effort).trim().toLowerCase()
  if (normalized === 'off' || normalized === 'none') {
    return null
  }
  const validLevels = ['minimal', 'low', 'medium', 'high', 'xhigh', 'max']
  if (validLevels.includes(normalized)) {
    return normalized
  }
  return null
}

export const DEFAULT_AI_CONFIG = {
  provider: 'deepseek',
  apiKey: '',
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
  models: [
    {
      id: 'deepseek-chat',
      name: 'DeepSeek-V3 (通用对话)',
      contextWindow: 64000,
      supportsReasoningEffort: false,
      reasoningEffort: 'off'
    },
    {
      id: 'deepseek-reasoner',
      name: 'DeepSeek-R1 (深度推理)',
      contextWindow: 64000,
      supportsReasoningEffort: true,
      reasoningEffort: 'high'
    }
  ],
  temperature: 0.6,
  systemPrompt: '你是科研协作平台的科研智能助理。你精通文献调研、数理建模、数据处理与科学计算。请以专业、严谨、详尽的学术风格解答问题，在需要时运用标准的 LaTeX 数学公式和规范的代码示例。',
  arxivSource: 'markdown'
}

/**
 * 从本地存储加载 AI 配置
 */
export function loadAiConfig() {
  try {
    if (typeof localStorage === 'undefined') {
      return JSON.parse(JSON.stringify(DEFAULT_AI_CONFIG))
    }
    const raw = localStorage.getItem(AI_STORAGE_KEY)
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_AI_CONFIG))
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return JSON.parse(JSON.stringify(DEFAULT_AI_CONFIG))
    }
    const merged = JSON.parse(JSON.stringify(DEFAULT_AI_CONFIG))
    for (const [key, value] of Object.entries(parsed)) {
      if (!FORBIDDEN_RECORD_KEYS.has(key)) {
        merged[key] = value
      }
    }
    const parsedTemp = Number(merged.temperature)
    merged.temperature = Number.isFinite(parsedTemp)
      ? Math.min(2, Math.max(0, parsedTemp))
      : DEFAULT_AI_CONFIG.temperature

    // 兼容历史旧配置格式
    const normalizedModels = Array.isArray(merged.models)
      ? merged.models.map(normalizeModelItem).filter(Boolean)
      : []
    if (normalizedModels.length === 0) {
      const foundProv = PRESET_PROVIDERS.find(p => p.id === merged.provider)
      if (foundProv && foundProv.models?.length) {
        merged.models = JSON.parse(JSON.stringify(foundProv.models))
      } else if (merged.model) {
        merged.models = [normalizeModelItem(String(merged.model))].filter(Boolean)
      } else {
        merged.models = JSON.parse(JSON.stringify(DEFAULT_AI_CONFIG.models))
      }
    } else {
      merged.models = normalizedModels
    }

    if (!merged.model && merged.models.length > 0) {
      merged.model = merged.models[0].id
    }
    return merged
  } catch (e) {
    return JSON.parse(JSON.stringify(DEFAULT_AI_CONFIG))
  }
}

/**
 * 保存 AI 配置到本地存储
 */
export function saveAiConfig(config) {
  try {
    if (typeof localStorage === 'undefined') return false
    localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(config))
    dispatchAiConfigChanged()
    return true
  } catch (e) {
    console.error('保存 AI 配置失败:', e)
    return false
  }
}

/**
 * 加载本地保存的所有文献翻译缓存
 */
export function loadPaperTranslations() {
  try {
    if (typeof localStorage === 'undefined') return {}
    const raw = localStorage.getItem(PAPER_TRANSLATIONS_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const clean = {}
    for (const [key, val] of Object.entries(parsed)) {
      if (FORBIDDEN_RECORD_KEYS.has(key)) continue
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        clean[key] = val
      }
    }
    return clean
  } catch (e) {
    return {}
  }
}

/**
 * 持久化保存单篇文献的翻译结果
 */
export function savePaperTranslation(paperKey, translation) {
  try {
    if (typeof localStorage === 'undefined') return
    const key = typeof paperKey === 'string' ? paperKey.trim() : ''
    if (!key || FORBIDDEN_RECORD_KEYS.has(key)) return
    if (!translation || typeof translation !== 'object' || Array.isArray(translation)) return
    const all = loadPaperTranslations()
    all[key] = {
      ...translation,
      updatedAt: Date.now()
    }
    const keys = Object.keys(all)
    if (keys.length > MAX_PAPER_TRANSLATIONS) {
      const sortedByOldest = keys.sort((a, b) => (Number(all[a]?.updatedAt) || 0) - (Number(all[b]?.updatedAt) || 0))
      const evictCount = keys.length - MAX_PAPER_TRANSLATIONS
      for (let i = 0; i < evictCount; i++) {
        delete all[sortedByOldest[i]]
      }
    }
    localStorage.setItem(PAPER_TRANSLATIONS_STORAGE_KEY, JSON.stringify(all))
    return all
  } catch (e) {
    console.error('保存文献翻译缓存失败:', e)
  }
}

/**
 * 判断当前配置的模型是否具备多模态视觉处理能力
 */
export function isModelVisionCapable(config) {
  const aiConfig = config || loadAiConfig()
  if (!aiConfig || !aiConfig.model) return false
  const modelId = String(aiConfig.model).toLowerCase()

  // 1. DeepSeek 官方 api.deepseek.com 上的 deepseek-chat 和 deepseek-reasoner 确为纯文本
  if (aiConfig.provider === 'deepseek' || /^(?:deepseek-chat|deepseek-reasoner)$/i.test(modelId)) {
    return false
  }

  // 2. 多模态视觉模型支持判断 (VL 系列等)
  if (/(?:deepseek.*(?:-vl|_vl|\bvl\b))/i.test(modelId)) {
    return true
  }

  // 3. 模型列表中的显式配置
  if (Array.isArray(aiConfig.models)) {
    const found = aiConfig.models.find(m => m.id === aiConfig.model)
    if (found && typeof found.supportsVision === 'boolean') {
      return found.supportsVision
    }
  }

  // 4. 预设模型库中的匹配
  for (const p of PRESET_PROVIDERS) {
    const found = (p.models || []).find(m => m.id === aiConfig.model)
    if (found && typeof found.supportsVision === 'boolean') {
      return found.supportsVision
    }
  }

  // 5. 通用多模态模型名模式识别 (GPT-4o, Claude 3.5 Sonnet, Gemini, Qwen-VL, GLM-4V 等)
  if (/(?:gpt-4o|gpt-4-turbo|gpt-4-vision|vision|\bvl\b|qwen.*vl|glm-4v|internvl|minicpm-v|llava|claude-3|gemini|pixtral|qvq)/i.test(modelId)) {
    return true
  }

  return false
}

/**
 * 规范化并纠偏通知日期与截止时间
 * 1. 自动对齐 YYYY-MM-DD 格式
 * 2. 补全月日简写（如 "9月23日" 自动补充参考年份）
 * 3. 核心纠偏：若 LLM 幻觉产生过往年份（如 2025/2024 等早于当前参考年份 2026），自动纠偏为当前年份
 * 4. 时序校验：若截止日期早于生效日期且跨年（如12月到次年1月），自动将截止年份递增；若同一月份截止日早于开始日，则至少保障年份一致
 * @param {string} startDateRaw 
 * @param {string} endDateRaw 
 * @param {string} referenceDate 基准参考日期 (YYYY-MM-DD)
 * @returns {{ start_date: string, end_date: string }}
 */
export function normalizeNoticeDates(startDateRaw, endDateRaw, referenceDate = shanghaiToday()) {
  const currentYear = parseInt(String(referenceDate || '').slice(0, 4), 10) || 2026

  function daysInMonth(year, month) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate()
  }

  function isValidCalendarDate(year, month, day) {
    if (!Number.isInteger(year) || year < 1900 || year > 2100) return false
    if (!Number.isInteger(month) || month < 1 || month > 12) return false
    if (!Number.isInteger(day) || day < 1 || day > 31) return false
    const dt = new Date(Date.UTC(year, month - 1, day))
    return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day
  }

  function setYearSafe(part, nextYear) {
    const mNum = parseInt(part.m, 10)
    const dNum = Math.min(parseInt(part.day, 10), daysInMonth(nextYear, mNum))
    part.y = nextYear
    part.day = String(dNum).padStart(2, '0')
  }

  function parsePart(d) {
    if (!d || typeof d !== 'string') return null
    const clean = d.replace(/[/.]/g, '-').trim()
    const fullMatch = clean.match(/(\d{4})[-年](\d{1,2})[-月](\d{1,2})(?:日)?/)
    if (fullMatch) {
      const y = parseInt(fullMatch[1], 10)
      const mNum = parseInt(fullMatch[2], 10)
      const dNum = parseInt(fullMatch[3], 10)
      if (!isValidCalendarDate(y, mNum, dNum)) return null
      return {
        y,
        m: String(mNum).padStart(2, '0'),
        day: String(dNum).padStart(2, '0')
      }
    }
    const mdMatch = clean.match(/(?:^|[^\d])(\d{1,2})[-月](\d{1,2})(?:日)?/)
    if (mdMatch) {
      const mNum = parseInt(mdMatch[1], 10)
      const dNum = parseInt(mdMatch[2], 10)
      if (!isValidCalendarDate(currentYear, mNum, dNum)) return null
      return {
        y: currentYear,
        m: String(mNum).padStart(2, '0'),
        day: String(dNum).padStart(2, '0')
      }
    }
    return null
  }

  let start = parsePart(startDateRaw)
  let end = parsePart(endDateRaw)

  if (start && start.y < currentYear) {
    setYearSafe(start, currentYear)
  }
  const startDateStr = start ? `${start.y}-${start.m}-${start.day}` : referenceDate

  let endDateStr = ''
  if (end) {
    if (end.y < currentYear) {
      setYearSafe(end, currentYear)
    }
    if (start && end.y < start.y) {
      setYearSafe(end, start.y)
    }
    if (start && parseInt(end.m, 10) < parseInt(start.m, 10) && `${end.y}-${end.m}-${end.day}` < startDateStr) {
      setYearSafe(end, start.y + 1)
    }
    endDateStr = `${end.y}-${end.m}-${end.day}`
  }

  return {
    start_date: startDateStr,
    end_date: endDateStr
  }
}

