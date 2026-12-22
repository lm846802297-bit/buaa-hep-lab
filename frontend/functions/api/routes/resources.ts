import { Hono } from 'hono';
import { escapeLikePattern, parsePositiveIntId, safeDecodeURIComponent, sanitizeSafeUrl } from '../utils/params';
import { Env, UserRow } from '../types';
import { authMiddleware, adminOnlyMiddleware, canManageResource } from '../middleware/auth';
import { uploadAttachment } from './files';

const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();
const ensuredResourceUpdatedAtDbs = new WeakSet<D1Database>();

async function ensureResourceUpdatedAtColumn(db: D1Database) {
  if (ensuredResourceUpdatedAtDbs.has(db)) return;
  await db.prepare('ALTER TABLE resource_books ADD COLUMN updated_at TEXT').run().catch(() => {});
  ensuredResourceUpdatedAtDbs.add(db);
}

app.use('*', authMiddleware);

const MAX_RESOURCE_SEARCH_LENGTH = 200;
const MAX_CATEGORY_NAME_LENGTH = 40;
const MAX_BOOK_TITLE_LENGTH = 300;
const MAX_BOOK_AUTHORS_LENGTH = 500;
const MAX_BOOK_DESC_LENGTH = 5000;
const MAX_ORDER_NUM = 100000;
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;

function clampOrderNum(value: number): number {
  return Math.max(-MAX_ORDER_NUM, Math.min(MAX_ORDER_NUM, Math.trunc(value)));
}

const DEFAULT_CATEGORIES = [
  { id: 1, name: '教材', is_default: true },
  { id: 2, name: '工具', is_default: true },
  { id: 3, name: '网站', is_default: true },
];

app.get('/categories', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT id, name, is_default FROM resource_categories ORDER BY is_default DESC, id ASC'
  ).all<any>();

  if (!results || results.length === 0) {
    return c.json(DEFAULT_CATEGORIES);
  }

  return c.json(results.map(r => ({
    id: r.id,
    name: r.name,
    is_default: Boolean(r.is_default)
  })));
});

app.post('/categories', adminOnlyMiddleware, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return c.json({ detail: '分类名称不能为空' }, 400);
  if (name.length > MAX_CATEGORY_NAME_LENGTH) return c.json({ detail: `分类名称长度不能超过 ${MAX_CATEGORY_NAME_LENGTH} 个字符` }, 400);
  if (CONTROL_CHAR_RE.test(name)) return c.json({ detail: '分类名称包含非法控制字符' }, 400);
  if (name === '全部') return c.json({ detail: '不能添加名为「全部」的分类' }, 400);

  const existing = await c.env.DB.prepare('SELECT id FROM resource_categories WHERE name = ?').bind(name).first();
  if (existing) return c.json({ detail: `分类「${name}」已存在` }, 400);

  const res = await c.env.DB.prepare(
    "INSERT INTO resource_categories (name, is_default, created_at) VALUES (?, 0, datetime('now'))"
  ).bind(name).run();

  return c.json({
    id: res.meta.last_row_id,
    name,
    is_default: false
  }, 201);
});

app.delete('/categories/:name', adminOnlyMiddleware, async (c) => {
  const decodedName = safeDecodeURIComponent(c.req.param('name'));
  if (decodedName === null || !decodedName.trim()) return c.json({ detail: '无效的分类名称' }, 400);
  const name = decodedName.trim();
  if (name.length > MAX_CATEGORY_NAME_LENGTH) return c.json({ detail: `分类名称长度不能超过 ${MAX_CATEGORY_NAME_LENGTH} 个字符` }, 400);
  if (CONTROL_CHAR_RE.test(name)) return c.json({ detail: '分类名称包含非法控制字符' }, 400);
  const cat = await c.env.DB.prepare('SELECT * FROM resource_categories WHERE name = ?').bind(name).first<any>();
  if (!cat) return c.json({ detail: '分类不存在' }, 404);
  if (cat.is_default) return c.json({ detail: '系统内置分类不允许删除' }, 400);

  await ensureResourceUpdatedAtColumn(c.env.DB);
  const batchRes = await c.env.DB.batch([
    c.env.DB.prepare("UPDATE resource_books SET category = '教材', updated_at = datetime('now') WHERE category = ?").bind(name),
    c.env.DB.prepare('DELETE FROM resource_categories WHERE name = ?').bind(name),
  ]);
  const reassignedCount = Number((batchRes?.[0] as any)?.meta?.changes || 0);
  return c.json({ message: '分类已删除', reassigned_count: reassignedCount, fallback_category: '教材' });
});

app.get('/books', async (c) => {
  const category = c.req.query('category');
  if (category && category.length > MAX_CATEGORY_NAME_LENGTH) {
    return c.json({ detail: `分类名称长度不能超过 ${MAX_CATEGORY_NAME_LENGTH} 个字符` }, 400);
  }
  if (category && CONTROL_CHAR_RE.test(category)) {
    return c.json({ detail: '分类名称包含非法控制字符' }, 400);
  }
  const rawQ = (c.req.query('q') || '').trim().toLowerCase();
  if (rawQ.length > MAX_RESOURCE_SEARCH_LENGTH) {
    return c.json({ detail: `搜索关键词长度不能超过 ${MAX_RESOURCE_SEARCH_LENGTH} 个字符` }, 400);
  }
  if (CONTROL_CHAR_RE.test(rawQ)) {
    return c.json({ detail: '搜索关键词包含无效控制字符' }, 400);
  }
  const q = rawQ;

  let query = `
    SELECT b.*,
      COALESCE((
        SELECT COUNT(*) FROM favorites f
        WHERE f.kind = 'book' AND (f.target = CAST(b.id AS TEXT) OR f.target = '' || b.id)
      ), 0) AS favorite_count
    FROM resource_books b
    WHERE 1=1
  `;
  const params: any[] = [];

  if (category && category !== '全部') {
    query += ' AND b.category = ?';
    params.push(category);
  }

  if (q) {
    query += " AND (LOWER(b.title) LIKE ? ESCAPE '\\' OR LOWER(b.original_title) LIKE ? ESCAPE '\\' OR LOWER(b.authors) LIKE ? ESCAPE '\\' OR LOWER(COALESCE(b.description, '')) LIKE ? ESCAPE '\\')";
    const pattern = `%${escapeLikePattern(q)}%`;
    params.push(pattern, pattern, pattern, pattern);
  }

  query += ' ORDER BY b.order_num ASC, b.id DESC';

  const stmt = c.env.DB.prepare(query);
  const { results: books } = await (params.length ? stmt.bind(...params) : stmt).all();

  return c.json(books || []);
});

app.post('/books', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));

  if (
    (body.original_title !== undefined && body.original_title !== null && typeof body.original_title !== 'string') ||
    (body.authors !== undefined && body.authors !== null && typeof body.authors !== 'string') ||
    (body.category !== undefined && body.category !== null && typeof body.category !== 'string') ||
    (body.description !== undefined && body.description !== null && typeof body.description !== 'string')
  ) {
    return c.json({ detail: '资料字段类型无效' }, 400);
  }

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) return c.json({ detail: '资料标题不能为空' }, 400);

  const original_title = typeof body.original_title === 'string' ? body.original_title.trim() : '';
  const authors = typeof body.authors === 'string' ? body.authors.trim() : '';
  const category = typeof body.category === 'string' && body.category.trim() ? body.category.trim() : '教材';
  const description = typeof body.description === 'string' ? body.description : '';
  if (
    title.length > MAX_BOOK_TITLE_LENGTH ||
    original_title.length > MAX_BOOK_TITLE_LENGTH ||
    authors.length > MAX_BOOK_AUTHORS_LENGTH ||
    category.length > MAX_CATEGORY_NAME_LENGTH ||
    description.length > MAX_BOOK_DESC_LENGTH
  ) {
    return c.json({ detail: '资料字段长度超出限制' }, 400);
  }
  if (
    CONTROL_CHAR_RE.test(title) ||
    CONTROL_CHAR_RE.test(original_title) ||
    CONTROL_CHAR_RE.test(authors) ||
    CONTROL_CHAR_RE.test(category)
  ) {
    return c.json({ detail: '资料标题、作者与分类不能包含控制字符' }, 400);
  }
  if (category === '全部') {
    return c.json({ detail: '资料分类不能为保留名称「全部」' }, 400);
  }
  const cover_url = sanitizeSafeUrl(body.cover_url);
  const tutorial_url = sanitizeSafeUrl(body.tutorial_url);
  const exercise_url = sanitizeSafeUrl(body.exercise_url);
  const github_url = sanitizeSafeUrl(body.github_url);
  const download_url = sanitizeSafeUrl(body.download_url);
  if ([cover_url, tutorial_url, exercise_url, github_url, download_url].some((u) => u === null)) {
    return c.json({ detail: '链接格式无效，仅支持 http(s) 网址或站内附件路径' }, 400);
  }
  const parsedOrderNum = typeof body.order_num === 'number'
    ? body.order_num
    : (typeof body.order_num === 'string' && body.order_num.trim() !== '' ? Number(body.order_num) : 0);
  const order_num = Number.isFinite(parsedOrderNum) ? clampOrderNum(parsedOrderNum) : 0;

  await ensureResourceUpdatedAtColumn(c.env.DB);
  const res = await c.env.DB.prepare(
    `INSERT INTO resource_books
     (title, original_title, authors, category, description, cover_url, tutorial_url, exercise_url, github_url, download_url, order_num, created_by_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
  ).bind(title, original_title, authors, category, description, cover_url, tutorial_url, exercise_url, github_url, download_url, order_num, user.id).run();

  const created = await c.env.DB.prepare('SELECT * FROM resource_books WHERE id = ?').bind(res.meta.last_row_id).first();
  return c.json(created);
});

app.put('/books/:id', async (c) => {
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ detail: '无效的资料 ID' }, 400);
  const body = await c.req.json().catch(() => ({}));

  await ensureResourceUpdatedAtColumn(c.env.DB);
  const existing = await c.env.DB.prepare('SELECT * FROM resource_books WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ detail: '资料条目不存在' }, 404);
  if (!canManageResource(c.get('user'), existing.created_by_id)) {
    return c.json({ detail: '只有资料创建者或管理员可以编辑' }, 403);
  }

  if (
    (body.title !== undefined && typeof body.title !== 'string') ||
    (body.original_title !== undefined && body.original_title !== null && typeof body.original_title !== 'string') ||
    (body.authors !== undefined && body.authors !== null && typeof body.authors !== 'string') ||
    (body.category !== undefined && body.category !== null && typeof body.category !== 'string') ||
    (body.description !== undefined && body.description !== null && typeof body.description !== 'string')
  ) {
    return c.json({ detail: '资料字段类型无效' }, 400);
  }

  const title = body.title !== undefined ? body.title.trim() : existing.title;
  if (!title) return c.json({ detail: '资料标题不能为空' }, 400);
  const original_title = body.original_title !== undefined
    ? (body.original_title === null ? '' : body.original_title.trim())
    : (existing.original_title ?? '');
  const authors = body.authors !== undefined
    ? (body.authors === null ? '' : body.authors.trim())
    : (existing.authors ?? '');
  const category = body.category !== undefined
    ? (body.category === null ? existing.category : (body.category.trim() || existing.category))
    : existing.category;
  const description = body.description !== undefined
    ? (body.description === null ? '' : body.description)
    : (existing.description ?? '');
  if (
    String(title).length > MAX_BOOK_TITLE_LENGTH ||
    String(original_title).length > MAX_BOOK_TITLE_LENGTH ||
    String(authors).length > MAX_BOOK_AUTHORS_LENGTH ||
    String(category).length > MAX_CATEGORY_NAME_LENGTH ||
    String(description).length > MAX_BOOK_DESC_LENGTH
  ) {
    return c.json({ detail: '资料字段长度超出限制' }, 400);
  }
  if (
    CONTROL_CHAR_RE.test(String(title)) ||
    CONTROL_CHAR_RE.test(String(original_title)) ||
    CONTROL_CHAR_RE.test(String(authors)) ||
    CONTROL_CHAR_RE.test(String(category))
  ) {
    return c.json({ detail: '资料标题、作者与分类不能包含控制字符' }, 400);
  }
  if (String(category) === '全部') {
    return c.json({ detail: '资料分类不能为保留名称「全部」' }, 400);
  }
  const cover_url = body.cover_url !== undefined ? sanitizeSafeUrl(body.cover_url) : (existing.cover_url ?? '');
  const tutorial_url = body.tutorial_url !== undefined ? sanitizeSafeUrl(body.tutorial_url) : (existing.tutorial_url ?? '');
  const exercise_url = body.exercise_url !== undefined ? sanitizeSafeUrl(body.exercise_url) : (existing.exercise_url ?? '');
  const github_url = body.github_url !== undefined ? sanitizeSafeUrl(body.github_url) : (existing.github_url ?? '');
  const download_url = body.download_url !== undefined ? sanitizeSafeUrl(body.download_url) : (existing.download_url ?? '');
  if ([cover_url, tutorial_url, exercise_url, github_url, download_url].some((u) => u === null)) {
    return c.json({ detail: '链接格式无效，仅支持 http(s) 网址或站内附件路径' }, 400);
  }
  const parsedOrderNum = typeof body.order_num === 'number'
    ? body.order_num
    : (typeof body.order_num === 'string' && body.order_num.trim() !== '' ? Number(body.order_num) : Number.NaN);
  const order_num = body.order_num !== undefined && Number.isFinite(parsedOrderNum)
    ? clampOrderNum(parsedOrderNum)
    : existing.order_num;

  await c.env.DB.prepare(
    `UPDATE resource_books
     SET title = ?, original_title = ?, authors = ?, category = ?, description = ?, cover_url = ?, tutorial_url = ?, exercise_url = ?, github_url = ?, download_url = ?, order_num = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).bind(title, original_title, authors, category, description, cover_url, tutorial_url, exercise_url, github_url, download_url, order_num, id).run();

  const updated = await c.env.DB.prepare('SELECT * FROM resource_books WHERE id = ?').bind(id).first();
  return c.json(updated);
});

app.delete('/books/:id', async (c) => {
  const user = c.get('user');
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) {
    return c.json({ detail: '无效的资料 ID' }, 400);
  }

  const book = await c.env.DB.prepare('SELECT id, title, created_by_id FROM resource_books WHERE id = ?').bind(id).first<{ id: number; title: string; created_by_id: number }>();
  if (!book) return c.json({ detail: '资料条目不存在' }, 404);

  if (!canManageResource(user, book.created_by_id)) {
    return c.json({ detail: '权限不足，无法删除此资料' }, 403);
  }

  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM favorites WHERE kind = 'book' AND target = ?").bind(String(id)),
    c.env.DB.prepare('DELETE FROM resource_books WHERE id = ?').bind(id),
  ]);
  return c.json({ message: '资料条目已删除' });
});

app.post('/pdf', async (c) => {
  return uploadAttachment(c, true);
});

export default app;
