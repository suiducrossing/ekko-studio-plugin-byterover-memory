import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRuntime } from '../server.mjs'

async function setupFixture({ mockExec = null, configOverride = null, hostAgents = null } = {}) {
  const base = await mkdtemp(join(tmpdir(), 'brv-plugin-test-'))
  const ws = join(base, 'ws-default')
  const shareDir = join(base, 'share-brv')
  const configDir = join(base, 'config-brv')

  await mkdir(join(ws, '.brv', 'context-tree', 'ops'), { recursive: true })
  await mkdir(join(ws, '.brv', 'dream-log'), { recursive: true })
  await mkdir(join(shareDir, 'logs'), { recursive: true })
  await mkdir(configDir, { recursive: true })

  await writeFile(join(ws, '.brv', '_queue_status.json'), JSON.stringify({ pending: 1, processing: false, processed: 12, failed: 0 }))
  await writeFile(join(ws, '.brv', 'dream-state.json'), JSON.stringify({ curationsSinceDream: 5, lastDreamAt: '2026-12-07T01:44:14Z', lastDreamLogId: 'drm-1', staleSummaryPaths: [{ path: 'ops/deploy.md' }] }))
  await writeFile(join(ws, '.brv', 'dream-log', 'drm-1.json'), JSON.stringify({ status: 'completed', filesUpdated: 2, summary: 'Consolidated 2 notes' }))
  await writeFile(join(ws, '.brv', 'context-tree', 'ops', 'deploy.md'), '# Deploy Notes\nAlways verify health checks.\n')
  await writeFile(join(shareDir, 'daemon.json'), JSON.stringify({ pid: process.pid, port: 53461, startedAt: Date.now() - 10_000, version: '3.16.1' }))
  await writeFile(join(shareDir, 'heartbeat'), String(Date.now()))
  await writeFile(
    join(shareDir, 'logs', 'server-2026-12-07T04-46-15.log'),
    [
      '2026-12-07 07:46:52.124 [Transport] Task accepted: abc (type=curate)',
      '2026-12-07 07:47:01.000 [Daemon] WARN retry upstream request',
      '2026-12-07 07:47:12.000 [Error] upstream failed with 502',
    ].join('\n'),
  )
  await writeFile(
    join(configDir, 'providers.json'),
    JSON.stringify({
      activeProvider: 'openai-compatible',
      providers: {
        'openai-compatible': {
          activeModel: 'gpt-4o-mini',
          baseUrl: 'https://api.example.com/v1',
          recentModels: ['gpt-4o-mini', 'deepseek-chat'],
        },
      },
    }),
  )

  const rpc = new Map()
  const tools = new Map()
  const events = new Map()
  const store = new Map()
  const execCalls = []

  const defaultExec = async ({ args }) => {
    execCalls.push(args)
    if (args[0] === 'search') {
      return { code: 0, stdout: JSON.stringify({ success: true, data: { totalFound: 1, results: [{ path: 'ops/deploy.md', score: 9.5, excerpt: 'Always verify health checks.' }] } }), stderr: '' }
    }
    if (args[0] === 'settings' && args[1] === '--format') {
      return { code: 0, stdout: JSON.stringify({ success: true, data: { items: [{ key: 'llm.requestTimeoutMs', current: 120000, default: 120000, type: 'integer', description: 'timeout', restartRequired: true }] } }), stderr: '' }
    }
    if (args[0] === 'query-log' && args[1] === 'summary') {
      return { code: 0, stdout: JSON.stringify({ byStatus: { completed: 8, error: 1 }, cacheHitRate: 0.75, coverageRate: 0.9, responseTime: { avgMs: 120, p50Ms: 90, p95Ms: 250 }, topTopics: ['networking', 'plugins'] }), stderr: '' }
    }
    return { code: 0, stdout: JSON.stringify({ success: true, data: { message: 'ok', cliVersion: '3.16.1' } }), stderr: '' }
  }

  const makeStore = prefix => ({
    async get(k) { return store.get(`${prefix}:${k}`) },
    async set(k, v) { store.set(`${prefix}:${k}`, structuredClone(v)) },
    async delete(k) { store.delete(`${prefix}:${k}`) },
    namespace(...parts) { return makeStore(`${prefix}/${parts.join('/')}`) },
  })

  const host = {
    models: {
      async list() {
        return { data: [{ id: 'custom/deepseek-v4-flash', provider: 'custom', model: 'deepseek-v4-flash' }] }
      },
    },
    ...(hostAgents ? { agents: { async list() { return { agents: hostAgents } } } } : {}),
  }

  const ctx = {
    config: {
      allowedRules: [
        { userId: 1, profile: 'default', workspacePath: ws, allowWrite: true },
        { userId: 2, profile: 'readonly', workspacePath: ws, allowWrite: false },
      ],
      autoCurate: true,
      autoCurateAgents: ['antigravity', 'codex'],
      minUserChars: 10,
      ...(configOverride || {}),
    },
    log: { info() {}, warn() {}, error() {} },
    host,
    lifecycle: { add() {} },
    state: { plugin: makeStore('root') },
    extensions: {
      rpc: { register(name, fn) { rpc.set(name, fn); return () => rpc.delete(name) } },
      tools: { register(def) { tools.set(def.name, def); return () => tools.delete(def.name) } },
    },
    events: {
      on(type, fn) { events.set(type, fn); return () => events.delete(type) },
    },
  }

  const runtime = createRuntime(ctx, {
    home: base,
    brvPaths: { shareDir, configDir },
    studioBaseUrl: 'http://127.0.0.1:8648/api/ekko-studio/models/v1',
    runBrv: mockExec || defaultExec,
    fetchImpl: async (url, init) => {
      if (String(url).endsWith('/chat/completions')) {
        const body = JSON.parse(init?.body || '{}')
        if (body.model === 'api.example.com/hy4-flash' || body.model === 'custom/deepseek-v4-flash' || body.model === 'deepseek-chat') {
          return {
            ok: true,
            status: 200,
            async text() {
              return JSON.stringify({ choices: [{ message: { content: 'OK' } }] })
            },
          }
        }
        return {
          ok: false,
          status: 404,
          async text() {
            return JSON.stringify({ error: { message: 'Model is not available.' } })
          },
        }
      }
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify({
            data: [
              { id: 'custom/deepseek-v4-flash', owned_by: 'custom:custom', display_name: 'deepseek-v4-flash' },
              { id: 'api.example.com/hy4-flash', owned_by: 'custom:api.example.com', display_name: 'hy4-flash' },
            ],
          })
        },
      }
    },
  })

  const mkRun = (userId = 1, profile = 'default') => ({
    identity: { userId, profile },
    host,
    messages: { emit() {}, notify() {} },
  })

  return {
    base,
    ws,
    execCalls,
    callRpc: (name, input = null, userId = 1, profile = 'default') => rpc.get(name)(input, mkRun(userId, profile)),
    callTool: (name, input = {}, userId = 1, profile = 'default') => tools.get(name).execute(input, mkRun(userId, profile)),
    emitEvent: (type, event, userId = 1, profile = 'default') => events.get(type)(event, mkRun(userId, profile)),
    cleanup: async () => {
      runtime.dispose()
      await rm(base, { recursive: true, force: true })
    },
  }
}

test('enforces strict (userId, profile) isolation and read-only write guards across RPCs and tools', async () => {
  const fx = await setupFixture()
  try {
    // Unauthorized caller (strictly sees only their own existingUserRules -> empty for userId 99, default rule for userId 1 on unconfigured profile)
    const unauthOv = await fx.callRpc('get-overview', null, 99, 'other')
    assert.equal(unauthOv.authorized, false)
    assert.equal(unauthOv.workspacePath, '')
    assert.deepEqual(unauthOv.existingUserRules, [])
    const unauthUser1 = await fx.callRpc('get-overview', null, 1, 'unconfigured')
    assert.equal(unauthUser1.authorized, false)
    assert.equal(unauthUser1.existingUserRules.length, 1)
    assert.equal(unauthUser1.existingUserRules[0].profile, 'default')
    await assert.rejects(fx.callRpc('list-memory-files', {}, 99, 'other'), /ACCESS_DENIED/)
    const unauthTool = await fx.callTool('brv_search', { query: 'deploy' }, 99, 'other')
    assert.equal(unauthTool.ok, false)
    assert.equal(unauthTool.error, 'ACCESS_DENIED')

    // Read-only profile can inspect overview/memory/search, cannot mutate
    const roOv = await fx.callRpc('get-overview', null, 2, 'readonly')
    assert.equal(roOv.authorized, true)
    assert.equal(roOv.allowWrite, false)
    assert.equal(roOv.contextTree.totalFiles, 1)
    await assert.rejects(fx.callRpc('save-controls', { autoCurate: false, autoCurateAgents: ['codex'], minUserChars: 10 }, 2, 'readonly'), /WRITE_DENIED/)
    await assert.rejects(fx.callRpc('restart-daemon', null, 2, 'readonly'), /WRITE_DENIED/)

    // Path traversal blocked on read-memory-file
    await assert.rejects(fx.callRpc('read-memory-file', { path: '../config.json' }), /Invalid relative path/)
    const readOk = await fx.callRpc('read-memory-file', { path: 'ops/deploy.md' })
    assert.match(readOk.content, /Always verify health checks/)
  } finally {
    await fx.cleanup()
  }
})

test('supports live pause/resume auto-curate and persists audit logs for ok, skipped, and error turns', async () => {
  let failNext = false
  const fx = await setupFixture({
    mockExec: async ({ args }) => {
      if (args[0] === 'curate' && failNext) {
        return { code: 1, stdout: '', stderr: 'upstream timeout 504' }
      }
      return { code: 0, stdout: JSON.stringify({ success: true, data: { message: 'queued' } }), stderr: '' }
    },
  })

  try {
    // 1. Valid turn -> queued & audited as ok
    await fx.emitEvent('chat.message.created', {
      id: 'm1',
      data: { agent: 'antigravity', content_role: 'user', subject: { session_id: 's1' }, content: '请帮我排查服务器网络代理故障并记录方案' },
    })
    await fx.emitEvent('chat.run.completed', {
      id: 'e1',
      data: { agent: 'antigravity', subject: { session_id: 's1', run_id: 'r1' }, content: '已定位原因是 DNS 缓存污染，修复方案是切换到 DoH 上游并重启服务。' },
    })

    // 2. Failed turn -> audited as error with stderr
    failNext = true
    await fx.emitEvent('chat.message.created', {
      id: 'm2',
      data: { agent: 'codex', content_role: 'user', subject: { session_id: 's2' }, content: '请帮我记录这次数据库索引优化的完整结论' },
    })
    await fx.emitEvent('chat.run.completed', {
      id: 'e2',
      data: { agent: 'codex', subject: { session_id: 's2', run_id: 'r2' }, content: '为 orders 表添加复合索引后，查询耗时从 820ms 降至 14ms。' },
    })
    failNext = false

    // 3. Pause auto-curate live via RPC -> next turn skipped & audited
    await fx.callRpc('save-controls', { autoCurate: false, autoCurateAgents: ['antigravity', 'codex'], minUserChars: 10 })
    await fx.emitEvent('chat.run.completed', {
      id: 'e3',
      data: { agent: 'antigravity', subject: { session_id: 's3', run_id: 'r3' }, content: '一条很长的助手回复内容用于测试暂停状态下不会触发后台写入，确保完全受控。'.repeat(3) },
    })

    const audit = await fx.callRpc('get-audit-logs', { limit: 50 })
    assert.equal(audit.entries.some(e => e.category === 'auto_curate' && e.status === 'ok'), true)
    assert.equal(audit.entries.some(e => e.category === 'auto_curate' && e.status === 'error' && e.error.includes('504')), true)
    assert.equal(audit.entries.some(e => e.category === 'auto_curate' && e.status === 'skipped' && e.summary.includes('暂停')), true)
  } finally {
    await fx.cleanup()
  }
})

test('supports dual Studio gateway and custom OpenAI model switching without leaking secrets', async () => {
  const fx = await setupFixture()
  try {
    // 1. Studio unified gateway mode
    const res1 = await fx.callRpc('apply-model-config', {
      mode: 'studio_gateway',
      studioBaseUrl: 'http://127.0.0.1:8648/api/ekko-studio/models/v1',
      studioApiKey: 'sk-ekko-secret-token-123456',
      studioModelRef: { provider: 'custom', model: 'deepseek-v4-flash' },
      restartAfter: true,
    })
    assert.equal(res1.ok, true)
    assert.deepEqual(fx.execCalls[0], [
      'providers', 'connect', 'openai-compatible',
      '--base-url', 'http://127.0.0.1:8648/api/ekko-studio/models/v1',
      '--api-key', 'sk-ekko-secret-token-123456',
      '--model', 'custom/deepseek-v4-flash',
      '--format', 'json',
    ])
    assert.deepEqual(fx.execCalls[1], ['restart'])

    // Verify API key is never returned to client
    const ov = await fx.callRpc('get-overview', null)
    assert.equal(ov.modelInfo.hasStudioApiKey, true)
    assert.equal(JSON.stringify(ov).includes('sk-ekko-secret-token-123456'), false)

    // 2. Custom OpenAI mode switching model only uses `brv model switch`
    const res2 = await fx.callRpc('apply-model-config', {
      mode: 'custom_openai',
      customBaseUrl: 'https://api.example.com/v1',
      customModel: 'deepseek-chat',
      restartAfter: false,
    })
    assert.equal(res2.ok, true)
    assert.deepEqual(fx.execCalls[2], ['model', 'switch', 'deepseek-chat', '--format', 'json'])

    // 2b. Real chat completion probe & Studio owned_by/display_name catalog resolution
    const probeReal = await fx.callRpc('test-model-connection', {
      mode: 'studio_gateway',
      baseUrl: 'http://127.0.0.1:8648/api/ekko-studio/models/v1',
      studioModelRef: { provider: 'custom:api.example.com', model: 'hy4-flash' },
    })
    assert.equal(probeReal.ok, true)
    assert.equal(probeReal.resolvedModel, 'api.example.com/hy4-flash')
    assert.match(probeReal.message, /reply="OK"/)

    // Unauthorized model for this AK is rejected before apply & in probe
    const probeDenied = await fx.callRpc('test-model-connection', {
      mode: 'studio_gateway',
      baseUrl: 'http://127.0.0.1:8648/api/ekko-studio/models/v1',
      studioModelRef: { provider: 'custom:api.example.com', model: 'not-in-ak-model' },
    })
    assert.equal(probeDenied.ok, false)
    assert.match(probeDenied.message, /未在当前 Studio API Key 的授权列表中/)

    await assert.rejects(
      fx.callRpc('apply-model-config', {
        mode: 'studio_gateway',
        studioBaseUrl: 'http://127.0.0.1:8648/api/ekko-studio/models/v1',
        studioModelRef: { provider: 'custom:api.example.com', model: 'not-in-ak-model' },
      }),
      /未在当前 Studio API Key/,
    )

    // Applying custom:api.example.com + hy4-flash resolves to exact catalog ID api.example.com/hy4-flash
    const res3 = await fx.callRpc('apply-model-config', {
      mode: 'studio_gateway',
      studioBaseUrl: 'http://127.0.0.1:8648/api/ekko-studio/models/v1',
      studioModelRef: { provider: 'custom:api.example.com', model: 'hy4-flash' },
      restartAfter: false,
    })
    assert.equal(res3.ok, true)
    assert.equal(fx.execCalls.at(-1).includes('api.example.com/hy4-flash'), true)

    const recall = await fx.callRpc('get-recall-summary', null)
    assert.equal(recall.available, true)
    assert.equal(recall.completed, 8)
    assert.deepEqual(recall.topTopics, ['networking', 'plugins'])

    // 3. Daemon logs filtering & Dream logs parsing
    const logsErr = await fx.callRpc('get-daemon-logs', { level: 'error' })
    assert.equal(logsErr.lines.length, 1)
    assert.match(logsErr.lines[0].text, /502/)
    assert.equal(logsErr.dreamLogs.length, 1)
    assert.match(logsErr.dreamLogs[0].summary, /Consolidated 2 notes/)

    // 4. BRV settings allowlist guard
    const settings = await fx.callRpc('get-brv-settings', null)
    assert.equal(settings.items.length, 1)
    await assert.rejects(fx.callRpc('update-brv-setting', { key: 'unknown.key', value: '1' }), /不支持修改/)
  } finally {
    await fx.cleanup()
  }
})

test('supports Hermes auto-match, native config detection, dynamic agents, fast-fail uninitialized .brv, timeout reporting, and init-workspace', async () => {
  let simulateTimeout = false
  const fx = await setupFixture({
    configOverride: {
      autoMatchHermesProfile: true,
      autoMatchUserIds: [1],
      autoMatchAllowWrite: true,
      autoCurateAgents: ['ekko-agent', 'antigravity'],
    },
    hostAgents: [
      { id: 'antigravity', name: 'Antigravity', installed: true },
      { id: 'ekko', name: 'Ekko Agent', installed: true },
      { id: 'plugin:demo/helper', name: 'Demo Helper', installed: true, origin: 'plugin' },
    ],
    mockExec: async ({ args }) => {
      if (simulateTimeout) {
        const err = new Error('brv timed out after 30s')
        err.code = 'BRV_TIMEOUT'
        err.timeoutMs = 30_000
        throw err
      }
      if (args[0] === 'init') {
        return { code: 0, stdout: 'initialized', stderr: '' }
      }
      return { code: 0, stdout: JSON.stringify({ success: true, data: { message: 'ok' } }), stderr: '' }
    },
  })
  try {
    // 1. Named profile 'study' has Hermes config.yaml with native byterover enabled, but NO .brv folder yet
    const studyHermesDir = join(fx.base, '.hermes', 'profiles', 'study')
    await mkdir(join(studyHermesDir, 'byterover'), { recursive: true })
    await writeFile(join(studyHermesDir, 'config.yaml'), 'memory:\n  provider: byterover\n  byterover:\n    auto_extract: true\n', 'utf8')

    // Auto-match binds userId=1 profile='study' to ~/.hermes/profiles/study/byterover, while userId=99 stays denied
    const denied = await fx.callRpc('get-overview', null, 99, 'study')
    assert.equal(denied.authorized, false)

    const studyOv = await fx.callRpc('get-overview', null, 1, 'study')
    assert.equal(studyOv.authorized, true)
    assert.equal(studyOv.matchedBy, 'auto_hermes_profile')
    assert.equal(studyOv.workspaceStatus.exists, true)
    assert.equal(studyOv.workspaceStatus.initialized, false)
    assert.equal(studyOv.hermesNative.enabled, true)
    assert.equal(studyOv.hermesNative.autoExtract, true)
    assert.equal(studyOv.availableAgents.some(a => a.id === 'plugin:demo/helper'), true)
    assert.equal(studyOv.availableAgents.some(a => a.id === 'ekko-agent'), true)

    // 2. Fast-fail when .brv is missing — returns actionable non-retryable message in <10ms without calling brv
    const uninitRes = await fx.callTool('brv_search', { query: 'test' }, 1, 'study')
    assert.equal(uninitRes.ok, false)
    assert.equal(uninitRes.error, 'BRV_WORKSPACE_UNINITIALIZED')
    assert.match(uninitRes.content, /请勿重试/)
    assert.equal(fx.execCalls.length, 0)

    // 3. One-click init-workspace invokes brv init cleanly
    const initRes = await fx.callRpc('init-workspace', null, 1, 'study')
    assert.equal(initRes.ok, true)

    // 4. Timeout error produces crystal-clear BRV_TIMEOUT message in chat
    simulateTimeout = true
    const timeoutRes = await fx.callTool('brv_query', { query: 'slow query' }, 1, 'default')
    assert.equal(timeoutRes.ok, false)
    assert.equal(timeoutRes.error, 'BRV_TIMEOUT')
    assert.match(timeoutRes.content, /调用超时/)
    simulateTimeout = false

    // 5. Alias matching: event with agent='ekko' matches configured 'ekko-agent'
    await fx.emitEvent('chat.message.created', {
      id: 'm-ekko',
      data: { agent: 'ekko', content_role: 'user', subject: { session_id: 's-ekko' }, content: '请记录这次架构选型的完整背景和结论' },
    })
    await fx.emitEvent('chat.run.completed', {
      id: 'e-ekko',
      data: { agent: 'ekko', subject: { session_id: 's-ekko', run_id: 'r-ekko' }, content: '我们决定保留显式规则优先并增加自动探测快车道，同时在工具前做毫秒级预检。' },
    })
    const audit = await fx.callRpc('get-audit-logs', { limit: 20 })
    assert.equal(audit.entries.some(e => e.category === 'auto_curate' && e.agent === 'ekko' && e.status === 'ok'), true)
  } finally {
    await fx.cleanup()
  }
})
