# ByteRover Memory · Ekko Studio 跨 Agent 共享记忆与可视化控制台插件

<p align="center"><img src="./assets/icon.png" width="96" height="96" alt="ByteRover Memory 图标"></p>

**一句话：** 把本地 **ByteRover (`brv`)** 记忆树以严格的 `(userId, profile)` 隔离接入 Ekko Studio 的所有 Agent（Antigravity、Codex、Claude Code、Cursor、OpenCode、Ekko Agent、Hermes 等），并提供一块 5 标签页的可视化控制台——守护进程状态、自动沉淀开关、写入审计、BRV 运行日志、Studio 统一网关 / 自定义双模式模型切换，一眼看得见、随时停得住、缺 `.brv` 秒报错不卡死。

> 直接装：Studio「插件中心 → 安装插件」里粘贴 `https://github.com/suiducrossing/ekko-studio-plugin-byterover-memory`，勾选信任，点「安装」，再点「启用」。
>
> English: [README.en.md](./README.en.md)

## 它解决什么问题

当你把 ByteRover（`brv`）当成跨 Agent 的长期记忆库来用，很快会遇到五个实际痛点：

- **黑盒运行、不知道到底写没写进去**：后台自动沉淀静默跑，什么时候触发了、为什么被跳过了、模型报错了还是超时了，完全看不到。
- **跨 Agent 各自为战**：Hermes 有自己的原生 ByteRover 记忆后端，但 Antigravity、Codex、Claude Code、Cursor、OpenCode 等 Coding Agent 在 Studio 里无法直接读写同一个 Profile 的 ByteRover 记忆树。
- **切模型和管参数麻烦**：想让 ByteRover 走 Ekko Studio 的统一模型网关（计入 Studio 用量账本），或者临时切回自己的自定义 OpenAI 兼容中转站，每次都要开终端敲 `brv providers connect` / `brv model switch` / `brv restart`。
- **多 Profile 易串味、配置易误删**：不同 Profile 需要隔离到不同的 `.brv` 工作区；而未初始化 `.brv` 目录时直接调 `brv` CLI 可能卡住十几秒甚至让对话长时间停在“运行中”。
- **原生与插件重复沉淀**：如果某个 Profile 已经开启了 Hermes 原生 `memory.provider: byterover`，同时在插件里又勾选了 `hermes` 自动沉淀，会导致每轮对话被重复写入两遍。

ByteRover Memory 把这些环节全部打通并收进「设置 → ByteRover 记忆」控制台：

- **5 个跨 Agent MCP 工具**（挂在 `ekko-studio-plugins`）：`brv_search`（零 Token BM25 关键词检索）、`brv_read`（零 Token 安全读全文）、`brv_query`（自然语言问答）、`brv_curate`（写入/异步沉淀记忆）、`brv_status`（健康与队列检查）。
- **5 标签页可视化控制台**：
  1. **总览与控制**：守护进程存活/PID/端口/心跳、队列（待处理/已完成/失败）、查询召回质量（`brv query-log summary`）、**一键暂停/恢复后台自动沉淀**、动态拉取 Studio 已注册 Agent 列表（含插件 Agent 及 `ekko`/`ekko-agent` 别名）、精准检测当前 Profile 的 Hermes 原生 `config.yaml` 防重复提醒、手动写入、快速 BM25 检索、重启 BRV 与手动 Dream 整理。
  2. **写入与报错日志**：按 `(userId, profile)` 持久化最近 200 条记录（重启 Studio 不丢），完整留存自动沉淀的入队摘要、跳过原因（字数不足、纯确认词、已暂停等）和完整报错 stderr。
  3. **BRV 运行日志**：直接查看本机 `~/.local/share/brv/logs/server-*.log`（支持按 `仅报错 / 警告 / 任务流` 与关键字筛选）以及最近 15 条 Dream 后台整理摘要。
  4. **模型与引擎**：同时支持「Studio 统一模型网关（`/api/ekko-studio/models/v1` + 原生模型选择器 `ctx.ui.selectModel()`）」与「自定义 OpenAI 兼容端点」，内置 `/models` 一键测活与 `brv settings` 引擎参数调整。
  5. **记忆文件浏览**：按最新修改时间浏览 `.brv/context-tree/` 中的 Markdown 记忆文件并安全只读预览。
- **毫秒级预检防卡死 + 一键初始化 `.brv`**：调用任何 `brv_*` 工具前先在 `<10ms` 内检查 `brv` CLI 与 `.brv` 目录，缺失时立刻返回清晰的非重试诊断信息直接告诉用户如何修复；所有工具超时严格收紧在 Studio 120 秒上限内，超时按进程组强杀不留僵尸进程；控制台提供一键执行 `brv init`。
- **兼容原生 Hermes 与独立 `.brv` 工作区**：不要求 Hermes 必须启用原生 `memory.provider: byterover`——既自动探测 Hermes 分 Profile 目录（`$HERMES_HOME/byterover`、`$HERMES_HOME/profiles/<p>/byterover`）与 `registry.json` 候选目录，也完全支持绑定任意自定义 `.brv` 目录（即使 Hermes 使用其他记忆后端如 Honcho/RetainDB 也可并存）。

## 装之前需要什么

| 条件 | 说明 |
| --- | --- |
| Ekko Studio（`hermes-web-ui`） | 基于官方 Plugin SDK `apiVersion: 1` 开发并在 `0.8.39` 实测通过 |
| Studio **超级管理员**账号 | 安装、启用插件以及修改插件中心配置需要超级管理员权限 |
| 运行 Studio 的 Node.js **≥ 20** | 零第三方构建依赖，纯 ESM 运行（CI 在 Node 24 验证） |
| 服务端已安装 **ByteRover CLI (`brv`)** | 在运行 Ekko Studio 的机器上执行 `npm install -g byterover-cli`（若 `brv` 不在默认 `PATH`，可在配置项填 `brvPath`） |
| 至少一个已初始化（或待初始化）的工作区目录 | 可复用 Hermes 原生目录 `$HERMES_HOME/byterover`，或在任意目录运行 `brv init`（也支持在插件控制台一键初始化） |

> **权限说明**：插件声明了 `ui`、`api.read`、`tools`、`events` 权限。Studio 权限声明仅限制宿主 API 访问，**并非操作系统级沙箱**——插件后端与 Ekko Studio 在同一系统账号下运行，会调用本机 `brv` CLI 并读写你授权的工作区目录。请仅安装可信来源。

## 怎么装

1. 在运行 Ekko Studio 的服务端安装 `brv` CLI（如果已经装过可跳过）：

   ```bash
   npm install -g byterover-cli
   ```

2. 用超级管理员登录 Ekko Studio，点击「插件中心（Plugins）→ 安装插件（Install）」。
3. 粘贴本仓库地址：

   ```text
   https://github.com/suiducrossing/ekko-studio-plugin-byterover-memory
   ```

   勾选信任确认，点「安装」，再点「启用」。
4. 打开「设置 → **ByteRover 记忆**」（左侧设置栏 `book` 图标），按引导页完成工作区绑定即可使用。

> **Studio 安装器补充说明**：粘贴仓库根 URL 即可，不要带 `/tree/main`；本插件零构建，仓库内已包含全部运行文件，无需额外构建步骤。

## 配置说明（必看）

> **重要机制**：Ekko Studio 插件中心的配置是**全 Profile 共用的一份全局 JSON**（并非每个 Profile 单独一份）。给新 Profile 加规则时，**切勿删除 `allowedRules` 中已有的 `default` 等规则**！未授权引导页会自动合并保留当前账号已有规则并生成可直接复制的安全 JSON。

### 方式一：开启多 Profile 自动匹配（推荐单人自用）

在「插件中心 → ByteRover 共享记忆 → 配置」中保留已有 `allowedRules`，开启 `autoMatchHermesProfile` 并用 `autoMatchUserIds` 限定你自己的账号 ID：

```json
{
  "allowedRules": [
    {
      "userId": 1,
      "profile": "default",
      "workspacePath": "/path/to/.hermes/byterover",
      "allowWrite": true
    }
  ],
  "autoMatchHermesProfile": true,
  "autoMatchUserIds": [1],
  "autoMatchAllowWrite": true,
  "autoCurate": true,
  "autoCurateAgents": ["antigravity", "codex"],
  "minUserChars": 10
}
```

开启后，账号 `1` 切换到任意命名 Profile（如 `work`、`study`）都会自动匹配到 `$HERMES_HOME/profiles/<profile>/byterover`，无需每建一个 Profile 就手动追加规则。显式 `allowedRules` 始终拥有最高优先级，可随时为特定 Profile 指定自定义目录或只读权限（`allowWrite: false`）。

### 方式二：多用户严格白名单（推荐多人共享 Studio）

保持 `autoMatchHermesProfile: false`（默认），在 `allowedRules` 中为每个 `(userId, profile)` 显式绑定独立目录与 `allowWrite` 权限，杜绝任何跨账号访问。

### 全部配置字段说明

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `allowedRules` | `Array` | `[]` | 显式 `(userId, profile, workspacePath, allowWrite)` 授权规则，最高优先级 |
| `autoMatchHermesProfile` | `boolean` | `false` | 无显式规则时自动匹配 Hermes 约定目录（`$HERMES_HOME[/profiles/<p>]/byterover`） |
| `autoMatchUserIds` | `integer[]` | `[1]` | 允许使用自动匹配的 Studio `userId` 白名单（多用户部署务必显式指定） |
| `autoMatchAllowWrite` | `boolean` | `true` | 自动匹配到的工作区是否允许写入（`brv_curate` 与 `autoCurate`） |
| `autoCurate` | `boolean` | `true` | 是否开启对话结束后的后台自动沉淀（可在控制台热切换暂停/恢复） |
| `autoCurateAgents` | `string[]` | `["antigravity", "codex"]` | 参与自动沉淀的 Agent 列表（兼容 `ekko`/`ekko-agent`；建议在已开 Hermes 原生同步的 Profile 保持不勾选 `hermes`） |
| `minUserChars` | `integer` | `10` | 触发自动沉淀的最小用户输入字数（过滤“好的”“可以”等纯确认词） |
| `brvPath` | `string` | 自动探测 | 可选，显式指定服务端 `brv` 可执行文件的绝对路径 |
| `toolTimeoutSec` | `integer` | `30` / `45` | 可选（10~90 秒），覆盖 `brv_query` / `brv_curate` 硬超时上限 |

### 配置 BRV 模型（双模式）

在控制台「模型与引擎」标签页中：
- **Studio 统一模型网关模式**：地址默认 `http://127.0.0.1:8648/api/ekko-studio/models/v1`。先到 Studio 左侧栏 **API Key（AK 图标）** 创建一个专用 Key 填入并保存，再点「选择 Studio 模型」挑选任意 Studio 模型，点「测试连通性」验证通过后应用即可。
- **自定义 OpenAI 兼容端点模式**：直接填第三方兼容中转站的 Base URL、模型名与 Key；如果只是在同一端点下切换模型，留空 Key 即可自动走 `brv model switch`。

## 对话中的 MCP 工具

启用后，Ekko Studio 会通过 `ekko-studio-plugins` 向所有 Agent 暴露 5 个工具（Studio MCP 会将下划线 `_` 转义为 `_u`）：

- `byterover-memory__brv_usearch`（源码 `brv_search`）：**优先使用**，零 LLM 消耗 BM25 关键词检索
- `byterover-memory__brv_uread`（源码 `brv_read`）：配合检索读取 `.brv/context-tree/` 中指定 Markdown 文件
- `byterover-memory__brv_uquery`（源码 `brv_query`）：自然语言综合问答检索（会调用 BRV 后端 LLM）
- `byterover-memory__brv_ucurate`（源码 `brv_curate`）：写入长期记忆（需 `allowWrite: true`，建议长文本传 `detach: true`）
- `byterover-memory__brv_ustatus`（源码 `brv_status`）：查看 CLI、上下文树、队列与自动沉淀统计

## 常见问题与可能存在的问题

| 现象 / 潜在问题 | 原因 | 怎么办 |
| --- | --- | --- |
| 切换 Profile 后，插件中心里看到的还是 `default` 的配置 | Studio 插件中心配置是全 Profile 共用的全局 JSON | **不要删 `default`！** 在原有规则外开启 `autoMatchHermesProfile: true`，或直接复制控制台引导页生成的“完整合并配置”粘贴保存 |
| 工具立刻报错 `BRV_WORKSPACE_UNINITIALIZED` | 该 Profile 绑定的目录不存在或缺少 `.brv` 初始化目录 | 打开「设置 → ByteRover 记忆」，点击顶部的 **「一键初始化 .brv」**（或在终端进入该目录执行 `brv init`） |
| 工具报错 `BRV_TIMEOUT`（超时） | BRV 守护进程无响应，或配置的记忆模型网关响应慢/不可达 | 到控制台「BRV 运行日志」筛选 `仅报错`，确认模型网关连通性，或点击右上角「重启 BRV」 |
| 同一轮 Hermes 对话被沉淀了两次 | 当前 Profile 的 Hermes `config.yaml` 已启用原生 `memory.provider: byterover`（`auto_extract: true`），且本插件也勾选了 `hermes` | 在控制台取消勾选 `hermes`（界面会自动读取 `config.yaml` 并标出「原生已开」黄色提醒） |
| 服务端提示未检测到 `brv` CLI | `brv` 安装在 nvm / 非默认目录，Studio 服务进程 `PATH` 中找不到 | 在服务端执行 `which brv` 获取绝对路径，填入插件配置项 `brvPath` |
| 能否和 Hermes 的其他记忆后端（如 Honcho / RetainDB）共存？ | Hermes 同一时间只启用一个 `memory.provider`，但本插件运行在 Studio MCP 与事件层 | **完全可以共存**。即使 Hermes 不开原生 ByteRover，Coding Agents 甚至 Hermes 仍可通过本插件使用 ByteRover 记忆树 |
| 使用 Hermes 原生 ByteRover 时，若空目录没 `.brv` 导致 Hermes 对话卡顿 | Hermes 原生适配器在启动前同步调用 `brv query` | 用本插件控制台「一键初始化 `.brv`」先初始化好各 Profile 目录，从源头消除空目录 |

## 安全与隐私

- **严格 `(userId, profile)` 身份隔离**：所有 MCP 工具与控制台 RPC 均校验 Studio 宿主签发的真实 `run.identity`，拒绝未授权调用者；写操作强制要求 `allowWrite: true`。多用户部署时默认关闭 `autoMatchHermesProfile`，`existingUserRules` 仅返回同一 `userId` 自己的规则，绝不跨账号泄露。
- **路径穿越与软链逃逸防护**：`brv_read` 与记忆文件浏览均经 `realpathSync` 强校验，彻底阻断 `../` 相对路径与指向 `.brv/context-tree/` 之外的符号链接逃逸。
- **凭据最小暴露原则**：
  - 在「Studio 统一模型网关模式」下填写的 Studio Model API Key 仅私有保存在后端 `ctx.state.plugin` 的 `gateway` 键中，**绝不回传给前端**（前端只收到 `hasStudioApiKey: boolean`），也不会出现在审计日志或报错信息中（所有输出经 `redactSecrets()` 脱敏）。
  - 自定义 OpenAI 端点的 API Key 仅直接传给本机 `brv providers connect` 写入你本机的 `~/.config/brv/providers.json`，不经手任何第三方中转。
- **零遥测**：插件不向作者或任何第三方发送遥测、日志或记忆内容；所有网络请求仅发往你本机或你明确配置的 OpenAI 兼容模型端点。
- **可控的后台写入**：所有自动沉淀只处理非群聊、非工作流的单聊回合，自动剔除 Studio 注入的内部标签、跳过短句与纯确认词，并可随时一键暂停；完整接口与分区存储结构见 [contracts/plugin.json](./contracts/plugin.json) 与 [docs/CONTRACTS.md](./docs/CONTRACTS.md)。

## 许可与开发验证

- 业务代码采用 [MIT License](./LICENSE)；随附 Ekko Studio Plugin SDK 保留其原始 [MIT 许可](./sdk/LICENSE) 与 [署名声明](./sdk/NOTICE)。

```bash
npm run harness:check  # 检查 manifest、契约与文档一致性
npm test               # 运行全量隔离单元测试（node --test）
npm run prepack        # 完整发布前校验
```
