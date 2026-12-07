# ByteRover Memory 数据结构与兼容说明

本文件与 [contracts/plugin.json](../contracts/plugin.json) 配套维护，记录升级后的权限隔离边界、双模式模型配置、日志持久化与向后兼容策略。

## 兼容与隔离边界

- 完整保留原有 5 个 MCP 工具名与输入格式（`brv_search`、`brv_read`、`brv_query`、`brv_curate`、`brv_status`）及 `plugin.json` 的核心 `configSchema`（`allowedRules`、`autoCurate`、`autoCurateAgents`、`minUserChars`、`brvPath`），并向后兼容新增可选配置 `autoMatchHermesProfile`、`autoMatchUserIds`、`autoMatchAllowWrite`、`toolTimeoutSec`。
- 所有 MCP 工具与控制台 RPC 均按真实调用者 `run.identity`（`userId` + `profile`）优先匹配显式 `allowedRules`（可选按 `userId` 白名单回退至 Hermes 约定目录），写操作（`brv_curate`、`save-controls`、`init-workspace`、`apply-model-config`、`update-brv-setting`、`restart-daemon`、`run-dream`、`manual-curate`）额外要求 `allowWrite: true`。
- 所有工具执行前先执行毫秒级 `preflightWorkspace`（校验 CLI 与 `.brv` 初始化状态），超时全部收敛在 Studio 120s 上限以内并清理进程组，确保任何未初始化或超时场景均直接返回清晰的非重试错误说明而不卡死对话。
- 记忆树读取沿用 `realpathSync` 路径逃逸与软链逃逸防护，绝不允许越出 `.brv/context-tree`。

## 双模式模型配置与密钥安全

- **Studio 统一模型网关模式（`studio_gateway`）**：前端调用 `ctx.ui.selectModel()` 选定任意 Studio 模型，后端自动查询 `ctx.host.models.list()` 解析统一模型 ID，并使用后端私有保存的 Studio Model API Key 执行 `brv providers connect openai-compatible --base-url <studioBaseUrl> --api-key <key> --model <id>`。
- **自定义 OpenAI 兼容模式（`custom_openai`）**：支持仅切模型（`brv model switch <model>`）或重新连接自定义 Base URL 与 API Key（`brv providers connect openai-compatible ...`）。
- Studio Model API Key 仅存在后端 `ctx.state.plugin` 的 `gateway` 键中，绝不回传给前端（前端只收到 `hasStudioApiKey: boolean`），也绝不写入日志或错误文本。

## 存储与版本

- `controls`（v1）：按 `namespace('users', String(userId), 'profiles', profile)` 分区保存实时暂停/恢复、Agent 列表和字数阈值覆盖；未设置时自动回退到 `ctx.config`。
- `audit`（v1）：按同分区保存最近 200 条自动沉淀（成功/跳过/失败）、MCP 工具调用、模型变更与运维操作审计记录。
- `gateway`（v1）：保存在 `ctx.state.plugin` 根空间，记录双模式偏好、Studio 网关地址、已选 Studio 模型引用与私有 API Key。
