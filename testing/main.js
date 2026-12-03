import { taskOutput } from '../panel/tasks.js'

const projects = document.querySelector('#projects'), tests = document.querySelector('#tests')
const status = document.querySelector('#status'), section = document.querySelector('.task-output')
const results = new Map()
let workspaceId, generation = 0, busy = false
async function request(name, input = {}) {
  const reply = await orca.plugin.request(name, input, { timeoutMs: 120000 })
  if (reply.error) throw Error(reply.error)
  return reply.value
}
const start = taskOutput(request, section, () => workspaceId)
function group(label, parent) {
  const detail = document.createElement('details'), summary = document.createElement('summary')
  summary.textContent = label
  detail.open = true
  detail.append(summary)
  parent.append(detail)
  return detail
}
function button(parent, label, action) {
  const el = document.createElement('button')
  el.textContent = label
  el.onclick = () => action().catch(error => { status.textContent = error.message })
  parent.append(el)
  return el
}
function render() {
  tests.replaceChildren()
  for (const [project, rows] of results) {
    const node = group(project, tests), classes = new Map()
    for (const row of rows.values()) {
      const qualified = row.name.split('(')[0], owner = qualified.slice(0, qualified.lastIndexOf('.')) || 'Tests'
      if (!classes.has(owner)) classes.set(owner, group(owner, node))
      const parent = classes.get(owner)
      button(parent, (row.outcome ? row.outcome + ' · ' : '') + row.name, () => execute('test', project, row.name))
      button(parent, 'Debug', () => execute('debugTest', project, row.name)).title = 'Debug ' + row.name
      if (row.detail) {
        const detail = document.createElement('pre')
        detail.textContent = row.detail
        parent.append(detail)
        if (/ in [^\n]+:line \d+/.test(row.detail)) button(parent, 'Open failure location', () => request('openTestFailure', { workspaceId, project, name: row.name }))
      }
    }
  }
}
function controls() {
  projects.disabled = busy
  for (const id of ['discover', 'discover-workspace', 'run']) document.getElementById(id).disabled = busy || !projects.length
}
async function run(action, project, name, current) {
  const result = await start(action, project, name ? { test: name } : {})
  if (!result || current !== generation) return
  const rows = action === 'discover' ? new Map() : results.get(project) || new Map()
  for (let offset = 0; offset < result.testCount; offset += 10) {
    for (const row of await request('testRows', { token: result.token, offset })) rows.set(row.name, row)
    if (current !== generation) return
  }
  results.set(project, rows)
  render()
  status.textContent = result.testCount + (action === 'discover' ? ' tests discovered' : ' test results')
  return result
}
async function execute(action, project = projects.value, name) {
  if (busy) return
  busy = true
  controls()
  const current = generation
  try {
    if (action !== 'workspace') return await run(action, project, name, current)
    const inventory = await request('workspaceTestProjects')
    if (workspaceId !== inventory.workspaceId || current !== generation) return
    results.clear()
    render()
    for (const target of inventory.projects) {
      const result = await run('discover', target, null, current)
      if (!result || result.state === 'cancelled' || current !== generation) return
    }
    status.textContent = [...results.values()].reduce((sum, rows) => sum + rows.size, 0) + ' tests in ' + results.size + ' projects'
  } finally { busy = false; controls() }
}
async function refresh() {
  try {
    const current = ++generation
    const data = await request('testProjects')
    if (current !== generation) return
    if (workspaceId !== data.workspaceId) { results.clear(); render(); section.hidden = true }
    const previous = projects.value
    workspaceId = data.workspaceId
    projects.replaceChildren(...data.projects.map(p => new Option(p, p)))
    if (data.projects.includes(previous)) projects.value = previous
    controls()
    if (!projects.length) status.textContent = 'No C# projects in this workspace.'
  } catch (error) { status.textContent = error.message }
}
for (const [id, action] of [['discover', 'discover'], ['discover-workspace', 'workspace'], ['run', 'test']])
  document.getElementById(id).onclick = () => execute(action).catch(error => { status.textContent = error.message })
orca.on('workspace.changed', refresh)
refresh()
