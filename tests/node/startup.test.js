import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('--data-dir overrides environment before any store module is loaded', async t => {
  const base = mkdtempSync(join(tmpdir(), 'startup-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const wrong = join(base, 'wrong'); const correct = join(base, 'correct');
  const client = new Client({ name: 'startup-test', version: '1' });
  const transport = new StdioClientTransport({ command: process.execPath,
    args: [resolve('src/index.js'), '--data-dir', correct],
    env: { ...process.env, CONTEXT_MCP_DIR: wrong }, stderr: 'pipe' });
  try {
    await client.connect(transport);
    const result = await client.callTool({ name: 'context', arguments: { action: 'save', project: 'startup', content: 'durable decision' } });
    assert.ok(!result.isError);
    // A successful save must already be durable, before terminating the child.
    assert.ok(existsSync(join(correct, 'projects', 'startup', 'context.json')));
    assert.equal(existsSync(wrong), false);
  } finally { await client.close(); }
});
