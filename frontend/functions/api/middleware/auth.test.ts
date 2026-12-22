import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import {
  hasSigningSecret,
  canManageSeminars,
  canManageResource,
  isAssignedPresenter,
  createToken,
  verifyToken,
  authMiddleware,
  adminOnlyMiddleware,
  seminarManagerMiddleware,
} from './auth';
import type { Env, UserRow } from '../types';

const SECRET = 'wave101-auth-middleware-unit-test-secret-32chars!';

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 21,
    name: 'Alice Wu',
    real_name: 'Alice Wu',
    nickname: 'Alice',
    email: 'alice@buaa.edu.cn',
    hashed_password: 'unused',
    role: 'student',
    identity: 'student',
    avatar: '',
    bio: '',
    can_manage_seminars: 0,
    token_version: 2,
    created_at: '2026-01-01 00:00:00',
    ...overrides,
  };
}

function createMockDb(users: UserRow[], nameLookupRows: Array<{ id: number }> = []) {
  const byId = new Map(users.map((u) => [u.id, u]));
  return {
    prepare(sql: string) {
      let bound: unknown[] = [];
      const stmt = {
        bind(...args: unknown[]) {
          bound = args;
          return stmt;
        },
        async first<T>() {
          if (sql.includes('SELECT * FROM users WHERE id = ?')) {
            return (byId.get(Number(bound[0])) || null) as unknown as T;
          }
          return null as unknown as T;
        },
        async all<T>() {
          if (sql.includes('SELECT id FROM users WHERE LOWER(TRIM(name))')) {
            return { results: nameLookupRows as unknown as T[], success: true };
          }
          return { results: [] as T[], success: true };
        },
      };
      return stmt;
    },
  } as unknown as D1Database;
}

describe('auth middleware & JWT helpers (Wave 101)', () => {
  it('evaluates signing secret strength, RBAC helpers, and assigned presenter matching', async () => {
    expect(hasSigningSecret('short')).toBe(false);
    expect(hasSigningSecret(SECRET)).toBe(true);

    const student = makeUser();
    const manager = makeUser({ id: 22, can_manage_seminars: 1 });
    const teacher = makeUser({ id: 23, role: 'teacher' });
    const admin = makeUser({ id: 1, role: 'admin' });

    expect(canManageSeminars(undefined)).toBe(false);
    expect(canManageSeminars(student)).toBe(false);
    expect(canManageSeminars(manager)).toBe(true);
    expect(canManageSeminars(teacher)).toBe(true);
    expect(canManageSeminars(admin)).toBe(true);

    expect(canManageResource(student, 21)).toBe(true);
    expect(canManageResource(student, 99)).toBe(false);
    expect(canManageResource(admin, 99)).toBe(true);

    const uniqueDb = createMockDb([student], [{ id: 21 }]);
    expect(await isAssignedPresenter(uniqueDb, student, { presenter_id: 21 })).toBe(true);
    expect(await isAssignedPresenter(uniqueDb, student, { presenter_id: 99 })).toBe(false);
    expect(await isAssignedPresenter(uniqueDb, student, { presenter_name: 'Alice Wu' })).toBe(true);

    const ambiguousDb = createMockDb([student], [{ id: 21 }, { id: 22 }]);
    expect(await isAssignedPresenter(ambiguousDb, student, { presenter_name: 'Alice Wu' })).toBe(false);
  });

  it('signs and verifies HS256 JWTs and rejects tampered, wrong-secret, or alg:none tokens', async () => {
    const user = makeUser();
    const token = await createToken(user, SECRET);
    const payload = await verifyToken(token, SECRET);
    expect(payload).not.toBeNull();
    expect(payload?.sub).toBe('21');
    expect(payload?.token_version).toBe(2);

    expect(await verifyToken(token, 'other-secret-that-is-also-longer-than-32-chars!!')).toBeNull();
    expect(await verifyToken(token.slice(0, -3) + 'AAA', SECRET)).toBeNull();

    const parts = token.split('.');
    const noneHeader = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' })).replace(/=+$/, '');
    expect(await verifyToken(`${noneHeader}.${parts[1]}.${parts[2]}`, SECRET)).toBeNull();
  });

  it('enforces authMiddleware token_version revocation, adminOnlyMiddleware, and seminarManagerMiddleware', async () => {
    const student = makeUser({ token_version: 2 });
    const admin = makeUser({ id: 1, role: 'admin', token_version: 1 });
    const manager = makeUser({ id: 22, can_manage_seminars: 1, token_version: 1 });

    const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();
    app.use('*', authMiddleware);
    app.get('/me', (c) => c.json({ id: c.get('user').id }));
    app.get('/admin', adminOnlyMiddleware, (c) => c.json({ ok: true }));
    app.get('/seminar', seminarManagerMiddleware, (c) => c.json({ ok: true }));

    const db = createMockDb([student, admin, manager]);
    const env = { DB: db, JWT_SECRET: SECRET } as Env;

    const noSecretRes = await app.fetch(new Request('http://localhost/me'), { DB: db, JWT_SECRET: 'short' } as Env);
    expect(noSecretRes.status).toBe(503);

    const noTokenRes = await app.fetch(new Request('http://localhost/me'), env);
    expect(noTokenRes.status).toBe(401);

    const staleToken = await createToken(makeUser({ token_version: 1 }), SECRET);
    const revokedRes = await app.fetch(new Request('http://localhost/me', { headers: { Authorization: `Bearer ${staleToken}` } }), env);
    expect(revokedRes.status).toBe(401);

    const stuToken = await createToken(student, SECRET);
    const meRes = await app.fetch(new Request('http://localhost/me', { headers: { Authorization: `Bearer ${stuToken}` } }), env);
    expect(meRes.status).toBe(200);

    const stuAdminRes = await app.fetch(new Request('http://localhost/admin', { headers: { Authorization: `Bearer ${stuToken}` } }), env);
    expect(stuAdminRes.status).toBe(403);

    const stuSemRes = await app.fetch(new Request('http://localhost/seminar', { headers: { Authorization: `Bearer ${stuToken}` } }), env);
    expect(stuSemRes.status).toBe(403);

    const mgrToken = await createToken(manager, SECRET);
    const mgrSemRes = await app.fetch(new Request('http://localhost/seminar', { headers: { Authorization: `Bearer ${mgrToken}` } }), env);
    expect(mgrSemRes.status).toBe(200);

    const admToken = await createToken(admin, SECRET);
    const admRes = await app.fetch(new Request('http://localhost/admin', { headers: { Authorization: `Bearer ${admToken}` } }), env);
    expect(admRes.status).toBe(200);
  });
});
