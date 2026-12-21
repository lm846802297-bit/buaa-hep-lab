import { Hono } from 'hono';
import { Env, UserRow } from '../types';
import { authMiddleware, adminOnlyMiddleware } from '../middleware/auth';
import { parsePositiveIntId } from '../utils/params';

const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();

const MAX_FEEDBACK_TITLE_LEN = 200;
const MAX_FEEDBACK_CONTENT_LEN = 8000;
const MAX_FEEDBACK_PAGE_LEN = 300;
const MAX_FEEDBACK_REPLY_LEN = 8000;
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;

app.use('*', authMiddleware);

async function attachRepliesToIssues(db: D1Database, issues: any[]) {
  if (!issues || issues.length === 0) return [];
  const issueIds = issues
    .map((item) => parsePositiveIntId(item?.id))
    .filter((id): id is number => id !== null);
  const repliesByFeedbackId = new Map<number, any[]>();
  const CHUNK_SIZE = 50;
  for (let i = 0; i < issueIds.length; i += CHUNK_SIZE) {
    const chunk = issueIds.slice(i, i + CHUNK_SIZE);
    const placeholders = chunk.map(() => '?').join(',');
    const { results: replyRows } = await db.prepare(
      `SELECT r.*, a.name as admin_name FROM feedback_replies r
       JOIN users a ON a.id = r.admin_id
       WHERE r.feedback_id IN (${placeholders}) ORDER BY r.id ASC`
    ).bind(...chunk).all();
    for (const row of (replyRows || []) as any[]) {
      const fid = Number(row.feedback_id);
      const formattedReply = {
        ...row,
        author: row.author || row.admin_name || '管理员',
      };
      const bucket = repliesByFeedbackId.get(fid);
      if (bucket) {
        bucket.push(formattedReply);
      } else {
        repliesByFeedbackId.set(fid, [formattedReply]);
      }
    }
  }
  return issues.map((issue) => ({
    ...issue,
    author: issue.author || issue.user_name || '',
    resolved: Boolean(issue.resolved),
    replies: repliesByFeedbackId.get(Number(issue.id)) || []
  }));
}

app.post('', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  if (
    (body.title !== undefined && body.title !== null && typeof body.title !== 'string') ||
    (body.content !== undefined && body.content !== null && typeof body.content !== 'string') ||
    (body.page !== undefined && body.page !== null && typeof body.page !== 'string')
  ) {
    return c.json({ detail: '反馈字段类型无效' }, 400);
  }
  const title = (body.title || '').trim();
  const content = (body.content || '').trim();
  const page = (body.page || '').trim();

  if (!title || !content) {
    return c.json({ detail: '标题与内容均不能为空' }, 400);
  }
  if (title.length > MAX_FEEDBACK_TITLE_LEN) {
    return c.json({ detail: `反馈标题长度不能超过 ${MAX_FEEDBACK_TITLE_LEN} 个字符` }, 400);
  }
  if (content.length > MAX_FEEDBACK_CONTENT_LEN) {
    return c.json({ detail: `反馈内容长度不能超过 ${MAX_FEEDBACK_CONTENT_LEN} 个字符` }, 400);
  }
  if (page.length > MAX_FEEDBACK_PAGE_LEN) {
    return c.json({ detail: `页面路径长度不能超过 ${MAX_FEEDBACK_PAGE_LEN} 个字符` }, 400);
  }
  if (CONTROL_CHAR_RE.test(title) || CONTROL_CHAR_RE.test(page)) {
    return c.json({ detail: '反馈标题与页面路径不能包含控制字符' }, 400);
  }

  const res = await c.env.DB.prepare(
    `INSERT INTO issue_feedback (user_id, title, content, page, resolved, created_at)
     VALUES (?, ?, ?, ?, 0, datetime('now'))`
  ).bind(user.id, title, content, page).run();

  const created = await c.env.DB.prepare('SELECT * FROM issue_feedback WHERE id = ?').bind(res.meta.last_row_id).first<any>();
  return c.json(created ? { ...created, author: user.real_name || user.name || '', resolved: Boolean(created.resolved), replies: [] } : null);
});

app.get('', adminOnlyMiddleware, async (c) => {
  const { results: issues } = await c.env.DB.prepare(
    `SELECT f.*, u.name as user_name, u.email as user_email
     FROM issue_feedback f
     JOIN users u ON u.id = f.user_id
     ORDER BY f.resolved ASC, f.id DESC`
  ).all();

  return c.json(await attachRepliesToIssues(c.env.DB, issues || []));
});

app.get('/mine', async (c) => {
  const user = c.get('user');
  const { results: issues } = await c.env.DB.prepare(
    `SELECT f.*, u.name as user_name, u.email as user_email
     FROM issue_feedback f
     JOIN users u ON u.id = f.user_id
     WHERE f.user_id = ? ORDER BY f.id DESC`
  ).bind(user.id).all();

  return c.json(await attachRepliesToIssues(c.env.DB, issues || []));
});

app.get('/unread', async (c) => {
  const user = c.get('user');
  const countRes = await c.env.DB.prepare(
    `SELECT count(*) as cnt FROM feedback_replies r
     JOIN issue_feedback f ON f.id = r.feedback_id
     WHERE f.user_id = ? AND r.read_at IS NULL`
  ).bind(user.id).first<{ cnt: number }>();

  return c.json({ count: countRes?.cnt || 0 });
});

app.post('/:id/replies', adminOnlyMiddleware, async (c) => {
  const admin = c.get('user');
  const feedbackId = parsePositiveIntId(c.req.param('id'));
  if (!feedbackId) return c.json({ detail: '无效的反馈 ID' }, 400);
  const body = await c.req.json().catch(() => ({}));
  if (body.content !== undefined && body.content !== null && typeof body.content !== 'string') {
    return c.json({ detail: '回复内容必须为字符串' }, 400);
  }
  if (body.resolved !== undefined && typeof body.resolved !== 'boolean') {
    return c.json({ detail: 'resolved 字段必须为布尔值' }, 400);
  }
  const content = (body.content || '').trim();

  if (!content) return c.json({ detail: '回复内容不能为空' }, 400);
  if (content.length > MAX_FEEDBACK_REPLY_LEN) {
    return c.json({ detail: `回复内容长度不能超过 ${MAX_FEEDBACK_REPLY_LEN} 个字符` }, 400);
  }
  const parent = await c.env.DB.prepare('SELECT id FROM issue_feedback WHERE id = ?').bind(feedbackId).first();
  if (!parent) return c.json({ detail: '未找到对应的反馈记录' }, 404);

  const insertReplyStmt = c.env.DB.prepare(
    `INSERT INTO feedback_replies (feedback_id, admin_id, content, created_at)
     VALUES (?, ?, ?, datetime('now'))`
  ).bind(feedbackId, admin.id, content);

  let lastRowId: number | undefined;
  if (typeof body.resolved === 'boolean') {
    const [insertRes] = await c.env.DB.batch([
      insertReplyStmt,
      c.env.DB.prepare('UPDATE issue_feedback SET resolved = ? WHERE id = ?')
        .bind(body.resolved ? 1 : 0, feedbackId),
    ]);
    lastRowId = insertRes?.meta?.last_row_id;
  } else {
    const res = await insertReplyStmt.run();
    lastRowId = res.meta.last_row_id;
  }

  const created = await c.env.DB.prepare(
    `SELECT r.*, a.name as admin_name FROM feedback_replies r
     JOIN users a ON a.id = r.admin_id WHERE r.id = ?`
  ).bind(lastRowId).first<any>();

  return c.json(created ? { ...created, author: created.admin_name || admin.name || '管理员' } : null);
});

app.put('/replies/:id/read', async (c) => {
  const user = c.get('user');
  const replyId = parsePositiveIntId(c.req.param('id'));
  if (!replyId) return c.json({ detail: '无效的回复 ID' }, 400);

  // Check ownership
  const reply = await c.env.DB.prepare(
    `SELECT r.id FROM feedback_replies r
     JOIN issue_feedback f ON f.id = r.feedback_id
     WHERE r.id = ? AND f.user_id = ?`
  ).bind(replyId, user.id).first();

  if (!reply) return c.json({ detail: '未找到对应回复' }, 404);

  await c.env.DB.prepare("UPDATE feedback_replies SET read_at = datetime('now') WHERE id = ?").bind(replyId).run();
  return c.json({ message: '已标记为已读' });
});

app.patch('/:id', adminOnlyMiddleware, async (c) => {
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ detail: '无效的反馈 ID' }, 400);
  const body = await c.req.json().catch(() => ({}));
  if (typeof body.resolved !== 'boolean') {
    return c.json({ detail: 'resolved 字段必须为布尔值' }, 400);
  }
  const resolved = body.resolved ? 1 : 0;

  const existing = await c.env.DB.prepare('SELECT id FROM issue_feedback WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ detail: '未找到对应的反馈记录' }, 404);

  await c.env.DB.prepare('UPDATE issue_feedback SET resolved = ? WHERE id = ?').bind(resolved, id).run();
  return c.json({ message: '状态已更新', resolved: Boolean(resolved) });
});

export default app;
