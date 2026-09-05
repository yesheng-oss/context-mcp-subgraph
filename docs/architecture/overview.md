# Architecture overview

```mermaid
flowchart TB
  A[Trusted MCP client] --> T[stdio or Streamable HTTP]
  T --> S[Node.js tool dispatcher]
  S <--> R[Per-server session state]
  S <--> D[JSON memory store]
  S --> B[Bounded Python subprocess bridge]
  B <--> F[Selected project source]
  B <--> C[codegraph-cache]
  S <--> G[Guarded files, Git, and plans]
```

The Node.js process owns MCP transport, schemas, session state, persistent memory, path checks, and error conversion. `context-mcp` uses stdio. `context-mcp-http` uses Streamable HTTP and OAuth/Bearer authentication.

Graph requests cross a bounded subprocess bridge to the Python dispatcher. Python parses supported languages with tree-sitter where available and fallbacks where implemented, then stores graph artifacts under the selected project's `codegraph-cache/` directory.

Memory lives under `CONTEXT_MCP_DIR`, defaulting to `~/.context-mcp`. It is shared local state designed for one trusted user.

## Root and session model

Each server instance holds its own active session state. A trusted client calls `context` with `action: "resume"` and an absolute `rootPath`; this selects the current root. A later trusted call can select another root.

The root guard covers file and Git tools and graph/plan paths that write into a project. It resolves paths and rejects escape attempts, including escaping symlinks. This prevents accidental access outside the chosen project; it does not provide tenant isolation.

For isolation between users, run separate processes or containers and mount only each user's project and data directory. Authentication controls HTTP access; filesystem and container boundaries control what each instance can reach.

## Compatibility

| Component | Baseline | Required for |
|---|---:|---|
| Node.js | 18+ | CLI, transports, memory |
| Python | 3.11+ | Graph build and queries |
| uv | compatible current release | Python environment and graph bridge |
| tree-sitter extras | `uv sync --extra treesitter` | Rich AST parsing |
| MCP stdio client | SDK-compatible | Local integration |
| Streamable HTTP client | OAuth/Bearer-capable | HTTP integration |

Optional Node dependencies provide keychain and WebSocket-related integration. `npm ci --omit=optional` is the core development baseline.
