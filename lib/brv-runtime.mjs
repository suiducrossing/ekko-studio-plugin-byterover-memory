import { spawn } from 'node:child_process'
import { existsSync, realpathSync, statSync } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import { homedir, userInfo } from 'node:os'
import path from 'node:path'

export const SEARCH_TIMEOUT_MS = 12_000
export const STATUS_TIMEOUT_MS = 10_000
export const QUERY_TIMEOUT_MS = 30_000
export const CURATE_TIMEOUT_MS = 45_000
export const CONTROL_TIMEOUT_MS = 45_000
export const DREAM_TIMEOUT_MS = 90_000
export const AUTO_CURATE_DISPATCH_TIMEOUT_MS = 20_000
export const MAX_BUFFERED_USER_AGE_MS = 15 * 60 * 1000
const MAX_OUTPUT_BYTES = 1024 * 1024
const MAX_TURN_FIELD_CHARS = 2000
export const DEFAULT_AUTO_CURATE_AGENTS = ['antigravity', 'codex']
export const DEFAULT_MIN_USER_CHARS = 10
const MIN_ASSISTANT_CHARS = 20
const STUDIO_CONTEXT_BLOCK_RE = /<studio_(task_plan|session_tasks|interaction)_context>[\s\S]*?<\/studio_\1_context>/gi
const PURE_CONFIRMATION_CLAUSE_RE = /^(?:好的?|可以|行|中|嗯+|对|是的?|明白|收到|了解|知道了?|清楚了?|没问题|不客气|谢谢|多谢|感谢|辛苦了?|同意|确认|批准|继续|开始|动手|执行|就这么办|就这样|你来(?:改|做|弄|处理)?|按你说的(?:做|来|办)?|按这个(?:方案)?(?:做|来|办)?|按上面说的(?:做|来|办)?|ok(?:ay)?|yes|yep|yeah|sure|fine|cool|nice|great|got it|understood|sounds good|looks good|lgtm|go ahead|(?:please )?proceed|continue|do it|thanks?|thank you|confirmed|approved)(?:[吧呀啊呢了哦哈]|请|please)?$/i

export function resolveRealHome(explicitHome) {
  if (explicitHome) return path.resolve(explicitHome)
  const envHome = homedir()
  if (envHome.includes('/.hermes-web-ui/providers/') || envHome.includes('\\.hermes-web-ui\\providers\\')) {
    try {
      const real = userInfo().homedir
      if (real) return path.resolve(real)
    } catch {}
  }
  return path.resolve(envHome)
}

export function getDefaultBrvPaths(home) {
  const base = resolveRealHome(home)
  const configCandidates = []
  const shareCandidates = []

  if (process.platform === 'win32') {
    if (process.env.APPDATA) configCandidates.push(path.join(process.env.APPDATA, 'brv'))
    if (process.env.LOCALAPPDATA) shareCandidates.push(path.join(process.env.LOCALAPPDATA, 'brv'))
  } else if (process.platform === 'darwin') {
    configCandidates.push(path.join(base, 'Library', 'Application Support', 'brv'))
    shareCandidates.push(path.join(base, 'Library', 'Application Support', 'brv'))
  }
  if (!home && process.env.XDG_CONFIG_HOME) configCandidates.push(path.join(process.env.XDG_CONFIG_HOME, 'brv'))
  if (!home && process.env.XDG_DATA_HOME) shareCandidates.push(path.join(process.env.XDG_DATA_HOME, 'brv'))

  configCandidates.push(path.join(base, '.config', 'brv'))
  shareCandidates.push(path.join(base, '.local', 'share', 'brv'))

  return {
    configDir: configCandidates.find(p => existsSync(p)) || configCandidates[configCandidates.length - 1],
    shareDir: shareCandidates.find(p => existsSync(p)) || shareCandidates[shareCandidates.length - 1],
  }
}

export function detectBrvCli(configuredPath, home) {
  try {
    const resolved = resolveBrvBin(configuredPath, home)
    if (path.isAbsolute(resolved)) {
      return { available: existsSync(resolved), resolvedPath: resolved }
    }
    const pathDirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean)
    const names = process.platform === 'win32' ? ['brv.cmd', 'brv.exe', 'brv'] : ['brv']
    for (const dir of pathDirs) {
      for (const name of names) {
        const candidate = path.join(dir, name)
        if (existsSync(candidate)) return { available: true, resolvedPath: candidate }
      }
    }
    return { available: false, resolvedPath: resolved }
  } catch {
    return { available: false, resolvedPath: '' }
  }
}

export function getDefaultStudioGatewayUrl() {
  const port = process.env.HERMES_WEB_UI_PORT || process.env.PORT || '8648'
  return `http://127.0.0.1:${port}/api/ekko-studio/models/v1`
}

export function trimText(text, maxLength) {
  const value = typeof text === 'string' ? text.trim() : ''
  if (value.length <= maxLength) return value
  return `${value.slice(0, Math.max(0, maxLength - 3))}...`
}

export function redactSecrets(text, secrets = []) {
  let out = typeof text === 'string' ? text : String(text || '')
  for (const secret of secrets) {
    if (typeof secret === 'string' && secret.length >= 4) {
      out = out.split(secret).join('***')
    }
  }
  return out
}

export function resolveHermesHome(home) {
  const base = resolveRealHome(home)
  return !home && process.env.HERMES_HOME ? path.resolve(process.env.HERMES_HOME) : path.join(base, '.hermes')
}

export function normalizeProfileName(profile) {
  if (typeof profile !== 'string') return ''
  const trimmed = profile.trim()
  if (!trimmed || trimmed === '.' || trimmed === '..' || /[\\/\0]/.test(trimmed)) return ''
  return trimmed
}

export function getHermesByteRoverDir(profile, home) {
  const norm = normalizeProfileName(profile) || 'default'
  const hermesHome = resolveHermesHome(home)
  return norm === 'default'
    ? path.join(hermesHome, 'byterover')
    : path.join(hermesHome, 'profiles', norm, 'byterover')
}

export function inspectWorkspace(workspacePath) {
  if (typeof workspacePath !== 'string' || !path.isAbsolute(workspacePath)) {
    return { exists: false, initialized: false }
  }
  const exists = existsSync(workspacePath)
  const brvDir = path.join(workspacePath, '.brv')
  let initialized = false
  try {
    initialized = existsSync(brvDir) && statSync(brvDir).isDirectory()
  } catch {
    initialized = false
  }
  return { exists, initialized }
}

export async function detectHermesNativeByteRover(profile, home) {
  const norm = normalizeProfileName(profile) || 'default'
  const hermesHome = resolveHermesHome(home)
  const configPath = norm === 'default'
    ? path.join(hermesHome, 'config.yaml')
    : path.join(hermesHome, 'profiles', norm, 'config.yaml')
  try {
    const text = await readFile(configPath, 'utf8')
    const lines = text.split(/\r?\n/)
    let inMemory = false
    let inByterover = false
    let provider = ''
    let autoExtract = true
    for (const rawLine of lines) {
      const line = rawLine.replace(/#.*$/, '')
      if (!line.trim()) continue
      const indent = line.length - line.trimStart().length
      const trimmed = line.trim()
      if (indent === 0) {
        inMemory = trimmed === 'memory:'
        inByterover = false
        continue
      }
      if (!inMemory) continue
      if (indent <= 2) {
        inByterover = trimmed === 'byterover:' || trimmed === 'provider_config:'
        const provMatch = trimmed.match(/^provider\s*:\s*['"]?([A-Za-z0-9_-]+)['"]?\s*$/)
        if (provMatch) provider = provMatch[1].toLowerCase()
      } else if (inByterover) {
        const aeMatch = trimmed.match(/^auto_extract\s*:\s*['"]?([A-Za-z0-9_-]+)['"]?\s*$/)
        if (aeMatch) {
          const v = aeMatch[1].toLowerCase()
          if (['0', 'false', 'no', 'off'].includes(v)) autoExtract = false
          else if (['1', 'true', 'yes', 'on'].includes(v)) autoExtract = true
        }
      }
    }
    const enabled = provider === 'byterover'
    return { enabled, autoExtract: enabled ? autoExtract : false, configPath }
  } catch {
    return { enabled: false, autoExtract: false, configPath }
  }
}

export async function discoverWorkspaceCandidates(profile, brvPaths, home) {
  const norm = normalizeProfileName(profile) || 'default'
  const candidates = []
  const seen = new Set()

  const addCandidate = (wsPath, source, recommended) => {
    if (typeof wsPath !== 'string' || !path.isAbsolute(wsPath)) return
    const resolved = path.resolve(wsPath)
    if (seen.has(resolved)) return
    seen.add(resolved)
    const st = inspectWorkspace(resolved)
    candidates.push({
      path: resolved,
      source,
      exists: st.exists,
      initialized: st.initialized,
      recommended: Boolean(recommended),
    })
  }

  addCandidate(getHermesByteRoverDir(norm, home), 'hermes_profile', true)

  const registry = await readJsonSafe(path.join(brvPaths.shareDir, 'registry.json'), null)
  const projects = registry?.projects && typeof registry.projects === 'object' ? Object.values(registry.projects) : []
  const shareNorm = path.resolve(brvPaths.shareDir).replaceAll('\\', '/')
  for (const proj of projects) {
    const p = proj?.projectPath
    if (typeof p !== 'string' || !path.isAbsolute(p)) continue
    const pNorm = path.resolve(p).replaceAll('\\', '/')
    if (pNorm.startsWith(`${shareNorm}/`) || pNorm === shareNorm) continue
    addCandidate(p, 'brv_registry', false)
  }

  return candidates.slice(0, 20)
}

export function normalizeAgentId(raw) {
  if (typeof raw !== 'string') return ''
  return raw.trim().toLowerCase()
}

export function agentMatchesList(agent, allowedList) {
  const norm = normalizeAgentId(agent)
  if (!norm || !Array.isArray(allowedList)) return false
  const aliases = norm === 'ekko' || norm === 'ekko-agent' ? ['ekko', 'ekko-agent'] : [norm]
  for (const entry of allowedList) {
    const e = normalizeAgentId(entry)
    if (aliases.includes(e)) return true
  }
  return false
}

const FALLBACK_STUDIO_AGENTS = [
  { id: 'antigravity', name: 'Antigravity', installed: true, source: 'builtin' },
  { id: 'codex', name: 'Codex', installed: true, source: 'builtin' },
  { id: 'claude-code', name: 'Claude Code', installed: false, source: 'builtin' },
  { id: 'cursor', name: 'Cursor', installed: false, source: 'builtin' },
  { id: 'opencode', name: 'OpenCode', installed: false, source: 'builtin' },
  { id: 'ekko-agent', name: 'Ekko Agent', installed: true, source: 'builtin' },
  { id: 'hermes', name: 'Hermes', installed: true, source: 'builtin' },
]

export async function listAvailableStudioAgents(host, configuredAgents = []) {
  const map = new Map()
  let usedHost = false
  try {
    const res = await host?.agents?.list?.()
    const rawList = Array.isArray(res?.agents) ? res.agents : Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
    for (const item of rawList) {
      const rawId = typeof item === 'string' ? item : item?.id
      let id = normalizeAgentId(rawId)
      if (!id) continue
      if (id === 'ekko') id = 'ekko-agent'
      usedHost = true
      if (!map.has(id)) {
        map.set(id, {
          id,
          name: trimText(String(item?.name || item?.label || id), 80),
          installed: item?.installed !== false,
          source: trimText(String(item?.origin || item?.source || (id.startsWith('plugin:') ? 'plugin' : 'studio')), 40),
        })
      }
    }
  } catch {}

  if (!usedHost) {
    for (const a of FALLBACK_STUDIO_AGENTS) map.set(a.id, { ...a })
  } else {
    // Always make sure hermes is visible in the selector for explicit awareness
    if (!map.has('hermes')) {
      map.set('hermes', { id: 'hermes', name: 'Hermes', installed: true, source: 'studio' })
    }
  }

  for (const cfgId of configuredAgents || []) {
    const id = normalizeAgentId(cfgId)
    if (!id) continue
    const canonical = id === 'ekko' ? 'ekko-agent' : id
    if (!map.has(canonical)) {
      map.set(canonical, { id: canonical, name: canonical, installed: true, source: 'configured' })
    }
  }

  return [...map.values()].slice(0, 50)
}

export function resolveToolTimeoutMs(config, defaultMs) {
  const sec = config?.toolTimeoutSec
  if (Number.isInteger(sec) && sec >= 10 && sec <= 90) {
    return sec * 1000
  }
  return defaultMs
}

export function preflightWorkspace({ config, rule, home, requireCli = true }) {
  if (requireCli) {
    const cli = detectBrvCli(config?.brvPath, home)
    if (!cli.available) {
      return {
        ok: false,
        error: 'BRV_CLI_MISSING',
        content: `[ByteRover CLI 未安装 — 请勿重试，直接向用户说明] 服务端未找到 brv 可执行文件（检测路径：${cli.resolvedPath || 'PATH'}）。请引导用户在服务端运行 npm install -g byterover-cli 安装后再使用。`,
      }
    }
  }
  const st = inspectWorkspace(rule?.workspacePath)
  if (!st.initialized) {
    return {
      ok: false,
      error: 'BRV_WORKSPACE_UNINITIALIZED',
      content: `[ByteRover 工作区未初始化 — 请勿重试，直接向用户说明] 当前 Profile "${rule?.profile || 'default'}" 的工作区 "${rule?.workspacePath || '(未配置)'}" ${st.exists ? '缺少 .brv 初始化目录' : '目录不存在'}。请直接告知用户前往「设置 → ByteRover 记忆」点击「一键初始化 .brv」，或在终端进入该目录执行 brv init。`,
    }
  }
  return { ok: true }
}

export function formatTimeoutError(action, rule, timeoutMs) {
  const sec = Math.round(timeoutMs / 1000)
  return `[ByteRover 调用超时 — 请勿盲目重试，直接向用户说明] ${action} 在 ${sec}s 内未返回（Profile="${rule?.profile || ''}", workspace="${rule?.workspacePath || ''}"）。常见原因：BRV 守护进程卡住、工作区 .brv 未就绪，或配置的记忆模型网关响应超时。请引导用户前往「设置 → ByteRover 记忆 → BRV 运行日志」排查，或点击「重启 BRV」。`
}

export function matchRule(config, identity, { home } = {}) {
  const userId = identity?.userId
  const profile = normalizeProfileName(identity?.profile)
  if (!Number.isSafeInteger(userId) || userId <= 0) return null
  if (!profile) return null

  if (Array.isArray(config?.allowedRules)) {
    for (const rule of config.allowedRules) {
      if (
        rule
        && Number.isSafeInteger(rule.userId)
        && rule.userId === userId
        && typeof rule.profile === 'string'
        && rule.profile === profile
        && typeof rule.workspacePath === 'string'
        && path.isAbsolute(rule.workspacePath)
      ) {
        return {
          userId: rule.userId,
          profile: rule.profile,
          workspacePath: rule.workspacePath,
          allowWrite: rule.allowWrite === true,
          matchedBy: 'explicit_rule',
        }
      }
    }
  }

  if (config?.autoMatchHermesProfile === true) {
    const allowedUsers = Array.isArray(config.autoMatchUserIds) && config.autoMatchUserIds.length > 0
      ? config.autoMatchUserIds
      : [1]
    if (allowedUsers.includes(userId)) {
      return {
        userId,
        profile,
        workspacePath: getHermesByteRoverDir(profile, home),
        allowWrite: config.autoMatchAllowWrite !== false,
        matchedBy: 'auto_hermes_profile',
      }
    }
  }

  return null
}

export function resolveAutoCurateSettings(config, override) {
  const src = override || config || {}
  const enabled = src.autoCurate !== false
  const rawAgents = Array.isArray(src.autoCurateAgents) && src.autoCurateAgents.length > 0
    ? src.autoCurateAgents
    : DEFAULT_AUTO_CURATE_AGENTS
  const agents = [...new Set(
    rawAgents
      .filter(a => typeof a === 'string' && a.trim())
      .map(a => a.trim().toLowerCase()),
  )]
  const minUserChars = Number.isInteger(src.minUserChars) && src.minUserChars > 0
    ? src.minUserChars
    : DEFAULT_MIN_USER_CHARS
  return { enabled, agents, agentSet: new Set(agents), minUserChars }
}

export function resolveBrvBin(configuredPath, home) {
  if (typeof configuredPath === 'string' && configuredPath.trim()) {
    const p = configuredPath.trim()
    if (!path.isAbsolute(p) || !existsSync(p)) {
      throw new Error('Configured brvPath does not exist or is not absolute')
    }
    return p
  }
  const realHome = resolveRealHome(home)
  const exeName = process.platform === 'win32' ? 'brv.cmd' : 'brv'
  const candidates = [
    path.join(path.dirname(process.execPath), exeName),
    path.join(path.dirname(process.execPath), 'brv'),
    '/usr/local/bin/brv',
    path.join(realHome, '.brv-cli', 'bin', exeName),
    path.join(realHome, '.npm-global', 'bin', exeName),
  ]
  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) return candidate
  }
  return 'brv'
}

export function assertValidWorkspace(workspacePath) {
  if (typeof workspacePath !== 'string' || !path.isAbsolute(workspacePath)) {
    throw new Error('Invalid workspacePath')
  }
  const brvDir = path.join(workspacePath, '.brv')
  if (!existsSync(brvDir) || !statSync(brvDir).isDirectory()) {
    throw new Error('ByteRover workspace is not initialized (.brv directory missing)')
  }
  return workspacePath
}

export function resolveContextTreeFile(workspacePath, relativePath) {
  if (typeof relativePath !== 'string' || !relativePath.trim()) {
    throw new Error('path is required')
  }
  const normalized = relativePath.trim().replace(/^\/+/, '')
  if (
    relativePath.startsWith('/')
    || normalized.includes('\\')
    || normalized.includes('\0')
    || normalized.split('/').some(seg => seg === '' || seg === '.' || seg === '..')
  ) {
    throw new Error('Invalid relative path inside context tree')
  }

  const treeRoot = realpathSync(path.join(workspacePath, '.brv', 'context-tree'))
  const candidate = path.resolve(treeRoot, normalized)
  const rel = path.relative(treeRoot, candidate)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('Path escapes context tree')
  }
  const realTarget = realpathSync(candidate)
  const realRel = path.relative(treeRoot, realTarget)
  if (!realRel || realRel.startsWith('..') || path.isAbsolute(realRel)) {
    throw new Error('Symlink escapes context tree')
  }
  if (!statSync(realTarget).isFile()) {
    throw new Error('Target is not a file')
  }
  return { realTarget, normalized: realRel.split(path.sep).join('/') }
}

export function normalizeSearchScope(scope) {
  if (typeof scope !== 'string') return ''
  const raw = scope.trim()
  if (!raw) return ''
  if (raw.startsWith('/') || raw.includes('\\') || raw.includes('\0')) {
    throw new Error('Invalid search scope inside context tree')
  }
  const trailingSlash = raw.endsWith('/')
  const trimmed = raw.replace(/\/+$/, '')
  if (!trimmed) throw new Error('Invalid search scope inside context tree')
  const segments = trimmed.split('/')
  if (segments.some(seg => seg === '' || seg === '.' || seg === '..')) {
    throw new Error('Invalid search scope inside context tree')
  }
  return trailingSlash ? `${segments.join('/')}/` : segments.join('/')
}

export function stripInjectedStudioContext(text) {
  if (typeof text !== 'string') return ''
  return text.replace(STUDIO_CONTEXT_BLOCK_RE, '').trim()
}

export function isPureConfirmation(text) {
  if (typeof text !== 'string') return false
  const cleaned = text.trim()
  if (!cleaned || cleaned.length > 40) return false
  const clauses = cleaned
    .split(/[，,。！!？?；;、.~～…\n]+/)
    .map(part => part.trim())
    .filter(Boolean)
  if (clauses.length === 0 || clauses.length > 4) return false
  return clauses.every(clause => PURE_CONFIRMATION_CLAUSE_RE.test(clause))
}

export function evaluateAutoCuratePayload({ agent, userText, assistantText, minUserChars = DEFAULT_MIN_USER_CHARS }) {
  const cleanUser = stripInjectedStudioContext(userText)
  const cleanAssistant = stripInjectedStudioContext(assistantText)
  if (cleanAssistant.length < MIN_ASSISTANT_CHARS) {
    return { payload: null, skipReason: `助手回复过短（${cleanAssistant.length} < ${MIN_ASSISTANT_CHARS} 字符）` }
  }
  if (cleanUser) {
    if (cleanUser.length < minUserChars) {
      return { payload: null, skipReason: `用户输入过短（${cleanUser.length} < ${minUserChars} 字符）` }
    }
    if (isPureConfirmation(cleanUser)) {
      return { payload: null, skipReason: `纯确认词（"${trimText(cleanUser, 30)}"），跳过沉淀` }
    }
  } else if (cleanAssistant.length < 120) {
    return { payload: null, skipReason: `无关联用户输入且助手回复不足 120 字符（${cleanAssistant.length}）` }
  }

  const parts = [`[Agent: ${agent}]`]
  if (cleanUser) parts.push(`User: ${cleanUser.slice(0, MAX_TURN_FIELD_CHARS)}`)
  parts.push(`Assistant: ${cleanAssistant.slice(0, MAX_TURN_FIELD_CHARS)}`)
  return { payload: parts.join('\n'), skipReason: '' }
}

export function buildAutoCuratePayload(params) {
  return evaluateAutoCuratePayload(params).payload
}

function buildChildEnv(brvBin, home) {
  const env = {}
  for (const key of ['PATH', 'TMPDIR', 'TEMP', 'TMP', 'LANG', 'LC_ALL', 'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'NO_PROXY']) {
    if (process.env[key]) env[key] = process.env[key]
  }
  env.HOME = resolveRealHome(home)
  const binDir = path.isAbsolute(brvBin) ? path.dirname(brvBin) : ''
  if (binDir) {
    env.PATH = env.PATH ? `${binDir}${path.delimiter}${env.PATH}` : binDir
  }
  return env
}

export function runBrv({ brvBin, cwd, args, timeoutMs, signal, home }) {
  return new Promise((resolve, reject) => {
    const useProcessGroup = process.platform !== 'win32'
    const child = spawn(brvBin, args, {
      cwd,
      env: buildChildEnv(brvBin, home),
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: useProcessGroup,
    })

    let stdout = ''
    let stderr = ''
    let settled = false
    let truncated = false

    const finish = (err, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener?.('abort', onAbort)
      if (err) reject(err)
      else resolve(value)
    }

    const killChild = () => {
      const sendSig = sig => {
        try {
          if (useProcessGroup && child.pid) process.kill(-child.pid, sig)
          else child.kill(sig)
        } catch {
          try { child.kill(sig) } catch {}
        }
      }
      sendSig('SIGTERM')
      setTimeout(() => sendSig('SIGKILL'), 1500).unref?.()
    }

    const onAbort = () => {
      killChild()
      const err = new Error('Aborted')
      err.name = 'AbortError'
      finish(err)
    }

    if (signal?.aborted) {
      onAbort()
      return
    }
    signal?.addEventListener?.('abort', onAbort, { once: true })

    const timer = setTimeout(() => {
      killChild()
      const err = new Error(`brv timed out after ${Math.round(timeoutMs / 1000)}s`)
      err.code = 'BRV_TIMEOUT'
      err.timeoutMs = timeoutMs
      finish(err)
    }, timeoutMs)
    timer.unref?.()

    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', chunk => {
      if (stdout.length + chunk.length <= MAX_OUTPUT_BYTES) stdout += chunk
      else truncated = true
    })
    child.stderr.on('data', chunk => {
      if (stderr.length + chunk.length <= MAX_OUTPUT_BYTES) stderr += chunk
    })
    child.on('error', err => finish(err))
    child.on('close', code => {
      finish(null, { code, stdout: stdout.trim(), stderr: stderr.trim(), truncated })
    })
  })
}

export function tryParseJson(text) {
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
    for (let i = lines.length - 1; i >= 0; i--) {
      if (lines[i].startsWith('{') && lines[i].endsWith('}')) {
        try { return JSON.parse(lines[i]) } catch {}
      }
    }
    return null
  }
}

async function readJsonSafe(filePath, fallback) {
  try {
    return JSON.parse(await readFile(filePath, 'utf8'))
  } catch {
    return fallback
  }
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return err?.code === 'EPERM'
  }
}

export async function readDaemonInfo(shareDir) {
  const daemon = await readJsonSafe(path.join(shareDir, 'daemon.json'), null)
  let heartbeatAt = 0
  try {
    const raw = (await readFile(path.join(shareDir, 'heartbeat'), 'utf8')).trim()
    const num = Number(raw)
    if (Number.isFinite(num) && num > 0) heartbeatAt = Math.floor(num)
  } catch {}

  const pid = Number.isInteger(daemon?.pid) && daemon.pid > 0 ? daemon.pid : 0
  const port = Number.isInteger(daemon?.port) && daemon.port > 0 ? daemon.port : 0
  const startedAt = Number.isFinite(daemon?.startedAt) && daemon.startedAt > 0 ? Math.floor(daemon.startedAt) : 0
  const version = typeof daemon?.version === 'string' ? daemon.version : ''
  const freshHeartbeat = heartbeatAt > 0 && (Date.now() - heartbeatAt) < 120_000
  const alive = (pid > 0 && isPidAlive(pid)) || freshHeartbeat

  return { alive, pid, port, version, startedAt, heartbeatAt }
}

export async function readQueueStatus(workspacePath) {
  const q = await readJsonSafe(path.join(workspacePath, '.brv', '_queue_status.json'), null)
  return {
    pending: Number.isInteger(q?.pending) && q.pending >= 0 ? q.pending : 0,
    processing: Boolean(q?.processing),
    processed: Number.isInteger(q?.processed) && q.processed >= 0 ? q.processed : 0,
    failed: Number.isInteger(q?.failed) && q.failed >= 0 ? q.failed : 0,
  }
}

export async function readDreamState(workspacePath) {
  const d = await readJsonSafe(path.join(workspacePath, '.brv', 'dream-state.json'), null)
  return {
    curationsSinceDream: Number.isInteger(d?.curationsSinceDream) && d.curationsSinceDream >= 0 ? d.curationsSinceDream : 0,
    lastDreamAt: typeof d?.lastDreamAt === 'string' ? d.lastDreamAt : '',
    lastDreamLogId: typeof d?.lastDreamLogId === 'string' ? d.lastDreamLogId : '',
    staleSummaryCount: Array.isArray(d?.staleSummaryPaths) ? d.staleSummaryPaths.length : 0,
  }
}

export async function readProvidersConfig(configDir) {
  const raw = await readJsonSafe(path.join(configDir, 'providers.json'), null)
  const activeProvider = typeof raw?.activeProvider === 'string' ? raw.activeProvider : ''
  const entry = activeProvider && raw?.providers?.[activeProvider] ? raw.providers[activeProvider] : null
  return {
    activeProvider,
    activeModel: typeof entry?.activeModel === 'string' ? entry.activeModel : '',
    baseUrl: typeof entry?.baseUrl === 'string' ? entry.baseUrl : '',
    recentModels: Array.isArray(entry?.recentModels)
      ? entry.recentModels.filter(x => typeof x === 'string' && x.trim()).slice(0, 50)
      : [],
  }
}

function classifyDaemonLine(line) {
  if (/\b(?:error|failed|exception|fatal|crash|timed out|reject)\b|\[error\]/i.test(line)) return 'error'
  if (/\b(?:warn|warning|retry|timeout|idle timeout)\b|\[warn\]/i.test(line)) return 'warn'
  if (/task:|Task accepted|Task completed|curate|query|dream/i.test(line)) return 'task'
  return 'info'
}

export async function readDaemonLogs(shareDir, workspacePath, { file = '', level = 'all', query = '', limit = 200 } = {}) {
  const logsDir = path.join(shareDir, 'logs')
  const files = []
  try {
    const dirents = await readdir(logsDir, { withFileTypes: true })
    for (const d of dirents) {
      if (!d.isFile() || !d.name.endsWith('.log')) continue
      const st = await stat(path.join(logsDir, d.name)).catch(() => null)
      if (!st) continue
      files.push({ name: d.name, size: st.size, mtimeMs: Math.floor(st.mtimeMs) })
    }
  } catch {}

  files.sort((a, b) => b.mtimeMs - a.mtimeMs)
  const trimmedFiles = files.slice(0, 50)
  const selected = file && trimmedFiles.some(f => f.name === file)
    ? file
    : (trimmedFiles[0]?.name || '')

  let lines = []
  if (selected) {
    try {
      const content = await readFile(path.join(logsDir, selected), 'utf8')
      const rawLines = content.split(/\r?\n/).filter(Boolean)
      const q = query ? query.toLowerCase() : ''
      const parsed = rawLines
        .map(text => ({ level: classifyDaemonLine(text), text: trimText(text, 3900) }))
        .filter(item => {
          if (level !== 'all' && item.level !== level) return false
          if (q && !item.text.toLowerCase().includes(q)) return false
          return true
        })
      lines = parsed.slice(-Math.min(1000, Math.max(20, limit)))
    } catch {}
  }

  const dreamLogs = []
  const dreamDir = path.join(workspacePath, '.brv', 'dream-log')
  try {
    const dirents = await readdir(dreamDir, { withFileTypes: true })
    const entries = []
    for (const d of dirents) {
      if (!d.isFile() || !d.name.endsWith('.json')) continue
      const full = path.join(dreamDir, d.name)
      const st = await stat(full).catch(() => null)
      if (!st) continue
      entries.push({ id: d.name.replace(/\.json$/, ''), full, size: st.size, mtimeMs: Math.floor(st.mtimeMs) })
    }
    entries.sort((a, b) => b.mtimeMs - a.mtimeMs)
    for (const entry of entries.slice(0, 15)) {
      let summary = `Dream 记录 (${entry.size} bytes)`
      const parsed = await readJsonSafe(entry.full, null)
      if (parsed && typeof parsed === 'object') {
        const status = parsed.status || parsed.outcome || (parsed.skipped ? 'skipped' : 'completed')
        const updated = Array.isArray(parsed.updatedFiles) ? parsed.updatedFiles.length
          : Array.isArray(parsed.changes) ? parsed.changes.length
          : Number.isInteger(parsed.filesUpdated) ? parsed.filesUpdated : null
        const reason = parsed.reason || parsed.summary || parsed.message || ''
        summary = trimText(
          `${status}${updated !== null ? ` · 变更 ${updated} 项` : ''}${reason ? ` · ${reason}` : ''}`,
          900,
        )
      }
      dreamLogs.push({ id: entry.id, mtimeMs: entry.mtimeMs, size: entry.size, summary })
    }
  } catch {}

  return { files: trimmedFiles, activeFile: selected, lines, dreamLogs }
}

async function walkMarkdownFiles(rootDir, currentDir, depth, results) {
  if (depth > 8) return
  let dirents
  try {
    dirents = await readdir(currentDir, { withFileTypes: true })
  } catch {
    return
  }
  for (const d of dirents) {
    if (d.name.startsWith('.') && d.name !== '.md') continue
    const full = path.join(currentDir, d.name)
    if (d.isDirectory()) {
      await walkMarkdownFiles(rootDir, full, depth + 1, results)
    } else if (d.isFile() && d.name.endsWith('.md')) {
      const st = await stat(full).catch(() => null)
      if (!st) continue
      results.push({
        path: path.relative(rootDir, full).split(path.sep).join('/'),
        size: st.size,
        mtimeMs: Math.floor(st.mtimeMs),
      })
    }
  }
}

export async function listContextTreeFiles(workspacePath, { query = '', limit = 100 } = {}) {
  const treeRoot = path.join(workspacePath, '.brv', 'context-tree')
  const all = []
  await walkMarkdownFiles(treeRoot, treeRoot, 0, all)
  all.sort((a, b) => b.mtimeMs - a.mtimeMs)
  const q = query ? query.toLowerCase() : ''
  const filtered = q ? all.filter(item => item.path.toLowerCase().includes(q)) : all
  return {
    total: filtered.length,
    totalAll: all.length,
    files: filtered.slice(0, Math.min(300, Math.max(1, limit))),
  }
}

export async function readRecentDaemonErrors(shareDir) {
  const logsDir = path.join(shareDir, 'logs')
  let latestName = ''
  let latestMtime = 0
  try {
    const dirents = await readdir(logsDir, { withFileTypes: true })
    for (const d of dirents) {
      if (!d.isFile() || !d.name.endsWith('.log')) continue
      const st = await stat(path.join(logsDir, d.name)).catch(() => null)
      if (st && st.mtimeMs > latestMtime) {
        latestMtime = st.mtimeMs
        latestName = d.name
      }
    }
  } catch {}
  if (!latestName) {
    return { hasError: false, recentErrorCount: 0, lastError: '', lastErrorAt: '' }
  }
  try {
    const content = await readFile(path.join(logsDir, latestName), 'utf8')
    const rawLines = content.split(/\r?\n/).filter(Boolean).slice(-200)
    let consecutiveErrors = 0
    let lastError = ''
    let lastErrorAt = ''
    for (let i = rawLines.length - 1; i >= 0; i--) {
      const line = rawLines[i]
      if (/\[Transport\] Task completed:|task:completed\b/i.test(line)) {
        break
      }
      const errMatch = line.match(/task:error\b.*?error=(.+)$/i) || line.match(/\[Transport\] Task error:[^-]+-\s*(?:\[[^\]]*\]\s*)?(.+)$/i)
      if (errMatch) {
        if (!lastError) {
          lastError = trimText(errMatch[1].trim(), 400)
          const tsMatch = line.match(/^(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)/)
          lastErrorAt = tsMatch ? tsMatch[1] : ''
        }
        // Only count transport-level or agent-level once per task
        if (/\[Transport\] Task error:/i.test(line)) consecutiveErrors += 1
      }
    }
    if (lastError && consecutiveErrors === 0) consecutiveErrors = 1
    return {
      hasError: Boolean(lastError),
      recentErrorCount: consecutiveErrors,
      lastError,
      lastErrorAt,
    }
  } catch {
    return { hasError: false, recentErrorCount: 0, lastError: '', lastErrorAt: '' }
  }
}

export async function testOpenAiEndpoint({
  baseUrl,
  apiKey,
  model = '',
  modelRef = null,
  mode = 'custom_openai',
  host = null,
  fetchImpl = fetch,
  timeoutMs = 15_000,
}) {
  const cleanUrl = (baseUrl || '').trim().replace(/\/+$/, '')
  if (!/^https?:\/\/\S+$/i.test(cleanUrl)) {
    return { ok: false, status: 0, modelCount: 0, resolvedModel: '', latencyMs: 0, message: 'Base URL must start with http:// or https://' }
  }

  let resolvedModel = (model || '').trim()
  let catalogCount = 0

  if (mode === 'studio_gateway' && modelRef?.model) {
    const res = await resolveStudioCatalogModelId(host, modelRef, {
      baseUrl: cleanUrl,
      apiKey,
      fetchImpl,
      strictAuthorized: true,
    })
    if (!res.ok) {
      return { ok: false, status: res.status || 403, modelCount: res.modelCount || 0, resolvedModel: res.modelId || '', latencyMs: 0, message: res.error }
    }
    resolvedModel = res.modelId
    catalogCount = res.modelCount || 0
  }

  const headers = { Accept: 'application/json' }
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`

  // If no target model is specified, fall back to /models endpoint probe with a clear hint
  if (!resolvedModel) {
    const modelsUrl = cleanUrl.endsWith('/models') ? cleanUrl : `${cleanUrl}/models`
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    timer.unref?.()
    const started = Date.now()
    try {
      const res = await fetchImpl(modelsUrl, { method: 'GET', headers, signal: controller.signal })
      const latencyMs = Math.max(0, Date.now() - started)
      const text = await res.text().catch(() => '')
      const parsed = tryParseJson(text)
      if (!res.ok) {
        const detail = redactSecrets(parsed?.error?.message || parsed?.message || text.slice(0, 200) || `HTTP ${res.status}`, [apiKey])
        return { ok: false, status: res.status, modelCount: 0, resolvedModel: '', latencyMs, message: `HTTP ${res.status}: ${detail}` }
      }
      const items = Array.isArray(parsed?.data) ? parsed.data : Array.isArray(parsed?.models) ? parsed.models : []
      return {
        ok: true,
        status: res.status,
        modelCount: items.length,
        resolvedModel: '',
        latencyMs,
        message: `/models 可达 (HTTP ${res.status}, ${items.length} models, ${latencyMs}ms)；请先选择/填写具体模型后再测真实对话请求`,
      }
    } catch (err) {
      const msg = redactSecrets(err?.name === 'AbortError' ? 'Connection timed out' : (err?.message || String(err)), [apiKey])
      return { ok: false, status: 0, modelCount: 0, resolvedModel: '', latencyMs: Math.max(0, Date.now() - started), message: msg }
    } finally {
      clearTimeout(timer)
    }
  }

  // Send a real minimal chat/completions request to verify end-to-end model availability
  const chatUrl = cleanUrl.endsWith('/chat/completions')
    ? cleanUrl
    : `${cleanUrl.replace(/\/models$/, '')}/chat/completions`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  timer.unref?.()
  const started = Date.now()
  try {
    const res = await fetchImpl(chatUrl, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: resolvedModel,
        messages: [{ role: 'user', content: 'Reply with OK' }],
        max_tokens: 8,
        temperature: 0,
      }),
      signal: controller.signal,
    })
    const latencyMs = Math.max(0, Date.now() - started)
    const text = await res.text().catch(() => '')
    const parsed = tryParseJson(text)
    if (!res.ok) {
      const detail = redactSecrets(
        parsed?.error?.message || (typeof parsed?.error === 'string' ? parsed.error : '') || parsed?.message || text.slice(0, 240) || `HTTP ${res.status}`,
        [apiKey],
      )
      const authHint = res.status === 401 && !apiKey ? '（自定义模式测试真实对话请临时填入 API Key）' : ''
      return {
        ok: false,
        status: res.status,
        modelCount: catalogCount,
        resolvedModel,
        latencyMs,
        message: `真实请求失败 [model=${resolvedModel}] HTTP ${res.status}: ${detail}${authHint}`,
      }
    }
    const rawReply = parsed?.choices?.[0]?.message?.content ?? parsed?.output_text ?? ''
    const replyPreview = trimText(String(rawReply || '').replace(/\s+/g, ' '), 40)
    return {
      ok: true,
      status: res.status,
      modelCount: Math.max(1, catalogCount),
      resolvedModel,
      latencyMs,
      message: `真实对话连通成功 (HTTP ${res.status}, ${latencyMs}ms, model=${resolvedModel}${replyPreview ? `, reply="${replyPreview}"` : ''})`,
    }
  } catch (err) {
    const msg = redactSecrets(err?.name === 'AbortError' ? `真实请求超时 (>${Math.round(timeoutMs / 1000)}s)` : (err?.message || String(err)), [apiKey])
    return { ok: false, status: 0, modelCount: catalogCount, resolvedModel, latencyMs: Math.max(0, Date.now() - started), message: msg }
  } finally {
    clearTimeout(timer)
  }
}

function stripCustomPrefix(provider) {
  return String(provider || '').trim().replace(/^custom:/i, '')
}

function matchCatalogModelId(items, modelRef) {
  if (!Array.isArray(items) || items.length === 0 || !modelRef?.model) return ''
  const targetModel = String(modelRef.model).trim()
  const rawProvider = String(modelRef.provider || '').trim()
  const bareProvider = stripCustomPrefix(rawProvider)

  // 1. Exact catalog ID match (e.g. "api.example.com/hy4-flash" or "gemini/gemini-2.5-flash")
  const exact = items.find(item => item && item.id === targetModel)
  if (exact?.id) return exact.id

  // 2. Composite "<provider>/<model>" (both raw and stripped "custom:" prefix)
  const composites = [...new Set([
    bareProvider ? `${bareProvider}/${targetModel}` : '',
    rawProvider ? `${rawProvider}/${targetModel}` : '',
  ].filter(Boolean))]
  for (const cid of composites) {
    const hit = items.find(item => item && item.id === cid)
    if (hit?.id) return hit.id
  }

  // 3. Match by owned_by / provider + display_name / model / name / suffix
  const byOwnerAndName = items.find(item => {
    if (!item || typeof item.id !== 'string') return false
    const owner = String(item.owned_by || item.provider || '').trim()
    const ownerBare = stripCustomPrefix(owner)
    const providerMatch = !rawProvider || owner === rawProvider || ownerBare === bareProvider
    if (!providerMatch) return false
    return (
      item.display_name === targetModel
      || item.model === targetModel
      || item.name === targetModel
      || item.id.endsWith(`/${targetModel}`)
    )
  })
  if (byOwnerAndName?.id) return byOwnerAndName.id

  // 4. Unique suffix / display_name match when provider string differs
  const suffixHits = items.filter(
    item => item && typeof item.id === 'string' && (item.display_name === targetModel || item.id.endsWith(`/${targetModel}`)),
  )
  if (suffixHits.length === 1) return suffixHits[0].id

  return ''
}

export async function resolveStudioCatalogModelId(host, modelRef, options = {}) {
  if (!modelRef?.model) return { ok: false, modelId: '', modelCount: 0, status: 400, error: '未选择 Studio 模型' }
  const { baseUrl = '', apiKey = '', fetchImpl = fetch, strictAuthorized = false, timeoutMs = 8000 } = options

  // Prefer querying the Studio gateway /models directly with the configured AK
  // so we get the exact authorized catalog IDs without requiring extra Studio permissions.
  const cleanUrl = String(baseUrl || '').trim().replace(/\/+$/, '')
  if (cleanUrl && apiKey && /^https?:\/\/\S+$/i.test(cleanUrl)) {
    const modelsUrl = cleanUrl.endsWith('/models') ? cleanUrl : `${cleanUrl}/models`
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    timer.unref?.()
    try {
      const res = await fetchImpl(modelsUrl, {
        method: 'GET',
        headers: { Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
        signal: controller.signal,
      })
      const text = await res.text().catch(() => '')
      const parsed = tryParseJson(text)
      if (!res.ok) {
        const detail = redactSecrets(parsed?.error?.message || parsed?.error || parsed?.message || `HTTP ${res.status}`, [apiKey])
        return { ok: false, modelId: '', modelCount: 0, status: res.status, error: `Studio API Key 鉴权或 /models 查询失败 (HTTP ${res.status}): ${detail}` }
      }
      const items = Array.isArray(parsed?.data) ? parsed.data : Array.isArray(parsed?.models) ? parsed.models : []
      const matched = matchCatalogModelId(items, modelRef)
      if (matched) {
        return { ok: true, modelId: matched, modelCount: items.length, status: res.status }
      }
      if (strictAuthorized) {
        const label = modelRef.provider ? `${modelRef.provider}/${modelRef.model}` : modelRef.model
        return {
          ok: false,
          modelId: '',
          modelCount: items.length,
          status: 404,
          error: `所选模型 "${label}" 未在当前 Studio API Key 的授权列表中（当前 AK 已授权 ${items.length} 个模型）。请前往 Studio 左侧栏 AK 页面勾选该模型后重试。`,
        }
      }
    } catch (err) {
      if (strictAuthorized) {
        const msg = redactSecrets(err?.name === 'AbortError' ? '连接 Studio 网关 /models 超时' : (err?.message || String(err)), [apiKey])
        return { ok: false, modelId: '', modelCount: 0, status: 0, error: msg }
      }
    } finally {
      clearTimeout(timer)
    }
  }

  // Fallback to host.models.list() or provider/model heuristic
  try {
    const catalog = await host?.models?.list?.()
    const items = Array.isArray(catalog?.data) ? catalog.data : Array.isArray(catalog?.models) ? catalog.models : []
    const matched = matchCatalogModelId(items, modelRef)
    if (matched) return { ok: true, modelId: matched, modelCount: items.length, status: 200 }
  } catch {}

  const bareProvider = stripCustomPrefix(modelRef.provider)
  const fallbackId = bareProvider && !String(modelRef.model).includes('/') ? `${bareProvider}/${modelRef.model}` : String(modelRef.model)
  return { ok: true, modelId: fallbackId, modelCount: 0, status: 200 }
}
