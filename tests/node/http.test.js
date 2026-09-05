import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { randomBytes } from 'node:crypto';

test('HTTP respects injected auth, data directory, and redacts logs', { timeout: 15000 }, async () => {
  const base = mkdtempSync(join(tmpdir(), 'http-test-'));
  const probe = createServer(); probe.listen(0, '127.0.0.1'); await once(probe, 'listening');
  const port = probe.address().port; await new Promise(r => probe.close(r));
  const secret = randomBytes(32).toString('hex');
  const child = spawn(process.execPath, [resolve('src/http.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', join(base, 'data')], {
    env: { ...process.env, CONTEXT_MCP_DIR: join(base, 'wrong'), CONTEXT_MCP_CLIENT_SECRET: secret }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  });
  let logs = ''; child.stdout.on('data', d => logs += d); child.stderr.on('data', d => logs += d);
  const url = `http://127.0.0.1:${port}`;
  try {
    let ready = false;
    for (let n = 0; n < 100; n++) {
      try { ready = (await fetch(url + '/health')).ok; } catch { /* starting */ }
      if (ready) break; await delay(50);
    }
    assert.ok(ready, 'HTTP server did not start');
    assert.equal((await fetch(url + '/mcp', { method: 'POST', body: '{}' })).status, 401);
    assert.equal((await fetch(url + '/mcp', { method: 'POST', headers: { authorization: 'Bearer invalid' }, body: '{}' })).status, 401);
    const tokenResponse = await fetch(url + '/oauth/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ grant_type: 'client_credentials', client_id: 'context-mcp', client_secret: secret }) });
    assert.equal(tokenResponse.status, 200);
    assert.ok((await tokenResponse.json()).access_token);
    assert.equal(existsSync(join(base, 'wrong')), false);
    assert.ok(!logs.includes(secret.slice(0, 8)), 'secret prefix must not appear in logs');
  } finally {
    const closed = once(child, 'close'); child.kill(); await closed;
    rmSync(base, { recursive: true, force: true });
  }
});
