const MESSAGES = {
  zh: {
    title: 'ByteRover 共享记忆控制台',
    subtitle: '实时监控并管理 BRV 后台进程、自动沉淀开关、双模式模型配置与写入/运行日志',
    refresh: '刷新',
    restartDaemon: '重启 BRV',
    runDream: '执行 Dream 整理',
    tabOverview: '总览与控制',
    tabAudit: '写入与报错日志',
    tabDaemon: 'BRV 运行日志',
    tabModel: '模型与引擎',
    tabMemory: '记忆文件浏览',
    unauthorizedTitle: '尚未配置当前账号/Profile 的工作区规则',
    unauthorizedBody: '插件中心里的配置为全 Profile 全局共用的一份配置（并非每个 Profile 单独一份），请勿删除已有的 default 等规则。',
    existingRulesWarn: '重要提醒：当前账号已配置以下 Profile 规则（{profiles}），切勿删除！下方生成的配置已自动保留现有规则。',
    optionAutoTitle: '方式一（推荐）：开启多 Profile 自动匹配（一劳永逸）',
    optionAutoBody: '在「插件中心 → ByteRover 共享记忆 → 配置」中保留原有规则不动，将 autoMatchHermesProfile 设为 true 并保存，后续切换任意 Hermes Profile 均会自动匹配对应目录。',
    optionManualTitle: '方式二：仅手动追加当前 Profile 规则（已自动合并保留已有规则）',
    copyJsonBtn: '复制完整合并配置',
    copiedToast: '已复制到剪贴板',
    discoveredTitle: '自动探测到的候选 ByteRover 工作区',
    recommendedBadge: '当前 Profile 推荐',
    initedBadge: '已初始化 .brv',
    uninitedBadge: '未初始化 .brv',
    uninitBannerTitle: '当前工作区尚未初始化 .brv 目录',
    uninitBannerBody: '为避免对话调用工具时卡死，缺少 .brv 时所有记忆工具将立刻快速报错提示。点击右侧按钮可一键运行 brv init 初始化当前工作区。',
    initWorkspaceBtn: '一键初始化 .brv',
    hermesNativeWarn: '当前 Profile（{profile}）已开启 Hermes 原生 ByteRover 自动沉淀，建议保持 hermes 不勾选以避免重复写入。',
    hermesNativePaused: '当前 Profile（{profile}）配置了 Hermes 原生 ByteRover 但已关闭 auto_extract，可按需勾选 hermes 由本插件接管。',
    hermesNativeOff: '当前 Profile（{profile}）未启用 Hermes 原生 ByteRover，可自由勾选 hermes 由本插件统一沉淀。',
    pickWorkspace: '选择工作区目录',
    brvMissingBanner: '未检测到 brv CLI 可执行文件。请先在服务端运行 npm install -g byterover-cli 并在工作区执行 brv init。',
    testConn: '测试真实对话连通性',
    daemonAlertTitle: 'BRV 后台异步任务近期连续报错（{count} 次）',
    viewDaemonLogsBtn: '查看 BRV 运行日志',
    openModelTabBtn: '检查模型配置',
    recallTitle: '查询召回质量 (brv query-log)',
    loadRecall: '刷新召回统计',
    customAgentPlaceholder: '添加自定义 Agent ID...',
    addAgent: '添加',
    daemonOnline: '运行中',
    daemonOffline: '离线/休眠',
    statDaemon: 'BRV 守护进程',
    statQueue: '沉淀队列 (待/成/败)',
    statFiles: '记忆树文件数',
    statAuto: '后台自动沉淀',
    statModel: '当前生效模型',
    statErrors: '审计报错数',
    autoRunning: '运行中',
    autoPaused: '已暂停',
    pauseAuto: '暂停自动沉淀',
    resumeAuto: '恢复自动沉淀',
    saveControls: '保存自动沉淀规则',
    controlsTitle: '后台自动沉淀实时控制',
    agentsLabel: '参与自动沉淀的 Agent',
    minCharsLabel: '最小触发字数',
    quickCurateTitle: '手动写入记忆 (brv curate)',
    quickCuratePlaceholder: '输入一条自包含的事实、决策、排障结论或偏好...',
    detachLabel: '后台异步入队 (--detach)',
    submitCurate: '写入记忆',
    quickSearchTitle: '快速 BM25 检索 (零 Token)',
    quickSearchPlaceholder: '输入关键词搜索记忆树...',
    searchBtn: '搜索',
    clearLogs: '清空审计日志',
    filterAll: '全部',
    filterError: '仅报错',
    filterAuto: '自动沉淀',
    filterSkipped: '已跳过',
    filterTool: 'MCP 工具',
    filterControl: '模型与控制',
    daemonFilterAll: '全部行',
    daemonFilterError: '仅报错',
    daemonFilterWarn: '警告',
    daemonFilterTask: '任务流',
    dreamLogsTitle: '最近 Dream 后台记忆整理记录',
    modelCurrentTitle: '当前 BRV 生效提供商与模型',
    modeStudio: 'Studio 统一模型网关（支持全部 Studio 模型）',
    modeCustom: '自定义 OpenAI 兼容端点（保留直连中转站）',
    studioUrlLabel: 'Studio 网关地址',
    studioKeyLabel: 'Studio API Key',
    studioKeyHint: '在左侧栏 API Key（AK 图标）创建一个专用 Key；后端私有保存，不回传前端。',
    studioKeySaved: '已保存密钥（留空沿用）',
    studioKeyMissing: '未配置密钥',
    clearKey: '清除密钥',
    pickStudioModel: '选择 Studio 模型',
    customUrlLabel: '自定义 Base URL',
    customKeyLabel: 'API Key（仅切模型时可留空）',
    customModelLabel: '目标模型名称',
    recentModelsLabel: '快捷切换最近模型',
    restartAfterLabel: '应用后自动重启 BRV 守护进程使之立即生效',
    applyModel: '应用模型配置到 BRV',
    engineSettingsTitle: 'BRV 引擎参数 (brv settings)',
    loadSettings: '加载引擎参数',
    applyBtn: '应用',
    memoryFilterPlaceholder: '按路径关键字筛选记忆文件...',
    selectFileHint: '点击左侧任意记忆文件预览内容',
    confirmRestart: '确认重启 BRV 守护进程吗？进行中的异步任务可能需要重新排队。',
    confirmClearAudit: '确认清空当前 Profile 的插件审计日志吗？',
    confirmDream: '确认立即执行一次 brv dream 记忆整理吗？（可能耗时数十秒）',
    loading: '正在读取 ByteRover 状态...',
    noRecords: '暂无记录。',
    readonlyTip: '当前 Profile 为只读权限（allowWrite=false），写操作已禁用。',
  },
  en: {
    title: 'ByteRover Memory Console',
    subtitle: 'Monitor and control BRV daemon, auto-curation, Studio/custom models, and audit/runtime logs',
    refresh: 'Refresh',
    restartDaemon: 'Restart BRV',
    runDream: 'Run Dream',
    tabOverview: 'Overview & Controls',
    tabAudit: 'Audit & Error Logs',
    tabDaemon: 'BRV Daemon Logs',
    tabModel: 'Model & Engine',
    tabMemory: 'Memory Browser',
    unauthorizedTitle: 'Workspace Not Configured Yet',
    unauthorizedBody: 'Plugin Center configuration is shared globally across all profiles (not per-profile). Never delete existing profile rules such as default.',
    existingRulesWarn: 'Important: Your account already has rules for ({profiles}). Do NOT delete them! The merged JSON below preserves all existing rules.',
    optionAutoTitle: 'Option 1 (Recommended): Auto-Match All Hermes Profiles',
    optionAutoBody: 'Keep your existing rules in Plugin Center → ByteRover Memory → Configure and set autoMatchHermesProfile to true. All Hermes profiles will match automatically.',
    optionManualTitle: 'Option 2: Append This Profile Only (Merged Safe JSON)',
    copyJsonBtn: 'Copy Merged JSON',
    copiedToast: 'Copied to clipboard',
    discoveredTitle: 'Auto-Detected ByteRover Workspaces',
    recommendedBadge: 'Recommended for Profile',
    initedBadge: '.brv Ready',
    uninitedBadge: 'Not Initialized',
    uninitBannerTitle: 'Workspace .brv Directory Not Initialized',
    uninitBannerBody: 'To prevent hanging chats, memory tools fast-fail until .brv exists. Click the button to run `brv init` in this workspace.',
    initWorkspaceBtn: 'Initialize .brv Now',
    hermesNativeWarn: 'Hermes native ByteRover auto-extract is active on profile "{profile}". Keep "hermes" unchecked here to avoid duplicate curation.',
    hermesNativePaused: 'Hermes native ByteRover is enabled on "{profile}" with auto_extract disabled; you may check "hermes" here.',
    hermesNativeOff: 'Hermes native ByteRover is not enabled on "{profile}"; feel free to check "hermes" for plugin-managed auto-curation.',
    pickWorkspace: 'Pick Workspace',
    brvMissingBanner: 'brv CLI was not detected on this server. Install with `npm install -g byterover-cli` and run `brv init` in your workspace.',
    testConn: 'Test Real Chat',
    daemonAlertTitle: 'BRV background tasks failed recently ({count} consecutive errors)',
    viewDaemonLogsBtn: 'Open BRV Logs',
    openModelTabBtn: 'Check Model Config',
    recallTitle: 'Query Recall Metrics (brv query-log)',
    loadRecall: 'Load Recall Metrics',
    customAgentPlaceholder: 'Add custom agent ID...',
    addAgent: 'Add',
    daemonOnline: 'Online',
    daemonOffline: 'Offline / Idle',
    statDaemon: 'BRV Daemon',
    statQueue: 'Queue (P / OK / Err)',
    statFiles: 'Memory Files',
    statAuto: 'Auto-Curate',
    statModel: 'Active Model',
    statErrors: 'Audit Errors',
    autoRunning: 'Running',
    autoPaused: 'Paused',
    pauseAuto: 'Pause Auto-Curate',
    resumeAuto: 'Resume Auto-Curate',
    saveControls: 'Save Controls',
    controlsTitle: 'Background Auto-Curation Controls',
    agentsLabel: 'Enabled Agents',
    minCharsLabel: 'Min User Chars',
    quickCurateTitle: 'Manual Curate (brv curate)',
    quickCuratePlaceholder: 'Enter a self-contained fact, decision, or fix to store...',
    detachLabel: 'Async queue (--detach)',
    submitCurate: 'Curate Now',
    quickSearchTitle: 'Fast BM25 Search (Zero Token)',
    quickSearchPlaceholder: 'Search memory keywords...',
    searchBtn: 'Search',
    clearLogs: 'Clear Audit Logs',
    filterAll: 'All',
    filterError: 'Errors',
    filterAuto: 'Auto-Curate',
    filterSkipped: 'Skipped',
    filterTool: 'MCP Tools',
    filterControl: 'Model & Ops',
    daemonFilterAll: 'All Lines',
    daemonFilterError: 'Errors',
    daemonFilterWarn: 'Warnings',
    daemonFilterTask: 'Tasks',
    dreamLogsTitle: 'Recent Dream Consolidation Logs',
    modelCurrentTitle: 'Current Active BRV Provider & Model',
    modeStudio: 'Studio Unified Model Gateway (All Studio Models)',
    modeCustom: 'Custom OpenAI-Compatible Endpoint',
    studioUrlLabel: 'Studio Gateway URL',
    studioKeyLabel: 'Studio API Key',
    studioKeyHint: 'Create a dedicated Model API Key in Studio sidebar (AK icon). Stored privately on backend.',
    studioKeySaved: 'Key saved (leave blank to keep)',
    studioKeyMissing: 'No key saved',
    clearKey: 'Clear Key',
    pickStudioModel: 'Select Studio Model',
    customUrlLabel: 'Custom Base URL',
    customKeyLabel: 'API Key (optional when switching model only)',
    customModelLabel: 'Target Model',
    recentModelsLabel: 'Recent Models',
    restartAfterLabel: 'Restart BRV daemon after applying',
    applyModel: 'Apply Model to BRV',
    engineSettingsTitle: 'BRV Engine Settings (brv settings)',
    loadSettings: 'Load Settings',
    applyBtn: 'Apply',
    memoryFilterPlaceholder: 'Filter memory files by path...',
    selectFileHint: 'Click a memory file to preview its content',
    confirmRestart: 'Restart the BRV daemon now?',
    confirmClearAudit: 'Clear all audit logs for this profile?',
    confirmDream: 'Run brv dream memory consolidation now?',
    loading: 'Loading ByteRover status...',
    noRecords: 'No records yet.',
    readonlyTip: 'This profile is read-only (allowWrite=false). Write controls are disabled.',
  },
}

const KNOWN_AGENTS = ['antigravity', 'codex', 'claude-code', 'cursor', 'opencode', 'ekko-agent', 'hermes']

function pickMessages(locale) {
  const norm = String(locale || 'en').replaceAll('_', '-').toLowerCase()
  if (norm.startsWith('zh')) return { lang: norm.includes('tw') || norm.includes('hk') ? 'zh-TW' : 'zh', dir: 'ltr', t: MESSAGES.zh }
  return { lang: norm || 'en', dir: norm.startsWith('ar') ? 'rtl' : 'ltr', t: MESSAGES.en }
}

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (k === 'className') node.className = v
    else if (k === 'text') node.textContent = v
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v)
    else if (v !== undefined && v !== null) node.setAttribute(k, String(v))
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined) continue
    node.append(typeof child === 'string' ? document.createTextNode(child) : child)
  }
  return node
}

function parseRgbChannels(raw) {
  if (!raw || typeof raw !== 'string') return null
  const trimmed = raw.trim()
  const hex = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hex) {
    const h = hex[1]
    if (h.length === 3) return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)]
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  const nums = trimmed.match(/\d+(\.\d+)?/g)
  if (nums && nums.length >= 3) return [Number(nums[0]), Number(nums[1]), Number(nums[2])]
  return null
}

function syncAccentContrast(root) {
  const styles = getComputedStyle(document.documentElement)
  const rgb =
    parseRgbChannels(styles.getPropertyValue('--accent-primary-rgb')) ||
    parseRgbChannels(styles.getPropertyValue('--accent-primary'))
  if (!rgb) {
    const scheme = styles.getPropertyValue('--studio-color-scheme').trim().toLowerCase()
    root.style.setProperty('--brv-on-accent', scheme === 'dark' ? '#111827' : '#ffffff')
    return
  }
  const [r, g, b] = rgb.map(v => Math.min(255, Math.max(0, v)) / 255)
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  root.style.setProperty('--brv-on-accent', luminance > 0.55 ? '#111827' : '#ffffff')
}

function injectStyles(root) {
  const style = document.createElement('style')
  style.textContent = `
    :root, body {
      color-scheme: var(--studio-color-scheme, dark);
      color: var(--text-primary, #f3f4f6);
      background: transparent;
      margin: 0;
    }
    .brv-wrap {
      font-family: var(--font-family, system-ui, -apple-system, sans-serif);
      font-size: var(--font-size-base, 14px);
      line-height: var(--line-height, 1.5);
      color: var(--text-primary, #f3f4f6);
      padding: 16px 20px 40px;
      max-width: 1220px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
      box-sizing: border-box;
    }
    .brv-wrap *, .brv-wrap *::before, .brv-wrap *::after { box-sizing: border-box; }
    .brv-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    .brv-title { margin: 0; font-size: 20px; font-weight: 600; color: var(--text-primary, #f3f4f6); }
    .brv-sub { margin: 4px 0 0; color: var(--text-secondary, #9ca3af); font-size: 13px; }
    .brv-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .brv-btn {
      padding: 6px 12px;
      border-radius: var(--radius-component, 8px);
      border: var(--border-width, 1px) solid var(--border-color, rgba(255,255,255,0.16));
      background: var(--bg-secondary, rgba(255,255,255,0.06));
      color: var(--text-primary, #f3f4f6);
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      transition: filter 0.15s ease, border-color 0.15s ease;
    }
    .brv-btn:hover { border-color: var(--accent-primary, #3b82f6); filter: brightness(1.08); }
    .brv-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .brv-btn-primary {
      background: var(--accent-primary, #2563eb);
      border-color: var(--accent-primary, #2563eb);
      color: var(--brv-on-accent, #111827);
      font-weight: 600;
    }
    .brv-btn-danger {
      background: rgba(239,68,68,0.16);
      border-color: rgba(239,68,68,0.45);
      color: var(--error, #f87171);
    }
    .brv-btn-sm { padding: 4px 9px; font-size: 12px; }
    .brv-card {
      background: var(--theme-card-bg, var(--bg-card, rgba(255,255,255,0.04)));
      border: var(--border-width, 1px) solid var(--theme-card-border, var(--border-color, rgba(255,255,255,0.12)));
      border-radius: var(--radius-component, 10px);
      padding: 14px 16px;
      color: var(--text-primary, #f3f4f6);
    }
    .brv-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
    .brv-stat { padding: 12px 14px; }
    .brv-stat-val { font-size: 19px; font-weight: 700; line-height: 1.25; color: var(--text-primary, #f3f4f6); word-break: break-word; }
    .brv-stat-lbl { font-size: 12px; color: var(--text-secondary, #9ca3af); margin-top: 4px; }
    .brv-tabs { display: flex; flex-wrap: wrap; gap: 6px; border-bottom: var(--border-width, 1px) solid var(--border-color, rgba(255,255,255,0.12)); padding-bottom: 8px; }
    .brv-tab {
      padding: 6px 12px;
      border-radius: var(--radius-component, 8px);
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-secondary, #9ca3af);
      cursor: pointer;
      font-weight: 500;
      font-size: 13px;
    }
    .brv-tab:hover { color: var(--text-primary, #f3f4f6); }
    .brv-tab.active {
      color: var(--text-primary, #f3f4f6);
      background: var(--bg-secondary, rgba(255,255,255,0.09));
      border-color: var(--border-color, rgba(255,255,255,0.16));
    }
    .brv-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 14px; }
    .brv-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .brv-chip {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      border: var(--border-width, 1px) solid var(--border-color, rgba(255,255,255,0.16));
      background: var(--bg-secondary, rgba(255,255,255,0.04));
      color: var(--text-secondary, #cbd5e1);
      cursor: pointer;
    }
    .brv-chip:hover { color: var(--text-primary, #f3f4f6); border-color: var(--accent-primary, #3b82f6); }
    .brv-chip.active {
      background: var(--accent-primary, #2563eb);
      color: var(--brv-on-accent, #111827);
      border-color: var(--accent-primary, #2563eb);
      font-weight: 600;
    }
    .brv-input, .brv-select, .brv-textarea {
      padding: 6px 10px;
      border-radius: var(--radius-component, 8px);
      border: var(--border-width, 1px) solid var(--theme-input-border, var(--border-color, rgba(255,255,255,0.18)));
      background: var(--theme-input-bg, var(--bg-input, rgba(255,255,255,0.06)));
      color: var(--text-primary, #f3f4f6);
      font-size: 13px;
    }
    .brv-textarea { width: 100%; min-height: 82px; resize: vertical; font-family: inherit; }
    .brv-select option { background: var(--bg-card, #1e1e1e); color: var(--text-primary, #f3f4f6); }
    .brv-badge {
      display: inline-block; padding: 2px 7px; border-radius: 6px; font-size: 11px; font-weight: 600;
      border: 1px solid var(--border-color, rgba(255,255,255,0.18)); color: var(--text-secondary, #cbd5e1);
    }
    .brv-badge-ok { background: rgba(34,197,94,0.18); color: var(--success, #4ade80); border-color: rgba(34,197,94,0.42); }
    .brv-badge-warn { background: rgba(245,158,11,0.2); color: var(--warning, #fbbf24); border-color: rgba(245,158,11,0.45); }
    .brv-badge-err { background: rgba(239,68,68,0.2); color: var(--error, #f87171); border-color: rgba(239,68,68,0.45); }
    .brv-badge-info { background: rgba(59,130,246,0.2); color: #60a5fa; border-color: rgba(59,130,246,0.45); }
    .brv-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .brv-table th, .brv-table td {
      text-align: left; padding: 8px; vertical-align: top;
      border-bottom: var(--border-width, 1px) solid var(--border-light, var(--border-color, rgba(255,255,255,0.1)));
    }
    .brv-table th { font-size: 12px; color: var(--text-secondary, #9ca3af); font-weight: 600; }
    .brv-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; word-break: break-all; }
    .brv-muted { color: var(--text-secondary, #9ca3af); font-size: 12px; }
    .brv-err-box {
      margin-top: 6px; padding: 6px 8px; border-radius: 6px;
      background: rgba(239,68,68,0.14); border: 1px solid rgba(239,68,68,0.35);
      color: var(--error, #f87171); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; white-space: pre-wrap; word-break: break-word;
    }
    .brv-log-box {
      background: rgba(0,0,0,0.25); border: 1px solid var(--border-color, rgba(255,255,255,0.12));
      border-radius: 8px; padding: 10px 12px; max-height: 430px; overflow: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; line-height: 1.48;
    }
    .brv-log-line { padding: 2px 0; white-space: pre-wrap; word-break: break-word; }
    .brv-log-error { color: var(--error, #f87171); }
    .brv-log-warn { color: var(--warning, #fbbf24); }
    .brv-log-task { color: #60a5fa; }
    .brv-log-info { color: var(--text-secondary, #cbd5e1); }
    .brv-form-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 11px; }
    .brv-split { display: grid; grid-template-columns: minmax(260px, 360px) 1fr; gap: 14px; }
    @media (max-width: 820px) { .brv-split { grid-template-columns: 1fr; } }
    .brv-file-item { padding: 7px 9px; border-radius: 7px; cursor: pointer; border: 1px solid transparent; margin-bottom: 4px; }
    .brv-file-item:hover { background: var(--bg-secondary, rgba(255,255,255,0.06)); }
    .brv-file-item.active { background: var(--bg-secondary, rgba(255,255,255,0.1)); border-color: var(--accent-primary, #3b82f6); }
    .brv-preview-pre { margin: 0; white-space: pre-wrap; word-break: break-word; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; max-height: 520px; overflow: auto; }
  `
  root.append(style)
}

function fmtTime(ts) {
  if (!ts) return '-'
  try {
    return new Date(ts).toLocaleString()
  } catch {
    return String(ts)
  }
}

/** @param {HTMLElement} root @param {import('@ekko-studio/plugin-sdk').ClientContext} ctx */
export async function mount(root, ctx) {
  const { lang, dir, t } = pickMessages(ctx.locale)
  root.lang = lang
  root.dir = dir
  root.textContent = ''
  injectStyles(root)
  syncAccentContrast(root)
  const themeObserver = new MutationObserver(() => syncAccentContrast(root))
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] })

  const container = el('div', { className: 'brv-wrap' })
  root.append(container)

  const state = {
    busy: false,
    activeTab: 'overview',
    overview: null,
    controlsDraft: null,
    // Quick workbench
    curateText: '',
    curateDetach: true,
    searchQuery: '',
    searchResults: null,
    // Audit tab
    auditEntries: [],
    auditFilter: 'all',
    auditQuery: '',
    // Daemon tab
    daemonData: null,
    daemonFile: '',
    daemonLevel: 'all',
    daemonQuery: '',
    daemonLimit: 200,
    // Model tab
    modelDraft: null,
    brvSettings: null,
    testConnResult: null,
    // Onboarding & recall
    pickedWorkspace: '',
    customAgentInput: '',
    recallSummary: null,
    // Memory tab
    memoryFiles: [],
    memoryQuery: '',
    selectedMemoryPath: '',
    memoryPreview: null,
  }

  async function loadOverview() {
    state.busy = true
    render()
    try {
      const ov = await ctx.rpc.call('get-overview')
      state.overview = ov
      state.controlsDraft = {
        autoCurate: ov.controls.autoCurate,
        autoCurateAgents: [...ov.controls.autoCurateAgents],
        minUserChars: ov.controls.minUserChars,
      }
      if (!state.modelDraft) {
        state.modelDraft = {
          mode: ov.modelInfo.mode,
          studioBaseUrl: ov.modelInfo.studioBaseUrl,
          studioApiKey: '',
          clearStudioApiKey: false,
          studioModelRef: ov.modelInfo.studioModelRef ? { ...ov.modelInfo.studioModelRef } : null,
          customBaseUrl: ov.modelInfo.baseUrl || '',
          customApiKey: '',
          customModel: ov.modelInfo.activeModel || '',
          restartAfter: true,
        }
      }
    } catch (err) {
      ctx.ui.notify(err?.message || String(err), 'error')
    } finally {
      state.busy = false
      render()
    }
  }

  async function loadAudit() {
    if (!state.overview?.authorized) return
    try {
      const input = { limit: 200 }
      if (state.auditFilter === 'error') input.status = 'error'
      else if (state.auditFilter === 'skipped') input.status = 'skipped'
      else if (state.auditFilter === 'auto_curate') input.category = 'auto_curate'
      else if (state.auditFilter === 'tool') input.category = 'tool'
      else if (state.auditFilter === 'control') input.category = 'control'
      if (state.auditQuery.trim()) input.query = state.auditQuery.trim()
      const res = await ctx.rpc.call('get-audit-logs', input)
      state.auditEntries = res.entries || []
      render()
    } catch (err) {
      ctx.ui.notify(err?.message || String(err), 'error')
    }
  }

  async function loadDaemonLogs() {
    if (!state.overview?.authorized) return
    try {
      const input = { level: state.daemonLevel, limit: state.daemonLimit }
      if (state.daemonFile) input.file = state.daemonFile
      if (state.daemonQuery.trim()) input.query = state.daemonQuery.trim()
      state.daemonData = await ctx.rpc.call('get-daemon-logs', input)
      if (!state.daemonFile && state.daemonData.activeFile) state.daemonFile = state.daemonData.activeFile
      render()
    } catch (err) {
      ctx.ui.notify(err?.message || String(err), 'error')
    }
  }

  async function loadBrvSettings() {
    if (!state.overview?.authorized) return
    try {
      const res = await ctx.rpc.call('get-brv-settings')
      state.brvSettings = res.items || []
      render()
    } catch (err) {
      ctx.ui.notify(err?.message || String(err), 'error')
    }
  }

  async function loadRecallSummary() {
    if (!state.overview?.authorized) return
    try {
      state.recallSummary = await ctx.rpc.call('get-recall-summary')
      render()
    } catch (err) {
      ctx.ui.notify(err?.message || String(err), 'error')
    }
  }

  async function loadMemoryFiles() {
    if (!state.overview?.authorized) return
    try {
      const input = { limit: 150 }
      if (state.memoryQuery.trim()) input.query = state.memoryQuery.trim()
      const res = await ctx.rpc.call('list-memory-files', input)
      state.memoryFiles = res.files || []
      render()
    } catch (err) {
      ctx.ui.notify(err?.message || String(err), 'error')
    }
  }

  async function openMemoryFile(filePath) {
    state.selectedMemoryPath = filePath
    state.memoryPreview = null
    render()
    try {
      state.memoryPreview = await ctx.rpc.call('read-memory-file', { path: filePath })
      render()
    } catch (err) {
      ctx.ui.notify(err?.message || String(err), 'error')
    }
  }

  async function switchTab(tab) {
    state.activeTab = tab
    render()
    if (tab === 'audit') await loadAudit()
    else if (tab === 'daemon') await loadDaemonLogs()
    else if (tab === 'model' && !state.brvSettings) await loadBrvSettings()
    else if (tab === 'memory') await loadMemoryFiles()
  }

  async function saveControls(overridePatch = null) {
    if (!state.controlsDraft) return
    const payload = { ...state.controlsDraft, ...(overridePatch || {}) }
    if (payload.autoCurateAgents.length === 0) {
      ctx.ui.notify('请至少勾选一个 Agent', 'error')
      return
    }
    state.busy = true
    render()
    try {
      const res = await ctx.rpc.call('save-controls', payload)
      ctx.ui.notify(res.message || '已保存', 'success')
      await loadOverview()
    } catch (err) {
      state.busy = false
      render()
      ctx.ui.notify(err?.message || String(err), 'error')
    }
  }

  async function handleRestart() {
    if (!(await ctx.ui.confirm(t.confirmRestart))) return
    state.busy = true
    render()
    try {
      const res = await ctx.rpc.call('restart-daemon')
      ctx.ui.notify(res.message || 'Done', 'success')
      await loadOverview()
    } catch (err) {
      state.busy = false
      render()
      ctx.ui.notify(err?.message || String(err), 'error')
    }
  }

  async function handleDream() {
    if (!(await ctx.ui.confirm(t.confirmDream))) return
    state.busy = true
    render()
    try {
      const res = await ctx.rpc.call('run-dream')
      ctx.ui.notify(res.message || 'Dream finished', 'success')
      await loadOverview()
    } catch (err) {
      state.busy = false
      render()
      ctx.ui.notify(err?.message || String(err), 'error')
    }
  }

  async function handleInitWorkspace() {
    state.busy = true
    render()
    try {
      const res = await ctx.rpc.call('init-workspace')
      ctx.ui.notify(res.message || 'Initialized', 'success')
      await loadOverview()
    } catch (err) {
      state.busy = false
      render()
      ctx.ui.notify(err?.message || String(err), 'error')
    }
  }

  function renderOverviewTab(ov) {
    const frag = document.createDocumentFragment()
    const canWrite = ov.allowWrite
    const draft = state.controlsDraft

    // Controls card
    const controlsCard = el('div', { className: 'brv-card' }, [
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;' }, [
        el('div', {}, [
          el('strong', { text: t.controlsTitle }),
          el('div', { className: 'brv-muted', text: `Profile: ${ov.profile} · Workspace: ${ov.workspacePath}` }),
        ]),
        el('button', {
          className: ov.controls.autoCurate ? 'brv-btn brv-btn-danger' : 'brv-btn brv-btn-primary',
          text: ov.controls.autoCurate ? t.pauseAuto : t.resumeAuto,
          disabled: (!canWrite || state.busy) ? 'true' : null,
          onClick: () => saveControls({ autoCurate: !ov.controls.autoCurate }),
        }),
      ]),
    ])

    const agentMap = new Map()
    for (const a of ov.availableAgents || []) {
      agentMap.set(a.id, a)
    }
    for (const id of KNOWN_AGENTS) {
      if (!agentMap.has(id)) agentMap.set(id, { id, name: id, installed: false, source: 'builtin' })
    }
    for (const id of draft.autoCurateAgents || []) {
      if (!agentMap.has(id)) agentMap.set(id, { id, name: id, installed: true, source: 'configured' })
    }
    const agentChecks = [...agentMap.values()].map(agentObj => {
      const agent = agentObj.id
      const box = el('input', { type: 'checkbox', disabled: !canWrite ? 'true' : null })
      box.checked = draft.autoCurateAgents.includes(agent) || (agent === 'ekko-agent' && draft.autoCurateAgents.includes('ekko'))
      box.addEventListener('change', e => {
        if (e.target.checked) {
          if (!draft.autoCurateAgents.includes(agent)) draft.autoCurateAgents.push(agent)
        } else {
          draft.autoCurateAgents = draft.autoCurateAgents.filter(a => a !== agent && !(agent === 'ekko-agent' && a === 'ekko'))
        }
      })
      const labelText = agentObj.name && agentObj.name.toLowerCase() !== agent ? `${agentObj.name} (${agent})` : agent
      const titleTip = agent === 'hermes' && ov.hermesNative?.enabled && ov.hermesNative?.autoExtract
        ? t.hermesNativeWarn.replace('{profile}', ov.profile)
        : (agentObj.source ? `${agentObj.source}${agentObj.installed ? '' : ' · not installed'}` : '')
      return el('label', { style: 'display:inline-flex;align-items:center;gap:5px;cursor:pointer;', title: titleTip }, [
        box,
        labelText,
        agent === 'hermes' && ov.hermesNative?.enabled && ov.hermesNative?.autoExtract
          ? el('span', { className: 'brv-badge brv-badge-warn', text: '原生已开' })
          : null,
      ])
    })

    const customAgentIn = el('input', {
      className: 'brv-input',
      style: 'width:150px;',
      placeholder: t.customAgentPlaceholder,
      value: state.customAgentInput,
      disabled: !canWrite ? 'true' : null,
    })
    customAgentIn.addEventListener('input', e => { state.customAgentInput = e.target.value })

    const minCharsInput = el('input', {
      className: 'brv-input',
      type: 'number',
      min: '1',
      max: '500',
      style: 'width:84px;',
      value: String(draft.minUserChars),
      disabled: !canWrite ? 'true' : null,
    })
    minCharsInput.addEventListener('change', e => {
      const val = Number(e.target.value)
      if (Number.isInteger(val) && val >= 1 && val <= 500) draft.minUserChars = val
    })

    controlsCard.append(
      el('div', { className: 'brv-form-row' }, [
        el('span', { className: 'brv-muted', text: `${t.agentsLabel}:` }),
        ...agentChecks,
        customAgentIn,
        el('button', {
          className: 'brv-btn brv-btn-sm',
          text: t.addAgent,
          disabled: !canWrite ? 'true' : null,
          onClick: () => {
            const val = state.customAgentInput.trim().toLowerCase()
            if (val && !draft.autoCurateAgents.includes(val)) {
              draft.autoCurateAgents.push(val)
              state.customAgentInput = ''
              render()
            }
          },
        }),
      ]),
      el('div', { className: 'brv-form-row', style: 'margin-bottom:0;' }, [
        el('span', { className: 'brv-muted', text: `${t.minCharsLabel}:` }),
        minCharsInput,
        el('button', {
          className: 'brv-btn brv-btn-primary brv-btn-sm',
          text: t.saveControls,
          disabled: (!canWrite || state.busy) ? 'true' : null,
          onClick: () => saveControls(),
        }),
      ]),
    )
    if (ov.hermesNative) {
      const nativeMsg = ov.hermesNative.enabled
        ? (ov.hermesNative.autoExtract ? t.hermesNativeWarn : t.hermesNativePaused)
        : t.hermesNativeOff
      controlsCard.append(
        el('div', {
          className: 'brv-muted',
          style: `margin-top:8px;${ov.hermesNative.enabled && ov.hermesNative.autoExtract ? 'color:var(--warning,#fbbf24);' : ''}`,
          text: nativeMsg.replace('{profile}', ov.profile),
        }),
      )
    }
    if (!canWrite) controlsCard.append(el('div', { className: 'brv-muted', style: 'margin-top:8px;', text: t.readonlyTip }))
    frag.append(controlsCard)

    // Recall metrics card
    const recallCard = el('div', { className: 'brv-card' }, [
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;' }, [
        el('strong', { text: t.recallTitle }),
        el('button', { className: 'brv-btn brv-btn-sm', text: t.loadRecall, disabled: state.busy ? 'true' : null, onClick: loadRecallSummary }),
      ]),
    ])
    if (state.recallSummary) {
      const r = state.recallSummary
      recallCard.append(
        el('div', { className: 'brv-muted', style: 'margin-top:8px;', text: r.available
          ? `Completed: ${r.completed} · Errors: ${r.errors} · Cache Hit: ${Math.round(r.cacheHitRate <= 1 ? r.cacheHitRate * 100 : r.cacheHitRate)}% · Coverage: ${Math.round(r.coverageRate <= 1 ? r.coverageRate * 100 : r.coverageRate)}% · Avg/P50/P95: ${Math.round(r.avgMs)}/${Math.round(r.p50Ms)}/${Math.round(r.p95Ms)} ms${r.topTopics.length ? ` · Top: ${r.topTopics.slice(0, 5).join(', ')}` : ''}`
          : 'brv query-log summary unavailable' }),
      )
    }
    frag.append(recallCard)

    // Two-column quick workbench
    const curateArea = el('textarea', {
      className: 'brv-textarea',
      placeholder: t.quickCuratePlaceholder,
      disabled: !canWrite ? 'true' : null,
    })
    curateArea.value = state.curateText
    curateArea.addEventListener('input', e => { state.curateText = e.target.value })

    const detachBox = el('input', { type: 'checkbox', disabled: !canWrite ? 'true' : null })
    detachBox.checked = state.curateDetach
    detachBox.addEventListener('change', e => { state.curateDetach = e.target.checked })

    const curateCard = el('div', { className: 'brv-card' }, [
      el('div', { style: 'font-weight:600;margin-bottom:8px;', text: t.quickCurateTitle }),
      curateArea,
      el('div', { className: 'brv-form-row', style: 'margin-top:8px;margin-bottom:0;justify-content:space-between;' }, [
        el('label', { style: 'display:inline-flex;align-items:center;gap:6px;font-size:12px;' }, [detachBox, t.detachLabel]),
        el('button', {
          className: 'brv-btn brv-btn-primary brv-btn-sm',
          text: t.submitCurate,
          disabled: (!canWrite || state.busy) ? 'true' : null,
          onClick: async () => {
            if (!state.curateText.trim()) return
            state.busy = true
            render()
            try {
              const res = await ctx.rpc.call('manual-curate', { content: state.curateText.trim(), detach: state.curateDetach })
              state.curateText = ''
              ctx.ui.notify(res.message || 'Done', 'success')
              await loadOverview()
            } catch (err) {
              state.busy = false
              render()
              ctx.ui.notify(err?.message || String(err), 'error')
            }
          },
        }),
      ]),
    ])

    const searchInput = el('input', {
      className: 'brv-input',
      style: 'flex:1;',
      type: 'search',
      placeholder: t.quickSearchPlaceholder,
      value: state.searchQuery,
    })
    searchInput.addEventListener('input', e => { state.searchQuery = e.target.value })
    searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch() })

    async function doSearch() {
      if (!state.searchQuery.trim()) return
      state.busy = true
      render()
      try {
        state.searchResults = await ctx.rpc.call('quick-search', { query: state.searchQuery.trim(), limit: 10 })
      } catch (err) {
        ctx.ui.notify(err?.message || String(err), 'error')
      } finally {
        state.busy = false
        render()
      }
    }

    const searchCard = el('div', { className: 'brv-card' }, [
      el('div', { style: 'font-weight:600;margin-bottom:8px;', text: t.quickSearchTitle }),
      el('div', { className: 'brv-form-row' }, [
        searchInput,
        el('button', { className: 'brv-btn brv-btn-primary brv-btn-sm', text: t.searchBtn, disabled: state.busy ? 'true' : null, onClick: doSearch }),
      ]),
    ])

    if (state.searchResults) {
      if (state.searchResults.results.length === 0) {
        searchCard.append(el('div', { className: 'brv-muted', text: t.noRecords }))
      } else {
        for (const r of state.searchResults.results) {
          searchCard.append(
            el('div', {
              className: 'brv-file-item',
              onClick: () => {
                state.activeTab = 'memory'
                loadMemoryFiles()
                openMemoryFile(r.path)
              },
            }, [
              el('div', { className: 'brv-mono', style: 'font-weight:600;', text: `[${r.score}] ${r.path}` }),
              el('div', { className: 'brv-muted', text: r.excerpt.slice(0, 160) }),
            ]),
          )
        }
      }
    }

    frag.append(el('div', { className: 'brv-grid-2' }, [curateCard, searchCard]))
    return frag
  }

  function renderAuditTab(ov) {
    const card = el('div', { className: 'brv-card' })
    const chips = [
      ['all', t.filterAll],
      ['error', t.filterError],
      ['auto_curate', t.filterAuto],
      ['skipped', t.filterSkipped],
      ['tool', t.filterTool],
      ['control', t.filterControl],
    ]
    const searchInput = el('input', {
      className: 'brv-input',
      type: 'search',
      placeholder: '搜索动作、摘要或报错...',
      value: state.auditQuery,
    })
    searchInput.addEventListener('input', e => { state.auditQuery = e.target.value })
    searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') loadAudit() })

    card.append(
      el('div', { className: 'brv-form-row', style: 'justify-content:space-between;' }, [
        el('div', { className: 'brv-chips' }, chips.map(([key, label]) => el('button', {
          className: state.auditFilter === key ? 'brv-chip active' : 'brv-chip',
          text: label,
          onClick: () => { state.auditFilter = key; loadAudit() },
        }))),
        el('div', { className: 'brv-actions' }, [
          searchInput,
          el('button', { className: 'brv-btn brv-btn-sm', text: t.refresh, onClick: loadAudit }),
          ov.allowWrite
            ? el('button', {
                className: 'brv-btn brv-btn-sm brv-btn-danger',
                text: t.clearLogs,
                onClick: async () => {
                  if (!(await ctx.ui.confirm(t.confirmClearAudit))) return
                  await ctx.rpc.call('clear-audit-logs')
                  await loadAudit()
                  await loadOverview()
                },
              })
            : null,
        ]),
      ]),
    )

    if (state.auditEntries.length === 0) {
      card.append(el('div', { className: 'brv-muted', text: t.noRecords }))
      return card
    }

    const tbody = el('tbody', {}, state.auditEntries.map(item => {
      const badgeCls = item.status === 'error' ? 'brv-badge brv-badge-err' : item.status === 'skipped' ? 'brv-badge brv-badge-warn' : 'brv-badge brv-badge-ok'
      return el('tr', {}, [
        el('td', { className: 'brv-mono brv-muted', style: 'white-space:nowrap;', text: fmtTime(item.timestamp) }),
        el('td', {}, [
          el('span', { className: badgeCls, text: item.status }),
          el('div', { className: 'brv-muted', style: 'margin-top:2px;', text: `${item.category} / ${item.action}` }),
          item.agent ? el('div', { className: 'brv-muted', text: `Agent: ${item.agent}` }) : null,
        ]),
        el('td', {}, [
          el('div', { text: item.summary }),
          item.durationMs !== undefined ? el('div', { className: 'brv-muted', text: `耗时 ${item.durationMs} ms` }) : null,
          item.error ? el('div', { className: 'brv-err-box', text: item.error }) : null,
        ]),
      ])
    }))
    card.append(el('table', { className: 'brv-table' }, [tbody]))
    return card
  }

  function renderDaemonTab() {
    const frag = document.createDocumentFragment()
    const data = state.daemonData
    const card = el('div', { className: 'brv-card' })

    const fileSel = el(
      'select',
      { className: 'brv-select' },
      (data?.files || []).map(f => {
        const opt = el('option', { value: f.name, text: `${f.name} (${Math.round(f.size / 1024)} KB)` })
        if (f.name === (state.daemonFile || data?.activeFile)) opt.selected = true
        return opt
      }),
    )
    fileSel.addEventListener('change', e => { state.daemonFile = e.target.value; loadDaemonLogs() })

    const limitSel = el('select', { className: 'brv-select' }, [100, 200, 500].map(n => {
      const opt = el('option', { value: String(n), text: `最近 ${n} 行` })
      if (state.daemonLimit === n) opt.selected = true
      return opt
    }))
    limitSel.addEventListener('change', e => { state.daemonLimit = Number(e.target.value); loadDaemonLogs() })

    const searchInput = el('input', { className: 'brv-input', type: 'search', placeholder: '关键字过滤日志...', value: state.daemonQuery })
    searchInput.addEventListener('input', e => { state.daemonQuery = e.target.value })
    searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') loadDaemonLogs() })

    const levels = [['all', t.daemonFilterAll], ['error', t.daemonFilterError], ['warn', t.daemonFilterWarn], ['task', t.daemonFilterTask]]

    card.append(
      el('div', { className: 'brv-form-row', style: 'justify-content:space-between;' }, [
        el('div', { className: 'brv-chips' }, levels.map(([k, lbl]) => el('button', {
          className: state.daemonLevel === k ? 'brv-chip active' : 'brv-chip',
          text: lbl,
          onClick: () => { state.daemonLevel = k; loadDaemonLogs() },
        }))),
        el('div', { className: 'brv-actions' }, [
          fileSel,
          limitSel,
          searchInput,
          el('button', { className: 'brv-btn brv-btn-sm', text: t.refresh, onClick: loadDaemonLogs }),
        ]),
      ]),
    )

    const logBox = el('div', { className: 'brv-log-box' })
    const lines = data?.lines || []
    if (lines.length === 0) {
      logBox.append(el('div', { className: 'brv-muted', text: t.noRecords }))
    } else {
      for (const line of lines) {
        logBox.append(el('div', { className: `brv-log-line brv-log-${line.level}`, text: line.text }))
      }
    }
    card.append(logBox)
    frag.append(card)

    const dreamCard = el('div', { className: 'brv-card' }, [
      el('div', { style: 'font-weight:600;margin-bottom:8px;', text: t.dreamLogsTitle }),
    ])
    const dreams = data?.dreamLogs || []
    if (dreams.length === 0) {
      dreamCard.append(el('div', { className: 'brv-muted', text: t.noRecords }))
    } else {
      dreamCard.append(
        el('table', { className: 'brv-table' }, [
          el('tbody', {}, dreams.map(d => el('tr', {}, [
            el('td', { className: 'brv-mono', style: 'white-space:nowrap;', text: d.id }),
            el('td', { className: 'brv-muted', style: 'white-space:nowrap;', text: fmtTime(d.mtimeMs) }),
            el('td', { text: d.summary }),
          ]))),
        ]),
      )
    }
    frag.append(dreamCard)
    return frag
  }

  function renderModelTab(ov) {
    const frag = document.createDocumentFragment()
    const canWrite = ov.allowWrite
    const mi = ov.modelInfo
    const draft = state.modelDraft

    frag.append(
      el('div', { className: 'brv-card' }, [
        el('div', { style: 'font-weight:600;margin-bottom:6px;', text: t.modelCurrentTitle }),
        el('div', { className: 'brv-mono', text: `Provider: ${mi.activeProvider || '-'}   |   Model: ${mi.activeModel || '-'}` }),
        el('div', { className: 'brv-mono brv-muted', style: 'margin-top:4px;', text: `Base URL: ${mi.baseUrl || '-'}` }),
      ]),
    )

    const modeCard = el('div', { className: 'brv-card' }, [
      el('div', { className: 'brv-chips', style: 'margin-bottom:14px;' }, [
        el('button', {
          className: draft.mode === 'studio_gateway' ? 'brv-chip active' : 'brv-chip',
          text: t.modeStudio,
          onClick: () => { draft.mode = 'studio_gateway'; render() },
        }),
        el('button', {
          className: draft.mode === 'custom_openai' ? 'brv-chip active' : 'brv-chip',
          text: t.modeCustom,
          onClick: () => { draft.mode = 'custom_openai'; render() },
        }),
      ]),
    ])

    if (draft.mode === 'studio_gateway') {
      const urlIn = el('input', { className: 'brv-input brv-mono', style: 'flex:1;min-width:280px;', value: draft.studioBaseUrl })
      urlIn.addEventListener('input', e => { draft.studioBaseUrl = e.target.value })

      const keyIn = el('input', {
        className: 'brv-input brv-mono',
        type: 'password',
        style: 'flex:1;min-width:240px;',
        placeholder: mi.hasStudioApiKey ? t.studioKeySaved : 'sk-ekko-...',
        value: draft.studioApiKey,
      })
      keyIn.addEventListener('input', e => { draft.studioApiKey = e.target.value; draft.clearStudioApiKey = false })

      const pickedText = draft.studioModelRef ? `${draft.studioModelRef.provider} / ${draft.studioModelRef.model}` : '未选择'

      modeCard.append(
        el('div', { className: 'brv-form-row' }, [el('label', { style: 'min-width:120px;', text: t.studioUrlLabel }), urlIn]),
        el('div', { className: 'brv-form-row' }, [
          el('label', { style: 'min-width:120px;', text: t.studioKeyLabel }),
          keyIn,
          el('span', { className: mi.hasStudioApiKey ? 'brv-badge brv-badge-ok' : 'brv-badge brv-badge-warn', text: mi.hasStudioApiKey ? t.studioKeySaved : t.studioKeyMissing }),
          mi.hasStudioApiKey
            ? el('button', {
                className: 'brv-btn brv-btn-sm',
                text: t.clearKey,
                onClick: () => { draft.studioApiKey = ''; draft.clearStudioApiKey = true; ctx.ui.notify('将在点击应用时清除已保存密钥', 'info') },
              })
            : null,
        ]),
        el('div', { className: 'brv-muted', style: 'margin:-6px 0 12px 130px;', text: t.studioKeyHint }),
        el('div', { className: 'brv-form-row' }, [
          el('label', { style: 'min-width:120px;', text: 'Studio 模型' }),
          el('span', { className: 'brv-mono', text: pickedText }),
          el('button', {
            className: 'brv-btn brv-btn-sm',
            text: t.pickStudioModel,
            onClick: async () => {
              const picked = await ctx.ui.selectModel({
                current: draft.studioModelRef ? { provider: draft.studioModelRef.provider, model: draft.studioModelRef.model } : undefined,
              })
              if (picked) {
                draft.studioModelRef = {
                  provider: picked.provider,
                  model: picked.model,
                  ...(picked.profile ? { profile: picked.profile } : {}),
                  ...(picked.apiMode ? { apiMode: picked.apiMode } : {}),
                }
                render()
              }
            },
          }),
        ]),
      )
    } else {
      const urlIn = el('input', { className: 'brv-input brv-mono', style: 'flex:1;min-width:280px;', value: draft.customBaseUrl })
      urlIn.addEventListener('input', e => { draft.customBaseUrl = e.target.value })

      const modelIn = el('input', { className: 'brv-input brv-mono', style: 'flex:1;min-width:240px;', value: draft.customModel })
      modelIn.addEventListener('input', e => { draft.customModel = e.target.value })

      const keyIn = el('input', {
        className: 'brv-input brv-mono',
        type: 'password',
        style: 'flex:1;min-width:240px;',
        placeholder: '仅切模型可留空，更换地址/密钥时填写',
        value: draft.customApiKey,
      })
      keyIn.addEventListener('input', e => { draft.customApiKey = e.target.value })

      modeCard.append(
        el('div', { className: 'brv-form-row' }, [el('label', { style: 'min-width:140px;', text: t.customUrlLabel }), urlIn]),
        el('div', { className: 'brv-form-row' }, [el('label', { style: 'min-width:140px;', text: t.customModelLabel }), modelIn]),
        mi.recentModels.length > 0
          ? el('div', { className: 'brv-form-row' }, [
              el('span', { className: 'brv-muted', style: 'min-width:140px;', text: t.recentModelsLabel }),
              el('div', { className: 'brv-chips' }, mi.recentModels.map(m => el('button', {
                className: draft.customModel === m ? 'brv-chip active' : 'brv-chip',
                text: m,
                onClick: () => { draft.customModel = m; render() },
              }))),
            ])
          : null,
        el('div', { className: 'brv-form-row' }, [el('label', { style: 'min-width:140px;', text: t.customKeyLabel }), keyIn]),
      )
    }

    const restartCheck = el('input', { type: 'checkbox' })
    restartCheck.checked = Boolean(draft.restartAfter)
    restartCheck.addEventListener('change', e => { draft.restartAfter = e.target.checked })

    modeCard.append(
      el('div', { className: 'brv-form-row', style: 'margin-top:10px;margin-bottom:0;justify-content:space-between;' }, [
        el('label', { style: 'display:inline-flex;align-items:center;gap:6px;font-size:13px;' }, [restartCheck, t.restartAfterLabel]),
        el('div', { className: 'brv-actions' }, [
          el('button', {
            className: 'brv-btn',
            text: t.testConn,
            disabled: state.busy ? 'true' : null,
            onClick: async () => {
              state.busy = true
              state.testConnResult = null
              render()
              try {
                const payload = {
                  mode: draft.mode,
                  baseUrl: draft.mode === 'studio_gateway' ? draft.studioBaseUrl : draft.customBaseUrl,
                  ...(draft.mode === 'studio_gateway'
                    ? {
                        ...(draft.studioApiKey ? { apiKey: draft.studioApiKey } : {}),
                        ...(draft.studioModelRef ? { studioModelRef: draft.studioModelRef } : {}),
                      }
                    : {
                        ...(draft.customApiKey ? { apiKey: draft.customApiKey } : {}),
                        ...(draft.customModel.trim() ? { model: draft.customModel.trim() } : {}),
                      }),
                }
                const res = await ctx.rpc.call('test-model-connection', payload)
                state.testConnResult = res
                ctx.ui.notify(res.message, res.ok ? 'success' : 'error')
              } catch (err) {
                ctx.ui.notify(err?.message || String(err), 'error')
              } finally {
                state.busy = false
                render()
              }
            },
          }),
          el('button', {
            className: 'brv-btn brv-btn-primary',
            text: t.applyModel,
            disabled: (!canWrite || state.busy) ? 'true' : null,
            onClick: async () => {
              state.busy = true
              render()
              try {
                const payload = { mode: draft.mode, restartAfter: draft.restartAfter }
                if (draft.mode === 'studio_gateway') {
                  payload.studioBaseUrl = draft.studioBaseUrl
                  if (draft.studioApiKey) payload.studioApiKey = draft.studioApiKey
                  if (draft.clearStudioApiKey) payload.clearStudioApiKey = true
                  if (draft.studioModelRef) payload.studioModelRef = draft.studioModelRef
                } else {
                  payload.customBaseUrl = draft.customBaseUrl
                  payload.customModel = draft.customModel
                  if (draft.customApiKey) payload.customApiKey = draft.customApiKey
                }
                const res = await ctx.rpc.call('apply-model-config', payload)
                draft.studioApiKey = ''
                draft.customApiKey = ''
                draft.clearStudioApiKey = false
                ctx.ui.notify(res.message || 'Model updated', 'success')
                await loadOverview()
              } catch (err) {
                state.busy = false
                render()
                ctx.ui.notify(err?.message || String(err), 'error')
              }
            },
          }),
        ]),
      ]),
    )
    if (state.testConnResult) {
      modeCard.append(
        el('div', {
          className: state.testConnResult.ok ? 'brv-muted' : 'brv-err-box',
          style: 'margin-top:8px;',
          text: state.testConnResult.message,
        }),
      )
    }
    frag.append(modeCard)

    // BRV settings card
    const settingsCard = el('div', { className: 'brv-card' }, [
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;' }, [
        el('strong', { text: t.engineSettingsTitle }),
        el('button', { className: 'brv-btn brv-btn-sm', text: t.loadSettings, onClick: loadBrvSettings }),
      ]),
    ])
    if (Array.isArray(state.brvSettings) && state.brvSettings.length > 0) {
      const tbody = el('tbody', {}, state.brvSettings.map(item => {
        const valIn = el('input', { className: 'brv-input brv-mono', style: 'width:120px;', value: item.current, disabled: !canWrite ? 'true' : null })
        return el('tr', {}, [
          el('td', {}, [
            el('div', { className: 'brv-mono', style: 'font-weight:600;', text: item.key }),
            el('div', { className: 'brv-muted', text: `${item.description} (默认: ${item.defaultVal}${item.restartRequired ? ', 需重启' : ''})` }),
          ]),
          el('td', { style: 'white-space:nowrap;' }, [
            valIn,
            ' ',
            el('button', {
              className: 'brv-btn brv-btn-sm',
              text: t.applyBtn,
              disabled: (!canWrite || state.busy) ? 'true' : null,
              onClick: async () => {
                try {
                  const res = await ctx.rpc.call('update-brv-setting', { key: item.key, value: valIn.value.trim() })
                  ctx.ui.notify(res.message || 'Updated', 'success')
                  await loadBrvSettings()
                } catch (err) {
                  ctx.ui.notify(err?.message || String(err), 'error')
                }
              },
            }),
          ]),
        ])
      }))
      settingsCard.append(el('table', { className: 'brv-table' }, [tbody]))
    }
    frag.append(settingsCard)
    return frag
  }

  function renderMemoryTab() {
    const searchIn = el('input', {
      className: 'brv-input',
      style: 'width:100%;margin-bottom:10px;',
      type: 'search',
      placeholder: t.memoryFilterPlaceholder,
      value: state.memoryQuery,
    })
    searchIn.addEventListener('input', e => { state.memoryQuery = e.target.value })
    searchIn.addEventListener('keydown', e => { if (e.key === 'Enter') loadMemoryFiles() })

    const leftCard = el('div', { className: 'brv-card' }, [
      el('div', { className: 'brv-form-row', style: 'margin-bottom:8px;' }, [
        searchIn,
        el('button', { className: 'brv-btn brv-btn-sm', text: t.refresh, onClick: loadMemoryFiles }),
      ]),
    ])
    const listWrap = el('div', { style: 'max-height:480px;overflow:auto;' })
    if (state.memoryFiles.length === 0) {
      listWrap.append(el('div', { className: 'brv-muted', text: t.noRecords }))
    } else {
      for (const f of state.memoryFiles) {
        listWrap.append(
          el('div', {
            className: state.selectedMemoryPath === f.path ? 'brv-file-item active' : 'brv-file-item',
            onClick: () => openMemoryFile(f.path),
          }, [
            el('div', { className: 'brv-mono', text: f.path }),
            el('div', { className: 'brv-muted', text: `${fmtTime(f.mtimeMs)} · ${Math.max(1, Math.round(f.size / 1024))} KB` }),
          ]),
        )
      }
    }
    leftCard.append(listWrap)

    const rightCard = el('div', { className: 'brv-card' })
    if (!state.selectedMemoryPath) {
      rightCard.append(el('div', { className: 'brv-muted', text: t.selectFileHint }))
    } else if (!state.memoryPreview) {
      rightCard.append(el('div', { className: 'brv-muted', text: t.loading }))
    } else {
      rightCard.append(
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;' }, [
          el('strong', { className: 'brv-mono', text: state.memoryPreview.path }),
          el('span', { className: 'brv-muted', text: `${state.memoryPreview.totalCharacters} chars${state.memoryPreview.truncated ? ' (截断显示)' : ''}` }),
        ]),
        el('pre', { className: 'brv-preview-pre', text: state.memoryPreview.content }),
      )
    }

    return el('div', { className: 'brv-split' }, [leftCard, rightCard])
  }

  function render() {
    container.textContent = ''
    const ov = state.overview

    container.append(
      el('div', { className: 'brv-header' }, [
        el('div', {}, [
          el('h2', { className: 'brv-title', text: t.title }),
          el('div', { className: 'brv-sub', text: t.subtitle }),
        ]),
        el('div', { className: 'brv-actions' }, [
          el('button', { className: 'brv-btn', text: t.refresh, disabled: state.busy ? 'true' : null, onClick: async () => { await loadOverview(); if (state.activeTab === 'audit') await loadAudit(); else if (state.activeTab === 'daemon') await loadDaemonLogs() } }),
          ov?.authorized && ov.allowWrite
            ? el('button', { className: 'brv-btn', text: t.runDream, disabled: state.busy ? 'true' : null, onClick: handleDream })
            : null,
          ov?.authorized && ov.allowWrite
            ? el('button', { className: 'brv-btn brv-btn-danger', text: t.restartDaemon, disabled: state.busy ? 'true' : null, onClick: handleRestart })
            : null,
        ]),
      ]),
    )

    if (!ov) {
      container.append(el('div', { className: 'brv-card brv-muted', text: t.loading }))
      return
    }

    if (!ov.brvCli?.available) {
      container.append(el('div', { className: 'brv-err-box', text: t.brvMissingBanner }))
    }

    if (!ov.authorized) {
      const candidates = ov.discoveredWorkspaces || []
      const existingRules = ov.existingUserRules || []
      const defaultRecommended = candidates.find(c => c.recommended)?.path || '/path/to/your/byterover-workspace'
      const wsPath = state.pickedWorkspace || defaultRecommended
      const currentProfile = ov.profile || 'default'
      const newRule = { userId: ov.userId || 1, profile: currentProfile, workspacePath: wsPath, allowWrite: true }
      const mergedRules = [
        ...existingRules.filter(r => r.profile !== currentProfile),
        newRule,
      ]
      const autoMatchJson = JSON.stringify({
        allowedRules: existingRules.length > 0 ? existingRules : [newRule],
        autoMatchHermesProfile: true,
        autoMatchUserIds: [ov.userId || 1],
        autoMatchAllowWrite: true,
        autoCurate: true,
        autoCurateAgents: ['antigravity', 'codex'],
        minUserChars: 10,
      }, null, 2)
      const manualMergedJson = JSON.stringify({
        allowedRules: mergedRules,
        autoCurate: true,
        autoCurateAgents: ['antigravity', 'codex'],
        minUserChars: 10,
      }, null, 2)

      const copyText = async text => {
        try {
          await navigator.clipboard.writeText(text)
          ctx.ui.notify(t.copiedToast, 'success')
        } catch {
          ctx.ui.notify('Clipboard unavailable; please select and copy manually.', 'info')
        }
      }

      const onboardCard = el('div', { className: 'brv-card' }, [
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;' }, [
          el('strong', { text: `${t.unauthorizedTitle} (Profile: ${currentProfile})` }),
          el('button', {
            className: 'brv-btn brv-btn-primary brv-btn-sm',
            text: t.pickWorkspace,
            onClick: async () => {
              const picked = await ctx.ui.selectWorkspace?.({ current: state.pickedWorkspace || defaultRecommended })
              if (picked?.workspace) {
                state.pickedWorkspace = picked.workspace
                render()
              }
            },
          }),
        ]),
        el('p', { className: 'brv-muted', style: 'margin:8px 0;', text: t.unauthorizedBody }),
      ])

      if (existingRules.length > 0) {
        onboardCard.append(
          el('div', {
            style: 'margin:8px 0 12px;padding:8px 10px;border-radius:8px;border:1px solid rgba(245,158,11,0.45);background:rgba(245,158,11,0.12);color:var(--warning,#fbbf24);font-size:12.5px;',
            text: t.existingRulesWarn.replace('{profiles}', existingRules.map(r => r.profile).join(', ')),
          }),
        )
      }

      onboardCard.append(
        el('div', { style: 'margin:10px 0 14px;padding:10px 12px;border-radius:8px;border:1px solid var(--border-color,rgba(255,255,255,0.14));' }, [
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;' }, [
            el('strong', { style: 'font-size:13px;', text: t.optionAutoTitle }),
            el('button', { className: 'brv-btn brv-btn-primary brv-btn-sm', text: t.copyJsonBtn, onClick: () => copyText(autoMatchJson) }),
          ]),
          el('div', { className: 'brv-muted', style: 'margin-bottom:8px;', text: t.optionAutoBody }),
          el('pre', { className: 'brv-log-box', style: 'max-height:175px;', text: autoMatchJson }),
        ]),
      )

      if (candidates.length > 0) {
        onboardCard.append(
          el('div', { style: 'margin:8px 0 10px;' }, [
            el('div', { className: 'brv-muted', style: 'margin-bottom:6px;', text: t.discoveredTitle }),
            el('div', { style: 'display:flex;flex-direction:column;gap:6px;' }, candidates.map(c =>
              el('div', {
                style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 10px;border:1px solid var(--border-color,rgba(255,255,255,0.14));border-radius:8px;',
              }, [
                el('div', { style: 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;' }, [
                  el('span', { className: 'brv-mono', text: c.path }),
                  c.recommended ? el('span', { className: 'brv-badge brv-badge-info', text: t.recommendedBadge }) : null,
                  el('span', { className: c.initialized ? 'brv-badge brv-badge-ok' : 'brv-badge brv-badge-warn', text: c.initialized ? t.initedBadge : t.uninitedBadge }),
                ]),
                el('button', {
                  className: wsPath === c.path ? 'brv-btn brv-btn-primary brv-btn-sm' : 'brv-btn brv-btn-sm',
                  text: wsPath === c.path ? '已选' : '选用此目录',
                  onClick: () => { state.pickedWorkspace = c.path; render() },
                }),
              ]),
            )),
          ]),
        )
      }

      onboardCard.append(
        el('div', { style: 'margin-top:10px;padding:10px 12px;border-radius:8px;border:1px solid var(--border-color,rgba(255,255,255,0.14));' }, [
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;' }, [
            el('strong', { style: 'font-size:13px;', text: t.optionManualTitle }),
            el('button', { className: 'brv-btn brv-btn-sm', text: t.copyJsonBtn, onClick: () => copyText(manualMergedJson) }),
          ]),
          el('pre', { className: 'brv-log-box', style: 'max-height:220px;', text: manualMergedJson }),
        ]),
      )
      container.append(onboardCard)
      return
    }

    if (ov.daemonAlert?.hasError) {
      container.append(
        el('div', { className: 'brv-card', style: 'border-left:4px solid var(--error,#f87171);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;' }, [
          el('div', { style: 'max-width:760px;' }, [
            el('div', { style: 'font-weight:600;color:var(--error,#f87171);margin-bottom:4px;', text: t.daemonAlertTitle.replace('{count}', String(ov.daemonAlert.recentErrorCount)) }),
            el('div', { className: 'brv-mono brv-muted', text: `${ov.daemonAlert.lastErrorAt ? `[${ov.daemonAlert.lastErrorAt}] ` : ''}${ov.daemonAlert.lastError}` }),
          ]),
          el('div', { className: 'brv-actions' }, [
            el('button', { className: 'brv-btn brv-btn-sm', text: t.viewDaemonLogsBtn, onClick: () => { state.daemonLevel = 'error'; switchTab('daemon') } }),
            el('button', { className: 'brv-btn brv-btn-primary brv-btn-sm', text: t.openModelTabBtn, onClick: () => switchTab('model') }),
          ]),
        ]),
      )
    }

    if (ov.workspaceStatus && !ov.workspaceStatus.initialized) {
      container.append(
        el('div', { className: 'brv-card', style: 'border-left:4px solid var(--warning,#fbbf24);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;' }, [
          el('div', { style: 'max-width:760px;' }, [
            el('div', { style: 'font-weight:600;margin-bottom:4px;', text: t.uninitBannerTitle }),
            el('div', { className: 'brv-muted', text: `${t.uninitBannerBody} (${ov.workspacePath})` }),
          ]),
          ov.allowWrite
            ? el('button', { className: 'brv-btn brv-btn-primary', text: t.initWorkspaceBtn, disabled: state.busy ? 'true' : null, onClick: handleInitWorkspace })
            : null,
        ]),
      )
    }

    const daemonText = ov.daemon.alive ? `${t.daemonOnline} (PID ${ov.daemon.pid || '-'})` : t.daemonOffline
    const stats = [
      [t.statDaemon, daemonText, ov.daemon.alive ? `v${ov.daemon.version || '?'} · Port ${ov.daemon.port || '-'}` : '无活跃心跳'],
      [t.statQueue, `${ov.queue.pending} / ${ov.queue.processed} / ${ov.queue.failed}`, ov.queue.processing ? '正在后台处理...' : '空闲'],
      [t.statAuto, ov.controls.autoCurate ? t.autoRunning : t.autoPaused, `入队 ${ov.autoStats.queuedCount} · 跳过 ${ov.autoStats.skippedCount} · 失败 ${ov.autoStats.failedCount}`],
      [t.statModel, ov.modelInfo.activeModel || '-', ov.modelInfo.activeProvider || '-'],
      [t.statFiles, String(ov.contextTree.totalFiles), `距上次 Dream: ${ov.dream.curationsSinceDream} 次`],
      [t.statErrors, String(ov.auditSummary.errors), `累计审计 ${ov.auditSummary.total} 条`],
    ]
    container.append(
      el('div', { className: 'brv-stats' }, stats.map(([lbl, val, sub]) => el('div', { className: 'brv-card brv-stat' }, [
        el('div', { className: 'brv-stat-val', text: val }),
        el('div', { className: 'brv-stat-lbl', text: lbl }),
        el('div', { className: 'brv-muted', style: 'margin-top:2px;', text: sub }),
      ]))),
    )

    const tabs = [
      ['overview', t.tabOverview],
      ['audit', `${t.tabAudit} (${ov.auditSummary.total}${ov.auditSummary.errors ? ` / ${ov.auditSummary.errors} 错` : ''})`],
      ['daemon', t.tabDaemon],
      ['model', t.tabModel],
      ['memory', `${t.tabMemory} (${ov.contextTree.totalFiles})`],
    ]
    container.append(
      el('div', { className: 'brv-tabs' }, tabs.map(([id, label]) => el('button', {
        className: state.activeTab === id ? 'brv-tab active' : 'brv-tab',
        text: label,
        onClick: () => switchTab(id),
      }))),
    )

    if (state.activeTab === 'overview') container.append(renderOverviewTab(ov))
    else if (state.activeTab === 'audit') container.append(renderAuditTab(ov))
    else if (state.activeTab === 'daemon') container.append(renderDaemonTab())
    else if (state.activeTab === 'model') container.append(renderModelTab(ov))
    else container.append(renderMemoryTab())
  }

  const unsub = ctx.messages?.on?.('brv.updated', () => {
    if (!state.busy) {
      loadOverview()
      if (state.activeTab === 'audit') loadAudit()
    }
  })

  await loadOverview()
  return () => {
    themeObserver.disconnect()
    unsub?.()
  }
}
