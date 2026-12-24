import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { readFile, realpath, stat } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  candidates,
  dotnetFor,
  targetFolder,
  inside,
  resolveFile,
  run,
  compileItems,
  projectDependencies,
  findProjectTarget,
  solutionLayouts,
  restoreInputs,
} from './workspace.mjs'
import { workspaceIndex, searchFiles } from './search.mjs'
import { projectAuthoring } from './authoring.mjs'
import { packageManagement } from './packages.mjs'
import { managedDebugging } from './debugging.mjs'
import { projectTasks } from './tasks.mjs'
import { renameService } from './rename.mjs'
import { Roslyn } from './roslyn.mjs'
import { configureDotnet, forgetDotnet } from './dotnet.mjs'
import { expectedToolchain, forgetHelpers, helperDirectory } from './helpers.mjs'
export { Roslyn }

const navigation = new Set(['definition', 'implementation', 'references'])
const methods = new Set([...navigation, 'hover', 'signatureHelp', 'completion', 'diagnostic', 'semanticTokens/range', 'inlayHint', 'referenceCounts', 'testDeclarations', 'codeAction', 'documentSymbol', 'formatting'])
const toolDir = fileURLToPath(new URL('./server/', import.meta.url))
const warnedToolchains = new Set()
const bestEffortNotice = toolchain => 'Running the .NET ' + toolchain.knownMajor + ' language service on .NET ' +
  toolchain.sdkMajor + '. Update C# for Orca for full support.'
let shutdown

export function createWorker(orca, serverDir = toolDir, startServer = (options) => new Roslyn(options)) {
  const tabs = new Map(),
    previews = new Map(),
    editorRoutes = new Map(),
    servers = new Map(),
    choices = new Map(),
    jumps = new Map(),
    explorers = new Map(),
    layoutRequests = new Map(),
    problemPanels = new Map(),
    activeEditors = new Map(),
    treeStates = new Map()
  const indexes = new Map(),
    preparing = new Map(),
    searches = new Map(),
    lastTargets = new Map()
  function indexFor(ws) {
    if (!indexes.has(ws.root)) {
      indexes.set(ws.root, workspaceIndex(ws.root, changes => {
        refreshRestored(ws, changes).catch(error => orca.log(error.message))
      }, () => dotnetChanged(ws.root)))
    }
    return indexes.get(ws.root)
  }
  let stopped = false
  const settingsReady = (async () => {
    if (!orca.settings) return
    configureDotnet(await orca.settings.get('dotnetPath'))
    orca.settings.onDidChange?.(({ key: name }) => {
      if (name !== 'dotnetPath') return
      orca.settings.get('dotnetPath').then(value => {
        if (configureDotnet(value)) dotnetChanged()
      }).catch(error => orca.log(error.message))
    })
  })().catch(error => orca.log('Could not read C# settings: ' + error.message))
  function dotnetChanged(root) {
    forgetDotnet()
    forgetHelpers()
    for (const [group, server] of servers) {
      if (root !== undefined && server.root !== root) continue
      server.restored = true
      for (const tab of tabs.values()) if (tab.group === group) post(tab, 'refresh', {})
    }
    for (const explorer of explorers.values())
      if (root === undefined || explorer.ws.root === root) post(explorer, 'toolchainChanged', { workspaceId: explorer.ws.id })
  }
  const key = (...parts) => JSON.stringify(parts)
  function post(tab, event, data) {
    const route = editorRoutes.get(tab.id)
    orca.panels.post(event, route ? { ...data, editorInstance: route.instance } : data,
      { panel: route?.panel ?? tab.id })
  }
  async function workspace(workspaceId) {
    await settingsReady
    const id = workspaceId ?? (await orca.host.call('workspace.readContext'))?.workspaceId
    const { workspaces } = await orca.host.call('workspace.list')
    const ws = workspaces.find((w) => w.id === id)
    if (!ws || (ws.hostId && ws.hostId !== 'local'))
      throw Error('Open a local Orca workspace to connect Roslyn.')
    return { id: ws.id, name: ws.name, root: await realpath(ws.path) }
  }
  async function loadedAfterWrites(server, files) {
    if (!server.selfRestoredAt || !files.length) return false
    const written = await Promise.all(files.map(file => stat(file).then(info => info.mtimeMs, () => Infinity)))
    return written.every(time => time <= server.selfRestoredAt)
  }
  async function refreshRestored(ws, { assets, targets }) {
    if (stopped) return
    for (const explorer of explorers.values())
      if (explorer.ws.root === ws.root) post(explorer, 'dependenciesChanged', { workspaceId: explorer.ws.id })
    const sessions = [...servers].filter(([, server]) => server.root === ws.root)
    if (!sessions.length) return
    const inputs = new Map()
    function graph(target) {
      if (!inputs.has(target)) inputs.set(target, restoreInputs(ws.root, target, serverDir))
      return inputs.get(target)
    }
    const changed = new Set(assets)
    // An explicit successful restore may have no watcher (or no file writes).
    // Compare its evaluated inputs to the active solutions in that case.
    let unknownTarget = false
    if (!changed.size) {
      for (const target of targets) {
        try {
          for (const asset of await graph(target)) changed.add(asset)
        } catch (error) {
          unknownTarget = true
          orca.log(error.message)
        }
      }
    }
    await Promise.all(sessions.map(async ([group, server]) => {
      let affected = unknownTarget || targets.includes(server.target)
      if (!affected) {
        try {
          server.restoreInputs ??= graph(server.target)
          affected = (await server.restoreInputs).some(file => changed.has(file))
        } catch (error) {
          orca.log(error.message)
          affected = true // An incomplete graph cannot rule out a changed reference.
        }
      }
      if (!affected || stopped || servers.get(group) !== server || server.restored) return
      if (!targets.includes(server.target) && await loadedAfterWrites(server, assets)) return
      server.restored = true
      for (const tab of tabs.values()) if (tab.group === group) post(tab, 'refresh', {})
    }))
  }
  function takeJump(tab) {
    const id = key(tab.ws.id, tab.file),
      jump = jumps.get(id)
    jumps.delete(id)
    return jump?.expires > Date.now() ? jump.range : null
  }
  async function service(tab) {
    const { group } = tab
    const { membership } = indexFor(tab.ws)
    let server = servers.get(group)
    if (server && (server.membership !== membership || server.restored)) {
      servers.delete(group)
      clearTimeout(server.idleTimer)
      server.stop()
      server = null
    }
    if (!server) {
      server = startServer({
        root: tab.ws.root,
        target: tab.target,
        toolDir: serverDir,
        log: (message) => orca.log(message),
        refresh: () => {
          for (const t of tabs.values()) if (t.group === group) post(t, 'refresh', {})
        },
        onExit: (reason) => {
          if (servers.get(group) !== server) return
          servers.delete(group)
          for (const t of tabs.values())
            if (t.group === group) post(t, 'disconnected', { reason: reason.slice(-500) })
        },
      })
      server.membership = membership
      server.target = tab.target
      server.root = tab.ws.root
      servers.set(group, server)
      server.replay = Promise.all(
        [...tabs.values()]
          .filter((t) => t.group === group && t.text !== undefined)
          .map((t) => server.sync(t.uri, t.text)),
      )
    }
    clearTimeout(server.idleTimer)
    await Promise.all([server.ready, server.replay])
    return server
  }
  function retireWhenIdle(group, server) {
    const idle = () =>
      servers.get(group) === server &&
      ![...searches.values()].some(session => session.page?.server === server) &&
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
  function problemsChanged(ws) {
    for (const [id, workspaceId] of problemPanels)
      if (workspaceId === ws.id) post({ id }, 'problemsChanged', {})
  }
  function activeFile(ws) {
    const tab = tabs.get(activeEditors.get(ws.id))
    return tab ? { project: tab.project, target: tab.target, path: path.relative(ws.root, tab.file) } : null
  }
  function notifyExplorer(ws) {
    const explorer = explorers.get(ws.id)
    if (explorer) post(explorer, 'activeFile', { workspaceId: ws.id, file: activeFile(ws) })
  }
  function releasePreview(id) {
    const preview = previews.get(id)
    if (!preview) return
    clearTimeout(preview.expiry)
    previews.delete(id)
    retireWhenIdle(preview.group, servers.get(preview.group))
  }
  async function release(id, clearChoice = true) {
    if (clearChoice) choices.delete(id)
    preparing.get(id)?.abort()
    releasePreview(id)
    const tab = tabs.get(id)
    if (!tab) return
    clearTimeout(tab.expiry)
    tabs.delete(id)
    if (tab.problems?.length) problemsChanged(tab.ws)
    if (activeEditors.get(tab.ws.id) === id) {
      activeEditors.delete(tab.ws.id)
      notifyExplorer(tab.ws)
    }
    const server = servers.get(tab.group)
    await server?.closeDocument(tab.uri)
    retireWhenIdle(tab.group, server)
  }
  function location(ws, item) {
    const uri = item?.uri || item?.targetUri
    const range = item?.targetSelectionRange || item?.range
    if (!uri?.startsWith('file:') || !range) return null
    const file = fileURLToPath(uri)
    if (!inside(ws.root, file) || !/\.csx?$/i.test(file)) return null
    return { path: path.relative(ws.root, file), range, ...(item.label ? { label: item.label } : {}) }
  }
  async function workspaceLocations(ws, result, signal) {
    const rows = [result || []]
      .flat()
      .map((item) => location(ws, item))
      .filter(Boolean)
    const paths = [...new Set(rows.map((row) => row.path))]
    const safe = new Map()
    for (let i = 0; i < paths.length; i += 32) {
      signal?.throwIfAborted()
      await Promise.all(
        paths.slice(i, i + 32).map(async (rel) => {
          const file = await resolveFile(ws.root, rel, /\.csx?$/i).catch(() => null)
          if (file) safe.set(rel, path.relative(ws.root, file))
        }),
      )
    }
    return rows.filter((row) => safe.has(row.path)).map((row) => ({ ...row, path: safe.get(row.path) }))
  }
  const register = (name, fn) =>
    orca.panels.handle(name, async (input, { panel, signal }) => {
      try {
        const perDocument = panel.surface === 'editor' && panel.documentId
        const id = perDocument ? key(panel.id, panel.documentId) : panel.id
        if (perDocument && input?.editorInstance)
          editorRoutes.set(id, { panel: panel.id, instance: input.editorInstance })
        const value = await fn(input || {}, id, signal, panel)
        if (name === 'close') editorRoutes.delete(id)
        return { value: value ?? null }
      } catch (e) {
        return { error: (e.message || String(e)).slice(0, 16384), ...(e.code === 'unbound' ? { code: e.code } : {}) }
      }
    })
  packageManagement({ register, workspace, explorers, indexFor })
  projectAuthoring({ register, workspace, explorers, indexFor, openFile })
  const startups = new Map()
  const debuggerService = managedDebugging({ register, workspace, tabs, binding, indexFor, openFile, post, startups, toolDir: serverDir })
  const stopTasks = projectTasks({
    startups, attachTest: debuggerService.attachTest, binding,
    coverageChanged(ws) { for (const tab of tabs.values()) if (tab.ws.id === ws.id) post(tab, 'coverageChanged', {}) },
    register, workspace, explorers, indexFor, openFile,
    onRestoreStart: ws => indexFor(ws).beginRestore(),
    onRestore: (ws, target) => { if (!stopped) indexFor(ws).endRestore(target) },
  })
  renameService({ register, tabs, binding, service, post })
  register('solutions', async ({ solution, workspaceId, refresh }, id) => {
    const ws = await workspace()
    if (workspaceId && ws.id !== workspaceId) throw Error('The active workspace changed.')
    const previous = explorers.get(ws.id)
    const snapshot = { ws, id, solution: solution ?? previous?.solution, contents: new Map() }
    layoutRequests.set(ws.id, snapshot)
    const cache = indexFor(ws)
    if (refresh) cache.invalidate(true)
    cache.refreshIfUnwatched()
    snapshot.membership = cache.membership
    const index = await cache.read()
    snapshot.solution = index.solutions.includes(snapshot.solution)
      ? snapshot.solution
      : index.solutions.length === 1
        ? index.solutions[0]
        : null
    const layouts = await solutionLayouts(ws.root, index, snapshot.solution ? [snapshot.solution] : index.solutions, serverDir)
    snapshot.layouts = new Map(layouts.map(layout => [layout.solution, layout]))
    const members = new Set(layouts.flatMap(layout => (layout.projects || []).map(project => project.path)))
    snapshot.projects = snapshot.solution ? index.projects.filter(project => members.has(project)) : index.projects
    if (layoutRequests.get(ws.id) !== snapshot) throw Error('Solution Explorer was refreshed.')
    explorers.set(ws.id, snapshot)
    const tree = treeStates.get(key(ws.id, snapshot.solution))
    const dotnet = await dotnetFor(snapshot.solution ? targetFolder(ws.root, snapshot.solution) : ws.root)
    const toolchain = await expectedToolchain(serverDir, dotnet)
    if (toolchain.bestEffort && !warnedToolchains.has(toolchain.sdkMajor)) {
      warnedToolchains.add(toolchain.sdkMajor)
      orca.log(bestEffortNotice(toolchain))
    }
    return {
      dotnet: { path: dotnet.exe, sdkVersion: dotnet.sdkVersion },
      toolchain: {
        sdkMajor: toolchain.sdkMajor, knownMajor: toolchain.knownMajor, bestEffort: toolchain.bestEffort,
        ...(toolchain.bestEffort ? { notice: bestEffortNotice(toolchain) } : {}),
      },
      activeFile: activeFile(ws),
      tree: tree ? { selected: tree.selected, expanded: [...tree.expanded] } : null,
      workspaceId: ws.id,
      solutions: index.solutions,
      solution: snapshot.solution,
      projects: snapshot.projects,
      layouts,
      looseProjects: snapshot.solution ? [] : index.projects.filter(project => !members.has(project)),
    }
  })
  register('treeState', ({ workspaceId, solution, selected, expanded, collapsed, expandedKeys }) => {
    if (!explorers.has(workspaceId)) return
    const id = key(workspaceId, solution)
    if (!treeStates.has(id)) treeStates.set(id, { selected: null, expanded: new Set() })
    const state = treeStates.get(id)
    if (selected) state.selected = selected
    if (expandedKeys) state.expanded = new Set(expandedKeys)
    if (expanded) state.expanded.add(expanded)
    if (collapsed) state.expanded.delete(collapsed)
  })
  async function explorerProject({ workspaceId, project }) {
    const ws = await workspace()
    const snapshot = explorers.get(ws.id)
    if (workspaceId !== ws.id || !snapshot?.projects?.includes(project))
      throw Error('Refresh Solution Explorer for the active workspace.')
    const cache = indexFor(ws)
    cache.refreshIfUnwatched()
    while (explorers.get(ws.id) === snapshot && !stopped) {
      const membership = cache.membership
      let entry = snapshot.contents.get(project)
      if (entry?.membership !== membership) {
        entry = { membership, items: compileItems(ws.root, project) }
        snapshot.contents.set(project, entry)
      }
      try {
        const items = await entry.items
        if (membership === cache.membership) return { snapshot, items, membership }
      } catch (error) {
        if (snapshot.contents.get(project) === entry) snapshot.contents.delete(project)
        throw error
      }
    }
    throw Error('Refresh Solution Explorer for the active workspace.')
  }
  function explorerTarget(snapshot, project, solution) {
    const target = solution || snapshot.solution
    if (target && !snapshot.layouts.get(target)?.projects?.some(entry => entry.path === project))
      throw Error('Refresh this solution.')
    return target || project
  }
  register('warmProject', async ({ workspaceId, project, solution }, id) => {
    const snapshot = explorers.get(workspaceId)
    if (snapshot?.id !== id || !snapshot.projects?.includes(project)) return
    const target = explorerTarget(snapshot, project, solution)
    const group = key(workspaceId, target)
    const server = await service({ ws: snapshot.ws, group, target })
    try {
      server.warming ??= server.sendRequest('orca/warmProject', { project: path.join(snapshot.ws.root, project) })
      await server.warming
    } catch (error) {
      server.warming = null
      throw error
    } finally {
      retireWhenIdle(group, server)
    }
  })
  register('projectDependencies', async ({ workspaceId, project }) => {
    const ws = await workspace()
    if (workspaceId !== ws.id || !explorers.get(ws.id)?.projects.includes(project))
      throw Error('Refresh Solution Explorer for the active workspace.')
    return projectDependencies(ws.root, project)
  })
  register('projectFiles', async (input) => {
    const { items } = await explorerProject(input)
    const offset = input.offset || 0
    return { items: items.slice(offset, offset + 100), total: items.length }
  })
  register('openSource', async (input) => {
    const { snapshot, items, membership } = await explorerProject(input)
    const item = items.find(row => row.path === input.path)
    if (!item) throw Error('Refresh this project.')
    const { project } = input
    const target = explorerTarget(snapshot, project, input.solution)
    let owner = { project, target, display: item.display }
    if (membership !== snapshot.membership || [...snapshot.layouts.values()].some(layout => layout.error)) {
      const cache = indexFor(snapshot.ws)
      const file = path.resolve(snapshot.ws.root, item.path)
      const cacheKey = key(file, project, target)
      owner = cache.owners.get(cacheKey) ?? await findProjectTarget(snapshot.ws.root, await cache.read(),
        item.path, { toolDir: serverDir, project, target })
      if (!owner || ((input.solution || snapshot.solution) && owner.target !== target) ||
          membership !== cache.membership) throw Error('Project membership changed. Refresh Solution Explorer.')
      cache.owners.set(cacheKey, owner)
    }
    await openFile(snapshot.ws, item.path, null, { project, target: owner.target, membership, owner })
  })
  register('openSolutionItem', async ({ workspaceId, solution, path: file }) => {
    const ws = await workspace()
    const layout = explorers.get(ws.id)?.layouts?.get(solution)
    if (ws.id !== workspaceId || !layout?.folders?.some(folder => folder.items.includes(file)))
      throw Error('Refresh this solution.')
    if (/\.csx?$/i.test(file)) return openFile(ws, file, null, { target: solution })
    await resolveFile(ws.root, file, /./)
    await orca.host.call('editor.open', { workspaceId: ws.id, path: file })
  })
  async function ownerFor(ws, index, file, signal, preferred) {
    const jump = jumps.get(key(ws.id, file))
    const hint = jump?.expires > Date.now() ? jump : preferred
    const cache = indexFor(ws)
    const membership = cache.membership
    if (hint?.owner && hint.membership === membership) return hint.owner
    const project = hint?.project
    const target = hint?.target ?? explorers.get(ws.id)?.solution
    const cacheKey = key(file, project, target)
    if (cache.owners.has(cacheKey)) return cache.owners.get(cacheKey)
    const owner = await findProjectTarget(ws.root, index, path.relative(ws.root, file),
      { toolDir: serverDir, project, target, signal })
    if (owner && membership === cache.membership) cache.owners.set(cacheKey, owner)
    return owner
  }
  function documentIdentity(panel) {
    const identity = panel.surface === 'editor' && panel.document
    if (!identity) return null
    if (!identity.workspaceId || !identity.path || (identity.hostId && identity.hostId !== 'local'))
      throw Error('Open a local workspace file to connect Roslyn.')
    return identity
  }
  register('prepare', async ({ warm = true, background = false, ...input }, id, signal, panel) => {
    if (!input.hash || (!input.bytes && !documentIdentity(panel))) return
    // A reloaded editor frame may inherit a panel id that is still bound.
    // Keep the live buffer until the replacement verifies its source and binds.
    const previousTab = tabs.get(id)
    preparing.get(id)?.abort()
    releasePreview(id)
    const controller = new AbortController()
    preparing.set(id, controller)
    signal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal
    const cancelled = () => signal.aborted || stopped
    let group, server
    try {
      const identity = documentIdentity(panel)
      const ws = await workspace(identity?.workspaceId)
      const cache = indexFor(ws)
      cache.refreshIfUnwatched()
      const { generation, membership } = cache
      const index = await cache.read(!identity)
      if (cancelled()) return
      let relative = identity?.path
      if (!identity) {
        const matches = (await candidates(ws.root, index, input)).filter(row => row.matches)
        if (background && matches.length > 1) return { ambiguous: true }
        if (matches.length !== 1) return
        relative = matches[0].path
      }
      if (!/\.cs$/i.test(relative)) return
      const file = await resolveFile(ws.root, relative, /\.cs$/i)
      const pending = jumps.get(key(ws.id, file))
      if (pending?.range && pending.expires > Date.now())
        post({ id }, 'destination', { hash: input.hash, range: pending.range })
      const preferred = explorers.get(ws.id)?.solution
      const owner = await ownerFor(ws, index, file, signal)
      if (!owner || cancelled()) return
      group = key(ws.id, owner.target)
      if (warm) {
        server = await service({ ws, target: owner.target, group })
        if (servers.get(group) !== server) return
      }
      if (cancelled() || tabs.get(id) !== previousTab) return
      const preview = { ws, group, file, owner, generation, membership, preferred, hint: input, identity }
      previews.set(id, preview)
      expireLease(id, preview)
      return true
    } finally {
      if (preparing.get(id) === controller) preparing.delete(id)
      retireWhenIdle(group, server)
    }
  })
  register('files', async (input, id) => {
    let choice = choices.get(id)
    if (!choice || input.reset) {
      const ws = await workspace()
      // The unfiltered connection lookup can establish identity without confirmation.
      // Refresh the inventory so recently created duplicates participate in that decision.
      const cache = indexFor(ws)
      const hint = input.reset && input.hash && !input.query ? input : null
      choice = {
        ws, hint, generation: cache.generation, membership: cache.membership,
        preferred: explorers.get(ws.id)?.solution, index: await cache.read(Boolean(hint)),
      }
      choices.set(id, choice)
    }
    const { ws, index } = choice
    const suggested = [...jumps.entries()]
      .filter(([, j]) => j.expires > Date.now() && j.workspaceId === ws.id)
      .reverse()
      .map(([, j]) => j.path)
    const files = await candidates(ws.root, index, input, suggested)
    if (choice.hint && input.reset && !input.query) {
      const matches = files.filter(row => row.matches)
      if (matches.length === 1) choice.unique = matches[0].path
    }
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
  register('autoBind', ({ hash }, id, signal, panel) => verifiedBind(id, previews, hash, signal, documentIdentity(panel)))
  async function verifiedBind(id, pending, hash, signal, identity) {
    const choice = pending.get(id)
    if (!choice?.owner || choice.hint?.hash !== hash) return null
    if (identity?.path !== choice.identity?.path || identity?.workspaceId !== choice.identity?.workspaceId) return null
    const ws = await workspace(identity?.workspaceId)
    if (ws.id !== choice.ws.id || ws.root !== choice.ws.root) return null
    const cache = indexFor(ws)
    if (cache.generation !== choice.generation || explorers.get(ws.id)?.solution !== choice.preferred) {
      const generation = cache.generation
      const index = await cache.read(!identity)
      if (identity) {
        if (await resolveFile(ws.root, identity.path, /\.cs$/i) !== choice.file) return null
      } else {
        const matches = (await candidates(ws.root, index, choice.hint)).filter(row => row.matches)
        if (matches.length !== 1 || path.resolve(ws.root, matches[0].path) !== choice.file) return null
      }
      if (cache.membership !== choice.membership || explorers.get(ws.id)?.solution !== choice.preferred) {
        choice.owner = await ownerFor(ws, index, choice.file, signal)
        if (!choice.owner) return null
      }
      if (cache.generation !== generation) return { retry: true }
    }
    if (pending.get(id) !== choice || signal?.aborted) return null
    return bind(id, choice.owner.target, choice)
  }
  register('bind', async ({ target, hash }, id, signal) => {
    const choice = choices.get(id)
    if (!hash) return bind(id, target, choice)
    if (choice?.unique && path.resolve(choice.ws.root, choice.unique) === choice.file) {
      const result = await verifiedBind(id, choices, hash, signal)
      if (result?.target) return result
    }
    throw Error('The workspace changed. Try navigation again.')
  })
  async function bind(id, target, choice) {
    if (!choice?.owner || choice.owner.target !== target) throw Error('Refresh the current file connection.')
    const { ws, file } = choice
    await release(id)
    if ([...tabs.values()].some((t) => t.ws.id === ws.id && t.file === file))
      throw Error('This file is already connected in another C# tab.')
    const membership = indexFor(ws).membership
    const jump = jumps.get(key(ws.id, file))
    // The user may select another project row while this file is connecting.
    const owner = jump?.owner && jump.expires > Date.now() && jump.membership === membership
      ? jump.owner : choice.owner
    const tab = {
      id,
      ws,
      file,
      project: owner.project,
      target: owner.target,
      group: key(ws.id, owner.target),
      uri: pathToFileURL(file).href,
      revision: -1,
      membership,
    }
    tabs.set(id, tab)
    lastTargets.set(ws.id, owner.target)
    return { workspaceId: ws.id, path: path.relative(ws.root, file), ...owner, range: takeJump(tab) }
  }
  function binding(id) {
    const tab = tabs.get(id)
    if (!tab) throw Object.assign(Error('Reconnect this file to its workspace.'), { code: 'unbound' })
    return tab
  }
  async function applyOwner(tab, owner, generation) {
    if (owner.target !== tab.target) {
      const previous = tab.group,
        server = servers.get(previous)
      await server?.closeDocument(tab.uri)
      tab.target = owner.target
      tab.group = key(tab.ws.id, owner.target)
      retireWhenIdle(previous, server)
      if (tab.text !== undefined) await (await service(tab)).sync(tab.uri, tab.text)
    }
    tab.completions = null
    tab.project = owner.project
    if (activeEditors.get(tab.ws.id) === tab.id) notifyExplorer(tab.ws)
    tab.membership = generation
    lastTargets.set(tab.ws.id, owner.target)
    post(tab, 'scope', { ...owner, path: path.relative(tab.ws.root, tab.file) })
  }
  async function checkMembership(tab) {
    const cache = indexFor(tab.ws)
    if (tab.membership === cache.membership) return
    if (tab.checking) return tab.checking
    const generation = cache.membership
    tab.checking = (async () => {
      const index = await cache.read()
      const previous = index.projects.includes(tab.project)
        ? await ownerFor(tab.ws, index, tab.file, undefined, { project: tab.project, target: tab.target })
        : null
      const owner = previous ?? await ownerFor(tab.ws, index, tab.file)
      if (tabs.get(tab.id) !== tab) throw Error('The active file changed.')
      if (!owner) throw Error('No C# project contains ' + path.relative(tab.ws.root, tab.file))
      await applyOwner(tab, owner, generation)
    })()
    try {
      await tab.checking
    } finally {
      tab.checking = null
    }
  }
  register('editorActive', ({ active }, id) => {
    const tab = tabs.get(id)
    if (!tab) return
    const wasActive = activeEditors.get(tab.ws.id) === id
    if (Boolean(active) === wasActive) return
    if (active) activeEditors.set(tab.ws.id, id)
    else activeEditors.delete(tab.ws.id)
    notifyExplorer(tab.ws)
  })
  register('sync', async ({ revision, text, part, last, connection }, id, signal, panel) => {
    let resumed
    if (!tabs.has(id) && part === 0 && connection?.workspaceId) {
      // The editor outlives an idle worker and retains the path it already verified.
      const identity = documentIdentity(panel)
      if (identity && (identity.workspaceId !== connection.workspaceId || identity.path !== connection.path))
        throw Error('The active document changed. Reconnect this file.')
      const ws = await workspace(connection.workspaceId)
      const file = await resolveFile(ws.root, connection.path, /\.cs$/i)
      const index = await indexFor(ws).read()
      const options = { toolDir: serverDir, target: connection.target, signal }
      const previous = index.projects.includes(connection.project)
        ? await findProjectTarget(ws.root, index, connection.path, { ...options, project: connection.project })
        : null
      const owner = previous ?? await findProjectTarget(ws.root, index, connection.path, options)
      signal?.throwIfAborted()
      if (!owner) throw Error('No C# project contains ' + connection.path)
      resumed = await bind(id, owner.target, { ws, file, owner })
    }
    const tab = binding(id)
    if (revision < tab.revision) return
    if (part === 0) tab.buffer = { revision, chunks: [] }
    if (tab.buffer?.revision !== revision || part !== tab.buffer.chunks.length)
      throw Error('Retry document synchronization.')
    tab.buffer.chunks.push(text)
    if (!last) return resumed
    const hadRevision = tab.revision >= 0
    const previousText = tab.text
    tab.text = tab.buffer.chunks.join('')
    tab.buffer = null
    if (revision !== tab.revision && tab.problems?.length) { tab.problems = []; problemsChanged(tab.ws) }
    tab.revision = revision
    await checkMembership(tab)
    const server = await service(tab)
    await server.sync(tab.uri, tab.text)
    if (hadRevision && previousText !== tab.text) debuggerService.sourceChanged(tab)
    if (previousText !== tab.text) for (const other of tabs.values()) {
      if (other.group !== tab.group || !other.referenceCache) continue
      delete other.referenceCache
      if (other !== tab) post(other, 'referencesChanged', {})
    }
    return resumed
  })
  async function referenceCounts(id, tab, server, range, signal) {
    if (tab.referenceCache?.server !== server) tab.referenceCache = { server, counts: new Map() }
    const cache = tab.referenceCache
    cache.symbols ??= await server.request('codeLens', tab.uri, {}, signal) || []
    const { start, end } = range
    const rows = []
    for (const { range } of cache.symbols) {
      const pos = range.start
      if (pos.line < start.line || pos.line > end.line) continue
      if (tab.referenceCache !== cache || tabs.get(id) !== tab) return null
      signal?.throwIfAborted()
      const key = pos.line + ':' + pos.character
      if (!cache.counts.has(key)) {
        const refs = await server.request('references', tab.uri, {
          position: pos, context: { includeDeclaration: false },
        }, signal)
        cache.counts.set(key, (await workspaceLocations(tab.ws, refs, signal)).length)
      }
      rows.push({ position: pos, count: cache.counts.get(key) })
    }
    return tab.referenceCache === cache ? rows : null
  }
  register('feature', async ({ method, params, revision }, id, signal) => {
    const tab = binding(id)
    if (!methods.has(method)) throw Error('Unknown C# editor action.')
    if (revision !== tab.revision) return null
    await checkMembership(tab)
    const server = await service(tab)
    const memberList = method === 'completion' && params.context?.triggerCharacter === '.'
    let result = method === 'testDeclarations' ? await server.sendRequest('orca/testDeclarations', { textDocument: { uri: tab.uri } }, signal) :
      method === 'referenceCounts' ? await referenceCounts(id, tab, server, params.range, signal) : memberList
      ? await server.sendRequest('orca/memberCompletion', { ...params, textDocument: { uri: tab.uri } }, signal)
      : await server.request(method, tab.uri, params, signal)
    if (revision !== tab.revision || tabs.get(id) !== tab) return null
    if (method === 'diagnostic' && Array.isArray(result?.items)) {
      if (JSON.stringify(tab.problems) !== JSON.stringify(result.items)) {
        tab.problems = result.items
        tab.problemVersion = (tab.problemVersion || 0) + 1
        problemsChanged(tab.ws)
      }
    }
    if (method === 'codeAction') {
      result = (result || []).flatMap(action => {
        if (!action.edit || action.disabled) return []
        const changes = action.edit.documentChanges || Object.entries(action.edit.changes || {}).map(
          ([uri, edits]) => ({ textDocument: { uri }, edits }))
        if (changes.length !== 1 || changes[0].textDocument?.uri !== tab.uri || !changes[0].edits?.length) return []
        return [{ label: action.title, edits: changes[0].edits }]
      })
    }
    if (method === 'semanticTokens/range' && result)
      result = { data: result.data, legend: server.tokenLegend }
    if (navigation.has(method)) {
      result = await workspaceLocations(tab.ws, result, signal)
      if (method === 'definition' && !result.length) {
        const document = await server.sendRequest('orca/externalDefinition', { textDocument: { uri: tab.uri }, position: params.position }, signal)
        if (tabs.get(id) !== tab || tab.revision !== revision) return null
        if (document) result = [{ path: document.title, range: document.range, source: document.source }]
      }
    }
    if (method === 'completion') {
      const fields = [
        'label',
        'kind',
        'detail',
        'labelDetails', 'sortText', 'filterText', 'preselect',
        'insertText',
        'textEdit',
        'additionalTextEdits',
        'insertTextFormat',
      ]
      const items = Array.isArray(result) ? result : result?.items || []
      const batch = randomUUID()
      tab.completions = { batch, items, revision, memberList }
      const options = items.map((item, index) => {
        const row = Object.fromEntries(
          fields.filter((field) => field in item).map((field) => [field, item[field]]),
        )
        if (memberList || server.resolveCompletions) row.resolve = { batch, index }
        return row
      })
      result = { items: options, isIncomplete: Boolean(result?.isIncomplete) }
    }
    // A solution-wide references list or global completion list can exceed the Orca bridge limit.
    const json = JSON.stringify(result ?? null)
    if (Buffer.byteLength(json) <= 200000) return result
    const token = randomUUID()
    tab.responses ??= new Map()
    tab.responses.set(method, { token, json })
    return { transfer: token, length: json.length }
  })
  register('preview', async ({ path: rel, range }, id, signal) => {
    const tab = binding(id)
    const file = await resolveFile(tab.ws.root, rel, /\.csx?$/i)
    const live = servers.get(tab.group)?.documents.get(pathToFileURL(file).href)
    const info = live || (await stat(file))
    const version = live ? 'live:' + live.version : 'disk:' + info.mtimeMs + ':' + info.size
    if (tab.preview?.file !== file || tab.preview.version !== version) {
      const text = live?.text ?? (await readFile(file, { encoding: 'utf8', signal }))
      tab.preview = { file, version, lines: text.split(/\r?\n/) }
    }
    const firstLine = Math.max(0, range.start.line - 3)
    const offsets = []
    const lines = tab.preview.lines.slice(firstLine, range.start.line + 4).map((text, i) => {
      const column = firstLine + i === range.start.line ? range.start.character : 0
      const start = text.length > 4000 ? Math.max(0, column - 200) : 0
      offsets.push(start)
      return text.slice(start, start + 4000)
    })
    return { firstLine, lines, offsets }
  })
  function releaseSymbolPage(page) {
    if (!page || page.server.closed) return
    page.server.sendRequest('orca/releaseSymbolPage', { token: page.token }).catch(error => {
      if (!page.server.closed) orca.log(error.message)
    })
    retireWhenIdle(page.group, page.server)
  }
  function resetSearch(session) {
    const page = session.page
    session.page = null
    session.sequence = Symbol()
    releaseSymbolPage(page)
  }
  function endSearch(id) {
    const session = searches.get(id)
    if (session) resetSearch(session)
    searches.delete(id)
  }
  register('endSearch', ({ token }, id) => {
    if (searches.get(id)?.token === token) endSearch(id)
  })
  register('startSearch', async (_, id) => {
    const ws = await workspace()
    const cache = indexFor(ws)
    cache.refreshIfUnwatched()
    const index = await cache.read()
    const tab = tabs.get(id)
    if (tab?.ws.id === ws.id) await checkMembership(tab)
    const target =
      (tab?.ws.id === ws.id && tab.target) ||
      explorers.get(ws.id)?.solution ||
      lastTargets.get(ws.id) ||
      (index.solutions.length === 1 && index.solutions[0]) ||
      (index.projects.length === 1 && index.projects[0]) ||
      null
    const session = { ws, target, token: randomUUID() }
    endSearch(id)
    searches.set(id, session)
    return { token: session.token, workspace: ws.name, target }
  })
  register('search', async ({ token, query, offset = 0 }, id, signal) => {
    const session = searches.get(id)
    if (session?.token !== token) throw Error('Open Quick Open again.')
    const { ws } = session
    if (!offset) resetSearch(session)
    if (!query.startsWith('#')) return { rows: searchFiles(await indexFor(ws).read(), query) }
    const pattern = query.slice(1).trim()
    const tab = tabs.get(id)
    session.target ||=
      (tab?.ws.id === ws.id && tab.target) || explorers.get(ws.id)?.solution || lastTargets.get(ws.id)
    const target = session.target
    if (!pattern || !target) return { rows: [], target: target || null }
    if (offset && (session.page?.pattern !== pattern || session.page.server.closed))
      throw Error('Search changed. Run the query again.')
    const sequence = session.sequence
    const group = key(ws.id, target)
    const page = offset ? session.page : { token: randomUUID(), pattern, group, server: await service({ ws, target, group }) }
    try {
      const result = await page.server.sendRequest('orca/workspaceSymbolPage', {
        query: pattern, root: ws.root, offset, token: page.token,
      }, signal)
      if (!offset && result.more) {
        if (searches.get(id) === session && session.sequence === sequence && !signal?.aborted) session.page = page
        else releaseSymbolPage(page)
      }
      const rows = []
      for (const symbol of result.rows) {
        const loc = location(ws, symbol.location)
        if (loc) rows.push({ ...loc, name: symbol.name, kind: symbol.kind, detail: symbol.containerName || '' })
      }
      return { rows, target, more: result.more }
    } catch (error) {
      // A cancellation can cross a completed first page on the transport.
      if (!offset) releaseSymbolPage(page)
      throw error
    } finally {
      retireWhenIdle(group, page.server)
    }
  })
  register('openSearch', async ({ token, path: rel, range }, id) => {
    const session = searches.get(id)
    if (session?.token !== token) throw Error('Open Quick Open again.')
    const ws = await workspace()
    if (ws.root !== session.ws.root || ws.id !== session.ws.id) throw Error('The active workspace changed.')
    if (/\.csx?$/i.test(rel)) return openFile(ws, rel, range, { target: session.target })
    await resolveFile(ws.root, rel, /./)
    await orca.host.call('editor.open', { workspaceId: ws.id, path: rel })
  })
  register('completionInfo', async ({ batch, index }, id) => {
    const tab = binding(id)
    const list = tab.completions
    if (!list || batch !== list.batch || (!list.memberList && list.revision !== tab.revision) || !list.items[index]) return null
    const server = await service(tab)
    if (list.memberList) return server.sendRequest('orca/memberInfo', list.items[index].data)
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
      if (jump.owner && jump.membership === indexFor(ws).membership &&
          (dest.project !== jump.owner.project || dest.target !== jump.owner.target)) {
        await applyOwner(dest, jump.owner, jump.membership)
        post(dest, 'refresh', {})
      }
      const selection = takeJump(dest)
      if (selection) post(dest, 'reveal', { range: selection })
    }
  }
  register('open', ({ path: rel, range }, id) => {
    const tab = binding(id)
    return openFile(tab.ws, rel, range, { target: tab.target })
  })
  register('restore', async (_, id) => {
    const tab = tabs.get(id) || previews.get(id)
    const ws = tab?.ws ?? await workspace()
    const dotnet = await dotnetFor(tab?.target ? targetFolder(ws.root, tab.target) : ws.root)
    const { dir } = await helperDirectory(serverDir, dotnet)
    await run(dotnet.exe, ['tool', 'restore', '--tool-manifest', path.join(dir, 'dotnet-tools.json')], {
      cwd: dir, env: dotnet.env(),
    })
    return true
  })
  function expireLease(id, tab) {
    tab.expiry = setTimeout(() => {
      if (previews.get(id) === tab) releasePreview(id)
      else if (tabs.get(id) === tab) release(id, false).catch((e) => orca.log(e.message))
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
  register('problems', async ({ offset = 0, workspaceId }, id) => {
    const ws = await workspace()
    if (workspaceId && ws.id !== workspaceId) throw Error('Workspace changed.')
    problemPanels.set(id, ws.id)
    const all = []
    for (const tab of tabs.values()) if (tab.ws.id === ws.id) {
      tab.problems?.forEach((p, index) => all.push({ id: tab.id, path: path.relative(ws.root, tab.file),
        revision: tab.revision, report: tab.problemVersion, index, line: p.range.start.line, severity: p.severity || 3, message: p.message.slice(0, 1000) }))
    }
    all.sort((a,b) => a.path.localeCompare(b.path) || a.severity - b.severity || a.line - b.line)
    return { workspaceId: ws.id, items: all.slice(offset, offset + 40), more: offset + 40 < all.length }
  })
  register('openProblem', async ({ workspaceId, id, revision, report, index }) => {
    const ws = await workspace(), target = tabs.get(id)
    const p = target?.problems?.[index]
    if (ws.id !== workspaceId || target?.ws.id !== ws.id || target.revision !== revision || target.problemVersion !== report || !p)
      throw Error('This diagnostic has changed.')
    return openFile(ws, path.relative(ws.root, target.file), p.range, { target: target.target })
  })
  register('close', (_, id) => {
    problemPanels.delete(id)
    endSearch(id)
    return release(id)
  })
  return () => {
    stopped = true
    stopTasks()
    debuggerService.stop()
    for (const task of preparing.values()) task.abort()
    for (const cache of indexes.values()) cache.close()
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
