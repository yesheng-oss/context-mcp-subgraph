import { resolve, sep, relative, isAbsolute, dirname, basename } from 'node:path';
import { realpathSync, lstatSync, statSync } from 'node:fs';
import { ToolError } from './errors.js';

// Follow symlinks to get the true path; fall back to resolve() if path doesn't exist yet.
function safeStat(p) {
  try { return realpathSync(p); } catch (error) {
    if (error.code !== 'ENOENT') throw new ToolError('PATH_UNRESOLVABLE', 'Cannot resolve the requested path.', 'Check directory permissions and symlink targets.');
    // A dangling symlink must never fall back to a lexical path.
    try {
      if (lstatSync(p).isSymbolicLink()) throw new ToolError('PATH_UNRESOLVABLE', 'A symlink target is missing.', 'Repair the symlink before retrying.');
    } catch (entryError) { if (entryError.code !== 'ENOENT') throw entryError; }
    const parent = dirname(p);
    if (parent === p) throw new ToolError('PATH_UNRESOLVABLE', 'Cannot resolve the filesystem root.', 'Use an accessible project directory.');
    return resolve(safeStat(parent), basename(p));
  }
}

/**
 * Resolves `inputPath` (following symlinks) and asserts it falls within `allowedRoot`.
 * Throws if no root is configured or if the path escapes the root.
 * Returns the resolved absolute path on success.
 */
export function guardPath(inputPath, allowedRoot) {
  if (!allowedRoot) {
    throw new ToolError('ROOT_NOT_CONFIGURED', 'Project root not configured.', 'Call context with action:"resume" and rootPath first.');
  }
  if (typeof inputPath !== 'string' || !inputPath || typeof allowedRoot !== 'string') {
    throw new ToolError('INVALID_PATH', 'A nonempty path is required.', 'Pass a path inside the configured project.');
  }
  let root;
  try {
    root = realpathSync(allowedRoot);
    if (!statSync(root).isDirectory()) throw new Error('not a directory');
  } catch {
    throw new ToolError('INVALID_ROOT', 'Project root must be an existing accessible directory.', 'Resume with an existing project directory.');
  }
  const resolved = safeStat(resolve(root, inputPath));
  const rel = relative(root, resolved);
  if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) {
    throw new ToolError('PATH_OUTSIDE_ROOT', 'Access denied: path is outside the project root.', 'Choose a path inside the configured project.');
  }
  return resolved;
}
