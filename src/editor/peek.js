import { StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView, WidgetType } from '@codemirror/view'

const setPeek = StateEffect.define()
export const peekField = StateField.define({
  create: () => Decoration.none,
  update(value, transaction) {
    for (const effect of transaction.effects) if (effect.is(setPeek)) return effect.value
    return transaction.docChanged ? Decoration.none : value
  },
  provide: (field) => EditorView.decorations.from(field),
})

export function closePeek(view) {
  view.dispatch({ effects: setPeek.of(Decoration.none) })
  view.focus()
}

class Peek extends WidgetType {
  constructor(title, results, open) {
    super()
    this.title = title
    this.results = results
    this.open = open
  }
  toDOM(view) {
    const wrap = document.createElement('section')
    wrap.className = 'peek'
    wrap.setAttribute('aria-label', this.title)
    const header = document.createElement('header')
    header.append(this.title)
    const count = document.createElement('span')
    count.textContent = String(this.results.length)
    const close = document.createElement('button')
    close.textContent = '×'
    close.setAttribute('aria-label', 'Close peek')
    close.onclick = () => closePeek(view)
    header.append(count, close)
    const body = document.createElement('div')
    body.className = 'peek-body'
    const source = document.createElement('pre')
    source.className = 'source'
    source.setAttribute('aria-label', 'Source preview')
    const list = document.createElement('div')
    list.className = 'matches'
    list.setAttribute('role', 'listbox')
    list.setAttribute('aria-label', this.title)
    const buttons = []
    const groups = new Map()
    for (const row of this.results) {
      if (!groups.has(row.path)) groups.set(row.path, [])
      groups.get(row.path).push(row)
    }
    function select(row, button) {
      for (const item of buttons) {
        item.setAttribute('aria-selected', item === button)
        item.tabIndex = item === button ? 0 : -1
      }
      source.replaceChildren()
      const first = row.firstLine ?? row.range.start.line
      for (const [i, line] of (row.lines || [row.preview]).entries()) {
        const number = document.createElement('small')
        number.textContent = first + i + 1
        source.append(number)
        if (first + i >= row.range.start.line && first + i <= row.range.end.line) {
          const start = first + i === row.range.start.line ? row.range.start.character : 0
          const end = first + i === row.range.end.line ? row.range.end.character : line.length
          const mark = document.createElement('mark')
          mark.textContent = line.slice(start, end)
          source.append(line.slice(0, start), mark, line.slice(end))
        } else source.append(line)
        source.append('\n')
      }
      const mark = source.querySelector('mark')
      if (mark && source.isConnected) {
        const bounds = source.getBoundingClientRect()
        const text = mark.getBoundingClientRect()
        source.scrollTop += text.top + text.height / 2 - bounds.top - bounds.height / 2
        if (text.right > bounds.right || text.left < bounds.left)
          source.scrollLeft += text.left - bounds.left - 20
      }
    }
    for (const [path, rows] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
      rows.sort(
        (a, b) =>
          a.range.start.line - b.range.start.line || a.range.start.character - b.range.start.character,
      )
      const group = document.createElement('div')
      group.setAttribute('role', 'group')
      group.setAttribute('aria-label', path)
      const title = document.createElement('div')
      title.className = 'group'
      title.textContent = path
      group.append(title)
      for (const row of rows) {
        const button = document.createElement('button')
        button.setAttribute('role', 'option')
        button.textContent = row.range.start.line + 1 + '  ' + row.preview
        button.onfocus = button.onclick = () => select(row, button)
        const open = () => this.open(row)
        button.ondblclick = open
        button.onkeydown = (event) => {
          const index = buttons.indexOf(button)
          switch (event.key) {
            case 'ArrowDown':
              buttons[index + 1]?.focus()
              break
            case 'ArrowUp':
              buttons[index - 1]?.focus()
              break
            case 'Home':
              buttons[0].focus()
              break
            case 'End':
              buttons.at(-1).focus()
              break
            case 'Enter':
              open()
              break
            default:
              return
          }
          event.preventDefault()
          event.stopPropagation()
        }
        buttons.push(button)
        group.append(button)
      }
      list.append(group)
    }
    wrap.onkeydown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        closePeek(view)
      }
    }
    body.append(source, list)
    wrap.append(header, body)
    if (buttons.length) buttons[0].click()
    requestAnimationFrame(() => {
      if (wrap.isConnected) (buttons[0] || close).focus()
    })
    return wrap
  }
}
export function showPeek(view, title, rows, open) {
  const pos = view.state.doc.lineAt(view.state.selection.main.head).to
  const decoration = Decoration.widget({ widget: new Peek(title, rows, open), block: true, side: 1 })
  view.dispatch({
    effects: [setPeek.of(Decoration.set([decoration.range(pos)])), EditorView.scrollIntoView(pos)],
  })
}
