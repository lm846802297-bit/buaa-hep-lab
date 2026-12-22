import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import {
  API_SECURITY_HEADERS,
  DEFAULT_API_CACHE_CONTROL,
  apiSecurityHeadersMiddleware,
  applyApiSecurityHeaders,
} from './securityHeaders';

describe('Wave 95: Cloudflare Pages Functions global security headers & sanitized error handling', () => {
  it('applies all baseline security headers and default no-store without overwriting explicit Cache-Control', () => {
    const plain = applyApiSecurityHeaders(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    for (const [name, value] of API_SECURITY_HEADERS) {
      expect(plain.headers.get(name)).toBe(value);
    }
    expect(plain.headers.get('Cache-Control')).toBe(DEFAULT_API_CACHE_CONTROL);

    const fileRes = applyApiSecurityHeaders(new Response('pdf-bytes', {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Cache-Control': 'private, max-age=3600',
      },
    }));
    expect(fileRes.headers.get('Cache-Control')).toBe('private, max-age=3600');
    expect(fileRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(fileRes.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(fileRes.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(fileRes.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
  });

  it('clones immutable Responses cleanly when headers.set throws TypeError', async () => {
    const raw = new Response('immutable-body', { status: 206 });
    Object.defineProperty(raw.headers, 'set', {
      value: () => {
        throw new TypeError('Headers are immutable');
      },
    });
    const hardened = applyApiSecurityHeaders(raw);
    expect(hardened).not.toBe(raw);
    expect(hardened.status).toBe(206);
    expect(hardened.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(hardened.headers.get('Cache-Control')).toBe('no-store');
    expect(await hardened.text()).toBe('immutable-body');
  });

  it('hardens 200, custom-cached file responses, 401, 404, 503, and sanitized 500 responses through Hono middleware', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const demo = new Hono<{ Bindings: { JWT_SECRET?: string } }>().basePath('/api');
    demo.use('*', apiSecurityHeadersMiddleware);
    demo.use('*', async (c, next) => {
      if (!c.env?.JWT_SECRET || c.env.JWT_SECRET.length < 32) {
        return c.json({ detail: '部署尚未配置登录密钥，请联系管理员完成配置' }, 503);
      }
      await next();
    });
    demo.get('/health', (c) => c.json({ status: 'healthy' }));
    demo.get('/files/demo', () => new Response('pdf', {
      status: 200,
      headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'private, max-age=3600' },
    }));
    demo.get('/protected', (c) => c.json({ detail: 'Unauthorized' }, 401));
    demo.get('/boom', () => {
      throw new Error('SQLITE_ERROR: secret table internals leaked');
    });
    demo.notFound((c) => applyApiSecurityHeaders(c.json({ detail: 'API 端点不存在' }, 404)));
    demo.onError((err, c) => {
      console.error('[API Error]', err instanceof Error ? err.message : String(err));
      return applyApiSecurityHeaders(c.json({ detail: '服务器内部错误，请稍后重试' }, 500));
    });

    const validEnv = { JWT_SECRET: 'wave95-test-signing-secret-with-at-least-32-chars' };

    const healthRes = await demo.request('https://example.test/api/health', {}, validEnv);
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get('Cache-Control')).toBe('no-store');
    expect(healthRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(healthRes.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(healthRes.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(healthRes.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');

    const fileRes = await demo.request('https://example.test/api/files/demo', {}, validEnv);
    expect(fileRes.status).toBe(200);
    expect(fileRes.headers.get('Cache-Control')).toBe('private, max-age=3600');
    expect(fileRes.headers.get('X-Content-Type-Options')).toBe('nosniff');

    const unauthRes = await demo.request('https://example.test/api/protected', {}, validEnv);
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.headers.get('Cache-Control')).toBe('no-store');
    expect(unauthRes.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');

    const missingSecretRes = await demo.request('https://example.test/api/health', {}, {});
    expect(missingSecretRes.status).toBe(503);
    expect(missingSecretRes.headers.get('Cache-Control')).toBe('no-store');
    expect(missingSecretRes.headers.get('X-Content-Type-Options')).toBe('nosniff');

    const notFoundRes = await demo.request('https://example.test/api/does-not-exist', {}, validEnv);
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.headers.get('Cache-Control')).toBe('no-store');
    expect(await notFoundRes.json()).toEqual({ detail: 'API 端点不存在' });

    const errRes = await demo.request('https://example.test/api/boom', {}, validEnv);
    expect(errRes.status).toBe(500);
    expect(errRes.headers.get('Cache-Control')).toBe('no-store');
    expect(errRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    const errText = await errRes.text();
    expect(errText).not.toContain('SQLITE_ERROR');
    expect(errText).toContain('服务器内部错误');
    errSpy.mockRestore();
  });

  it('registers apiSecurityHeadersMiddleware before JWT_SECRET guard along with notFound and onError in [[route]].ts', () => {
    const src = readFileSync(resolve(__dirname, '../[[route]].ts'), 'utf8');
    const secIdx = src.indexOf("app.use('*', apiSecurityHeadersMiddleware)");
    const jwtIdx = src.indexOf('!c.env.JWT_SECRET');
    expect(secIdx).toBeGreaterThan(-1);
    expect(jwtIdx).toBeGreaterThan(secIdx);
    expect(src).toContain('app.notFound(');
    expect(src).toContain('app.onError(');
    expect(src).toContain("API 端点不存在");
    expect(src).toContain("服务器内部错误，请稍后重试");
    expect(src).toContain('export const onRequest = handle(app);');
    expect(src).not.toContain('export { app }');
  });
});
