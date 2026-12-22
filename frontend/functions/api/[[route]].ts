import { Hono } from 'hono';
import { handle } from 'hono/cloudflare-pages';
import { Env } from './types';
import { apiSecurityHeadersMiddleware, applyApiSecurityHeaders } from './middleware/securityHeaders';

import auth from './routes/auth';
import account from './routes/account';
import files from './routes/files';
import seminars from './routes/seminars';
import arxiv from './routes/arxiv';
import library from './routes/library';
import resources from './routes/resources';
import talks from './routes/talks';
import feedback from './routes/feedback';
import favorites from './routes/favorites';
import mailbox from './routes/mailbox';
import notices from './routes/notices';
import scheduleImports from './routes/scheduleImports';
import zotero from './routes/zotero';
import video from './routes/video';
import system from './routes/system';

const app = new Hono<{ Bindings: Env }>().basePath('/api');

// Apply baseline security headers and default Cache-Control: no-store to all /api/* responses
app.use('*', apiSecurityHeadersMiddleware);

// 兼容不同的 D1 数据库 Binding 名称（DB, laborbit_db, labhub_db）
app.use('*', async (c, next) => {
  if (!c.env.DB) {
    c.env.DB = (c.env as any).laborbit_db || (c.env as any).labhub_db;
  }
  await next();
});

// Public deployments must never fall back to the upstream's shared signing key.
app.use('*', async (c, next) => {
  if (!c.env.JWT_SECRET || c.env.JWT_SECRET.length < 32) {
    return c.json({ detail: '部署尚未配置登录密钥，请联系管理员完成配置' }, 503);
  }
  await next();
});

// 健康检查端点
app.get('/health', (c) => {
  return c.json({
    status: 'healthy',
    service: 'LabOrbit Serverless API (Cloudflare Pages Functions + D1 + R2)',
    timestamp: new Date().toISOString()
  });
});

// 挂载所有模块子路由
app.route('/auth', auth);
app.route('/system', system);
app.route('/account', account);
app.route('/files', files);
app.route('/seminars', seminars);
app.route('/seminar', seminars); // 兼容单复数形式
app.route('/arxiv', arxiv);
app.route('/library', library);
app.route('/resources', resources);
app.route('/talks', talks);
app.route('/feedback', feedback);
app.route('/favorites', favorites);
app.route('/mailbox', mailbox);
app.route('/notices', notices);
app.route('/schedule-imports', scheduleImports);
app.route('/zotero', zotero);
app.route('/video', video);


app.notFound((c) => {
  return applyApiSecurityHeaders(c.json({ detail: 'API 端点不存在' }, 404));
});

app.onError((err, c) => {
  console.error('[API Error]', err instanceof Error ? err.message : String(err));
  return applyApiSecurityHeaders(c.json({ detail: '服务器内部错误，请稍后重试' }, 500));
});

export const onRequest = handle(app);
