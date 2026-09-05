import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runDoctor, formatDoctor } from './doctor.js';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'context-doctor-'));
  const project = join(root, 'project');
  const dataDir = join(root, 'data');
  mkdirSync(join(project, 'codegraph-cache'), { recursive: true });
  mkdirSync(dataDir);
  return { root, project, dataDir };
}

const healthyRuntime = ({ command }) => ({
  status: 0,
  stdout: command === process.execPath ? 'v24.1.0\n' : command === 'python' ? 'Python 3.12.0\n' : 'uv 0.8.0\n',
  stderr: '',
});

test('rejects incompatible versions and never prints arbitrary runtime output', () => {
  const { project, dataDir } = fixture();
  for (const output of ['v17.9.0', 'Authorization: Bearer private-secret', 'v24.1.0 token=private-secret']) {
    const result = runDoctor({ projectPath: project, dataDir, runCommand: ({ command }) =>
      command === process.execPath ? { status: 0, stdout: output } : healthyRuntime({ command }) });
    if (!output.startsWith('v24')) assert.equal(result.checks[0].status, 'fail');
    assert.ok(!JSON.stringify(result).includes('private-secret'));
  }
  const result = runDoctor({ projectPath: project, dataDir, requireGraph: true, runCommand: ({ command }) =>
    command === 'python' ? { status: 0, stderr: 'Python 3.10.9' } : healthyRuntime({ command }) });
  assert.equal(result.checks.find(c => c.id === 'python').status, 'fail');
});

test('validates graph members and accepts nested creatable data directories', () => {
  const { project, root } = fixture();
  writeFileSync(join(project, 'codegraph-cache', 'graph.json'), '{"nodes":[null],"edges":[]}');
  const result = runDoctor({ projectPath: project, dataDir: join(root, 'nested', 'new'), runCommand: healthyRuntime });
  assert.equal(result.checks.find(c => c.id === 'graph').status, 'fail');
  assert.equal(result.checks.find(c => c.id === 'data-dir').status, 'pass');
});

test('reports a healthy project and valid graph', () => {
  const { project, dataDir } = fixture();
  writeFileSync(join(project, 'codegraph-cache', 'graph.json'), JSON.stringify({ nodes: [], edges: [] }));

  const result = runDoctor({ projectPath: project, dataDir, runCommand: healthyRuntime });

  assert.equal(result.ok, true);
  assert.equal(result.exitCode, 0);
  assert.ok(result.checks.every(check => check.status === 'pass'));
});

test('missing optional graph runtime warns and exits zero', () => {
  const { project, dataDir } = fixture();
  const runCommand = ({ command }) => command === process.execPath
    ? healthyRuntime({ command })
    : { status: null, error: new Error(`${command} unavailable`) };

  const result = runDoctor({ projectPath: project, dataDir, runCommand });

  assert.equal(result.exitCode, 0);
  assert.ok(result.checks.some(check => check.id === 'python' && check.status === 'warn'));
  assert.ok(result.checks.some(check => check.id === 'uv' && check.status === 'warn'));
  assert.ok(result.checks.every(check => check.fix));
});

test('requireGraph makes an absent graph runtime fail', () => {
  const { project, dataDir } = fixture();
  const runCommand = ({ command }) => command === process.execPath
    ? healthyRuntime({ command })
    : { status: null, error: new Error('not found') };

  const result = runDoctor({ projectPath: project, dataDir, requireGraph: true, runCommand });

  assert.equal(result.exitCode, 1);
  assert.ok(result.checks.some(check => check.id === 'python' && check.status === 'fail'));
  assert.ok(result.checks.some(check => check.id === 'graph' && check.status === 'fail'));
});

test('corrupt graph is a required failure with a rebuild fix', () => {
  const { project, dataDir } = fixture();
  writeFileSync(join(project, 'codegraph-cache', 'graph.json'), '{broken');

  const result = runDoctor({ projectPath: project, dataDir, runCommand: healthyRuntime });
  const graph = result.checks.find(check => check.id === 'graph');

  assert.equal(result.exitCode, 1);
  assert.equal(graph.status, 'fail');
  assert.match(graph.fix, /codegraph_build/);
});

test('invalid project directory fails without creating it', () => {
  const { root, dataDir } = fixture();
  const missing = join(root, 'missing');

  const result = runDoctor({ projectPath: missing, dataDir, runCommand: healthyRuntime });

  assert.equal(result.exitCode, 1);
  assert.equal(result.checks.find(check => check.id === 'project-dir').status, 'fail');
});

test('formatted and JSON reports redact credentials embedded in paths', () => {
  const { root, dataDir } = fixture();
  const project = join(root, 'https___alice_super-secret@example.test', 'project');
  mkdirSync(project, { recursive: true });

  const result = runDoctor({ projectPath: project, dataDir, runCommand: healthyRuntime });
  const output = formatDoctor(result);

  assert.doesNotMatch(output, /super-secret/);
  assert.doesNotMatch(JSON.stringify(result), /super-secret/);
  assert.match(output, /\[REDACTED\]/);
});
