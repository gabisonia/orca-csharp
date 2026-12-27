import path from 'node:path'
import { hotReloadSession } from './hot-reload.mjs'
import { debugAdapter } from './debug-adapter.mjs'
import { launchSettings } from './launch.mjs'
import { dotnetFor, inside, resolveFile, run } from './workspace.mjs'

export function managedDebugging({ register, workspace, tabs, binding, indexFor, openFile, post, startups, toolDir, createAdapter = debugAdapter }) {
  const sessions = new Map(), breakpoints = new Map()
  function marks(ws) {
    if (!breakpoints.has(ws.id)) breakpoints.set(ws.id, new Map())
    return breakpoints.get(ws.id)
  }
  function state(ws, file) {
    const s = sessions.get(ws.id)
    return { phase: s?.phase || 'idle', message: s?.message || '', frames: s?.frames || [], frame: s?.frame,
      variables: s?.variables || [], output: s?.output || '', hotReload: !!s?.hotReload && !s.restartRequired, applying: !!s?.applying, breaks: [...(marks(ws).get(file)?.values() || [])] }
  }
  function publish(ws) {
    for (const tab of tabs.values()) if (tab.ws.id === ws.id) post(tab, 'debugState', state(ws, tab.file))
  }
  async function setBreaks(s, file) {
    const lines = [...(marks(s.ws).get(file)?.values() || [])]
    const { breakpoints: results } = await s.adapter.request('setBreakpoints', {
      source: { path: file }, breakpoints: lines.map(({ line }) => ({ line })),
    })
    for (const [i, mark] of lines.entries()) Object.assign(mark, {
      id: results[i]?.id, verified: !!results[i]?.verified, message: results[i]?.message || 'Waiting for matching debug symbols.',
    })
    publish(s.ws)
  }
  async function selectFrame(s, id) {
    const frame = s.frames.find(f => f.id === id)
    if (!frame) throw Error('This stack frame is no longer available.')
    const token = s.selection = Symbol()
    const { scopes } = await s.adapter.request('scopes', { frameId: id })
    const variables = []
    for (const scope of scopes.filter(sc => !sc.expensive)) {
      const result = await s.adapter.request('variables', { variablesReference: scope.variablesReference })
      variables.push(...result.variables.map(({ name, value, type }) => ({ name, value: value.slice(0, 500), type })))
    }
    if (s.selection !== token || s.phase !== 'paused') return
    s.frame = id; s.variables = variables.slice(0, 100)
    publish(s.ws)
    if (frame.path) {
      const line = frame.line - 1
      await openFile(s.ws, frame.path, { start: { line, character: frame.column - 1 }, end: { line, character: frame.column - 1 } }, { project: s.project })
    }
  }
  async function event(s, name, body) {
    if (sessions.get(s.ws.id) !== s) return
    if (name === 'output') s.output = (s.output + (body.output || '')).slice(-6000)
    else if (name === 'breakpoint') {
      const b = body.breakpoint
      for (const rows of marks(s.ws).values()) for (const mark of rows.values()) {
        if (b.id !== undefined && mark.id === b.id) Object.assign(mark, { verified: !!b.verified, message: b.message || '' })
      }
    } else if (name === 'stopped') {
      s.phase = 'paused'; s.threadId = body.threadId
      const { stackFrames } = await s.adapter.request('stackTrace', { threadId: body.threadId, levels: 40 })
      if (s.phase !== 'paused') return
      s.frames = stackFrames.map(f => ({ id: f.id, name: f.name, line: f.line, column: Math.max(f.column || 1, 1),
        path: f.source?.path && inside(s.ws.root, f.source.path) ? path.relative(s.ws.root, f.source.path) : null }))
      if (s.frames.length) await selectFrame(s, s.frames[0].id)
    } else if (name === 'continued') {
      s.phase = 'running'; s.frames = []; s.variables = []; s.selection = null
    } else if (name === 'terminated' || name === 'exited') {
      s.phase = 'ended'
      s.controller.abort()
      await releaseHotReload(s)
      if (body.exitCode != null) s.message = 'Process exited (' + body.exitCode + ').'
    } else return
    publish(s.ws)
  }
  function releaseHotReload(s) {
    const session = s.hotReload
    s.hotReload = null
    return session?.dispose().catch(() => {})
  }
  async function stop(s) {
    if (!s) return
    s.controller.abort()
    const adapter = s.adapter
    s.adapter = null
    try { await adapter?.stop() }
    finally { await releaseHotReload(s); s.phase = 'ended'; publish(s.ws) }
  }
  async function initialize(s, dotnet) {
    const ws = s.ws
    s.adapter = createAdapter((name, body) => event(s, name, body).catch(error => { s.message = error.message; publish(ws) }),
      message => { s.phase = 'ended'; releaseHotReload(s); s.message ||= message; publish(ws) }, dotnet.env())
    return s.adapter.request('initialize', { adapterID: 'coreclr', pathFormat: 'path', linesStartAt1: true, columnsStartAt1: true, supportsVariableType: true })
  }
  async function launch(ws, selection) {
    const active = sessions.get(ws.id)
    if (active && !['ended', 'idle'].includes(active.phase)) throw Error('A debugging session is already running.')
    await stop(active)
    const { target: project, profile } = selection
    if (!(await indexFor(ws).read()).projects.includes(project)) throw Error('Select a startup project in Solution Explorer.')
    const s = { ws, project, selection: null, startup: selection, phase: 'building', frames: [], variables: [], output: '', controller: new AbortController() }
    sessions.set(ws.id, s)
    publish(ws)
    try {
      const file = await resolveFile(ws.root, project, /\.csproj$/i)
      const profiles = await launchSettings(ws.root, project)
      if (profile && !Object.hasOwn(profiles, profile)) throw Error('The saved launch profile changed. Select it again.')
      const settings = profiles[profile] || {}
      const cwd = path.dirname(file)
      const dotnet = await dotnetFor(cwd), options = { cwd, signal: s.controller.signal, env: dotnet.env() }
      await run(dotnet.exe, ['build', file, '-c', 'Debug', '--nologo'], options)
      const { stdout } = await run(dotnet.exe, ['msbuild', file, '-nologo', '-p:Configuration=Debug', '-getProperty:TargetPath'], options)
      const program = await resolveFile(ws.root, path.relative(ws.root, stdout.trim()), /\.dll$/i)
      const args = (settings.commandLineArgs || '').match(/(?:[^\s"]+|"(?:\\"|[^"])*")+/g) || []
      const env = { ...(settings.applicationUrl ? { ASPNETCORE_URLS: settings.applicationUrl } : {}), ...settings.environmentVariables }
      const capabilities = await initialize(s, dotnet)
      if (capabilities.supportsOrcaHotReload && toolDir) {
        try {
          s.hotReload = await hotReloadSession(toolDir, file, options.signal)
          await s.hotReload.start(program)
        } catch (error) {
          await releaseHotReload(s)
          s.message = 'Hot Reload unavailable. ' + error.message.slice(0, 500)
        }
      }
      await s.adapter.request('launch', { orcaHotReload: !!s.hotReload, program, cwd: path.resolve(cwd, settings.workingDirectory || '.'), env,
        args: args.map(arg => arg.replace(/^"|"$/g, '')), console: 'internalConsole', stopAtEntry: false })
      for (const file of marks(ws).keys()) await setBreaks(s, file)
      s.phase = 'running'
      await s.adapter.request('configurationDone')
      publish(ws)
    } catch (error) {
      s.message = (error.stdout || error.message).slice(-3000)
      await stop(s).catch(() => {})
      throw Error(s.message)
    }
  }
  register('debugStatus', (_, id) => { const tab = binding(id); return state(tab.ws, tab.file) })
  register('toggleBreakpoint', async ({ line }, id) => {
    const tab = binding(id)
    if (!Number.isSafeInteger(line) || line < 1) throw Error('Choose a source line.')
    const files = marks(tab.ws)
    if (!files.has(tab.file)) files.set(tab.file, new Map())
    const lines = files.get(tab.file)
    if (lines.has(line)) lines.delete(line)
    else lines.set(line, { line, verified: false, message: 'Breakpoint set. Start debugging to bind it.' })
    const s = sessions.get(tab.ws.id)
    if (s?.adapter && ['paused', 'running'].includes(s.phase)) await setBreaks(s, tab.file)
    publish(tab.ws)
    return state(tab.ws, tab.file)
  })
  register('debugCommand', async ({ command, frame }, id) => {
    const tab = binding(id), ws = tab.ws, s = sessions.get(ws.id)
    if (command === 'restart') await stop(s)
    if (command === 'restart' || command === 'start' && (!s || s.phase === 'ended'))
      return launch(ws, startups.get(ws.id) || s?.startup || { target: tab.project })
    if (command === 'stop') return stop(s)
    if (command === 'apply') {
      if (s?.restartRequired) throw Error(s.message)
      if (!s?.hotReload || s.phase !== 'running') throw Error('Continue the startup project before applying a saved edit.')
      if (s.applying) throw Error('An update is already in progress.')
      s.applying = true
      publish(ws)
      try {
        s.message = await s.hotReload.apply(tab.file, tab.text, s.adapter)
      } catch (error) {
        s.restartRequired = true
        s.message = error.message + ' Restart before applying more edits.'
      } finally { s.applying = false; publish(ws) }
      return
    }
    if (s?.phase !== 'paused') throw Error('Pause at a breakpoint before stepping.')
    if (command === 'frame') return selectFrame(s, frame)
    const action = command === 'start' ? 'continue' : command
    if (!['next', 'stepIn', 'stepOut', 'continue'].includes(action)) throw Error('Unknown debugging command.')
    await s.adapter.request(action, { threadId: s.threadId })
  })
  return {
    async attachTest(ws, project, pid) {
      const current = sessions.get(ws.id)
      if (current && current.phase !== 'ended') throw Error('Stop the current debugging session before debugging a test.')
      await stop(current)
      const s = { ws, project, phase: 'starting', frames: [], variables: [], output: '', controller: new AbortController() }
      sessions.set(ws.id, s)
      try {
        await initialize(s, await dotnetFor(path.dirname(path.resolve(ws.root, project))))
        await s.adapter.request('attach', { processId: pid })
        for (const file of marks(ws).keys()) await setBreaks(s, file)
        s.phase = 'running'
        await s.adapter.request('configurationDone')
        publish(ws)
        return () => stop(s).catch(() => {})
      } catch (error) {
        s.message = error.message
        await stop(s).catch(() => {})
        throw error
      }
    },
    sourceChanged(tab) {
      const session = sessions.get(tab.ws.id)
      if (!session || !['paused', 'running'].includes(session.phase)) return
      if (session.applying || session.restartRequired) return
      const message = session.hotReload ? 'Save the file, then choose Apply changes while running.' : 'Save and restart the debugger to apply your source changes.'
      if (session.message !== message) { session.message = message; publish(tab.ws) }
    },
    stop() { for (const s of sessions.values()) void stop(s).catch(() => {}) },
  }
}
