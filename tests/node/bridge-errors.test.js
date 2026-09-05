import test from 'node:test';
import assert from 'node:assert/strict';
import { callPython } from '../../src/tools/codegraph.js';

const run = (script, options = {}) => callPython('fixture', {}, {
  command: process.execPath, commandArgs: ['-e', script], ...options,
});
test('bridge timeout has a stable recoverable code', async () => {
  await assert.rejects(run('setInterval(()=>{},1000)', { timeoutMs: 50 }), { code: 'GRAPH_TIMEOUT' });
});
test('malformed and empty bridge output are protocol errors', async () => {
  for (const script of ['console.log("not-json")', 'process.exit(0)', 'console.log("null")']) {
    await assert.rejects(run(script), { code: 'GRAPH_PROTOCOL_ERROR' });
  }
});
test('Python failure details do not leak raw stderr', async () => {
  await assert.rejects(run('console.error("private-secret");process.exit(2)'), e => {
    assert.equal(e.code, 'GRAPH_PROCESS_FAILED');
    assert.ok(!e.message.includes('private-secret'));
    return true;
  });
});
test('bridge preserves structured cache errors from the dispatcher', async () => {
  await assert.rejects(run('console.log(JSON.stringify({error:{code:"GRAPH_CACHE_CORRUPT",message:"Corrupt graph",recovery:"Rebuild"}}));process.exitCode=1'), { code: 'GRAPH_CACHE_CORRUPT' });
});
