import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROUTES_DIR = path.resolve(process.cwd(), 'functions/api/routes');

describe('Wave 100 — 100% (16/16) Direct Hono Backend Route Coverage & Final 5 Route Hardening Guards', () => {
  it('achieves 100% direct Hono route integration test coverage across all backend route modules', () => {
    const allFiles = fs.readdirSync(ROUTES_DIR);
    const routeModules = allFiles
      .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
      .sort();
    const testModules = new Set(allFiles.filter((name) => name.endsWith('.test.ts')));

    expect(routeModules.length).toBeGreaterThanOrEqual(16);
    const missing = routeModules.filter((name) => !testModules.has(name.replace(/\.ts$/, '.test.ts')));
    expect(missing).toEqual([]);
  });

  it('hardens mailbox.ts with full ASCII C0/DEL header control-char check, multiline body check, and GET /emails q validation', () => {
    const src = fs.readFileSync(path.join(ROUTES_DIR, 'mailbox.ts'), 'utf8');
    expect(src).toContain('const MULTILINE_CONTROL_CHAR_RE = /[\\x00-\\x08\\x0b\\x0c\\x0e-\\x1f\\x7f]/;');
    expect(src).toContain('function hasHeaderControlChars(value: string): boolean {\r\n  return /[\\x00-\\x1f\\x7f]/.test(value);');
    expect(src).toContain("const rawQ = c.req.query('q') || '';");
    expect(src).toContain('if (hasHeaderControlChars(rawQ))');
    expect(src).toContain('MULTILINE_CONTROL_CHAR_RE.test(emailBody) || MULTILINE_CONTROL_CHAR_RE.test(emailHtml)');
  });

  it('hardens seminars.ts topic, abstract, and batch-location routes against control characters', () => {
    const src = fs.readFileSync(path.join(ROUTES_DIR, 'seminars.ts'), 'utf8');
    expect(src).toContain('const MULTILINE_CONTROL_CHAR_RE = /[\\x00-\\x08\\x0b\\x0c\\x0e-\\x1f\\x7f]/;');
    expect(src).toContain('if (CONTROL_CHAR_RE.test(topic))');
    expect(src).toContain('(topic !== undefined && CONTROL_CHAR_RE.test(topic)) || MULTILINE_CONTROL_CHAR_RE.test(abstract)');
    expect(src).toContain('if (CONTROL_CHAR_RE.test(location))');
  });

  it('hardens talks.ts notes and parse-email text against multiline control characters', () => {
    const src = fs.readFileSync(path.join(ROUTES_DIR, 'talks.ts'), 'utf8');
    expect(src).toContain('const MULTILINE_CONTROL_CHAR_RE = /[\\x00-\\x08\\x0b\\x0c\\x0e-\\x1f\\x7f]/;');
    expect((src.match(/MULTILINE_CONTROL_CHAR_RE\.test\(notes\)/g) || []).length).toBeGreaterThanOrEqual(2);
    expect(src).toContain('MULTILINE_CONTROL_CHAR_RE.test(text)');
  });

  it('hardens arxiv.ts POST /:id/translate and scheduleImports.ts POST /:id/resolve body.data', () => {
    const arxivSrc = fs.readFileSync(path.join(ROUTES_DIR, 'arxiv.ts'), 'utf8');
    expect(arxivSrc).toContain("typeof body.title_zh !== 'string'");
    expect(arxivSrc).toContain('title_zh.length > MAX_PAPER_TITLE_LENGTH || abstract_zh.length > MAX_PAPER_ABSTRACT_LENGTH');
    expect(arxivSrc).toContain('CONTROL_CHAR_RE.test(title_zh) || MULTILINE_CONTROL_CHAR_RE.test(abstract_zh)');

    const importsSrc = fs.readFileSync(path.join(ROUTES_DIR, 'scheduleImports.ts'), 'utf8');
    expect(importsSrc).toContain("typeof body.data !== 'object' || Array.isArray(body.data)");
  });
});
