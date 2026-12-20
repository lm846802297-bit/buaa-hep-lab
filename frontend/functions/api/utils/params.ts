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
