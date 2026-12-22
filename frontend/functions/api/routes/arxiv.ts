import { Hono } from 'hono';
import { Env, UserRow } from '../types';
import { authMiddleware } from '../middleware/auth';
import { fetchWithTimeout, parsePositiveIntId, parseNonNegativeInt, readOptionalString, safeDecodeURIComponent, sanitizeSafeUrl } from '../utils/params';

const MAX_ARXIV_ID_LENGTH = 100;
const MAX_PAPER_TITLE_LENGTH = 500;
const MAX_PAPER_ABSTRACT_LENGTH = 20000;
const MAX_PAPER_COMMENT_LENGTH = 2000;
const MAX_PAPER_JOURNAL_LENGTH = 200;
const MAX_PAPER_CATEGORY_LENGTH = 80;
const MAX_PAPER_AUTHORS_JSON_LENGTH = 8000;
const ALLOWED_RECOMMEND_VISIBILITIES = new Set(['public', 'direct']);
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const MULTILINE_CONTROL_CHAR_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;

const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();

export function getPublicArxivId(rawId: string): string | null {
  const id = extractArxivId(rawId);
  if (!id) return null;
  return /^(?:\d{4}\.\d{4,5}(?:v\d+)?|[a-zA-Z-]+(?:\.[a-zA-Z]+)?\/\d{7})$/.test(id) ? id : null;
}

app.use('*', async (c, next) => {
  const path = c.req.path;
  if (path.includes('/proxy-markdown') || path.includes('/proxy-pdf')) {
    return next();
  }
  return authMiddleware(c, next);
});

import { extractArxivId, extractAllArxivIds, extractDoi, fetchArxivMetadata, fetchDoiMetadata, ensureArxivSeminarIdColumn, ensureArxivTranslationColumns, ensureArxivFeedViewsTable, decodeHtmlEntities } from '../utils/papers';
import {
  ARXIV_COMMON_CATEGORIES,
  ARXIV_DIRECTION_PRESETS,
  ensureArxivDiscoveryTables,
  extractStrictBaseArxivId,
  fetchArxivDiscoveryCandidates,
  normalizeBaseArxivId,
  normalizeInterestPreferences,
  parseInterestRow,
  rankRecommendedPapers,
} from '../utils/arxivDiscovery';

function getBeijingDateStr(): string {
  const d = new Date();
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(d);
}

function getBeijingDateFromTimestamp(timestampStr: string): string {
  if (!timestampStr) return '';
  let str = String(timestampStr).trim();
  if (str && !str.endsWith('Z') && !str.includes('+')) {
    str = str.replace(' ', 'T') + 'Z';
  }
  const d = new Date(str);
  if (isNaN(d.getTime())) return '';
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(d);
}

app.post('/preview', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const input = readOptionalString(body.url_or_id);
  if (MULTILINE_CONTROL_CHAR_RE.test(input)) {
    return c.json({ detail: '输入包含无效控制字符' }, 400);
  }

  // 1. 若输入中包含多篇 arXiv 编号或链接，批量抓取并返回
  const allArxivIds = extractAllArxivIds(input);
  if (allArxivIds.length > 1) {
    try {
      const results = await Promise.allSettled(
        allArxivIds.map(async (id) => {
          return await fetchArxivMetadata(id);
        })
      );
      const papers: any[] = [];
      for (let i = 0; i < results.length; i++) {
        const res = results[i];
        if (res.status === 'fulfilled' && res.value) {
          papers.push(res.value);
        } else {
          papers.push({
            arxiv_id: allArxivIds[i],
            title: `arXiv:${allArxivIds[i]}`,
            authors: [],
            abstract: '',
            published_date: '',
            primary_category: 'astro-ph',
            pdf_url: `https://arxiv.org/pdf/${allArxivIds[i]}.pdf`,
            source_url: `https://arxiv.org/abs/${allArxivIds[i]}`,
            journal: ''
          });
        }
      }
      return c.json({
        is_batch: true,
        count: papers.length,
        papers,
        ...papers[0]
      });
    } catch (e: any) {
      console.error('Batch arXiv metadata fetch failed:', e);
      return c.json({ detail: '批量抓取 arXiv 文献失败，请检查编号或稍后重试' }, 400);
    }
  }

  const doi = extractDoi(input);
  if (doi && !input.includes('arxiv.org')) {
    try {
      const data = await fetchDoiMetadata(doi);
      return c.json(data);
    } catch (e: any) {
      // Fallback if Crossref fails
    }
  }

  const arxivId = allArxivIds[0] || extractArxivId(input);
  if (arxivId) {
    try {
      const data = await fetchArxivMetadata(arxivId);
      return c.json(data);
    } catch (e: any) {
      console.error('Single arXiv metadata fetch failed:', e);
      return c.json({ detail: '抓取 arXiv 文献失败，请检查编号或稍后重试' }, 400);
    }
  }

  if (doi) {
    try {
      const data = await fetchDoiMetadata(doi);
      return c.json(data);
    } catch (e: any) {
      console.error('DOI metadata fetch failed:', e);
      return c.json({ detail: '抓取 DOI 元数据失败，请检查链接或稍后重试' }, 400);
    }
  }

  return c.json({ detail: '未能识别有效的 arXiv ID 或 DOI 链接' }, 400);
});

async function canUserViewPaper(db: any, paperId: number, paperOwnerId: number, userId: number): Promise<boolean> {
  const audience = await db.prepare('SELECT paper_id FROM recommendation_audiences WHERE paper_id = ?').bind(paperId).first();
  if (!audience) return true;
  if (paperOwnerId === userId) return true;
  const recipient = await db.prepare('SELECT user_id FROM recommendation_recipients WHERE paper_id = ? AND user_id = ?').bind(paperId, userId).first();
  return Boolean(recipient);
}

async function syncLibraryRecommendationAccess(db: D1Database, libraryId: number) {
  const sources = await db.prepare('SELECT is_public, user_ids FROM library_recommendation_sources WHERE library_id = ?').bind(libraryId).all<{ is_public: number; user_ids: string }>();
  const rows = sources.results || [];
  const hasPublic = rows.some((r: any) => r.is_public === 1);
  if (hasPublic) {
    await db.prepare('UPDATE library_papers SET from_recommendation = 1 WHERE id = ?').bind(libraryId).run();
  } else {
    await db.prepare('UPDATE library_papers SET from_recommendation = 0 WHERE id = ?').bind(libraryId).run();
  }

  const accessUserIds = new Set<number>();
  for (const r of rows) {
    if (r.is_public === 0 && r.user_ids) {
      try {
        const uids: number[] = JSON.parse(r.user_ids);
        if (Array.isArray(uids)) {
          uids.forEach(uid => accessUserIds.add(uid));
        }
      } catch {}
    }
  }

  const accessBatch = [
    db.prepare('DELETE FROM library_access WHERE paper_id = ?').bind(libraryId),
    ...Array.from(accessUserIds).map((uid) =>
      db.prepare('INSERT OR IGNORE INTO library_access (paper_id, user_id) VALUES (?, ?)').bind(libraryId, uid)
    ),
  ];
  await db.batch(accessBatch);
}

async function formatPaperOut(db: D1Database, p: any, currentUserId: number) {
  let authorsList: string[] = [];
  try {
    authorsList = typeof p.authors === 'string' ? JSON.parse(p.authors) : (p.authors || []);
  } catch {
    authorsList = [String(p.authors || '')];
  }

  // Check if private audience
  const audience = await db.prepare('SELECT paper_id FROM recommendation_audiences WHERE paper_id = ?').bind(p.id).first();
  const isDirect = Boolean(audience);

  let recipients: any[] = [];
  if (isDirect) {
    const { results } = await db.prepare(
      `SELECT u.id, u.name, u.real_name, u.role, u.identity 
       FROM recommendation_recipients rr
       JOIN users u ON u.id = rr.user_id
       WHERE rr.paper_id = ?`
    ).bind(p.id).all();
    recipients = results || [];
  }

  // is_read_by_me (privacy: do not expose aggregate read counts)
  const isReadRow = await db.prepare(
    'SELECT 1 FROM paper_read_marks WHERE paper_id = ? AND user_id = ?'
  ).bind(p.id, currentUserId).first();
  const isReadByMe = Boolean(isReadRow);
  const readCount = 0;

  // Like count & is_liked_by_me
  const likeCountRow = await db.prepare(
    'SELECT count(*) as cnt FROM paper_likes WHERE paper_id = ?'
  ).bind(p.id).first<{ cnt: number }>();
  const likeCount = likeCountRow?.cnt || 0;

  const isLikedRow = await db.prepare(
    'SELECT 1 FROM paper_likes WHERE paper_id = ? AND user_id = ?'
  ).bind(p.id, currentUserId).first();
  const isLikedByMe = Boolean(isLikedRow);

  const recommender = {
    id: p.recommended_by_id,
    name: p.recommender_name || '',
    real_name: p.recommender_real_name || '',
    role: p.recommender_role || 'student',
    identity: p.recommender_identity || 'student',
    avatar: p.recommender_avatar || null,
  };

  // Self-heal/fallback category if missing
  let primaryCategory = (p.primary_category || '').trim();
  let journalName = (p.journal || '').trim();
  if (!primaryCategory && !journalName && p.arxiv_id) {
    const libRow = await db.prepare("SELECT primary_category, journal FROM library_papers WHERE arxiv_id = ? AND primary_category IS NOT NULL AND primary_category != '' LIMIT 1")
      .bind(p.arxiv_id)
      .first<{ primary_category: string; journal: string }>();
    if (libRow?.primary_category) {
      primaryCategory = libRow.primary_category;
      if (!journalName && libRow.journal) journalName = libRow.journal;
    }
  }

  let targetSeminarId = p.effective_seminar_id !== undefined ? p.effective_seminar_id : (p.seminar_id || null);
  let targetSeminarDate = p.seminar_date || null;
  if (!targetSeminarId && p.arxiv_id) {
    const cleanId = String(p.arxiv_id).replace(/^arXiv:/i, '').replace(/v\d+$/, '');
    const sp = await db.prepare(
      `SELECT seminar_id FROM seminar_presentations 
       WHERE (arxiv_id = ? OR arxiv_id = ? OR arxiv_id = ?) AND arxiv_id != '' 
       ORDER BY id DESC LIMIT 1`
    ).bind(p.arxiv_id, cleanId, `arXiv:${cleanId}`).first<{ seminar_id: number }>();
    if (sp?.seminar_id) {
      targetSeminarId = sp.seminar_id;
    }
  }
  if (targetSeminarId && !targetSeminarDate) {
    const sem = await db.prepare('SELECT date FROM seminar_schedules WHERE id = ?').bind(targetSeminarId).first<{ date: string }>();
    if (sem?.date) {
      targetSeminarDate = sem.date;
    }
  }
  const todayStr = getBeijingDateStr();
  const isSeminarToday = Boolean(targetSeminarId && targetSeminarDate && targetSeminarDate === todayStr);
  const paperRecommendDate = getBeijingDateFromTimestamp(p.created_at);
  const isRecommendedToday = Boolean(paperRecommendDate && paperRecommendDate === todayStr);
  const isTeacherPinned = Boolean(p.is_pinned && recommender.identity === 'teacher' && isRecommendedToday);
  const effectiveIsPinned = isTeacherPinned || isSeminarToday;

  return {
    id: p.id,
    arxiv_id: p.arxiv_id,
    title: decodeHtmlEntities(p.title || ''),
    journal: journalName,
    source_url: p.source_url || '',
    authors: authorsList,
    abstract: decodeHtmlEntities(p.abstract || ''),
    primary_category: primaryCategory,
    published_date: p.published_date || '',
    pdf_url: p.pdf_url || '',
    recommend_comment: decodeHtmlEntities(p.recommend_comment || ''),
    is_pinned: effectiveIsPinned,
    is_teacher_pinned: isTeacherPinned,
    is_seminar_today: isSeminarToday,
    seminar_id: targetSeminarId ? Number(targetSeminarId) : null,
    seminar_date: targetSeminarDate,
    created_at: p.created_at || '',
    recommend_date: paperRecommendDate,
    is_recommended_today: isRecommendedToday,
    visibility: isDirect ? 'direct' : 'public',
    recommender,
    recipients,
    read_count: readCount,
    is_read_by_me: isReadByMe,
    is_read: isReadByMe,
    like_count: likeCount,
    is_liked_by_me: isLikedByMe,
    is_liked: isLikedByMe,
    title_zh: decodeHtmlEntities(p.title_zh || ''),
    abstract_zh: decodeHtmlEntities(p.abstract_zh || ''),
    translated_by_id: p.translated_by_id || null,
    translated_at: p.translated_at || '',
  };
}

app.post('/recommend', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));

  const arxiv_id = readOptionalString(body.arxiv_id);
  const title = readOptionalString(body.title);
  const authors = Array.isArray(body.authors)
    ? JSON.stringify(body.authors.filter((a: unknown): a is string => typeof a === 'string').map((a: string) => a.trim()).filter(Boolean))
    : (typeof body.authors === 'string' && body.authors.trim() ? body.authors : '[]');
  const abstract = typeof body.abstract === 'string' ? body.abstract : '';
  let primary_category = readOptionalString(body.primary_category);
  const published_date = readOptionalString(body.published_date);
  const pdf_url = sanitizeSafeUrl(body.pdf_url);
  const recommend_comment = typeof body.recommend_comment === 'string' ? body.recommend_comment : '';
  let journal = readOptionalString(body.journal);
  const source_url = sanitizeSafeUrl(body.source_url);
  if (pdf_url === null || source_url === null) {
    return c.json({ detail: '论文链接格式无效，仅支持 http(s) 网址或站内附件路径' }, 400);
  }

  // 严格按学术身份：只有导师推荐才标记为导师重点，学生管理员推送仍为普通推荐
  const is_teacher = user.identity === 'teacher';
  const is_pinned = is_teacher ? 1 : 0;

  const visibility = typeof body.visibility === 'string' && body.visibility.trim()
    ? body.visibility.trim()
    : (body.is_public === false ? 'direct' : 'public');
  const is_direct = visibility === 'direct';
  const recipient_ids: number[] = Array.isArray(body.recipient_ids)
    ? Array.from(new Set(body.recipient_ids.map((id: unknown) => parsePositiveIntId(id as any)).filter((id: number | null): id is number => id !== null)))
    : [];

  if (!arxiv_id || !title) {
    return c.json({ detail: '论文标识与标题不能为空' }, 400);
  }
  if (!ALLOWED_RECOMMEND_VISIBILITIES.has(visibility)) {
    return c.json({ detail: '无效的可见范围，仅支持 public 或 direct' }, 400);
  }
  const hasInvalidAuthorCtrl = Array.isArray(body.authors)
    ? body.authors.some((a: unknown) => typeof a === 'string' && CONTROL_CHAR_RE.test(a))
    : (typeof body.authors === 'string' && CONTROL_CHAR_RE.test(body.authors));
  if (
    [arxiv_id, title, primary_category, published_date, journal].some((v) => CONTROL_CHAR_RE.test(v)) ||
    hasInvalidAuthorCtrl ||
    MULTILINE_CONTROL_CHAR_RE.test(abstract) ||
    MULTILINE_CONTROL_CHAR_RE.test(recommend_comment)
  ) {
    return c.json({ detail: '论文推荐字段包含无效控制字符' }, 400);
  }
  if (
    arxiv_id.length > MAX_ARXIV_ID_LENGTH ||
    title.length > MAX_PAPER_TITLE_LENGTH ||
    abstract.length > MAX_PAPER_ABSTRACT_LENGTH ||
    recommend_comment.length > MAX_PAPER_COMMENT_LENGTH ||
    journal.length > MAX_PAPER_JOURNAL_LENGTH ||
    primary_category.length > MAX_PAPER_CATEGORY_LENGTH ||
    authors.length > MAX_PAPER_AUTHORS_JSON_LENGTH
  ) {
    return c.json({ detail: '论文推荐字段长度超出限制' }, 400);
  }

  // 若分类与期刊为空且存在 arXiv 编号，自动抓取补全分类
  if (!primary_category && !journal && arxiv_id) {
    const cleanArxiv = extractArxivId(arxiv_id);
    if (cleanArxiv) {
      try {
        const meta = await fetchArxivMetadata(cleanArxiv);
        if (meta.primary_category) primary_category = meta.primary_category;
        if (!journal && meta.journal) journal = meta.journal;
      } catch {}
    }
  }

  // Insert into arxiv_papers
  const res = await c.env.DB.prepare(
    `INSERT INTO arxiv_papers 
     (arxiv_id, title, authors, abstract, primary_category, published_date, pdf_url, recommended_by_id, recommend_comment, is_pinned, journal, source_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
  ).bind(arxiv_id, title, authors, abstract, primary_category, published_date, pdf_url, user.id, recommend_comment, is_pinned, journal, source_url).run();

  const paperId = res.meta.last_row_id;

  // Handle visibility audience atomically
  if (is_direct) {
    await c.env.DB.batch([
      c.env.DB.prepare('INSERT INTO recommendation_audiences (paper_id) VALUES (?)').bind(paperId),
      ...recipient_ids.map((rId) =>
        c.env.DB.prepare('INSERT OR IGNORE INTO recommendation_recipients (paper_id, user_id) VALUES (?, ?)').bind(paperId, rId)
      ),
    ]);
  }

  // Archive into library_papers if not exists
  let libPaper = await c.env.DB.prepare('SELECT id FROM library_papers WHERE arxiv_id = ?').bind(arxiv_id).first<{ id: number }>();
  if (!libPaper) {
    const libRes = await c.env.DB.prepare(
      `INSERT INTO library_papers 
       (arxiv_id, title, authors, abstract, primary_category, published_date, pdf_url, metadata_status, from_recommendation, journal, source_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'ready', ?, ?, ?, datetime('now'))`
    ).bind(arxiv_id, title, authors, abstract, primary_category, published_date, pdf_url, is_direct ? 0 : 1, journal, source_url).run();
    libPaper = { id: libRes.meta.last_row_id as number };
  } else {
    if (!is_direct) {
      await c.env.DB.prepare('UPDATE library_papers SET from_recommendation = 1 WHERE id = ?').bind(libPaper.id).run();
    }
  }

  // Record recommendation source for library
  const userIdsForSource = is_direct ? Array.from(new Set([user.id, ...recipient_ids])) : [];
  await c.env.DB.prepare(
    `INSERT INTO library_recommendation_sources (library_id, recommendation_id, is_public, user_ids)
     VALUES (?, ?, ?, ?)`
  ).bind(libPaper.id, paperId, is_direct ? 0 : 1, JSON.stringify(userIdsForSource)).run();

  if (is_direct && userIdsForSource.length > 0) {
    await c.env.DB.batch(
      userIdsForSource.map((uid) =>
        c.env.DB.prepare('INSERT OR IGNORE INTO library_access (paper_id, user_id) VALUES (?, ?)').bind(libPaper.id, uid)
      )
    );
  }
  await syncLibraryRecommendationAccess(c.env.DB, libPaper.id);

  await ensureArxivFeedViewsTable(c.env.DB);
  await c.env.DB.prepare(`
    INSERT INTO arxiv_feed_views (user_id, last_paper_id, last_viewed_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(user_id) DO UPDATE SET
      last_paper_id = MAX(COALESCE(arxiv_feed_views.last_paper_id, 0), excluded.last_paper_id),
      last_viewed_at = datetime('now')
  `).bind(user.id, paperId).run().catch(() => {});

  const rawPaper = await c.env.DB.prepare(
    `SELECT p.*, u.name as recommender_name, u.real_name as recommender_real_name, u.role as recommender_role, u.identity as recommender_identity, u.avatar as recommender_avatar
     FROM arxiv_papers p
     JOIN users u ON u.id = p.recommended_by_id
     WHERE p.id = ?`
  ).bind(paperId).first();

  const formatted = await formatPaperOut(c.env.DB, rawPaper, user.id);
  return c.json(formatted);
});

app.get('/feed', async (c) => {
  const user = c.get('user');
  const scope = c.req.query('scope') || 'all';

  await ensureArxivSeminarIdColumn(c.env.DB);
  await ensureArxivTranslationColumns(c.env.DB);
  const todayStr = getBeijingDateStr();

  // 批量并发查询：将原先 O(N) 的 200+ 次串行网络往返缩减为 1 次并行查询
  const [papersRes, audRes, recipRes, readsRes, likesRes, commentsRes] = await Promise.all([
    c.env.DB.prepare(
      `SELECT p.*, 
              COALESCE(
                p.seminar_id,
                (SELECT sp.seminar_id FROM seminar_presentations sp WHERE (sp.arxiv_id = p.arxiv_id OR sp.arxiv_id = REPLACE(p.arxiv_id, 'arXiv:', '')) AND sp.arxiv_id != '' ORDER BY sp.id DESC LIMIT 1),
                (SELECT ss.id FROM seminar_schedules ss WHERE ss.paper_id = p.id ORDER BY ss.id DESC LIMIT 1)
              ) AS effective_seminar_id,
              s.date AS seminar_date,
              u.name as recommender_name, 
              u.real_name as recommender_real_name, 
              u.role as recommender_role, 
              u.identity as recommender_identity, 
              u.avatar as recommender_avatar
       FROM arxiv_papers p
       LEFT JOIN users u ON u.id = p.recommended_by_id
       LEFT JOIN seminar_schedules s ON s.id = COALESCE(
         p.seminar_id,
         (SELECT sp2.seminar_id FROM seminar_presentations sp2 WHERE (sp2.arxiv_id = p.arxiv_id OR sp2.arxiv_id = REPLACE(p.arxiv_id, 'arXiv:', '')) AND sp2.arxiv_id != '' ORDER BY sp2.id DESC LIMIT 1),
         (SELECT ss2.id FROM seminar_schedules ss2 WHERE ss2.paper_id = p.id ORDER BY ss2.id DESC LIMIT 1)
       )
       ORDER BY p.id DESC`
    ).all(),
    c.env.DB.prepare('SELECT paper_id FROM recommendation_audiences').all(),
    c.env.DB.prepare(
      `SELECT rr.paper_id, u.id, u.name, u.real_name, u.role, u.identity 
       FROM recommendation_recipients rr
       JOIN users u ON u.id = rr.user_id`
    ).all(),
    c.env.DB.prepare(
      `SELECT paper_id FROM paper_read_marks WHERE user_id = ?`
    ).bind(user.id).all(),
    c.env.DB.prepare(
      `SELECT paper_id, 
              COUNT(*) as cnt, 
              MAX(CASE WHEN user_id = ? THEN 1 ELSE 0 END) as liked_by_me 
       FROM paper_likes 
       GROUP BY paper_id`
    ).bind(user.id).all(),
    c.env.DB.prepare(
      `SELECT c.id, c.paper_id, c.user_id, c.content, c.created_at,
              u.name as user_name, u.real_name as user_real_name, u.nickname as user_nickname,
              u.avatar as user_avatar, u.role as user_role, u.identity as user_identity
       FROM paper_comments c
       JOIN users u ON u.id = c.user_id
       ORDER BY c.id ASC`
    ).all(),
  ]);

  const rawPapers = (papersRes.results || []) as any[];
  const directAudienceSet = new Set(((audRes.results || []) as any[]).map(r => r.paper_id));

  const recipientsMap = new Map<number, any[]>();
  for (const r of ((recipRes.results || []) as any[])) {
    if (!recipientsMap.has(r.paper_id)) recipientsMap.set(r.paper_id, []);
    recipientsMap.get(r.paper_id)!.push({
      id: r.id,
      name: r.name,
      real_name: r.real_name,
      role: r.role,
      identity: r.identity,
    });
  }

  const myReadPaperIds = new Set(((readsRes.results || []) as any[]).map(r => r.paper_id));

  const likesMap = new Map<number, { count: number; isLiked: boolean }>();
  for (const l of ((likesRes.results || []) as any[])) {
    likesMap.set(l.paper_id, { count: l.cnt, isLiked: Boolean(l.liked_by_me) });
  }

  const commentsMap = new Map<number, any[]>();
  for (const c of ((commentsRes.results || []) as any[])) {
    if (!commentsMap.has(c.paper_id)) commentsMap.set(c.paper_id, []);
    let createdIso = String(c.created_at || '').trim();
    if (createdIso && !createdIso.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(createdIso)) {
      createdIso = createdIso.replace(' ', 'T') + 'Z';
    }
    commentsMap.get(c.paper_id)!.push({
      id: c.id,
      paper_id: c.paper_id,
      user_id: c.user_id,
      content: c.content,
      created_at: createdIso,
      user: {
        id: c.user_id,
        name: c.user_name,
        real_name: c.user_real_name,
        nickname: c.user_nickname,
        avatar: c.user_avatar,
        role: c.user_role,
        identity: c.user_identity,
      }
    });
  }

  const formattedList = [];
  for (const p of rawPapers) {
    let authorsList: string[] = [];
    try {
      authorsList = typeof p.authors === 'string' ? JSON.parse(p.authors) : (p.authors || []);
    } catch {
      authorsList = [String(p.authors || '')];
    }

    const isDirect = directAudienceSet.has(p.id);
    const recipients = isDirect ? (recipientsMap.get(p.id) || []) : [];
    const isReadByMe = myReadPaperIds.has(p.id);
    const likeInfo = likesMap.get(p.id) || { count: 0, isLiked: false };

    const recommender = {
      id: p.recommended_by_id,
      name: p.recommender_name || '',
      real_name: p.recommender_real_name || '',
      role: p.recommender_role || 'student',
      identity: p.recommender_identity || 'student',
      avatar: p.recommender_avatar || null,
    };

    const targetSeminarId = p.effective_seminar_id ? Number(p.effective_seminar_id) : (p.seminar_id ? Number(p.seminar_id) : null);
    const targetSeminarDate = p.seminar_date ? String(p.seminar_date).trim() : null;
    const isSeminarToday = Boolean(targetSeminarId && targetSeminarDate && targetSeminarDate === todayStr);
    const paperRecommendDate = getBeijingDateFromTimestamp(p.created_at);
    const isRecommendedToday = Boolean(paperRecommendDate && paperRecommendDate === todayStr);
    const isTeacherPinned = Boolean(p.is_pinned && recommender.identity === 'teacher' && isRecommendedToday);
    const effectiveIsPinned = isTeacherPinned || isSeminarToday;

    const item = {
      id: p.id,
      arxiv_id: p.arxiv_id,
      title: decodeHtmlEntities(p.title || ''),
      journal: (p.journal || '').trim(),
      source_url: p.source_url || '',
      authors: authorsList,
      abstract: decodeHtmlEntities(p.abstract || ''),
      primary_category: (p.primary_category || '').trim(),
      published_date: p.published_date || '',
      pdf_url: p.pdf_url || '',
      recommend_comment: decodeHtmlEntities(p.recommend_comment || ''),
      is_pinned: effectiveIsPinned,
      is_teacher_pinned: isTeacherPinned,
      is_seminar_today: isSeminarToday,
      seminar_id: targetSeminarId,
      seminar_date: targetSeminarDate,
      created_at: p.created_at || '',
      recommend_date: paperRecommendDate,
      is_recommended_today: isRecommendedToday,
      visibility: isDirect ? 'direct' : 'public',
      recommender,
      recipients,
      read_count: 0,
      is_read_by_me: isReadByMe,
      is_read: isReadByMe,
      like_count: likeInfo.count,
      is_liked_by_me: likeInfo.isLiked,
      is_liked: likeInfo.isLiked,
      title_zh: decodeHtmlEntities(p.title_zh || ''),
      abstract_zh: decodeHtmlEntities(p.abstract_zh || ''),
      translated_by_id: p.translated_by_id || null,
      translated_at: p.translated_at || '',
      comments: commentsMap.get(p.id) || [],
    };

    // Visibility permission check
    if (item.visibility === 'direct') {
      const isRecommender = item.recommender.id === user.id;
      const isRecipient = item.recipients.some((r: any) => r.id === user.id);
      if (!isRecommender && !isRecipient) {
        continue;
      }
    }

    // Filter by scope
    if (scope === 'public' && item.visibility !== 'public') {
      continue;
    }
    if (scope === 'received') {
      if (item.visibility !== 'direct' || !item.recipients.some((r: any) => r.id === user.id) || item.recommender.id === user.id) {
        continue;
      }
    }
    if (scope === 'sent' || scope === 'mine') {
      if (item.recommender.id !== user.id) {
        continue;
      }
    }
    if (scope === 'teacher') {
      if (item.recommender.identity !== 'teacher') {
        continue;
      }
    }
    if (scope === 'unread') {
      if (item.is_read_by_me) {
        continue;
      }
    }

    formattedList.push(item);
  }

  // 排序规则：置顶文献（导师重点或今日组会）排在最前；同等置顶状态下按 ID 降序（最新推荐在前）
  formattedList.sort((a, b) => {
    const pinA = a.is_pinned ? 1 : 0;
    const pinB = b.is_pinned ? 1 : 0;
    if (pinA !== pinB) {
      return pinB - pinA;
    }
    return b.id - a.id;
  });

  return c.json(formattedList);
});


app.get('/interests', async (c) => {
  const user = c.get('user');
  await ensureArxivDiscoveryTables(c.env.DB);
  const row = await c.env.DB.prepare(
    'SELECT * FROM user_arxiv_interests WHERE user_id = ?'
  ).bind(user.id).first();
  const dismissalCountRow = await c.env.DB.prepare(
    'SELECT COUNT(*) as cnt FROM user_arxiv_discovery_dismissals WHERE user_id = ?'
  ).bind(user.id).first<{ cnt: number }>();

  return c.json({
    preferences: parseInterestRow(row),
    presets: ARXIV_DIRECTION_PRESETS,
    common_categories: ARXIV_COMMON_CATEGORIES,
    dismissed_count: Number(dismissalCountRow?.cnt || 0),
  });
});

app.put('/interests', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return c.json({ detail: '无效的兴趣配置参数' }, 400);
  }
  for (const field of ['directions', 'categories', 'keywords', 'exclude_keywords'] as const) {
    const rawList = (body as Record<string, unknown>)[field];
    if (Array.isArray(rawList) && rawList.some((item) => typeof item === 'string' && CONTROL_CHAR_RE.test(item))) {
      return c.json({ detail: '兴趣配置包含无效控制字符' }, 400);
    }
    if (typeof rawList === 'string' && MULTILINE_CONTROL_CHAR_RE.test(rawList)) {
      return c.json({ detail: '兴趣配置包含无效控制字符' }, 400);
    }
  }
  const normalized = normalizeInterestPreferences(body);
  if (normalized.directions.length === 0 && normalized.categories.length === 0 && normalized.keywords.length === 0) {
    return c.json({ detail: '请至少选择一个研究方向、arXiv 分类或自定义关键词' }, 400);
  }

  await ensureArxivDiscoveryTables(c.env.DB);
  await c.env.DB.prepare(
    `INSERT INTO user_arxiv_interests (
       user_id, directions_json, categories_json, keywords_json, exclude_keywords_json, max_results, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       directions_json = excluded.directions_json,
       categories_json = excluded.categories_json,
       keywords_json = excluded.keywords_json,
       exclude_keywords_json = excluded.exclude_keywords_json,
       max_results = excluded.max_results,
       updated_at = datetime('now')`
  ).bind(
    user.id,
    JSON.stringify(normalized.directions),
    JSON.stringify(normalized.categories),
    JSON.stringify(normalized.keywords),
    JSON.stringify(normalized.exclude_keywords),
    normalized.max_results
  ).run();

  const saved = await c.env.DB.prepare(
    'SELECT * FROM user_arxiv_interests WHERE user_id = ?'
  ).bind(user.id).first();

  return c.json({
    preferences: parseInterestRow(saved),
    presets: ARXIV_DIRECTION_PRESETS,
    common_categories: ARXIV_COMMON_CATEGORIES,
  });
});

app.get('/discover', async (c) => {
  const user = c.get('user');
  const forceRefresh = c.req.query('refresh') === '1' || c.req.query('refresh') === 'true';

  await ensureArxivDiscoveryTables(c.env.DB);
  const [interestRow, dismissedRes, existingFeedRes] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM user_arxiv_interests WHERE user_id = ?').bind(user.id).first(),
    c.env.DB.prepare('SELECT arxiv_id FROM user_arxiv_discovery_dismissals WHERE user_id = ?').bind(user.id).all<{ arxiv_id: string }>(),
    c.env.DB.prepare('SELECT arxiv_id FROM arxiv_papers ORDER BY id DESC LIMIT 400').all<{ arxiv_id: string }>(),
  ]);

  const preferences = parseInterestRow(interestRow);
  const dismissedIds = new Set(
    (dismissedRes.results || []).map((r) => normalizeBaseArxivId(r.arxiv_id).toLowerCase()).filter(Boolean)
  );
  const existingArxivIds = new Set(
    (existingFeedRes.results || []).map((r) => normalizeBaseArxivId(r.arxiv_id).toLowerCase()).filter(Boolean)
  );

  try {
    const fetched = await fetchArxivDiscoveryCandidates(c.env.DB, preferences, { forceRefresh });
    const items = rankRecommendedPapers(fetched.candidates, preferences, dismissedIds, existingArxivIds);
    return c.json({
      items,
      preferences,
      presets: ARXIV_DIRECTION_PRESETS,
      common_categories: ARXIV_COMMON_CATEGORIES,
      dismissed_count: dismissedIds.size,
      total_candidates: fetched.candidates.length,
      source: fetched.source,
      cached: fetched.cached,
      fetched_at: fetched.fetched_at,
      notice: fetched.notice,
    });
  } catch (err: any) {
    return c.json({ detail: '获取个性化 arXiv 推荐失败，请稍后重试' }, 502);
  }
});

app.post('/discover/dismiss', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  const baseId = extractStrictBaseArxivId(readOptionalString(body.arxiv_id));
  if (!baseId) {
    return c.json({ detail: '无效的 arXiv 编号' }, 400);
  }
  await ensureArxivDiscoveryTables(c.env.DB);
  await c.env.DB.prepare(
    `INSERT OR IGNORE INTO user_arxiv_discovery_dismissals (user_id, arxiv_id, created_at)
     VALUES (?, ?, datetime('now'))`
  ).bind(user.id, baseId).run();
  return c.json({ success: true, arxiv_id: baseId });
});

app.delete('/discover/dismiss/:arxivId{.*}', async (c) => {
  const user = c.get('user');
  const decoded = safeDecodeURIComponent(c.req.param('arxivId') || '');
  if (decoded === null) {
    return c.json({ detail: '无效的 arXiv 编号编码' }, 400);
  }
  const baseId = extractStrictBaseArxivId(decoded);
  if (!baseId) {
    return c.json({ detail: '无效的 arXiv 编号' }, 400);
  }
  await ensureArxivDiscoveryTables(c.env.DB);
  const res = await c.env.DB.prepare(
    'DELETE FROM user_arxiv_discovery_dismissals WHERE user_id = ? AND lower(arxiv_id) = lower(?)'
  ).bind(user.id, baseId).run();
  return c.json({ success: true, arxiv_id: baseId, removed: Number(res.meta?.changes || 0) > 0 });
});

app.delete('/discover/dismiss', async (c) => {
  const user = c.get('user');
  await ensureArxivDiscoveryTables(c.env.DB);
  await c.env.DB.prepare(
    'DELETE FROM user_arxiv_discovery_dismissals WHERE user_id = ?'
  ).bind(user.id).run();
  return c.json({ success: true });
});

app.get('/unread-summary', async (c) => {
  const user = c.get('user');
  try {
    await ensureArxivFeedViewsTable(c.env.DB);

    const viewRecord = await c.env.DB.prepare(
      'SELECT last_paper_id, last_viewed_at FROM arxiv_feed_views WHERE user_id = ?'
    ).bind(user.id).first<{ last_paper_id: number; last_viewed_at: string }>();

    let list: any[] = [];
    if (viewRecord && viewRecord.last_paper_id !== null && viewRecord.last_paper_id !== undefined) {
      // 用户已有查看记录：统计自上次查看后新出现的文献推荐
      const { results } = await c.env.DB.prepare(
        `SELECT 
           p.id,
           CASE WHEN ra.paper_id IS NOT NULL THEN 1 ELSE 0 END AS is_direct
         FROM arxiv_papers p
         LEFT JOIN recommendation_audiences ra ON ra.paper_id = p.id
         LEFT JOIN recommendation_recipients rr ON rr.paper_id = p.id AND rr.user_id = ?
         WHERE p.recommended_by_id != ?
           AND p.id > ?
           AND (ra.paper_id IS NULL OR rr.user_id IS NOT NULL)`
      ).bind(user.id, user.id, viewRecord.last_paper_id).all();
      list = (results || []) as any[];
    } else {
      // 尚未有查看记录的新用户：首次统计未读文献
      const { results } = await c.env.DB.prepare(
        `SELECT 
           p.id,
           CASE WHEN ra.paper_id IS NOT NULL THEN 1 ELSE 0 END AS is_direct
         FROM arxiv_papers p
         LEFT JOIN paper_read_marks rm ON rm.paper_id = p.id AND rm.user_id = ?
         LEFT JOIN recommendation_audiences ra ON ra.paper_id = p.id
         LEFT JOIN recommendation_recipients rr ON rr.paper_id = p.id AND rr.user_id = ?
         WHERE p.recommended_by_id != ?
           AND rm.id IS NULL
           AND (ra.paper_id IS NULL OR rr.user_id IS NOT NULL)`
      ).bind(user.id, user.id, user.id).all();
      list = (results || []) as any[];
    }

    const unreadCount = list.length;
    const hasDirect = list.some(r => Number(r.is_direct) === 1);

    return c.json({
      unread_count: unreadCount,
      has_direct: hasDirect,
      last_paper_id: viewRecord?.last_paper_id ?? null
    });
  } catch (err: any) {
    console.error('Error getting unread summary:', err);
    return c.json({ unread_count: 0, has_direct: false });
  }
});

app.post('/mark-viewed', async (c) => {
  const user = c.get('user');
  try {
    await ensureArxivFeedViewsTable(c.env.DB);
    const maxPaper = await c.env.DB.prepare('SELECT MAX(id) as max_id FROM arxiv_papers').first<{ max_id: number }>();
    const maxId = maxPaper?.max_id || 0;

    await c.env.DB.prepare(`
      INSERT INTO arxiv_feed_views (user_id, last_paper_id, last_viewed_at)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        last_paper_id = excluded.last_paper_id,
        last_viewed_at = datetime('now')
    `).bind(user.id, maxId).run();

    return c.json({ success: true, last_paper_id: maxId });
  } catch (err: any) {
    console.error('Error marking feed as viewed:', err);
    return c.json({ success: false, detail: '标记浏览状态失败，请稍后重试' }, 500);
  }
});

app.post('/mark-all-read', async (c) => {
  const user = c.get('user');
  try {
    await c.env.DB.prepare(`
      INSERT OR IGNORE INTO paper_read_marks (paper_id, user_id, created_at)
      SELECT p.id, ?, datetime('now')
      FROM arxiv_papers p
      LEFT JOIN recommendation_audiences ra ON ra.paper_id = p.id
      LEFT JOIN recommendation_recipients rr ON rr.paper_id = p.id AND rr.user_id = ?
      WHERE p.recommended_by_id != ?
        AND (ra.paper_id IS NULL OR rr.user_id IS NOT NULL)
    `).bind(user.id, user.id, user.id).run();

    return c.json({ success: true });
  } catch (err: any) {
    console.error('Error marking all as read:', err);
    return c.json({ success: false, detail: '标记全部已读失败，请稍后重试' }, 500);
  }
});

app.put('/:id/visibility', async (c) => {
  const user = c.get('user');
  const paperId = parsePositiveIntId(c.req.param('id'));
  if (!paperId) return c.json({ detail: '无效的文献 ID' }, 400);
  const body = await c.req.json().catch(() => ({}));

  const paper = await c.env.DB.prepare('SELECT * FROM arxiv_papers WHERE id = ?').bind(paperId).first<any>();
  if (!paper) return c.json({ detail: '未找到该文献' }, 404);
  const canView = await canUserViewPaper(c.env.DB, paperId, paper.recommended_by_id, user.id);
  if (!canView) {
    return c.json({ detail: '未找到该文献' }, 404);
  }
  if (paper.recommended_by_id !== user.id) {
    return c.json({ detail: '只有推荐人本人可以编辑可见范围' }, 403);
  }

  if (body.recommend_comment !== undefined && body.recommend_comment !== null && typeof body.recommend_comment !== 'string') {
    return c.json({ detail: '推荐评语格式无效，必须为字符串' }, 400);
  }
  if (body.visibility !== undefined && body.visibility !== null && typeof body.visibility !== 'string') {
    return c.json({ detail: '可见范围格式无效' }, 400);
  }

  // Update recommend_comment if provided in payload
  if (body.recommend_comment !== undefined) {
    const commentVal = readOptionalString(body.recommend_comment);
    await c.env.DB.prepare('UPDATE arxiv_papers SET recommend_comment = ? WHERE id = ?')
      .bind(commentVal, paperId)
      .run();
  }

  const visibility = readOptionalString(body.visibility, 'public') || 'public';
  if (visibility !== 'public' && visibility !== 'direct') {
    return c.json({ detail: '无效的可见范围，仅支持 public 或 direct' }, 400);
  }
  const recipient_ids: number[] = Array.isArray(body.recipient_ids)
    ? Array.from(new Set(body.recipient_ids.map((id: unknown) => parsePositiveIntId(id as any)).filter((id: number | null): id is number => id !== null)))
    : [];

  if (visibility === 'direct') {
    await c.env.DB.batch([
      c.env.DB.prepare('INSERT OR IGNORE INTO recommendation_audiences (paper_id) VALUES (?)').bind(paperId),
      c.env.DB.prepare('DELETE FROM recommendation_recipients WHERE paper_id = ?').bind(paperId),
      ...recipient_ids.map((rId) =>
        c.env.DB.prepare('INSERT OR IGNORE INTO recommendation_recipients (paper_id, user_id) VALUES (?, ?)').bind(paperId, rId)
      ),
    ]);
  } else {
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM recommendation_recipients WHERE paper_id = ?').bind(paperId),
      c.env.DB.prepare('DELETE FROM recommendation_audiences WHERE paper_id = ?').bind(paperId),
    ]);
  }

  // Synchronize library archiving provenance
  const libSource = await c.env.DB.prepare('SELECT library_id FROM library_recommendation_sources WHERE recommendation_id = ?').bind(paperId).first<{ library_id: number }>();
  if (libSource) {
    const userIdsForSource = visibility === 'direct' ? Array.from(new Set([paper.recommended_by_id, ...recipient_ids])) : [];
    await c.env.DB.prepare(
      'UPDATE library_recommendation_sources SET is_public = ?, user_ids = ? WHERE recommendation_id = ?'
    ).bind(visibility === 'direct' ? 0 : 1, JSON.stringify(userIdsForSource), paperId).run();
    await syncLibraryRecommendationAccess(c.env.DB, libSource.library_id);
  }

  const rawPaper = await c.env.DB.prepare(
    `SELECT p.*, u.name as recommender_name, u.real_name as recommender_real_name, u.role as recommender_role, u.identity as recommender_identity, u.avatar as recommender_avatar
     FROM arxiv_papers p
     JOIN users u ON u.id = p.recommended_by_id
     WHERE p.id = ?`
  ).bind(paperId).first();

  const formatted = await formatPaperOut(c.env.DB, rawPaper, user.id);
  return c.json(formatted);
});

app.put('/:id', async (c) => {
  const user = c.get('user');
  const paperId = parsePositiveIntId(c.req.param('id'));
  if (!paperId) return c.json({ detail: '无效的文献 ID' }, 400);
  const body = await c.req.json().catch(() => ({}));

  const paper = await c.env.DB.prepare('SELECT * FROM arxiv_papers WHERE id = ?').bind(paperId).first<any>();
  if (!paper) return c.json({ detail: '未找到该文献' }, 404);
  const canView = await canUserViewPaper(c.env.DB, paperId, paper.recommended_by_id, user.id);
  if (!canView) {
    return c.json({ detail: '未找到该文献' }, 404);
  }
  if (paper.recommended_by_id !== user.id && user.role !== 'admin') {
    return c.json({ detail: '只有文献上传者本人或管理员可以编辑文献' }, 403);
  }

  for (const key of ['recommend_comment', 'title', 'journal', 'abstract'] as const) {
    const val = (body as Record<string, unknown>)[key];
    if (val !== undefined && val !== null && typeof val !== 'string') {
      return c.json({ detail: `字段 ${key} 格式无效，必须为字符串` }, 400);
    }
  }

  const updates: string[] = [];
  const binds: any[] = [];

  if (body.recommend_comment !== undefined) {
    const comment = readOptionalString(body.recommend_comment);
    if (comment.length > MAX_PAPER_COMMENT_LENGTH) {
      return c.json({ detail: `推荐理由不能超过 ${MAX_PAPER_COMMENT_LENGTH} 字符` }, 400);
    }
    if (MULTILINE_CONTROL_CHAR_RE.test(comment)) {
      return c.json({ detail: '推荐理由包含无效控制字符' }, 400);
    }
    updates.push('recommend_comment = ?');
    binds.push(comment);
  }
  if (body.title !== undefined) {
    const trimmedTitle = readOptionalString(body.title);
    if (!trimmedTitle) {
      return c.json({ detail: '文献标题不能为空' }, 400);
    }
    if (trimmedTitle.length > MAX_PAPER_TITLE_LENGTH) {
      return c.json({ detail: `文献标题不能超过 ${MAX_PAPER_TITLE_LENGTH} 字符` }, 400);
    }
    if (CONTROL_CHAR_RE.test(trimmedTitle)) {
      return c.json({ detail: '文献标题包含无效控制字符' }, 400);
    }
    updates.push('title = ?');
    binds.push(trimmedTitle);
  }
  if (body.journal !== undefined) {
    const j = readOptionalString(body.journal);
    if (j.length > MAX_PAPER_JOURNAL_LENGTH) {
      return c.json({ detail: `期刊名称不能超过 ${MAX_PAPER_JOURNAL_LENGTH} 字符` }, 400);
    }
    if (CONTROL_CHAR_RE.test(j)) {
      return c.json({ detail: '期刊名称包含无效控制字符' }, 400);
    }
    updates.push('journal = ?');
    binds.push(j);
  }
  if (body.abstract !== undefined) {
    const abs = readOptionalString(body.abstract);
    if (abs.length > MAX_PAPER_ABSTRACT_LENGTH) {
      return c.json({ detail: `文献摘要不能超过 ${MAX_PAPER_ABSTRACT_LENGTH} 字符` }, 400);
    }
    if (MULTILINE_CONTROL_CHAR_RE.test(abs)) {
      return c.json({ detail: '文献摘要包含无效控制字符' }, 400);
    }
    updates.push('abstract = ?');
    binds.push(abs);
  }

  if (updates.length > 0) {
    binds.push(paperId);
    await c.env.DB.prepare(`UPDATE arxiv_papers SET ${updates.join(', ')} WHERE id = ?`).bind(...binds).run();
  }

  const rawPaper = await c.env.DB.prepare(
    `SELECT p.*, u.name as recommender_name, u.real_name as recommender_real_name, u.role as recommender_role, u.identity as recommender_identity, u.avatar as recommender_avatar
     FROM arxiv_papers p
     JOIN users u ON u.id = p.recommended_by_id
     WHERE p.id = ?`
  ).bind(paperId).first();

  const formatted = await formatPaperOut(c.env.DB, rawPaper, user.id);
  return c.json(formatted);
});

app.post('/:id/like', async (c) => {
  const user = c.get('user');
  const paperId = parsePositiveIntId(c.req.param('id'));
  if (!paperId) return c.json({ detail: '无效的文献 ID' }, 400);

  const paper = await c.env.DB.prepare('SELECT id, recommended_by_id FROM arxiv_papers WHERE id = ?').bind(paperId).first<any>();
  if (!paper) {
    return c.json({ detail: '未找到该文献' }, 404);
  }
  const canView = await canUserViewPaper(c.env.DB, paperId, paper.recommended_by_id, user.id);
  if (!canView) {
    return c.json({ detail: '未找到该文献' }, 404);
  }

  const existing = await c.env.DB.prepare(
    'SELECT id FROM paper_likes WHERE paper_id = ? AND user_id = ?'
  ).bind(paperId, user.id).first();

  if (existing) {
    await c.env.DB.prepare('DELETE FROM paper_likes WHERE paper_id = ? AND user_id = ?').bind(paperId, user.id).run();
  } else {
    await c.env.DB.prepare(
      'INSERT OR IGNORE INTO paper_likes (paper_id, user_id, created_at) VALUES (?, ?, datetime(\'now\'))'
    ).bind(paperId, user.id).run();
  }

  const cntRow = await c.env.DB.prepare(
    'SELECT count(*) as cnt FROM paper_likes WHERE paper_id = ?'
  ).bind(paperId).first<{ cnt: number }>();

  return c.json({
    is_liked: !existing,
    like_count: cntRow?.cnt || 0,
  });
});

app.post('/:id/read-toggle', async (c) => {
  const user = c.get('user');
  const paperId = parsePositiveIntId(c.req.param('id'));
  if (!paperId) return c.json({ detail: '无效的文献 ID' }, 400);

  const paper = await c.env.DB.prepare('SELECT id, recommended_by_id FROM arxiv_papers WHERE id = ?').bind(paperId).first<any>();
  if (!paper) {
    return c.json({ detail: '未找到该文献' }, 404);
  }
  const canView = await canUserViewPaper(c.env.DB, paperId, paper.recommended_by_id, user.id);
  if (!canView) {
    return c.json({ detail: '未找到该文献' }, 404);
  }

  const existing = await c.env.DB.prepare(
    'SELECT id FROM paper_read_marks WHERE paper_id = ? AND user_id = ?'
  ).bind(paperId, user.id).first();

  if (existing) {
    await c.env.DB.prepare('DELETE FROM paper_read_marks WHERE paper_id = ? AND user_id = ?').bind(paperId, user.id).run();
    return c.json({ is_read: false });
  } else {
    await c.env.DB.prepare(
      'INSERT OR IGNORE INTO paper_read_marks (paper_id, user_id, created_at) VALUES (?, ?, datetime(\'now\'))'
    ).bind(paperId, user.id).run();
    return c.json({ is_read: true });
  }
});

app.post('/:id/translate', async (c) => {
  const user = c.get('user');
  const paperId = parsePositiveIntId(c.req.param('id'));
  if (!paperId) return c.json({ detail: '无效的文献 ID' }, 400);
  const body = await c.req.json().catch(() => ({}));
  if (
    (body.title_zh !== undefined && body.title_zh !== null && typeof body.title_zh !== 'string') ||
    (body.abstract_zh !== undefined && body.abstract_zh !== null && typeof body.abstract_zh !== 'string')
  ) {
    return c.json({ detail: '翻译标题与摘要必须为字符串' }, 400);
  }
  const title_zh = readOptionalString(body.title_zh);
  const abstract_zh = readOptionalString(body.abstract_zh);

  if (!title_zh && !abstract_zh) {
    return c.json({ detail: '翻译标题或摘要不能为空' }, 400);
  }
  if (title_zh.length > MAX_PAPER_TITLE_LENGTH || abstract_zh.length > MAX_PAPER_ABSTRACT_LENGTH) {
    return c.json({ detail: '翻译标题或摘要长度超出限制' }, 400);
  }
  if (CONTROL_CHAR_RE.test(title_zh) || MULTILINE_CONTROL_CHAR_RE.test(abstract_zh)) {
    return c.json({ detail: '翻译标题或摘要包含无效控制字符' }, 400);
  }

  await ensureArxivTranslationColumns(c.env.DB);

  const paper = await c.env.DB.prepare('SELECT id, arxiv_id, recommended_by_id, title_zh, abstract_zh FROM arxiv_papers WHERE id = ?').bind(paperId).first<any>();
  if (!paper) {
    return c.json({ detail: '未找到该文献' }, 404);
  }
  const canView = await canUserViewPaper(c.env.DB, paperId, paper.recommended_by_id, user.id);
  if (!canView) {
    return c.json({ detail: '未找到该文献' }, 404);
  }

  const hasExistingTranslation = Boolean((paper.title_zh || '').trim() && (paper.abstract_zh || '').trim());
  if (hasExistingTranslation && user.role !== 'admin') {
    return c.json({ detail: '该文献已有团队共享译本，仅管理员可重新翻译' }, 403);
  }

  const arxivId = (paper.arxiv_id || '').trim();
  if (arxivId) {
    await c.env.DB.prepare(
      `UPDATE arxiv_papers 
       SET title_zh = ?, abstract_zh = ?, translated_by_id = ?, translated_at = datetime('now')
       WHERE id = ? OR arxiv_id = ?`
    ).bind(title_zh, abstract_zh, user.id, paperId, arxivId).run();
  } else {
    await c.env.DB.prepare(
      `UPDATE arxiv_papers 
       SET title_zh = ?, abstract_zh = ?, translated_by_id = ?, translated_at = datetime('now')
       WHERE id = ?`
    ).bind(title_zh, abstract_zh, user.id, paperId).run();
  }

  return c.json({
    success: true,
    paper_id: paperId,
    title_zh,
    abstract_zh,
    translated_by_id: user.id,
    translated_at: new Date().toISOString()
  });
});

app.get('/:id/comments', async (c) => {
  const user = c.get('user');
  const paperId = parsePositiveIntId(c.req.param('id'));
  if (!paperId) return c.json({ detail: '无效的文献 ID' }, 400);
  const sinceId = parseNonNegativeInt(c.req.query('since_id'), 0);

  const paper = await c.env.DB.prepare('SELECT id, recommended_by_id FROM arxiv_papers WHERE id = ?').bind(paperId).first<any>();
  if (!paper) {
    return c.json({ detail: '未找到该文献' }, 404);
  }

  const canView = await canUserViewPaper(c.env.DB, paperId, paper.recommended_by_id, user.id);
  if (!canView) {
    return c.json({ detail: '未找到该文献' }, 404);
  }

  let query = `
    SELECT c.id, c.paper_id, c.user_id, c.content, c.created_at,
           u.name as user_name, u.real_name as user_real_name, u.nickname as user_nickname,
           u.avatar as user_avatar, u.role as user_role, u.identity as user_identity
    FROM paper_comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.paper_id = ?
  `;
  const binds: any[] = [paperId];

  if (sinceId > 0) {
    query += ` AND c.id > ?`;
    binds.push(sinceId);
  }

  query += ` ORDER BY c.id ASC`;

  const res = await c.env.DB.prepare(query).bind(...binds).all<any>();
  const comments = (res.results || []).map(c => {
    let createdIso = String(c.created_at || '').trim();
    if (createdIso && !createdIso.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(createdIso)) {
      createdIso = createdIso.replace(' ', 'T') + 'Z';
    }
    return {
      id: c.id,
      paper_id: c.paper_id,
      user_id: c.user_id,
      content: c.content,
      created_at: createdIso,
      user: {
        id: c.user_id,
        name: c.user_name,
        real_name: c.user_real_name,
        nickname: c.user_nickname,
        avatar: c.user_avatar,
        role: c.user_role,
        identity: c.user_identity,
      }
    };
  });

  return c.json(comments);
});

app.post('/:id/comments', async (c) => {
  const user = c.get('user');
  const paperId = parsePositiveIntId(c.req.param('id'));
  if (!paperId) return c.json({ detail: '无效的文献 ID' }, 400);
  const body = await c.req.json().catch(() => ({}));
  const content = readOptionalString(body.content);

  if (!content) {
    return c.json({ detail: '讨论内容不能为空' }, 400);
  }
  if (content.length > 500) {
    return c.json({ detail: '讨论内容过长，请精简在 500 字以内' }, 400);
  }
  if (MULTILINE_CONTROL_CHAR_RE.test(content)) {
    return c.json({ detail: '讨论内容包含无效控制字符' }, 400);
  }

  const paper = await c.env.DB.prepare('SELECT id, recommended_by_id FROM arxiv_papers WHERE id = ?').bind(paperId).first<any>();
  if (!paper) {
    return c.json({ detail: '未找到该文献' }, 404);
  }
  const canView = await canUserViewPaper(c.env.DB, paperId, paper.recommended_by_id, user.id);
  if (!canView) {
    return c.json({ detail: '未找到该文献' }, 404);
  }

  const res = await c.env.DB.prepare(
    'INSERT INTO paper_comments (paper_id, user_id, content, created_at) VALUES (?, ?, ?, datetime(\'now\'))'
  ).bind(paperId, user.id, content).run();

  const newId = res.meta.last_row_id;
  return c.json({
    id: newId,
    paper_id: paperId,
    user_id: user.id,
    content,
    created_at: new Date().toISOString(),
    user: {
      id: user.id,
      name: user.name,
      real_name: user.real_name,
      nickname: user.nickname,
      avatar: user.avatar,
      role: user.role,
      identity: user.identity,
    }
  });
});

app.delete('/comments/:commentId', async (c) => {
  const user = c.get('user');
  const commentId = parsePositiveIntId(c.req.param('commentId'));
  if (!commentId) return c.json({ detail: '无效的讨论留言 ID' }, 400);

  const comment = await c.env.DB.prepare('SELECT * FROM paper_comments WHERE id = ?').bind(commentId).first<any>();
  if (!comment) {
    return c.json({ detail: '未找到该讨论留言' }, 404);
  }

  const paper = await c.env.DB.prepare('SELECT id, recommended_by_id FROM arxiv_papers WHERE id = ?').bind(comment.paper_id).first<any>();
  if (paper) {
    const canView = await canUserViewPaper(c.env.DB, paper.id, paper.recommended_by_id, user.id);
    if (!canView) {
      return c.json({ detail: '未找到该讨论留言' }, 404);
    }
  }

  if (comment.user_id !== user.id && user.role !== 'admin') {
    return c.json({ detail: '无权删除他人的讨论留言' }, 403);
  }

  await c.env.DB.prepare('DELETE FROM paper_comments WHERE id = ?').bind(commentId).run();
  return c.json({ message: '讨论留言已删除' });
});

app.delete('/:id', async (c) => {
  const user = c.get('user');
  const paperId = parsePositiveIntId(c.req.param('id'));
  if (!paperId) return c.json({ detail: '无效的文献 ID' }, 400);

  const paper = await c.env.DB.prepare('SELECT * FROM arxiv_papers WHERE id = ?').bind(paperId).first<{ id: number; recommended_by_id: number }>();
  if (!paper) return c.json({ detail: '文献不存在' }, 404);

  const canView = await canUserViewPaper(c.env.DB, paperId, paper.recommended_by_id, user.id);
  if (!canView) {
    return c.json({ detail: '文献不存在' }, 404);
  }

  const directAudience = await c.env.DB.prepare('SELECT paper_id FROM recommendation_audiences WHERE paper_id = ?').bind(paperId).first();
  if (directAudience) {
    if (paper.recommended_by_id !== user.id) {
      return c.json({ detail: '仅推荐人本人可以删除定向推荐' }, 403);
    }
  } else {
    if (paper.recommended_by_id !== user.id && user.role !== 'admin') {
      return c.json({ detail: '仅推荐人或管理员可以删除推荐' }, 403);
    }
  }

  const libSource = await c.env.DB.prepare('SELECT library_id FROM library_recommendation_sources WHERE recommendation_id = ?').bind(paperId).first<{ library_id: number }>();
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM paper_comments WHERE paper_id = ?').bind(paperId),
    c.env.DB.prepare('DELETE FROM paper_likes WHERE paper_id = ?').bind(paperId),
    c.env.DB.prepare('DELETE FROM paper_read_marks WHERE paper_id = ?').bind(paperId),
    c.env.DB.prepare('DELETE FROM recommendation_recipients WHERE paper_id = ?').bind(paperId),
    c.env.DB.prepare('DELETE FROM recommendation_audiences WHERE paper_id = ?').bind(paperId),
    c.env.DB.prepare('DELETE FROM library_recommendation_sources WHERE recommendation_id = ?').bind(paperId),
    c.env.DB.prepare('DELETE FROM arxiv_papers WHERE id = ?').bind(paperId),
  ]);

  if (libSource) {
    await syncLibraryRecommendationAccess(c.env.DB, libSource.library_id);
  }

  return c.json({ message: '推荐文献已成功删除' });
});

const PROXY_FETCH_TIMEOUT_MS = 15000;
const MAX_PROXY_MARKDOWN_BYTES = 4 * 1024 * 1024;
const MAX_PROXY_PDF_BYTES = 25 * 1024 * 1024;

app.get('/proxy-markdown/:id', async (c) => {
  const cleanId = getPublicArxivId(c.req.param('id'));
  if (!cleanId) return c.json({ error: 'Invalid arXiv identifier' }, 400);
  try {
    const res = await fetchWithTimeout(`https://www.alphaxiv.org/abs/${cleanId}.md`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LabHub/1.0)' }
    }, PROXY_FETCH_TIMEOUT_MS);
    if (res.ok) {
      const declaredLen = Number(res.headers.get('content-length') || 0);
      if (declaredLen > MAX_PROXY_MARKDOWN_BYTES) {
        return c.json({ error: 'Markdown response exceeds size limit' }, 413);
      }
      const text = await res.text();
      if (new TextEncoder().encode(text).byteLength > MAX_PROXY_MARKDOWN_BYTES) {
        return c.json({ error: 'Markdown response exceeds size limit' }, 413);
      }
      return c.text(text, 200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      });
    }
    return c.json({ error: `alphaXiv returned ${res.status}` }, res.status as any);
  } catch (e: any) {
    return c.json({ error: 'Failed to fetch markdown' }, 502);
  }
});

app.get('/proxy-pdf/:id', async (c) => {
  const cleanId = getPublicArxivId(c.req.param('id'));
  if (!cleanId) return c.json({ error: 'Invalid arXiv identifier' }, 400);
  try {
    const res = await fetchWithTimeout(`https://arxiv.org/pdf/${cleanId}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LabHub/1.0)' }
    }, PROXY_FETCH_TIMEOUT_MS);
    if (res.ok) {
      const declaredLen = Number(res.headers.get('content-length') || 0);
      if (declaredLen > MAX_PROXY_PDF_BYTES) {
        return c.json({ error: 'PDF response exceeds size limit' }, 413);
      }
      const buf = await res.arrayBuffer();
      if (buf.byteLength > MAX_PROXY_PDF_BYTES) {
        return c.json({ error: 'PDF response exceeds size limit' }, 413);
      }
      return c.body(buf, 200, {
        'Content-Type': 'application/pdf',
        'Access-Control-Allow-Origin': '*'
      });
    }
    return c.json({ error: `arXiv returned ${res.status}` }, res.status as any);
  } catch (e: any) {
    return c.json({ error: 'Failed to fetch PDF' }, 502);
  }
});

export default app;
