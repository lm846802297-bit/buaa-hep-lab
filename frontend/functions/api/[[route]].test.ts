import { describe, expect, it, vi } from 'vitest';

vi.mock('cloudflare:sockets', () => ({
  connect: () => {
    throw new Error('mock socket');
  },
}));

import { onRequest } from './[[route]]';
import type { Env } from './types';

const VALID_SECRET = 'wave101-api-entrypoint-signing-secret-32chars!!';

function makeContext(request: Request, env: Partial<Env> & Record<string, unknown>) {
  return {
    request,
    env: env as Env,
    params: {},
    waitUntil: () => {},
    passThroughOnException: () => {},
    next: async () => new Response('next'),
    data: {},
    functionPath: '/api/[[route]]',
  } as unknown as Parameters<typeof onRequest>[0];
}

function expectSecurityHeaders(res: Response) {
  expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
  expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
  expect(res.headers.get('Cache-Control')).toBe('no-store');
}

describe('Cloudflare Pages Functions top-level /api/[[route]] entrypoint (Wave 101)', () => {
  it('fails closed with 503 and full security headers when JWT_SECRET is missing or short', async () => {
    const res = await onRequest(makeContext(new Request('https://example.com/api/health'), { JWT_SECRET: 'too-short' }));
    expect(res.status).toBe(503);
    expectSecurityHeaders(res);
  });

  it('serves /api/health with 200 JSON and baseline security headers', async () => {
    const res = await onRequest(makeContext(new Request('https://example.com/api/health'), { JWT_SECRET: VALID_SECRET }));
    expect(res.status).toBe(200);
    expectSecurityHeaders(res);
    const data = (await res.json()) as { status: string };
    expect(data.status).toBe('healthy');
  });

  it('returns 404 JSON with security headers for unknown /api/* paths', async () => {
    const res = await onRequest(makeContext(new Request('https://example.com/api/unknown-wave101-endpoint'), { JWT_SECRET: VALID_SECRET }));
    expect(res.status).toBe(404);
    expectSecurityHeaders(res);
    const data = (await res.json()) as { detail: string };
    expect(data.detail).toBe('API 端点不存在');
  });

  it('supports D1 binding fallback (laborbit_db) and singular /api/seminar alias with 401 auth enforcement', async () => {
    const prepareSpy = vi.fn(() => ({
      bind: () => ({ first: async () => null, all: async () => ({ results: [], success: true }), run: async () => ({ success: true }) }),
      first: async () => null,
      all: async () => ({ results: [], success: true }),
    }));
    const mockDb = {
      prepare: prepareSpy,
    } as unknown as D1Database;

    const env = { JWT_SECRET: VALID_SECRET, laborbit_db: mockDb };
    const resStatus = await onRequest(makeContext(new Request('https://example.com/api/system/status'), env));
    expect(resStatus.status).toBe(200);
    expectSecurityHeaders(resStatus);
    expect(prepareSpy).toHaveBeenCalled();

    const resAccount = await onRequest(makeContext(new Request('https://example.com/api/account/profile'), env));
    expect(resAccount.status).toBe(401);
    expectSecurityHeaders(resAccount);

    const resAlias = await onRequest(makeContext(new Request('https://example.com/api/seminar/settings'), env));
    expect(resAlias.status).toBe(401);
    expectSecurityHeaders(resAlias);
  });
});
