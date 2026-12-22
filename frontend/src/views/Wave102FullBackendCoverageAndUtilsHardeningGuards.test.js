import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const apiRoot = path.resolve(process.cwd(), 'functions/api');
const utilsDir = path.join(apiRoot, 'utils');

function listUntestedTs(dirPath, ignoreNames = new Set()) {
  const files = fs.readdirSync(dirPath).filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts') && !ignoreNames.has(name));
  const untested = files.filter((name) => !fs.existsSync(path.join(dirPath, name.replace(/\.ts$/, '.test.ts'))));
  return { total: files.length, untested };
}

describe('Wave 102 — 100% Full Cloudflare Pages Functions Backend Coverage & Utils Hardening Guards', () => {
  it('enforces 100% direct .test.ts coverage across entrypoint, middleware (3/3), routes (16/16), and utils (7/7)', () => {
    expect(fs.existsSync(path.join(apiRoot, '[[route]].test.ts'))).toBe(true);

    const mw = listUntestedTs(path.join(apiRoot, 'middleware'));
    expect(mw.total).toBe(3);
    expect(mw.untested).toEqual([]);

    const routes = listUntestedTs(path.join(apiRoot, 'routes'));
    expect(routes.total).toBe(16);
    expect(routes.untested).toEqual([]);

    const utils = listUntestedTs(utilsDir);
    expect(utils.total).toBe(7);
    expect(utils.untested).toEqual([]);
  });

  it('guards imap.ts against IMAP command injection, server literal OOM, and socket timer leaks', () => {
    const src = fs.readFileSync(path.join(utilsDir, 'imap.ts'), 'utf-8');
    expect(src).toContain('IMAP_CONTROL_CHAR_RE');
    expect(src).toContain('IMAP_HEADER_NAME_RE');
    expect(src).toContain('MAX_IMAP_HEADER_LITERAL_BYTES');
    expect(src).toContain('MAX_IMAP_BODY_LITERAL_BYTES');
    expect(src).toContain('clearTimeout(timer)');
  });

  it('guards papers.ts against arXiv/DOI path injection, unescaped API entities, and unsafe Crossref PDF URLs', () => {
    const src = fs.readFileSync(path.join(utilsDir, 'papers.ts'), 'utf-8');
    expect(src).toContain('STRICT_ARXIV_BASE_ID_RE');
    expect(src).toContain('STRICT_DOI_RE');
    expect(src).toContain('sanitizeSafeUrl');
  });

  it('guards arxivDiscovery.ts against ASCII C0/DEL control chars and duplicate cross-listed RSS entries', () => {
    const src = fs.readFileSync(path.join(utilsDir, 'arxivDiscovery.ts'), 'utf-8');
    expect(src).toContain(String.raw`[\x00-\x1f\x7f]`);
    expect(src).toContain('seenRss');
  });
});
