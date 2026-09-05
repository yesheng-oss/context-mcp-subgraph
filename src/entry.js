#!/usr/bin/env node
// Keep diagnostics independent from the memory store. Importing cli.js loads
// db.js for interactive commands, which must not happen for a read-only doctor.
const [, , command, ...args] = process.argv;

if ((command || '').toLowerCase() === 'doctor') {
  const known = new Set(['--json', '--path', '--require-graph']);
  const pathIndex = args.indexOf('--path');
  const invalid = args.find((value, index) => !known.has(value) && (value.startsWith('--') || args[index - 1] !== '--path'));
  if (invalid || (pathIndex !== -1 && (!args[pathIndex + 1] || args[pathIndex + 1].startsWith('--'))) || args.filter(value => value === '--path').length > 1) {
    console.error('usage: ctx doctor [--json] [--path <project>] [--require-graph]');
    process.exitCode = 1;
  } else {
    const { formatDoctor, runDoctor } = await import('./doctor.js');
    const result = runDoctor({
      projectPath: pathIndex === -1 ? process.cwd() : args[pathIndex + 1],
      requireGraph: args.includes('--require-graph'),
    });
    console.log(args.includes('--json') ? JSON.stringify(result, null, 2) : formatDoctor(result));
    process.exitCode = result.exitCode;
  }
} else {
  await import('./cli.js');
}
