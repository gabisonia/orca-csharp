const results = document.querySelector('#results'), status = document.querySelector('#status')
let generation = 0, timer
const levels = ['Info', 'Error', 'Warning', 'Info', 'Hint']
async function request(name, input) {
  const reply = await orca.plugin.request(name, input)
  if (reply.error) throw Error(reply.error)
  return reply.value
}
async function refresh() {
  const current = ++generation
  try {
    let offset = 0, report
    const groups = new Map()
    do {
      report = await request('problems', { offset, workspaceId: report?.workspaceId || null })
      if (current !== generation) return
      for (const problem of report.items) {
        const key = problem.path
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push(problem)
      }
      offset += report.items.length
    } while (report.more)
    results.replaceChildren()
    for (const [file, items] of groups) {
      const heading = document.createElement('h2')
      heading.textContent = file
      results.append(heading)
      let severity
      for (const p of items) {
        if (p.severity !== severity) {
          severity = p.severity
          const group = document.createElement('h3')
          group.textContent = levels[severity] || 'Info'
          results.append(group)
        }
        const entry = document.createElement('button')
        entry.textContent = (p.line + 1) + ' · ' + p.message
        entry.onclick = () => request('openProblem', { workspaceId: report.workspaceId, id: p.id, index: p.index, report: p.report, revision: p.revision })
          .catch(e => { status.textContent = e.message })
        results.append(entry)
      }
    }
    status.textContent = offset ? '' : 'No problems in open C# files.'
  } catch (e) { if (current === generation) { results.replaceChildren(); status.textContent = e.message } }
}
function schedule() { generation++; clearTimeout(timer); timer = setTimeout(refresh, 60) }
orca.plugin.on('problemsChanged', schedule)
orca.on('workspace.changed', schedule)
window.addEventListener('pagehide', () => request('close', {}).catch(() => {}), { once: true })
refresh()
