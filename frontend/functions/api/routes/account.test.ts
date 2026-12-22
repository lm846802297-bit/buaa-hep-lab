import { describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import accountRoute from './account';
import { createToken } from '../middleware/auth';
import type { Env, UserRow } from '../types';

const TEST_SECRET = 'wave99-account-route-integration-secret-32chars!';

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 11,
    name: 'Alice',
    real_name: 'Alice Zhang',
    nickname: 'Alice',
    email: 'alice@buaa.edu.cn',
    hashed_password: bcrypt.hashSync('ValidPass123!', 4),
    role: 'student',
    identity: 'student',
    avatar: '',
    bio: 'HEP phenomenology',
    can_manage_seminars: 0,
    token_version: 1,
    created_at: '2026-01-01 00:00:00',
    ...overrides,
  };
}

function createMockDb(user: UserRow) {
  let currentUser: UserRow = { ...user };
  let homeLayout = '';

  const prepare = (sql: string) => {
    let bound: unknown[] = [];
    const stmt = {
      bind(...args: unknown[]) {
        bound = args;
        return stmt;
      },
      async first<T>() {
        if (sql.includes('INSERT INTO auth_rate_limits')) {
          return { attempts: 1, reset_at: Math.floor(Date.now() / 1000) + 60 } as unknown as T;
        }
        if (sql.includes('SELECT * FROM users WHERE id = ?')) {
          return (bound[0] === currentUser.id ? { ...currentUser } : null) as unknown as T;
        }
        if (sql.includes('SELECT home_layout FROM users WHERE id = ?')) {
          return { home_layout: homeLayout } as unknown as T;
        }
        if (sql.includes('SELECT id, name, real_name, nickname, email')) {
          const { hashed_password: _hp, token_version: _tv, ...pub } = currentUser;
          return pub as unknown as T;
        }
        if (sql.includes('SELECT id FROM users WHERE LOWER(email) = ?')) {
          return null as unknown as T;
        }
        return null as unknown as T;
      },
      async all<T>() {
        return { results: [] as T[], success: true };
      },
      async run() {
        if (sql.startsWith('UPDATE users SET name = ?, real_name = ?, nickname = ?, bio = ?')) {
          currentUser = {
            ...currentUser,
            name: String(bound[0]),
            real_name: String(bound[1]),
            nickname: String(bound[2]),
            bio: String(bound[3]),
          };
          return { success: true, meta: { changes: 1, last_row_id: currentUser.id } };
        }
        if (sql.startsWith('UPDATE users SET home_layout = ?')) {
          homeLayout = String(bound[0]);
          return { success: true, meta: { changes: 1, last_row_id: currentUser.id } };
        }
        if (sql.includes("UPDATE users SET home_layout = ''")) {
          homeLayout = '';
          return { success: true, meta: { changes: 1, last_row_id: currentUser.id } };
        }
        return { success: true, meta: { changes: 1, last_row_id: 1 } };
      },
    };
    return stmt;
  };

  return {
    db: { prepare } as unknown as D1Database,
    getUser: () => currentUser,
  };
}

describe('account route direct Hono integration', () => {
  it('hardens PUT /profile against NUL/ESC control chars in bio while allowing multiline text', async () => {
    const user = makeUser();
    const { db } = createMockDb(user);
    const token = await createToken(user, TEST_SECRET);
    const env = { DB: db, JWT_SECRET: TEST_SECRET } as unknown as Env;

    const badBioRes = await accountRoute.request(
      'http://localhost/profile',
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ bio: 'Collider physics\x1b[31m' }),
      },
      env
    );
    expect(badBioRes.status).toBe(400);

    const badNameRes = await accountRoute.request(
      'http://localhost/profile',
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: 'Alice\nInjected' }),
      },
      env
    );
    expect(badNameRes.status).toBe(400);

    const okRes = await accountRoute.request(
      'http://localhost/profile',
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ real_name: 'Alice Zhang', nickname: 'Alice', bio: 'Line 1\nLine 2\tCollider' }),
      },
      env
    );
    expect(okRes.status).toBe(200);
    const payload = await okRes.json() as { bio: string; hashed_password?: string };
    expect(payload.bio).toBe('Line 1\nLine 2\tCollider');
    expect(payload.hashed_password).toBeUndefined();
  });

  it('rejects control characters in email on PUT /credentials and protects home-layout bounds', async () => {
    const user = makeUser();
    const { db } = createMockDb(user);
    const token = await createToken(user, TEST_SECRET);
    const env = { DB: db, JWT_SECRET: TEST_SECRET } as unknown as Env;

    const badEmailRes = await accountRoute.request(
      'http://localhost/credentials',
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ current_password: 'ValidPass123!', email: 'evil\x00@buaa.edu.cn' }),
      },
      env
    );
    expect(badEmailRes.status).toBe(400);

    const protoRes = await accountRoute.request(
      'http://localhost/home-layout',
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: '{"constructor":{"polluted":true}}',
      },
      env
    );
    expect(protoRes.status).toBe(400);

    const saveRes = await accountRoute.request(
      'http://localhost/home-layout',
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: 2, widgets: ['seminars', 'arxiv'] }),
      },
      env
    );
    expect(saveRes.status).toBe(200);

    const getRes = await accountRoute.request(
      'http://localhost/home-layout',
      { headers: { Authorization: `Bearer ${token}` } },
      env
    );
    expect(getRes.status).toBe(200);
    const getBody = await getRes.json() as { has_custom_layout: boolean; layout: { version: number } };
    expect(getBody.has_custom_layout).toBe(true);
    expect(getBody.layout.version).toBe(2);

    const resetRes = await accountRoute.request(
      'http://localhost/home-layout',
      { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
      env
    );
    expect(resetRes.status).toBe(200);
  });
});
