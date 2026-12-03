import { taskOutput } from '../panel/tasks.js'

const projects = document.querySelector('#projects'), tests = document.querySelector('#tests')
const status = document.querySelector('#status'), section = document.querySelector('.task-output')
let workspaceId, generation = 0, names = [], busy = false
async function request(name, input) {
  const reply = await orca.plugin.request(name, input)
  if (reply.error) throw Error(reply.error)
  return reply.value
}
const start = taskOutput(request, section, () => workspaceId)
function reset() {
  generation++
  names = []
  tests.replaceChildren()
  section.hidden = true
  status.textContent = ''
}
function render(results) {
  const outcomes = new Map(results.map(row => [row.name, row]))
  tests.replaceChildren()
  for (const name of new Set([...names, ...outcomes.keys()])) {
    const row = outcomes.get(name), button = document.createElement('button')
    button.textContent = (row?.outcome ? row.outcome + ' · ' : '') + name
    button.title = 'Run ' + name
    button.onclick = () => execute('test', name).catch(e => { status.textContent = e.message })
    tests.append(button)
    if (row?.detail) {
      const detail = document.createElement('pre')
      detail.textContent = row.detail
      tests.append(detail)
    }
  }
}
async function execute(action, test) {
  if (busy) return
  busy = true
  const current = generation
  projects.disabled = true
  document.querySelector('#run').disabled = document.querySelector('#discover').disabled = true
  try {
    await runTests(action, test, current)
  } finally {
    busy = false
    projects.disabled = false
    document.querySelector('#run').disabled = document.querySelector('#discover').disabled = !projects.length
  }
}
async function runTests(action, test, current) {
  render([])
  const result = await start(action, projects.value, test ? { test } : {})
  if (!result || current !== generation) return
  const rows = []
  for (let offset = 0; offset < result.testCount; offset += 10) {
    rows.push(...await request('testRows', { token: result.token, offset }))
    if (current !== generation) return
  }
  if (action === 'discover') names = rows.map(row => row.name)
  status.textContent = rows.length + (action === 'discover' ? ' tests discovered' : ' test results')
  render(rows)
}
async function refresh() {
  const current = generation
  try {
    const data = await request('testProjects', {})
    if (generation !== current) return
    if (busy && workspaceId === data.workspaceId) return
    const previous = workspaceId === data.workspaceId ? projects.value : null
    reset()
    workspaceId = data.workspaceId
    projects.replaceChildren(...data.projects.map(p => new Option(p, p)))
    if (previous && data.projects.includes(previous)) projects.value = previous
    for (const id of ['discover', 'run']) document.getElementById(id).disabled = !projects.length
    if (!projects.length) status.textContent = 'No C# projects in this workspace.'
  } catch (e) { status.textContent = e.message }
}
projects.onchange = reset
document.querySelector('#discover').onclick = () => execute('discover').catch(e => { status.textContent = e.message })
document.querySelector('#run').onclick = () => execute('test').catch(e => { status.textContent = e.message })
orca.on('workspace.changed', refresh)
refresh()
