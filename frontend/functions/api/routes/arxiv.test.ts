import { describe, expect, it } from 'vitest';
import arxivRoute, { getPublicArxivId } from './arxiv';
import { createToken } from '../middleware/auth';
import type { Env, UserRow } from '../types';

const TEST_SECRET = 'wave100-arxiv-route-integration-secret-32chars!';

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 14,
    name: 'Student Arxiv',
    real_name: 'Student Arxiv',
    nickname: 'Arx',
    email: 'arx@buaa.edu.cn',
    hashed_password: 'unused',
    role: 'student',
    identity: 'student',
    avatar: '',
    bio: '',
    can_manage_seminars: 0,
    token_version: 1,
    created_at: '2026-01-01 00:00:00',
    ...overrides,
  };
}

function createMockDb(user: UserRow) {
  let savedInterests: any = null;
  const dismissed = new Set<string>();
  const papers = new Map<number, any>([
    [
      101,
      {
        id: 101,
        arxiv_id: '2501.01234',
        title: 'Electroweak Baryogenesis',
        recommended_by_id: 14,
        title_zh: '',
        abstract_zh: '',
      },
    ],
    [
      102,
      {
        id: 102,
        arxiv_id: '2501.05678',
        title: 'Already Translated Paper',
        recommended_by_id: 14,
        title_zh: '已翻译标题',
        abstract_zh: '已翻译摘要',
      },
    ],
  ]);

  const prepare = (sql: string) => {
    let bound: unknown[] = [];
    const stmt = {
      bind(...args: unknown[]) {
        bound = args;
        return stmt;
      },
      async first<T>() {
        if (sql.includes('SELECT * FROM users WHERE id = ?')) {
          return (bound[0] === user.id ? user : null) as unknown as T;
        }
        if (sql.includes('FROM user_arxiv_interests WHERE user_id = ?')) {
          return (savedInterests || null) as unknown as T;
        }
        if (sql.includes('FROM arxiv_papers WHERE id = ?')) {
          return (papers.get(Number(bound[0])) || null) as unknown as T;
        }
        return null as unknown as T;
      },
      async all<T>() {
        return { results: [] as T[], success: true };
      },
      async run() {
        if (sql.includes('INSERT INTO user_arxiv_interests')) {
          savedInterests = {
            user_id: bound[0],
            directions_json: bound[1],
            categories_json: bound[2],
            keywords_json: bound[3],
            exclude_keywords_json: bound[4],
            max_results: bound[5],
          };
          return { success: true, meta: { changes: 1 } };
        }
        if (sql.includes('INSERT OR IGNORE INTO user_arxiv_discovery_dismissals')) {
          dismissed.add(String(bound[1]));
          return { success: true, meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM user_arxiv_discovery_dismissals WHERE user_id = ? AND lower(arxiv_id)')) {
          const id = String(bound[1]);
          const existed = dismissed.delete(id);
          return { success: true, meta: { changes: existed ? 1 : 0 } };
        }
        if (sql.includes('INSERT INTO paper_comments')) {
          return { success: true, meta: { changes: 1, last_row_id: 501 } };
        }
        if (sql.includes('UPDATE arxiv_papers') && sql.includes('SET title_zh = ?')) {
          const p = papers.get(Number(bound[3]));
          if (p) {
            p.title_zh = bound[0];
            p.abstract_zh = bound[1];
          }
          return { success: true, meta: { changes: 1 } };
        }
        return { success: true, meta: { changes: 0 } };
      },
    };
    return stmt;
  };

  const batch = async (stmts: Array<{ run: () => Promise<unknown> }>) => Promise.all(stmts.map((s) => s.run()));
  return { prepare, batch } as unknown as D1Database;
}

function makeEnv(db: D1Database): Env {
  return { DB: db, JWT_SECRET: TEST_SECRET } as Env;
}

describe('arxiv route integration (Wave 100)', () => {
  it('validates public proxy arXiv IDs without requiring auth', async () => {
    expect(getPublicArxivId('2501.01234v2')).toBe('2501.01234v2');
    expect(getPublicArxivId('../../etc/passwd')).toBeNull();

    const badProxy = await arxivRoute.fetch(
      new Request('http://localhost/proxy-markdown/not-an-arxiv-id'),
      makeEnv(createMockDb(makeUser()))
    );
    expect(badProxy.status).toBe(400);
  });

  it('rejects unauthenticated protected routes with 401', async () => {
    const res = await arxivRoute.fetch(new Request('http://localhost/interests'), makeEnv(createMockDb(makeUser())));
    expect(res.status).toBe(401);
  });

  it('validates POST /preview, PUT /interests, and discover dismissal endpoints', async () => {
    const user = makeUser();
    const env = makeEnv(createMockDb(user));
    const token = await createToken(user, TEST_SECRET);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const badPreview = await arxivRoute.fetch(
      new Request('http://localhost/preview', { method: 'POST', headers, body: JSON.stringify({ url_or_id: '2501.01234\x00' }) }),
      env
    );
    expect(badPreview.status).toBe(400);

    const badInterestsCtrl = await arxivRoute.fetch(
      new Request('http://localhost/interests', { method: 'PUT', headers, body: JSON.stringify({ keywords: ['higgs\x07'] }) }),
      env
    );
    expect(badInterestsCtrl.status).toBe(400);

    const okInterests = await arxivRoute.fetch(
      new Request('http://localhost/interests', {
        method: 'PUT',
        headers,
        body: JSON.stringify({ categories: ['hep-ph'], keywords: ['dark matter'] }),
      }),
      env
    );
    expect(okInterests.status).toBe(200);

    const badDismiss = await arxivRoute.fetch(
      new Request('http://localhost/discover/dismiss', { method: 'POST', headers, body: JSON.stringify({ arxiv_id: 'invalid-id' }) }),
      env
    );
    expect(badDismiss.status).toBe(400);

    const okDismiss = await arxivRoute.fetch(
      new Request('http://localhost/discover/dismiss', { method: 'POST', headers, body: JSON.stringify({ arxiv_id: '2501.01234v2' }) }),
      env
    );
    expect(okDismiss.status).toBe(200);
    const dismissData = (await okDismiss.json()) as { arxiv_id: string };
    expect(dismissData.arxiv_id).toBe('2501.01234');

    const okRestore = await arxivRoute.fetch(
      new Request('http://localhost/discover/dismiss/2501.01234', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }),
      env
    );
    expect(okRestore.status).toBe(200);
  });

  it('validates POST /:id/comments and Wave 100 POST /:id/translate guards', async () => {
    const user = makeUser();
    const env = makeEnv(createMockDb(user));
    const token = await createToken(user, TEST_SECRET);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const badComment = await arxivRoute.fetch(
      new Request('http://localhost/101/comments', { method: 'POST', headers, body: JSON.stringify({ content: 'Hi\x00there' }) }),
      env
    );
    expect(badComment.status).toBe(400);

    const okComment = await arxivRoute.fetch(
      new Request('http://localhost/101/comments', { method: 'POST', headers, body: JSON.stringify({ content: 'Great loop calculation!' }) }),
      env
    );
    expect(okComment.status).toBe(200);

    const nonStringTrans = await arxivRoute.fetch(
      new Request('http://localhost/101/translate', { method: 'POST', headers, body: JSON.stringify({ title_zh: 12345 }) }),
      env
    );
    expect(nonStringTrans.status).toBe(400);

    const ctrlTrans = await arxivRoute.fetch(
      new Request('http://localhost/101/translate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ title_zh: '电弱重子生成\x07', abstract_zh: '摘要正文' }),
      }),
      env
    );
    expect(ctrlTrans.status).toBe(400);

    const forbiddenOverwrite = await arxivRoute.fetch(
      new Request('http://localhost/102/translate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ title_zh: '新标题', abstract_zh: '新摘要' }),
      }),
      env
    );
    expect(forbiddenOverwrite.status).toBe(403);

    const okTrans = await arxivRoute.fetch(
      new Request('http://localhost/101/translate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ title_zh: '电弱重子生成', abstract_zh: '第一行\n第二行' }),
      }),
      env
    );
    expect(okTrans.status).toBe(200);
  });
});
