import { describe, expect, it, vi } from 'vitest';
import { createToken } from '../middleware/auth';
import type { UserRow } from '../types';
import filesApp, {
  buildContentDispositionHeader,
  detectSafeBinaryMime,
  matchesIfNoneMatch,
  sanitizeUploadFilename,
  sanitizeUploadMimeType,
} from './files';

const SECRET = 'wave97-files-test-jwt-secret-key-0123456789';
const TEST_USER: UserRow = {
  id: 7,
  name: 'Alice',
  real_name: 'Alice',
  nickname: 'Alice',
  email: 'alice@buaa.edu.cn',
  hashed_password: 'hash',
  role: 'student',
  identity: 'student',
  avatar: null,
  bio: null,
  token_version: 2,
  can_manage_seminars: 0,
  created_at: '2026-01-01T00:00:00Z',
};
const SHA256 = 'a'.repeat(64);

function makeMockDb(fileRow: Record<string, unknown> | null) {
  return {
    prepare(sql: string) {
      return {
        bind(..._args: unknown[]) {
          return {
            async first() {
              if (sql.includes('FROM users')) return TEST_USER;
              if (sql.includes('FROM uploaded_files')) return fileRow;
              return null;
            },
            async all() {
              return { results: [] };
            },
            async run() {
              return { success: true };
            },
          };
        },
        async run() {
          return { success: true };
        },
      };
    },
  };
}

describe('Wave 97: /api/files route helpers & ETag/304 conditional caching', () => {
  it('sanitizes filenames, MIME types, Content-Disposition headers, and binary signatures', () => {
    expect(sanitizeUploadFilename('  talk\r\n\x00slides.pdf  ')).toBe('talkslides.pdf');
    expect(sanitizeUploadFilename('')).toBe('attachment');
    expect(sanitizeUploadMimeType('image/svg+xml', 'diagram.svg')).toBe('application/octet-stream');
    expect(sanitizeUploadMimeType('text/html', 'evil.html')).toBe('application/octet-stream');
    expect(sanitizeUploadMimeType('', 'paper.pdf')).toBe('application/pdf');
    expect(detectSafeBinaryMime(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]))).toBe('application/pdf');
    expect(detectSafeBinaryMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(buildContentDispositionHeader('inline', '引力波报告.pdf')).toContain("filename*=UTF-8''");
  });

  it('matches If-None-Match headers per RFC 9110 (strong, weak W/, comma list, wildcard)', () => {
    const etag = `"${SHA256}-inline"`;
    expect(matchesIfNoneMatch(etag, etag)).toBe(true);
    expect(matchesIfNoneMatch(`W/${etag}`, etag)).toBe(true);
    expect(matchesIfNoneMatch(`"other", ${etag}`, etag)).toBe(true);
    expect(matchesIfNoneMatch('*', etag)).toBe(true);
    expect(matchesIfNoneMatch(`"${SHA256}-attachment"`, etag)).toBe(false);
    expect(matchesIfNoneMatch(undefined, etag)).toBe(false);
  });

  it('returns strong ETag + Vary: Authorization on 200 and short-circuits 304 before touching R2', async () => {
    const token = await createToken(TEST_USER, SECRET);
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const r2Get = vi.fn(async () => ({ body: pngBytes }));
    const env = {
      JWT_SECRET: SECRET,
      DB: makeMockDb({
        id: 'file-123',
        filename: 'plot.png',
        content_type: 'image/png',
        size: pngBytes.byteLength,
        sha256: SHA256,
      }),
      FILES_BUCKET: { get: r2Get },
    };

    const res200 = await filesApp.request(
      'https://buaa-hep-hub.pages.dev/file-123',
      { headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(res200.status).toBe(200);
    expect(res200.headers.get('ETag')).toBe(`"${SHA256}-inline"`);
    expect(res200.headers.get('Vary')).toBe('Authorization');
    expect(res200.headers.get('Content-Security-Policy')).toContain('sandbox');
    expect(r2Get).toHaveBeenCalledTimes(1);

    // Conditional request with matching ETag returns 304 without calling FILES_BUCKET.get again
    const res304 = await filesApp.request(
      'https://buaa-hep-hub.pages.dev/file-123',
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'If-None-Match': `"${SHA256}-inline"`,
        },
      },
      env as never
    );
    expect(res304.status).toBe(304);
    expect(await res304.text()).toBe('');
    expect(res304.headers.get('ETag')).toBe(`"${SHA256}-inline"`);
    expect(res304.headers.get('Vary')).toBe('Authorization');
    expect(r2Get).toHaveBeenCalledTimes(1);

    // ?download=1 uses -attachment ETag so inline ETag does not falsely return 304
    const resDownload = await filesApp.request(
      'https://buaa-hep-hub.pages.dev/file-123?download=1',
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'If-None-Match': `"${SHA256}-inline"`,
        },
      },
      env as never
    );
    expect(resDownload.status).toBe(200);
    expect(resDownload.headers.get('ETag')).toBe(`"${SHA256}-attachment"`);
    expect(resDownload.headers.get('Content-Disposition')).toMatch(/^attachment;/);
    expect(r2Get).toHaveBeenCalledTimes(2);
  });

  it('rejects malformed file IDs with 400 and missing files with 404', async () => {
    const token = await createToken(TEST_USER, SECRET);
    const env = { JWT_SECRET: SECRET, DB: makeMockDb(null) };

    const badRes = await filesApp.request(
      'https://buaa-hep-hub.pages.dev/bad%20id!',
      { headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(badRes.status).toBe(400);

    const missingRes = await filesApp.request(
      'https://buaa-hep-hub.pages.dev/missing-file-id',
      { headers: { Authorization: `Bearer ${token}` } },
      env as never
    );
    expect(missingRes.status).toBe(404);
  });
});
