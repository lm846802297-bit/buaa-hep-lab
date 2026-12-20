import { describe, expect, it } from 'vitest';
import {
  parseBoundedInt,
  parseNonNegativeInt,
  parsePort,
  parsePositiveIntId,
  safeDecodeURIComponent,
  escapeHtml,
  parseHttpByteRange,
  sanitizeAttachmentJson,
  sanitizeSafeUrl,
  validatePublicMailHost,
} from './params';

describe('API route parameter validation helpers', () => {
  it('parsePositiveIntId accepts strictly positive integers and rejects NaN, zero, negative, decimal, or trailing junk', () => {
    expect(parsePositiveIntId('1')).toBe(1);
    expect(parsePositiveIntId('42')).toBe(42);
    expect(parsePositiveIntId(' 108 ')).toBe(108);
    expect(parsePositiveIntId(7)).toBe(7);

    expect(parsePositiveIntId('0')).toBeNull();
    expect(parsePositiveIntId('-3')).toBeNull();
    expect(parsePositiveIntId('abc')).toBeNull();
    expect(parsePositiveIntId('12abc')).toBeNull();
    expect(parsePositiveIntId('3.14')).toBeNull();
    expect(parsePositiveIntId('')).toBeNull();
    expect(parsePositiveIntId(null)).toBeNull();
    expect(parsePositiveIntId(undefined)).toBeNull();
    expect(parsePositiveIntId(Number.NaN)).toBeNull();
    expect(parsePositiveIntId(Number.POSITIVE_INFINITY)).toBeNull();
  });

  it('parseNonNegativeInt accepts zero and positive integers and falls back cleanly on invalid input', () => {
    expect(parseNonNegativeInt('0')).toBe(0);
    expect(parseNonNegativeInt('25')).toBe(25);
    expect(parseNonNegativeInt('abc', 0)).toBe(0);
    expect(parseNonNegativeInt('-5', 10)).toBe(10);
    expect(parseNonNegativeInt('12px', 0)).toBe(0);
    expect(parseNonNegativeInt(undefined, 5)).toBe(5);
  });

  it('safeDecodeURIComponent decodes valid strings and returns null instead of throwing URIError on malformed percent-encoding', () => {
    expect(safeDecodeURIComponent('%E9%87%8F%E5%AD%90%E5%9C%BA%E8%AE%BA')).toBe('量子场论');
    expect(safeDecodeURIComponent('2401.12345')).toBe('2401.12345');
    expect(safeDecodeURIComponent('%E0%A4%A')).toBeNull();
    expect(safeDecodeURIComponent('%ZZ')).toBeNull();
  });

  it('parseBoundedInt enforces inclusive integer bounds and rejects out-of-range or malformed inputs', () => {
    expect(parseBoundedInt('0', 0, 365)).toBe(0);
    expect(parseBoundedInt('7', 0, 365)).toBe(7);
    expect(parseBoundedInt(365, 0, 365)).toBe(365);
    expect(parseBoundedInt('-1', 0, 365)).toBeNull();
    expect(parseBoundedInt('366', 0, 365)).toBeNull();
    expect(parseBoundedInt('7days', 0, 365)).toBeNull();
    expect(parseBoundedInt('7.5', 0, 365)).toBeNull();
    expect(parseBoundedInt('', 0, 365)).toBeNull();
  });

  it('parsePort falls back on empty input and strictly validates TCP ports 1..65535', () => {
    expect(parsePort('', 993)).toBe(993);
    expect(parsePort(undefined, 465)).toBe(465);
    expect(parsePort(null, 995)).toBe(995);
    expect(parsePort('993', 993)).toBe(993);
    expect(parsePort(587, 465)).toBe(587);
    expect(parsePort('0', 993)).toBeNull();
    expect(parsePort('-1', 993)).toBeNull();
    expect(parsePort('65536', 993)).toBeNull();
    expect(parsePort('993abc', 993)).toBeNull();
  });

  it('validatePublicMailHost accepts normalized public mail FQDNs and blocks IP literals, localhost, and internal domains', () => {
    expect(validatePublicMailHost('imap.buaa.edu.cn')).toBe('imap.buaa.edu.cn');
    expect(validatePublicMailHost('  SMTP.Exmail.QQ.COM.  ')).toBe('smtp.exmail.qq.com');
    expect(validatePublicMailHost('outlook.office365.com')).toBe('outlook.office365.com');
    expect(validatePublicMailHost('imap.163.com')).toBe('imap.163.com');

    expect(validatePublicMailHost('')).toBeNull();
    expect(validatePublicMailHost(null)).toBeNull();
    expect(validatePublicMailHost('localhost')).toBeNull();
    expect(validatePublicMailHost('mail.localhost')).toBeNull();
    expect(validatePublicMailHost('127.0.0.1')).toBeNull();
    expect(validatePublicMailHost('169.254.169.254')).toBeNull();
    expect(validatePublicMailHost('10.0.0.1')).toBeNull();
    expect(validatePublicMailHost('192.168.1.5')).toBeNull();
    expect(validatePublicMailHost('2130706433')).toBeNull();
    expect(validatePublicMailHost('0x7f.0.0.1')).toBeNull();
    expect(validatePublicMailHost('[::1]')).toBeNull();
    expect(validatePublicMailHost('::1')).toBeNull();
    expect(validatePublicMailHost('metadata.google.internal')).toBeNull();
    expect(validatePublicMailHost('redis.local')).toBeNull();
    expect(validatePublicMailHost('mail.home.arpa')).toBeNull();
    expect(validatePublicMailHost('service.test')).toBeNull();
    expect(validatePublicMailHost('hidden.onion')).toBeNull();
    expect(validatePublicMailHost('internal-db')).toBeNull();
    expect(validatePublicMailHost('https://imap.qq.com')).toBeNull();
    expect(validatePublicMailHost('imap.qq.com:993')).toBeNull();
    expect(validatePublicMailHost('imap.qq.com/inbox')).toBeNull();
    expect(validatePublicMailHost('-bad.example.org')).toBeNull();
    expect(validatePublicMailHost('a..b.com')).toBeNull();
  });

  it('escapeHtml encodes HTML metacharacters to prevent injection into rich-text notes', () => {
    expect(escapeHtml('<script>alert("x")</script> & \'q\'')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;q&#39;'
    );
    expect(escapeHtml(null)).toBe('');
  });

  it('parseHttpByteRange clamps huge byte ranges to maxRangeBytes and rejects malformed headers', () => {
    const TOTAL = 105_165_866;
    const MAX = 5 * 1024 * 1024;
    const DEF = 2 * 1024 * 1024;

    expect(parseHttpByteRange(undefined, TOTAL, MAX, DEF)).toEqual({ start: 0, end: DEF - 1 });
    expect(parseHttpByteRange('bytes=0-1023', TOTAL, MAX, DEF)).toEqual({ start: 0, end: 1023 });
    expect(parseHttpByteRange(`bytes=0-${TOTAL - 1}`, TOTAL, MAX, DEF)).toEqual({ start: 0, end: MAX - 1 });
    expect(parseHttpByteRange('bytes=1000-', TOTAL, MAX, DEF)).toEqual({ start: 1000, end: 1000 + MAX - 1 });
    expect(parseHttpByteRange('bytes=-4096', TOTAL, MAX, DEF)).toEqual({ start: TOTAL - 4096, end: TOTAL - 1 });
    expect(parseHttpByteRange('bytes=-999999999', TOTAL, MAX, DEF)).toEqual({ start: TOTAL - MAX, end: TOTAL - 1 });

    expect(parseHttpByteRange('bytes=-', TOTAL, MAX, DEF)).toBeNull();
    expect(parseHttpByteRange('bytes=abc-def', TOTAL, MAX, DEF)).toBeNull();
    expect(parseHttpByteRange('bytes=500-100', TOTAL, MAX, DEF)).toBeNull();
    expect(parseHttpByteRange(`bytes=${TOTAL}-`, TOTAL, MAX, DEF)).toBeNull();
    expect(parseHttpByteRange('bytes=0-10, 20-30', TOTAL, MAX, DEF)).toBeNull();
  });

  it('sanitizeSafeUrl allows http(s) and safe relative paths while rejecting unsafe schemes, protocol-relative URLs, and non-strings', () => {
    expect(sanitizeSafeUrl('')).toBe('');
    expect(sanitizeSafeUrl('   ')).toBe('');
    expect(sanitizeSafeUrl(null)).toBe('');
    expect(sanitizeSafeUrl(undefined)).toBe('');
    expect(sanitizeSafeUrl('https://arxiv.org/abs/2401.12345')).toBe('https://arxiv.org/abs/2401.12345');
    expect(sanitizeSafeUrl('  http://example.edu/talk?a=1  ')).toBe('http://example.edu/talk?a=1');
    expect(sanitizeSafeUrl('/api/files/abc123.pdf')).toBe('/api/files/abc123.pdf');
    expect(sanitizeSafeUrl('/api/files/abc123.pdf', { allowRelative: false })).toBeNull();

    expect(sanitizeSafeUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeSafeUrl('JAVASCRIPT:alert(1)')).toBeNull();
    expect(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeSafeUrl('vbscript:msgbox(1)')).toBeNull();
    expect(sanitizeSafeUrl('file:///etc/passwd')).toBeNull();
    expect(sanitizeSafeUrl('//evil.example/phish')).toBeNull();
    expect(sanitizeSafeUrl('/api/files/a\\b')).toBeNull();
    expect(sanitizeSafeUrl('https://example.org/\nfoo')).toBeNull();
    expect(sanitizeSafeUrl(12345)).toBeNull();
    expect(sanitizeSafeUrl({ url: 'https://example.org' })).toBeNull();
    expect(sanitizeSafeUrl('https://example.org/' + 'a'.repeat(2100))).toBeNull();
  });
});

describe('sanitizeAttachmentJson', () => {
  it('accepts empty inputs, safe URL arrays, and safe attachment objects', () => {
    expect(sanitizeAttachmentJson(undefined)).toBe('[]');
    expect(sanitizeAttachmentJson('')).toBe('[]');
    expect(sanitizeAttachmentJson(['https://example.com/a.png', '/api/files/123'])).toBe(
      JSON.stringify(['https://example.com/a.png', '/api/files/123'])
    );
    expect(
      sanitizeAttachmentJson(JSON.stringify([{ name: 'notice.pdf', url: '/api/files/abc' }]))
    ).toBe(JSON.stringify([{ name: 'notice.pdf', url: '/api/files/abc' }]));
  });

  it('rejects malformed JSON, non-arrays, and unsafe URL schemes', () => {
    expect(sanitizeAttachmentJson('{bad json')).toBeNull();
    expect(sanitizeAttachmentJson({ url: 'https://example.com' })).toBeNull();
    expect(sanitizeAttachmentJson(['javascript:alert(1)'])).toBeNull();
    expect(sanitizeAttachmentJson([{ name: 'xss', url: 'javascript:alert(1)' }])).toBeNull();
    expect(sanitizeAttachmentJson([{ name: 'html', url: 'data:text/html,<svg/onload=alert(1)>' }])).toBeNull();
  });
});
