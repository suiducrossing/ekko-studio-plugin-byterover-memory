import { mkdir, readFile } from 'node:fs/promises'
import { registerRpc, validateModel } from '../sdk/harness/contracts.mjs'
import {
  agentMatchesList,
  assertValidWorkspace,
  AUTO_CURATE_DISPATCH_TIMEOUT_MS,
  CONTROL_TIMEOUT_MS,
  CURATE_TIMEOUT_MS,
  detectBrvCli,
  detectHermesNativeByteRover,
  discoverWorkspaceCandidates,
  DREAM_TIMEOUT_MS,
  evaluateAutoCuratePayload,
  formatTimeoutError,
  getDefaultBrvPaths,
  getDefaultStudioGatewayUrl,
  getHermesByteRoverDir,
  inspectWorkspace,
  listAvailableStudioAgents,
  listContextTreeFiles,
  matchRule,
  MAX_BUFFERED_USER_AGE_MS,
  normalizeSearchScope,
  preflightWorkspace,
  QUERY_TIMEOUT_MS,
  readDaemonInfo,
  readDaemonLogs,
  readDreamState,
  readProvidersConfig,
  readQueueStatus,
  readRecentDaemonErrors,
  redactSecrets,
  resolveAutoCurateSettings,
  resolveBrvBin,
  resolveContextTreeFile,
  resolveStudioCatalogModelId,
  resolveToolTimeoutMs,
  runBrv,
  SEARCH_TIMEOUT_MS,
  STATUS_TIMEOUT_MS,
  testOpenAiEndpoint,
  trimText,
  tryParseJson,
} from './brv-runtime.mjs'

const MAX_CACHE_ENTRIES = 500
const MAX_AUDIT_ENTRIES = 200
const ALLOWED_BRV_SETTINGS_KEYS = new Set([
  'agentPool.maxSize',
  'agentPool.maxConcurrentTasksPerProject',
  'llm.iterationBudgetMs',
  'llm.requestTimeoutMs',
  'taskHistory.maxEntries',
  'update.checkForUpdates',
])

function trimBoundedMap(map, limit = MAX_CACHE_ENTRIES) {
  while (map.size > limit) {
    const firstKey = map.keys().next().value
    if (firstKey === undefined) break
    map.delete(firstKey)
  }
}

function trimBoundedSet(set, limit = MAX_CACHE_ENTRIES) {
  while (set.size > limit) {
    const firstVal = set.values().next().value
    if (firstVal === undefined) break
    set.delete(firstVal)
  }
}

function cleanModelRef(ref) {
  if (!ref || typeof ref !== 'object' || !ref.provider || !ref.model) return undefined
  const out = { provider: String(ref.provider), model: String(ref.model) }
  if (typeof ref.profile === 'string' && ref.profile) out.profile = ref.profile
  if (typeof ref.apiMode === 'string' && ref.apiMode) out.apiMode = ref.apiMode
  return out
}

function sanitizeStatusData(parsed, profile, autoStats) {
  const data = parsed?.data
  if (!data || typeof data !== 'object') return parsed
  return {
    profile,
    cliVersion: data.cliVersion,
    authStatus: data.authStatus,
    contextTreeStatus: data.contextTreeStatus,
    abstractQueue: data.abstractQueue,
    autoCurate: autoStats,
  }
}

export function createAdapter(ctx, deps = {}) {
  const contract = deps.contract
  const config = structuredClone(ctx.config ?? {})
  const execBrv = deps.runBrv ?? runBrv
  const now = typeof deps.now === 'function' ? deps.now : Date.now
  const maxBufferedUserAgeMs = Number.isFinite(deps.maxBufferedUserAgeMs) && deps.maxBufferedUserAgeMs > 0
    ? deps.maxBufferedUserAgeMs
    : MAX_BUFFERED_USER_AGE_MS
  const brvPaths = deps.brvPaths || getDefaultBrvPaths(deps.home)
  const defaultStudioUrl = deps.studioBaseUrl || getDefaultStudioGatewayUrl()
  const log = ctx.log || ctx.logger || { info() {}, warn() {}, error() {} }

  let disposed = false
  const disposers = []
  const lastUserBySession = new Map()
  const seenCompletedEvents = new Set()
  const workspaceQueues = new Map()
  const auditQueues = new Map()
  const controlsCache = new Map()

  const autoStats = {
    queuedCount: 0,
    skippedCount: 0,
    failedCount: 0,
    lastQueuedAt: '',
    lastAgent: '',
  }

  const track = dispose => {
    if (typeof dispose === 'function') {
      disposers.push(dispose)
      ctx.lifecycle?.add?.(dispose)
    }
  }

  function profileNamespace(rule) {
    if (!ctx.state?.plugin?.namespace) return null
    return ctx.state.plugin.namespace('users', String(rule.userId), 'profiles', rule.profile)
  }

  function profileKey(rule) {
    return `${rule.userId}:${rule.profile}`
  }

  async function loadControls(rule) {
    const key = profileKey(rule)
    const ns = profileNamespace(rule)
    let stored = controlsCache.get(key) || null
    if (!stored && ns) {
      stored = await ns.get('controls').catch(() => null)
    }
    const resolved = resolveAutoCurateSettings(config, stored)
    const normalized = {
      autoCurate: resolved.enabled,
      autoCurateAgents: resolved.agents,
      minUserChars: resolved.minUserChars,
    }
    controlsCache.set(key, normalized)
    return normalized
  }

  async function saveControls(rule, input) {
    const validated = contract ? validateModel(contract, 'runtimeControls', input) : input
    const normalized = {
      autoCurate: Boolean(validated.autoCurate),
      autoCurateAgents: [...new Set(validated.autoCurateAgents.map(a => a.trim().toLowerCase()).filter(Boolean))],
      minUserChars: validated.minUserChars,
    }
    if (normalized.autoCurateAgents.length === 0) {
      throw new Error('At least one agent must be selected for autoCurateAgents')
    }
    const ns = profileNamespace(rule)
    if (ns) await ns.set('controls', normalized)
    controlsCache.set(profileKey(rule), normalized)
    return normalized
  }

  async function loadGatewayPrefs() {
    const raw = await ctx.state?.plugin?.get?.('gateway').catch(() => null)
    const prefs = {
      mode: raw?.mode === 'studio_gateway' ? 'studio_gateway' : 'custom_openai',
      studioBaseUrl: typeof raw?.studioBaseUrl === 'string' && raw.studioBaseUrl.trim()
        ? raw.studioBaseUrl.trim()
        : defaultStudioUrl,
    }
    if (typeof raw?.studioApiKey === 'string' && raw.studioApiKey) {
      prefs.studioApiKey = raw.studioApiKey
    }
    const ref = cleanModelRef(raw?.studioModelRef)
    if (ref) prefs.studioModelRef = ref
    return prefs
  }

  async function saveGatewayPrefs(prefs) {
    const clean = {
      mode: prefs.mode === 'studio_gateway' ? 'studio_gateway' : 'custom_openai',
      studioBaseUrl: (prefs.studioBaseUrl || defaultStudioUrl).trim(),
    }
    if (typeof prefs.studioApiKey === 'string' && prefs.studioApiKey) {
      clean.studioApiKey = prefs.studioApiKey
    }
    const ref = cleanModelRef(prefs.studioModelRef)
    if (ref) clean.studioModelRef = ref
    const validated = contract ? validateModel(contract, 'gatewayPrefsStorage', clean) : clean
    if (ctx.state?.plugin?.set) {
      await ctx.state.plugin.set('gateway', validated)
    }
    return validated
  }

  function appendAudit(rule, entry) {
    const ns = profileNamespace(rule)
    if (!ns) return Promise.resolve()
    const key = profileKey(rule)
    const prev = auditQueues.get(key) || Promise.resolve()
    const next = prev
      .catch(() => {})
      .then(async () => {
        if (disposed) return
        const stored = await ns.get('audit').catch(() => null)
        const existing = Array.isArray(stored?.entries) ? stored.entries : []
        const record = {
          id: `${now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Math.floor(now()),
          category: entry.category,
          action: trimText(entry.action, 100),
          status: entry.status,
          summary: trimText(entry.summary || '', 1150),
        }
        if (entry.agent) record.agent = trimText(entry.agent, 64)
        if (Number.isInteger(entry.durationMs) && entry.durationMs >= 0) record.durationMs = entry.durationMs
        if (entry.error) record.error = trimText(entry.error, 1950)
        const updated = { entries: [record, ...existing].slice(0, MAX_AUDIT_ENTRIES) }
        await ns.set('audit', updated)
      })
      .catch(err => log.warn?.(`ByteRover audit persist failed: ${err?.message || err}`))
      .finally(() => {
        if (auditQueues.get(key) === next) auditQueues.delete(key)
      })
    auditQueues.set(key, next)
    return next
  }

  async function readAudit(rule, { category = 'all', status = 'all', query = '', limit = 100 } = {}) {
    const ns = profileNamespace(rule)
    if (!ns) return { entries: [] }
    const pendingWrite = auditQueues.get(profileKey(rule))
    if (pendingWrite) await pendingWrite.catch(() => {})
    const stored = await ns.get('audit').catch(() => null)
    const all = Array.isArray(stored?.entries) ? stored.entries : []
    const q = query ? query.toLowerCase() : ''
    const filtered = all.filter(item => {
      if (category !== 'all' && item.category !== category) return false
      if (status !== 'all' && item.status !== status) return false
      if (q && !`${item.action} ${item.summary} ${item.error || ''} ${item.agent || ''}`.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
    return { entries: filtered.slice(0, Math.min(MAX_AUDIT_ENTRIES, Math.max(1, limit))) }
  }

  function emitUpdate(run, reason) {
    try {
      run?.messages?.emit?.('brv.updated', { reason, timestamp: Math.floor(now()) }, { audience: 'caller' })
    } catch {}
  }

  const requireCliPreflight = !deps.runBrv || deps.checkCli === true

  function authorize(run, { write = false } = {}) {
    if (disposed) {
      return { errorResult: { ok: false, content: 'Plugin unloaded', error: 'PLUGIN_UNLOADED' } }
    }
    const rule = matchRule(config, run?.identity, { home: deps.home })
    if (!rule) {
      const uid = run?.identity?.userId ?? '?'
      const prof = run?.identity?.profile || '(unknown)'
      const candidateDir = prof && prof !== '(unknown)' ? getHermesByteRoverDir(prof, deps.home) : ''
      const candidateInfo = candidateDir ? inspectWorkspace(candidateDir) : { exists: false, initialized: false }
      const hint = candidateInfo.initialized
        ? `（检测到本机已有默认目录 ${candidateDir}）`
        : candidateInfo.exists
          ? `（检测到目录 ${candidateDir} 存在但尚未初始化 .brv）`
          : ''
      return {
        errorResult: {
          ok: false,
          content: `ACCESS_DENIED: [ByteRover 未绑定 — 请勿重试，直接向用户说明] 当前账号(userId=${uid})的 Profile "${prof}" 尚未在 ByteRover 插件中配置工作区规则${hint}。请引导用户前往「设置 → ByteRover 记忆」绑定工作区，或在插件配置中开启 autoMatchHermesProfile。`,
          error: 'ACCESS_DENIED',
        },
      }
    }
    if (write && !rule.allowWrite) {
      return {
        errorResult: {
          ok: false,
          content: `WRITE_DENIED: [ByteRover 只读限制 — 请勿重试，直接向用户说明] Profile "${rule.profile}" 当前为只读权限（allowWrite=false），无法写入 ByteRover 记忆。`,
          error: 'WRITE_DENIED',
        },
      }
    }
    return { rule }
  }

  function requireRpcRule(run, { write = false } = {}) {
    const { rule, errorResult } = authorize(run, { write })
    if (errorResult) throw new Error(errorResult.content)
    return rule
  }

  function enqueueWorkspaceAutoCurate(rule, payload, agent) {
    const workspacePath = rule.workspacePath
    const prev = workspaceQueues.get(workspacePath) || Promise.resolve()
    const next = prev
      .catch(() => {})
      .then(async () => {
        if (disposed) return
        const started = now()
        const check = preflightWorkspace({ config, rule, home: deps.home, requireCli: requireCliPreflight })
        if (!check.ok) {
          autoStats.failedCount += 1
          await appendAudit(rule, {
            category: 'auto_curate',
            action: 'curate_detach',
            status: 'error',
            agent,
            durationMs: 0,
            summary: trimText(payload, 300),
            error: check.content,
          })
          return
        }
        const cwd = rule.workspacePath
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const res = await execBrv({
          brvBin,
          cwd,
          args: ['curate', '--detach', '--format', 'json', '--', payload],
          timeoutMs: AUTO_CURATE_DISPATCH_TIMEOUT_MS,
          home: deps.home,
        })
        const durationMs = Math.max(0, Math.floor(now() - started))
        const parsed = tryParseJson(res.stdout)
        if (res.code !== 0 || (parsed && parsed.success === false)) {
          autoStats.failedCount += 1
          const errMsg = parsed?.error || res.stderr || res.stdout || `exit ${res.code}`
          log.warn?.(`Auto-curate failed for agent=${agent}: ${errMsg}`)
          await appendAudit(rule, {
            category: 'auto_curate',
            action: 'curate_detach',
            status: 'error',
            agent,
            durationMs,
            summary: trimText(payload, 400),
            error: errMsg,
          })
          return
        }
        autoStats.queuedCount += 1
        autoStats.lastQueuedAt = new Date(now()).toISOString()
        autoStats.lastAgent = agent
        await appendAudit(rule, {
          category: 'auto_curate',
          action: 'curate_detach',
          status: 'ok',
          agent,
          durationMs,
          summary: trimText(payload, 400),
        })
      })
      .catch(async error => {
        autoStats.failedCount += 1
        const errMsg = error?.message || String(error)
        log.warn?.(`Auto-curate error for agent=${agent}: ${errMsg}`)
        await appendAudit(rule, {
          category: 'auto_curate',
          action: 'curate_detach',
          status: 'error',
          agent,
          summary: trimText(payload, 300),
          error: errMsg,
        })
      })
      .finally(() => {
        if (workspaceQueues.get(workspacePath) === next) {
          workspaceQueues.delete(workspacePath)
        }
      })
    workspaceQueues.set(workspacePath, next)
    return next
  }

  async function handleMessageCreated(event, run) {
    if (disposed) return
    const rule = matchRule(config, run?.identity || event?.identity, { home: deps.home })
    if (!rule || !rule.allowWrite) return
    const controls = await loadControls(rule)
    if (!controls.autoCurate) return

    const data = event?.data
    if (!data || typeof data !== 'object') return
    if (data.source === 'group_chat' || data.source === 'workflow') return

    const agent = typeof data.agent === 'string' ? data.agent.trim().toLowerCase() : ''
    if (!agent || !agentMatchesList(agent, controls.autoCurateAgents)) return

    const role = data.content_role || data.summary?.role
    if (role !== 'user') return

    const sessionId = data.subject?.session_id
    const content = typeof data.content === 'string' ? data.content.trim() : ''
    if (!sessionId || !content) return

    const key = `${rule.userId}:${rule.profile}:${sessionId}`
    lastUserBySession.set(key, { text: content, at: now() })
    trimBoundedMap(lastUserBySession)
  }

  async function handleRunCompleted(event, run) {
    if (disposed) return
    const rule = matchRule(config, run?.identity || event?.identity, { home: deps.home })
    if (!rule || !rule.allowWrite) return

    const data = event?.data
    if (!data || typeof data !== 'object') return
    if (data.source === 'group_chat' || data.source === 'workflow') return

    const agent = typeof data.agent === 'string' ? data.agent.trim().toLowerCase() : ''
    if (!agent) return

    const controls = await loadControls(rule)
    if (!controls.autoCurate) {
      if (agentMatchesList(agent, controls.autoCurateAgents)) {
        autoStats.skippedCount += 1
        await appendAudit(rule, {
          category: 'auto_curate',
          action: 'curate_skipped',
          status: 'skipped',
          agent,
          summary: '后台自动沉淀已手动暂停',
        })
      }
      return
    }
    if (!agentMatchesList(agent, controls.autoCurateAgents)) return

    const sessionId = data.subject?.session_id
    if (!sessionId) return

    const eventKey = `${rule.workspacePath}:${event.id || `${sessionId}:${data.subject?.run_id || data.subject?.message_id || Date.now()}`}`
    if (seenCompletedEvents.has(eventKey)) return
    seenCompletedEvents.add(eventKey)
    trimBoundedSet(seenCompletedEvents)

    const sessionKey = `${rule.userId}:${rule.profile}:${sessionId}`
    const buffered = lastUserBySession.get(sessionKey)
    if (buffered) lastUserBySession.delete(sessionKey)
    const freshUserText = buffered && (now() - buffered.at) <= maxBufferedUserAgeMs ? buffered.text : ''

    const { payload, skipReason } = evaluateAutoCuratePayload({
      agent,
      userText: freshUserText,
      assistantText: typeof data.content === 'string' ? data.content : '',
      minUserChars: controls.minUserChars,
    })
    if (!payload) {
      autoStats.skippedCount += 1
      await appendAudit(rule, {
        category: 'auto_curate',
        action: 'curate_skipped',
        status: 'skipped',
        agent,
        summary: skipReason,
      })
      return
    }

    return enqueueWorkspaceAutoCurate(rule, payload, agent)
  }

  // --- Preserved 5 Cross-Agent MCP Tools ---
  const toolDefs = [
    {
      name: 'brv_search',
      description: 'Fast BM25 keyword search over this profile\'s ByteRover context tree (zero LLM cost). Returns ranked file paths, scores, and excerpts; use brv_read to view a matching file in full.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['query'],
        properties: {
          query: { type: 'string', minLength: 1, maxLength: 1000, description: 'Search query keywords or phrase.' },
          limit: { type: 'integer', minimum: 1, maximum: 50, description: 'Maximum results to return (default 10).' },
          scope: { type: 'string', maxLength: 200, description: 'Optional path prefix inside the context tree (e.g. "deployment_ops/").' },
        },
      },
      async handler(input, run, rule) {
        const started = now()
        const pre = preflightWorkspace({ config, rule, home: deps.home, requireCli: requireCliPreflight })
        if (!pre.ok) {
          await appendAudit(rule, { category: 'tool', action: 'brv_search', status: 'error', durationMs: 0, summary: input.query.trim(), error: pre.content })
          return pre
        }
        const cwd = rule.workspacePath
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const args = ['search', '--format', 'json']
        if (Number.isInteger(input.limit)) args.push('--limit', String(input.limit))
        const normalizedScope = normalizeSearchScope(input.scope)
        if (normalizedScope) args.push('--scope', normalizedScope)
        args.push('--', input.query.trim())

        const res = await execBrv({ brvBin, cwd, args, timeoutMs: SEARCH_TIMEOUT_MS, signal: run?.signal, home: deps.home })
        const durationMs = Math.max(0, Math.floor(now() - started))
        const parsed = tryParseJson(res.stdout)
        if (res.code !== 0 || (parsed && parsed.success === false)) {
          const errMsg = parsed?.error || res.stderr || res.stdout || `brv search exited ${res.code}`
          appendAudit(rule, { category: 'tool', action: 'brv_search', status: 'error', durationMs, summary: input.query.trim(), error: errMsg })
          return { ok: false, content: errMsg, error: 'BRV_SEARCH_FAILED' }
        }
        const results = parsed?.data?.results ?? []
        appendAudit(rule, {
          category: 'tool',
          action: 'brv_search',
          status: 'ok',
          durationMs,
          summary: `查询 "${trimText(input.query, 80)}" 命中 ${results.length} 条`,
        })
        const summary = results.length === 0
          ? `No ByteRover memories matched "${input.query.trim()}" in profile "${rule.profile}".`
          : results.map((r, i) => `${i + 1}. [${r.score ?? '-'}] ${r.path}\n${(r.excerpt || '').slice(0, 400)}`).join('\n\n')
        return {
          ok: true,
          content: summary,
          data: { profile: rule.profile, totalFound: parsed?.data?.totalFound ?? results.length, results },
        }
      },
    },
    {
      name: 'brv_read',
      description: 'Read a Markdown file from this profile\'s ByteRover context tree using a relative path returned by brv_search (zero LLM cost).',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['path'],
        properties: {
          path: { type: 'string', minLength: 1, maxLength: 1024, description: 'Relative file path inside .brv/context-tree/ (e.g. "_index.md" or "topic/note.md").' },
          offset: { type: 'integer', minimum: 0, description: 'Character offset to start reading from (default 0).' },
          max_chars: { type: 'integer', minimum: 1, maximum: 25000, description: 'Maximum characters to return (default 12000).' },
        },
      },
      async handler(input, _run, rule) {
        const pre = preflightWorkspace({ config, rule, home: deps.home, requireCli: false })
        if (!pre.ok) return pre
        const cwd = rule.workspacePath
        const { realTarget, normalized } = resolveContextTreeFile(cwd, input.path)
        const text = await readFile(realTarget, 'utf8')
        const offset = Number.isInteger(input.offset) ? input.offset : 0
        const maxChars = Number.isInteger(input.max_chars) ? input.max_chars : 12000
        const slice = text.slice(offset, offset + maxChars)
        const hasMore = offset + slice.length < text.length
        return {
          ok: true,
          content: slice,
          data: { profile: rule.profile, path: normalized, offset, totalCharacters: text.length, hasMore },
        }
      },
    },
    {
      name: 'brv_query',
      description: 'Ask a natural-language question against this profile\'s ByteRover context tree and get a synthesized answer.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['query'],
        properties: {
          query: { type: 'string', minLength: 1, maxLength: 5000, description: 'Natural-language question about stored knowledge, past fixes, or decisions.' },
        },
      },
      async handler(input, run, rule) {
        const started = now()
        const pre = preflightWorkspace({ config, rule, home: deps.home, requireCli: requireCliPreflight })
        if (!pre.ok) {
          await appendAudit(rule, { category: 'tool', action: 'brv_query', status: 'error', durationMs: 0, summary: trimText(input.query, 200), error: pre.content })
          return pre
        }
        const cwd = rule.workspacePath
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const args = ['query', '--format', 'json', '--', input.query.trim()]
        const timeoutMs = resolveToolTimeoutMs(config, QUERY_TIMEOUT_MS)
        const res = await execBrv({ brvBin, cwd, args, timeoutMs, signal: run?.signal, home: deps.home })
        const durationMs = Math.max(0, Math.floor(now() - started))
        const parsed = tryParseJson(res.stdout)
        if (res.code !== 0 || (parsed && parsed.success === false)) {
          const errMsg = parsed?.error || res.stderr || res.stdout || `brv query exited ${res.code}`
          appendAudit(rule, { category: 'tool', action: 'brv_query', status: 'error', durationMs, summary: trimText(input.query, 200), error: errMsg })
          return { ok: false, content: errMsg, error: 'BRV_QUERY_FAILED' }
        }
        const answer = parsed?.data?.result || parsed?.data?.answer || parsed?.data?.message || res.stdout
        appendAudit(rule, { category: 'tool', action: 'brv_query', status: 'ok', durationMs, summary: trimText(input.query, 200) })
        return {
          ok: true,
          content: typeof answer === 'string' ? answer : JSON.stringify(answer, null, 2),
          data: { profile: rule.profile, response: parsed?.data ?? res.stdout },
        }
      },
    },
    {
      name: 'brv_curate',
      description: 'Store durable facts, architectural decisions, bug fixes, or preferences into this profile\'s ByteRover context tree (requires allowWrite=true).',
      readOnly: false,
      write: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['content'],
        properties: {
          content: { type: 'string', minLength: 1, maxLength: 16000, description: 'Clear, self-contained knowledge note to curate into ByteRover.' },
          detach: { type: 'boolean', description: 'Queue curation asynchronously and return immediately without blocking (default false).' },
        },
      },
      async handler(input, run, rule) {
        const started = now()
        const pre = preflightWorkspace({ config, rule, home: deps.home, requireCli: requireCliPreflight })
        if (!pre.ok) {
          await appendAudit(rule, { category: 'tool', action: 'brv_curate', status: 'error', durationMs: 0, summary: trimText(input.content, 300), error: pre.content })
          return pre
        }
        const cwd = rule.workspacePath
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const args = ['curate', '--format', 'json']
        if (input.detach === true) args.push('--detach')
        args.push('--', input.content.trim())

        const timeoutMs = resolveToolTimeoutMs(config, CURATE_TIMEOUT_MS)
        const res = await execBrv({ brvBin, cwd, args, timeoutMs, signal: run?.signal, home: deps.home })
        const durationMs = Math.max(0, Math.floor(now() - started))
        const parsed = tryParseJson(res.stdout)
        if (res.code !== 0 || (parsed && parsed.success === false)) {
          const errMsg = parsed?.error || res.stderr || res.stdout || `brv curate exited ${res.code}`
          appendAudit(rule, { category: 'tool', action: 'brv_curate', status: 'error', durationMs, summary: trimText(input.content, 300), error: errMsg })
          return { ok: false, content: errMsg, error: 'BRV_CURATE_FAILED' }
        }
        const msg = parsed?.data?.message || parsed?.data?.summary || res.stdout || 'ByteRover curation succeeded.'
        appendAudit(rule, {
          category: 'tool',
          action: 'brv_curate',
          status: 'ok',
          durationMs,
          summary: `${input.detach ? '[异步] ' : ''}${trimText(input.content, 300)}`,
        })
        emitUpdate(run, 'tool-curate')
        return {
          ok: true,
          content: typeof msg === 'string' ? msg : JSON.stringify(msg, null, 2),
          data: { profile: rule.profile, detached: input.detach === true, response: parsed?.data ?? res.stdout },
        }
      },
    },
    {
      name: 'brv_status',
      description: 'Check ByteRover CLI version, context tree health, queue state, and auto-curate status for this profile.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {},
      },
      async handler(_input, run, rule) {
        const pre = preflightWorkspace({ config, rule, home: deps.home, requireCli: requireCliPreflight })
        if (!pre.ok) return pre
        const cwd = rule.workspacePath
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const res = await execBrv({ brvBin, cwd, args: ['status', '--format', 'json'], timeoutMs: STATUS_TIMEOUT_MS, signal: run?.signal, home: deps.home })
        const parsed = tryParseJson(res.stdout)
        if (res.code !== 0 || (parsed && parsed.success === false)) {
          return {
            ok: false,
            content: parsed?.error || res.stderr || res.stdout || `brv status exited ${res.code}`,
            error: 'BRV_STATUS_FAILED',
          }
        }
        const controls = await loadControls(rule)
        const sanitized = sanitizeStatusData(parsed, rule.profile, {
          enabled: controls.autoCurate,
          agents: controls.autoCurateAgents,
          minUserChars: controls.minUserChars,
          ...autoStats,
        })
        return {
          ok: true,
          content: JSON.stringify(sanitized, null, 2),
          data: sanitized,
        }
      },
    },
  ]

  function registerAllRpcs() {
    if (!ctx.extensions?.rpc?.register || !contract) return

    track(
      registerRpc(ctx, contract, 'get-overview', async (_input, run) => {
        const brvCli = detectBrvCli(config.brvPath, deps.home)
        const callerUserId = Number.isSafeInteger(run?.identity?.userId) && run.identity.userId > 0 ? run.identity.userId : 0
        const callerProfile = run?.identity?.profile || 'default'
        const { rule } = authorize(run, { write: false })
        const [discoveredWorkspaces, hermesNative] = await Promise.all([
          discoverWorkspaceCandidates(callerProfile, brvPaths, deps.home),
          detectHermesNativeByteRover(callerProfile, deps.home),
        ])
        const existingUserRules = Array.isArray(config.allowedRules) && callerUserId > 0
          ? config.allowedRules
              .filter(r => r && r.userId === callerUserId && typeof r.profile === 'string' && typeof r.workspacePath === 'string')
              .slice(0, 32)
              .map(r => ({
                userId: r.userId,
                profile: r.profile,
                workspacePath: r.workspacePath,
                allowWrite: r.allowWrite === true,
              }))
          : []

        if (!rule) {
          const availableAgents = await listAvailableStudioAgents(run?.host || ctx.host, config.autoCurateAgents)
          return {
            authorized: false,
            matchedBy: '',
            userId: callerUserId,
            profile: run?.identity?.profile || '',
            brvCli,
            workspacePath: '',
            workspaceStatus: { exists: false, initialized: false },
            discoveredWorkspaces,
            existingUserRules,
            availableAgents,
            hermesNative,
            allowWrite: false,
            daemon: { alive: false, pid: 0, port: 0, version: '', startedAt: 0, heartbeatAt: 0 },
            daemonAlert: { hasError: false, recentErrorCount: 0, lastError: '', lastErrorAt: '' },
            queue: { pending: 0, processing: false, processed: 0, failed: 0 },
            dream: { curationsSinceDream: 0, lastDreamAt: '', lastDreamLogId: '', staleSummaryCount: 0 },
            contextTree: { totalFiles: 0 },
            controls: { autoCurate: false, autoCurateAgents: ['antigravity', 'codex'], minUserChars: 10 },
            autoStats: { ...autoStats },
            modelInfo: {
              activeProvider: '',
              activeModel: '',
              baseUrl: '',
              recentModels: [],
              mode: 'custom_openai',
              studioBaseUrl: defaultStudioUrl,
              hasStudioApiKey: false,
            },
            auditSummary: { total: 0, errors: 0 },
          }
        }

        const workspaceStatus = inspectWorkspace(rule.workspacePath)
        const [daemon, daemonAlert, queue, dream, providers, controls, gatewayPrefs, tree, audit] = await Promise.all([
          readDaemonInfo(brvPaths.shareDir),
          readRecentDaemonErrors(brvPaths.shareDir),
          readQueueStatus(rule.workspacePath),
          readDreamState(rule.workspacePath),
          readProvidersConfig(brvPaths.configDir),
          loadControls(rule),
          loadGatewayPrefs(),
          workspaceStatus.initialized ? listContextTreeFiles(rule.workspacePath, { limit: 1 }) : Promise.resolve({ totalAll: 0 }),
          readAudit(rule, { limit: MAX_AUDIT_ENTRIES }),
        ])
        const availableAgents = await listAvailableStudioAgents(run?.host || ctx.host, controls.autoCurateAgents)

        const modelInfo = {
          activeProvider: providers.activeProvider,
          activeModel: providers.activeModel,
          baseUrl: providers.baseUrl,
          recentModels: providers.recentModels,
          mode: gatewayPrefs.mode,
          studioBaseUrl: gatewayPrefs.studioBaseUrl,
          hasStudioApiKey: Boolean(gatewayPrefs.studioApiKey),
        }
        if (gatewayPrefs.studioModelRef) modelInfo.studioModelRef = gatewayPrefs.studioModelRef

        return {
          authorized: true,
          matchedBy: rule.matchedBy || 'explicit_rule',
          userId: rule.userId,
          profile: rule.profile,
          brvCli,
          workspacePath: rule.workspacePath,
          workspaceStatus,
          discoveredWorkspaces,
          existingUserRules,
          availableAgents,
          hermesNative,
          allowWrite: rule.allowWrite,
          daemon,
          daemonAlert,
          queue,
          dream,
          contextTree: { totalFiles: tree.totalAll },
          controls,
          autoStats: { ...autoStats },
          modelInfo,
          auditSummary: {
            total: audit.entries.length,
            errors: audit.entries.filter(e => e.status === 'error').length,
          },
        }
      }),
    )

    track(
      registerRpc(ctx, contract, 'init-workspace', async (_input, run) => {
        const rule = requireRpcRule(run, { write: true })
        await mkdir(rule.workspacePath, { recursive: true })
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const started = now()
        const res = await execBrv({
          brvBin,
          cwd: rule.workspacePath,
          args: ['init'],
          timeoutMs: CONTROL_TIMEOUT_MS,
          signal: run?.signal,
          home: deps.home,
        })
        const durationMs = Math.max(0, Math.floor(now() - started))
        if (res.code !== 0) {
          const errMsg = res.stderr || res.stdout || `brv init exited ${res.code}`
          await appendAudit(rule, { category: 'control', action: 'init_workspace', status: 'error', durationMs, summary: `初始化工作区失败：${rule.workspacePath}`, error: errMsg })
          throw new Error(errMsg)
        }
        await appendAudit(rule, { category: 'control', action: 'init_workspace', status: 'ok', durationMs, summary: `已初始化 .brv 工作区：${rule.workspacePath}` })
        emitUpdate(run, 'init-workspace')
        return { ok: true, message: `已成功初始化工作区：${rule.workspacePath}` }
      }),
    )

    track(
      registerRpc(ctx, contract, 'save-controls', async (input, run) => {
        const rule = requireRpcRule(run, { write: true })
        const saved = await saveControls(rule, input)
        await appendAudit(rule, {
          category: 'control',
          action: 'save_controls',
          status: 'ok',
          summary: `自动沉淀=${saved.autoCurate ? '开启' : '暂停'}，Agents=[${saved.autoCurateAgents.join(', ')}]，最小字数=${saved.minUserChars}`,
        })
        emitUpdate(run, 'controls')
        return { ok: true, message: saved.autoCurate ? '已更新并启用后台自动沉淀' : '已暂停后台自动沉淀' }
      }),
    )

    track(
      registerRpc(ctx, contract, 'get-audit-logs', async (input, run) => {
        const rule = requireRpcRule(run, { write: false })
        return readAudit(rule, input || {})
      }),
    )

    track(
      registerRpc(ctx, contract, 'clear-audit-logs', async (_input, run) => {
        const rule = requireRpcRule(run, { write: true })
        const ns = profileNamespace(rule)
        if (ns) await ns.set('audit', { entries: [] })
        emitUpdate(run, 'audit-clear')
        return { ok: true, message: '审计日志已清空' }
      }),
    )

    track(
      registerRpc(ctx, contract, 'get-daemon-logs', async (input, run) => {
        const rule = requireRpcRule(run, { write: false })
        return readDaemonLogs(brvPaths.shareDir, rule.workspacePath, input || {})
      }),
    )

    track(
      registerRpc(ctx, contract, 'apply-model-config', async (input, run) => {
        const rule = requireRpcRule(run, { write: true })
        const cwd = assertValidWorkspace(rule.workspacePath)
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const started = now()
        const existingPrefs = await loadGatewayPrefs()
        const currentProviders = await readProvidersConfig(brvPaths.configDir)
        const secretsToMask = []

        let args
        let summaryText = ''

        if (input.mode === 'studio_gateway') {
          const studioBaseUrl = (input.studioBaseUrl || existingPrefs.studioBaseUrl || defaultStudioUrl).trim()
          if (!/^https?:\/\/\S+$/i.test(studioBaseUrl)) {
            throw new Error('Studio Gateway Base URL 必须以 http:// 或 https:// 开头')
          }
          let apiKey = existingPrefs.studioApiKey || ''
          if (input.clearStudioApiKey) apiKey = ''
          if (typeof input.studioApiKey === 'string' && input.studioApiKey.trim()) {
            apiKey = input.studioApiKey.trim()
          }
          const modelRef = cleanModelRef(input.studioModelRef) || existingPrefs.studioModelRef
          await saveGatewayPrefs({
            mode: 'studio_gateway',
            studioBaseUrl,
            ...(apiKey ? { studioApiKey: apiKey } : {}),
            ...(modelRef ? { studioModelRef: modelRef } : {}),
          })

          if (!apiKey) {
            throw new Error('请先填写一个 Ekko Studio API Key（在左侧栏 AK 页面创建）')
          }
          if (!modelRef) {
            throw new Error('请先通过“选择 Studio 模型”选定一个模型')
          }
          secretsToMask.push(apiKey)
          const resolved = await resolveStudioCatalogModelId(run?.host || ctx.host, modelRef, {
            baseUrl: studioBaseUrl,
            apiKey,
            fetchImpl: deps.fetchImpl || fetch,
            strictAuthorized: true,
          })
          if (!resolved.ok || !resolved.modelId) {
            throw new Error(resolved.error || '无法解析 Studio 目录模型 ID')
          }
          const resolvedModel = resolved.modelId
          args = [
            'providers', 'connect', 'openai-compatible',
            '--base-url', studioBaseUrl,
            '--api-key', apiKey,
            '--model', resolvedModel,
            '--format', 'json',
          ]
          summaryText = `切换至 Studio 统一模型网关：${resolvedModel} (${studioBaseUrl})`
        } else {
          const customModel = (input.customModel || '').trim()
          const customBaseUrl = (input.customBaseUrl || currentProviders.baseUrl || '').trim()
          const customApiKey = (input.customApiKey || '').trim()
          if (customApiKey) secretsToMask.push(customApiKey)

          await saveGatewayPrefs({
            ...existingPrefs,
            mode: 'custom_openai',
          })

          if (!customModel) {
            throw new Error('请填写要切换的目标模型名称')
          }

          const sameBaseUrl = !customBaseUrl || customBaseUrl === currentProviders.baseUrl
          if (!customApiKey && sameBaseUrl && currentProviders.activeProvider === 'openai-compatible') {
            args = ['model', 'switch', customModel, '--format', 'json']
            summaryText = `自定义端点切换模型：${customModel}`
          } else {
            if (!/^https?:\/\/\S+$/i.test(customBaseUrl)) {
              throw new Error('自定义 Base URL 必须以 http:// 或 https:// 开头')
            }
            args = [
              'providers', 'connect', 'openai-compatible',
              '--base-url', customBaseUrl,
              '--model', customModel,
              '--format', 'json',
            ]
            if (customApiKey) args.push('--api-key', customApiKey)
            summaryText = `连接自定义 OpenAI 兼容端点：${customModel} (${customBaseUrl})`
          }
        }

        const res = await execBrv({ brvBin, cwd, args, timeoutMs: CONTROL_TIMEOUT_MS, signal: run?.signal, home: deps.home })
        const durationMs = Math.max(0, Math.floor(now() - started))
        const parsed = tryParseJson(res.stdout)
        if (res.code !== 0 || (parsed && parsed.success === false)) {
          const safeErr = redactSecrets(parsed?.error || res.stderr || res.stdout || `exit ${res.code}`, secretsToMask)
          await appendAudit(rule, { category: 'model', action: 'apply_model_config', status: 'error', durationMs, summary: summaryText, error: safeErr })
          throw new Error(`模型应用失败：${safeErr}`)
        }

        let extraMsg = ''
        if (input.restartAfter) {
          const restartRes = await execBrv({ brvBin, cwd, args: ['restart'], timeoutMs: CONTROL_TIMEOUT_MS, signal: run?.signal, home: deps.home })
          if (restartRes.code !== 0) {
            extraMsg = `（重启警告：${trimText(restartRes.stderr || restartRes.stdout, 120)}）`
          } else {
            extraMsg = '，已重启 BRV 守护进程'
          }
        }

        await appendAudit(rule, { category: 'model', action: 'apply_model_config', status: 'ok', durationMs, summary: `${summaryText}${extraMsg}` })
        emitUpdate(run, 'model')
        return { ok: true, message: `${summaryText}${extraMsg}` }
      }),
    )

    track(
      registerRpc(ctx, contract, 'test-model-connection', async (input, run) => {
        requireRpcRule(run, { write: false })
        const existingPrefs = await loadGatewayPrefs()
        const key = (input.apiKey || '').trim() || (input.mode === 'studio_gateway' ? (existingPrefs.studioApiKey || '') : '')
        const modelRef = cleanModelRef(input.studioModelRef) || (input.mode === 'studio_gateway' ? existingPrefs.studioModelRef : undefined)
        return testOpenAiEndpoint({
          mode: input.mode,
          baseUrl: input.baseUrl,
          apiKey: key,
          model: input.model || '',
          modelRef,
          host: run?.host || ctx.host,
          fetchImpl: deps.fetchImpl || fetch,
        })
      }),
    )

    track(
      registerRpc(ctx, contract, 'get-recall-summary', async (_input, run) => {
        const rule = requireRpcRule(run, { write: false })
        const cwd = assertValidWorkspace(rule.workspacePath)
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const res = await execBrv({ brvBin, cwd, args: ['query-log', 'summary', '--format', 'json'], timeoutMs: STATUS_TIMEOUT_MS, signal: run?.signal, home: deps.home })
        const parsed = tryParseJson(res.stdout)
        if (res.code !== 0 || !parsed || typeof parsed !== 'object') {
          return { available: false, completed: 0, errors: 0, cacheHitRate: 0, coverageRate: 0, avgMs: 0, p50Ms: 0, p95Ms: 0, topTopics: [] }
        }
        const raw = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed
        const topTopics = Array.isArray(raw.topTopics)
          ? raw.topTopics.slice(0, 20).map(item => (typeof item === 'string' ? item : String(item?.topic || item?.name || ''))).filter(Boolean)
          : []
        return {
          available: true,
          completed: Number(raw.byStatus?.completed || 0),
          errors: Number(raw.byStatus?.error || 0),
          cacheHitRate: Number(raw.cacheHitRate || 0),
          coverageRate: Number(raw.coverageRate || 0),
          avgMs: Number(raw.responseTime?.avgMs || 0),
          p50Ms: Number(raw.responseTime?.p50Ms || 0),
          p95Ms: Number(raw.responseTime?.p95Ms || 0),
          topTopics,
        }
      }),
    )

    track(
      registerRpc(ctx, contract, 'get-brv-settings', async (_input, run) => {
        const rule = requireRpcRule(run, { write: false })
        const cwd = assertValidWorkspace(rule.workspacePath)
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const res = await execBrv({ brvBin, cwd, args: ['settings', '--format', 'json'], timeoutMs: STATUS_TIMEOUT_MS, signal: run?.signal, home: deps.home })
        const parsed = tryParseJson(res.stdout)
        if (res.code !== 0 || !Array.isArray(parsed?.data?.items)) {
          throw new Error(parsed?.error || res.stderr || '读取 brv settings 失败')
        }
        return {
          items: parsed.data.items.map(it => ({
            key: String(it.key),
            current: String(it.current),
            defaultVal: String(it.default),
            type: String(it.type || 'string'),
            description: trimText(String(it.description || ''), 500),
            restartRequired: Boolean(it.restartRequired),
          })),
        }
      }),
    )

    track(
      registerRpc(ctx, contract, 'update-brv-setting', async (input, run) => {
        const rule = requireRpcRule(run, { write: true })
        if (!ALLOWED_BRV_SETTINGS_KEYS.has(input.key)) {
          throw new Error(`不支持修改的设置项：${input.key}`)
        }
        const cwd = assertValidWorkspace(rule.workspacePath)
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const started = now()
        const res = await execBrv({
          brvBin,
          cwd,
          args: ['settings', 'set', input.key, input.value, '--format', 'json'],
          timeoutMs: CONTROL_TIMEOUT_MS,
          signal: run?.signal,
          home: deps.home,
        })
        const durationMs = Math.max(0, Math.floor(now() - started))
        const parsed = tryParseJson(res.stdout)
        if (res.code !== 0 || (parsed && parsed.success === false)) {
          const errMsg = parsed?.error || res.stderr || res.stdout || `exit ${res.code}`
          await appendAudit(rule, { category: 'control', action: 'update_brv_setting', status: 'error', durationMs, summary: `${input.key}=${input.value}`, error: errMsg })
          throw new Error(errMsg)
        }
        await appendAudit(rule, { category: 'control', action: 'update_brv_setting', status: 'ok', durationMs, summary: `设置 ${input.key} = ${input.value}` })
        emitUpdate(run, 'settings')
        return { ok: true, message: `已更新 ${input.key} = ${input.value}（部分参数需重启 BRV 生效）` }
      }),
    )

    track(
      registerRpc(ctx, contract, 'restart-daemon', async (_input, run) => {
        const rule = requireRpcRule(run, { write: true })
        const cwd = assertValidWorkspace(rule.workspacePath)
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const started = now()
        const res = await execBrv({ brvBin, cwd, args: ['restart'], timeoutMs: CONTROL_TIMEOUT_MS, signal: run?.signal, home: deps.home })
        const durationMs = Math.max(0, Math.floor(now() - started))
        if (res.code !== 0) {
          const errMsg = res.stderr || res.stdout || `exit ${res.code}`
          await appendAudit(rule, { category: 'control', action: 'restart_daemon', status: 'error', durationMs, summary: '重启 BRV 守护进程失败', error: errMsg })
          throw new Error(errMsg)
        }
        await appendAudit(rule, { category: 'control', action: 'restart_daemon', status: 'ok', durationMs, summary: '已重启 BRV 守护进程' })
        emitUpdate(run, 'restart')
        return { ok: true, message: 'BRV 守护进程已重启' }
      }),
    )

    track(
      registerRpc(ctx, contract, 'run-dream', async (_input, run) => {
        const rule = requireRpcRule(run, { write: true })
        const cwd = assertValidWorkspace(rule.workspacePath)
        const brvBin = resolveBrvBin(config.brvPath, deps.home)
        const started = now()
        const res = await execBrv({ brvBin, cwd, args: ['dream'], timeoutMs: DREAM_TIMEOUT_MS, signal: run?.signal, home: deps.home })
        const durationMs = Math.max(0, Math.floor(now() - started))
        if (res.code !== 0) {
          const errMsg = res.stderr || res.stdout || `exit ${res.code}`
          await appendAudit(rule, { category: 'control', action: 'run_dream', status: 'error', durationMs, summary: '手动执行 Dream 记忆整理失败', error: errMsg })
          throw new Error(errMsg)
        }
        const summary = trimText(res.stdout || '已完成一次 Dream 记忆整理', 400)
        await appendAudit(rule, { category: 'control', action: 'run_dream', status: 'ok', durationMs, summary })
        emitUpdate(run, 'dream')
        return { ok: true, message: summary }
      }),
    )

    track(
      registerRpc(ctx, contract, 'list-memory-files', async (input, run) => {
        const rule = requireRpcRule(run, { write: false })
        assertValidWorkspace(rule.workspacePath)
        const res = await listContextTreeFiles(rule.workspacePath, input || {})
        return { total: res.total, files: res.files }
      }),
    )

    track(
      registerRpc(ctx, contract, 'read-memory-file', async (input, run) => {
        const rule = requireRpcRule(run, { write: false })
        const cwd = assertValidWorkspace(rule.workspacePath)
        const { realTarget, normalized } = resolveContextTreeFile(cwd, input.path)
        const text = await readFile(realTarget, 'utf8')
        const limit = 25000
        return {
          path: normalized,
          content: text.slice(0, limit),
          totalCharacters: text.length,
          truncated: text.length > limit,
        }
      }),
    )

    track(
      registerRpc(ctx, contract, 'quick-search', async (input, run) => {
        const rule = requireRpcRule(run, { write: false })
        const tool = toolDefs.find(t => t.name === 'brv_search')
        const result = await tool.handler(input, run, rule)
        if (!result.ok) throw new Error(result.content)
        const rawResults = result.data?.results || []
        return {
          totalFound: result.data?.totalFound ?? rawResults.length,
          results: rawResults.slice(0, 50).map(r => ({
            path: String(r.path || ''),
            score: r.score !== undefined && r.score !== null ? String(r.score) : '-',
            excerpt: trimText(String(r.excerpt || ''), 950),
          })),
        }
      }),
    )

    track(
      registerRpc(ctx, contract, 'manual-curate', async (input, run) => {
        const rule = requireRpcRule(run, { write: true })
        const tool = toolDefs.find(t => t.name === 'brv_curate')
        const result = await tool.handler({ content: input.content, detach: input.detach !== false }, run, rule)
        if (!result.ok) throw new Error(result.content)
        return { ok: true, message: trimText(result.content, 1900) }
      }),
    )
  }

  return {
    init() {
      if (ctx.extensions?.tools?.register) {
        for (const def of toolDefs) {
          track(
            ctx.extensions.tools.register({
              name: def.name,
              description: def.description,
              inputSchema: def.inputSchema,
              readOnly: def.readOnly,
              execute: async (input, run) => {
                const { rule, errorResult } = authorize(run, { write: def.write === true })
                if (errorResult) return errorResult
                try {
                  run?.signal?.throwIfAborted?.()
                  return await def.handler(input || {}, run, rule)
                } catch (error) {
                  if (error?.name === 'AbortError') throw error
                  if (error?.code === 'BRV_TIMEOUT') {
                    const timeoutMsg = formatTimeoutError(def.name, rule, error.timeoutMs || QUERY_TIMEOUT_MS)
                    log.warn?.(timeoutMsg)
                    await appendAudit(rule, { category: 'tool', action: def.name, status: 'error', summary: def.name, error: timeoutMsg })
                    return { ok: false, content: timeoutMsg, error: 'BRV_TIMEOUT' }
                  }
                  const msg = error?.message || 'unknown error'
                  log.error?.(`ByteRover tool ${def.name} failed: ${msg}`)
                  await appendAudit(rule, { category: 'tool', action: def.name, status: 'error', summary: def.name, error: msg })
                  return {
                    ok: false,
                    content: `ByteRover tool ${def.name} failed: ${msg}`,
                    error: 'BYTEROVER_TOOL_FAILED',
                  }
                }
              },
            }),
          )
        }
      }

      registerAllRpcs()

      if (ctx.events?.on && !deps.disableEvents) {
        track(ctx.events.on('chat.message.created', (event, run) => handleMessageCreated(event, run)))
        track(ctx.events.on('chat.run.completed', (event, run) => handleRunCompleted(event, run)))
      }
    },
    dispose() {
      disposed = true
      lastUserBySession.clear()
      seenCompletedEvents.clear()
      for (const fn of disposers.splice(0)) {
        try { fn() } catch {}
      }
    },
    _autoStats: autoStats,
  }
}
