import { accessSync, constants, existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';

const TIMEOUT_MS = 2500;

function redact(value) {
  return String(value)
    .replace(/[^\\/\s]+@/g, '[REDACTED]@')
    .replace(/([?&](?:token|key|secret|password)=)[^&\s]+/gi, '$1[REDACTED]');
}

function check(id, status, message, fix) {
  return { id, status, message: redact(message), fix };
}

function defaultRunCommand({ command, args }) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    timeout: TIMEOUT_MS,
    windowsHide: true,
    shell: false,
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, error: result.error };
}

function runtimeCheck(id, command, args, required, runCommand) {
  const fix = id === 'node'
    ? 'Install Node.js 18 or newer and ensure node is on PATH.'
    : id === 'python'
      ? 'Install Python 3.11 or newer and ensure python is on PATH.'
      : 'Install uv from https://docs.astral.sh/uv/ and ensure uv is on PATH.';
  let result;
  try {
    result = runCommand({ command, args, timeoutMs: TIMEOUT_MS });
  } catch (error) {
    result = { error };
  }
  if (result?.error || result?.status !== 0) {
    return check(id, required ? 'fail' : 'warn', `${command} is unavailable or did not respond within ${TIMEOUT_MS}ms.`, fix);
  }
  const output = `${result.stdout || ''}\n${result.stderr || ''}`.trim();
  const pattern = id === 'node' ? /^v(\d+)\.(\d+)\.(\d+)\b/ : id === 'python' ? /^Python (\d+)\.(\d+)\.(\d+)\b/ : /^uv (\d+)\.(\d+)\.(\d+)\b/;
  const match = output.match(pattern);
  const compatible = match && (id === 'node' ? Number(match[1]) >= 18 : id === 'python' ? Number(match[1]) > 3 || (Number(match[1]) === 3 && Number(match[2]) >= 11) : true);
  if (!compatible) return check(id, required ? 'fail' : 'warn', `${id} version is unsupported or unrecognized.`, fix);
  return check(id, 'pass', `${id} runtime available (${match[1]}.${match[2]}.${match[3]}).`, `No action needed; verify with ${command} ${args.join(' ')}.`);
}

function writableDirectoryCheck(id, path, mustExist) {
  const fix = `Choose an existing writable directory and pass it with ${id === 'project-dir' ? '--path' : 'CONTEXT_MCP_DIR'}.`;
  try {
    if (!existsSync(path)) {
      if (mustExist) return check(id, 'fail', `Directory does not exist: ${path}`, fix);
      let ancestor = dirname(path);
      while (!existsSync(ancestor) && dirname(ancestor) !== ancestor) ancestor = dirname(ancestor);
      if (!statSync(ancestor).isDirectory()) throw new Error('parent is not a directory');
      accessSync(ancestor, constants.W_OK);
      return check(id, 'pass', `Data directory can be created under writable parent: ${path}`, fix);
    }
    if (!statSync(path).isDirectory()) return check(id, 'fail', `Path is not a directory: ${path}`, fix);
    accessSync(path, constants.R_OK | constants.W_OK);
    return check(id, 'pass', `Directory is readable and writable: ${path}`, 'No action needed; keep this directory writable.');
  } catch (error) {
    return check(id, 'fail', `Directory is not readable and writable: ${path} (${error.code || error.message})`, fix);
  }
}

function graphCheck(projectPath, requireGraph) {
  const graphPath = join(projectPath, 'codegraph-cache', 'graph.json');
  const fix = `Run the codegraph_build tool for ${redact(projectPath)} to rebuild codegraph-cache/graph.json.`;
  if (!existsSync(graphPath)) {
    return check('graph', requireGraph ? 'fail' : 'warn', `No graph found at ${graphPath}.`, fix);
  }
  try {
    const graph = JSON.parse(readFileSync(graphPath, 'utf8'));
    if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) throw new Error('nodes and edges arrays are required');
    if (![...graph.nodes, ...graph.edges].every(item => item && typeof item === 'object' && !Array.isArray(item))) throw new Error('invalid graph members');
    return check('graph', 'pass', `Graph is valid (${graph.nodes.length} nodes, ${graph.edges.length} edges).`, 'No action needed; rebuild after significant source changes.');
  } catch (error) {
    return check('graph', 'fail', 'Graph is corrupt or unreadable.', 'Back up and remove codegraph-cache/graph.json, then run codegraph_build.');
  }
}

export function runDoctor({
  projectPath = process.cwd(),
  dataDir = process.env.CONTEXT_MCP_DIR || join(homedir(), '.context-mcp'),
  requireGraph = false,
  runCommand = defaultRunCommand,
} = {}) {
  const project = resolve(projectPath);
  const data = resolve(dataDir);
  const checks = [
    runtimeCheck('node', process.execPath, ['--version'], true, runCommand),
    runtimeCheck('python', 'python', ['--version'], requireGraph, runCommand),
    runtimeCheck('uv', 'uv', ['--version'], requireGraph, runCommand),
    writableDirectoryCheck('project-dir', project, true),
    writableDirectoryCheck('data-dir', data, false),
    graphCheck(project, requireGraph),
  ];
  const safeProject = redact(project);
  const safeData = redact(data);
  const failures = checks.filter(item => item.status === 'fail').length;
  return { ok: failures === 0, exitCode: failures ? 1 : 0, projectPath: safeProject, dataDir: safeData, checks };
}

export function formatDoctor(result) {
  const symbol = { pass: 'PASS', warn: 'WARN', fail: 'FAIL' };
  const lines = [`Context MCP doctor`, `Project: ${result.projectPath}`, `Data: ${result.dataDir}`, ''];
  for (const item of result.checks) {
    lines.push(`[${symbol[item.status]}] ${item.id}: ${item.message}`);
    if (item.status !== 'pass') lines.push(`  Fix: ${item.fix}`);
  }
  lines.push('', result.ok ? 'Diagnostics completed without required failures.' : 'Diagnostics found required failures.');
  return lines.join('\n');
}
