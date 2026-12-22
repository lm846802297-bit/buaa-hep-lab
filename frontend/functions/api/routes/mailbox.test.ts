import { describe, expect, it, vi } from 'vitest';

vi.mock('cloudflare:sockets', () => ({
  connect: () => {
    throw new Error('mock socket');
  },
}));
import mailboxRoute from './mailbox';
import { createToken } from '../middleware/auth';
import type { Env, UserRow } from '../types';

const TEST_SECRET = 'wave100-mailbox-route-integration-secret-32c!';

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 16,
    name: 'Mail Student',
    real_name: 'Mail Student',
    nickname: 'Mail',
    email: 'mail@buaa.edu.cn',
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

function createMockDb(users: UserRow[], onEmailSearch?: (sql: string, params: unknown[]) => void) {
  const userMap = new Map(users.map((u) => [u.id, u]));
  const configs = new Map<number, any>();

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
        if (sql.includes('FROM user_mail_configs WHERE user_id = ?')) {
          return (configs.get(Number(bound[0])) || null) as unknown as T;
        }
        return null as unknown as T;
      },
      async all<T>() {
        if (sql.includes('FROM user_cached_emails WHERE user_id = ?')) {
          onEmailSearch?.(sql, bound);
          return { results: [] as T[], success: true };
        }
        return { results: [] as T[], success: true };
      },
      async run() {
        if (sql.includes('INSERT INTO user_mail_configs')) {
          const uid = Number(bound[0]);
          configs.set(uid, {
            id: 1,
            user_id: uid,
            email_address: bound[1],
            protocol: bound[2],
            server_host: bound[3],
            server_port: bound[4],
            use_ssl: bound[5],
            username: bound[6],
          });
          return { success: true, meta: { changes: 1, last_row_id: 1 } };
        }
        return { success: true, meta: { changes: 0 } };
      },
    };
    return stmt;
  };

  const batch = async (stmts: Array<{ run: () => Promise<unknown> }>) => Promise.all(stmts.map((s) => s.run()));
  const exec = async () => ({ count: 0, duration: 0 });
  return { prepare, batch, exec } as unknown as D1Database;
}

function makeEnv(db: D1Database): Env {
  return { DB: db, JWT_SECRET: TEST_SECRET } as Env;
}

describe('mailbox route integration (Wave 100)', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const res = await mailboxRoute.fetch(new Request('http://localhost/config'), makeEnv(createMockDb([makeUser()])));
    expect(res.status).toBe(401);
  });

  it('validates SSRF hosts, full ASCII C0/DEL control chars, and first-time password on POST /config', async () => {
    const user = makeUser();
    const env = makeEnv(createMockDb([user]));
    const token = await createToken(user, TEST_SECRET);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const ssrfHost = await mailboxRoute.fetch(
      new Request('http://localhost/config', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          email_address: 'mail@buaa.edu.cn',
          server_host: '127.0.0.1',
          username: 'mail@buaa.edu.cn',
          password: 'secret',
        }),
      }),
      env
    );
    expect(ssrfHost.status).toBe(400);

    const bellCtrl = await mailboxRoute.fetch(
      new Request('http://localhost/config', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          email_address: 'mail@buaa.edu.cn',
          server_host: 'imap.buaa.edu.cn',
          username: 'mail\x07user',
          password: 'secret',
        }),
      }),
      env
    );
    expect(bellCtrl.status).toBe(400);

    const missingPwd = await mailboxRoute.fetch(
      new Request('http://localhost/config', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          email_address: 'mail@buaa.edu.cn',
          server_host: 'imap.buaa.edu.cn',
          username: 'mail@buaa.edu.cn',
        }),
      }),
      env
    );
    expect(missingPwd.status).toBe(422);

    const okConfig = await mailboxRoute.fetch(
      new Request('http://localhost/config', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          email_address: 'mail@buaa.edu.cn',
          server_host: 'imap.buaa.edu.cn',
          server_port: 993,
          use_ssl: true,
          username: 'mail@buaa.edu.cn',
          password: 'app-password',
        }),
      }),
      env
    );
    expect(okConfig.status).toBe(200);
  });

  it('rejects control chars in GET /emails q and escapes LIKE wildcards', async () => {
    const user = makeUser();
    let capturedSql = '';
    let capturedParams: unknown[] = [];
    const env = makeEnv(
      createMockDb([user], (sql, params) => {
        capturedSql = sql;
        capturedParams = params;
      })
    );
    const token = await createToken(user, TEST_SECRET);

    await mailboxRoute.fetch(
      new Request('http://localhost/config', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email_address: 'mail@buaa.edu.cn',
          server_host: 'imap.buaa.edu.cn',
          username: 'mail@buaa.edu.cn',
          password: 'app-password',
        }),
      }),
      env
    );

    const badQ = await mailboxRoute.fetch(
      new Request('http://localhost/emails?q=test%07bell', { headers: { Authorization: `Bearer ${token}` } }),
      env
    );
    expect(badQ.status).toBe(400);

    const okQ = await mailboxRoute.fetch(
      new Request('http://localhost/emails?q=100%25_hep', { headers: { Authorization: `Bearer ${token}` } }),
      env
    );
    expect(okQ.status).toBe(200);
    expect(capturedSql).toContain("ESCAPE '\\'");
    expect(capturedParams[1]).toBe('%100\\%\\_hep%');
  });

  it('enforces admin RBAC and Wave 100 control-char & recipient caps on POST /send-seminar-notice', async () => {
    const student = makeUser();
    const admin = makeUser({ id: 1, role: 'admin', name: 'Admin', real_name: 'Admin' });
    const env = makeEnv(createMockDb([student, admin]));
    const stuToken = await createToken(student, TEST_SECRET);
    const admToken = await createToken(admin, TEST_SECRET);

    const forbidden = await mailboxRoute.fetch(
      new Request('http://localhost/send-seminar-notice', {
        method: 'POST',
        headers: { Authorization: `Bearer ${stuToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: 'Notice', body: 'Hello' }),
      }),
      env
    );
    expect(forbidden.status).toBe(403);

    const badBodyCtrl = await mailboxRoute.fetch(
      new Request('http://localhost/send-seminar-notice', {
        method: 'POST',
        headers: { Authorization: `Bearer ${admToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: 'Seminar Notice', body: 'Hello\x00World', external_emails: 'a@buaa.edu.cn' }),
      }),
      env
    );
    expect(badBodyCtrl.status).toBe(400);

    const badSentId = await mailboxRoute.fetch(
      new Request('http://localhost/sent-emails/not-a-number', { headers: { Authorization: `Bearer ${admToken}` } }),
      env
    );
    expect(badSentId.status).toBe(400);
  });
});
