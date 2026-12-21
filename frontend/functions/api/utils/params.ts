export function readOptionalString(raw: unknown, fallback = ''): string {
  return typeof raw === 'string' ? raw.trim() : fallback;
}

export function readRawString(raw: unknown): string {
  return typeof raw === 'string' ? raw : '';
}

export function parsePositiveIntId(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  const text = String(raw ?? '').trim();
  if (!/^\d+$/.test(text)) return null;
  const parsed = Number(text);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function parseNonNegativeInt(raw: string | number | null | undefined, fallback = 0): number {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw >= 0 ? raw : fallback;
  }
  const text = String(raw ?? '').trim();
  if (!/^\d+$/.test(text)) return fallback;
  const parsed = Number(text);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

export function safeDecodeURIComponent(raw: string | null | undefined): string | null {
  try {
    return decodeURIComponent(String(raw ?? ''));
  } catch {
    return null;
  }
}

export function parseBoundedInt(
  raw: string | number | null | undefined,
  min: number,
  max: number
): number | null {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw >= min && raw <= max ? raw : null;
  }
  const text = String(raw ?? '').trim();
  if (!/^-?\d+$/.test(text)) return null;
  const parsed = Number(text);
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : null;
}

export function parsePort(
  raw: string | number | null | undefined,
  defaultPort: number
): number | null {
  if (raw === null || raw === undefined || String(raw).trim() === '') {
    return defaultPort;
  }
  return parseBoundedInt(raw, 1, 65535);
}

const BLOCKED_MAIL_HOST_SUFFIXES = [
  '.localhost',
  '.local',
  '.internal',
  '.test',
  '.invalid',
  '.example',
  '.onion',
  '.home.arpa',
];

/**
 * Validate a mail server hostname (IMAP/POP3/SMTP) to block SSRF targets such as
 * IP literals, localhost, single-label internal hosts, and reserved local/internal TLDs.
 */
export function validatePublicMailHost(raw: string | null | undefined): string | null {
  const trimmed = String(raw ?? '').trim().toLowerCase().replace(/\.$/, '');
  if (!trimmed || trimmed.length > 253) return null;
  if (/[\s/?#@\\:]/.test(trimmed)) return null;
  if (trimmed.startsWith('[') || /^\d+(?:\.\d+){0,3}$/.test(trimmed)) return null;
  if (!trimmed.includes('.')) return null;
  if (
    trimmed === 'localhost' ||
    BLOCKED_MAIL_HOST_SUFFIXES.some(
      (suffix) => trimmed === suffix.slice(1) || trimmed.endsWith(suffix)
    )
  ) {
    return null;
  }
  const labels = trimmed.split('.');
  if (
    labels.some(
      (label) => !label || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
    )
  ) {
    return null;
  }
  const tld = labels[labels.length - 1];
  if (/^\d+$/.test(tld)) return null;
  return trimmed;
}

export function escapeHtml(raw: string | null | undefined): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit | undefined,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...(init || {}), signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export interface HttpByteRange {
  start: number;
  end: number;
}

/**
 * Parse an HTTP Range header (single byte-range spec) and clamp the returned
 * slice length to `maxRangeBytes` so a single request cannot exhaust Worker RAM.
 * Returns null when the Range header is malformed or unsatisfiable (HTTP 416).
 */
export function parseHttpByteRange(
  rangeHeader: string | null | undefined,
  totalSize: number,
  maxRangeBytes: number,
  defaultNoRangeBytes: number
): HttpByteRange | null {
  if (!Number.isSafeInteger(totalSize) || totalSize <= 0) return null;
  if (!rangeHeader) {
    return { start: 0, end: Math.min(defaultNoRangeBytes - 1, totalSize - 1) };
  }
  const match = rangeHeader.trim().match(/^bytes=(\d*)-(\d*)$/i);
  if (!match || (!match[1] && !match[2])) {
    return null;
  }
  if (!match[1]) {
    const suffix = Number(match[2]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return null;
    const cappedSuffix = Math.min(suffix, maxRangeBytes, totalSize);
    return { start: totalSize - cappedSuffix, end: totalSize - 1 };
  }
  const start = Number(match[1]);
  if (!Number.isSafeInteger(start) || start < 0 || start >= totalSize) {
    return null;
  }
  if (match[2]) {
    const rawEnd = Number(match[2]);
    if (!Number.isSafeInteger(rawEnd) || rawEnd < start) return null;
    const end = Math.min(rawEnd, start + maxRangeBytes - 1, totalSize - 1);
    return { start, end };
  }
  const end = Math.min(start + maxRangeBytes - 1, totalSize - 1);
  return { start, end };
}

export interface SanitizeSafeUrlOptions {
  allowRelative?: boolean;
  maxLength?: number;
}

/**
 * Validate and normalize an optional URL field before persisting to D1.
 * - Returns '' for empty / whitespace-only inputs.
 * - Allows safe http(s) URLs and (optionally) single-leading-slash relative paths (e.g. /api/files/...).
 * - Returns null for non-string values, control characters, protocol-relative // URLs,
 *   or unsafe schemes (javascript:, data:, vbscript:, file:, etc.).
 */
export function sanitizeSafeUrl(
  raw: unknown,
  options: SanitizeSafeUrlOptions = {}
): string | null {
  if (raw === null || raw === undefined || raw === '') return '';
  if (typeof raw !== 'string') return null;

  const allowRelative = options.allowRelative !== false;
  const maxLength = options.maxLength ?? 2048;
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > maxLength) return null;
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  if (trimmed.startsWith('//') || trimmed.startsWith('\\')) return null;

  if (trimmed.startsWith('/')) {
    if (!allowRelative || trimmed.includes('\\')) return null;
    return trimmed;
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname) {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

/**
 * Validate and serialize an attachment or image-URL list (JSON string or array).
 * Accepts empty/nullish inputs as '[]'. Supports arrays of URL strings or objects
 * carrying a `url` field, validating every non-empty URL with `sanitizeSafeUrl`.
 * Returns null if JSON is malformed, not an array, exceeds maxItems, or contains
 * any unsafe URL scheme (e.g. javascript:, data:text/html).
 */
export function sanitizeAttachmentJson(
  raw: unknown,
  options: { maxItems?: number } = {}
): string | null {
  if (raw === null || raw === undefined || raw === '') return '[]';
  const maxItems = options.maxItems ?? 50;
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return '[]';
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed) || parsed.length > maxItems) return null;

  const cleaned: unknown[] = [];
  for (const item of parsed) {
    if (typeof item === 'string') {
      const safe = sanitizeSafeUrl(item);
      if (safe === null) return null;
      if (safe) cleaned.push(safe);
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
      const rec = item as Record<string, unknown>;
      if ('url' in rec && rec.url !== undefined && rec.url !== null && rec.url !== '') {
        const safe = sanitizeSafeUrl(rec.url);
        if (safe === null) return null;
        cleaned.push({ ...rec, url: safe });
      } else {
        cleaned.push(rec);
      }
    } else {
      return null;
    }
  }
  return JSON.stringify(cleaned);
}

export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/**
 * Verify that (year, month, day) represents a real Gregorian calendar date
 * (rejecting impossible dates like 2026-02-29, 2026-02-31, or 2026-13-45).
 */
export function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (!Number.isSafeInteger(year) || !Number.isSafeInteger(month) || !Number.isSafeInteger(day)) {
    return false;
  }
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Validate and normalize a YYYY-MM-DD calendar date string; returns '' for
 * non-strings, malformed formats, or impossible calendar dates.
 */
export function normalizeIsoDate(value: unknown): string {
  const s = readOptionalString(value);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  return isValidCalendarDate(year, month, day) ? s : '';
}
