import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { guardPath } from '../../src/guard.js';

function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'guard-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'root'); const outside = join(base, 'outside');
  mkdirSync(root); mkdirSync(outside);
  return { base, root, outside };
}
test('rejects writes to nonexistent descendants of an escaping symlink', t => {
  const { root, outside } = fixture(t);
  symlinkSync(outside, join(root, 'escape'), process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => guardPath(join(root, 'escape', 'new', 'secret.txt'), root), { code: 'PATH_OUTSIDE_ROOT' });
});
test('resolves new relative paths against the configured project', t => {
  const { root } = fixture(t);
  assert.equal(guardPath('new/file.txt', root), join(root, 'new', 'file.txt'));
});
test('rejects sibling prefixes and missing roots with stable codes', t => {
  const { root, base } = fixture(t);
  assert.throws(() => guardPath(join(base, 'root-other', 'file'), root), { code: 'PATH_OUTSIDE_ROOT' });
  assert.throws(() => guardPath(root, null), { code: 'ROOT_NOT_CONFIGURED' });
});
