import { describe, expect, it } from 'vitest';
import scheduleImportsRoute, { sanitizeOrderedDateRange } from './scheduleImports';
import { createToken } from '../middleware/auth';
import type { Env, UserRow } from '../types';

const TEST_SECRET = 'wave100-schedule-imports-route-test-secret-32c!';

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 11,
    name: 'Student Import',
    real_name: 'Student Import',
    nickname: 'Imp',
    email: 'imp@buaa.edu.cn',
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
  const pending = new Map<number, any>([
    [
      10,
      {
        id: 10,
        raw_text: 'Collider phenomenology talk announcement',
        inferred_type: 'notice',
        parsed_data: '{}',
        image_urls: '[]',
        file_attachments: '[]',
        status: 'pending',
        created_by_id: 11,
        created_by_name: 'Student Import',
        created_at: '2026-12-20 10:00:00',
      },
    ],
    [
      11,
      {
        id: 11,
        raw_text: 'Already completed import',
        inferred_type: 'notice',
        parsed_data: '{}',
        image_urls: '[]',
        file_attachments: '[]',
        status: 'completed',
        created_by_id: 99,
        created_by_name: 'Other User',
        created_at: '2026-12-20 10:00:00',
      },
    ],
  ]);
  let nextPendingId = 20;
  let nextNoticeId = 30;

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
        if (sql.includes('FROM pending_schedule_imports WHERE id = ?')) {
          return (pending.get(Number(bound[0])) || null) as unknown as T;
        }
        return null as unknown as T;
      },
      async all<T>() {
        if (sql.includes('FROM pending_schedule_imports') && sql.includes("status = 'pending'")) {
          const rows = Array.from(pending.values()).filter((r) => r.status === 'pending');
          return { results: rows as unknown as T[], success: true };
        }
        return { results: [] as T[], success: true };
      },
      async run() {
        if (sql.includes('INSERT INTO pending_schedule_imports')) {
          const id = nextPendingId++;
          pending.set(id, {
            id,
            raw_text: bound[0],
            inferred_type: bound[1],
            parsed_data: bound[2],
            image_urls: bound[3],
            file_attachments: bound[4],
            status: 'pending',
            created_by_id: bound[5],
            created_by_name: bound[6],
          });
          return { success: true, meta: { changes: 1, last_row_id: id } };
        }
        if (sql.includes("UPDATE pending_schedule_imports SET status = 'resolving'")) {
          const row = pending.get(Number(bound[0]));
          if (row && row.status === 'pending') {
            row.status = 'resolving';
            return { success: true, meta: { changes: 1 } };
          }
          return { success: true, meta: { changes: 0 } };
        }
        if (sql.includes("UPDATE pending_schedule_imports SET status = 'completed'")) {
          const row = pending.get(Number(bound[0]));
          if (row) row.status = 'completed';
          return { success: true, meta: { changes: row ? 1 : 0 } };
        }
        if (sql.includes('INSERT INTO notices')) {
          const id = nextNoticeId++;
          return { success: true, meta: { changes: 1, last_row_id: id } };
        }
        if (sql.includes('DELETE FROM pending_schedule_imports WHERE id = ?')) {
          const existed = pending.delete(Number(bound[0]));
          return { success: true, meta: { changes: existed ? 1 : 0 } };
        }
        return { success: true, meta: { changes: 0 } };
      },
    };
    return stmt;
  };

  return { prepare } as unknown as D1Database;
}

function makeEnv(db: D1Database, overrides: Partial<Env> = {}): Env {
  return {
    DB: db,
    JWT_SECRET: TEST_SECRET,
    ...overrides,
  } as Env;
}

describe('scheduleImports route integration (Wave 100)', () => {
  it('normalizes ordered date ranges and rejects impossible calendar dates', () => {
    expect(sanitizeOrderedDateRange('2026-02-30', '2026-03-01')).toEqual({ startDate: '', endDate: '2026-03-01' });
    expect(sanitizeOrderedDateRange('2026-12-28', '2026-12-20')).toEqual({ startDate: '2026-12-28', endDate: '2026-12-28' });
  });

  it('rejects unauthenticated requests with 401', async () => {
    const user = makeUser();
    const res = await scheduleImportsRoute.fetch(new Request('http://localhost/pending'), makeEnv(createMockDb(user)));
    expect(res.status).toBe(401);
  });

  it('validates POST /pending payloads and creates valid pending items', async () => {
    const user = makeUser();
    const env = makeEnv(createMockDb(user));
    const token = await createToken(user, TEST_SECRET);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const badCtrl = await scheduleImportsRoute.fetch(
      new Request('http://localhost/pending', { method: 'POST', headers, body: JSON.stringify({ raw_text: 'bad\x00text' }) }),
      env
    );
    expect(badCtrl.status).toBe(400);

    const badParsed = await scheduleImportsRoute.fetch(
      new Request('http://localhost/pending', { method: 'POST', headers, body: JSON.stringify({ raw_text: 'ok', parsed_data: '[1,2]' }) }),
      env
    );
    expect(badParsed.status).toBe(400);

    const created = await scheduleImportsRoute.fetch(
      new Request('http://localhost/pending', {
        method: 'POST',
        headers,
        body: JSON.stringify({ raw_text: 'HEP workshop notice', inferred_type: 'notice', parsed_data: { title: 'HEP' } }),
      }),
      env
    );
    expect(created.status).toBe(201);
    const data = (await created.json()) as { item: { id: number } };
    expect(data.item.id).toBeGreaterThanOrEqual(20);
  });

  it('rejects malformed body.data, completed rows, and control-char notices in POST /:id/resolve and resolves valid notices', async () => {
    const user = makeUser();
    const env = makeEnv(createMockDb(user));
    const token = await createToken(user, TEST_SECRET);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const nonObjData = await scheduleImportsRoute.fetch(
      new Request('http://localhost/10/resolve', {
        method: 'POST',
        headers,
        body: JSON.stringify({ target_type: 'notice', data: ['not-an-object'] }),
      }),
      env
    );
    expect(nonObjData.status).toBe(400);

    const alreadyDone = await scheduleImportsRoute.fetch(
      new Request('http://localhost/11/resolve', {
        method: 'POST',
        headers,
        body: JSON.stringify({ target_type: 'notice', data: { title: 'Test', content: 'Body' } }),
      }),
      env
    );
    expect(alreadyDone.status).toBe(409);

    const ctrlNotice = await scheduleImportsRoute.fetch(
      new Request('http://localhost/10/resolve', {
        method: 'POST',
        headers,
        body: JSON.stringify({ target_type: 'notice', data: { title: 'Bad\x07Title', content: 'Valid body' } }),
      }),
      env
    );
    expect(ctrlNotice.status).toBe(400);

    const resolved = await scheduleImportsRoute.fetch(
      new Request('http://localhost/10/resolve', {
        method: 'POST',
        headers,
        body: JSON.stringify({ target_type: 'notice', data: { title: 'Spring HEP Colloquium', content: 'Room 301' } }),
      }),
      env
    );
    expect(resolved.status).toBe(200);
    const payload = (await resolved.json()) as { success: boolean; target_type: string };
    expect(payload.success).toBe(true);
    expect(payload.target_type).toBe('notice');
  });

  it('enforces ownership on DELETE /:id and validates POST /scrape-url', async () => {
    const user = makeUser();
    const env = makeEnv(createMockDb(user));
    const token = await createToken(user, TEST_SECRET);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const forbiddenDelete = await scheduleImportsRoute.fetch(
      new Request('http://localhost/11', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }),
      env
    );
    expect(forbiddenDelete.status).toBe(403);

    const ctrlUrl = await scheduleImportsRoute.fetch(
      new Request('http://localhost/scrape-url', { method: 'POST', headers, body: JSON.stringify({ url: 'https://indico.cern.ch/\x1b' }) }),
      env
    );
    expect(ctrlUrl.status).toBe(400);

    const noAllowlist = await scheduleImportsRoute.fetch(
      new Request('http://localhost/scrape-url', { method: 'POST', headers, body: JSON.stringify({ url: 'https://indico.cern.ch/event/1' }) }),
      env
    );
    expect(noAllowlist.status).toBe(503);
  });
});
