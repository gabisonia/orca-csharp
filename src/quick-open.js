const kinds = {
  5: ['C', 'Class'],
  6: ['ƒ', 'Method'],
  7: ['P', 'Property'],
  8: ['F', 'Field'],
  9: ['ƒ', 'Constructor'],
  10: ['E', 'Enum'],
  11: ['I', 'Interface'],
  14: ['K', 'Constant'],
  22: ['S', 'Struct'],
  23: ['S', 'Struct'],
  24: ['E', 'Event'],
}

export function quickOpen(request) {
  if (document.querySelector('.quick-open')) return
  const dialog = document.createElement('dialog')
  dialog.className = 'quick-open'
  dialog.setAttribute('aria-label', 'Quick Open')
  dialog.innerHTML = `<div class="quick-field"><i class="search-icon" aria-hidden="true"></i>
    <input role="combobox" aria-label="Search files or symbols" autocomplete="off" spellcheck="false"
      aria-expanded="true" aria-controls="quick-results" placeholder="Search files or type # for symbols…">
    <button aria-label="Close Quick Open" title="Close">×</button></div>
    <div class="quick-scope" role="status"></div><div id="quick-results" role="listbox" aria-label="Results"></div>`
  const more = document.createElement('button')
  more.textContent = 'Show more results'
  more.hidden = true
  dialog.append(more)
  document.body.append(dialog)
  const input = dialog.querySelector('input'),
    list = dialog.querySelector('[role=listbox]')
  const scope = dialog.querySelector('[role=status]')
  const ready = request('startSearch', {})
  let current,
    timer,
    rows = [],
    selected = -1,
    opening = false
  function select(index, scroll) {
    list.children[selected]?.setAttribute('aria-selected', 'false')
    selected = index
    const row = list.children[index]
    if (!row) return input.removeAttribute('aria-activedescendant')
    row.setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', row.id)
    if (scroll) row.scrollIntoView({ block: 'nearest' })
  }
  async function open(index) {
    if (opening || !rows[index]) return
    const row = rows[index]
    opening = true
    try {
      const session = await ready
      await request('openSearch', { token: session.token, path: row.path, range: row.range ?? null })
      dialog.close()
    } catch (error) {
      scope.textContent = error.message
    } finally {
      opening = false
    }
  }
  async function search(query, controller, offset = 0) {
    try {
      const session = await ready
      if (controller.signal.aborted) return
      const symbols = query.startsWith('#')
      const context = symbols ? session.target : session.workspace
      const label = (symbols ? 'Symbols' : 'Files') + ' · ' + (context || 'Open a C# project file')
      scope.textContent = label
      if (symbols && !query.slice(1).trim()) return
      const result = await request('search', { token: session.token, query, offset }, { signal: controller.signal })
      if (controller.signal.aborted) return
      if (symbols && result.target) scope.textContent = 'Symbols · ' + result.target
      if (symbols && !result.target) return
      rows = offset ? rows.concat(result.rows) : result.rows
      more.hidden = !result.more
      more.disabled = false
      if (!rows.length) scope.textContent += ' · No matches'
      const fragment = document.createDocumentFragment()
      for (const [i, row] of result.rows.entries()) {
        const index = offset + i
        const option = document.createElement('div')
        option.id = 'quick-option-' + index
        option.setAttribute('role', 'option')
        const glyph = document.createElement('span'),
          name = document.createElement('span')
        const detail = document.createElement('small')
        const kind = row.kind
          ? kinds[row.kind] || ['◇', 'Symbol']
          : /\.csx?$/i.test(row.name)
            ? ['C#', 'C# file']
            : ['▤', 'File']
        glyph.className = 'quick-icon' + (row.kind ? ' symbol' : '')
        glyph.textContent = kind[0]
        glyph.title = kind[1]
        name.textContent = row.name
        detail.textContent = symbols
          ? [row.detail, row.path].filter(Boolean).join(' · ')
          : row.detail === '.'
            ? ''
            : row.detail
        option.title = [kind[1], row.name, detail.textContent].filter(Boolean).join(' · ')
        option.append(glyph, name, detail)
        option.onpointermove = () => select(index, false)
        option.onmousedown = (e) => e.preventDefault()
        option.onclick = () => open(index)
        fragment.append(option)
      }
      if (offset) list.append(fragment)
      else list.replaceChildren(fragment)
      select(rows.length ? offset : -1, Boolean(offset))
      if (offset) input.focus()
    } catch (error) {
      if (!controller.signal.aborted) { more.disabled = false; scope.textContent = error.message }
    }
  }
  function update() {
    current?.abort()
    clearTimeout(timer)
    current = new AbortController()
    rows = []
    more.hidden = true
    list.replaceChildren()
    select(-1)
    const query = input.value
    if (query.startsWith('#')) timer = setTimeout(search, 65, query, current)
    else search(query, current)
  }
  more.onclick = () => {
    more.disabled = true
    search(input.value, current, rows.length)
  }
  input.oninput = update
  input.onkeydown = (event) => {
    if (event.key === 'Enter') open(selected)
    else if (event.key === 'ArrowDown') select(Math.min(rows.length - 1, selected + 1), true)
    else if (event.key === 'ArrowUp') select(Math.max(0, selected - 1), true)
    else return
    event.preventDefault()
  }
  dialog.querySelector('button').onclick = () => dialog.close()
  function finish() {
    window.removeEventListener('pagehide', finish)
    clearTimeout(timer)
    current?.abort()
    dialog.remove()
    ready.then(({ token }) => request('endSearch', { token })).catch(() => {})
  }
  dialog.onclose = finish
  window.addEventListener('pagehide', finish, { once: true })
  dialog.showModal()
  input.focus()
  update()
}
