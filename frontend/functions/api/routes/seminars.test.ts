import { describe, expect, it } from 'vitest';
import seminarsRoute from './seminars';
import { createToken } from '../middleware/auth';
import type { Env, UserRow } from '../types';

const TEST_SECRET = 'wave100-seminars-route-integration-secret-32c!';

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 15,
    name: 'Presenter One',
    real_name: 'Presenter One',
    nickname: 'P1',
    email: 'p1@buaa.edu.cn',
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

function createMockDb(users: UserRow[], onLikeSql?: (sql: string, params: unknown[]) => void) {
  const userMap = new Map(users.map((u) => [u.id, u]));
  const settings = new Map<string, string>([
    ['abstract_reminder_days', '7'],
    ['arxiv_reminder_days', '5'],
  ]);
  const schedules = new Map<number, any>([
    [
      7,
      {
        id: 7,
        date: '2026-12-30',
        presenter: 'Presenter One',
        presenter_id: 15,
        topic: 'Collider EFT',
        abstract: 'Original abstract',
        location: 'Room 511',
        status: 'upcoming',
      },
    ],
    [
      8,
      {
        id: 8,
        date: '2027-01-06',
        presenter: 'Other Presenter',
        presenter_id: 99,
        topic: 'Dark Sector',
        abstract: '',
        location: 'Room 511',
        status: 'upcoming',
      },
    ],
  ]);
  const interests = new Set<string>();

  const prepare = (sql: string) => {
    let bound: unknown[] = [];
    const stmt = {
      bind(...args: unknown[]) {
        bound = args;
        return stmt;
      },
      async first<T>() {
        if (sql.includes('SELECT * FROM users WHERE id = ?')) {
          return (userMap.get(Number(bound[0])) || null) as unknown as T;
        }
        if (sql.includes('SELECT * FROM seminar_schedules WHERE id = ?') || sql.includes('SELECT id FROM seminar_schedules WHERE id = ?')) {
          return (schedules.get(Number(bound[0])) || null) as unknown as T;
        }
        if (sql.includes('FROM schedule_interests') && sql.includes('SELECT item_type')) {
          const key = `${bound[0]}:${bound[1]}:${bound[2]}`;
          return (interests.has(key) ? { item_type: bound[2] } : null) as unknown as T;
        }
        if (sql.includes('SELECT COUNT(*) as count FROM schedule_interests')) {
          const itemId = bound[0];
          let count = 0;
          for (const k of interests) {
            if (k.includes(`:${itemId}:`)) count++;
          }
          return { count } as unknown as T;
        }
        if (sql.includes('FROM library_papers') && sql.includes("ESCAPE '\\'")) {
          onLikeSql?.(sql, bound);
          return null as unknown as T;
        }
        return null as unknown as T;
      },
      async all<T>() {
        if (sql.includes('FROM system_settings')) {
          const rows = Array.from(settings.entries()).map(([key, value]) => ({ key, value }));
          return { results: rows as unknown as T[], success: true };
        }
        return { results: [] as T[], success: true };
      },
      async run() {
        if (sql.includes("INSERT INTO system_settings (key, value) VALUES ('abstract_reminder_days'")) {
          settings.set('abstract_reminder_days', String(bound[0]));
          return { success: true, meta: { changes: 1 } };
        }
        if (sql.includes("INSERT INTO system_settings (key, value) VALUES ('arxiv_reminder_days'")) {
          settings.set('arxiv_reminder_days', String(bound[0]));
          return { success: true, meta: { changes: 1 } };
        }
        if (sql.includes('INSERT OR IGNORE INTO schedule_interests')) {
          interests.add(`${bound[0]}:${bound[2]}:${bound[1]}`);
          return { success: true, meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM schedule_interests')) {
          interests.delete(`${bound[0]}:${bound[1]}:${bound[2]}`);
          return { success: true, meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE seminar_schedules SET topic = ? WHERE id = ?')) {
          const row = schedules.get(Number(bound[1]));
          if (row) row.topic = bound[0];
          return { success: true, meta: { changes: row ? 1 : 0 } };
        }
        if (sql.includes('UPDATE seminar_schedules SET abstract = ?')) {
          const id = Number(bound[bound.length - 1]);
          const row = schedules.get(id);
          if (row) row.abstract = bound[0];
          return { success: true, meta: { changes: row ? 1 : 0 } };
        }
        if (sql.startsWith('UPDATE seminar_schedules SET location = ?')) {
          let changes = 0;
          for (const row of schedules.values()) {
            if (row.status === 'upcoming') {
              row.location = bound[0];
              changes++;
            }
          }
          return { success: true, meta: { changes } };
        }
        return { success: true, meta: { changes: 0 } };
      },
    };
    return stmt;
  };

  return { prepare } as unknown as D1Database;
}

function makeEnv(db: D1Database): Env {
  return { DB: db, JWT_SECRET: TEST_SECRET } as Env;
}

describe('seminars route integration (Wave 100)', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const res = await seminarsRoute.fetch(new Request('http://localhost/settings'), makeEnv(createMockDb([makeUser()])));
    expect(res.status).toBe(401);
  });

  it('enforces admin RBAC and bounds on PUT /settings and escapes LIKE in GET /check-arxiv-presented', async () => {
    const student = makeUser();
    const admin = makeUser({ id: 1, role: 'admin', name: 'Admin', real_name: 'Admin' });
    let capturedSql = '';
    const env = makeEnv(createMockDb([student, admin], (sql) => { capturedSql = sql; }));
    const studentToken = await createToken(student, TEST_SECRET);
    const adminToken = await createToken(admin, TEST_SECRET);

    const forbidden = await seminarsRoute.fetch(
      new Request('http://localhost/settings', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ abstract_reminder_days: 3, arxiv_reminder_days: 3 }),
      }),
      env
    );
    expect(forbidden.status).toBe(403);

    const badRange = await seminarsRoute.fetch(
      new Request('http://localhost/settings', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ abstract_reminder_days: 999, arxiv_reminder_days: 3 }),
      }),
      env
    );
    expect(badRange.status).toBe(400);

    const okSettings = await seminarsRoute.fetch(
      new Request('http://localhost/settings', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ abstract_reminder_days: 4, arxiv_reminder_days: 2 }),
      }),
      env
    );
    expect(okSettings.status).toBe(200);

    const checkRes = await seminarsRoute.fetch(
      new Request('http://localhost/check-arxiv-presented?arxiv_id=2501.01234', {
        headers: { Authorization: `Bearer ${studentToken}` },
      }),
      env
    );
    expect(checkRes.status).toBe(200);
    expect(capturedSql).toContain("ESCAPE '\\'");
  });

  it('toggles interest and enforces Wave 100 control-char checks on topic, abstract, and batch-location', async () => {
    const student = makeUser();
    const admin = makeUser({ id: 1, role: 'admin', name: 'Admin', real_name: 'Admin' });
    const env = makeEnv(createMockDb([student, admin]));
    const studentToken = await createToken(student, TEST_SECRET);
    const adminToken = await createToken(admin, TEST_SECRET);
    const stuHeaders = { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' };
    const admHeaders = { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' };

    const toggleOn = await seminarsRoute.fetch(
      new Request('http://localhost/interest-toggle', { method: 'POST', headers: stuHeaders, body: JSON.stringify({ item_type: 'seminar', item_id: 7 }) }),
      env
    );
    expect(toggleOn.status).toBe(200);
    expect(((await toggleOn.json()) as { is_interested: boolean }).is_interested).toBe(true);

    const badTopicCtrl = await seminarsRoute.fetch(
      new Request('http://localhost/7/topic', { method: 'PUT', headers: stuHeaders, body: JSON.stringify({ topic: 'Bad\x07Topic' }) }),
      env
    );
    expect(badTopicCtrl.status).toBe(400);

    const forbiddenTopic = await seminarsRoute.fetch(
      new Request('http://localhost/8/topic', { method: 'PUT', headers: stuHeaders, body: JSON.stringify({ topic: 'Not Mine' }) }),
      env
    );
    expect(forbiddenTopic.status).toBe(403);

    const okTopic = await seminarsRoute.fetch(
      new Request('http://localhost/7/topic', { method: 'PUT', headers: stuHeaders, body: JSON.stringify({ topic: 'Updated EFT Topic' }) }),
      env
    );
    expect(okTopic.status).toBe(200);

    const badAbsCtrl = await seminarsRoute.fetch(
      new Request('http://localhost/7/abstract', { method: 'PUT', headers: stuHeaders, body: JSON.stringify({ abstract: 'Line 1\x00Bad' }) }),
      env
    );
    expect(badAbsCtrl.status).toBe(400);

    const badBatchLoc = await seminarsRoute.fetch(
      new Request('http://localhost/batch-location', { method: 'POST', headers: admHeaders, body: JSON.stringify({ location: 'Room\x1b511' }) }),
      env
    );
    expect(badBatchLoc.status).toBe(400);

    const okBatchLoc = await seminarsRoute.fetch(
      new Request('http://localhost/batch-location', { method: 'POST', headers: admHeaders, body: JSON.stringify({ location: '沙河主楼 C511', scope: 'upcoming' }) }),
      env
    );
    expect(okBatchLoc.status).toBe(200);
    expect(((await okBatchLoc.json()) as { updated_count: number }).updated_count).toBe(2);
  });
});
