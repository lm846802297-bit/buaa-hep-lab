import { describe, expect, it } from 'vitest';
import authRoute from './auth';
import { createToken } from '../middleware/auth';
import type { Env, UserRow } from '../types';

const TEST_SECRET = 'wave99-auth-route-integration-secret-32chars!!';

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 1,
    name: 'Admin User',
    real_name: 'Admin User',
    nickname: 'Admin',
    email: 'admin@buaa.edu.cn',
    hashed_password: '$2a$04$dummyhashvalueforauthroutetestingonly00000000000000000',
    role: 'admin',
    identity: 'teacher',
    avatar: '',
    bio: '',
    can_manage_seminars: 1,
    token_version: 1,
    created_at: '2026-01-01 00:00:00',
    ...overrides,
  };
}

function createMockDb(users: UserRow[]) {
  const inviteCodes: Array<Record<string, unknown>> = [];
  let nextInviteId = 1;

  const prepare = (sql: string) => {
    let bound: unknown[] = [];
    const stmt = {
      bind(...args: unknown[]) {
        bound = args;
        return stmt;
      },
      async first<T>() {
        if (sql.includes('SELECT * FROM users WHERE id = ?')) {
          return (users.find((u) => u.id === bound[0]) || null) as unknown as T;
        }
        if (sql.includes("SELECT count(*) as cnt FROM users WHERE role = 'admin'")) {
          const cnt = users.filter((u) => u.role === 'admin').length;
          return { cnt } as unknown as T;
        }
        if (sql.includes('FROM invite_codes WHERE id = ?')) {
          return (inviteCodes.find((c) => c.id === bound[0]) || null) as unknown as T;
        }
        if (sql.includes('SELECT id FROM users WHERE LOWER(email) = ?')) {
          return (users.find((u) => u.email.toLowerCase() === String(bound[0]).toLowerCase()) || null) as unknown as T;
        }
        return null as unknown as T;
      },
      async all<T>() {
        if (sql.includes('PRAGMA table_info(invite_codes)')) {
          return {
            results: [
              { name: 'id' }, { name: 'code' }, { name: 'note' },
              { name: 'registration_role' }, { name: 'registration_identity' },
            ] as unknown as T[],
            success: true,
          };
        }
        if (sql.includes('PRAGMA table_info(users)')) {
          return {
            results: [{ name: 'id' }, { name: 'tutorial_completed' }, { name: 'last_active_at' }] as unknown as T[],
            success: true,
          };
        }
        if (sql.includes('FROM invite_codes')) {
          return { results: inviteCodes as unknown as T[], success: true };
        }
        return { results: [] as T[], success: true };
      },
      async run() {
        if (sql.includes('INSERT INTO invite_codes')) {
          const id = nextInviteId++;
          inviteCodes.push({
            id,
            code: bound[0],
            note: bound[1],
            registration_role: bound[2],
            registration_identity: bound[3],
            is_active: 1,
            created_by_id: bound[4],
            created_at: '2026-12-22 00:00:00',
          });
          return { success: true, meta: { changes: 1, last_row_id: id } };
        }
        return { success: true, meta: { changes: 1, last_row_id: 1 } };
      },
    };
    return stmt;
  };

  return {
    prepare,
    async batch(stmts: Array<{ run(): Promise<unknown> }>) {
      return Promise.all(stmts.map((s) => s.run()));
    },
  } as unknown as D1Database;
}

describe('auth route direct Hono integration', () => {
  it('enforces admin RBAC and rejects control chars or non-strings in POST /invite-codes note', async () => {
    const admin = makeUser({ id: 1, role: 'admin' });
    const student = makeUser({ id: 2, role: 'student', identity: 'student', email: 'student@buaa.edu.cn' });
    const db = createMockDb([admin, student]);
    const adminToken = await createToken(admin, TEST_SECRET);
    const studentToken = await createToken(student, TEST_SECRET);
    const env = { DB: db, JWT_SECRET: TEST_SECRET } as unknown as Env;

    const forbidRes = await authRoute.request(
      'http://localhost/invite-codes',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'BUAA2026' }),
      },
      env
    );
    expect(forbidRes.status).toBe(403);

    const badTypeNoteRes = await authRoute.request(
      'http://localhost/invite-codes',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'BUAA2026', note: { injected: true } }),
      },
      env
    );
    expect(badTypeNoteRes.status).toBe(400);

    const badCtrlNoteRes = await authRoute.request(
      'http://localhost/invite-codes',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'BUAA2026', note: 'Fall cohort\x1b[31m' }),
      },
      env
    );
    expect(badCtrlNoteRes.status).toBe(400);

    const okRes = await authRoute.request(
      'http://localhost/invite-codes',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'buaa_2026', note: 'Fall 2026 PhD', registration_role: 'student', registration_identity: 'student' }),
      },
      env
    );
    expect(okRes.status).toBe(201);
    const created = await okRes.json() as { code: string; note: string };
    expect(created.code).toBe('BUAA_2026');
    expect(created.note).toBe('Fall 2026 PhD');
  });

  it('prevents last-admin self-demotion, rejects ESC in POST /members, and strips secrets on GET /me', async () => {
    const admin = makeUser({ id: 1, role: 'admin' });
    const db = createMockDb([admin]);
    const adminToken = await createToken(admin, TEST_SECRET);
    const env = { DB: db, JWT_SECRET: TEST_SECRET } as unknown as Env;

    const demoteRes = await authRoute.request(
      'http://localhost/members/1/role',
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'student' }),
      },
      env
    );
    expect(demoteRes.status).toBe(400);

    const badMemberRes = await authRoute.request(
      'http://localhost/members',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Bob\x1b', email: 'bob@buaa.edu.cn', password: 'StrongPassword123!' }),
      },
      env
    );
    expect(badMemberRes.status).toBe(400);

    const meRes = await authRoute.request(
      'http://localhost/me',
      { headers: { Authorization: `Bearer ${adminToken}` } },
      env
    );
    expect(meRes.status).toBe(200);
    expect(meRes.headers.get('Cache-Control')).toBe('no-store');
    const me = await meRes.json() as { id: number; hashed_password?: string };
    expect(me.id).toBe(1);
    expect(me.hashed_password).toBeUndefined();
  });
});
