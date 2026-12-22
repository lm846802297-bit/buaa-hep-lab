import { describe, expect, it } from 'vitest';
import { createToken } from '../middleware/auth';
import type { UserRow } from '../types';
import systemApp from './system';

const SECRET = 'wave97-system-test-jwt-secret-key-0123456789';
const ADMIN_USER: UserRow = {
  id: 1,
  name: 'Admin',
  real_name: 'Admin',
  nickname: 'Admin',
  email: 'admin@buaa.edu.cn',
  hashed_password: 'hash',
  role: 'admin',
  identity: 'teacher',
  avatar: null,
  bio: null,
  token_version: 0,
  can_manage_seminars: 1,
  created_at: '2026-01-01T00:00:00Z',
};

function makeSystemDb(opts: { userCount: number; settings?: Record<string, string> }) {
  const settings = opts.settings || {};
  return {
    prepare(sql: string) {
      return {
        async first() {
          if (sql.includes('COUNT(*) as count FROM users')) return { count: opts.userCount };
          return null;
        },
        async run() {
          return { success: true };
        },
        bind(...args: unknown[]) {
          return {
            async first() {
              if (sql.includes('FROM users')) return ADMIN_USER;
              if (sql.includes('SELECT value FROM system_settings WHERE key = ?')) {
                const key = String(args[0] || '');
                return key in settings ? { value: settings[key] } : null;
              }
              return null;
            },
            async all() {
              if (sql.includes('SELECT key, value FROM system_settings')) {
                const results = args
                  .map(k => String(k))
                  .filter(k => k in settings)
                  .map(k => ({ key: k, value: settings[k] }));
                return { results };
              }
              return { results: [] };
            },
            async run() {
              return { success: true };
            },
          };
        },
      };
    },
  };
}

describe('Wave 97: /api/system status privacy & setup validation integration', () => {
  it('omits internal default_location for unauthenticated /status and includes it for valid Bearer sessions', async () => {
    const env = {
      JWT_SECRET: SECRET,
      DB: makeSystemDb({
        userCount: 2,
        settings: {
          is_initialized: 'true',
          lab_name: '引力之外',
          lab_short_name: 'BUAA HEP',
          default_location: '沙河主楼 C511 / 内部会议号',
        },
      }),
    };

    const anonRes = await systemApp.request('https://buaa-hep-hub.pages.dev/status', {}, env as never);
    expect(anonRes.status).toBe(200);
    const anonJson = (await anonRes.json()) as Record<string, unknown>;
    expect(anonJson.initialized).toBe(true);
    expect(anonJson.lab_name).toBe('引力之外');
    expect(anonJson.default_location).toBeUndefined();

    const token = await createToken(ADMIN_USER, SECRET);
    const authRes = await systemApp.request(
      'https://buaa-hep-hub.pages.dev/status',
      { headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(authRes.status).toBe(200);
    const authJson = (await authRes.json()) as Record<string, unknown>;
    expect(authJson.default_location).toBe('沙河主楼 C511 / 内部会议号');
  });

  it('enforces setup fail-closed guards (already initialized 400, missing SETUP_TOKEN 503, wrong token 403)', async () => {
    const initEnv = {
      JWT_SECRET: SECRET,
      SETUP_TOKEN: 'correct-setup-token',
      DB: makeSystemDb({ userCount: 1 }),
    };
    const alreadyRes = await systemApp.request(
      'https://buaa-hep-hub.pages.dev/setup',
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ setup_token: 'correct-setup-token' }) },
      initEnv as never
    );
    expect(alreadyRes.status).toBe(400);

    const noTokenEnv = { JWT_SECRET: SECRET, DB: makeSystemDb({ userCount: 0 }) };
    const noTokenRes = await systemApp.request(
      'https://buaa-hep-hub.pages.dev/setup',
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ setup_token: 'any' }) },
      noTokenEnv as never
    );
    expect(noTokenRes.status).toBe(503);

    const wrongTokenEnv = { JWT_SECRET: SECRET, SETUP_TOKEN: 'expected-secret', DB: makeSystemDb({ userCount: 0 }) };
    const wrongRes = await systemApp.request(
      'https://buaa-hep-hub.pages.dev/setup',
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ setup_token: 'wrong' }) },
      wrongTokenEnv as never
    );
    expect(wrongRes.status).toBe(403);
  });
});
