# MCP tool reference

Core and graph tools are registered by default. File tools are enabled in HTTP mode; Git tools require `CONTEXT_MCP_ACCESS_GIT=true` or `access_git: true`. Call `tool_registry` at runtime for side-effect metadata.

## Memory and coordination

| Tool | Main inputs | Effect |
|---|---|---|
| `context` | `action`: `resume`, `save`, `get`, `update`, `delete`, `list_projects` | Reads or changes memory; resume/save can register `rootPath` |
| `search` | mode, query or related-entry id, limit | Searches saved context |
| `plan` | `action`: `save`, `get`, `list`, `update`, `delete`; optional `planDir` | Stores plans and may write Markdown |
| `error_check` | `action`: `check` or `save` | Looks up or records solved errors |
| `tool_registry` | none | Lists tools and side effects |
| `safety_policy` | none | Lists operations requiring confirmation |

The server exposes one tool named `context`. Example: `{"action":"resume","project":"api","rootPath":"/srv/api"}`. Do not address `context.resume` as an MCP tool name.

## Code graph

| Tool | Purpose | Writes project files |
|---|---|---|
| `codegraph_build` | Parse a project and build its graph | `codegraph-cache/` |
| `codegraph_query` | Query by question and/or node | No |
| `codegraph_context` | Return relationship-aware bounded context | No |
| `codegraph_nodes` | List filtered, optionally budgeted nodes | No |
| `codegraph_arch` | Summarize modules and communities | No |
| `codegraph_affected` | Find nodes affected by a change | No |
| `codegraph_filter` | Filter nodes by properties | No |
| `codegraph_report` | Generate a report | `CODEGRAPH_REPORT.md` |
| `codegraph_html` | Export HTML or GraphML | `codegraph-cache/` |
| `get_symbol_detail` | Return one function or class | No |

Graph errors include `GRAPH_RUNTIME_MISSING`, `GRAPH_TIMEOUT`, `GRAPH_PROCESS_FAILED`, and `GRAPH_PROTOCOL_ERROR`. Follow the returned recovery text and run `ctx doctor`.

## File and Git tools

File tools: `create_dir`, `list_dir`, `read_file`, `write_file`, `patch_file`, `delete_file`.

Git tools: `git_status`, `git_diff`, `git_log`, `git_show`, `git_add`, `git_commit`, `git_push`, `git_pull`, `git_branch`, `git_stash`, `git_reset`.

Both groups operate within the current root. Establish it using `context` action `resume`. Mutations may require confirmation according to `safety_policy`.

## CLI diagnostics

```text
ctx doctor [--json] [--path <project>] [--require-graph]
```

This checks Node, Python, uv, project/data directories, and `codegraph-cache/graph.json`. Without `--require-graph`, unavailable optional graph prerequisites are warnings. With it, they are failures. A corrupt graph is always a failure. JSON output supports automation; required failures produce a nonzero exit.
