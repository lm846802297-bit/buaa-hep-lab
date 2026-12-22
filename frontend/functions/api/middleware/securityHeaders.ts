import type { MiddlewareHandler } from 'hono';

export const API_SECURITY_HEADERS: ReadonlyArray<readonly [string, string]> = [
  ['X-Content-Type-Options', 'nosniff'],
  ['X-Robots-Tag', 'noindex, nofollow'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['X-Frame-Options', 'SAMEORIGIN'],
];

export const DEFAULT_API_CACHE_CONTROL = 'no-store';

/**
 * Ensures every Cloudflare Pages Functions API response (including 401/404/500/503
 * and R2/proxied streams with immutable Headers) carries baseline security headers
 * and defaults to `Cache-Control: no-store` without overriding route-specific
 * caching directives (such as `/api/files/*`).
 */
export function applyApiSecurityHeaders(res: Response): Response {
  const missing: Array<readonly [string, string]> = [];
  for (const [name, value] of API_SECURITY_HEADERS) {
    if (!res.headers.has(name)) {
      missing.push([name, value]);
    }
  }
  if (!res.headers.has('Cache-Control')) {
    missing.push(['Cache-Control', DEFAULT_API_CACHE_CONTROL]);
  }
  if (missing.length === 0) {
    return res;
  }

  try {
    for (const [name, value] of missing) {
      res.headers.set(name, value);
    }
    return res;
  } catch {
    const clonedHeaders = new Headers(res.headers);
    for (const [name, value] of missing) {
      clonedHeaders.set(name, value);
    }
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: clonedHeaders,
    });
  }
}

export const apiSecurityHeadersMiddleware: MiddlewareHandler = async (c, next) => {
  await next();
  if (c.res) {
    c.res = applyApiSecurityHeaders(c.res);
  }
};
