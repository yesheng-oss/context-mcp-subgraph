# Context MCP

面向 MCP 客户端的持久化项目记忆与源码知识图谱。Node.js 服务提供记忆、搜索、计划、图谱，以及可选的项目范围文件和 Git 工具；Python 组件负责构建与查询图谱。

版本：**1.3.1** · [English](README.md) · [快速开始](docs/getting-started/quickstart.md) · [工具参考](docs/reference/tools.md) · [架构](docs/architecture/overview.md) · [故障排查](docs/guides/troubleshooting.md)

## 可用性与安装

`@yesheng-oss/context-mcp-server` **目前尚未发布到 npm**。确认 registry 发布前，请勿从 npm 安装该包。

v1.3.1 计划附带 `yesheng-oss-context-mcp-server-1.3.1.tgz`。该 GitHub Release 资源实际存在后，可安装固定版本：

```bash
npm install -g https://github.com/yesheng-oss/context-mcp-subgraph/releases/download/v1.3.1/yesheng-oss-context-mcp-server-1.3.1.tgz
context-mcp --version
```

需要 Node.js 18+。图谱功能还需要 Python 3.11+ 和 [uv](https://docs.astral.sh/uv/)。源码开发环境：

```bash
npm ci --omit=optional
uv sync --group dev --extra treesitter
ctx doctor --json --path . --require-graph
npm test
uv run pytest
```

## 首次调用

MCP 工具名是 `context`，操作由 `action` 参数指定：

```json
{"action":"resume","project":"my-app","rootPath":"/absolute/path/to/my-app"}
```

```json
{"action":"save","project":"my-app","title":"API 决策","content":"使用游标分页。","type":"note","tags":["api"]}
```

```json
{"action":"get","project":"my-app","limit":10}
```

先调用 `codegraph_build` 生成 `codegraph-cache/graph.json`，再用 `codegraph_query`、`codegraph_context` 等工具查询。完整接口见[工具参考](docs/reference/tools.md)。

## 安全边界

stdio 服务面向本机 MCP 客户端。HTTP 传输支持 OAuth/Bearer 鉴权，但持久化存储是**受信任的单用户存储**，并非多租户服务。受信任客户端通过 `context` 的 `resume`（或 `save`）操作及 `rootPath` 选择当前项目根目录。

文件、Git、图谱和计划文件写入均受该根目录限制。不同用户或信任域应使用独立容器、独立数据卷和项目挂载。将 HTTP 暴露到 localhost 以外时，应配置反向代理 TLS 与网络访问控制。详见 [SECURITY.md](SECURITY.md)。

```mermaid
flowchart LR
  C[MCP 客户端] -->|stdio 或 Streamable HTTP| N[Node.js MCP 服务]
  N --> M[JSON 项目记忆]
  N --> G[Python 图谱桥接]
  G --> K[codegraph-cache]
  N --> P[受根目录保护的文件与 Git]
```

指定 token budget 时，图谱会返回有界、排序后的上下文。实际效果取决于项目和任务，本文不作未经测量的 token 节省承诺。

计划中的 v1.3.1 镜像名是 `ghcr.io/yesheng-oss/context-mcp-subgraph:1.3.1`；在发布流程实际发布并验证前，请视为不可用。贡献、安全报告和版本记录分别见 [CONTRIBUTING.md](CONTRIBUTING.md)、[SECURITY.md](SECURITY.md) 和 [CHANGELOG.md](CHANGELOG.md)。来源说明见 [NOTICE.md](NOTICE.md)。
