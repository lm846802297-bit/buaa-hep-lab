import { describe, expect, it, vi } from 'vitest';
import { createToken } from '../middleware/auth';
import type { UserRow } from '../types';
import libraryApp from './library';

const SECRET = 'wave98-library-test-jwt-secret-key-0123456789';
const STUDENT_USER: UserRow = {
  id: 11,
  name: 'Student',
  real_name: 'Student',
  nickname: 'Student',
  email: 'student@buaa.edu.cn',
  hashed_password: 'hash',
  role: 'student',
  identity: 'student',
  avatar: null,
  bio: null,
  token_version: 1,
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

function makeLibraryDb(opts: {
  user: UserRow;
  papers?: Record<string, unknown>[];
  directPaperIds?: number[];
  existingPaper?: { id: number; arxiv_id?: string | null } | null;
  aliases?: { alias_id: string }[];
  batchSpy?: (stmts: unknown[]) => void;
  capturedParams?: unknown[][];
}) {
  return {
    prepare(sql: string) {
      const makeBound = (args: unknown[]) => ({
        sql,
        args,
        async first() {
          if (sql.includes('FROM users')) return opts.user;
          if (sql.includes('SELECT id, arxiv_id FROM library_papers')) return opts.existingPaper ?? null;
          return null;
        },
        async all() {
          if (sql.includes('FROM library_papers lp')) {
            opts.capturedParams?.push(args);
            return { results: opts.papers || [] };
          }
          if (sql.includes('SELECT paper_id FROM library_access')) {
            return { results: (opts.directPaperIds || []).map((paper_id) => ({ paper_id })) };
          }
          if (sql.includes('FROM arxiv_papers ap')) {
            return { results: [] };
          }
          if (sql.includes('FROM library_aliases')) {
            return { results: opts.aliases || [] };
          }
          return { results: [] };
        },
        async run() {
          return { success: true };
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
          return { success: true };
        },
      };
    },
    async batch(stmts: unknown[]) {
      opts.batchSpy?.(stmts);
      return stmts.map(() => ({ success: true }));
    },
  };
}

describe('Wave 98: /api/library route query validation & atomic admin cascade delete', () => {
  it('validates q length/control chars and source allowlist, and escapes LIKE wildcards', async () => {
    const token = await createToken(STUDENT_USER, SECRET);
    const capturedParams: unknown[][] = [];
    const env = {
      JWT_SECRET: SECRET,
      DB: makeLibraryDb({
        user: STUDENT_USER,
        directPaperIds: [42],
        papers: [
          {
            id: 42,
            title: '100%_Match Dark Matter',
            arxiv_id: '2501.00042',
            authors: JSON.stringify(['Alice', 'Bob']),
            from_recommendation: 0,
            from_seminar: 0,
            seminar_id: null,
          },
        ],
        capturedParams,
      }),
    };

    const badSource = await libraryApp.request(
      'https://buaa-hep-hub.pages.dev/?source=invalid',
      { headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(badSource.status).toBe(400);

    const badCtrl = await libraryApp.request(
      'https://buaa-hep-hub.pages.dev/?q=test%00bad',
      { headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(badCtrl.status).toBe(400);

    const okRes = await libraryApp.request(
      'https://buaa-hep-hub.pages.dev/?source=direct&q=100%25_match',
      { headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(okRes.status).toBe(200);
    const items = (await okRes.json()) as Array<Record<string, unknown>>;
    expect(items).toHaveLength(1);
    expect(items[0].from_direct).toBe(true);
    expect(items[0].authors).toEqual(['Alice', 'Bob']);
    expect(capturedParams[0]).toContain('%100\\%\\_match%');
  });

  it('enforces admin-only DELETE and atomically removes library item, aliases, access, and favorite variants', async () => {
    const studentToken = await createToken(STUDENT_USER, SECRET);
    const adminToken = await createToken(ADMIN_USER, SECRET);
    const batchSpy = vi.fn();

    const studentEnv = { JWT_SECRET: SECRET, DB: makeLibraryDb({ user: STUDENT_USER }) };
    const forbidden = await libraryApp.request(
      'https://buaa-hep-hub.pages.dev/42',
      { method: 'DELETE', headers: { Authorization: `Bearer ${studentToken}` } },
      studentEnv as never
    );
    expect(forbidden.status).toBe(403);

    const adminEnv = {
      JWT_SECRET: SECRET,
      DB: makeLibraryDb({
        user: ADMIN_USER,
        existingPaper: { id: 42, arxiv_id: 'arXiv:2501.00042v2' },
        aliases: [{ alias_id: '2501.00042v1' }],
        batchSpy,
      }),
    };
    const badId = await libraryApp.request(
      'https://buaa-hep-hub.pages.dev/not-a-num',
      { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } },
      adminEnv as never
    );
    expect(badId.status).toBe(400);

    const delRes = await libraryApp.request(
      'https://buaa-hep-hub.pages.dev/42',
      { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } },
      adminEnv as never
    );
    expect(delRes.status).toBe(200);
    expect(batchSpy).toHaveBeenCalledTimes(1);
    const batchedSql = (batchSpy.mock.calls[0][0] as Array<{ sql: string }>).map((s) => s.sql);
    expect(batchedSql.some((s) => s.includes('DELETE FROM library_aliases'))).toBe(true);
    expect(batchedSql.some((s) => s.includes('DELETE FROM library_access'))).toBe(true);
    expect(batchedSql.some((s) => s.includes('DELETE FROM favorites'))).toBe(true);
    expect(batchedSql.some((s) => s.includes('DELETE FROM library_papers'))).toBe(true);
  });
});
