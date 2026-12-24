import { Hono, Context } from 'hono';
import { Env, UserRow } from '../types';
import { authMiddleware } from '../middleware/auth';
import { uploadLimit } from '../utils/uploadPolicy';

const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();
const ensuredUploadedFilesSha256Dbs = new WeakSet<D1Database>();

async function ensureUploadedFilesSha256Column(db: D1Database) {
  if (ensuredUploadedFilesSha256Dbs.has(db)) return;
  await db.prepare('ALTER TABLE uploaded_files ADD COLUMN sha256 TEXT').run().catch(() => {});
  ensuredUploadedFilesSha256Dbs.add(db);
}

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB
const SAFE_INLINE_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif'
]);

const ACTIVE_UNSAFE_MIME_TYPES = new Set([
  'image/svg+xml',
  'text/html',
  'application/xhtml+xml',
  'text/xml',
  'application/xml',
  'text/javascript',
  'application/javascript',
  'application/x-javascript',
  'application/ecmascript'
]);

const ACTIVE_UNSAFE_EXT_RE = /\.(svg|svgz|html?|xhtml|js|mjs|cjs|xml)$/i;

const ALLOWED_TYPES = new Set([
  'application/pdf',
  ...SAFE_INLINE_IMAGE_TYPES,
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

const SAFE_EXT_MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};

const MAX_REPAIR_PDF_OBJ_ID = 50000;
export const MAX_FILENAME_LENGTH = 255;

export function sanitizeUploadFilename(rawName: unknown): string {
  const rawClean = String(rawName || 'attachment').replace(/[\x00-\x1f\x7f]/g, '').trim();
  const baseSegment = rawClean.split(/[\/\\]+/).filter(Boolean).pop() || '';
  const cleaned = baseSegment.trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') return 'attachment';
  if (cleaned.length <= MAX_FILENAME_LENGTH) return cleaned;
  const dotIdx = cleaned.lastIndexOf('.');
  if (dotIdx > 0 && cleaned.length - dotIdx <= 16) {
    const ext = cleaned.slice(dotIdx);
    const stem = cleaned.slice(0, Math.max(1, MAX_FILENAME_LENGTH - ext.length));
    return `${stem}${ext}`;
  }
  return cleaned.slice(0, MAX_FILENAME_LENGTH);
}

export function detectSafeBinaryMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 5 &&
    bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) {
    return 'application/pdf';
  }
  if (bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return 'image/png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (bytes.length >= 6 &&
    bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61) {
    return 'image/gif';
  }
  if (bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return 'image/webp';
  }
  return null;
}

export function buildContentDispositionHeader(disposition: 'inline' | 'attachment', filename: string): string {
  const clean = String(filename || 'attachment').replace(/[\r\n\x00-\x1f\x7f]/g, '').trim() || 'attachment';
  const asciiFallback = clean
    .replace(/["\\;]/g, '_')
    .replace(/[^\x20-\x7e]/g, '_')
    .slice(0, 120) || 'attachment';
  const rfc5987 = encodeURIComponent(clean).replace(/[!'()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${disposition}; filename="${asciiFallback}"; filename*=UTF-8''${rfc5987}`;
}

export function matchesIfNoneMatch(ifNoneMatch: string | undefined, etag: string): boolean {
  if (!ifNoneMatch || !etag) return false;
  const target = etag.replace(/^W\//i, '').trim();
  if (!target) return false;
  for (const rawPart of ifNoneMatch.split(',')) {
    const candidate = rawPart.trim();
    if (candidate === '*') return true;
    if (candidate.replace(/^W\//i, '').trim() === target) return true;
  }
  return false;
}

export function isSafeInlineImageMime(contentType: string): boolean {
  const normalized = String(contentType || '').split(';')[0].trim().toLowerCase();
  return SAFE_INLINE_IMAGE_TYPES.has(normalized);
}

export function sanitizeUploadMimeType(rawType: string, filename = ''): string {
  const normalized = String(rawType || '').split(';')[0].trim().toLowerCase();
  const cleanName = String(filename || '').trim();
  if (ACTIVE_UNSAFE_MIME_TYPES.has(normalized) || ACTIVE_UNSAFE_EXT_RE.test(cleanName)) {
    return 'application/octet-stream';
  }
  if (!normalized || normalized === 'application/octet-stream') {
    const ext = (cleanName.split('.').pop() || '').toLowerCase();
    return SAFE_EXT_MIME_MAP[ext] || 'application/octet-stream';
  }
  if (!ALLOWED_TYPES.has(normalized)) {
    return 'application/octet-stream';
  }
  return normalized;
}

function toDigestArrayBuffer(input: ArrayBuffer | Uint8Array): ArrayBuffer {
  if (input instanceof ArrayBuffer) return input;
  const copy = new ArrayBuffer(input.byteLength);
  new Uint8Array(copy).set(input);
  return copy;
}

async function computeSha256(buffer: ArrayBuffer | Uint8Array): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', toDigestArrayBuffer(buffer));
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Automatically repairs truncated or damaged PDFs (e.g. from scanner software crashes
 * that stopped before writing xref / trailer / %%EOF).
 */
export function repairPdfIfTruncated(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 50) return bytes;
  const header = String.fromCharCode(...bytes.subarray(0, 5));
  if (header !== '%PDF-') return bytes;

  // Check if it already has %%EOF within the last 1024 bytes
  const tailSlice = bytes.subarray(Math.max(0, bytes.length - 1024));
  let tailStr = '';
  for (let i = 0; i < tailSlice.length; i++) tailStr += String.fromCharCode(tailSlice[i]);
  if (tailStr.includes('%%EOF')) {
    return bytes;
  }

  // Convert bytes to string for object scanning
  let fullStr = '';
  const chunkSize = 32768;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const end = Math.min(i + chunkSize, bytes.length);
    fullStr += String.fromCharCode(...bytes.subarray(i, end));
  }

  const objRegex = /(\d+)\s+(\d+)\s+obj/g;
  let match: RegExpExecArray | null;
  const objOffsets: Array<{ id: number; offset: number }> = [];
  let rootId = 1;
  let maxObjId = 0;

  while ((match = objRegex.exec(fullStr)) !== null) {
    const id = parseInt(match[1], 10);
    const offset = match.index;
    objOffsets.push({ id, offset });
    if (id > maxObjId) maxObjId = id;

    const objSnippet = fullStr.substring(offset, offset + 300);
    if (objSnippet.includes('/Type /Catalog') || objSnippet.includes('/Type/Catalog')) {
      rootId = id;
    }
  }

  if (objOffsets.length === 0 || maxObjId <= 0 || maxObjId > MAX_REPAIR_PDF_OBJ_ID) return bytes;

  const endObjIdx = fullStr.lastIndexOf('endobj');
  let lastEndObjOffset = endObjIdx !== -1 ? endObjIdx + 6 : bytes.length;
  while (lastEndObjOffset < bytes.length && (bytes[lastEndObjOffset] === 10 || bytes[lastEndObjOffset] === 13 || bytes[lastEndObjOffset] === 32)) {
    lastEndObjOffset++;
  }

  const cleanBody = bytes.subarray(0, lastEndObjOffset);
  const xrefOffset = cleanBody.length;

  const offsetMap = new Map<number, number>();
  for (const item of objOffsets) {
    offsetMap.set(item.id, item.offset);
  }

  const totalCount = maxObjId + 1;
  let xrefStr = `\nxref\n0 ${totalCount}\n0000000000 65535 f \n`;
  for (let i = 1; i <= maxObjId; i++) {
    const off = offsetMap.get(i);
    if (off !== undefined && off < xrefOffset) {
      xrefStr += `${off.toString().padStart(10, '0')} 00000 n \n`;
    } else {
      xrefStr += '0000000000 00000 f \n';
    }
  }

  const trailerStr = `trailer\n<<\n  /Size ${totalCount}\n  /Root ${rootId} 0 R\n>>\nstartxref\n${xrefOffset + 1}\n%%EOF\n`;
  const tailBytes = new TextEncoder().encode(xrefStr + trailerStr);

  const repaired = new Uint8Array(cleanBody.length + tailBytes.length);
  repaired.set(cleanBody, 0);
  repaired.set(tailBytes, cleanBody.length);
  return repaired;
}

export async function uploadAttachment(c: Context<{ Bindings: Env; Variables: { user: UserRow } }>, pdfOnly = false) {
  const formData = await c.req.formData().catch(() => null);
  if (!formData) {
    return c.json({ detail: '无效的表单数据' }, 400);
  }

  const rawFile = formData.get('file');
  if (!rawFile || !(rawFile instanceof File)) {
    return c.json({ detail: '未找到上传的文件' }, 400);
  }
  const file = rawFile;
  const safeFilename = sanitizeUploadFilename(file.name);

  const maxBytes = uploadLimit(c.env);
  if (!file.size || file.size > maxBytes) {
    return c.json({ detail: `附件不能为空且不得超过 ${maxBytes / 1024 / 1024} MB；较大课件请使用链接` }, 400);
  }
  if (pdfOnly && !/\.pdf$/i.test(safeFilename)) {
    return c.json({ detail: '请选择 PDF 文件' }, 400);
  }

  const buffer = await file.arrayBuffer();
  const byteLength = buffer.byteLength;
  if (!byteLength || byteLength > maxBytes) {
    return c.json({ detail: `附件不能为空且不得超过 ${maxBytes / 1024 / 1024} MB；较大课件请使用链接` }, 400);
  }
  const uint8 = new Uint8Array(buffer);
  const detectedMime = detectSafeBinaryMime(uint8);

  if (pdfOnly && detectedMime !== 'application/pdf') {
    return c.json({ detail: '上传的文件不是有效的 PDF 文档' }, 400);
  }

  // Determine and sanitize mime type to prevent active content (e.g. SVG/HTML) inline execution
  let contentType = sanitizeUploadMimeType(file.type, file.name);
  if (contentType === 'application/pdf') {
    contentType = detectedMime === 'application/pdf' ? 'application/pdf' : 'application/octet-stream';
  } else if (isSafeInlineImageMime(contentType)) {
    contentType = (detectedMime && isSafeInlineImageMime(detectedMime)) ? detectedMime : 'application/octet-stream';
  }
  const r2Disposition: 'inline' | 'attachment' = (isSafeInlineImageMime(contentType) || contentType === 'application/pdf') ? 'inline' : 'attachment';

  const hash = await computeSha256(buffer);

  // 确保 sha256 字段存在（按 D1 实例缓存），并校验去重
  await ensureUploadedFilesSha256Column(c.env.DB);
  const existing = await c.env.DB.prepare(
    'SELECT id, filename FROM uploaded_files WHERE sha256 = ? AND size = ? LIMIT 1'
  )
    .bind(hash, byteLength)
    .first<{ id: string; filename: string }>()
    .catch(() => null);

  if (existing) {
    return c.json({ url: `/api/files/${existing.id}`, filename: existing.filename || safeFilename });
  }

  const fileId = crypto.randomUUID();

  // If R2 bucket is bound, try R2 first
  let savedToR2 = false;
  if (c.env.FILES_BUCKET) {
    try {
      await c.env.FILES_BUCKET.put(fileId, buffer, {
        httpMetadata: {
          contentType,
          contentDisposition: buildContentDispositionHeader(r2Disposition, safeFilename)
        }
      });
      savedToR2 = true;
    } catch (e) {
      console.warn('R2 upload failed, falling back to D1:', e);
    }
  }

  // If R2 not used or failed, store in D1 as BLOB
  if (savedToR2) {
    try {
      try {
        await c.env.DB.prepare(
          `INSERT INTO uploaded_files (id, filename, content_type, size, sha256, created_at)
           VALUES (?, ?, ?, ?, ?, datetime('now'))`
        )
          .bind(fileId, safeFilename, contentType, byteLength, hash)
          .run();
      } catch {
        await c.env.DB.prepare(
          `INSERT INTO uploaded_files (id, filename, content_type, size, created_at)
           VALUES (?, ?, ?, ?, datetime('now'))`
        )
          .bind(fileId, safeFilename, contentType, byteLength)
          .run();
      }
    } catch (dbErr) {
      await c.env.FILES_BUCKET?.delete(fileId).catch(() => {});
      throw dbErr;
    }
  } else {
    if (byteLength > 1024 * 1024) {
      return c.json({ detail: '附件存储暂不可用，请稍后重试或使用链接' }, 503);
    }
    try {
      await c.env.DB.prepare(
        `INSERT INTO uploaded_files (id, filename, content_type, size, content, sha256, created_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
      )
        .bind(fileId, safeFilename, contentType, byteLength, uint8, hash)
        .run();
    } catch {
      await c.env.DB.prepare(
        `INSERT INTO uploaded_files (id, filename, content_type, size, content, created_at)
         VALUES (?, ?, ?, ?, ?, datetime('now'))`
      )
        .bind(fileId, safeFilename, contentType, byteLength, uint8)
        .run();
    }
  }

  const url = `/api/files/${fileId}`;
  return c.json({ url, filename: safeFilename });
}

app.post('', authMiddleware, c => uploadAttachment(c));

app.get('/:id', authMiddleware, async (c) => {
  const fileId = (c.req.param('id') || '').trim();
  if (!fileId || fileId.length > 128 || !/^[a-zA-Z0-9._-]+$/.test(fileId)) {
    return c.json({ detail: '无效的附件 ID' }, 400);
  }

  const meta = await c.env.DB.prepare('SELECT * FROM uploaded_files WHERE id = ?')
    .bind(fileId)
    .first<{ id: string; filename: string; content_type: string; size: number; sha256?: string | null; content?: any }>();

  if (!meta) {
    return c.json({ detail: '附件不存在' }, 404);
  }

  const rawContentType = (meta.content_type || 'application/octet-stream').split(';')[0].trim().toLowerCase();
  const isActiveOrUnsafe = ACTIVE_UNSAFE_MIME_TYPES.has(rawContentType) || ACTIVE_UNSAFE_EXT_RE.test(meta.filename || '');
  const isSafeInlineImage = !isActiveOrUnsafe && isSafeInlineImageMime(rawContentType);
  const isPdf = !isActiveOrUnsafe && rawContentType === 'application/pdf';
  const contentType = (!isActiveOrUnsafe && ALLOWED_TYPES.has(rawContentType)) ? rawContentType : 'application/octet-stream';
  const forceDownload = c.req.query('download') === '1' || c.req.query('download') === 'true';
  const disposition = (forceDownload || isActiveOrUnsafe || (!isSafeInlineImage && !isPdf)) ? 'attachment' : 'inline';

  const cleanSha256 = typeof meta.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(meta.sha256.trim())
    ? meta.sha256.trim().toLowerCase()
    : '';
  const etag = cleanSha256 ? `"${cleanSha256}-${disposition}"` : '';

  if (etag && matchesIfNoneMatch(c.req.header('If-None-Match'), etag)) {
    const notModifiedHeaders = new Headers();
    notModifiedHeaders.set('ETag', etag);
    notModifiedHeaders.set('Cache-Control', 'private, max-age=3600');
    notModifiedHeaders.set('Vary', 'Authorization');
    notModifiedHeaders.set('X-Content-Type-Options', 'nosniff');
    return new Response(null, { status: 304, headers: notModifiedHeaders });
  }

  let body: any = null;
  if (c.env.FILES_BUCKET) {
    try {
      const object = await c.env.FILES_BUCKET.get(fileId);
      if (object) body = object.body;
    } catch {}
  }

  if (!body && meta.content) {
    body = meta.content;
  }

  if (!body) {
    return c.json({ detail: '文件内容未在存储中找到' }, 404);
  }

  let responseBody: any = body;
  if (Array.isArray(body)) {
    responseBody = new Uint8Array(body);
  } else if (body instanceof ArrayBuffer) {
    responseBody = new Uint8Array(body);
  }

  if (isPdf && responseBody instanceof Uint8Array) {
    responseBody = repairPdfIfTruncated(responseBody);
  }

  const headers = new Headers();
  headers.set('Content-Type', contentType);
  headers.set('Content-Disposition', buildContentDispositionHeader(disposition, meta.filename));
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'private, max-age=3600');
  headers.set('Vary', 'Authorization');
  if (etag) {
    headers.set('ETag', etag);
  }

  if (!isPdf) {
    headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  }

  return new Response(responseBody, {
    status: 200,
    headers
  });
});

export default app;
