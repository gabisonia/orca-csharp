export async function managePackages(request, context, changed) {
  const dialog = document.querySelector('#package-dialog')
  const query = dialog.querySelector('input'), list = dialog.querySelector('#package-list')
  const versions = dialog.querySelector('#package-version'), status = dialog.querySelector('[role=status]')
  const add = dialog.querySelector('#package-add'), remove = dialog.querySelector('#package-remove')
  const installed = dialog.querySelector('#installed-packages'), close = dialog.querySelector('#package-close')
  const search = dialog.querySelector('form')
  let sequence = 0, busy = false
  query.value = ''
  list.replaceChildren(); versions.replaceChildren(); installed.replaceChildren()
  status.textContent = ''
  add.disabled = remove.disabled = true
  close.onclick = () => dialog.close()
  dialog.oncancel = event => { if (busy) event.preventDefault() }
  dialog.onclose = () => { sequence++ }
  dialog.showModal()
  async function installedList() {
    const rows = await request('installedPackages', context)
    if (!dialog.open) return
    installed.replaceChildren(...rows.map(id => new Option(id, id)))
    remove.disabled = !rows.length
  }
  async function searchFeed(exact) {
    const current = ++sequence
    const term = exact ? list.value : query.value.trim()
    add.disabled = true
    versions.replaceChildren()
    if (!exact) list.replaceChildren()
    if (!term) return
    status.textContent = 'Searching configured package sources…'
    try {
      const { rows, warnings } = await request('packageSearch', { ...context, query: term, exact })
      if (current !== sequence) return
      status.textContent = warnings.join('\n') || (rows.length ? '' : 'No packages found.')
      if (exact) {
        versions.replaceChildren(...rows.map(row => new Option(row.version, row.version)))
        add.disabled = !rows.length
      } else {
        list.replaceChildren(...rows.map(row => new Option(row.id, row.id)))
        if (rows.length) await searchFeed(true)
      }
    } catch (error) { if (current === sequence) status.textContent = error.message }
  }
  search.onsubmit = event => { event.preventDefault(); if (!busy) void searchFeed(false) }
  list.onchange = () => searchFeed(true)
  async function change(action) {
    if (busy) return
    busy = true
    sequence++
    dialog.querySelector('fieldset').disabled = close.disabled = true
    status.textContent = 'Updating project and restoring dependencies…'
    try {
      const result = await request('changePackage', { ...context, action, id: action === 'remove' ? installed.value : list.value, version: versions.value })
      status.textContent = result.message
      await installedList()
      await changed()
    } catch (error) { status.textContent = error.message }
    finally { busy = false; dialog.querySelector('fieldset').disabled = close.disabled = false }
  }
  add.onclick = () => change('add')
  remove.onclick = () => change('remove')
  try { await installedList() } catch (error) { status.textContent = error.message }
}
