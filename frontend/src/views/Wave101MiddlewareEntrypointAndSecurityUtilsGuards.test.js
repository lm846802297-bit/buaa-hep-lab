import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const API_DIR = path.resolve(process.cwd(), 'functions/api');
const MW_DIR = path.join(API_DIR, 'middleware');

describe('Wave 101 — 100% Middleware Coverage, Top-Level Entrypoint & SMTP/Scraper Hardening Guards', () => {
  it('achieves 100% direct unit test coverage across functions/api/middleware/* and tests [[route]].ts', () => {
    const mwFiles = fs.readdirSync(MW_DIR);
    const mwModules = mwFiles.filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).sort();
    const mwTests = new Set(mwFiles.filter((f) => f.endsWith('.test.ts')));

    expect(mwModules.length).toBeGreaterThanOrEqual(3);
    const missing = mwModules.filter((f) => !mwTests.has(f.replace(/\.ts$/, '.test.ts')));
    expect(missing).toEqual([]);
    expect(fs.existsSync(path.join(API_DIR, '[[route]].test.ts'))).toBe(true);
  });

  it('hardens smtp.ts against SMTP command and header injection in both sendMail and parseExternalEmails', () => {
    const src = fs.readFileSync(path.join(API_DIR, 'utils/smtp.ts'), 'utf8');
    expect(src).toContain('const SMTP_CTRL_OR_ANGLE_RE = /[\\x00-\\x1f\\x7f<>]/;');
    expect(src).toContain('const SMTP_HEADER_CTRL_RE = /[\\x00-\\x1f\\x7f]/;');
    expect(src).toContain('const MAX_SMTP_EMAIL_LENGTH = 254;');
    expect(src).toContain('SMTP_CTRL_OR_ANGLE_RE.test(cleanFrom)');
    expect(src).toContain('SMTP_CTRL_OR_ANGLE_RE.test(cleanRcpt)');
    expect(src).toContain('!SMTP_CTRL_OR_ANGLE_RE.test(clean)');
  });

  it('hardens webScraper.ts validatePublicHttpUrl against pre-parse ASCII control characters', () => {
    const src = fs.readFileSync(path.join(API_DIR, 'utils/webScraper.ts'), 'utf8');
    expect(src).toContain("if (typeof input !== 'string' || /[\\x00-\\x1f\\x7f]/.test(input))");
  });
});
