export function taskOutput(request, section, currentWorkspace) {
  const title = section.querySelector('h2'), output = section.querySelector('pre')
  const problems = section.querySelector('div'), cancel = section.querySelector('button')
  let current = null, sequence = 0
  cancel.onclick = () => {
    if (current?.token) request('cancelTask', { token: current.token }).catch(error => { output.textContent = error.message })
  }
  return async function start(action, target, extra = {}) {
    if (current?.workspaceId === currentWorkspace()) return
    const generation = ++sequence, workspaceId = currentWorkspace()
    current = { workspaceId }
    const label = { restore: 'Restore', build: 'Build saved files', clean: 'Clean', rebuild: 'Rebuild', watch: 'Watch', run: 'Run', discover: 'Discover tests', test: 'Run tests', debugTest: 'Debug test', coverage: 'Run with coverage' }[action]
    section.hidden = false
    title.textContent = label + ' · ' + target
    output.textContent = 'Starting…'
    problems.replaceChildren()
    cancel.textContent = action === 'run' || action === 'watch' ? 'Stop' : 'Cancel'
    cancel.hidden = true
    try {
      const { token } = await request('startTask', { workspaceId, target, action, ...extra })
      if (generation !== sequence) return
      current.token = token
      cancel.hidden = false
      for (;;) {
        const result = await request('taskStatus', { token })
        if (sequence !== generation || currentWorkspace() !== workspaceId) return
        title.textContent = label + ' · ' + target + ' · ' + result.state
        output.textContent = result.output
        if (result.state !== 'running') {
          for (let offset = 0; offset < result.errorCount; offset += 40) {
            const labels = await request('taskErrors', { token, offset })
            if (sequence !== generation || currentWorkspace() !== workspaceId) return
            labels.forEach((label, i) => {
              const button = document.createElement('button')
              button.textContent = label
              button.onclick = () => request('openBuildError', { token, index: offset + i })
                .catch(e => { output.textContent = e.message })
              problems.append(button)
            })
          }
          return { ...result, token }
        }
        await new Promise(resolve => setTimeout(resolve, 300))
      }
    } catch (error) { if (sequence === generation) output.textContent = error.message }
    finally { if (sequence === generation) { current = null; cancel.hidden = true } }
  }
}
