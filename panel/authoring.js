export async function addDialog(request, context, refresh) {
  const field = id => document.getElementById(id)
  const dialog = field('add-dialog'), kind = field('add-kind'), choices = field('add-template')
  const name = field('add-name'), submit = field('confirm-add'), status = field('add-status')
  const form = dialog.querySelector('form')
  field('add-title').textContent = context.project ? 'Add C# file' : 'Add project'
  field('cancel-add').onclick = () => dialog.close()
  name.value = ''
  status.textContent = 'Loading…'
  submit.disabled = true
  kind.replaceChildren()
  choices.replaceChildren()
  dialog.showModal()
  let cancelled = false
  dialog.onclose = () => { cancelled = true }
  let options
  try { options = await request('authoringOptions', context) }
  catch (error) { if (!cancelled) status.textContent = error.message; return }
  if (cancelled || !dialog.open) return
  const modes = context.project ? [['New file', 'file']] : [['New project', 'project'], ['Existing project', 'existing']]
  kind.replaceChildren(...modes.map(([label, value]) => new Option(label, value)))
  function populate() {
    const existing = kind.value === 'existing'
    const items = existing ? options.existing : context.project ? options.fileTypes : options.templates
    field('template-label').textContent = existing ? 'Workspace project' : 'Template'
    choices.replaceChildren(...items.map(item => typeof item === 'string' ? new Option(item, item) : new Option(item.label, item.value)))
    field('name-label').hidden = existing
    name.disabled = existing
    submit.disabled = !items.length
    status.textContent = items.length ? '' : 'No matching projects or templates.'
  }
  kind.onchange = populate
  populate()
  form.onsubmit = async event => {
    event.preventDefault()
    if (submit.disabled) return
    submit.disabled = true
    field('cancel-add').disabled = true
    dialog.oncancel = event => event.preventDefault()
    status.textContent = 'Adding…'
    try {
      const result = await request('addItem', { ...context, name: name.value.trim(),
        ...(kind.value === 'existing' ? { existing: choices.value } : { template: choices.value }) })
      dialog.close()
      await refresh(result)
    } catch (error) { status.textContent = error.message }
    finally { submit.disabled = false; field('cancel-add').disabled = false; dialog.oncancel = null }
  }
}
