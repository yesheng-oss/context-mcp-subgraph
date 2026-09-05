# Troubleshooting

Start with `ctx doctor --json --path /absolute/path/to/project`. Add `--require-graph` when graph support is mandatory. Required failures produce a nonzero exit and include suggested fixes.

## Missing or corrupt graph

A missing graph is a warning unless required. Install dependencies with `uv sync --group dev --extra treesitter`, reconnect the server, and call `codegraph_build`. A corrupt graph is always a failure; after confirming the target, remove or move only its generated `codegraph-cache/graph.json` and rebuild.

## Graph runtime errors

- `GRAPH_RUNTIME_MISSING`: install uv and Python 3.11+, then run `ctx install --initial` or sync the checkout.
- `GRAPH_TIMEOUT`: retry on a smaller project and run `ctx doctor`.
- `GRAPH_PROCESS_FAILED`: inspect the project input and Python environment.
- `GRAPH_PROTOCOL_ERROR`: reinstall matching Node and Python artifacts.

## Root errors

For “No project root configured” or path-denied errors, call `context` with `action: "resume"`, a project, and absolute `rootPath`. File, Git, graph, and plan writes must remain within it. Escaping symlinks are rejected.

## Install returns 404

The scoped npm package is unpublished. The GitHub tarball command works only after v1.3.1 and `yesheng-oss-context-mcp-server-1.3.1.tgz` are published. Until then, use a source checkout.

## HTTP authentication fails

Confirm the client sends `Authorization: Bearer <token>` to `/mcp`, completes the supported OAuth flow, and retains the MCP session ID. Check matching client credentials and callback configuration. Use TLS and network controls beyond localhost.

## Data appears under the wrong project

The trusted client chooses the project and root during resume/save. Confirm both before writing. Use separate processes or containers and separate `CONTEXT_MCP_DIR` mounts for different users or trust domains; the store is not multi-tenant.
