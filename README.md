# ByteRover Memory — Ekko Studio Plugin

Cross-agent **ByteRover (`brv`)** shared memory bridge and visual control console for **Ekko Studio**, built with official Studio Plugin SDK v1 (zero build step, pure ESM).

> **简体中文说明在下方** ↓

## Features

- **Strict Per-(User, Profile) Isolation + Optional Hermes Profile Auto-Match**: Every MCP tool and console RPC authenticates against `run.identity` and enforces explicit `allowedRules` first (with `allowWrite` read-only/read-write separation and `realpathSync` path-traversal guards). Works with both Hermes convention folders (`$HERMES_HOME[/profiles/<profile>]/byterover`) and any standalone `.brv` workspace; auto-discovers candidates from Hermes profiles and `registry.json`, with optional opt-in `autoMatchHermesProfile` (user-ID allowlisted).
- **Anti-Hang Fast Pre-Flight & Bounded Timeouts**: Validates `brv` CLI and `.brv` initialization in `<10ms` before spawning any subprocess, enforces bounded timeouts safely below Studio's 120s limit (`search`: 12s, `status`: 10s, `query`: 30s, `curate`: 45s, `dream`: 90s; configurable via `toolTimeoutSec`), terminates full process groups on timeout, returns actionable non-retryable diagnostics directly in chat, and provides one-click **Initialize `.brv`** (`brv init`) in the console.
- **5 Cross-Agent MCP Tools** (on `ekko-studio-plugins`):
  - `brv_search` — Zero-LLM BM25 keyword search over `.brv/context-tree/`
  - `brv_read` — Zero-LLM safe file reader for matching context tree notes
  - `brv_query` — Natural-language memory query
  - `brv_curate` — Store durable facts, decisions, and fixes (sync or `--detach`)
  - `brv_status` — CLI, queue, and auto-curation health check
- **Visual Control Console** (Settings sidebar → **ByteRover Memory**):
  - **Overview & Live Controls**: Monitor `brv` daemon liveness/PID/port/heartbeat, queue counts, Recall quality metrics (`brv query-log summary`), one-click **Pause / Resume** background auto-curation, dynamically fetched Studio registered agent toggles (`ctx.host.agents.list()`, with `ekko`/`ekko-agent` alias support and per-profile Hermes native `config.yaml` duplicate-curation detection), manual curate, fast BM25 search, daemon restart, and Dream consolidation.
  - **Persisted Audit & Error Logs**: Keeps the last 200 per-profile records of every auto-curation (queued / skip reason / full stderr error), MCP tool invocation, and model/ops action across restarts.
  - **Live BRV Daemon & Dream Logs**: Browse local `brv` server logs filtered by `ERROR / WARN / TASK` alongside recent Dream consolidation runs.
  - **Dual-Mode Model & Engine Configuration**:
    - **Studio Unified Model Gateway** (`/api/ekko-studio/models/v1`): Pick any configured Studio model via `ctx.ui.selectModel()` using a dedicated Studio Model API Key (stored privately on backend, never echoed to client or logs), with built-in **Test Connection**.
    - **Custom OpenAI-Compatible Endpoint**: Connect any OpenAI-compatible endpoint or switch models directly via `brv model switch`.
    - Edit `brv settings` concurrency and timeout parameters inline.
  - **Memory File Browser**: Browse `.brv/context-tree/` Markdown notes sorted by modification time with safe read-only preview.

## Prerequisites & Installation

1. Install ByteRover CLI on the Studio server machine and initialize a workspace:
   ```bash
   npm install -g byterover-cli
   mkdir -p /path/to/your/byterover-workspace && cd /path/to/your/byterover-workspace
   brv init
   ```
2. Open **Ekko Studio → Plugins → Install** and paste:
   `https://github.com/suiducrossing/ekko-studio-plugin-byterover-memory`
3. Enable the plugin, open **Settings → ByteRover Memory**, pick your workspace folder with the guided helper, and save `allowedRules` in Plugin Center → Configure.

## Development & Verification

```bash
npm run harness:check
npm test
npm run prepack
```

---

## 中文说明

**ByteRover Memory** 是面向 **Ekko Studio** 的跨 Agent ByteRover（`brv`）共享记忆桥接与可视化控制台插件（遵循官方 SDK v1 与契约校验，零构建纯 ESM）。

### 核心特性

- **严格账号/Profile 隔离 + 自动探测与可选自动匹配**：显式 `allowedRules` 始终最高优先级，兼容 Hermes 原生分 Profile 目录（`$HERMES_HOME[/profiles/<profile>]/byterover`）与任意独立 `.brv` 工作区；控制台自动探测本机候选目录并提供一键初始化 `.brv`（`brv init`），同时支持按 `userId` 白名单开启 `autoMatchHermesProfile`。
- **毫秒级预检防卡死 + 精准原生检测**：工具调用前先做 `<10ms` CLI 与 `.brv` 预检，所有超时均收紧在 Studio 120 秒上限内（含进程组强杀）并直接向对话返回清晰排障原因；自动读取当前 Profile 的 Hermes `config.yaml` 检测原生 ByteRover 状态，动态拉取 Studio 已注册 Agent 列表并精准提示防重复沉淀。
- **后台完全可见可控**：实时监控 BRV 守护进程心跳/队列与 Recall 召回质量；一键暂停/恢复后台自动沉淀；持久化记录最近 200 条写入、跳过原因与完整报错；直看 BRV 守护进程日志与 Dream 记忆整理日志。
- **双模式模型设置与连通性检测**：同时支持「直连 Ekko Studio 统一模型网关 + 原生模型选择器」（用量计入 Studio 账本）与「自定义 OpenAI 兼容端点快捷切模型」，内置一键 `/models` 测活与 `brv settings` 参数调整。
- **跨平台兼容与开箱引导**：自动适配 Linux / macOS / Windows 的 `brv` 配置与日志路径；未检测到 `brv` 或尚未配置 `allowedRules` 时提供可视化工作区选择与配置模板生成。

### 许可

本插件业务代码采用 [MIT License](LICENSE)，随附 Studio Plugin SDK 保留其原始 [MIT 许可](sdk/LICENSE) 与 [署名声明](sdk/NOTICE)。
