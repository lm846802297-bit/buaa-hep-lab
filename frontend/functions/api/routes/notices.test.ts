import { describe, expect, it } from 'vitest';
import noticesRoute from './notices';
import { createToken } from '../middleware/auth';
import type { Env, UserRow } from '../types';

const TEST_SECRET = 'wave99-notices-route-integration-secret-32chars!';

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 5,
    name: 'Student A',
    real_name: 'Student A',
    nickname: 'StuA',
    email: 'stua@buaa.edu.cn',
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

function createMockDb(user: UserRow, onSearchSql?: (sql: string, params: unknown[]) => void) {
  const notices = [
    {
      id: 42,
      title: '100% Collider_Workshop',
      content: 'Important seminar update',
      category: 'academic',
      importance: 'important',
      start_date: '2026-12-20',
      end_date: '2026-12-30',
      attachments: '[]',
      created_by_id: 5,
      created_by_name: 'Student A',
    },
  ];
  let savedRating: string | null = null;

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
        if (sql.includes('SELECT * FROM notices WHERE id = ?') || sql.includes('SELECT id FROM notices WHERE id = ?')) {
          return (notices.find((n) => n.id === bound[0]) || null) as unknown as T;
        }
        if (sql.includes('SELECT rating FROM notice_ratings WHERE notice_id = ? AND user_id = ?')) {
          return (savedRating ? { rating: savedRating } : null) as unknown as T;
        }
        return null as unknown as T;
      },
      async all<T>() {
        if (sql.startsWith('SELECT * FROM notices WHERE 1=1')) {
          onSearchSql?.(sql, bound);
          return { results: notices as unknown as T[], success: true };
        }
        if (sql.includes('FROM notice_ratings') && sql.includes('GROUP BY')) {
          const rows = savedRating ? [{ notice_id: 42, rating: savedRating, cnt: 1 }] : [];
          return { results: rows as unknown as T[], success: true };
        }
        if (sql.includes('FROM notice_ratings') && sql.includes('WHERE user_id = ?')) {
          const rows = savedRating ? [{ notice_id: 42, rating: savedRating }] : [];
          return { results: rows as unknown as T[], success: true };
        }
        return { results: [] as T[], success: true };
      },
      async run() {
        if (sql.includes('INSERT INTO notice_ratings')) {
          savedRating = String(bound[2]);
          return { success: true, meta: { changes: 1, last_row_id: 1 } };
        }
        if (sql.includes('DELETE FROM notice_ratings')) {
          savedRating = null;
          return { success: true, meta: { changes: 1, last_row_id: 0 } };
        }
        return { success: true, meta: { changes: 1, last_row_id: 1 } };
      },
    };
    return stmt;
  };

  return { prepare } as unknown as D1Database;
}

describe('notices route direct Hono integration', () => {
  it('rejects control chars and oversized query params on GET /notices and escapes LIKE wildcards', async () => {
    const user = makeUser();
    let capturedSql = '';
    let capturedParams: unknown[] = [];
    const db = createMockDb(user, (sql, params) => {
      capturedSql = sql;
      capturedParams = params;
    });
    const token = await createToken(user, TEST_SECRET);
    const env = { DB: db, JWT_SECRET: TEST_SECRET } as unknown as Env;

    const badCatRes = await noticesRoute.request(
      'http://localhost/?category=academic%00bad',
      { headers: { Authorization: `Bearer ${token}` } },
      env
    );
    expect(badCatRes.status).toBe(400);

    const badKwRes = await noticesRoute.request(
      'http://localhost/?keyword=bad%1bquery',
      { headers: { Authorization: `Bearer ${token}` } },
      env
    );
    expect(badKwRes.status).toBe(400);

    const okRes = await noticesRoute.request(
      'http://localhost/?category=academic&keyword=100%25_Workshop',
      { headers: { Authorization: `Bearer ${token}` } },
      env
    );
    expect(okRes.status).toBe(200);
    expect(capturedSql).toContain("ESCAPE '\\'");
    expect(capturedParams).toContain('%100\\%\\_Workshop%');
  });

  it('validates notice IDs and rating enum on GET /:id and POST /:id/rate', async () => {
    const user = makeUser();
    const db = createMockDb(user);
    const token = await createToken(user, TEST_SECRET);
    const env = { DB: db, JWT_SECRET: TEST_SECRET } as unknown as Env;

    const invalidIdRes = await noticesRoute.request(
      'http://localhost/not-a-number',
      { headers: { Authorization: `Bearer ${token}` } },
      env
    );
    expect(invalidIdRes.status).toBe(400);

    const badRatingRes = await noticesRoute.request(
      'http://localhost/42/rate',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: 'invalid-emoji' }),
      },
      env
    );
    expect(badRatingRes.status).toBe(400);

    const okRateRes = await noticesRoute.request(
      'http://localhost/42/rate',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: 'super-happy' }),
      },
      env
    );
    expect(okRateRes.status).toBe(200);
    const rateBody = await okRateRes.json() as { my_rating: string; ratings_count: Record<string, number> };
    expect(rateBody.my_rating).toBe('super-happy');
    expect(rateBody.ratings_count['super-happy']).toBe(1);
  });
});
