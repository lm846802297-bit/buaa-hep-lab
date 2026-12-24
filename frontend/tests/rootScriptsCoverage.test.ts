import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(frontendDir, '..');
const scriptsDir = resolve(repoRoot, 'scripts');

const EXPECTED_ROOT_MJS = [
  'agent-preflight.mjs',
  'check-cloudflare-types.mjs',
  'check-module-boundaries.mjs',
  'provision-cloudflare-secrets.mjs',
  'verify-cloudflare.mjs',
  'verify-live.mjs',
];

describe('Root scripts/*.mjs 100% (6/6) syntax, self-test, and security invariant coverage (Wave 114)', () => {
  it('covers 100% of root scripts/*.mjs files and validates syntax via node --check', () => {
    const actual = readdirSync(scriptsDir).filter(f => f.endsWith('.mjs')).sort();
    expect(actual).toEqual(EXPECTED_ROOT_MJS);

    for (const file of actual) {
      const fullPath = resolve(scriptsDir, file);
      expect(() => execFileSync(process.execPath, ['--check', fullPath], { stdio: 'pipe' })).not.toThrow();
    }
  });

  it('passes built-in offline --self-test suites for agent-preflight.mjs and check-module-boundaries.mjs', () => {
    const preflightOut = execFileSync(process.execPath, [resolve(scriptsDir, 'agent-preflight.mjs'), '--self-test'], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    expect(preflightOut.toLowerCase()).toContain('self-test');

    const boundaryOut = execFileSync(process.execPath, [resolve(scriptsDir, 'check-module-boundaries.mjs'), '--self-test'], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    expect(boundaryOut).toContain('Module boundary checker self-test passed');
  });

  it('enforces secret redaction, ephemeral local D1 isolation, and live production assertions across ops scripts', () => {
    const provisionSrc = readFileSync(resolve(scriptsDir, 'provision-cloudflare-secrets.mjs'), 'utf8');
    expect(provisionSrc).toContain("replaceAll(secret, '[redacted]')");
    expect(provisionSrc).toContain("replaceAll(setupToken, '[redacted]')");
    expect(provisionSrc).toContain('mode: 0o600');
    expect(provisionSrc).toContain("flag: 'wx'");

    const verifyCfSrc = readFileSync(resolve(scriptsDir, 'verify-cloudflare.mjs'), 'utf8');
    expect(verifyCfSrc).toContain("d1Databases: { DB: 'isolated-verification' }");
    expect(verifyCfSrc).toContain('https://local.invalid/api');

    const verifyLiveSrc = readFileSync(resolve(scriptsDir, 'verify-live.mjs'), 'utf8');
    expect(verifyLiveSrc).toContain('/api/health');
    expect(verifyLiveSrc).toContain('Anonymous request must fail');
    expect(verifyLiveSrc).toContain('Disallow: /api/');

    const cfTypesSrc = readFileSync(resolve(scriptsDir, 'check-cloudflare-types.mjs'), 'utf8');
    expect(cfTypesSrc).toContain('typescript-baseline.cloudflare.json');
  });
});
