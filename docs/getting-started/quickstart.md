# Quickstart

## Prerequisites

- Node.js 18+
- Python 3.11+ and `uv` for graph tools
- An MCP client that can launch a stdio command

## Install

The scoped package is not yet published to npm. After the v1.3.1 release asset becomes available:

```bash
npm install -g https://github.com/yesheng-oss/context-mcp-subgraph/releases/download/v1.3.1/yesheng-oss-context-mcp-server-1.3.1.tgz
```

For development from this checkout:

```bash
npm ci --omit=optional
uv sync --group dev --extra treesitter
ctx doctor --json --path . --require-graph
```

If no graph exists yet, omit `--require-graph` for an otherwise useful diagnostic, then build the graph from the MCP client.

## Configure a stdio client

```json
{
  "mcpServers": {
    "context": {"command": "context-mcp", "args": []}
  }
}
```

For a source checkout, set `command` to `node` and `args` to the absolute path of `src/index.js`.

## Establish the project boundary

Call the `context` tool first:

```json
{"action":"resume","project":"example-app","rootPath":"/absolute/path/to/example-app"}
```

`rootPath` selects the root used by guarded file, Git, graph, and plan file operations for this server session. The client is trusted to select it.

```json
{"action":"save","project":"example-app","title":"Quickstart","content":"Context MCP is configured.","type":"note","tags":["setup"]}
```

```json
{"action":"get","project":"example-app","tags":["setup"],"limit":10}
```

These call one MCP tool named `context`; `context.resume` and `context.save` are not MCP tool names.

## Build and query the graph

Call `codegraph_build` with `path` set to the project root. Then call `codegraph_query` with a natural-language `question`, or `codegraph_context` with a task-oriented question and `token_budget`. The cache is written below `codegraph-cache/`.

## Verify a checkout

```bash
npm test
uv run pytest
```

Continue with the [tool reference](../reference/tools.md), [architecture](../architecture/overview.md), or [troubleshooting guide](../guides/troubleshooting.md).
