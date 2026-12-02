import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { readFile, realpath } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  candidates,
  dotnet,
  indexWorkspace,
  inside,
  resolveFile,
  run,
  compileItems,
  findProjectTarget,
  solutionProjects,
} from './workspace.mjs'
import { Roslyn } from './roslyn.mjs'
export { Roslyn }

const navigation = new Set(['definition', 'implementation', 'references'])
const methods = new Set([...navigation, 'hover', 'signatureHelp', 'completion', 'diagnostic', 'formatting'])
const toolDir = fileURLToPath(new URL('./server/', import.meta.url))
let shutdown

export function createWorker(orca, serverDir = toolDir, startServer = (options) => new Roslyn(options)) {
  const tabs = new Map(),
    previews = new Map(),
    servers = new Map(),
    choices = new Map(),
    jumps = new Map(),
    explorers = new Map(),
    treeStates = new Map()
  let preparing
  let stopped = false
  const key = (...parts) => JSON.stringify(parts)
  const post = (tab, event, data) => orca.panels.post(event, data, { panel: tab.id })
  async function workspace() {
    const current = await orca.host.call('workspace.readContext')
    const { workspaces } = await orca.host.call('workspace.list')
    const ws = workspaces.find((w) => w.id === current?.workspaceId)
    if (!ws || (ws.hostId && ws.hostId !== 'local'))
      throw Error('Open a local Orca workspace to connect Roslyn.')
    return { id: ws.id, name: ws.name, root: await realpath(ws.path) }
  }
  function takeJump(tab) {
    const id = key(tab.ws.id, tab.file),
      jump = jumps.get(id)
    jumps.delete(id)
    return jump?.expires > Date.now() ? jump.range : null
  }
  async function service(tab) {
    let server = servers.get(tab.group)
    if (!server) {
      server = startServer({
        root: tab.ws.root,
        target: tab.target,
        toolDir: serverDir,
        log: (message) => orca.log(message),
        refresh: () => {
          for (const t of tabs.values()) if (t.group === tab.group) post(t, 'refresh', {})
        },
        onExit: (reason) => {
          if (servers.get(tab.group) !== server) return
          servers.delete(tab.group)
          for (const t of tabs.values())
            if (t.group === tab.group) post(t, 'disconnected', { reason: reason.slice(-500) })
        },
      })
      servers.set(tab.group, server)
      server.replay = Promise.all(
        [...tabs.values()]
          .filter((t) => t.group === tab.group && t.text !== undefined)
          .map((t) => server.sync(t.uri, t.text)),
      )
    }
    clearTimeout(server.idleTimer)
    await Promise.all([server.ready, server.replay])
    return server
  }
  function retireWhenIdle(group, server) {
    const idle = () => servers.get(group) === server &&
      ![...tabs.values(), ...previews.values()].some((tab) => tab.group === group)
    if (!server || !idle()) return
    clearTimeout(server.idleTimer)
    server.idleTimer = setTimeout(() => {
      if (!idle()) return
      servers.delete(group)
      server.stop()
    }, 30000)
    server.idleTimer.unref()
  }
  async function release(id, clearChoice = true) {
    if (clearChoice) choices.delete(id)
    if (preparing?.id === id) preparing.cancelled = true
    const tab = tabs.get(id) || previews.get(id)
    if (!tab) return
    clearTimeout(tab.expiry)
    previews.delete(id)
    const connected = tabs.delete(id)
    const server = servers.get(tab.group)
    if (connected) await server?.closeDocument(tab.uri)
    retireWhenIdle(tab.group, server)
  }
  async function locations(tab, response, server) {
    const output = []
    const lines = new Map()
    for (const item of [response || []].flat()) {
      const uri = item.uri || item.targetUri,
        range = item.targetSelectionRange || item.range
      if (!uri?.startsWith('file:') || !range) continue
      const file = fileURLToPath(uri)
      if (!inside(tab.ws.root, file) || !/\.csx?$/i.test(file)) continue
      const rel = path.relative(tab.ws.root, file)
      if (!lines.has(file)) {
        const safe = await resolveFile(tab.ws.root, rel, /\.csx?$/i).catch(() => null)
        if (!safe) continue
        lines.set(file, (server.documents.get(uri)?.text ?? (await readFile(safe, 'utf8'))).split(/\r?\n/))
      }
      const source = lines.get(file)
      const firstLine = Math.max(0, range.start.line - 3)
      output.push({
        path: rel,
        range,
        preview: (source[range.start.line] || '').trim().slice(0, 160),
        firstLine,
        lines: source.slice(firstLine, range.start.line + 4),
      })
    }
    return output
  }
  const register = (name, fn) =>
    orca.panels.handle(name, async (input, { panel, signal }) => {
      try {
        return { value: (await fn(input || {}, panel.id, signal)) ?? null }
      } catch (e) {
        return { error: e.message || String(e) }
      }
    })
  register('solutions', async ({ solution, workspaceId }) => {
    const ws = await workspace()
    if (workspaceId && ws.id !== workspaceId) throw Error('The active workspace changed.')
    const previous = explorers.get(ws.id)
    const snapshot = { ws, solution: solution ?? previous?.solution, contents: new Map() }
    explorers.set(ws.id, snapshot)
    const index = await indexWorkspace(ws.root, false)
    snapshot.solution = index.solutions.includes(snapshot.solution)
      ? snapshot.solution
      : index.solutions.length === 1
        ? index.solutions[0]
        : null
    snapshot.projects = snapshot.solution
      ? await solutionProjects(ws.root, index, snapshot.solution)
      : index.projects
    const tree = treeStates.get(key(ws.id, snapshot.solution))
    return {
      tree: tree ? { selected: tree.selected, expanded: [...tree.expanded] } : null,
      workspaceId: ws.id,
      solutions: index.solutions,
      solution: snapshot.solution,
      projects: snapshot.projects,
    }
  })
  register('treeState', ({ workspaceId, solution, selected, expanded, collapsed }) => {
    if (!explorers.has(workspaceId)) return
    const id = key(workspaceId, solution)
    if (!treeStates.has(id)) treeStates.set(id, { selected: null, expanded: new Set() })
    const state = treeStates.get(id)
    if (selected) state.selected = selected
    if (expanded) state.expanded.add(expanded)
    if (collapsed) state.expanded.delete(collapsed)
  })
  async function explorerProject({ workspaceId, project }) {
    const ws = await workspace()
    const snapshot = explorers.get(ws.id)
    if (workspaceId !== ws.id || !snapshot?.projects?.includes(project))
      throw Error('Refresh Solution Explorer for the active workspace.')
    if (!snapshot.contents.has(project))
      snapshot.contents.set(
        project,
        compileItems(ws.root, project).catch((error) => {
          snapshot.contents.delete(project)
          throw error
        }),
      )
    return { snapshot, items: await snapshot.contents.get(project) }
  }
  register('projectFiles', async (input) => {
    const { items } = await explorerProject(input)
    const offset = input.offset || 0
    return { items: items.slice(offset, offset + 100), total: items.length }
  })
  register('openSource', async (input) => {
    const { snapshot, items } = await explorerProject(input)
    if (!items.some((item) => item.path === input.path)) throw Error('Refresh this project.')
    await openFile(snapshot.ws, input.path, null, {
      project: input.project,
      target: snapshot.solution,
    })
  })
  async function ownerFor(ws, index, file, signal) {
    const jump = jumps.get(key(ws.id, file))
    const hint = jump?.expires > Date.now() ? jump : null
    return findProjectTarget(ws.root, index, path.relative(ws.root, file), {
      toolDir: serverDir,
      project: hint?.project,
      target: hint?.target ?? explorers.get(ws.id)?.solution,
      signal,
    })
  }
  register('prepare', async (input, id, signal) => {
    if (preparing || tabs.has(id) || previews.has(id) || !input.hash) return
    const task = (preparing = { id, cancelled: false })
    const cancelled = () => task.cancelled || signal?.aborted || stopped
    let group, server
    try {
      const ws = await workspace()
      const index = await indexWorkspace(ws.root)
      if (cancelled()) return
      const matches = (await candidates(ws.root, index, input)).filter((row) => row.matches)
      if (matches.length !== 1 || !/\.cs$/i.test(matches[0].path)) return
      const file = await resolveFile(ws.root, matches[0].path, /\.cs$/i)
      const owner = await ownerFor(ws, index, file, signal)
      if (!owner || cancelled()) return
      group = key(ws.id, owner.target)
      const cold = !servers.has(group)
      server = await service({ ws, target: owner.target, group })
      // Reading document symbols loads the solution and the file's semantic
      // model from disk. Only a confirmed tab can send didOpen or didChange.
      if (cold) await server.request('documentSymbol', pathToFileURL(file).href, {}, signal)
      if (cancelled() || servers.get(group) !== server) return
      const preview = { group }
      previews.set(id, preview)
      expireLease(id, preview)
      return true
    } finally {
      preparing = null
      retireWhenIdle(group, server)
    }
  })
  register('files', async (input, id) => {
    let choice = choices.get(id)
    if (!choice || input.reset) {
      const ws = await workspace()
      choice = { ws, index: await indexWorkspace(ws.root) }
      choices.set(id, choice)
    }
    const { ws, index } = choice
    const suggested = [...jumps.entries()]
      .filter(([, j]) => j.expires > Date.now() && j.workspaceId === ws.id)
      .reverse()
      .map(([, j]) => j.path)
    const files = await candidates(ws.root, index, input, suggested)
    return { workspace: ws.name, files, suggested }
  })
  register('openCandidate', async ({ path: rel }, id) => {
    const choice = choices.get(id)
    if (!choice?.index.files.includes(rel)) throw Error('Refresh the workspace file list.')
    await openFile(choice.ws, rel, null)
  })
  register('targets', async ({ path: rel }, id, signal) => {
    const choice = choices.get(id)
    if (!choice) throw Error('Refresh the workspace file list.')
    const lookup = (choice.lookup = Symbol())
    choice.owner = null
    const file = await resolveFile(choice.ws.root, rel, /\.cs$/i)
    const owner = await ownerFor(choice.ws, choice.index, file, signal)
    if (signal?.aborted || choices.get(id) !== choice || lookup !== choice.lookup)
      throw Error('Project lookup cancelled.')
    choice.file = file
    choice.owner = owner
    return owner ? [owner.target] : []
  })
  register('bind', async ({ target }, id) => {
    const choice = choices.get(id)
    if (!choice?.owner || choice.owner.target !== target) throw Error('Refresh the current file connection.')
    const { ws, file } = choice
    await release(id)
    if ([...tabs.values()].some((t) => t.ws.id === ws.id && t.file === file))
      throw Error('This file is already connected in another C# tab.')
    const tab = {
      id,
      ws,
      file,
      target,
      group: key(ws.id, target),
      uri: pathToFileURL(file).href,
      revision: -1,
    }
    tabs.set(id, tab)
    return { workspaceId: ws.id, ...choice.owner, range: takeJump(tab) }
  })
  function binding(id) {
    const tab = tabs.get(id)
    if (!tab) throw Error('Reconnect this file to its workspace.')
    return tab
  }
  register('sync', async ({ revision, text, part, last }, id) => {
    const tab = binding(id)
    if (revision < tab.revision) return
    if (part === 0) tab.buffer = { revision, chunks: [] }
    if (tab.buffer?.revision !== revision || part !== tab.buffer.chunks.length)
      throw Error('Retry document synchronization.')
    tab.buffer.chunks.push(text)
    if (!last) return
    tab.text = tab.buffer.chunks.join('')
    tab.buffer = null
    tab.revision = revision
    const server = await service(tab)
    await server.sync(tab.uri, tab.text)
  })
  register('feature', async ({ method, params, revision }, id, signal) => {
    const tab = binding(id)
    if (!methods.has(method)) throw Error('Unknown C# editor action.')
    if (revision !== tab.revision) return null
    const server = await service(tab)
    let result = await server.request(method, tab.uri, params, signal)
    if (revision !== tab.revision || tabs.get(id) !== tab) return null
    if (navigation.has(method)) result = await locations(tab, result, server)
    if (method === 'completion') {
      const fields = [
        'label',
        'kind',
        'detail',
        'labelDetails',
        'insertText',
        'textEdit',
        'additionalTextEdits',
        'insertTextFormat',
      ]
      const items = Array.isArray(result) ? result : result?.items || []
      const batch = randomUUID()
      tab.completions = { batch, items, revision }
      result = items.map((item, index) => {
        const row = Object.fromEntries(
          fields.filter((field) => field in item).map((field) => [field, item[field]]),
        )
        if (server.resolveCompletions) row.resolve = { batch, index }
        return row
      })
    }
    // A solution-wide references list or global completion list can exceed the Orca bridge limit.
    const json = JSON.stringify(result ?? null)
    if (Buffer.byteLength(json) <= 200000) return result
    const token = randomUUID()
    tab.responses ??= new Map()
    tab.responses.set(method, { token, json })
    return { transfer: token, length: json.length }
  })
  register('completionInfo', async ({ batch, index }, id) => {
    const tab = binding(id)
    const list = tab.completions
    if (!list || batch !== list.batch || list.revision !== tab.revision || !list.items[index]) return null
    const server = await service(tab)
    const item = await server.rpc.sendRequest('completionItem/resolve', list.items[index])
    return { detail: item.detail || '', documentation: item.documentation || '' }
  })
  register('resultPart', ({ method, token, offset }, id) => {
    const tab = binding(id)
    const response = tab.responses?.get(method)
    if (!response || response.token !== token) return null
    const part = response.json.slice(offset, offset + 24000)
    if (offset + part.length >= response.json.length) tab.responses.delete(method)
    return part
  })
  async function openFile(ws, rel, range, context) {
    const file = await resolveFile(ws.root, rel, /\.csx?$/i)
    for (const [k, j] of jumps) if (j.expires <= Date.now()) jumps.delete(k)
    const k = key(ws.id, file)
    jumps.delete(k)
    const jump = { workspaceId: ws.id, path: rel, ...context, range, expires: Date.now() + 120000 }
    jumps.set(k, jump)
    try {
      await orca.host.call('editor.open', { workspaceId: ws.id, path: rel })
    } catch (e) {
      if (jumps.get(k) === jump) jumps.delete(k)
      throw e
    }
    const dest = [...tabs.values()].find((t) => t.ws.id === ws.id && t.file === file)
    if (dest && jumps.get(k) === jump) {
      const selection = takeJump(dest)
      if (selection) post(dest, 'reveal', { range: selection })
    }
  }
  register('open', ({ path: rel, range }, id) => {
    const tab = binding(id)
    return openFile(tab.ws, rel, range, { target: tab.target })
  })
  register('restore', () =>
    run(dotnet(), ['tool', 'restore', '--tool-manifest', path.join(serverDir, 'dotnet-tools.json')], {
      cwd: serverDir,
    }).then(() => true),
  )
  function expireLease(id, tab) {
    tab.expiry = setTimeout(() => {
      if ((tabs.get(id) || previews.get(id)) === tab)
        release(id, false).catch((e) => orca.log(e.message))
    }, 10000)
    tab.expiry.unref()
  }
  register('lease', async (_, id, signal) => {
    const tab = previews.get(id) || binding(id)
    clearTimeout(tab.expiry)
    const token = (tab.lease = Symbol())
    await new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer)
        signal.removeEventListener('abort', finish)
        resolve()
      }
      const timer = setTimeout(finish, 40000)
      signal.addEventListener('abort', finish, { once: true })
      if (signal.aborted) finish()
    })
    if ((tabs.get(id) || previews.get(id)) === tab && tab.lease === token) expireLease(id, tab)
    return true
  })
  register('close', (_, id) => release(id))
  return () => {
    stopped = true
    for (const server of servers.values()) {
      clearTimeout(server.idleTimer)
      server.stop()
    }
    servers.clear()
    for (const tab of [...tabs.values(), ...previews.values()]) clearTimeout(tab.expiry)
    tabs.clear()
    previews.clear()
  }
}
export default function activate(orca) {
  shutdown = createWorker(orca)
}
export function deactivate() {
  shutdown?.()
}
