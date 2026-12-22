import { describe, expect, it, vi } from 'vitest';
import { createToken } from '../middleware/auth';
import type { UserRow } from '../types';
import feedbackApp from './feedback';

const SECRET = 'wave98-feedback-test-jwt-secret-key-0123456789';
const STUDENT_USER: UserRow = {
  id: 31,
  name: 'Carol',
  real_name: 'Carol',
  nickname: 'Carol',
  email: 'carol@buaa.edu.cn',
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

function makeFeedbackDb(opts: {
  user: UserRow;
  parentExists?: boolean;
  replyOwned?: boolean;
  batchSpy?: (stmts: unknown[]) => void;
}) {
  return {
    prepare(sql: string) {
      const makeBound = (args: unknown[]) => ({
        sql,
        args,
        async first() {
          if (sql.includes('FROM users')) return opts.user;
          if (sql.includes('SELECT count(*) as cnt FROM feedback_replies')) return { cnt: 2 };
          if (sql.includes('SELECT id FROM issue_feedback WHERE id = ?')) return opts.parentExists ? { id: 9 } : null;
          if (sql.includes('SELECT * FROM issue_feedback WHERE id = ?')) {
            return { id: 9, user_id: opts.user.id, title: 'Bug', content: 'Details', page: '/hub', resolved: 0 };
          }
          if (sql.includes('SELECT r.id FROM feedback_replies r')) return opts.replyOwned ? { id: 5 } : null;
          if (sql.includes('SELECT r.*, a.name as admin_name FROM feedback_replies')) {
            return { id: 5, feedback_id: 9, admin_id: 1, content: 'Fixed', admin_name: 'Admin' };
          }
          return null;
        },
        async all() {
          return { results: [] };
        },
        async run() {
          return { success: true, meta: { last_row_id: 9 } };
        },
      });
      return {
        bind(...args: unknown[]) {
          return makeBound(args);
        },
        async all() {
          return makeBound([]).all();
        },
      };
    },
    async batch(stmts: unknown[]) {
      opts.batchSpy?.(stmts);
      return [{ success: true, meta: { last_row_id: 5 } }, { success: true }];
    },
  };
}

describe('Wave 98: /api/feedback route validation, admin RBAC & ownership isolation', () => {
  it('validates POST payload types/control chars and creates feedback', async () => {
    const token = await createToken(STUDENT_USER, SECRET);
    const env = { JWT_SECRET: SECRET, DB: makeFeedbackDb({ user: STUDENT_USER }) };

    const badCtrl = await feedbackApp.request(
      'https://buaa-hep-hub.pages.dev/',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Bad\x00Title', content: 'Hello', page: '/hub' }),
      },
      env as never
    );
    expect(badCtrl.status).toBe(400);

    const okRes = await feedbackApp.request(
      'https://buaa-hep-hub.pages.dev/',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Export works', content: 'Nice CSL-JSON export', page: '/publications' }),
      },
      env as never
    );
    expect(okRes.status).toBe(200);
    const created = (await okRes.json()) as Record<string, unknown>;
    expect(created.id).toBe(9);
    expect(created.resolved).toBe(false);
  });

  it('enforces admin-only listing/reply/patch and reply read ownership isolation', async () => {
    const studentToken = await createToken(STUDENT_USER, SECRET);
    const adminToken = await createToken(ADMIN_USER, SECRET);
    const batchSpy = vi.fn();

    const studentEnv = { JWT_SECRET: SECRET, DB: makeFeedbackDb({ user: STUDENT_USER, replyOwned: false }) };
    const listForbidden = await feedbackApp.request(
      'https://buaa-hep-hub.pages.dev/',
      { headers: { Authorization: `Bearer ${studentToken}` } },
      studentEnv as never
    );
    expect(listForbidden.status).toBe(403);

    const foreignRead = await feedbackApp.request(
      'https://buaa-hep-hub.pages.dev/replies/5/read',
      { method: 'PUT', headers: { Authorization: `Bearer ${studentToken}` } },
      studentEnv as never
    );
    expect(foreignRead.status).toBe(404);

    const unreadRes = await feedbackApp.request(
      'https://buaa-hep-hub.pages.dev/unread',
      { headers: { Authorization: `Bearer ${studentToken}` } },
      studentEnv as never
    );
    expect(unreadRes.status).toBe(200);
    expect(((await unreadRes.json()) as { count: number }).count).toBe(2);

    const adminEnv = { JWT_SECRET: SECRET, DB: makeFeedbackDb({ user: ADMIN_USER, parentExists: true, batchSpy }) };
    const replyRes = await feedbackApp.request(
      'https://buaa-hep-hub.pages.dev/9/replies',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: 'Resolved in Wave 98', resolved: true }),
      },
      adminEnv as never
    );
    expect(replyRes.status).toBe(200);
    expect(batchSpy).toHaveBeenCalledTimes(1);

    const badPatch = await feedbackApp.request(
      'https://buaa-hep-hub.pages.dev/9',
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolved: 'yes' }),
      },
      adminEnv as never
    );
    expect(badPatch.status).toBe(400);
  });
});
