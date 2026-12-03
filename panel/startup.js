export function startupProjects(request, startTask, model) {
  const remembered = new Map()
  return async function start(selected) {
    const { workspaceId } = model()
    const key = 'csharp.startup.' + workspaceId
    let previous = remembered.get(key)
    try { previous ??= JSON.parse(localStorage.getItem(key)) } catch {}
    if (!selected && previous && model().projects.includes(previous.target))
      return startTask('run', previous.target, { profile: previous.profile })
    const dialog = document.querySelector('#startup-dialog'), projects = document.querySelector('#startup-project')
    const profiles = document.querySelector('#launch-profile'), form = dialog.querySelector('form')
    const submit = form.querySelector('[type=submit]'), status = form.querySelector('[role=status]')
    projects.replaceChildren(...model().projects.map(path => new Option(path, path)))
    if (selected) projects.value = selected
    document.querySelector('#cancel-startup').onclick = () => dialog.close()
    let generation = 0
    async function refresh() {
      const current = ++generation
      submit.disabled = true
      status.textContent = 'Reading launch profiles…'
      profiles.replaceChildren(new Option('No launch profile', ''))
      try {
        const rows = await request('launchProfiles', { workspaceId, target: projects.value })
        if (generation !== current || !dialog.open) return
        for (const profile of rows) profiles.add(new Option(profile, profile))
        profiles.value = previous?.target === projects.value && rows.includes(previous.profile) ? previous.profile : rows[0] || ''
        status.textContent = ''
        submit.disabled = false
      } catch (error) { if (current === generation) status.textContent = error.message }
    }
    projects.onchange = refresh
    form.onsubmit = event => {
      event.preventDefault()
      if (submit.disabled || model().workspaceId !== workspaceId) return
      const selection = { target: projects.value, profile: profiles.value }
      remembered.set(key, selection)
      try { localStorage.setItem(key, JSON.stringify(selection)) } catch {}
      dialog.close()
      startTask('run', selection.target, { profile: selection.profile })
    }
    dialog.showModal()
    await refresh()
  }
}
