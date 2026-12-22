import { describe, expect, it, vi } from 'vitest';
import { createToken } from '../middleware/auth';
import type { UserRow } from '../types';
import favoritesApp from './favorites';

const SECRET = 'wave98-favorites-test-jwt-secret-key-0123456789';
const TEST_USER: UserRow = {
  id: 21,
  name: 'Bob',
  real_name: 'Bob',
  nickname: 'Bob',
  email: 'bob@buaa.edu.cn',
  hashed_password: 'hash',
  role: 'student',
  identity: 'student',
  avatar: null,
  bio: null,
  token_version: 0,
  can_manage_seminars: 0,
  created_at: '2026-01-01T00:00:00Z',
};

function makeFavoritesDb(opts: {
  favoriteRows?: Array<{ kind: string; target: string; created_at: string }>;
  libraryPaper?: Record<string, unknown> | null;
  hasDirectAccess?: boolean;
  bookRow?: Record<string, unknown> | null;
  runSpy?: (sql: string, args: unknown[]) => void;
}) {
  return {
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          return {
            async first() {
              if (sql.includes('FROM users')) return TEST_USER;
              if (sql.includes('FROM library_papers')) return opts.libraryPaper ?? null;
              if (sql.includes('FROM library_access')) return opts.hasDirectAccess ? { ok: 1 } : null;
              if (sql.includes('FROM arxiv_papers')) return null;
              if (sql.includes('FROM resource_books')) return opts.bookRow ?? null;
              return null;
            },
            async all() {
              if (sql.includes('FROM favorites WHERE user_id = ?')) {
                return { results: opts.favoriteRows || [] };
              }
              if (sql.includes('FROM library_papers WHERE')) {
                return { results: opts.libraryPaper ? [opts.libraryPaper] : [] };
              }
              if (sql.includes('FROM library_access')) {
                return { results: opts.hasDirectAccess && opts.libraryPaper ? [{ paper_id: opts.libraryPaper.id }] : [] };
              }
              if (sql.includes('FROM resource_books WHERE')) {
                return { results: opts.bookRow ? [opts.bookRow] : [] };
              }
              return { results: [] };
            },
            async run() {
              opts.runSpy?.(sql, args);
              return { success: true };
            },
          };
        },
      };
    },
  };
}

describe('Wave 98: /api/favorites route authorization, canonicalization & deletion', () => {
  it('hides unauthorized direct-only papers on GET and hydrates accessible books', async () => {
    const token = await createToken(TEST_USER, SECRET);
    const env = {
      JWT_SECRET: SECRET,
      DB: makeFavoritesDb({
        favoriteRows: [
          { kind: 'paper', target: '2501.99999', created_at: '2026-02-01' },
          { kind: 'book', target: '7', created_at: '2026-02-02' },
        ],
        libraryPaper: { id: 99, arxiv_id: '2501.99999', from_recommendation: 0, from_seminar: 0, authors: '["Secret"]' },
        hasDirectAccess: false,
        bookRow: { id: 7, title: 'Peskin & Schroeder QFT' },
      }),
    };

    const res = await favoritesApp.request(
      'https://buaa-hep-hub.pages.dev/',
      { headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(res.status).toBe(200);
    const rows = (await res.json()) as Array<{ kind: string; target: string }>;
    expect(rows).toHaveLength(1);
    expect(rows[0].kind).toBe('book');
    expect(rows[0].target).toBe('7');
  });

  it('rejects bad kind/encoding/unauthorized paper on PUT and canonicalizes valid favorites', async () => {
    const token = await createToken(TEST_USER, SECRET);
    const runSpy = vi.fn();

    const unauthEnv = {
      JWT_SECRET: SECRET,
      DB: makeFavoritesDb({
        libraryPaper: { id: 55, arxiv_id: '2501.00055', from_recommendation: 0, from_seminar: 0 },
        hasDirectAccess: false,
      }),
    };
    const badKind = await favoritesApp.request(
      'https://buaa-hep-hub.pages.dev/unknown/123',
      { method: 'PUT', headers: { Authorization: `Bearer ${token}` } },
      unauthEnv as never
    );
    expect(badKind.status).toBe(400);

    const badPct = await favoritesApp.request(
      'https://buaa-hep-hub.pages.dev/paper/%E0%A4%A',
      { method: 'PUT', headers: { Authorization: `Bearer ${token}` } },
      unauthEnv as never
    );
    expect(badPct.status).toBe(400);

    const hiddenPaper = await favoritesApp.request(
      'https://buaa-hep-hub.pages.dev/paper/55',
      { method: 'PUT', headers: { Authorization: `Bearer ${token}` } },
      unauthEnv as never
    );
    expect(hiddenPaper.status).toBe(404);

    const okEnv = {
      JWT_SECRET: SECRET,
      DB: makeFavoritesDb({
        libraryPaper: { id: 55, arxiv_id: '2501.00055', from_recommendation: 1, from_seminar: 0 },
        runSpy,
      }),
    };
    const putOk = await favoritesApp.request(
      'https://buaa-hep-hub.pages.dev/paper/55',
      { method: 'PUT', headers: { Authorization: `Bearer ${token}` } },
      okEnv as never
    );
    expect(putOk.status).toBe(200);
    expect(runSpy).toHaveBeenCalledWith(expect.stringContaining('INSERT OR IGNORE INTO favorites'), [21, 'paper', '2501.00055']);
  });

  it('deletes both numeric library id and canonical arxiv_id scoped strictly to current user', async () => {
    const token = await createToken(TEST_USER, SECRET);
    const runSpy = vi.fn();
    const env = {
      JWT_SECRET: SECRET,
      DB: makeFavoritesDb({
        libraryPaper: { id: 55, arxiv_id: '2501.00055', from_recommendation: 1, from_seminar: 0 },
        runSpy,
      }),
    };
    const delRes = await favoritesApp.request(
      'https://buaa-hep-hub.pages.dev/paper/55',
      { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(delRes.status).toBe(200);
    const [sql, args] = runSpy.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('DELETE FROM favorites WHERE user_id = ? AND kind = ? AND target IN');
    expect(args[0]).toBe(21);
    expect(args[1]).toBe('paper');
    expect(args.slice(2).sort()).toEqual(['2501.00055', '55']);
  });
});
