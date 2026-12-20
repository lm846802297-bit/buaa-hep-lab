import { Hono } from 'hono';
import { Env, UserRow } from '../types';
import { authMiddleware } from '../middleware/auth';
import { parsePositiveIntId, safeDecodeURIComponent } from '../utils/params';

const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();

app.use('*', authMiddleware);

const D1_IN_CHUNK_SIZE = 40;

async function fetchByColumnChunks<T>(
  db: D1Database,
  table: 'library_papers' | 'resource_books',
  column: 'arxiv_id' | 'id',
  values: (string | number)[]
): Promise<T[]> {
  const unique = Array.from(new Set(values));
  if (!unique.length) return [];
  const rows: T[] = [];
  for (let i = 0; i < unique.length; i += D1_IN_CHUNK_SIZE) {
    const chunk = unique.slice(i, i + D1_IN_CHUNK_SIZE);
    const placeholders = chunk.map(() => '?').join(', ');
    const { results } = await db.prepare(
      `SELECT * FROM ${table} WHERE ${column} IN (${placeholders})`
    ).bind(...chunk).all<T>();
    if (results?.length) rows.push(...results);
  }
  return rows;
}

app.get('', async (c) => {
  const user = c.get('user');
  const { results: rows } = await c.env.DB.prepare(
    'SELECT kind, target, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC'
  ).bind(user.id).all();

  const entries = (rows || []) as Array<{ kind: string; target: string; created_at: string }>;
  if (!entries.length) {
    return c.json([]);
  }

  const paperTargets: string[] = [];
  const paperNumericIds: number[] = [];
  const bookIds: number[] = [];

  for (const entry of entries) {
    if (entry.kind === 'paper' && typeof entry.target === 'string' && entry.target) {
      paperTargets.push(entry.target);
      const numId = parsePositiveIntId(entry.target);
      if (numId !== null) paperNumericIds.push(numId);
    } else if (entry.kind === 'book' && typeof entry.target === 'string') {
      const bookId = parsePositiveIntId(entry.target);
      if (bookId !== null) bookIds.push(bookId);
    }
  }

  const [papersByArxiv, papersById, directAccessRows, books] = await Promise.all([
    fetchByColumnChunks<any>(c.env.DB, 'library_papers', 'arxiv_id', paperTargets),
    fetchByColumnChunks<any>(c.env.DB, 'library_papers', 'id', paperNumericIds),
    paperTargets.length
      ? c.env.DB.prepare('SELECT paper_id FROM library_access WHERE user_id = ?')
          .bind(user.id)
          .all<{ paper_id: number }>()
          .then((r) => r.results || [])
      : Promise.resolve([] as Array<{ paper_id: number }>),
    fetchByColumnChunks<any>(c.env.DB, 'resource_books', 'id', bookIds),
  ]);

  const paperMapByArxiv = new Map<string, any>();
  const paperMapById = new Map<number, any>();
  for (const paper of [...papersByArxiv, ...papersById]) {
    if (!paper) continue;
    if (paper.arxiv_id && !paperMapByArxiv.has(String(paper.arxiv_id))) {
      paperMapByArxiv.set(String(paper.arxiv_id), paper);
    }
    const pid = Number(paper.id);
    if (Number.isInteger(pid) && pid > 0 && !paperMapById.has(pid)) {
      paperMapById.set(pid, paper);
    }
  }
  const directSet = new Set<number>(directAccessRows.map((r) => Number(r.paper_id)));
  const bookMap = new Map<number, any>();
  for (const book of books) {
    const bid = Number(book?.id);
    if (Number.isInteger(bid) && bid > 0 && !bookMap.has(bid)) {
      bookMap.set(bid, book);
    }
  }

  const result: any[] = [];
  for (const entry of entries) {
    const kind = entry.kind;
    const target = entry.target;

    if (kind === 'paper') {
      const numericId = parsePositiveIntId(target);
      const paper = paperMapByArxiv.get(target) || (numericId !== null ? paperMapById.get(numericId) : null);
      if (!paper) continue;

      const hasDirectAccess = directSet.has(Number(paper.id));
      if (!paper.from_recommendation && !paper.from_seminar && !hasDirectAccess) {
        continue;
      }

      let authorsList: string[] = [];
      try {
        const parsedAuthors = JSON.parse(paper.authors || '[]');
        authorsList = Array.isArray(parsedAuthors)
          ? parsedAuthors.filter((item): item is string => typeof item === 'string')
          : (typeof paper.authors === 'string' && paper.authors ? [paper.authors] : []);
      } catch {
        authorsList = typeof paper.authors === 'string' && paper.authors ? [paper.authors] : [];
      }

      const item = {
        ...paper,
        authors: authorsList,
        from_direct: hasDirectAccess,
        from_recommendation: Boolean(paper.from_recommendation),
        arxiv_url: paper.arxiv_id && !paper.arxiv_id.startsWith('doi:') && !paper.arxiv_id.startsWith('url:')
          ? `https://arxiv.org/abs/${paper.arxiv_id}`
          : '',
        doi_url: paper.source_url && paper.source_url.toLowerCase().startsWith('https://doi.org/')
          ? paper.source_url
          : ''
      };

      result.push({
        kind,
        target,
        saved_at: entry.created_at,
        item
      });
    } else if (kind === 'book') {
      const bookId = parsePositiveIntId(target);
      if (!bookId) continue;

      const book = bookMap.get(bookId);
      if (!book) continue;

      result.push({
        kind,
        target,
        saved_at: entry.created_at,
        item: book
      });
    }
  }

  return c.json(result);
});

app.put('/:kind/:target{.*}', async (c) => {
  const user = c.get('user');
  const kind = c.req.param('kind');
  const decodedTarget = safeDecodeURIComponent(c.req.param('target') || '');
  if (decodedTarget === null) return c.json({ detail: '收藏目标参数编码无效' }, 400);
  let target = decodedTarget.trim();

  if (kind !== 'paper' && kind !== 'book') {
    return c.json({ detail: '不支持的收藏类型' }, 400);
  }
  if (!target) {
    return c.json({ detail: '收藏目标不能为空' }, 400);
  }

  if (kind === 'paper') {
    let paper = await c.env.DB.prepare(
      'SELECT * FROM library_papers WHERE arxiv_id = ? OR id = ? LIMIT 1'
    ).bind(target, target).first<any>();

    if (paper) {
      if (!paper.from_recommendation && !paper.from_seminar) {
        const hasAccess = await c.env.DB.prepare(
          'SELECT 1 FROM library_access WHERE paper_id = ? AND user_id = ?'
        ).bind(paper.id, user.id).first();
        if (!hasAccess) {
          return c.json({ detail: '内容不存在或无权访问' }, 404);
        }
      }
      target = typeof paper.arxiv_id === 'string' && paper.arxiv_id.trim()
        ? paper.arxiv_id.trim()
        : String(paper.id);
    } else {
      const arxivPaper = await c.env.DB.prepare(
        `SELECT ap.id, ap.arxiv_id
         FROM arxiv_papers ap
         LEFT JOIN recommendation_audiences ra ON ra.paper_id = ap.id
         LEFT JOIN recommendation_recipients rr ON rr.paper_id = ap.id AND rr.user_id = ?
         WHERE ap.arxiv_id = ?
           AND (ra.paper_id IS NULL OR ap.recommended_by_id = ? OR rr.user_id IS NOT NULL)
         ORDER BY ap.id DESC
         LIMIT 1`
      ).bind(user.id, target, user.id).first<{ id: number; arxiv_id?: string | null }>();

      if (!arxivPaper) {
        return c.json({ detail: '内容不存在或无权访问' }, 404);
      }
      target = typeof arxivPaper.arxiv_id === 'string' && arxivPaper.arxiv_id.trim()
        ? arxivPaper.arxiv_id.trim()
        : String(arxivPaper.id);
    }
  } else {
    const bookId = parsePositiveIntId(target);
    if (!bookId) return c.json({ detail: '无效的目标 ID' }, 400);
    const book = await c.env.DB.prepare('SELECT id FROM resource_books WHERE id = ?').bind(bookId).first();
    if (!book) return c.json({ detail: '资料不存在或无权访问' }, 404);
    target = String(bookId);
  }

  await c.env.DB.prepare(
    `INSERT OR IGNORE INTO favorites (user_id, kind, target, created_at)
     VALUES (?, ?, ?, datetime('now'))`
  ).bind(user.id, kind, target).run();

  return c.json({ saved: true });
});

app.delete('/:kind/:target{.*}', async (c) => {
  const user = c.get('user');
  const kind = c.req.param('kind');
  const decodedTarget = safeDecodeURIComponent(c.req.param('target') || '');
  if (decodedTarget === null) return c.json({ detail: '收藏目标参数编码无效' }, 400);
  const target = decodedTarget.trim();

  if (kind !== 'paper' && kind !== 'book') {
    return c.json({ detail: '不支持的收藏类型' }, 400);
  }
  if (!target) {
    return c.json({ detail: '收藏目标不能为空' }, 400);
  }

  let targetId = target;
  if (kind === 'paper') {
    const paper = await c.env.DB.prepare(
      'SELECT id, arxiv_id FROM library_papers WHERE arxiv_id = ? OR id = ? LIMIT 1'
    ).bind(target, target).first<{ id: number; arxiv_id?: string | null }>();
    if (paper) {
      targetId = typeof paper.arxiv_id === 'string' && paper.arxiv_id.trim()
        ? paper.arxiv_id.trim()
        : String(paper.id);
    }
  } else {
    const bookId = parsePositiveIntId(target);
    if (bookId !== null) {
      targetId = String(bookId);
    }
  }

  await c.env.DB.prepare(
    'DELETE FROM favorites WHERE user_id = ? AND kind = ? AND (target = ? OR target = ?)'
  ).bind(user.id, kind, target, targetId).run();

  return c.json({ saved: false });
});

export default app;
