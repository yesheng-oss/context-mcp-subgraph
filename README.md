# Context MCP

Persistent project memory and a source-code knowledge graph for MCP clients. The Node.js server exposes memory, search, planning, graph, and optional project-scoped file and Git tools. The Python component builds and queries the graph.

Version: **1.3.1** · [中文](README.zh-CN.md) · [Quickstart](docs/getting-started/quickstart.md) · [Tools](docs/reference/tools.md) · [Architecture](docs/architecture/overview.md) · [Troubleshooting](docs/guides/troubleshooting.md)

## Availability and installation

`@yesheng-oss/context-mcp-server` is **not currently published to npm**. Do not install it from the registry until publication is confirmed.

The v1.3.1 release is planned to attach `yesheng-oss-context-mcp-server-1.3.1.tgz`. Once that asset exists, install the exact artifact:

```bash
npm install -g https://github.com/yesheng-oss/context-mcp-subgraph/releases/download/v1.3.1/yesheng-oss-context-mcp-server-1.3.1.tgz
context-mcp --version
```

Requirements: Node.js 18+. Graph features additionally require Python 3.11+ and [uv](https://docs.astral.sh/uv/). For a source checkout:

```bash
npm ci --omit=optional
uv sync --group dev --extra treesitter
ctx doctor --json --path . --require-graph
npm test
uv run pytest
```

## First MCP calls

The MCP tool is named `context`; operations are selected with its `action` argument:

```json
{"action":"resume","project":"my-app","rootPath":"/absolute/path/to/my-app"}
```

```json
{"action":"save","project":"my-app","title":"API decision","content":"Use cursor pagination.","type":"note","tags":["api"]}
```

```json
{"action":"get","project":"my-app","limit":10}
```

Use `codegraph_build` to create `codegraph-cache/graph.json`, then query it with `codegraph_query`, `codegraph_context`, or the other [graph tools](docs/reference/tools.md).

## Security model

The stdio server is intended for a local MCP client. The HTTP transport uses OAuth/Bearer authentication, but its persistent store is a **trusted single-user store**, not a multi-tenant service. The trusted client selects the current project root with `context` action `resume` (or `save`) and `rootPath`.

File, Git, graph, and plan file writes are guarded to that selected root. Run separate containers with separate data and project mounts when users or trust domains must be isolated. Read [SECURITY.md](SECURITY.md) before exposing HTTP beyond localhost.

## Architecture

```mermaid
flowchart LR
  C[MCP client] -->|stdio or Streamable HTTP| N[Node.js MCP server]
  N --> M[JSON project memory]
  N --> G[Python graph bridge]
  G --> A[tree-sitter / fallback parsers]
  A --> K[codegraph-cache]
  N --> P[Guarded project files and Git]
```

The graph returns bounded, ranked context when a token budget is supplied. Results depend on the project and workload; no general token-savings claim is made.

The planned v1.3.1 image is `ghcr.io/yesheng-oss/context-mcp-subgraph:1.3.1`. Treat it as unavailable until the GitHub release workflow publishes and verifies it.

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [CHANGELOG.md](CHANGELOG.md). This project derives from `context-mcp-server@1.3.0`; its npm metadata names `vibhasdutta/context-mcp` as repository and `vibhasdutta` as maintainer. See [NOTICE.md](NOTICE.md) for the precise provenance record.
