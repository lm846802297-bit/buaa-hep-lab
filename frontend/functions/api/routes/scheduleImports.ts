import { Hono } from 'hono';
import { normalizeIsoDate, parsePositiveIntId, readOptionalString, sanitizeSafeUrl, sanitizeAttachmentJson } from '../utils/params';
import { Env, UserRow } from '../types';
import { authMiddleware, canManageSeminars } from '../middleware/auth';
import { scrapeUrlDeep } from '../utils/webScraper';

const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();

function getShanghaiToday(): string {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

const MAX_PENDING_RAW_TEXT_LENGTH = 50000;
const MAX_PENDING_PARSED_DATA_LENGTH = 100000;
const MAX_IMPORT_NOTICE_TITLE_LENGTH = 300;
const MAX_IMPORT_NOTICE_CONTENT_LENGTH = 20000;
const MAX_IMPORT_NOTICE_CATEGORY_LENGTH = 60;
const MAX_IMPORT_TALK_TITLE_LENGTH = 300;
const MAX_IMPORT_TALK_LOCATION_LENGTH = 300;
const MAX_IMPORT_TALK_FIELD_LENGTH = 200;
const MAX_IMPORT_TALK_TIME_LENGTH = 80;
const MAX_IMPORT_TALK_NOTES_LENGTH = 5000;
const MAX_SCRAPE_URL_LENGTH = 2000;
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const MULTILINE_CONTROL_CHAR_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;
const ALLOWED_IMPORT_NOTICE_IMPORTANCES = new Set(['normal', 'important', 'urgent']);

export function sanitizeOrderedDateRange(startValue: unknown, endValue: unknown): { startDate: string; endDate: string } {
  const startDate = normalizeIsoDate(startValue);
  let endDate = normalizeIsoDate(endValue);
  if (startDate && endDate && endDate < startDate) {
    endDate = startDate;
  }
  return { startDate, endDate };
}

app.use('*', authMiddleware);

const pendingImportsTableEnsuredDbs = new WeakSet<D1Database>();
async function ensurePendingImportsTable(db: D1Database) {
  if (pendingImportsTableEnsuredDbs.has(db)) return;
  try {
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS pending_schedule_imports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        raw_text TEXT NOT NULL,
        inferred_type VARCHAR(20) NOT NULL DEFAULT 'talk',
        parsed_data TEXT DEFAULT '{}',
        image_urls TEXT DEFAULT '[]',
        file_attachments TEXT DEFAULT '[]',
        status VARCHAR(20) DEFAULT 'pending',
        created_by_id INTEGER,
        created_by_name VARCHAR(100) DEFAULT '',
        resolved_by_id INTEGER,
        resolved_by_name VARCHAR(100) DEFAULT '',
        target_type VARCHAR(20) DEFAULT '',
        target_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        resolved_at DATETIME
      )
    `).run();
    await db.prepare('CREATE INDEX IF NOT EXISTS idx_pending_imports_status ON pending_schedule_imports(status)').run();
    pendingImportsTableEnsuredDbs.add(db);
  } catch (e) {
    console.warn('ensurePendingImportsTable warning:', e);
  }
}

const importsTalksColumnsEnsuredDbs = new WeakSet<D1Database>();
async function ensureTalksColumns(db: D1Database) {
  if (importsTalksColumnsEnsuredDbs.has(db)) return;
  const cols = [
    "end_date VARCHAR(10) DEFAULT ''",
    "event_type VARCHAR(20) DEFAULT 'talk'",
    "city VARCHAR(100) DEFAULT ''",
    "organizer VARCHAR(200) DEFAULT ''",
    "sub_type VARCHAR(50) DEFAULT ''",
    "abstract_start_date VARCHAR(10) DEFAULT ''",
    "abstract_deadline VARCHAR(10) DEFAULT ''",
    "early_bird_deadline VARCHAR(10) DEFAULT ''",
    "registration_deadline VARCHAR(10) DEFAULT ''",
    "website_url TEXT DEFAULT ''",
    "registration_url TEXT DEFAULT ''",
    "handbook_url TEXT DEFAULT ''",
    "source VARCHAR(200) DEFAULT ''",
    "created_by_id INTEGER DEFAULT 0",
    "updated_at TEXT DEFAULT ''"
  ];
  for (const col of cols) {
    try {
      await db.prepare(`ALTER TABLE observatory_talks ADD COLUMN ${col}`).run();
    } catch {}
  }
  importsTalksColumnsEnsuredDbs.add(db);
}

const importsNoticesTableEnsuredDbs = new WeakSet<D1Database>();
async function ensureNoticesTable(db: D1Database) {
  if (importsNoticesTableEnsuredDbs.has(db)) return;
  try {
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS notices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        category VARCHAR(50) DEFAULT 'general',
        importance VARCHAR(20) DEFAULT 'normal',
        start_date VARCHAR(30) DEFAULT '',
        end_date VARCHAR(30) DEFAULT '',
        attachments TEXT DEFAULT '[]',
        source_email_uid VARCHAR(150) DEFAULT '',
        source_email_subject TEXT DEFAULT '',
        source_email_sender TEXT DEFAULT '',
        created_by_id INTEGER,
        created_by_name VARCHAR(100) DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();
    importsNoticesTableEnsuredDbs.add(db);
  } catch (e) {
    console.warn('ensureNoticesTable warning:', e);
  }
}

/**
 * 获取待处理队列列表及统计数量
 */
app.get('/pending', async (c) => {
  await ensurePendingImportsTable(c.env.DB);
  try {
    const { results } = await c.env.DB.prepare(
      "SELECT * FROM pending_schedule_imports WHERE status = 'pending' ORDER BY created_at DESC"
    ).all();

    const list = (results || []).map((row: any) => {
      let parsedData = {};
      let imageUrls = [];
      let fileAttachments = [];
      try {
        parsedData = typeof row.parsed_data === 'string' ? JSON.parse(row.parsed_data || '{}') : (row.parsed_data || {});
      } catch {}
      try {
        imageUrls = typeof row.image_urls === 'string' ? JSON.parse(row.image_urls || '[]') : (row.image_urls || []);
      } catch {}
      try {
        fileAttachments = typeof row.file_attachments === 'string' ? JSON.parse(row.file_attachments || '[]') : (row.file_attachments || []);
      } catch {}

      return {
        ...row,
        parsed_data: parsedData,
        image_urls: Array.isArray(imageUrls) ? imageUrls : [],
        file_attachments: Array.isArray(fileAttachments) ? fileAttachments : []
      };
    });

    return c.json({
      list,
      total: list.length
    });
  } catch (err: any) {
    console.error('Get pending imports error:', err);
    return c.json({ detail: '获取待处理导入列表失败' }, 500);
  }
});

/**
 * 提交新的待处理文本导入草稿
 */
app.post('/pending', async (c) => {
  const user = c.get('user');
  await ensurePendingImportsTable(c.env.DB);

  try {
    const body = await c.req.json().catch(() => ({}));
    if (
      (body.raw_text !== undefined && body.raw_text !== null && typeof body.raw_text !== 'string') ||
      (body.inferred_type !== undefined && body.inferred_type !== null && typeof body.inferred_type !== 'string')
    ) {
      return c.json({ detail: '待处理导入字段类型无效' }, 400);
    }
    const rawText = readOptionalString(body.raw_text);
    if (rawText.length > MAX_PENDING_RAW_TEXT_LENGTH) {
      return c.json({ detail: `导入文本过长，请控制在 ${MAX_PENDING_RAW_TEXT_LENGTH} 字符以内` }, 400);
    }
    if (MULTILINE_CONTROL_CHAR_RE.test(rawText)) {
      return c.json({ detail: '导入文本包含无效控制字符' }, 400);
    }
    const inferredType = (readOptionalString(body.inferred_type, 'talk') || 'talk').toLowerCase();
    if (CONTROL_CHAR_RE.test(inferredType)) {
      return c.json({ detail: '导入类型包含无效控制字符' }, 400);
    }
    let parsedData = '{}';
    if (typeof body.parsed_data === 'string') {
      const trimmedParsed = body.parsed_data.trim() || '{}';
      try {
        const validated = JSON.parse(trimmedParsed);
        if (!validated || typeof validated !== 'object' || Array.isArray(validated)) {
          return c.json({ detail: '解析数据格式无效' }, 400);
        }
        parsedData = JSON.stringify(validated);
      } catch {
        return c.json({ detail: '解析数据格式无效' }, 400);
      }
    } else if (body.parsed_data !== undefined && body.parsed_data !== null) {
      if (typeof body.parsed_data !== 'object' || Array.isArray(body.parsed_data)) {
        return c.json({ detail: '解析数据格式无效' }, 400);
      }
      parsedData = JSON.stringify(body.parsed_data);
    }
    if (parsedData.length > MAX_PENDING_PARSED_DATA_LENGTH) {
      return c.json({ detail: '解析数据过大，请精简后重试' }, 400);
    }
    const imageUrlsJson = sanitizeAttachmentJson(body.image_urls);
    const fileAttachmentsJson = sanitizeAttachmentJson(body.file_attachments);
    if (imageUrlsJson === null || fileAttachmentsJson === null) {
      return c.json({ detail: '附件或海报链接格式无效，仅支持 http(s) 网址或站内附件路径' }, 400);
    }
    const parsedImages = JSON.parse(imageUrlsJson);
    const parsedFiles = JSON.parse(fileAttachmentsJson);

    const hasImages = Array.isArray(parsedImages) && parsedImages.length > 0;
    const hasFiles = Array.isArray(parsedFiles) && parsedFiles.length > 0;

    if (!rawText && !hasImages && !hasFiles) {
      return c.json({ detail: '请提供需要识别导入的内容（文本、海报图片或附件文件）' }, 400);
    }

    const effectiveRawText = rawText || (hasImages ? '【随附海报图片】' : (hasFiles ? '【随附附件文件】' : ''));

    const validTypes = ['talk', 'conference', 'notice'];
    const finalType = validTypes.includes(inferredType) ? inferredType : 'talk';

    const creatorName = (user.real_name || user.name || user.email || '组员').trim();

    const insertRes = await c.env.DB.prepare(`
      INSERT INTO pending_schedule_imports (
        raw_text, inferred_type, parsed_data, image_urls, file_attachments,
        status, created_by_id, created_by_name, created_at
      ) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, datetime('now'))
    `).bind(
      effectiveRawText,
      finalType,
      parsedData,
      imageUrlsJson,
      fileAttachmentsJson,
      user.id || 0,
      creatorName
    ).run();

    const insertedId = insertRes.meta?.last_row_id;
    const createdRow = insertedId ? await c.env.DB.prepare('SELECT * FROM pending_schedule_imports WHERE id = ?').bind(insertedId).first() : null;

    return c.json({
      message: '已成功提交至待处理队列，等待管理员或其他成员进行 AI 识别填充。',
      item: createdRow || { id: insertedId, inferred_type: finalType, raw_text: effectiveRawText }
    }, 201);
  } catch (err: any) {
    console.error('Pending submit error:', err);
    return c.json({ detail: '提交至待处理队列失败' }, 500);
  }
});

app.post('/:id/resolve', async (c) => {
  const user = c.get('user');
  await ensurePendingImportsTable(c.env.DB);
  await ensureTalksColumns(c.env.DB);
  await ensureNoticesTable(c.env.DB);

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) {
    return c.json({ detail: '无效的待处理项 ID' }, 400);
  }

  const pendingItem = await c.env.DB.prepare('SELECT * FROM pending_schedule_imports WHERE id = ?').bind(id).first<any>();
  if (!pendingItem) {
    return c.json({ detail: '未找到该待处理导入记录' }, 404);
  }
  if (pendingItem.status === 'completed' || pendingItem.status !== 'pending') {
    return c.json({ detail: '该待处理条目正在处理或已审核发布，请勿重复提交' }, 409);
  }

  const body = await c.req.json().catch(() => ({}));
  if (body.target_type !== undefined && body.target_type !== null && typeof body.target_type !== 'string') {
    return c.json({ detail: '目标类型字段无效' }, 400);
  }
  const targetType = (readOptionalString(body.target_type) || readOptionalString(pendingItem.inferred_type, 'talk') || 'talk').toLowerCase();
  if (!['talk', 'conference', 'notice'].includes(targetType)) {
    return c.json({ detail: '目标类型字段无效' }, 400);
  }
  if (body.data !== undefined && body.data !== null && (typeof body.data !== 'object' || Array.isArray(body.data))) {
    return c.json({ detail: '待审核条目数据格式无效，须为对象' }, 400);
  }
  const cardData = body.data && typeof body.data === 'object' && !Array.isArray(body.data) ? body.data : {};

  // 先完成输入校验，再通过原子状态锁防止并发双击重复发布
  let noticeFields: {
    title: string;
    content: string;
    category: string;
    importance: string;
    startDate: string;
    endDate: string;
    attachments: string;
  } | null = null;
  const resolverName = (user.real_name || user.name || user.email || '组员').trim();
  let talkFields: {
    date: string;
    effectiveEndDate: string;
    effectiveTime: string;
    title: string;
    speaker: string;
    location: string;
    posterUrl: string;
    notes: string;
    eventType: string;
    city: string;
    organizer: string;
    subType: string;
    abstractStartDate: string;
    abstractDeadline: string;
    earlyBirdDeadline: string;
    registrationDeadline: string;
    websiteUrl: string;
    registrationUrl: string;
    handbookUrl: string;
    source: string;
  } | null = null;

  if (targetType === 'notice') {
    const title = readOptionalString(cardData.title);
    const content = readOptionalString(cardData.content) || readOptionalString(pendingItem.raw_text);
    const category = readOptionalString(cardData.category, 'general') || 'general';
    const rawImportance = readOptionalString(cardData.importance, 'normal') || 'normal';
    const importance = ALLOWED_IMPORT_NOTICE_IMPORTANCES.has(rawImportance) ? rawImportance : 'normal';
    const { startDate, endDate } = sanitizeOrderedDateRange(cardData.start_date, cardData.end_date);
    const attachments = sanitizeAttachmentJson(cardData.attachments);
    if (attachments === null) {
      return c.json({ detail: '通知附件链接格式无效，仅支持 http(s) 网址或站内附件路径' }, 400);
    }
    if (!title) {
      return c.json({ detail: '通知标题不能为空' }, 400);
    }
    if (!content) {
      return c.json({ detail: '通知内容不能为空' }, 400);
    }
    if (
      title.length > MAX_IMPORT_NOTICE_TITLE_LENGTH ||
      content.length > MAX_IMPORT_NOTICE_CONTENT_LENGTH ||
      category.length > MAX_IMPORT_NOTICE_CATEGORY_LENGTH
    ) {
      return c.json({ detail: '通知字段长度超出限制' }, 400);
    }
    if (CONTROL_CHAR_RE.test(title) || CONTROL_CHAR_RE.test(category) || MULTILINE_CONTROL_CHAR_RE.test(content)) {
      return c.json({ detail: '通知字段包含无效控制字符' }, 400);
    }
    noticeFields = { title, content, category, importance, startDate, endDate, attachments };
  } else {
    const posterUrl = sanitizeSafeUrl(cardData.poster_url);
    const websiteUrl = sanitizeSafeUrl(cardData.website_url);
    const registrationUrl = sanitizeSafeUrl(cardData.registration_url);
    const handbookUrl = sanitizeSafeUrl(cardData.handbook_url);
    if (posterUrl === null || websiteUrl === null || registrationUrl === null || handbookUrl === null) {
      return c.json({ detail: '活动海报或链接格式无效，仅支持 http(s) 网址或站内附件路径' }, 400);
    }
    const isConference = targetType === 'conference';
    const eventType = isConference ? 'conference' : 'talk';
    const title = readOptionalString(cardData.title) || (isConference ? '学术会议' : '学术报告');
    const date = normalizeIsoDate(cardData.date) || getShanghaiToday();
    const rawEndDate = isConference ? (normalizeIsoDate(cardData.end_date) || date) : '';
    const effectiveEndDate = isConference ? (rawEndDate < date ? date : rawEndDate) : '';
    const effectiveTime = isConference ? (readOptionalString(cardData.time) || '全天') : (readOptionalString(cardData.time) || '10:00');
    const speaker = isConference ? '' : readOptionalString(cardData.speaker);
    const location = readOptionalString(cardData.location);
    const notes = readOptionalString(cardData.notes) || readOptionalString(pendingItem.raw_text);
    const city = isConference ? readOptionalString(cardData.city) : '';
    const organizer = isConference ? readOptionalString(cardData.organizer) : '';
    const subType = isConference ? (readOptionalString(cardData.sub_type) || '研讨会') : '';
    const abstractStartDate = isConference ? normalizeIsoDate(cardData.abstract_start_date) : '';
    const abstractDeadline = isConference ? normalizeIsoDate(cardData.abstract_deadline) : '';
    const earlyBirdDeadline = isConference ? normalizeIsoDate(cardData.early_bird_deadline) : '';
    const registrationDeadline = isConference ? normalizeIsoDate(cardData.registration_deadline) : '';
    const source = readOptionalString(cardData.source) || `手动粘贴导入 (${resolverName})`;

    if (
      title.length > MAX_IMPORT_TALK_TITLE_LENGTH ||
      location.length > MAX_IMPORT_TALK_LOCATION_LENGTH ||
      effectiveTime.length > MAX_IMPORT_TALK_TIME_LENGTH ||
      speaker.length > MAX_IMPORT_TALK_FIELD_LENGTH ||
      city.length > MAX_IMPORT_TALK_FIELD_LENGTH ||
      organizer.length > MAX_IMPORT_TALK_FIELD_LENGTH ||
      subType.length > MAX_IMPORT_TALK_FIELD_LENGTH ||
      source.length > MAX_IMPORT_TALK_FIELD_LENGTH ||
      notes.length > MAX_IMPORT_TALK_NOTES_LENGTH
    ) {
      return c.json({ detail: '活动字段长度超出限制' }, 400);
    }
    if (
      [title, effectiveTime, speaker, location, city, organizer, subType, source].some((v) => CONTROL_CHAR_RE.test(v)) ||
      MULTILINE_CONTROL_CHAR_RE.test(notes)
    ) {
      return c.json({ detail: '活动字段包含无效控制字符' }, 400);
    }

    talkFields = {
      date,
      effectiveEndDate,
      effectiveTime,
      title,
      speaker,
      location,
      posterUrl,
      notes,
      eventType,
      city,
      organizer,
      subType,
      abstractStartDate,
      abstractDeadline,
      earlyBirdDeadline,
      registrationDeadline,
      websiteUrl,
      registrationUrl,
      handbookUrl,
      source,
    };
  }

  const claimRes = await c.env.DB.prepare(
    "UPDATE pending_schedule_imports SET status = 'resolving' WHERE id = ? AND status = 'pending'"
  ).bind(id).run();
  if (!claimRes.meta?.changes) {
    return c.json({ detail: '该待处理条目正在处理或已审核发布，请勿重复提交' }, 409);
  }

  let targetId: number | null = null;

  try {
    if (targetType === 'notice' && noticeFields) {
      // 写入 notices 表
      const insertNoticeRes = await c.env.DB.prepare(`
        INSERT INTO notices (
          title, content, category, importance, start_date, end_date,
          attachments, created_by_id, created_by_name, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `).bind(
        noticeFields.title,
        noticeFields.content,
        noticeFields.category,
        noticeFields.importance,
        noticeFields.startDate,
        noticeFields.endDate,
        noticeFields.attachments,
        user.id || 0,
        resolverName
      ).run();

      targetId = insertNoticeRes.meta?.last_row_id;
    } else if (talkFields) {
      // 写入 observatory_talks 表 (报告或会议)
      const insertTalkRes = await c.env.DB.prepare(`
        INSERT INTO observatory_talks (
          date, end_date, time, title, speaker, location, poster_url, notes, event_type,
          city, organizer, sub_type, abstract_start_date, abstract_deadline, early_bird_deadline, registration_deadline,
          website_url, registration_url, handbook_url, source, created_by_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `).bind(
        talkFields.date,
        talkFields.effectiveEndDate,
        talkFields.effectiveTime,
        talkFields.title,
        talkFields.speaker,
        talkFields.location,
        talkFields.posterUrl,
        talkFields.notes,
        talkFields.eventType,
        talkFields.city,
        talkFields.organizer,
        talkFields.subType,
        talkFields.abstractStartDate,
        talkFields.abstractDeadline,
        talkFields.earlyBirdDeadline,
        talkFields.registrationDeadline,
        talkFields.websiteUrl,
        talkFields.registrationUrl,
        talkFields.handbookUrl,
        talkFields.source,
        user.id || 0
      ).run();

      targetId = insertTalkRes.meta?.last_row_id;
    }

    // 更新 pending_schedule_imports 表状态为 completed
    await c.env.DB.prepare(`
      UPDATE pending_schedule_imports
      SET status = 'completed',
          resolved_by_id = ?,
          resolved_by_name = ?,
          target_type = ?,
          target_id = ?,
          resolved_at = datetime('now')
      WHERE id = ?
    `).bind(
      user.id || 0,
      resolverName,
      targetType,
      targetId || null,
      id
    ).run();

    return c.json({
      success: true,
      message: '已成功审核并正式发布！',
      target_type: targetType,
      target_id: targetId
    });
  } catch (err: any) {
    if (targetId === null) {
      await c.env.DB.prepare(
        "UPDATE pending_schedule_imports SET status = 'pending' WHERE id = ? AND status = 'resolving'"
      ).bind(id).run().catch(() => {});
    }
    console.error('Resolve error:', err);
    return c.json({ detail: '发布入库失败' }, 500);
  }
});

/**
 * 删除/废弃待处理项
 */
app.delete('/:id', async (c) => {
  const user = c.get('user');
  await ensurePendingImportsTable(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) {
    return c.json({ detail: '无效的待处理项 ID' }, 400);
  }

  const existing = await c.env.DB.prepare(
    'SELECT id, created_by_id FROM pending_schedule_imports WHERE id = ?'
  ).bind(id).first<{ id: number; created_by_id: number | null }>();
  if (!existing) {
    return c.json({ detail: '未找到该待处理导入记录' }, 404);
  }
  if (user.role !== 'admin' && !canManageSeminars(user) && existing.created_by_id !== user.id) {
    return c.json({ detail: '仅创建者、组会管理员或系统管理员可删除该待处理条目' }, 403);
  }

  await c.env.DB.prepare('DELETE FROM pending_schedule_imports WHERE id = ?').bind(id).run();
  return c.json({ success: true, message: '待处理条目已移除' });
});

/**
 * 抓取会议/学术报告官网或报名链接，深度提取页面信息与海报
 */
app.post('/scrape-url', async (c) => {
  let body: any = {};
  try {
    body = await c.req.json().catch(() => ({}));
  } catch {
    return c.json({ detail: '请求体格式错误' }, 400);
  }

  if (body.url !== undefined && body.url !== null && typeof body.url !== 'string') {
    return c.json({ detail: '网址链接必须为字符串' }, 400);
  }
  const targetUrl = readOptionalString(body.url);
  if (!targetUrl) {
    return c.json({ detail: '请提供待抓取的网址链接' }, 400);
  }
  if (targetUrl.length > MAX_SCRAPE_URL_LENGTH) {
    return c.json({ detail: `待抓取网址长度不能超过 ${MAX_SCRAPE_URL_LENGTH} 个字符` }, 400);
  }
  if (CONTROL_CHAR_RE.test(targetUrl)) {
    return c.json({ detail: '待抓取网址包含无效控制字符' }, 400);
  }

  const allowedHosts = (c.env.SCRAPER_ALLOWED_HOSTS || '')
    .split(',')
    .map((host) => host.trim().toLowerCase().replace(/\.$/, ''))
    .filter(Boolean);

  if (allowedHosts.length === 0) {
    return c.json({
      detail: '网页抓取功能尚未配置可信域名白名单，请联系管理员配置 SCRAPER_ALLOWED_HOSTS。',
    }, 503);
  }

  const result = await scrapeUrlDeep(targetUrl, allowedHosts);
  if (!result.success) {
    return c.json({ detail: result.error || '抓取网页失败' }, 400);
  }

  return c.json(result);
});

export default app;
