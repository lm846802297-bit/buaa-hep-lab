import { afterEach, describe, expect, it, vi } from 'vitest';
import zoteroRoute from './zotero';
import { createToken } from '../middleware/auth';
import type { Env, UserRow } from '../types';

const TEST_SECRET = 'wave99-zotero-route-integration-secret-32chars!';

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 7,
    name: 'Researcher Z',
    real_name: 'Researcher Z',
    nickname: 'ResZ',
    email: 'resz@buaa.edu.cn',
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
  const config = {
    zotero_user_id: '123456',
    zotero_api_key: 'valid-zotero-api-key',
    zotero_default_collection: 'ABCD1234',
  };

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
        if (sql.includes('SELECT zotero_user_id, zotero_api_key, zotero_default_collection FROM users')) {
          return { ...config } as unknown as T;
        }
        return null as unknown as T;
      },
      async all<T>() {
        if (sql.includes('PRAGMA table_info(users)')) {
          return {
            results: [
              { name: 'zotero_user_id' },
              { name: 'zotero_api_key' },
              { name: 'zotero_default_collection' },
            ] as unknown as T[],
            success: true,
          };
        }
        return { results: [] as T[], success: true };
      },
      async run() {
        if (sql.includes('UPDATE users SET zotero_default_collection = ?')) {
          config.zotero_default_collection = String(bound[0]);
        }
        return { success: true, meta: { changes: 1, last_row_id: 1 } };
      },
    };
    return stmt;
  };

  return {
    db: { prepare } as unknown as D1Database,
    getConfig: () => ({ ...config }),
  };
}

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('zotero route direct Hono integration', () => {
  it('validates PUT /config inputs and returns sanitized GET /config state', async () => {
    const user = makeUser();
    const { db } = createMockDb(user);
    const token = await createToken(user, TEST_SECRET);
    const env = { DB: db, JWT_SECRET: TEST_SECRET } as unknown as Env;

    const getRes = await zoteroRoute.request(
      'http://localhost/config',
      { headers: { Authorization: `Bearer ${token}` } },
      env
    );
    expect(getRes.status).toBe(200);
    const cfg = await getRes.json() as { configured: boolean; has_api_key: boolean; zotero_api_key?: string };
    expect(cfg.configured).toBe(true);
    expect(cfg.has_api_key).toBe(true);
    expect(cfg.zotero_api_key).toBeUndefined();

    const badUidRes = await zoteroRoute.request(
      'http://localhost/config',
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: 'not-numeric', api_key: 'abc' }),
      },
      env
    );
    expect(badUidRes.status).toBe(400);

    const badKeyRes = await zoteroRoute.request(
      'http://localhost/config',
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: '123456', api_key: 'bad\nkey' }),
      },
      env
    );
    expect(badKeyRes.status).toBe(400);
  });

  it('fails fast on non-string or control-char translation/note fields without calling Zotero API, and escapes HTML on valid push', async () => {
    const user = makeUser();
    const { db, getConfig } = createMockDb(user);
    const token = await createToken(user, TEST_SECRET);
    const env = { DB: db, JWT_SECRET: TEST_SECRET } as unknown as Env;

    const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const bodyStr = String(init?.body || '');
      if (bodyStr.includes('"itemType":"preprint"')) {
        return new Response(JSON.stringify({ successful: { '0': { key: 'ITEMKEY99' } } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ successful: { '0': { key: 'NOTEKEY01' } } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const badTypeRes = await zoteroRoute.request(
      'http://localhost/push',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ arxiv_id: '2501.01234', title: 'Test Paper', title_zh: { nested: 'bad' } }),
      },
      env
    );
    expect(badTypeRes.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();

    const badCtrlZhRes = await zoteroRoute.request(
      'http://localhost/push',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          arxiv_id: '2501.01234',
          title: 'Test Paper',
          translation: { title: '中文标题\x00注入', abstract: '摘要' },
        }),
      },
      env
    );
    expect(badCtrlZhRes.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();

    const okRes = await zoteroRoute.request(
      'http://localhost/push',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          arxiv_id: '2501.01234v2',
          title: 'Higgs Boson Self-Coupling at HL-LHC',
          authors: 'Alice Zhang, Bob Li',
          collection_key: 'NEWCOL88',
          set_as_default_collection: true,
          recommender_name: '<script>alert(1)</script>',
          recommend_comment: 'Great <b>analysis</b>',
          title_zh: 'HL-LHC 上的希格斯自耦合研究',
        }),
      },
      env
    );
    expect(okRes.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getConfig().zotero_default_collection).toBe('NEWCOL88');

    const noteCallBody = String((fetchMock.mock.calls[1]?.[1] as RequestInit | undefined)?.body || '');
    expect(noteCallBody).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(noteCallBody).not.toContain('<script>');
  });
});
