import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const frontendDir = path.resolve(import.meta.dirname, '../..');

describe('Wave 99: Account/Auth/Notices/Zotero hardening & 11/16 backend route coverage guards', () => {
  it('hardens control-character and type validation in account, auth, notices, and zotero routes', () => {
    const accountSrc = fs.readFileSync(path.join(frontendDir, 'functions/api/routes/account.ts'), 'utf8');
    expect(accountSrc).toContain('MULTILINE_CONTROL_CHAR_RE');
    expect(accountSrc).toContain('MULTILINE_CONTROL_CHAR_RE.test(bio');
    expect(accountSrc).toContain('CONTROL_CHAR_RE.test(email)');

    const authSrc = fs.readFileSync(path.join(frontendDir, 'functions/api/routes/auth.ts'), 'utf8');
    expect(authSrc).toContain(String.raw`/[\x00-\x1f\x7f]/`);
    expect(authSrc).toContain('hasControlChars(note)');

    const noticesSrc = fs.readFileSync(path.join(frontendDir, 'functions/api/routes/notices.ts'), 'utf8');
    expect(noticesSrc).toContain('category.length > MAX_NOTICE_CATEGORY_LENGTH || CONTROL_CHAR_RE.test(category)');
    expect(noticesSrc).toContain('keyword.length > MAX_NOTICE_TITLE_LENGTH || CONTROL_CHAR_RE.test(keyword)');

    const zoteroSrc = fs.readFileSync(path.join(frontendDir, 'functions/api/routes/zotero.ts'), 'utf8');
    expect(zoteroSrc).toContain("'recommender_name', 'recommend_comment', 'custom_note', 'title_zh', 'abstract_zh'");
    expect(zoteroSrc).toContain('rawTitleZh');
    expect(zoteroSrc).toContain('rawAbstractZh');
  });

  it('maintains direct Hono route integration suites for at least 11 of 16 backend route modules', () => {
    const routesDir = path.join(frontendDir, 'functions/api/routes');
    const entries = fs.readdirSync(routesDir);
    const routeTests = entries.filter((f) => f.endsWith('.test.ts'));
    expect(routeTests.length).toBeGreaterThanOrEqual(11);
    for (const reqTest of ['account.test.ts', 'auth.test.ts', 'notices.test.ts', 'zotero.test.ts']) {
      expect(routeTests).toContain(reqTest);
    }
  });
});
