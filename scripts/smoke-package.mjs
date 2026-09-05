import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const root = resolve('.');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npmCache = process.env.npm_config_cache || join(root, '.npm-cache');
const uvCache = process.env.UV_CACHE_DIR || join(root, '.uv-cache');
for (const key of Object.keys(process.env)) {
  if (['npm_config_cache', 'uv_cache_dir'].includes(key.toLowerCase())) delete process.env[key];
}
process.env.npm_config_cache = npmCache;
process.env.UV_CACHE_DIR = uvCache;
const temp = mkdtempSync(join(tmpdir(), 'context-package-'));
function run(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8', timeout: 300000, windowsHide: true, shell: process.platform === 'win32' && command.endsWith('.cmd') });
  assert.equal(result.status, 0, `${command} failed: ${result.stderr || result.error || result.stdout}`);
  return result.stdout;
}
async function connect(env, action) {
  const client = new Client({ name: 'package-smoke', version: '1' });
  const transport = new StdioClientTransport({ command: process.execPath,
    args: [join(temp, 'node_modules', ...pkg.name.split('/'), 'src/index.js'), '--data-dir', join(temp, 'store')],
    env, stderr: 'pipe', cwd: temp });
  try {
    await client.connect(transport);
    const tools = await client.listTools(); assert.ok(tools.tools.some(t => t.name === 'context'));
    await action(async (name, args) => {
      const response = await client.callTool({ name, arguments: args }, undefined, { timeout: 120000 });
      assert.ok(!response.isError, response.content[0]?.text);
      return JSON.parse(response.content[0].text);
    });
  } finally { await client.close(); }
}
try {
  // Windows accepts environment keys case-insensitively. Remove inherited cache
  // keys first so a user-level NPM_CONFIG_CACHE cannot override this smoke test.
  const packEnv = { ...process.env };
  const packed = JSON.parse(run(npmCommand, ['--cache', npmCache, 'pack', '--json', '--ignore-scripts', '--pack-destination', temp], root, packEnv))[0];
  assert.ok(packed.files.some(f => f.path === 'src/index.js'));
  assert.ok(!packed.files.some(f => /(__pycache__|\.pyc$|\.test\.js$)/.test(f.path)), 'Artifact includes development cache/tests');
  writeFileSync(join(temp, 'package.json'), '{"private":true}');
  run(npmCommand, ['--cache', npmCache, 'install', '--ignore-scripts', '--omit=optional', '--no-audit', '--no-fund', join(temp, packed.filename)], temp, packEnv);
  const memoryEnv = { ...process.env, PATH: '', Path: '', CONTEXT_MCP_DIR: join(temp, 'unused') };
  let savedId;
  await connect(memoryEnv, async call => {
    const saved = await call('context', { action: 'save', project: 'smoke', content: 'The installed package remembers this decision.' });
    assert.ok(saved.id);
    savedId = saved.id;
  });
  await connect(memoryEnv, async call => {
    const restored = await call('context', { action: 'get', id: savedId });
    assert.equal(restored.entries[0].content, 'The installed package remembers this decision.');
  });
  const installed = join(temp, 'node_modules', ...pkg.name.split('/'));
  run('uv', ['sync', '--project', installed, '--no-dev', '--extra', 'treesitter'], temp, packEnv);
  const fixture = join(temp, 'fixture'); mkdirSync(fixture);
  writeFileSync(join(fixture, 'app.py'), 'def greet(name):\n    return "hello " + name\n\ndef main():\n    return greet("world")\n');
  await connect({ ...process.env, UV_NO_SYNC: '1', UV_PROJECT_ENVIRONMENT: join(installed, '.venv') }, async call => {
    const built = await call('codegraph_build', { path: fixture, cluster: false });
    assert.ok(built.success); assert.ok(built.nodes > 0);
    const context = await call('codegraph_context', { path: fixture, question: 'greet', token_budget: 500 });
    assert.ok(context.nodes.length > 0); assert.ok(context.tokens_used <= 500);
  });
  console.log(`PASS ${pkg.name}@${pkg.version}: packed install, memory without Python/uv, restart persistence, graph build/query.`);
} finally { rmSync(temp, { recursive: true, force: true }); }
