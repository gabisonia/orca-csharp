export function taskOutput(request, section, currentWorkspace) {
  const title = section.querySelector('h2'), output = section.querySelector('pre')
  const problems = section.querySelector('div'), cancel = section.querySelector('button')
  let current = null, sequence = 0
  cancel.onclick = () => {
    if (current) request('cancelTask', { token: current }).catch(error => { output.textContent = error.message })
  }
  return async function start(action, target, extra = {}) {
    const generation = ++sequence, workspaceId = currentWorkspace()
    const label = { restore: 'Restore', build: 'Build saved files', discover: 'Discover tests', test: 'Run tests' }[action]
    section.hidden = false
    title.textContent = label + ' · ' + target
    output.textContent = 'Starting…'
    problems.replaceChildren()
    cancel.hidden = true
    try {
      const { token } = await request('startTask', { workspaceId, target, action, ...extra })
      current = token
      cancel.hidden = false
      for (;;) {
        const result = await request('taskStatus', { token })
        if (sequence !== generation || currentWorkspace() !== workspaceId) return
        title.textContent = label + ' · ' + target + ' · ' + result.state
        output.textContent = result.output
        if (result.state !== 'running') return result
        await new Promise(resolve => setTimeout(resolve, 300))
      }
    } catch (error) { if (sequence === generation) output.textContent = error.message }
    finally { if (sequence === generation) { current = null; cancel.hidden = true } }
  }
}
