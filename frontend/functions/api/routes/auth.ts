import { Hono } from 'hono';
import bcrypt from 'bcryptjs';
import { Env, UserRow } from '../types';
import { parsePositiveIntId, readOptionalString, readRawString } from '../utils/params';
import { createToken, authMiddleware, adminOnlyMiddleware, hasSigningSecret } from '../middleware/auth';

import { passwordError, protectAuthAttempts } from '../middleware/loginProtection';

const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();

app.use('*', async (c, next) => {
  if (!hasSigningSecret(c.env.JWT_SECRET)) return c.json({ detail: '部署尚未配置登录密钥，请联系管理员完成配置' }, 503);
  c.header('Cache-Control', 'no-store');
  await next();
});

const MAX_AUTH_EMAIL_LENGTH = 254;
const MAX_AUTH_NAME_LENGTH = 80;
const MAX_LOGIN_PASSWORD_LENGTH = 256;
const AUTH_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hasControlChars(value: string): boolean {
  return /[\x00-\x1f\x7f]/.test(value);
}

type InviteRole = 'student' | 'admin';
type InviteIdentity = 'student' | 'teacher';

interface InviteCodeRow {
  id: number;
  code: string;
  note: string | null;
  registration_role: InviteRole;
  registration_identity: InviteIdentity;
  is_active: number;
  created_by_id: number | null;
  created_at: string;
}

const inviteSchemaEnsuredDbs = new WeakSet<D1Database>();
const userPresenceSchemaEnsuredDbs = new WeakSet<D1Database>();
const tutorialSchemaEnsuredDbs = new WeakSet<D1Database>();

async function ensureUserPresenceSchema(db: D1Database) {
  if (userPresenceSchemaEnsuredDbs.has(db)) return;
  try {
    const { results: columns } = await db.prepare('PRAGMA table_info(users)').all<{ name: string }>();
    const columnNames = new Set((columns || []).map(column => column.name));
    if (!columnNames.has('last_active_at')) {
      await db.prepare('ALTER TABLE users ADD COLUMN last_active_at DATETIME').run().catch(() => {});
      await db.prepare('CREATE INDEX IF NOT EXISTS idx_users_last_active ON users(last_active_at)').run().catch(() => {});
    }
    userPresenceSchemaEnsuredDbs.add(db);
  } catch (err) {
    console.warn('ensureUserPresenceSchema error:', err);
  }
}

async function ensureTutorialSchema(db: D1Database) {
  if (tutorialSchemaEnsuredDbs.has(db)) return;

  const readColumns = async () => {
    const { results } = await db.prepare('PRAGMA table_info(users)').all<{ name: string }>();
    return new Set((results || []).map(column => column.name));
  };

  let columnNames = await readColumns();
  if (!columnNames.has('tutorial_completed')) {
    try {
      await db.prepare('ALTER TABLE users ADD COLUMN tutorial_completed INTEGER NOT NULL DEFAULT 0').run();
    } catch (err) {
      // Another request/worker may have added the column concurrently. Only
      // suppress the error if the column now exists; otherwise fail closed.
      columnNames = await readColumns();
      if (!columnNames.has('tutorial_completed')) throw err;
    }
  }

  tutorialSchemaEnsuredDbs.add(db);
}

async function ensureInviteCodeSchema(db: D1Database) {
  if (inviteSchemaEnsuredDbs.has(db)) return;
  try {
    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS invite_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        note TEXT NOT NULL DEFAULT '',
        registration_role TEXT NOT NULL DEFAULT 'student' CHECK (registration_role IN ('student', 'admin')),
        registration_identity TEXT NOT NULL DEFAULT 'student' CHECK (registration_identity IN ('student', 'teacher')),
        is_active INTEGER NOT NULL DEFAULT 1,
        created_by_id INTEGER REFERENCES users(id),
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`),
      db.prepare('CREATE INDEX IF NOT EXISTS idx_invite_codes_active ON invite_codes(is_active)'),
    ]);

    const { results: columns } = await db.prepare('PRAGMA table_info(invite_codes)').all<{ name: string }>();
    const columnNames = new Set((columns || []).map(column => column.name));
    const additions: D1PreparedStatement[] = [];
    if (!columnNames.has('registration_role')) {
      additions.push(db.prepare("ALTER TABLE invite_codes ADD COLUMN registration_role TEXT NOT NULL DEFAULT 'student'"));
    }
    if (!columnNames.has('registration_identity')) {
      additions.push(db.prepare("ALTER TABLE invite_codes ADD COLUMN registration_identity TEXT NOT NULL DEFAULT 'student'"));
    }
    if (additions.length) await db.batch(additions);
    inviteSchemaEnsuredDbs.add(db);
  } catch (err) {
    console.warn('ensureInviteCodeSchema error:', err);
  }
}

function normalizeInviteCode(value: unknown) {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

const ALLOWED_INVITE_ROLES = new Set<InviteRole>(['student', 'admin']);
const ALLOWED_INVITE_IDENTITIES = new Set<InviteIdentity>(['student', 'teacher']);

function parseInviteAssignment(body: Record<string, unknown>):
  | { registration_role: InviteRole; registration_identity: InviteIdentity; error?: undefined }
  | { error: string } {
  const rawRole = body.registration_role;
  const rawIdentity = body.registration_identity;
  if (rawRole !== undefined && rawRole !== null && rawRole !== '') {
    if (typeof rawRole !== 'string' || !ALLOWED_INVITE_ROLES.has(rawRole as InviteRole)) {
      return { error: '无效的注册角色，仅支持 student 或 admin' };
    }
  }
  if (rawIdentity !== undefined && rawIdentity !== null && rawIdentity !== '') {
    if (typeof rawIdentity !== 'string' || !ALLOWED_INVITE_IDENTITIES.has(rawIdentity as InviteIdentity)) {
      return { error: '无效的注册身份，仅支持 student 或 teacher' };
    }
  }
  const registration_role: InviteRole = rawRole === 'admin' ? 'admin' : 'student';
  const registration_identity: InviteIdentity = rawIdentity === 'teacher' ? 'teacher' : 'student';
  return { registration_role, registration_identity };
}

app.post('/login', protectAuthAttempts('login'), async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const email = readOptionalString(body.email).toLowerCase();
  const password = readRawString(body.password);

  if (!email || !password) {
    return c.json({ detail: '邮箱与密码均不能为空' }, 400);
  }
  if (email.length > MAX_AUTH_EMAIL_LENGTH || password.length > MAX_LOGIN_PASSWORD_LENGTH) {
    return c.json({ detail: '用户不存在或密码错误' }, 401);
  }

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE LOWER(email) = ?')
    .bind(email)
    .first<UserRow>();

  if (!user) {
    return c.json({ detail: '用户不存在或密码错误' }, 401);
  }

  let match = false;
  if (user.hashed_password) {
    try {
      match = await bcrypt.compare(password, user.hashed_password);
    } catch (err) {
      console.warn('bcrypt compare failed:', err);
    }
  }

  if (!match) {
    return c.json({ detail: '用户不存在或密码错误' }, 401);
  }

  const secret = c.env.JWT_SECRET!;
  const token = await createToken(user, secret);

  await ensureUserPresenceSchema(c.env.DB);
  await c.env.DB.prepare('UPDATE users SET last_active_at = CURRENT_TIMESTAMP WHERE id = ?').bind(user.id).run().catch(() => {});

  const { hashed_password, ...safeUser } = user;
  return c.json({
    access_token: token,
    token_type: 'bearer',
    user: { ...safeUser, last_active_at: new Date().toISOString() },
  });
});

app.post('/register', protectAuthAttempts('register'), async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const realName = readOptionalString(body.name);
  const nickname = readOptionalString(body.nickname);
  const name = nickname || realName || `成员-${crypto.randomUUID().slice(0, 8)}`;
  const email = readOptionalString(body.email).toLowerCase();
  const password = readRawString(body.password);
  const invite_code = normalizeInviteCode(body.invite_code);

  if (!email || !password || !invite_code) {
    return c.json({ detail: '邮箱、密码与邀请码为必填项' }, 400);
  }
  if (email.length > MAX_AUTH_EMAIL_LENGTH || hasControlChars(email) || !AUTH_EMAIL_PATTERN.test(email)) {
    return c.json({ detail: '请输入有效的邮箱地址' }, 400);
  }
  if (
    realName.length > MAX_AUTH_NAME_LENGTH ||
    nickname.length > MAX_AUTH_NAME_LENGTH ||
    hasControlChars(realName) ||
    hasControlChars(nickname)
  ) {
    return c.json({ detail: `姓名与昵称长度不能超过 ${MAX_AUTH_NAME_LENGTH} 个字符且不能包含换行控制字符` }, 400);
  }
  if (passwordError(password)) return c.json({ detail: passwordError(password) }, 400);

  await ensureInviteCodeSchema(c.env.DB);
  const invite = await c.env.DB.prepare(
    `SELECT * FROM invite_codes WHERE code = ? AND is_active = 1`
  ).bind(invite_code).first<InviteCodeRow>();
  if (!invite) {
    return c.json({ detail: '邀请码无效，请向课题组管理员索取有效邀请码' }, 400);
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE LOWER(email) = ?')
    .bind(email)
    .first();
  if (existing) {
    return c.json({ detail: '该邮箱已被注册，请直接登录' }, 400);
  }

  // Preserve the existing bcrypt cost 6 policy. Local wall-time benchmarks do not establish Cloudflare CPU usage or prove the production CPU budget; reassess only with isolated Worker CPU and full authentication-path evidence.
  const hashed_password = await bcrypt.hash(password, 6);
  // The invitation, rather than a client-selected value or a code substring,
  // is the only source of truth for the account's initial permissions.
  const role = invite.registration_role;
  const identity = invite.registration_identity;
  const canManage = role === 'admin' ? 1 : 0;

  const insertRes = await c.env.DB.prepare(
    `INSERT INTO users (name, real_name, nickname, email, hashed_password, role, identity, can_manage_seminars, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
  )
    .bind(name, realName, nickname, email, hashed_password, role, identity, canManage)
    .run();

  const newId = insertRes.meta.last_row_id;

  // 自动将该新注册用户关联至历史同名未绑定的主讲人或 arXiv 分享人
  if (realName || nickname) {
    await c.env.DB.prepare(
      'UPDATE seminar_schedules SET presenter_id = ? WHERE presenter_id IS NULL AND (LOWER(TRIM(presenter_name)) = LOWER(?) OR LOWER(TRIM(presenter_name)) = LOWER(?))'
    ).bind(newId, realName || nickname, nickname || realName).run().catch(() => {});
    await c.env.DB.prepare(
      'UPDATE seminar_presentations SET presenter_id = ? WHERE presenter_id IS NULL AND (LOWER(TRIM(presenter_name)) = LOWER(?) OR LOWER(TRIM(presenter_name)) = LOWER(?))'
    ).bind(newId, realName || nickname, nickname || realName).run().catch(() => {});
  }

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
    .bind(newId)
    .first<UserRow>();

  if (!user) {
    return c.json({ detail: '注册失败，请稍后重试' }, 500);
  }

  const secret = c.env.JWT_SECRET!;
  const token = await createToken(user, secret);

  const { hashed_password: _, ...safeUser } = user;
  return c.json({
    access_token: token,
    token_type: 'bearer',
    user: safeUser,
  });
});

app.get('/me', authMiddleware, async (c) => {
  const user = c.get('user');
  await ensureUserPresenceSchema(c.env.DB);
  await ensureTutorialSchema(c.env.DB);
  await c.env.DB.prepare('UPDATE users SET last_active_at = CURRENT_TIMESTAMP WHERE id = ?').bind(user.id).run().catch(() => {});
  // Re-read after schema checks so a column added for an older database is
  // included in the response from this very request.
  const currentUser = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(user.id).first<UserRow>();
  const me = currentUser || user;
  const { hashed_password, ...safeUser } = me;
  const tutorialCompleted = Boolean(me.tutorial_completed);
  return c.json({
    ...safeUser,
    tutorial_completed: tutorialCompleted,
    is_tutorial_completed: tutorialCompleted,
    last_active_at: new Date().toISOString(),
  });
});

app.post('/complete-tutorial', authMiddleware, async (c) => {
  const user = c.get('user');
  await ensureTutorialSchema(c.env.DB);
  await c.env.DB.prepare('UPDATE users SET tutorial_completed = 1 WHERE id = ?').bind(user.id).run();
  return c.json({
    success: true,
    tutorial_completed: true,
    is_tutorial_completed: true,
  });
});

app.post('/heartbeat', authMiddleware, async (c) => {
  const user = c.get('user');
  await ensureUserPresenceSchema(c.env.DB);
  await c.env.DB.prepare('UPDATE users SET last_active_at = CURRENT_TIMESTAMP WHERE id = ?').bind(user.id).run().catch(() => {});
  return c.json({ ok: true, timestamp: Date.now() });
});

app.get('/members', authMiddleware, async (c) => {
  await ensureUserPresenceSchema(c.env.DB);
  const { results } = await c.env.DB.prepare(
    `SELECT id, name, real_name, nickname, email, role, identity, can_manage_seminars, avatar, bio, created_at, last_active_at,
     ROUND((julianday('now') - julianday(last_active_at)) * 86400) AS active_diff_seconds
     FROM users ORDER BY id ASC`
  ).all();

  const members = ((results || []) as any[]).map(u => {
    let presence_status: 'online' | 'away' | 'offline' = 'offline';
    const diff = typeof u.active_diff_seconds === 'number' ? u.active_diff_seconds : null;
    if (diff !== null && !isNaN(diff) && diff >= 0) {
      if (diff <= 150) {
        presence_status = 'online';
      } else if (diff <= 600) {
        presence_status = 'away';
      }
    }
    const { active_diff_seconds, ...memberData } = u;
    return {
      ...memberData,
      presence_status,
    };
  });

  return c.json(members);
});

app.get('/invite-codes', authMiddleware, adminOnlyMiddleware, async (c) => {
  await ensureInviteCodeSchema(c.env.DB);
  const { results } = await c.env.DB.prepare(
    `SELECT id, code, note, registration_role, registration_identity, is_active, created_by_id, created_at
     FROM invite_codes ORDER BY is_active DESC, id DESC`
  ).all();
  return c.json(results || []);
});

app.post('/invite-codes', authMiddleware, adminOnlyMiddleware, async (c) => {
  await ensureInviteCodeSchema(c.env.DB);
  const body = await c.req.json().catch(() => ({}));
  const code = normalizeInviteCode(body.code);
  if (body.note !== undefined && body.note !== null && typeof body.note !== 'string') {
    return c.json({ detail: '备注格式无效，必须为字符串' }, 400);
  }
  const note = typeof body.note === 'string' ? body.note.trim() : '';
  const assignment = parseInviteAssignment(body);
  if ('error' in assignment) return c.json({ detail: assignment.error }, 400);
  const { registration_role, registration_identity } = assignment;
  if (!code) return c.json({ detail: '邀请码不能为空' }, 400);
  if (code.length > 100 || !/^[A-Z0-9][A-Z0-9_-]*$/.test(code)) {
    return c.json({ detail: '邀请码仅可使用大写字母、数字、连字符或下划线，且不得超过 100 个字符' }, 400);
  }
  if (note.length > 200) return c.json({ detail: '备注不得超过 200 个字符' }, 400);
  if (hasControlChars(note)) return c.json({ detail: '备注不能包含控制字符' }, 400);
  try {
    const result = await c.env.DB.prepare(
      `INSERT INTO invite_codes (code, note, registration_role, registration_identity, is_active, created_by_id)
       VALUES (?, ?, ?, ?, 1, ?)`
    ).bind(code, note, registration_role, registration_identity, c.get('user').id).run();
    const created = await c.env.DB.prepare(
      `SELECT id, code, note, registration_role, registration_identity, is_active, created_by_id, created_at
       FROM invite_codes WHERE id = ?`
    ).bind(result.meta.last_row_id).first();
    return c.json(created, 201);
  } catch (error) {
    return c.json({ detail: '该邀请码已存在' }, 409);
  }
});

app.patch('/invite-codes/:id', authMiddleware, adminOnlyMiddleware, async (c) => {
  await ensureInviteCodeSchema(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ detail: '邀请码不存在' }, 404);
  const body = await c.req.json().catch(() => ({}));
  const assignment = parseInviteAssignment(body);
  if ('error' in assignment) return c.json({ detail: assignment.error }, 400);
  const { registration_role, registration_identity } = assignment;
  const result = await c.env.DB.prepare(
    `UPDATE invite_codes SET registration_role = ?, registration_identity = ? WHERE id = ?`
  ).bind(registration_role, registration_identity, id).run();
  if (!result.meta.changes) return c.json({ detail: '邀请码不存在' }, 404);
  const updated = await c.env.DB.prepare(
    `SELECT id, code, note, registration_role, registration_identity, is_active, created_by_id, created_at
     FROM invite_codes WHERE id = ?`
  ).bind(id).first();
  return c.json(updated);
});

app.patch('/invite-codes/:id/toggle', authMiddleware, adminOnlyMiddleware, async (c) => {
  await ensureInviteCodeSchema(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ detail: '邀请码不存在' }, 404);
  const result = await c.env.DB.prepare(
    `UPDATE invite_codes SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ?`
  ).bind(id).run();
  if (!result.meta.changes) return c.json({ detail: '邀请码不存在' }, 404);
  const updated = await c.env.DB.prepare(
    `SELECT id, code, note, registration_role, registration_identity, is_active, created_by_id, created_at
     FROM invite_codes WHERE id = ?`
  ).bind(id).first();
  return c.json(updated);
});

app.delete('/invite-codes/:id', authMiddleware, adminOnlyMiddleware, async (c) => {
  await ensureInviteCodeSchema(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ detail: '邀请码不存在' }, 404);
  const result = await c.env.DB.prepare('DELETE FROM invite_codes WHERE id = ?').bind(id).run();
  if (!result.meta.changes) return c.json({ detail: '邀请码不存在' }, 404);
  return c.body(null, 204);
});

app.patch('/members/:id/role', authMiddleware, adminOnlyMiddleware, async (c) => {
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ detail: '无效的用户 ID' }, 400);
  const body = await c.req.json().catch(() => ({}));
  const role = body.role;

  if (!['admin', 'student', 'teacher'].includes(role)) {
    return c.json({ detail: '无效的角色类型，仅支持 admin, student, teacher' }, 400);
  }

  const currentUser = c.get('user');
  if (currentUser.id === id && role !== 'admin') {
    const adminCount = await c.env.DB.prepare("SELECT count(*) as cnt FROM users WHERE role = 'admin'").first<{ cnt: number }>();
    if ((adminCount?.cnt || 0) <= 1) {
      return c.json({ detail: '系统中至少需保留一名管理员，无法取消自身的管理员权限' }, 400);
    }
  }

  const canManage = role === 'admin' ? 1 : 0;
  await c.env.DB.prepare(
    'UPDATE users SET role = ?, can_manage_seminars = CASE WHEN ? = 1 THEN 1 ELSE can_manage_seminars END WHERE id = ?'
  )
    .bind(role, canManage, id)
    .run();

  const updated = await c.env.DB.prepare('SELECT id, name, real_name, nickname, email, role, identity, can_manage_seminars, avatar, bio, created_at FROM users WHERE id = ?')
    .bind(id)
    .first();
  if (!updated) return c.json({ detail: '用户不存在' }, 404);
  return c.json(updated);
});

app.patch('/members/:id/identity', authMiddleware, adminOnlyMiddleware, async (c) => {
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ detail: '无效的用户 ID' }, 400);
  const body = await c.req.json().catch(() => ({}));
  if (body.identity !== 'teacher' && body.identity !== 'student') {
    return c.json({ detail: '无效的身份类型，仅支持 student 或 teacher' }, 400);
  }
  const identity = body.identity;

  await c.env.DB.prepare('UPDATE users SET identity = ? WHERE id = ?')
    .bind(identity, id)
    .run();

  const updated = await c.env.DB.prepare('SELECT id, name, real_name, nickname, email, role, identity, can_manage_seminars, avatar, bio, created_at FROM users WHERE id = ?')
    .bind(id)
    .first();
  if (!updated) return c.json({ detail: '用户不存在' }, 404);
  return c.json(updated);
});

app.patch('/members/:id/seminar-permission', authMiddleware, adminOnlyMiddleware, async (c) => {
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ detail: '无效的用户 ID' }, 400);
  const body = await c.req.json().catch(() => ({}));
  if (typeof body.can_manage_seminars !== 'boolean') {
    return c.json({ detail: '组会管理权限参数必须为布尔值' }, 400);
  }
  const canManage = body.can_manage_seminars ? 1 : 0;

  await c.env.DB.prepare('UPDATE users SET can_manage_seminars = ? WHERE id = ?')
    .bind(canManage, id)
    .run();

  const updated = await c.env.DB.prepare('SELECT id, name, real_name, nickname, email, role, identity, can_manage_seminars, avatar, bio, created_at FROM users WHERE id = ?')
    .bind(id)
    .first();
  if (!updated) return c.json({ detail: '用户不存在' }, 404);
  return c.json(updated);
});

// 管理员手动创建成员账号
app.post('/members', authMiddleware, adminOnlyMiddleware, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const name = readOptionalString(body.name);
  const nickname = readOptionalString(body.nickname);
  const email = readOptionalString(body.email).toLowerCase();
  const password = readRawString(body.password);
  const role: InviteRole = body.role === 'admin' ? 'admin' : 'student';
  const identity: InviteIdentity = body.identity === 'teacher' ? 'teacher' : 'student';
  const canManage = role === 'admin' || Boolean(body.can_manage_seminars) ? 1 : 0;

  if (!name) return c.json({ detail: '姓名不能为空' }, 400);
  if (
    name.length > MAX_AUTH_NAME_LENGTH ||
    nickname.length > MAX_AUTH_NAME_LENGTH ||
    hasControlChars(name) ||
    hasControlChars(nickname)
  ) {
    return c.json({ detail: `姓名与昵称长度不能超过 ${MAX_AUTH_NAME_LENGTH} 个字符且不能包含换行控制字符` }, 400);
  }
  if (!email || email.length > MAX_AUTH_EMAIL_LENGTH || hasControlChars(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ detail: '请输入有效的邮箱地址' }, 400);
  }
  const memberPasswordErr = passwordError(password);
  if (!password || memberPasswordErr) return c.json({ detail: memberPasswordErr || '密码至少需要 8 个字符' }, 400);

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE LOWER(email) = ?')
    .bind(email)
    .first();
  if (existing) {
    return c.json({ detail: '该邮箱已被占用，请使用其他邮箱' }, 400);
  }

  const hashed_password = await bcrypt.hash(password, 6);
  const insertRes = await c.env.DB.prepare(
    `INSERT INTO users (name, real_name, nickname, email, hashed_password, role, identity, can_manage_seminars, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
  )
    .bind(name, name, nickname, email, hashed_password, role, identity, canManage)
    .run();

  const newId = insertRes.meta.last_row_id;

  // 自动将新成员关联至历史同名未绑定的主讲人或 arXiv 分享人
  await c.env.DB.prepare(
    'UPDATE seminar_schedules SET presenter_id = ? WHERE presenter_id IS NULL AND (LOWER(TRIM(presenter_name)) = LOWER(?) OR LOWER(TRIM(presenter_name)) = LOWER(?))'
  ).bind(newId, name, nickname || name).run().catch(() => {});
  await c.env.DB.prepare(
    'UPDATE seminar_presentations SET presenter_id = ? WHERE presenter_id IS NULL AND (LOWER(TRIM(presenter_name)) = LOWER(?) OR LOWER(TRIM(presenter_name)) = LOWER(?))'
  ).bind(newId, name, nickname || name).run().catch(() => {});

  const created = await c.env.DB.prepare(
    `SELECT id, name, real_name, nickname, email, role, identity, can_manage_seminars, avatar, bio, created_at
     FROM users WHERE id = ?`
  ).bind(newId).first();

  return c.json(created, 201);
});

// 管理员手动删除成员账号
app.delete('/members/:id', authMiddleware, adminOnlyMiddleware, async (c) => {
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ detail: '无效的用户 ID' }, 400);
  const currentUser = c.get('user');

  if (currentUser.id === id) {
    return c.json({ detail: '不能删除当前登录的管理员账号' }, 400);
  }

  const target = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>();
  if (!target) {
    return c.json({ detail: '用户不存在' }, 404);
  }

  if (target.role === 'admin') {
    const adminCount = await c.env.DB.prepare("SELECT count(*) as cnt FROM users WHERE role = 'admin'").first<{ cnt: number }>();
    if ((adminCount?.cnt || 0) <= 1) {
      return c.json({ detail: '系统中至少需保留一名管理员，无法删除该管理员' }, 400);
    }
  }

  const optionalUserCleanupSql = [
    'DELETE FROM paper_read_marks WHERE user_id = ?',
    'DELETE FROM arxiv_feed_views WHERE user_id = ?',
    'DELETE FROM paper_comments WHERE user_id = ?',
    'DELETE FROM paper_likes WHERE user_id = ?',
    'DELETE FROM recommendation_recipients WHERE user_id = ?',
    'DELETE FROM library_access WHERE user_id = ?',
    'DELETE FROM notice_ratings WHERE user_id = ?',
    'DELETE FROM issue_feedback WHERE user_id = ?',
    'DELETE FROM user_arxiv_interests WHERE user_id = ?',
    'DELETE FROM user_arxiv_discovery_dismissals WHERE user_id = ?',
  ];
  await Promise.all(
    optionalUserCleanupSql.map((sql) => c.env.DB.prepare(sql).bind(id).run().catch(() => {}))
  );

  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM user_mail_configs WHERE user_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM user_cached_emails WHERE user_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM sent_emails WHERE user_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM favorites WHERE user_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM schedule_interests WHERE user_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id),
  ]);

  return c.json({ success: true, message: `用户「${target.real_name || target.name}」已成功删除` });
});

export default app;
