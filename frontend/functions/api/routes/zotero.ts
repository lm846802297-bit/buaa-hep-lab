import { Hono } from 'hono';
import { Env, UserRow } from '../types';
import { authMiddleware } from '../middleware/auth';
import { ensureUserZoteroColumns, decodeHtmlEntities } from '../utils/papers';
import { escapeHtml, fetchWithTimeout, parsePositiveIntId, readOptionalString, sanitizeSafeUrl } from '../utils/params';

const app = new Hono<{ Bindings: Env; Variables: { user: UserRow } }>();

app.use('*', authMiddleware);

const MAX_ZOTERO_API_KEY_LENGTH = 200;
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const MULTILINE_CONTROL_CHAR_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;
const ZOTERO_API_VERSION = '3';
const ZOTERO_USER_AGENT = 'LabOrbit/1.0 (https://lab-orbit.pages.dev)';
const ZOTERO_FETCH_TIMEOUT_MS = 12000;

export const ZOTERO_LIMITS = {
  maxTitleLength: 1000,
  maxAbstractLength: 20000,
  maxJournalLength: 300,
  maxDateLength: 64,
  maxAuthors: 100,
  maxAuthorNameLength: 200,
  maxTags: 50,
  maxTagLength: 100,
  maxNoteLength: 15000,
  maxCollectionKeyLength: 32,
} as const;

export function sanitizeZoteroCollectionKey(raw: unknown): string | null {
  const trimmed = readOptionalString(raw);
  if (!trimmed) return '';
  if (trimmed.length > ZOTERO_LIMITS.maxCollectionKeyLength || !/^[A-Za-z0-9]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function sanitizeZoteroCreators(rawAuthors: unknown): Array<{ creatorType: 'author'; firstName: string; lastName: string }> {
  let list: unknown[] = [];
  if (typeof rawAuthors === 'string') {
    list = rawAuthors.split(',').map((s) => s.trim()).filter(Boolean);
  } else if (Array.isArray(rawAuthors)) {
    list = rawAuthors;
  }
  return list
    .filter((authorName): authorName is string => typeof authorName === 'string')
    .map((authorName) => authorName.trim().slice(0, ZOTERO_LIMITS.maxAuthorNameLength))
    .filter(Boolean)
    .slice(0, ZOTERO_LIMITS.maxAuthors)
    .map((trimmed) => {
      const parts = trimmed.split(/\s+/);
      if (parts.length >= 2) {
        const lastName = parts.pop() || '';
        const firstName = parts.join(' ');
        return { creatorType: 'author' as const, firstName, lastName };
      }
      return { creatorType: 'author' as const, firstName: '', lastName: trimmed };
    });
}

export function sanitizeZoteroTags(rawTags: unknown, isArxivPreprint: boolean): Array<{ tag: string }> {
  const extraRaw = Array.isArray(rawTags)
    ? rawTags.filter((t: unknown): t is string => typeof t === 'string')
    : (typeof rawTags === 'string' && rawTags.trim() ? rawTags.split(/[,，\n]/) : []);
  const seen = new Set<string>();
  const out: Array<{ tag: string }> = [];
  const pushTag = (raw: string) => {
    const cleaned = raw.trim().slice(0, ZOTERO_LIMITS.maxTagLength);
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key) || out.length >= ZOTERO_LIMITS.maxTags) return;
    seen.add(key);
    out.push({ tag: cleaned });
  };
  pushTag('LabOrbit');
  if (isArxivPreprint) pushTag('arXiv');
  for (const tag of extraRaw) pushTag(tag);
  return out;
}

interface ZoteroUserConfig {
  zotero_user_id: string;
  zotero_api_key: string;
  zotero_default_collection: string;
}

async function getUserZoteroConfig(db: D1Database, userId: number): Promise<ZoteroUserConfig | null> {
  await ensureUserZoteroColumns(db);
  const row = await db.prepare(
    'SELECT zotero_user_id, zotero_api_key, zotero_default_collection FROM users WHERE id = ?'
  ).bind(userId).first<ZoteroUserConfig>();
  return row || null;
}

// 获取当前用户的 Zotero 绑定状态与配置
app.get('/config', async (c) => {
  const user = c.get('user');
  const cfg = await getUserZoteroConfig(c.env.DB, user.id);
  const hasKey = Boolean(cfg?.zotero_api_key && cfg.zotero_api_key.trim());
  const hasUserId = Boolean(cfg?.zotero_user_id && cfg.zotero_user_id.trim());

  return c.json({
    configured: hasKey && hasUserId,
    user_id: cfg?.zotero_user_id || '',
    default_collection: cfg?.zotero_default_collection || '',
    has_api_key: hasKey
  });
});

// 保存或测试当前用户的 Zotero 凭据
app.put('/config', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  if (
    (body.default_collection !== undefined && body.default_collection !== null && typeof body.default_collection !== 'string')
  ) {
    return c.json({ detail: '默认收藏夹参数格式无效' }, 400);
  }
  const userId = typeof body.user_id === 'string'
    ? body.user_id.trim()
    : (typeof body.user_id === 'number' && Number.isFinite(body.user_id) ? String(body.user_id) : '');
  const apiKey = typeof body.api_key === 'string' ? body.api_key.trim() : '';
  const defaultCollection = sanitizeZoteroCollectionKey(body.default_collection);
  if (defaultCollection === null) {
    return c.json({ detail: '默认收藏夹标识格式无效，仅允许字母与数字' }, 400);
  }

  const parsedZoteroUserId = parsePositiveIntId(userId);
  if (parsedZoteroUserId === null) {
    return c.json({ detail: '请提供有效的数字 Zotero User ID（在 zotero.org/settings/keys 中查看）' }, 400);
  }
  const normalizedUserId = String(parsedZoteroUserId);
  if (!apiKey) {
    return c.json({ detail: '请提供有效的 Zotero API Key' }, 400);
  }
  if (apiKey.length > MAX_ZOTERO_API_KEY_LENGTH) {
    return c.json({ detail: `Zotero API Key 长度不能超过 ${MAX_ZOTERO_API_KEY_LENGTH} 个字符` }, 400);
  }
  if (CONTROL_CHAR_RE.test(apiKey)) {
    return c.json({ detail: 'Zotero API Key 包含无效控制字符' }, 400);
  }

  // 向 Zotero 官方 API 验证密钥合法性
  try {
    const testUrl = `https://api.zotero.org/users/${encodeURIComponent(normalizedUserId)}/collections?limit=1`;
    const resp = await fetchWithTimeout(testUrl, {
      method: 'GET',
      headers: {
        'Zotero-API-Key': apiKey,
        'Zotero-API-Version': ZOTERO_API_VERSION,
        'User-Agent': ZOTERO_USER_AGENT
      }
    }, ZOTERO_FETCH_TIMEOUT_MS);

    if (resp.status === 403 || resp.status === 401) {
      return c.json({ detail: 'Zotero 身份验证失败，请检查 User ID 与 API Key 是否正确（需勾选 Allow library access）' }, 400);
    }
    if (resp.status === 404) {
      return c.json({ detail: '未找到该 Zotero User ID，请核对您的用户数字编号' }, 400);
    }
    if (!resp.ok) {
      return c.json({ detail: `Zotero API 校验未通过 (HTTP ${resp.status})` }, 400);
    }
  } catch (err: any) {
    console.error('Zotero config verification error:', err);
    return c.json({ detail: '连接 Zotero 官方服务超时或失败，请稍后重试' }, 502);
  }

  await ensureUserZoteroColumns(c.env.DB);
  await c.env.DB.prepare(
    'UPDATE users SET zotero_user_id = ?, zotero_api_key = ?, zotero_default_collection = ? WHERE id = ?'
  ).bind(normalizedUserId, apiKey, defaultCollection, user.id).run();

  return c.json({
    ok: true,
    message: 'Zotero 凭据校验通过并已成功保存绑定'
  });
});

// 解除当前用户的 Zotero 绑定
app.delete('/config', async (c) => {
  const user = c.get('user');
  await ensureUserZoteroColumns(c.env.DB);
  await c.env.DB.prepare(
    "UPDATE users SET zotero_user_id = '', zotero_api_key = '', zotero_default_collection = '' WHERE id = ?"
  ).bind(user.id).run();

  return c.json({ ok: true, message: '已成功解除 Zotero 绑定' });
});

// 拉取当前用户在 Zotero 的全量收藏夹列表与层级树
app.get('/collections', async (c) => {
  const user = c.get('user');
  const cfg = await getUserZoteroConfig(c.env.DB, user.id);
  if (!cfg?.zotero_user_id || !cfg.zotero_api_key) {
    return c.json({ detail: '尚未绑定 Zotero，请先配置 User ID 与 API Key' }, 400);
  }
  const validZoteroUserId = parsePositiveIntId(cfg.zotero_user_id);
  if (validZoteroUserId === null) {
    return c.json({ detail: '已保存的 Zotero User ID 格式无效，请重新配置' }, 400);
  }

  try {
    const url = `https://api.zotero.org/users/${encodeURIComponent(String(validZoteroUserId))}/collections?limit=100`;
    const resp = await fetchWithTimeout(url, {
      method: 'GET',
      headers: {
        'Zotero-API-Key': cfg.zotero_api_key,
        'Zotero-API-Version': ZOTERO_API_VERSION,
        'User-Agent': ZOTERO_USER_AGENT
      }
    }, ZOTERO_FETCH_TIMEOUT_MS);

    if (!resp.ok) {
      return c.json({ detail: `获取 Zotero 收藏夹失败 (HTTP ${resp.status})` }, 502);
    }

    const rawList = await resp.json() as any[];
    const byKey = new Map<string, { key: string; name: string; parentCollection: string | null }>();
    for (const item of (rawList || [])) {
      byKey.set(item.key, {
        key: item.key,
        name: item.data?.name || item.key,
        parentCollection: item.data?.parentCollection || null
      });
    }

    const getPath = (key: string, visited = new Set<string>()): string => {
      if (visited.has(key)) return '';
      const curr = byKey.get(key);
      if (!curr) return '';
      visited.add(key);
      if (curr.parentCollection && !visited.has(curr.parentCollection)) {
        const p = getPath(curr.parentCollection, visited);
        return p ? `${p}/${curr.name}` : curr.name;
      }
      return curr.name;
    };

    const collections = Array.from(byKey.values()).map(col => ({
      key: col.key,
      name: col.name,
      parentCollection: col.parentCollection,
      path: getPath(col.key)
    })).sort((a, b) => a.path.localeCompare(b.path));

    return c.json(collections);
  } catch (err: any) {
    console.error('Zotero collections fetch error:', err);
    return c.json({ detail: '连接 Zotero 获取收藏夹失败，请稍后重试' }, 502);
  }
});

// 将文献推送到当前用户的 Zotero 库
app.post('/push', async (c) => {
  const user = c.get('user');
  const cfg = await getUserZoteroConfig(c.env.DB, user.id);
  if (!cfg?.zotero_user_id || !cfg.zotero_api_key) {
    return c.json({ detail: '尚未绑定个人 Zotero 账号，请先在个人中心或弹窗中完成配置' }, 400);
  }
  const validZoteroUserId = parsePositiveIntId(cfg.zotero_user_id);
  if (validZoteroUserId === null) {
    return c.json({ detail: '已保存的 Zotero User ID 格式无效，请重新配置' }, 400);
  }
  const safeZoteroUserId = String(validZoteroUserId);

  const body = await c.req.json().catch(() => ({}));
  for (const field of ['arxiv_id', 'title', 'abstract', 'published_date', 'published', 'journal', 'doi', 'collection_key'] as const) {
    const val = (body as Record<string, unknown>)[field];
    if (val !== undefined && val !== null && typeof val !== 'string') {
      return c.json({ detail: `推送字段 ${field} 格式无效，必须为字符串` }, 400);
    }
  }
  for (const field of ['recommender_name', 'recommend_comment', 'custom_note', 'title_zh', 'abstract_zh'] as const) {
    const val = (body as Record<string, unknown>)[field];
    if (val !== undefined && val !== null && typeof val !== 'string') {
      return c.json({ detail: `推送字段 ${field} 格式无效，必须为字符串` }, 400);
    }
  }
  if (body.translation !== undefined && body.translation !== null) {
    if (typeof body.translation !== 'object' || Array.isArray(body.translation)) {
      return c.json({ detail: '推送字段 translation 格式无效' }, 400);
    }
    const tr = body.translation as Record<string, unknown>;
    for (const subField of ['title', 'abstract'] as const) {
      const subVal = tr[subField];
      if (subVal !== undefined && subVal !== null && typeof subVal !== 'string') {
        return c.json({ detail: `推送字段 translation.${subField} 格式无效，必须为字符串` }, 400);
      }
    }
  }
  const rawArxiv = readOptionalString(body.arxiv_id);
  const isSyntheticDoi = /^doi:/i.test(rawArxiv);
  const isSyntheticUrl = /^url:/i.test(rawArxiv);
  const cleanId = (isSyntheticDoi || isSyntheticUrl)
    ? ''
    : rawArxiv.replace(/^arXiv:/i, '').replace(/v\d+$/i, '').trim();
  const rawDoi = readOptionalString(body.doi) || (isSyntheticDoi ? rawArxiv.slice(4).trim() : '');
  const cleanDoi = rawDoi.replace(/^https?:\/\/doi\.org\//i, '').trim();
  const title = decodeHtmlEntities(readOptionalString(body.title) || cleanId || cleanDoi).slice(0, ZOTERO_LIMITS.maxTitleLength);
  const abstract = decodeHtmlEntities(readOptionalString(body.abstract)).slice(0, ZOTERO_LIMITS.maxAbstractLength);
  const publishedDate = (readOptionalString(body.published_date) || readOptionalString(body.published)).slice(0, ZOTERO_LIMITS.maxDateLength);
  const journal = readOptionalString(body.journal).slice(0, ZOTERO_LIMITS.maxJournalLength);
  const requestedCollectionKey = sanitizeZoteroCollectionKey(body.collection_key);
  if (requestedCollectionKey === null) {
    return c.json({ detail: 'Zotero 收藏夹标识格式无效，仅允许字母与数字' }, 400);
  }
  const fallbackCollectionKey = sanitizeZoteroCollectionKey(cfg.zotero_default_collection) || '';
  const collectionKey = requestedCollectionKey || fallbackCollectionKey;
  const setAsDefault = Boolean(body.set_as_default_collection);

  if (!title) {
    return c.json({ detail: '文献标题不能为空' }, 400);
  }
  const recommenderName = readOptionalString(body.recommender_name);
  const rawRecommendComment = readOptionalString(body.recommend_comment);
  const rawCustomNote = readOptionalString(body.custom_note);
  const rawTitleZh = readOptionalString(body.title_zh) || readOptionalString(body.translation?.title);
  const rawAbstractZh = readOptionalString(body.abstract_zh) || readOptionalString(body.translation?.abstract);
  if (
    [rawArxiv, rawDoi, title, publishedDate, journal, recommenderName, rawTitleZh].some((v) => CONTROL_CHAR_RE.test(v)) ||
    [abstract, rawRecommendComment, rawCustomNote, rawAbstractZh].some((v) => MULTILINE_CONTROL_CHAR_RE.test(v))
  ) {
    return c.json({ detail: '推送字段包含无效控制字符' }, 400);
  }

  const safeSourceUrl = sanitizeSafeUrl(body.source_url);
  if (body.source_url !== undefined && body.source_url !== null && body.source_url !== '' && safeSourceUrl === null) {
    return c.json({ detail: '文献链接格式无效，仅支持 http(s) 网址' }, 400);
  }

  // 1. 拆分并限幅作者列表
  const creators = sanitizeZoteroCreators(body.authors);

  const syntheticSafeUrl = isSyntheticUrl ? (sanitizeSafeUrl(rawArxiv.slice(4).trim()) || '') : '';
  const isArxivPreprint = Boolean(cleanId);
  const resolvedItemType = isArxivPreprint ? 'preprint' : (cleanDoi || journal ? 'journalArticle' : 'document');
  const resolvedUrl = isArxivPreprint
    ? `https://arxiv.org/abs/${cleanId}`
    : (safeSourceUrl || (cleanDoi ? `https://doi.org/${cleanDoi}` : syntheticSafeUrl));

  // 2. 组装 Zotero 主文献条目（区分 arXiv 预印本与 DOI/期刊/网页文献）
  const itemPayload: any = {
    itemType: resolvedItemType,
    title,
    creators,
    date: publishedDate,
    url: resolvedUrl,
    abstractNote: abstract,
    extra: [
      isArxivPreprint ? `arXiv: ${cleanId}` : '',
      journal ? `Publication: ${journal}` : '',
      cleanDoi ? `DOI: ${cleanDoi}` : '',
      'Source: LabOrbit'
    ].filter(Boolean).join('\n'),
    collections: collectionKey ? [collectionKey] : [],
    tags: sanitizeZoteroTags(body.tags, isArxivPreprint)
  };

  if (isArxivPreprint) {
    itemPayload.genre = 'Preprint';
    itemPayload.repository = 'arXiv';
    itemPayload.archiveID = `arXiv:${cleanId}`;
  } else if (resolvedItemType === 'journalArticle' && journal) {
    itemPayload.publicationTitle = journal;
  }

  if (cleanDoi && resolvedItemType !== 'document') {
    itemPayload.DOI = cleanDoi;
  }

  const headers = {
    'Zotero-API-Key': cfg.zotero_api_key,
    'Zotero-API-Version': ZOTERO_API_VERSION,
    'Content-Type': 'application/json',
    'User-Agent': ZOTERO_USER_AGENT
  };

  let parentItemKey = '';
  try {
    const itemUrl = `https://api.zotero.org/users/${encodeURIComponent(safeZoteroUserId)}/items`;
    const itemResp = await fetchWithTimeout(itemUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify([itemPayload])
    }, ZOTERO_FETCH_TIMEOUT_MS);

    if (!itemResp.ok) {
      const errText = await itemResp.text().catch(() => '');
      console.error('Zotero upstream HTTP error:', itemResp.status, errText.slice(0, 500));
      return c.json({ detail: `创建 Zotero 文献条目失败 (HTTP ${itemResp.status})，请检查目标收藏夹权限或稍后重试` }, 502);
    }

    const itemResult = await itemResp.json() as any;
    const successful = itemResult.successful || {};
    const successList = Object.values(successful) as any[];
    if (!successList.length) {
      const failed = itemResult.failed || {};
      console.error('Zotero item rejected by upstream:', JSON.stringify(failed).slice(0, 500));
      return c.json({ detail: 'Zotero 条目保存未被接受，请检查目标收藏夹及文献字段后重试' }, 400);
    }
    parentItemKey = successList[0].key;
  } catch (err: any) {
    console.error('Zotero item push error:', err);
    return c.json({ detail: '向 Zotero 提交条目失败，请稍后重试' }, 502);
  }

  // 仅在 Zotero 确认写入成功后再持久化默认收藏夹，避免失效 collectionKey 污染用户配置
  if (setAsDefault && collectionKey && parentItemKey) {
    await c.env.DB.prepare(
      'UPDATE users SET zotero_default_collection = ? WHERE id = ?'
    ).bind(collectionKey, user.id).run();
  }

  // 3. 附加 PDF 链接附件 (仅当显式要求 include_pdf === true 时才附加；默认不附加，避免阻碍 Zotero 本地自动抓取真正的 PDF 全文)
  const shouldIncludePdf = Boolean(body.include_pdf === true || body.include_pdf_attachment === true);

  if (shouldIncludePdf && cleanId && parentItemKey) {
    try {
      const pdfAttachment = {
        itemType: 'attachment',
        parentItem: parentItemKey,
        linkMode: 'linked_url',
        title: `arXiv:${cleanId} PDF`,
        url: `https://arxiv.org/pdf/${cleanId}.pdf`,
        contentType: 'application/pdf'
      };
      await fetchWithTimeout(`https://api.zotero.org/users/${encodeURIComponent(safeZoteroUserId)}/items`, {
        method: 'POST',
        headers,
        body: JSON.stringify([pdfAttachment])
      }, ZOTERO_FETCH_TIMEOUT_MS);
    } catch (e) {
      console.warn('Attach PDF link failed non-fatally:', e);
    }
  }

  // 4. 附加富文本笔记 (包含学术中文翻译、推荐理由与用户研读笔记)
  const titleZh = rawTitleZh.slice(0, ZOTERO_LIMITS.maxTitleLength);
  const abstractZh = rawAbstractZh.slice(0, ZOTERO_LIMITS.maxAbstractLength);
  const shouldIncludeTrans = body.include_translation !== undefined ? Boolean(body.include_translation) : true;
  const hasZh = Boolean(shouldIncludeTrans && (titleZh || abstractZh));

  const shouldIncludeComment = body.include_comment !== undefined
    ? Boolean(body.include_comment)
    : (body.include_recommend_comment !== undefined ? Boolean(body.include_recommend_comment) : true);
  const recComment = rawRecommendComment.slice(0, ZOTERO_LIMITS.maxNoteLength);
  const hasRec = Boolean(shouldIncludeComment && recComment);
  const customNote = rawCustomNote.slice(0, ZOTERO_LIMITS.maxNoteLength);
  const hasCustomNote = Boolean(customNote);

  if ((hasZh || hasRec || hasCustomNote) && parentItemKey) {
    try {
      const noteParts: string[] = ['<p><strong>[LabOrbit 文献协同归档记录]</strong></p>'];

      if (hasCustomNote) {
        noteParts.push('<p><strong>研读笔记 (Note)：</strong></p>');
        noteParts.push(`<blockquote><p>${escapeHtml(decodeHtmlEntities(customNote)).replace(/\n/g, '<br/>')}</p></blockquote>`);
      }

      if (hasRec) {
        const recommender = recommenderName ? ` (${escapeHtml(recommenderName)})` : '';
        noteParts.push(`<p><strong>课题组推荐语${recommender}：</strong></p>`);
        noteParts.push(`<blockquote><p>${escapeHtml(decodeHtmlEntities(recComment)).replace(/\n/g, '<br/>')}</p></blockquote>`);
      }

      if (hasZh) {
        noteParts.push('<p><strong>全篇学术中文译本：</strong></p>');
        if (titleZh) {
          noteParts.push(`<p><strong>【中文标题】</strong>${escapeHtml(decodeHtmlEntities(titleZh))}</p>`);
        }
        if (abstractZh) {
          noteParts.push(`<p><strong>【中文摘要】</strong><br/>${escapeHtml(decodeHtmlEntities(abstractZh)).replace(/\n/g, '<br/>')}</p>`);
        }
      }

      const notePayload = {
        itemType: 'note',
        parentItem: parentItemKey,
        note: noteParts.join(''),
        tags: [{ tag: 'LabOrbit' }, { tag: 'AI-Translation' }]
      };

      await fetchWithTimeout(`https://api.zotero.org/users/${encodeURIComponent(safeZoteroUserId)}/items`, {
        method: 'POST',
        headers,
        body: JSON.stringify([notePayload])
      }, ZOTERO_FETCH_TIMEOUT_MS);
    } catch (e) {
      console.warn('Attach Zotero note failed non-fatally:', e);
    }
  }


  return c.json({
    ok: true,
    item_key: parentItemKey,
    message: '文献及附件已成功推送到您的 Zotero 库！'
  });
});

export default app;
