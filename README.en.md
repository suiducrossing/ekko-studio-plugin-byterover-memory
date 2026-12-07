# ByteRover Memory — Cross-Agent Memory Bridge & Visual Console for Ekko Studio

<p align="center"><img src="./assets/icon.png" width="96" height="96" alt="ByteRover Memory Icon"></p>

**In one sentence:** Connect your local **ByteRover (`brv`)** context trees to every agent in **Ekko Studio** with strict `(userId, profile)` isolation and a 5-tab visual control console — live daemon monitoring, one-click auto-curation pause/resume, persisted audit & BRV daemon logs, dual Studio/custom model switching, and `<10ms` anti-hang preflight guards.

> Quick install: Open **Ekko Studio → Plugins → Install**, paste `https://github.com/suiducrossing/ekko-studio-plugin-byterover-memory`, confirm trust, click **Install**, then **Enable**.
>
> 简体中文：[README.md](./README.md)

## What Problems It Solves

- **Opaque background curation**: See every auto-curated turn, skip reason, and full stderr error persisted across restarts (last 200 entries per profile) plus live `brv` server and Dream consolidation logs.
- **Cross-agent memory sharing**: Expose `brv_search`, `brv_read`, `brv_query`, `brv_curate`, and `brv_status` to Antigravity, Codex, Claude Code, Cursor, OpenCode, Ekko Agent, and Hermes via `ekko-studio-plugins`.
- **Dual model switching without CLI juggling**: Route ByteRover through Ekko Studio's Unified Model Gateway (`/api/ekko-studio/models/v1` with native `ctx.ui.selectModel()` picker) or any custom OpenAI-compatible endpoint, with built-in `/models` connection testing and `brv settings` controls.
- **Anti-hang protection**: Fast `<10ms` preflight checks verify `brv` CLI and `.brv` initialization before spawning any subprocess, enforce bounded timeouts well below Studio's 120s tool limit with process-group cleanup, return actionable non-retryable diagnostics directly in chat, and offer one-click **Initialize `.brv`** (`brv init`).
- **Per-profile native detection**: Reads each profile's Hermes `config.yaml` to detect whether native `memory.provider: byterover` (`auto_extract`) is enabled and warns against duplicate curation — while remaining 100% compatible with standalone `.brv` workspaces or other Hermes memory providers.

## Prerequisites

| Requirement | Notes |
| --- | --- |
| Ekko Studio (`hermes-web-ui`) | Official Plugin SDK `apiVersion: 1`, verified on `0.8.39` |
| Studio Super Admin | Required to install, enable, and configure the plugin |
| Node.js **≥ 20** | Zero build step, pure ESM (tested on Node 24 in CI) |
| ByteRover CLI (`brv`) | Install on the Studio host via `npm install -g byterover-cli` (or set `brvPath`) |

> **Permissions notice**: Declares `ui`, `api.read`, `tools`, and `events`. Studio permissions scope host APIs rather than OS-level sandboxing; the backend runs under the same OS user as Ekko Studio and invokes `brv` in authorized workspaces.

## Installation & Configuration

1. Install via **Ekko Studio → Plugins → Install** using `https://github.com/suiducrossing/ekko-studio-plugin-byterover-memory` (root URL only).
2. Enable the plugin and open **Settings → ByteRover Memory**.
3. **Important**: Plugin Center configuration is **shared globally across all profiles** — never delete existing rules (such as `default`) when adding another profile.
   - **Single-user / multi-profile (recommended)**: Keep your existing `allowedRules` and enable `"autoMatchHermesProfile": true` with `"autoMatchUserIds": [1]` to auto-match `$HERMES_HOME[/profiles/<profile>]/byterover`.
   - **Multi-user strict isolation**: Keep `autoMatchHermesProfile: false` and list explicit `(userId, profile, workspacePath, allowWrite)` entries in `allowedRules`. The onboarding card automatically merges your existing rules into a safe copyable JSON snippet.

## MCP Tools

Exposed on `ekko-studio-plugins` (Studio escapes `_` as `_u` in MCP names):
- `brv_search` — Zero-LLM BM25 keyword search (preferred first step)
- `brv_read` — Zero-LLM safe file reader inside `.brv/context-tree/`
- `brv_query` — Natural-language synthesized query
- `brv_curate` — Store durable knowledge (`allowWrite: true`; supports `detach: true`)
- `brv_status` — CLI, queue, and auto-curation health check

## Troubleshooting

- **Saw `default` config while inside another profile**: Plugin Center config is global; do NOT delete `default` — enable `autoMatchHermesProfile: true` or append the new profile rule.
- **`BRV_WORKSPACE_UNINITIALIZED`**: Click **Initialize `.brv` Now** in Settings → ByteRover Memory (or run `brv init` in the workspace).
- **`BRV_TIMEOUT`**: Inspect **BRV Daemon Logs** (filter by Errors), verify model gateway connectivity, or click **Restart BRV**.
- **Duplicate Hermes curations**: Uncheck `hermes` in the console when the profile's Hermes `config.yaml` already enables native ByteRover `auto_extract`.

## Security & Privacy

- Strict `(userId, profile)` authorization on every MCP tool and RPC; `allowWrite: true` required for all mutations; `realpathSync` guards block path traversal and symlink escapes out of `.brv/context-tree/`.
- Studio Model API Key is stored privately on the backend (`ctx.state.plugin` `gateway` key), never echoed to the client, and redacted from all logs/errors via `redactSecrets()`.
- Zero telemetry; network requests go only to localhost or endpoints you explicitly configure.
- Full contracts and storage layout are documented in [contracts/plugin.json](./contracts/plugin.json) and [docs/CONTRACTS.md](./docs/CONTRACTS.md).

## License & Development

MIT License ([LICENSE](./LICENSE)); bundled Ekko Studio SDK retains its original MIT license ([sdk/LICENSE](./sdk/LICENSE), [sdk/NOTICE](./sdk/NOTICE)).

```bash
npm run harness:check
npm test
npm run prepack
```
