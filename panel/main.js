import { quickOpen } from '../src/quick-open.js'
const tree = document.querySelector('#tree')
const picker = document.querySelector('#solution')
const message = document.querySelector('#message')
const workspaces = new Map()
const icons = {
  solution: 'M2 4.5 5 2l4 4 4-4 1 1v10l-1 1-4-4-4 4-3-2.5 4-3.5z M10 8l2 2V6z',
  project: 'M1.5 3.5h13v9h-13z M2 6h12 M6 8l-1.5 1.5L6 11 M10 8l1.5 1.5L10 11',
  folder: 'M1.5 4h5l1.5 2h6.5v7h-13z',
}
function iconFor(kind) {
  const icon = document.createElement('span')
  icon.className = 'icon ' + kind
  icon.setAttribute('aria-hidden', 'true')
  if (kind === 'file') icon.textContent = 'C#'
  else {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 16 16')
    const shape = document.createElementNS(svg.namespaceURI, 'path')
    shape.setAttribute('d', icons[kind])
    shape.setAttribute('fill', 'none')
    shape.setAttribute('stroke', 'currentColor')
    shape.setAttribute('stroke-linejoin', 'round')
    svg.append(shape)
    icon.append(svg)
  }
  return icon
}
const basename = (path) => path.split(/[\\/]/).pop()
let generation = 0,
  model,
  state,
  files,
  visible = []

async function request(name, input, options) {
  const reply = await orca.plugin.request(name, input, { timeoutMs: 120000, ...options })
  if (reply.error) throw Error(reply.error)
  return reply.value
}

function remember(change) {
  request('treeState', { workspaceId: model.workspaceId, solution: model.solution, ...change }).catch(
    (error) => {
      message.textContent = error.message
    },
  )
}
function node(kind, label, parent, identity, data = {}) {
  const key = (parent?.key || '') + '/' + kind + ':' + encodeURIComponent(identity)
  return { kind, label, parent, key, children: [], ...data }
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
        const folder = node('folder', part, parent, part)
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
function render(focus = tree.contains(document.activeElement)) {
  const root = model.solution && node('solution', basename(model.solution), null, model.solution)
  const projects = model.projects.map((path) => {
    const project = node('project', basename(path).replace(/\.csproj$/i, ''), root, path, { path })
    if (files.get(path)?.items) sourceTree(project, files.get(path).items)
    return project
  })
  if (root) root.children = projects
  visible = []
  function add(row, level) {
    visible.push({ ...row, level })
    if (state.expanded.has(row.key)) row.children.forEach((child) => add(child, level + 1))
  }
  ;(root ? [root] : projects).forEach((row) => add(row, 1))
  const selected = visible.find((row) => row.key === state.selected) || visible[0]
  tree.replaceChildren(
    ...visible.map((row) => {
      const el = document.createElement('div')
      el.setAttribute('role', 'treeitem')
      el.setAttribute('aria-level', row.level)
      el.setAttribute('aria-selected', row === selected)
      el.setAttribute('aria-label', row.label)
      el.tabIndex = row === selected ? 0 : -1
      if (row.kind !== 'file') el.setAttribute('aria-expanded', state.expanded.has(row.key))
      el.style.paddingLeft = 6 + (row.level - 1) * 13 + 'px'
      const arrow = document.createElement('span'),
        icon = iconFor(row.kind),
        label = document.createElement('span')
      arrow.className = 'arrow'
      label.className = 'name'
      label.textContent = row.label
      el.title = row.path || row.label
      el.append(arrow, icon, label)
      el.onfocus = () => {
        if (state.selected !== row.key) remember({ selected: row.key })
        state.selected = row.key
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
            if (row.kind !== 'file' && !state.expanded.has(row.key)) activate(row)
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
async function loadProject(project) {
  if (files.has(project)) return
  const current = generation
  const cache = files
  cache.set(project, {})
  try {
    const items = []
    let page
    do {
      page = await request('projectFiles', { workspaceId: model.workspaceId, project, offset: items.length })
      if (current !== generation) return
      items.push(...page.items)
    } while (items.length < page.total)
    cache.set(project, { items })
    render()
  } catch (error) {
    cache.delete(project)
    if (current === generation) message.textContent = error.message
  }
}
async function activate(row) {
  const current = generation
  if (row.kind === 'file') {
    try {
      await request('openSource', { workspaceId: model.workspaceId, project: row.project, path: row.path })
    } catch (error) {
      if (current === generation) message.textContent = error.message
    }
    return
  }
  if (state.expanded.has(row.key)) state.expanded.delete(row.key)
  else state.expanded.add(row.key)
  remember(state.expanded.has(row.key) ? { expanded: row.key } : { collapsed: row.key })
  render(true)
  await Promise.all(
    visible.filter((r) => r.kind === 'project' && state.expanded.has(r.key)).map((r) => loadProject(r.path)),
  )
}
async function refresh(solution, workspaceId, force = false) {
  const current = ++generation
  const focused = tree.contains(document.activeElement)
  message.textContent = 'Loading…'
  try {
    const input = solution === undefined ? { refresh: force } : { solution, workspaceId }
    const next = await request('solutions', input)
    if (current !== generation) return
    model = next
    files = new Map()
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
      new Option('All projects', ''),
      ...model.solutions.map((s) => new Option(s, s)),
    )
    picker.value = model.solution || ''
    picker.hidden = model.solutions.length <= 1
    message.textContent = model.projects.length ? '' : 'No C# projects'
    render(false)
    await Promise.all(
      visible
        .filter((r) => r.kind === 'project' && state.expanded.has(r.key))
        .map((r) => loadProject(r.path)),
    )
    if (current === generation && focused) render(true)
  } catch (error) {
    if (current !== generation) return
    tree.replaceChildren()
    picker.hidden = true
    message.textContent = error.message
  }
}
document.querySelector('#quick').onclick = () => quickOpen(request)
picker.onchange = () => refresh(picker.value, model.workspaceId)
document.querySelector('#refresh').onclick = () => refresh(undefined, undefined, true)
orca.on('workspace.changed', () => refresh(undefined, undefined, true))
refresh()
