import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const image = process.argv[2]; assert.ok(image, 'Pass a built container image');
const name = 'context-smoke-' + randomBytes(6).toString('hex');
const secret = randomBytes(32).toString('hex');
function docker(args) {
  const r = spawnSync('docker', args, { encoding: 'utf8', timeout: 180000 });
  assert.equal(r.status, 0, r.stderr); return r.stdout.trim();
}
try {
  docker(['run', '-d', '--name', name, '-p', '127.0.0.1::3100', '-e', `CONTEXT_MCP_CLIENT_SECRET=${secret}`, image]);
  const address = docker(['port', name, '3100/tcp']);
  const url = `http://${address}`;
  async function session(action) {
    let ready = false;
    for (let i = 0; i < 100; i++) { try { ready = (await fetch(url + '/health')).ok; } catch {} if (ready) break; await delay(100); }
    assert.ok(ready, 'Container health timeout');
    assert.equal((await fetch(url + '/mcp', { method: 'POST', body: '{}' })).status, 401);
    const token = await fetch(url + '/oauth/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ grant_type: 'client_credentials', client_id: 'context-mcp', client_secret: secret }) });
    assert.ok(token.ok); const { access_token } = await token.json();
    const client = new Client({ name: 'container-smoke', version: '1' });
    try {
      await client.connect(new StreamableHTTPClientTransport(new URL(url + '/mcp'), { requestInit: { headers: { Authorization: `Bearer ${access_token}` } } }));
      await action(async (name, args) => {
        const r = await client.callTool({ name, arguments: args }); assert.ok(!r.isError, r.content[0]?.text); return JSON.parse(r.content[0].text);
      });
    } finally { await client.close(); }
  }
  let savedId;
  await session(async call => {
    await call('context', { action: 'resume', project: 'container', rootPath: '/workspace' });
    await call('write_file', { path: '/workspace/app.py', content: 'def greet():\n    return "hello"\n' });
    const built = await call('codegraph_build', { path: '/workspace', cluster: false }); assert.ok(built.success && built.nodes > 0);
    savedId = (await call('context', { action: 'save', project: 'container', content: 'Container restart preserves memory.' })).id;
  });
  docker(['restart', name]);
  await session(async call => {
    const restored = await call('context', { action: 'get', id: savedId });
    assert.ok(restored.entries.some(e => e.content === 'Container restart preserves memory.'));
  });
  assert.ok(!docker(['logs', name]).includes(secret.slice(0, 8)));
  console.log('Container authentication, graph build, and restart persistence passed.');
} finally { spawnSync('docker', ['rm', '-f', name], { stdio: 'ignore' }); }
