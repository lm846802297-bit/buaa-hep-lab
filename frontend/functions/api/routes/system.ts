import { passwordError } from '../middleware/loginProtection';
import { Hono } from 'hono';
import bcrypt from 'bcryptjs';
import { timingSafeEqual } from 'node:crypto';
import { Env, UserRow } from '../types';
import { createToken, authMiddleware, adminOnlyMiddleware } from '../middleware/auth';
import { uploadLimit } from '../utils/uploadPolicy';

const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();
const ensuredSystemSettingsDbs = new WeakSet<D1Database>();

async function ensureSystemSettingsSchema(db: D1Database) {
  if (ensuredSystemSettingsDbs.has(db)) return;
  try {
    await db.prepare(`CREATE TABLE IF NOT EXISTS system_settings (
      key VARCHAR(50) PRIMARY KEY,
      value TEXT NOT NULL
    )`).run();
    ensuredSystemSettingsDbs.add(db);
  } catch (err) {
    console.warn('ensureSystemSettingsSchema error:', err);
  }
}

async function getSetting(db: D1Database, key: string, defaultVal: string = ''): Promise<string> {
  try {
    const row = await db.prepare('SELECT value FROM system_settings WHERE key = ?').bind(key).first<{ value: string }>();
    return row?.value || defaultVal;
  } catch {
    return defaultVal;
  }
}

async function getSettingsMap(db: D1Database, keys: string[]): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  if (!keys.length) return result;
  try {
    const placeholders = keys.map(() => '?').join(', ');
    const { results } = await db.prepare(
      `SELECT key, value FROM system_settings WHERE key IN (${placeholders})`
    ).bind(...keys).all<{ key: string; value: string }>();
    for (const row of results || []) {
      if (row && typeof row.key === 'string' && typeof row.value === 'string') {
        result[row.key] = row.value;
      }
    }
  } catch {
    // Graceful fallback when table is unavailable
  }
  return result;
}

async function setSetting(db: D1Database, key: string, value: string) {
  await db.prepare(
    'INSERT INTO system_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).bind(key, value).run();
}

app.get('/status', async (c) => {
  await ensureSystemSettingsSchema(c.env.DB);
  let userCount = 0;
  try {
    const res = await c.env.DB.prepare('SELECT COUNT(*) as count FROM users').first<{ count: number }>();
    userCount = res?.count || 0;
  } catch {
    userCount = 0;
  }

  const settingsMap = await getSettingsMap(c.env.DB, [
    'is_initialized',
    'lab_name',
    'lab_short_name',
    'site_slogan',
    'site_title',
    'institution',
  ]);
  const isInitVal = settingsMap.is_initialized || '';
  const initialized = userCount > 0 && (isInitVal === 'true' || userCount > 0);

  const statusPayload: Record<string, unknown> = {
    initialized,
    setup_token_required: !initialized,
    max_upload_bytes: uploadLimit(c.env),
    lab_name: settingsMap.lab_name || '科研协作平台',
    lab_short_name: settingsMap.lab_short_name || 'LabOrbit',
    site_slogan: settingsMap.site_slogan || '课题组科研协作与知识管理平台',
    site_title: settingsMap.site_title || 'LabOrbit',
    institution: settingsMap.institution || '',
  };

  // The default location may contain an internal room or meeting URL. Only return it
  // after a valid Bearer session; the public status endpoint is still usable before login.
  if (c.req.header('Authorization')?.startsWith('Bearer ')) {
    let authenticated = false;
    await authMiddleware(c, async () => { authenticated = true; });
    if (authenticated) {
      statusPayload.default_location = await getSetting(c.env.DB, 'default_location', '研讨室 / 腾讯会议');
    }
  }

  return c.json(statusPayload);
});

app.post('/setup', async (c) => {
  await ensureSystemSettingsSchema(c.env.DB);
  const body = await c.req.json().catch(() => ({}));

  let userCount = 0;
  try {
    const res = await c.env.DB.prepare('SELECT COUNT(*) as count FROM users').first<{ count: number }>();
    userCount = res?.count || 0;
  } catch {
    userCount = 0;
  }

  if (userCount > 0) {
    return c.json({ detail: '系统已完成初始化，禁止重复设置！' }, 400);
  }

  if (!c.env.SETUP_TOKEN) {
    return c.json({ detail: '部署尚未配置初始化码，请联系部署管理员' }, 503);
  }
  const encoder = new TextEncoder();
  const [provided, expected] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(typeof body.setup_token === 'string' ? body.setup_token : '')),
    crypto.subtle.digest('SHA-256', encoder.encode(c.env.SETUP_TOKEN)),
  ]);
  if (!timingSafeEqual(new Uint8Array(provided), new Uint8Array(expected))) {
    return c.json({ detail: '部署初始化码不正确' }, 403);
  }

  const optionalStringFields = [
    'admin_real_name', 'site_slogan', 'site_title', 'institution', 'default_location',
  ];
  for (const field of optionalStringFields) {
    if (body[field] !== undefined && body[field] !== null && typeof body[field] !== 'string') {
      return c.json({ detail: '初始化表单字段类型无效' }, 400);
    }
  }

  const adminName = typeof body.admin_name === 'string' ? body.admin_name.trim() : '';
  const adminRealName = (typeof body.admin_real_name === 'string' && body.admin_real_name.trim())
    ? body.admin_real_name.trim()
    : adminName;
  const adminEmail = typeof body.admin_email === 'string' ? body.admin_email.trim().toLowerCase() : '';
  const adminPassword = typeof body.admin_password === 'string' ? body.admin_password : '';
  const labName = typeof body.lab_name === 'string' ? body.lab_name.trim() : '';
  const labShortName = typeof body.lab_short_name === 'string' ? body.lab_short_name.trim() : '';
  const inviteCode = typeof body.invite_code === 'string' ? body.invite_code.trim().toUpperCase() : '';
  const siteSlogan = (typeof body.site_slogan === 'string' && body.site_slogan.trim())
    ? body.site_slogan.trim()
    : '课题组科研协作与知识管理平台';
  const siteTitle = (typeof body.site_title === 'string' && body.site_title.trim())
    ? body.site_title.trim()
    : 'Lab-Hub';
  const institution = typeof body.institution === 'string' ? body.institution.trim() : '';
  const defaultLocation = (typeof body.default_location === 'string' && body.default_location.trim())
    ? body.default_location.trim()
    : '研讨室 / 腾讯会议';

  if (!adminName || !adminEmail || !adminPassword) {
    return c.json({ detail: '管理员姓名、邮箱和密码为必填项' }, 400);
  }
  if (passwordError(adminPassword)) {
    return c.json({ detail: passwordError(adminPassword) }, 400);
  }
  if (!labName || !labShortName) {
    return c.json({ detail: '课题组全称与缩写标识为必填项' }, 400);
  }
  if (!inviteCode) {
    return c.json({ detail: '初始成员注册邀请码不能为空' }, 400);
  }

  // Claim initialization and create all records in one D1 transaction.
  // The unique settings key prevents two concurrent first administrators.
  const hashedPassword = await bcrypt.hash(adminPassword, 6);
  const insertUser = c.env.DB.prepare(
    `INSERT INTO users (name, real_name, nickname, email, hashed_password, role, identity, can_manage_seminars, tutorial_completed, created_at)
     VALUES (?, ?, ?, ?, ?, 'admin', 'teacher', 1, 0, datetime('now'))`
  ).bind(adminName, adminRealName, adminName, adminEmail, hashedPassword);
  const settings: Record<string, string> = {
    lab_name: labName, lab_short_name: labShortName, site_slogan: siteSlogan,
    site_title: siteTitle, institution, default_location: defaultLocation,
  };
  try {
    await c.env.DB.batch([
      c.env.DB.prepare("INSERT INTO system_settings (key, value) VALUES ('is_initialized', 'true')"),
      insertUser,
      c.env.DB.prepare(
      `INSERT INTO invite_codes (code, note, registration_role, registration_identity, is_active, created_by_id)
       VALUES (?, '首次部署初始化默认邀请码', 'student', 'student', 1, (SELECT id FROM users WHERE email = ?))`
      ).bind(inviteCode, adminEmail),
      ...Object.entries(settings).map(([key, value]) => c.env.DB.prepare(
        'INSERT INTO system_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
      ).bind(key, value)),
    ]);
  } catch {
    return c.json({ detail: '初始化未完成或已被处理，请刷新页面后重试' }, 409);
  }
  const adminUser = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(adminEmail).first<UserRow>();
  if (!adminUser) {
    return c.json({ detail: '创建管理员失败' }, 500);
  }

  const token = await createToken(adminUser, c.env.JWT_SECRET);
  const { hashed_password: _, ...safeUser } = adminUser;

  return c.json({
    access_token: token,
    token_type: 'bearer',
    user: { ...safeUser, tutorial_completed: 0 },
  });
});

app.get('/settings', authMiddleware, adminOnlyMiddleware, async (c) => {
  await ensureSystemSettingsSchema(c.env.DB);
  const settingsMap = await getSettingsMap(c.env.DB, [
    'lab_name',
    'lab_short_name',
    'site_slogan',
    'site_title',
    'institution',
    'default_location',
    'ai_system_prompt',
  ]);
  return c.json({
    lab_name: settingsMap.lab_name || '科研协作平台',
    lab_short_name: settingsMap.lab_short_name || 'LabOrbit',
    site_slogan: settingsMap.site_slogan || '课题组科研协作与知识管理平台',
    site_title: settingsMap.site_title || 'LabOrbit',
    institution: settingsMap.institution || '',
    default_location: settingsMap.default_location || '研讨室 / 腾讯会议',
    ai_system_prompt: settingsMap.ai_system_prompt || '',
  });
});

app.put('/settings', authMiddleware, adminOnlyMiddleware, async (c) => {
  await ensureSystemSettingsSchema(c.env.DB);
  const body = await c.req.json().catch(() => ({}));
  if (typeof body.lab_name === 'string') await setSetting(c.env.DB, 'lab_name', body.lab_name.trim());
  if (typeof body.lab_short_name === 'string') await setSetting(c.env.DB, 'lab_short_name', body.lab_short_name.trim());
  if (typeof body.site_slogan === 'string') await setSetting(c.env.DB, 'site_slogan', body.site_slogan.trim());
  if (typeof body.site_title === 'string') await setSetting(c.env.DB, 'site_title', body.site_title.trim());
  if (typeof body.institution === 'string') await setSetting(c.env.DB, 'institution', body.institution.trim());
  if (typeof body.default_location === 'string') await setSetting(c.env.DB, 'default_location', body.default_location.trim());
  if (typeof body.ai_system_prompt === 'string') await setSetting(c.env.DB, 'ai_system_prompt', body.ai_system_prompt.trim());

  return c.json({ message: '系统设置已更新' });
});

export default app;
