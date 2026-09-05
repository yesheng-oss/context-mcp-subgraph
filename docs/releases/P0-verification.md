# P0 verification record

Date: 2026-09-05  
Target: `@yesheng-oss/context-mcp-server` 1.3.1

## Verified locally

- `npm test`: 24 Node tests passed.
- `.venv/Scripts/python.exe -m pytest -q`: 14 Python tests passed.
- `npm run check`: all shipped JavaScript passed syntax checks.
- `npm pack --dry-run --json --ignore-scripts --cache .npm-cache`: package manifest was generated and excluded Python bytecode and JavaScript test files.
- A direct `npm pack` invocation produced the scoped tarball name `yesheng-oss-context-mcp-server-1.3.1.tgz`.

Coverage includes root escape attempts through a symlink, Node/Python bridge timeout and malformed output, corrupt graph cache handling, MCP session root isolation, HTTP invalid-token rejection, startup data-directory precedence, doctor output redaction, doctor operation without initializing memory storage, and scanner file-symlink exclusion.

## Not locally verified

- `uv build` could not resolve `hatchling` because this execution environment blocks outbound access to PyPI.
- `npm run smoke:package` cannot run here because the sandbox rejects its child npm process's user-level cache access. Its package manifest preflight passes; the complete tarball-install smoke test is required by the CI matrix.
- Docker Desktop's daemon is unavailable locally, so the image build and restart-persistence smoke test are required by CI.
- No npm publication, GHCR image publication, git tag, or GitHub Release has been performed. The release workflow publishes only after a matching version tag passes CI; npm publication also requires the `NPM_TOKEN` repository secret.

## Release gate

The tag name must equal both package versions. The release workflow runs the reusable CI suite, builds the npm and Python artifacts, records SHA-256, publishes GHCR, conditionally publishes npm, and attaches the artifacts to the GitHub Release.
