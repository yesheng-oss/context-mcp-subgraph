import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

function doctor(...args) {
  return spawnSync(process.execPath, [resolve('src/cli.js'), 'doctor', ...args], { encoding: 'utf8', timeout: 5000, env: { ...process.env, CONTEXT_MCP_DIR: resolve('.test-data') } });
}
test('doctor rejects missing, duplicate and unknown flags before probing a path', () => {
  for (const args of [['--path', '--json'], ['--wat'], ['--path', '.', '--path', '.']]) {
    const result = doctor(...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /usage: ctx doctor/);
  }
});
