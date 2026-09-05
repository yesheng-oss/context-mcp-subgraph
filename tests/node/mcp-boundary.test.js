import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

const base = mkdtempSync(join(tmpdir(), 'mcp-boundary-'));
process.env.CONTEXT_MCP_DIR = join(base, 'data');
const { createServer } = await import('../../src/server.js');
const { flushToDisk } = await import('../../src/db.js');
test.after(() => { flushToDisk(); rmSync(base, { recursive: true, force: true }); });

async function session(t) {
  const client = new Client({ name: 'boundary-test', version: '1' });
  const server = createServer({ enableFileTools: true, enableGitTools: false });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(b); await client.connect(a);
  t.after(async () => { await client.close(); await server.close(); });
  return async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    return { ...JSON.parse(result.content[0].text), isError: result.isError };
  };
}
test('two sessions retain separate project roots and reject cross-root writes', async t => {
  const a = join(base, 'a'); const b = join(base, 'b'); mkdirSync(a); mkdirSync(b);
  const one = await session(t); const two = await session(t);
  await Promise.all([one('context', { action: 'resume', project: 'one', rootPath: a }), two('context', { action: 'resume', project: 'two', rootPath: b })]);
  const denied = await one('write_file', { path: join(b, 'bad'), content: 'bad' });
  assert.equal(denied.error.code, 'PATH_OUTSIDE_ROOT');
  assert.equal(denied.isError, true); assert.equal(existsSync(join(b, 'bad')), false);
  const written = await two('write_file', { path: 'ok.txt', content: 'ok' });
  assert.equal(written.isError, undefined); assert.ok(existsSync(join(b, 'ok.txt')));
});
test('HTTP-capable session cannot use graph or plan file access before resume', async t => {
  const call = await session(t);
  for (const [name, args] of [
    ['codegraph_context', { path: base, question: 'x' }],
    ['plan', { action: 'save', name: 'outside', content: 'x', planDir: base }],
  ]) {
    const result = await call(name, args);
    assert.equal(result.error.code, 'ROOT_NOT_CONFIGURED');
  }
  assert.equal(existsSync(join(base, 'outside.md')), false);
});
test('disabled tools return a structured actionable tool error', async t => {
  const call = await session(t);
  const result = await call('git_status', {});
  assert.equal(result.error.code, 'TOOL_DISABLED');
});
