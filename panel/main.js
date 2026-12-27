import { managePackages } from './packages.js'
import { startupProjects } from './startup.js'
import { addDialog } from './authoring.js'
import { taskOutput } from './tasks.js'
import { quickOpen } from '../src/quick-open.js'
const tree = document.querySelector('#tree')
const picker = document.querySelector('#solution')
const message = document.querySelector('#message')
const toolchainLine = document.querySelector('#toolchain')
function showToolchain(next) {
  toolchainLine.hidden = !next?.dotnet
  if (!next?.dotnet) return
  const install = '.NET SDK ' + next.dotnet.sdkVersion + ' · ' + next.dotnet.path
  toolchainLine.textContent = next.toolchain?.notice ? next.toolchain.notice + ' ' + install : install
  toolchainLine.title = install
  toolchainLine.classList.toggle('best-effort', !!next.toolchain?.bestEffort)
}
const workspaces = new Map()
function iconFor(kind, expanded) {
  const ns = 'http://www.w3.org/2000/svg'
  const icon = document.createElementNS(ns, 'svg')
  icon.setAttribute('class', 'icon')
  icon.setAttribute('viewBox', '0 0 16 16')
  icon.setAttribute('aria-hidden', 'true')
  const use = document.createElementNS(ns, 'use')
  use.setAttribute('href', '#glyph-' + (kind === 'folder' && expanded ? 'folder-open' : kind))
  icon.append(use)
  return icon
}
const basename = (path) => path.split(/[\\/]/).pop()
let generation = 0,
  model,
  state,
  files,
  dependencies,
  visible = []

async function request(name, input, options) {
  const reply = await orca.plugin.request(name, input, { timeoutMs: 120000, ...options })
  if (reply.error) throw Error(reply.error)
  return reply.value
}

const startTask = taskOutput(request, document.querySelector('#task-output'), () => model?.workspaceId)
const startup = startupProjects(request, startTask, () => model)
document.querySelector('#run-startup').onclick = () => startup().catch(error => { message.textContent = error.message })
function remember(change) {
  request('treeState', { workspaceId: model.workspaceId, solution: model.solution, ...change }).catch(
    (error) => {
      message.textContent = error.message
    },
  )
}
function node(kind, label, parent, identity, data = {}) {
  const key = (parent?.key || '') + '/' + kind + ':' + encodeURIComponent(identity)
  return { kind, label, parent, key, children: [], solution: parent?.solution ?? null, ...data }
}
function sourceTree(project, items) {
  const folders = new Map()
  for (const item of items) {
    const parts = item.display.split('/')
    const name = parts.pop()
    let parent = project
    for (const part of parts.filter(Boolean)) {
      const key = JSON.stringify([parent.key, part])
      if (!folders.has(key)) {
        const folder = node('folder', part, parent, part, { project: project.path, directory: [parent.directory, part].filter(Boolean).join('/') })
        folders.set(key, folder)
        parent.children.push(folder)
      }
      parent = folders.get(key)
    }
    parent.children.push(node('file', name, parent, item.path, { path: item.path, project: project.path }))
  }
  for (const folder of [project, ...folders.values()])
    folder.children.sort(
      (a, b) => Number(b.kind === 'folder') - Number(a.kind === 'folder') || a.label.localeCompare(b.label),
    )
}
function projectNode(path, parent) {
  const project = node('project', basename(path).replace(/\.csproj$/i, ''), parent, path, { path })
  if (files.get(path)?.data) sourceTree(project, files.get(path).data)
  const refs = node('dependencies', 'Dependencies', project, 'dependencies', { project: path })
  project.children.unshift(refs)
  const data = dependencies.get(path)?.data
  if (data) {
    for (const [label, entries] of Object.entries(data.groups)) {
      const group = node('folder', label, refs, label)
      for (const entry of entries) group.children.push(node('reference', entry, group, entry))
      if (label === 'Packages' && data.missing.length)
        group.children.push(node('reference', 'Restore required · ' + data.missing.join(', '), group, 'restore'))
      refs.children.push(group)
    }
  }
  return project
}
function solutionTree(layout) {
  const root = node('solution', basename(layout.solution), null, layout.solution, { solution: layout.solution, path: layout.solution })
  if (layout.error) return root
  const folders = new Map([['/', root]])
  function folderAt(path) {
    let parent = root, prefix = '/'
    for (const name of (path || '').split('/').filter(Boolean)) {
      prefix += name + '/'
      if (!folders.has(prefix)) {
        const folder = node('folder', name, parent, name, { solutionFolder: prefix })
        folders.set(prefix, folder)
        parent.children.push(folder)
      }
      parent = folders.get(prefix)
    }
    return parent
  }
  for (const entry of layout.folders) {
    const folder = folderAt(entry.path)
    for (const path of entry.items)
      folder.children.push(node('item', basename(path), folder, path, { path }))
  }
  for (const project of layout.projects) {
    const folder = folderAt(project.folder)
    folder.children.push(projectNode(project.path, folder))
  }
  for (const folder of folders.values())
    folder.children.sort((a, b) => Number(b.kind === 'folder') - Number(a.kind === 'folder') || a.label.localeCompare(b.label))
  return root
}
function highlightBranch(row) {
  const branch = state.expanded.has(row.key) ? row : row.parent
  const depth = branch ? visible.find(r => r.key === branch.key)?.level : 0
  tree.style.setProperty('--branch-x', 10 + (depth - 1) * 13 + 'px')
  for (let i = 0; i < visible.length; i++)
    tree.children[i].classList.toggle('in-branch', Boolean(branch && visible[i].key.startsWith(branch.key + '/')))
}
function treeRoots() {
  const roots = model.layouts.map(solutionTree)
  for (const path of model.looseProjects) roots.push(projectNode(path, null))
  return roots
}
function render(focus = tree.contains(document.activeElement)) {
  const roots = treeRoots()
  visible = []
  function add(row, level) {
    visible.push({ ...row, level })
    if (state.expanded.has(row.key)) row.children.forEach((child) => add(child, level + 1))
  }
  roots.forEach((row) => add(row, 1))
  collapseButton.disabled = !visible.length
  const selected = visible.find((row) => row.key === state.selected) || visible[0]
  const row = selected
  const commandsAvailable = row?.kind === 'solution' || row?.kind === 'project'
  document.querySelector('#more-tools').hidden = !commandsAvailable
  if (commandsAvailable) {
    const more = document.querySelector('#more-project')
    more.replaceChildren()
    more.setAttribute('aria-label', 'More project commands')
    more.add(new Option('More…', ''))
    const commands = [['Clean', 'clean'], ['Rebuild', 'rebuild']]
    if (row.kind === 'project') commands.push(['Watch', 'watch'], ['NuGet packages…', 'packages'], ['Set startup project…', 'startup'])
    for (const [label, value] of commands) more.add(new Option(label, value))
    more.onclick = more.onkeydown = event => event.stopPropagation()
    more.onchange = () => {
      const action = more.value
      more.value = ''
      if (action === 'packages') managePackages(request, { workspaceId: model.workspaceId, project: row.path },
        () => refresh(undefined, undefined, true)).catch(error => { message.textContent = error.message })
      else if (action === 'startup') startup(row.path).catch(error => { message.textContent = error.message })
      else if (action) startTask(action, row.path)
    }
  }
  const addButton = document.querySelector('#add-item')
  const project = selected?.kind === 'project' ? selected.path : selected?.project
  const canAdd = selected && (selected.kind === 'project' || selected.kind === 'solution' ||
    selected.directory || selected.solutionFolder)
  addButton.disabled = !canAdd
  addButton.onclick = () => addDialog(request, { workspaceId: model.workspaceId, solution: selected.solution,
    project, folder: selected.directory || selected.solutionFolder }, async result => {
    await refresh(undefined, undefined, true)
    if (result.path) { setActiveFile(result); await revealActiveFile() }
  }).catch(error => { message.textContent = error.message })
  tree.replaceChildren(
    ...visible.map((row) => {
      const el = document.createElement('div')
      el.setAttribute('role', 'treeitem')
      el.setAttribute('aria-level', row.level)
      el.setAttribute('aria-selected', row === selected)
      el.setAttribute('aria-label', row.label)
      el.tabIndex = row === selected ? 0 : -1
      const branch = row.kind === 'project' || row.kind === 'dependencies' || row.children.length > 0
      if (branch) el.setAttribute('aria-expanded', state.expanded.has(row.key))
      el.style.setProperty('--indent', (row.level - 1) * 13 + 'px')
      const arrow = document.createElement('span'),
        icon = iconFor(row.kind, state.expanded.has(row.key)),
        label = document.createElement('span')
      arrow.className = 'arrow'
      label.className = 'name'
      label.textContent = row.label
      el.title = row.path || row.label
      el.append(arrow, icon, label)
      if (row.kind === 'project' || row.kind === 'solution') {
        const actions = document.createElement('span')
        actions.className = 'tree-actions'
        for (const [action, label] of [['restore', 'Restore'], ['build', 'Build']]) {
          const button = document.createElement('button')
          button.textContent = label
          button.title = label + ' ' + row.path
          button.onclick = event => { event.stopPropagation(); startTask(action, row.path) }
          button.onkeydown = event => event.stopPropagation()
          actions.append(button)
        }
        el.append(actions)
      }
      const cache = row.kind === 'project' ? files : row.kind === 'dependencies' ? dependencies : null
      const projectPath = row.kind === 'project' ? row.path : row.project
      const projectState = state.expanded.has(row.key) && cache?.get(projectPath)
      if (projectState?.pending) {
        el.setAttribute('aria-busy', 'true')
        const spinner = document.createElement('span')
        spinner.className = 'spinner'
        spinner.setAttribute('aria-hidden', 'true')
        el.append(spinner)
      }
      if (projectState?.error) {
        const retry = document.createElement('button')
        retry.className = 'retry'
        retry.textContent = 'Retry'
        retry.setAttribute('aria-label', 'Retry loading ' + row.label)
        el.title = retry.title = projectState.error
        retry.onclick = event => {
          event.stopPropagation()
          el.focus()
          cache.delete(projectPath)
          loadRow(row)
        }
        retry.onkeydown = event => event.stopPropagation()
        el.append(retry)
      }
      let focusTimer
      el.onblur = () => clearTimeout(focusTimer)
      el.onfocus = () => {
        if (row.kind === 'project') focusTimer = setTimeout(() => {
          if (document.activeElement === el) warmProject(row)
        }, 120)
        if (state.selected !== row.key) remember({ selected: row.key })
        state.selected = row.key
        highlightBranch(row)
        for (const child of tree.children) {
          child.tabIndex = child === el ? 0 : -1
          child.setAttribute('aria-selected', child === el)
        }
      }
      el.onclick = () => {
        el.focus()
        activate(row)
      }
      el.onkeydown = (e) => {
        const index = visible.indexOf(row)
        let dest
        switch (e.key) {
          case 'ArrowDown':
            dest = index + 1
            break
          case 'ArrowUp':
            dest = index - 1
            break
          case 'Home':
            dest = 0
            break
          case 'End':
            dest = visible.length - 1
            break
          case 'ArrowLeft':
            if (state.expanded.has(row.key)) activate(row)
            else dest = visible.findIndex((r) => r.key === row.parent?.key)
            break
          case 'ArrowRight':
            if (branch && !state.expanded.has(row.key)) activate(row)
            else if (visible[index + 1]?.parent?.key === row.key) dest = index + 1
            break
          case 'Enter':
          case ' ':
            activate(row)
            break
          default:
            return
        }
        e.preventDefault()
        tree.children[dest]?.focus()
      }
      return el
    }),
  )
  if (focus) tree.querySelector('[tabindex="0"]')?.focus()
}
function loadRow(row) {
  return row.kind === 'project' ? loadProject(row.path) :
    loadOnce(dependencies, row.project, () => request('projectDependencies', {
      workspaceId: model.workspaceId, project: row.project,
    }))
}
function loadVisible() {
  return Promise.all(visible.filter(row => state.expanded.has(row.key) &&
    (row.kind === 'project' || row.kind === 'dependencies')).map(loadRow))
}
function loadOnce(cache, project, fetchData) {
  if (cache.has(project)) return cache.get(project).pending
  const current = generation
  const entry = {}
  cache.set(project, entry)
  entry.pending = fetchData().then(data => {
    cache.set(project, { data })
  }, error => {
    cache.set(project, { error: error.message })
  }).finally(() => {
    if (current === generation && (cache === files || cache === dependencies)) render()
  })
  render()
  return entry.pending
}
function loadProject(project) {
  return loadOnce(files, project, async () => {
    const current = generation
    const items = []
    let page
    do {
      page = await request('projectFiles', { workspaceId: model.workspaceId, project, offset: items.length })
      if (current !== generation) return
      items.push(...page.items)
    } while (items.length < page.total)
    return items
  })
}
function warmProject(row) {
  void request('warmProject', { workspaceId: model.workspaceId, solution: row.solution, project: row.path })
    .catch(() => {}) // The editor retries startup on demand.
}
async function activate(row) {
  const current = generation
  if (row.kind === 'file' || row.kind === 'item') {
    try {
      const input = { workspaceId: model.workspaceId, solution: row.solution, path: row.path }
      if (row.kind === 'item') await request('openSolutionItem', input)
      else await request('openSource', { ...input, project: row.project })
    } catch (error) {
      if (current === generation) message.textContent = error.message
    }
    return
  }
  if (row.kind !== 'project' && row.kind !== 'dependencies' && !row.children.length) return
  if (state.expanded.has(row.key)) state.expanded.delete(row.key)
  else {
    state.expanded.add(row.key)
    if (row.kind === 'project') warmProject(row)
  }
  remember(state.expanded.has(row.key) ? { expanded: row.key } : { collapsed: row.key })
  render(true)
  await loadVisible()
}
async function refresh(solution, workspaceId, force = false) {
  const current = ++generation
  const focused = tree.contains(document.activeElement)
  tree.setAttribute('aria-busy', 'true')
  message.textContent = 'Loading…'
  try {
    const input = solution === undefined ? { refresh: force } : { solution, workspaceId }
    const next = await request('solutions', input)
    if (current !== generation) return
    if (model?.workspaceId !== next.workspaceId) document.querySelector('#task-output').hidden = true
    model = next
    showToolchain(next)
    setActiveFile(next.activeFile)
    files = new Map()
    dependencies = new Map()
    const key = JSON.stringify([model.workspaceId, model.solution])
    if (!workspaces.has(key)) {
      const expanded = new Set(model.tree?.expanded)
      if (!model.tree && model.solution) {
        const root = node('solution', '', null, model.solution)
        expanded.add(root.key)
        remember({ expanded: root.key })
      }
      workspaces.set(key, { expanded, selected: model.tree?.selected ?? null })
    }
    state = workspaces.get(key)
    picker.replaceChildren(
      new Option('All solutions and projects', ''),
      ...model.solutions.map((s) => new Option(s, s)),
    )
    picker.value = model.solution || ''
    picker.hidden = model.solutions.length <= 1
    const errors = model.layouts.filter(layout => layout.error).map(layout => layout.solution + ' · ' + layout.error)
    message.textContent = errors.join('\n') || (model.projects.length || model.layouts.length ? '' : 'No C# projects')
    render(false)
    await loadVisible()
    if (current === generation && focused) render(true)
  } catch (error) {
    if (current !== generation) return
    setActiveFile(null)
    showToolchain(null)
    collapseButton.disabled = true
    tree.replaceChildren()
    picker.hidden = true
    message.textContent = error.message
  } finally {
    if (current === generation) tree.setAttribute('aria-busy', 'false')
  }
}
const collapseButton = document.querySelector('#collapse')
collapseButton.onclick = () => {
  let selected = visible.find(row => row.key === state.selected) || visible[0]
  while (selected.parent && selected.parent.kind !== 'solution') selected = selected.parent
  state.expanded = new Set(model.layouts.map(layout => node('solution', '', null, layout.solution).key))
  state.selected = selected.key
  remember({ expandedKeys: [...state.expanded], selected: selected.key })
  render(true)
}
const revealButton = document.querySelector('#reveal')
let active
function setActiveFile(file) {
  active = file
  revealButton.disabled = !file
}
async function revealActiveFile() {
  const file = active
  if (!file) return
  const workspaceId = model.workspaceId
  if (model.solution && model.solution !== file.target)
    await refresh(model.solutions.includes(file.target) ? file.target : '', workspaceId)
  if (model.workspaceId !== workspaceId || active?.path !== file.path || active?.project !== file.project) return
  const current = generation
  await loadProject(file.project)
  if (generation !== current || active?.path !== file.path || active?.project !== file.project) return
  const roots = treeRoots()
  const root = roots.find(r => r.path === file.target) || roots.find(r => r.path === file.project)
  function find(row) {
    if (row.kind === 'file') return row.path === file.path && row.project === file.project ? row : null
    if (row.kind === 'project' && row.path !== file.project) return null
    for (const child of row.children) {
      const match = find(child)
      if (match) return match
    }
  }
  const match = root && find(root)
  if (!match) return
  for (let parent = match.parent; parent; parent = parent.parent) {
    if (!state.expanded.has(parent.key)) {
      state.expanded.add(parent.key)
      remember({ expanded: parent.key })
    }
  }
  state.selected = match.key
  remember({ selected: match.key })
  render(true)
  tree.querySelector('[tabindex="0"]').scrollIntoView({ block: 'nearest' })
}
revealButton.onclick = () => revealActiveFile().catch(error => { message.textContent = error.message })
orca.plugin.on('dependenciesChanged', ({ workspaceId }) => {
  if (model?.workspaceId !== workspaceId) return
  dependencies = new Map()
  render()
  loadVisible()
})
orca.plugin.on('toolchainChanged', ({ workspaceId }) => {
  if (model?.workspaceId === workspaceId) refresh(undefined, undefined, true)
})
orca.plugin.on('activeFile', ({ workspaceId, file }) => {
  if (model?.workspaceId === workspaceId) setActiveFile(file)
})
document.querySelector('#quick').onclick = () => quickOpen(request)
picker.onchange = () => refresh(picker.value, model.workspaceId)
document.querySelector('#refresh').onclick = () => refresh(undefined, undefined, true)
orca.on('workspace.changed', () => refresh(undefined, undefined, true))
refresh()
