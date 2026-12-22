import { describe, expect, it, vi } from 'vitest';
import { createToken } from '../middleware/auth';
import type { UserRow } from '../types';
import resourcesApp from './resources';

const SECRET = 'wave98-resources-test-jwt-secret-key-0123456789';
const STUDENT_USER: UserRow = {
  id: 41,
  name: 'Dave',
  real_name: 'Dave',
  nickname: 'Dave',
  email: 'dave@buaa.edu.cn',
  hashed_password: 'hash',
  role: 'student',
  identity: 'student',
  avatar: null,
  bio: null,
  token_version: 0,
  can_manage_seminars: 0,
  created_at: '2026-01-01T00:00:00Z',
};
const ADMIN_USER: UserRow = {
  ...STUDENT_USER,
  id: 1,
  name: 'Admin',
  real_name: 'Admin',
  nickname: 'Admin',
  email: 'admin@buaa.edu.cn',
  role: 'admin',
  identity: 'teacher',
  can_manage_seminars: 1,
};

function makeResourcesDb(opts: {
  user: UserRow;
  existingCat?: { id: number; name: string; is_default: number } | null;
  existingBook?: Record<string, unknown> | null;
  batchSpy?: (stmts: unknown[]) => void;
}) {
  return {
    prepare(sql: string) {
      const makeBound = (args: unknown[]) => ({
        sql,
        args,
        async first() {
          if (sql.includes('FROM users')) return opts.user;
          if (sql.includes('FROM resource_categories WHERE name = ?')) return opts.existingCat ?? null;
          if (sql.includes('FROM resource_books WHERE id = ?')) return opts.existingBook ?? null;
          return null;
        },
        async all() {
          return { results: [] };
        },
        async run() {
          return { success: true, meta: { last_row_id: 12, changes: 1 } };
        },
      });
      return {
        bind(...args: unknown[]) {
          return makeBound(args);
        },
        async all() {
          return makeBound([]).all();
        },
        async run() {
          return { success: true, meta: { changes: 0 } };
        },
      };
    },
    async batch(stmts: unknown[]) {
      opts.batchSpy?.(stmts);
      return [{ success: true, meta: { changes: 3 } }, { success: true }];
    },
  };
}

describe('Wave 98: /api/resources route input hardening, ownership & atomic deletes', () => {
  it('blocks control characters and reserved category 全部 on books & categories', async () => {
    const token = await createToken(STUDENT_USER, SECRET);
    const env = { JWT_SECRET: SECRET, DB: makeResourcesDb({ user: STUDENT_USER }) };

    const badSearchCtrl = await resourcesApp.request(
      'https://buaa-hep-hub.pages.dev/books?q=qft%00inject',
      { headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(badSearchCtrl.status).toBe(400);

    const badCatCtrl = await resourcesApp.request(
      'https://buaa-hep-hub.pages.dev/books?category=bad%0acat',
      { headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(badCatCtrl.status).toBe(400);

    const badPostReserved = await resourcesApp.request(
      'https://buaa-hep-hub.pages.dev/books',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'QFT Notes', category: '全部' }),
      },
      env as never
    );
    expect(badPostReserved.status).toBe(400);

    const badPostCtrl = await resourcesApp.request(
      'https://buaa-hep-hub.pages.dev/books',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'QFT\r\nNotes', category: '教材' }),
      },
      env as never
    );
    expect(badPostCtrl.status).toBe(400);

    const badUrl = await resourcesApp.request(
      'https://buaa-hep-hub.pages.dev/books',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'XSS Book', download_url: 'javascript:alert(1)' }),
      },
      env as never
    );
    expect(badUrl.status).toBe(400);
  });

  it('enforces creator/admin ownership on PUT/DELETE books and atomic category reassignment', async () => {
    const studentToken = await createToken(STUDENT_USER, SECRET);
    const adminToken = await createToken(ADMIN_USER, SECRET);
    const batchSpy = vi.fn();

    const otherOwnerEnv = {
      JWT_SECRET: SECRET,
      DB: makeResourcesDb({
        user: STUDENT_USER,
        existingBook: { id: 12, title: 'Other Book', category: '教材', created_by_id: 999, order_num: 0 },
      }),
    };
    const putForbidden = await resourcesApp.request(
      'https://buaa-hep-hub.pages.dev/books/12',
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Hijack' }),
      },
      otherOwnerEnv as never
    );
    expect(putForbidden.status).toBe(403);

    const adminDefaultCatEnv = {
      JWT_SECRET: SECRET,
      DB: makeResourcesDb({
        user: ADMIN_USER,
        existingCat: { id: 1, name: '教材', is_default: 1 },
      }),
    };
    const delDefaultCat = await resourcesApp.request(
      'https://buaa-hep-hub.pages.dev/categories/%E6%95%99%E6%9D%90',
      { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } },
      adminDefaultCatEnv as never
    );
    expect(delDefaultCat.status).toBe(400);

    const adminCustomCatEnv = {
      JWT_SECRET: SECRET,
      DB: makeResourcesDb({
        user: ADMIN_USER,
        existingCat: { id: 5, name: '讲义', is_default: 0 },
        batchSpy,
      }),
    };
    const delCustomCat = await resourcesApp.request(
      'https://buaa-hep-hub.pages.dev/categories/%E8%AE%B2%E4%B9%89',
      { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } },
      adminCustomCatEnv as never
    );
    expect(delCustomCat.status).toBe(200);
    expect(((await delCustomCat.json()) as { reassigned_count: number }).reassigned_count).toBe(3);
    expect(batchSpy).toHaveBeenCalledTimes(1);
  });
});
