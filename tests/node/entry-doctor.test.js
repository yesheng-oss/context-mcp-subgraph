import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

test('ctx doctor runs without loading or creating the default memory store', t => {
  const base = mkdtempSync(join(tmpdir(), 'doctor-entry-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const store = join(base, 'store');
  const result = spawnSync(process.execPath, [resolve('src/entry.js'), 'doctor', '--json', '--path', base], {
    encoding: 'utf8', timeout: 5000, env: { ...process.env, CONTEXT_MCP_DIR: store },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(store), false);
  assert.equal(JSON.parse(result.stdout).projectPath, base);
});
