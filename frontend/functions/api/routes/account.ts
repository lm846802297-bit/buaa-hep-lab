import { Hono } from 'hono';
import bcrypt from 'bcryptjs';
import { Env, UserRow } from '../types';
import { authMiddleware, createToken } from '../middleware/auth';

import { passwordError, protectAuthAttempts } from '../middleware/loginProtection';

function detectAvatarImageMime(bytes: Uint8Array): string | null {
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

const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();

const MAX_PROFILE_NAME_LEN = 80;
const MAX_PROFILE_BIO_LEN = 1000;
const MAX_EMAIL_LEN = 254;
const MAX_PASSWORD_INPUT_LEN = 256;
const MAX_LAYOUT_DEPTH = 12;
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const MULTILINE_CONTROL_CHAR_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;
const FORBIDDEN_LAYOUT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function hasUnsafeLayoutStructure(value: unknown, depth = 0): boolean {
  if (depth > MAX_LAYOUT_DEPTH) return true;
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeLayoutStructure(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value as Record<string, unknown>)) {
      if (FORBIDDEN_LAYOUT_KEYS.has(key)) return true;
      if (hasUnsafeLayoutStructure((value as Record<string, unknown>)[key], depth + 1)) return true;
    }
  }
  return false;
}

app.use('*', authMiddleware);

app.put('/profile', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  if (
    (body.real_name !== undefined && body.real_name !== null && typeof body.real_name !== 'string') ||
    (body.nickname !== undefined && body.nickname !== null && typeof body.nickname !== 'string') ||
    (body.bio !== undefined && body.bio !== null && typeof body.bio !== 'string')
  ) {
    return c.json({ detail: '个人资料字段类型无效' }, 400);
  }
  const realName = body.real_name !== undefined ? (body.real_name || '').trim() : user.real_name;
  const nickname = body.nickname !== undefined ? (body.nickname || '').trim() : user.nickname;
  const bio = body.bio !== undefined ? (body.bio || '').trim() : user.bio;

  if ((realName || '').length > MAX_PROFILE_NAME_LEN || (nickname || '').length > MAX_PROFILE_NAME_LEN) {
    return c.json({ detail: `姓名与昵称长度均不能超过 ${MAX_PROFILE_NAME_LEN} 个字符` }, 400);
  }
  if (CONTROL_CHAR_RE.test(realName || '') || CONTROL_CHAR_RE.test(nickname || '')) {
    return c.json({ detail: '姓名与昵称不能包含控制字符' }, 400);
  }
  if ((bio || '').length > MAX_PROFILE_BIO_LEN) {
    return c.json({ detail: `个人简介长度不能超过 ${MAX_PROFILE_BIO_LEN} 个字符` }, 400);
  }
  if (MULTILINE_CONTROL_CHAR_RE.test(bio || '')) {
    return c.json({ detail: '个人简介不能包含无效控制字符' }, 400);
  }

  await c.env.DB.prepare(
    'UPDATE users SET name = ?, real_name = ?, nickname = ?, bio = ? WHERE id = ?'
  )
    .bind(nickname || realName || user.name, realName, nickname, bio, user.id)
    .run();

  const updated = await c.env.DB.prepare('SELECT id, name, real_name, nickname, email, role, identity, can_manage_seminars, avatar, bio, created_at FROM users WHERE id = ?')
    .bind(user.id)
    .first();

  return c.json(updated);
});

app.put('/credentials', protectAuthAttempts('credentials'), async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  if (
    (body.current_password !== undefined && body.current_password !== null && typeof body.current_password !== 'string') ||
    (body.new_password !== undefined && body.new_password !== null && typeof body.new_password !== 'string') ||
    (body.email !== undefined && body.email !== null && typeof body.email !== 'string')
  ) {
    return c.json({ detail: '凭据字段类型无效' }, 400);
  }
  const current_password = body.current_password || '';
  const new_password = body.new_password;
  const email = body.email ? body.email.trim().toLowerCase() : null;

  if (!current_password) {
    return c.json({ detail: '请提供当前密码以验证身份' }, 400);
  }
  if (current_password.length > MAX_PASSWORD_INPUT_LEN) {
    return c.json({ detail: '当前密码错误，无法更改凭据' }, 400);
  }

  let match = false;
  if (user.hashed_password) {
    try {
      match = await bcrypt.compare(current_password, user.hashed_password);
    } catch (e) {
      console.warn('bcrypt compare failed:', e);
    }
  }

  if (!match) {
    return c.json({ detail: '当前密码错误，无法更改凭据' }, 400);
  }

  if (email && (email.length > MAX_EMAIL_LEN || CONTROL_CHAR_RE.test(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return c.json({ detail: '邮箱格式无效，请输入正确的电子邮箱地址' }, 400);
  }

  if (email && email !== user.email.toLowerCase()) {
    const existing = await c.env.DB.prepare('SELECT id FROM users WHERE LOWER(email) = ? AND id != ?')
      .bind(email, user.id)
      .first();
    if (existing) {
      return c.json({ detail: '该邮箱已被其他账号使用' }, 400);
    }
  }

  let finalPassword = user.hashed_password;
  let tokenVersion = user.token_version + 1;
  if (new_password) {
    if (passwordError(new_password)) {
      return c.json({ detail: passwordError(new_password) }, 400);
    }
    finalPassword = await bcrypt.hash(new_password, 6);
  }

  const finalEmail = email || user.email;

  await c.env.DB.prepare(
    'UPDATE users SET email = ?, hashed_password = ?, token_version = ? WHERE id = ?'
  )
    .bind(finalEmail, finalPassword, tokenVersion, user.id)
    .run();

  const updated = await c.env.DB.prepare('SELECT id, name, real_name, nickname, email, role, identity, can_manage_seminars, avatar, bio, created_at FROM users WHERE id = ?')
    .bind(user.id)
    .first();

  const secret = c.env.JWT_SECRET!;
  return c.json({ access_token: await createToken({ ...user, ...updated, token_version: tokenVersion } as UserRow, secret), token_type: 'bearer', user: updated });
});

app.post('/avatar', async (c) => {
  const user = c.get('user');
  const formData = await c.req.formData().catch(() => null);
  if (!formData) {
    return c.json({ detail: '无效的表单数据' }, 400);
  }

  const rawFile = formData.get('file');
  if (!rawFile || typeof rawFile === 'string' || typeof (rawFile as File).arrayBuffer !== 'function') {
    return c.json({ detail: '未找到上传的头像图片' }, 400);
  }
  const file = rawFile as File;

  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    return c.json({ detail: '头像仅支持 PNG、JPEG、WebP 或 GIF 格式图片' }, 400);
  }

  if (file.size <= 0) {
    return c.json({ detail: '头像文件内容为空，请重新选择图片' }, 400);
  }

  const MAX_AVATAR_BYTES = 200 * 1024; // 200 KB
  if (file.size > MAX_AVATAR_BYTES) {
    return c.json({ detail: '头像文件大小不得超过 200 KB，请压缩后重新上传' }, 400);
  }

  const buffer = await file.arrayBuffer();
  const byteLength = buffer.byteLength;
  if (byteLength <= 0) {
    return c.json({ detail: '头像文件内容为空，请重新选择图片' }, 400);
  }
  if (byteLength > MAX_AVATAR_BYTES) {
    return c.json({ detail: '头像文件大小不得超过 200 KB，请压缩后重新上传' }, 400);
  }

  const uint8 = new Uint8Array(buffer);
  const detectedMime = detectAvatarImageMime(uint8);
  if (!detectedMime || !allowedTypes.includes(detectedMime)) {
    return c.json({ detail: '头像文件格式校验失败，请上传有效的 PNG、JPEG、WebP 或 GIF 图片' }, 400);
  }

  const fileId = crypto.randomUUID();
  const safeFileName = (file.name || 'avatar')
    .replace(/[\r\n\x00-\x1f\x7f"\\/]/g, '_')
    .slice(0, 120) || 'avatar';

  // Try R2 if available, fallback to D1
  let savedToR2 = false;
  if (c.env.FILES_BUCKET) {
    try {
      await c.env.FILES_BUCKET.put(fileId, buffer, {
        httpMetadata: {
          contentType: detectedMime,
          contentDisposition: `inline; filename="${safeFileName}"`
        }
      });
      savedToR2 = true;
    } catch (e) {
      console.warn('R2 avatar upload failed, falling back to D1:', e);
    }
  }

  if (savedToR2) {
    await c.env.DB.prepare(
      `INSERT INTO uploaded_files (id, filename, content_type, size, created_at)
       VALUES (?, ?, ?, ?, datetime('now'))`
    )
      .bind(fileId, safeFileName, detectedMime, byteLength)
      .run();
  } else {
    await c.env.DB.prepare(
      `INSERT INTO uploaded_files (id, filename, content_type, size, content, created_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))`
    )
      .bind(fileId, safeFileName, detectedMime, byteLength, uint8)
      .run();
  }

  const previousAvatar = typeof user.avatar === 'string' ? user.avatar.trim() : '';
  const avatarUrl = `/api/files/${fileId}`;
  await c.env.DB.prepare('UPDATE users SET avatar = ? WHERE id = ?')
    .bind(avatarUrl, user.id)
    .run();

  const oldFileMatch = previousAvatar && previousAvatar !== avatarUrl
    ? previousAvatar.match(/^\/api\/files\/([a-f0-9-]{36})$/i)
    : null;
  if (oldFileMatch) {
    const oldFileId = oldFileMatch[1];
    try {
      const refRow = await c.env.DB.prepare(
        'SELECT COUNT(*) as cnt FROM users WHERE avatar = ? AND id != ?'
      ).bind(previousAvatar, user.id).first<{ cnt: number }>();
      if (!refRow || Number(refRow.cnt || 0) === 0) {
        await c.env.DB.prepare('DELETE FROM uploaded_files WHERE id = ?').bind(oldFileId).run();
        if (c.env.FILES_BUCKET) {
          await c.env.FILES_BUCKET.delete(oldFileId).catch(() => {});
        }
      }
    } catch (e) {
      console.warn('Previous avatar cleanup skipped:', e);
    }
  }

  const updated = await c.env.DB.prepare('SELECT id, name, real_name, nickname, email, role, identity, can_manage_seminars, avatar, bio, created_at FROM users WHERE id = ?')
    .bind(user.id)
    .first();

  return c.json(updated);
});

// Synchronize the user's home dashboard layout across devices.
// The schema already stores this JSON in users.home_layout; keep the payload
// scoped to the authenticated user and bounded to prevent oversized writes.
app.get('/home-layout', async (c) => {
  const user = c.get('user');
  const row = await c.env.DB.prepare('SELECT home_layout FROM users WHERE id = ?')
    .bind(user.id)
    .first<{ home_layout: string | null }>();
  const raw = row?.home_layout || '';
  if (!raw.trim()) return c.json({ has_custom_layout: false, layout: null });

  try {
    const layout = JSON.parse(raw);
    if (layout && typeof layout === 'object' && !Array.isArray(layout)) {
      return c.json({ has_custom_layout: true, layout });
    }
  } catch {
    // A malformed legacy value is treated as no custom layout; it is not
    // returned to the client or allowed to break the workspace shell.
  }
  return c.json({ has_custom_layout: false, layout: null });
});

app.put('/home-layout', async (c) => {
  const user = c.get('user');
  const layout = await c.req.json().catch(() => null);
  if (!layout || typeof layout !== 'object' || Array.isArray(layout) || hasUnsafeLayoutStructure(layout)) {
    return c.json({ detail: '无效的首页布局数据' }, 400);
  }

  const serialized = JSON.stringify(layout);
  if (new TextEncoder().encode(serialized).byteLength > 64 * 1024) {
    return c.json({ detail: '首页布局数据不能超过 64 KiB' }, 413);
  }

  await c.env.DB.prepare('UPDATE users SET home_layout = ? WHERE id = ?')
    .bind(serialized, user.id)
    .run();
  return c.json({ has_custom_layout: true, saved: true, layout });
});

app.delete('/home-layout', async (c) => {
  const user = c.get('user');
  await c.env.DB.prepare("UPDATE users SET home_layout = '' WHERE id = ?")
    .bind(user.id)
    .run();
  return c.json({ has_custom_layout: false, reset: true, layout: null });
});

export default app;
