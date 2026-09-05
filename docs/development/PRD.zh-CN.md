# Context MCP Subgraph 产品升级 PRD

版本：v1.0（供评审）  
日期：2026-09-05  
目标仓库：https://github.com/yesheng-oss/context-mcp-subgraph  
调研基线：main / `7f61932a96fc831b9bb27ab7ed6730b664bdab9b`

## 1. 产品方向

将 Context MCP Subgraph 建设为 **面向 AI 编程助手的可解释代码上下文引擎**：在指定 Token 预算内，找到与任务相关的代码关系，并把项目记忆带到后续会话。

用户希望项目具有更完整的目录分类、正式 Releases、可使用的 Packages，以及随真实开发增长的提交记录。本 PRD 将这些诉求转化为可验收的产品和工程工作。文中版本、功能与指标均为规划，不表示已经实现或发布。

建议首页核心文案：

> 给 AI 编程助手刚好够用的代码上下文。基于代码关系检索、预算约束和持久记忆，让每一次修改都有迹可循。

项目的专业感由四类证据支撑：能装起来、能跑示例、能解释结果、能复现效果。目录按实际职责扩展，每个公开版本都有可用产物，每次提交都有独立价值。

## 2. 当前状态与具体缺口

本次只读检查了公开仓库目录、关键配置、桥接接口、基准脚本与提交记录；没有运行项目测试、安装发布包或验证客户端兼容性。

| 维度 | 已观察到的基础 | 升级要求 |
|---|---|---|
| 产品能力 | README 描述持久记忆、图谱构建、预算子图检索；存在相应源码 | 用端到端示例确认能力，区分已验证、实验性与规划功能 |
| 架构 | Node.js MCP/CLI 与 Python codegraph；通过子进程 JSON 通信 | 明确模块边界、输入输出契约、失败恢复与兼容约束 |
| 检索接口 | `codegraph_context` 接收预算、跳数和种子数量等参数 | 固化预算口径、解释字段、异常状态与契约测试 |
| 包配置 | npm 名称为 `context-mcp-server`；Python 名称为 `codegraph-mcp`；配置版本均为 1.3.0 | 先确认注册表实际发布状态、名称归属及权限，再决定正式发行版本 |
| 项目链接 | npm 与插件元数据仍引用 `yesheng-oss/789` | 核对继承关系后统一项目链接、问题入口与安装说明 |
| Releases | 本次 Release、Tag 查询均为空 | 建立首个经过完整验证的版本、变更说明与附件 |
| 测试 | 有 Node 测试及 Python 测试；Python 配置 `testpaths = ["tests"]`，测试实际散落在 codegraph、scripts | 统一测试入口，验证能发现并执行现有用例 |
| 自动化 | 当前目录树中没有 `.github/workflows` | 建立 PR 检查、构建、包验证与发布流水线 |
| 基准 | 有离线 fixture、数据集输入与报告生成脚本 | 增加真实仓库评测，明确指标语义和对照方案 |
| 开源信息 | 配置声明 MIT，目录树未见根 LICENSE，GitHub API 未识别许可证 | 核实代码来源与授权后补齐许可证文本和必要归属信息 |
| 提交历史 | 当前主分支返回 9 次提交 | 以真实需求、测试、文档和交付拆分后续提交 |

特别注意：现有 benchmark 中名为 `semantic` 的变体仍调用同一个图检索函数，只调整扩展和排序开关，不能据此宣称完成了独立向量检索对照。应改名或实现真实基线。README 的 Token 对比描述也需绑定具体数据集和测量口径。

## 3. 用户与核心流程

| 用户 | 核心任务 | 成功状态 |
|---|---|---|
| 个人开发者 | 在新会话恢复项目背景，定位改动相关代码 | 无须重复整理背景，结果能定位到真实文件和关系 |
| 多工具使用者 | 在不同 MCP 客户端之间复用记忆 | 同一项目的记录一致，客户端安装与恢复流程有验证记录 |
| 项目维护者 | 判断函数改动的上下游影响 | 获得可追踪的调用、依赖路径和遗漏说明 |
| 开源贡献者 | 安装开发环境、运行测试、贡献模块 | 按文档完成本地验证，知道代码和测试放在哪里 |

关键流程：安装 → 环境诊断 → 注册项目根路径 → 构建图谱 → 提交任务与预算 → 获取子图及解释 → 按需读取源码 → 保存决策 → 下一会话恢复。

失败流程必须可操作：缺少 Python/uv 时指出安装步骤；无图谱时提示构建；图谱过期时标明状态；预算不足时返回结构化原因；解析失败时给出文件级诊断。

## 4. 方案选择与范围

| 方案 | 内容 | 成本及取舍 |
|---|---|---|
| A：展示完善 | 更新 README、演示图、目录和社区文件 | 快，但不足以建立产品可靠性 |
| B：产品化升级（推荐） | 保留现有架构，完善质量门禁、分发、评测和可解释演示 | 能分阶段交付，对现有用户迁移影响较小 |
| C：平台重构 | 多包 monorepo、云服务、团队权限、托管索引 | 维护面显著扩大，留到真实需求出现后 |

本阶段选择 B。不把新建大量空目录、无功能拆包或空提交作为交付标准。暂不包含多租户 SaaS、计费、企业 SSO、分布式图数据库和完整 IDE 插件。

## 5. 需求清单与验收

P0 为首个正式发行前必需；P1 为下一阶段差异化能力；P2 为有需求再扩展。

| ID | 优先级 | 需求 | 验收标准 |
|---|---|---|---|
| R01 | P0 | 统一产品身份 | README、npm、Python、插件的仓库链接及版本策略一致；历史来源记录清楚 |
| R02 | P0 | 可复现安装 | 在声明支持的系统和运行时上，从构建产物安装并完成一次真实 MCP 调用；缺少图谱依赖时记忆功能仍可用 |
| R03 | P0 | 环境诊断入口 | 新增 `ctx doctor`，检查运行时、uv、目录权限和图谱状态；结果不输出凭据；失败有退出码和修复建议 |
| R04 | P0 | 测试与 CI | PR 自动运行 Node/Python 测试、语法检查和包构建检查；测试发现不能为零；失败阻止发行 |
| R05 | P0 | 文档体验 | 提供中英 README、快速开始、工具参考、架构与排障；复制示例可完成完整流程 |
| R06 | P0 | Release 与包 | 同一 tag 对应 Release、npm 产物及容器；记录提交 SHA、版本、校验值和安装方式 |
| R07 | P0 | 项目边界与异常 | 验证路径越界、软链接边界、损坏缓存、子进程超时；返回稳定错误类型，避免只暴露堆栈 |
| R08 | P1 | 可解释预算检索 | 每条选中结果具备来源、关系路径和选择依据；返回候选数、丢弃原因和预算统计 |
| R09 | P1 | 图谱更新可靠性 | 验证新增、修改、删除及重命名后结果一致；过期缓存可识别；增量结果与全量结果按规范化结构对比 |
| R10 | P1 | 项目记忆可靠性 | 验证不同项目隔离、并发写入和重启恢复；导出再导入后核心记录一致 |
| R11 | P1 | 真实评测报告 | 固定仓库版本、任务标注与配置，生成机器可读 JSON 和 Markdown 报告；失败样例也可查看 |
| R12 | P1 | 图谱演示页面 | 基于现有 HTML 导出能力，展示任务、预算、入选节点、关系路径和丢弃原因；能在本地打开 |
| R13 | P2 | 扩展接口 | 在出现第二个实际使用方后定义插件/解析器接口，附示例与兼容测试 |

### 5.1 检索结果契约

保留现有公开工具名和参数名。先审计现有返回结构，再以向后兼容方式补齐：`schema_version`、图谱版本/状态、节点来源、关系路径、预算统计、丢弃原因与诊断。新增字段属于提案，不应提前写入“已支持”清单。

明确预算覆盖范围：建议对返回的上下文正文进行计数，元数据单独统计，并在文档解释完整 MCP 响应会有额外开销。若使用近似 Token 估算，应显式返回估算模式，不承诺对所有模型精确不超限。超小预算返回空上下文及原因；负值、非整数和越界跳数均应被校验。

### 5.2 兼容与可靠性

首批优先验证 Python、JavaScript、TypeScript 的关键关系抽取。其他语言按照实际用例标记支持级别。支持矩阵记录系统、Node/Python 版本、客户端版本、测试日期和结果；版本范围在发行前依据实际测试确认。

HTTP 模式补充认证失败、项目边界与并发请求测试；凭据通过环境注入，日志脱敏。避免在共享可变会话状态中混用不同项目根路径。对现有实现是否满足这些要求，需在实现阶段审计和验证。

## 6. 目录规划

保留 `src/` 和 `codegraph/` 两个现有实现入口，避免首阶段移动所有源码。先添加确有内容的文档、测试、示例和发布目录。

```text
context-mcp-subgraph/
├── .github/
│   ├── workflows/             # CI、Release、容器发布
│   ├── ISSUE_TEMPLATE/        # 缺陷、功能需求
│   └── PULL_REQUEST_TEMPLATE.md
├── .claude-plugin/            # 现有插件元数据
├── src/                       # Node MCP、CLI、HTTP、记忆与工具桥接
│   ├── tools/
│   ├── hooks/
│   ├── templates/
│   └── assets/                # 纠正现有 assests 拼写并更新引用
├── codegraph/                 # Python 图谱实现
│   ├── extractors/
│   └── graph/
├── tests/
│   ├── node/                  # Node 单元和集成用例
│   ├── python/                # Python 单元和集成用例
│   ├── contracts/             # MCP 与 Node/Python 协议契约
│   └── fixtures/              # 固定小型项目、异常样例
├── benchmarks/
│   ├── datasets/              # 标注、仓库版本、授权信息
│   ├── baselines/             # 对照方法说明及实现
│   └── reports/               # 审核后的小型汇总，原始大文件作为发行附件
├── examples/
│   ├── quickstart/            # 最小可运行流程
│   ├── impact-analysis/       # 修改影响分析
│   └── session-memory/        # 会话恢复
├── docs/
│   ├── getting-started/
│   ├── architecture/
│   ├── reference/
│   ├── guides/
│   ├── development/
│   ├── releases/
│   └── assets/                # 架构图、演示图片
├── scripts/                   # 保留基准脚本入口；增加发行检查
├── docker/                    # Dockerfile 与最小运行示例
├── README.md
├── README.zh-CN.md
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
├── LICENSE
├── package.json
└── pyproject.toml
```

目录随对应任务落地，不能只放占位文件。移动测试时同步更新发现配置；迁移 benchmark 数据时保留原脚本入口或明确迁移说明；修正资源目录拼写时检查所有引用和打包清单。

暂不引入 `packages/core`、`packages/cli` 等多包结构。GitHub Packages 的内容来自真实发布的镜像或包，与仓库是否存在 `packages/` 文件夹无关。

## 7. Releases 与 Packages 交付

### 7.1 分发方案

| 渠道 | 计划产物 | 用户用途 | 发行条件 |
|---|---|---|---|
| npm | 现有 `context-mcp-server` 名称下的新版本 | 安装 CLI/MCP 服务 | 确认维护权限；tarball 安装及入口测试通过 |
| GitHub Packages / GHCR | `ghcr.io/yesheng-oss/context-mcp-subgraph:<version>` | 容器启动 HTTP 服务 | 确认命名空间权限；挂载、认证、重启持久化通过 |
| GitHub Releases | 变更说明、npm tgz、基准 JSON/MD、校验文件 | 查看版本内容与复现结果 | 所有附件来自相同提交；附镜像 digest 与安装命令 |
| PyPI（后续） | `codegraph-mcp` wheel/sdist 或经确认的新名称 | 独立使用图谱引擎 | 确认名称所有权、独立安装价值与兼容性 |

版本号先保留为候选：v1.3.1 工程完善、v1.4.0 可解释评测与演示、v1.5.0 更新可靠性。它们以当前源码 1.3.0 为起点，必须检查注册表后再确定，不能覆盖已发布版本。

### 7.2 发行流水线

PR 检查通过 → 版本与 changelog 审核 → 候选构建 → 从产物安装验证 → 创建版本 tag → 发布包和镜像 → 完成 GitHub Release。

PR 阶段执行 pack/dry-run，不发布。正式发行从受保护环境运行，凭据不进入仓库。发布半途失败时记录已成功的产物，安全重跑缺失步骤；同版本不能重新指向不同代码。回退通过发布修复版本、给问题版本补充说明，以及恢复推荐安装指引完成。

每个 Release 包含：解决的问题、主要变化、兼容性、已知限制、安装命令、基准口径、产物清单和完整 changelog 链接。未改变检索逻辑的补丁版本可以沿用基准结论，但要指明对应测量提交。

## 8. 首页与演示设计

README 信息顺序：一句话定位 → 真实演示 → 三项核心能力 → 快速开始 → 架构图 → 同预算评测 → 支持矩阵 → 文档导航 → 路线图与贡献方式。

只显示能链接到实际证据的徽章：CI、发行版本、包版本、许可证。基准结果附硬件、数据集、预算和复现命令，避免把合成案例推广为所有代码库的普遍收益。

建议 60–90 秒演示：在示例项目提出修改问题，展示预算子图，点击关系路径，查看遗漏原因，然后保存决策并在后续会话恢复。先做本地 HTML 和录屏，暂不要求独立网站服务。

## 9. 评测与成功指标

以下为验收目标，当前没有实测结论。

| 指标 | 定义与目标 |
|---|---|
| 安装成功 | 声明支持的 CI 矩阵中，全部完成从产物安装与一次工具调用 |
| 快速开始 | 依赖准备完毕后，由 3 名未参与开发的人按文档操作，均能在 10 分钟内得到首个有效结果 |
| 预算合规 | 在声明的计数器与覆盖范围内，全部固定边界用例不超预算 |
| 检索质量 | 至少 3 个固定版本真实仓库、30 个标注任务；同预算比较 keyword 与 full；宏平均召回不能回退 |
| 路径有效性 | 按有向、带类型关系计算路径匹配；无预期路径的任务单列，避免计入满分抬高结果 |
| 延迟 | 分别报告冷启动、未命中查询缓存和命中查询缓存的 P50/P95；同机同数据的发布回归阈值先设为 20% |
| 更新一致性 | 新增/修改/删除/重命名样例中，增量结果与全量规范化图一致 |
| 发布一致性 | 版本、tag、SHA、Release 附件与镜像 digest 能相互追溯 |

评测同时保留零收益和退化案例。对现有 `top_k_recall` 命名进行审计：种子 top_k 与最终输出节点数不是同一概念，应分别报告 seed K、输出节点数和必需节点召回。压缩率统一为“1 − 返回上下文 Token / 指定基线 Token”，不能混用全图 JSON 和完整源码作为分母。

## 10. 真实提交与里程碑

用户已明确希望提交次数“多起来”，采用按真实功能拆分的提交方式。以下 24 项是可执行的工作切片，不是必须凑齐的数量；每项可按实际依赖合并或拆成多个有意义提交。

| 阶段 | 候选提交主题 | 完成证据 |
|---|---|---|
| M1-01 | `chore: align repository metadata` | 链接和元数据检查 |
| M1-02 | `docs: clarify licensing and attribution` | 来源核对及许可证文件 |
| M1-03 | `test: normalize python test discovery` | 原有 Python 用例实际被发现 |
| M1-04 | `test: add node python bridge contracts` | 正常/超时/错误 JSON 测试 |
| M1-05 | `ci: add node and python checks` | PR workflow 成功记录 |
| M1-06 | `fix: correct asset directory references` | 图片和包内引用验证 |
| M1-07 | `docs: add bilingual quickstart` | 独立上手记录 |
| M1-08 | `docs: add contribution and security guides` | 贡献入口、报告渠道可用 |
| M2-01 | `feat: add environment diagnostics` | doctor 正常与缺依赖用例 |
| M2-02 | `test: verify installation from npm tarball` | 临时目录安装及工具调用 |
| M2-03 | `build: add container runtime` | HTTP、挂载及重启检查 |
| M2-04 | `ci: add container publishing workflow` | GHCR 测试发行记录 |
| M2-05 | `ci: add versioned release workflow` | tag 与产物一致性检查 |
| M2-06 | `docs: prepare release notes and migration guide` | 首个正式 Release 材料完整 |
| M3-01 | `fix: define context budget accounting` | 边界预算与计数测试 |
| M3-02 | `feat: expose retrieval explanations` | 选择及丢弃原因契约测试 |
| M3-03 | `fix: clarify benchmark baseline semantics` | 对照方法名称与实现一致 |
| M3-04 | `test: add real repository benchmark cases` | 固定 SHA 和人工标注 |
| M3-05 | `feat: generate reproducible benchmark reports` | JSON/MD 可重新生成 |
| M3-06 | `docs: add graph walkthrough and demo` | 演示可运行、结论可复现 |
| M4-01 | `fix: validate cache invalidation` | 变更后查询不返回旧结果 |
| M4-02 | `test: verify incremental graph consistency` | 四类文件变更对照 |
| M4-03 | `fix: harden project memory isolation` | 并发与重启测试 |
| M4-04 | `docs: publish compatibility and release report` | 矩阵与发行说明 |

涉及缺陷修复的主题先用测试确认问题确实存在；若现有行为正确，改为补测试或文档，不能制造修复记录。

提交约定：每次围绕一个可解释目的，功能与必要测试一起提交，依赖提交按顺序落地。禁止空提交、同一内容反复改回、伪造日期和作者。贡献分支使用清晰名称，PR 对应一个可审查目标；合并策略由维护者确定，整理后的有意义提交可以保留，不用保留临时调试噪声。

建议排期：M1 约 3–5 个工作日；M2 约 4–6 日；M3 约 5–8 日；M4 约 4–7 日。按一名熟悉项目的开发者估算，约 3–5 周；跨平台失败或存储缺陷会增加工作量。M1→M2 为发行依赖链，M3→M4 为能力完善链，遇到影响数据安全的问题优先处理。

## 11. 风险与完成定义

主要风险是包名权限尚未确认、Node/Python 双运行时安装差异、路径与缓存逻辑在多平台下的行为差异，以及评测标注质量。对策分别是提前核实所有权、产物安装矩阵、边界测试，以及人工审核固定数据集。

首轮升级完成的定义：新用户能安装并完成核心流程；主分支 CI 通过；至少一个正式 Release 有真实附件；npm 产物和 GHCR 镜像可用；文档与实现一致；提交均对应真实改动；评测结果有来源和复现步骤。

本次交付范围为 PRD。仓库代码、Git 历史、远端发布与包注册表均未修改。

## 12. 核查来源

以下源码链接固定到本次核查提交；Release 页面是动态页面，状态以 2026-09-05 查询为准。

- [仓库 README](https://github.com/yesheng-oss/context-mcp-subgraph/blob/7f61932a96fc831b9bb27ab7ed6730b664bdab9b/README.md)
- [npm 配置](https://github.com/yesheng-oss/context-mcp-subgraph/blob/7f61932a96fc831b9bb27ab7ed6730b664bdab9b/package.json)
- [Python 配置](https://github.com/yesheng-oss/context-mcp-subgraph/blob/7f61932a96fc831b9bb27ab7ed6730b664bdab9b/pyproject.toml)
- [Node/Python 工具桥接](https://github.com/yesheng-oss/context-mcp-subgraph/blob/7f61932a96fc831b9bb27ab7ed6730b664bdab9b/src/tools/codegraph.js)
- [基准脚本](https://github.com/yesheng-oss/context-mcp-subgraph/blob/7f61932a96fc831b9bb27ab7ed6730b664bdab9b/scripts/benchmark_context.py)
- [插件配置](https://github.com/yesheng-oss/context-mcp-subgraph/blob/7f61932a96fc831b9bb27ab7ed6730b664bdab9b/.claude-plugin/plugin.json)
- [Releases](https://github.com/yesheng-oss/context-mcp-subgraph/releases)
