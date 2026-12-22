import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { passwordError, consumeAttempt, protectAuthAttempts } from './loginProtection';
import type { Env, UserRow } from '../types';

function createRateLimitDb() {
  const store = new Map<string, { attempts: number; reset_at: number }>();
  const seenKeys: string[] = [];

  const db = {
    prepare(sql: string) {
      let bound: unknown[] = [];
      const stmt = {
        bind(...args: unknown[]) {
          bound = args;
          return stmt;
        },
        async run() {
          if (sql.includes('DELETE FROM auth_rate_limits WHERE reset_at <= ?')) {
            const nowSec = Number(bound[0]);
            for (const [k, v] of store.entries()) {
              if (v.reset_at <= nowSec) store.delete(k);
            }
          }
          return { success: true, meta: { changes: 0 } };
        },
        async first<T>() {
          if (sql.includes('INSERT INTO auth_rate_limits')) {
            const key = String(bound[0]);
            const resetAt = Number(bound[1]);
            seenKeys.push(key);
            const cur = store.get(key);
            if (cur) {
              cur.attempts += 1;
              return { ...cur } as unknown as T;
            }
            const next = { attempts: 1, reset_at: resetAt };
            store.set(key, next);
            return { ...next } as unknown as T;
          }
          return null as unknown as T;
        },
      };
      return stmt;
    },
  } as unknown as D1Database;

  return { db, seenKeys };
}

describe('loginProtection middleware & passwordError (Wave 101)', () => {
  it('validates minimum length and 72-byte UTF-8 bcrypt ceiling in passwordError', () => {
    expect(passwordError(null)).toBeTruthy();
    expect(passwordError('1234567')).toBeTruthy();
    expect(passwordError('ValidPass123')).toBeNull();
    // 25 CJK chars = 75 UTF-8 bytes > 72 bcrypt limit
    expect(passwordError('密'.repeat(25))).toBeTruthy();
    expect(passwordError('密'.repeat(24))).toBeNull();
  });

  it('hashes rate-limit identifiers with SHA-256 and enforces attempt caps with window expiry', async () => {
    const { db, seenKeys } = createRateLimitDb();
    const t0 = 1_700_000_000_000;

    expect(await consumeAttempt(db, 'login:account', 'secret@buaa.edu.cn', 2, t0)).toBe(0);
    expect(await consumeAttempt(db, 'login:account', 'secret@buaa.edu.cn', 2, t0 + 1000)).toBe(0);
    const retry = await consumeAttempt(db, 'login:account', 'secret@buaa.edu.cn', 2, t0 + 2000);
    expect(retry).toBeGreaterThan(0);

    // Raw email never appears in persisted D1 keys
    expect(seenKeys.every((k) => !k.includes('secret@buaa.edu.cn'))).toBe(true);
    expect(seenKeys[0]).toMatch(/^login:account:[a-f0-9]{64}$/);

    // Window expires after 900s
    expect(await consumeAttempt(db, 'login:account', 'secret@buaa.edu.cn', 2, t0 + 901_000)).toBe(0);
  });

  it('blocks excess login attempts with HTTP 429 and Retry-After header', async () => {
    const { db } = createRateLimitDb();
    const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();
    app.post('/login', protectAuthAttempts('login'), (c) => c.json({ ok: true }));

    const env = { DB: db, JWT_SECRET: 'unused' } as Env;
    for (let i = 0; i < 10; i++) {
      const res = await app.fetch(
        new Request('http://localhost/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.10' },
          body: JSON.stringify({ email: 'member@buaa.edu.cn' }),
        }),
        env
      );
      expect(res.status).toBe(200);
    }

    const blocked = await app.fetch(
      new Request('http://localhost/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.10' },
        body: JSON.stringify({ email: 'member@buaa.edu.cn' }),
      }),
      env
    );
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);
  });
});
