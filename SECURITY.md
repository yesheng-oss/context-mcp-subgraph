# Security policy

## Supported version

Security fixes target the current 1.3.x line. Older versions may be asked to upgrade before a report is investigated.

## Reporting

Do not open a public issue for a suspected vulnerability. Use GitHub's private vulnerability reporting for `yesheng-oss/context-mcp-subgraph` when enabled. If that channel is unavailable, contact the repository owner through a private channel listed on the owner's GitHub profile. Include affected version, reproduction, impact, and any suggested mitigation. Do not include real credentials or sensitive project data.

## Boundary

Context MCP assumes one trusted user and trusted MCP clients. OAuth/Bearer authentication controls access to the HTTP endpoint, but the shared persistent store is not designed for mutually untrusted tenants. The client can select the active project root with `context` action `resume` or `save`.

File, Git, graph, and plan-file operations are restricted to the selected root and reject resolved paths outside it. This guard limits accidental project escape; it is not an operating-system sandbox. Git tools can change local and remote state, and the runtime safety policy marks sensitive operations for confirmation.

For separate users or trust domains, run separate processes or containers, mount only the required project, and use separate `CONTEXT_MCP_DIR` volumes. Keep the default localhost binding where possible. For non-local HTTP, use TLS termination, firewall/network policy, secret rotation, and least-privilege filesystem mounts.

Never store production secrets in context entries. Protect `~/.context-mcp`, configuration, OAuth client secrets, bearer tokens, and generated graph artifacts according to the sensitivity of the source repository.
