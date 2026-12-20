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
