import { highlightTree } from '@lezer/highlight'
import { csharpLanguage } from '@codincod/codemirror-lang-csharp'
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

export function closePeek(view, focus = true) {
  view.dispatch({ effects: setPeek.of(Decoration.none) })
  if (focus) view.focus()
}

class Peek extends WidgetType {
  constructor(title, results, preview, colors, symbol, open) {
    super()
    this.title = title
    this.results = results
    this.open = open
    this.preview = preview
    this.colors = colors
    this.symbol = symbol
  }
  destroy() {
    this.request?.abort()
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
    const select = async (row, button) => {
      this.request?.abort()
      const request = (this.request = new AbortController())
      for (const item of buttons) {
        item.setAttribute('aria-selected', item === button)
        item.tabIndex = item === button ? 0 : -1
      }
      source.replaceChildren()
      try {
        const snippet = await this.preview(row, request.signal)
        if (request.signal.aborted || !snippet) return
        renderPreview(source, snippet, row.range, this.colors)
        const mark = source.querySelector('mark')
        if (mark && source.isConnected) {
          const bounds = source.getBoundingClientRect()
          const text = mark.getBoundingClientRect()
          source.scrollTop += text.top + text.height / 2 - bounds.top - bounds.height / 2
          if (text.right > bounds.right || text.left < bounds.left)
            source.scrollLeft += text.left - bounds.left - 20
        }
      } catch (error) {
        if (!request.signal.aborted) source.textContent = error.message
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
      const parts = path.split(/[\\/]/)
      title.textContent = parts.pop()
      title.title = path
      const dir = document.createElement('small')
      dir.textContent = parts.join('/')
      title.append(dir)
      group.append(title)
      for (const row of rows) {
        const button = document.createElement('button')
        button.setAttribute('role', 'option')
        const line = row.range.start.line + 1,
          col = row.range.start.character + 1
        const caption = document.createElement('span')
        caption.textContent = row.label || this.symbol || 'Location'
        const coords = document.createElement('small')
        coords.textContent = line + ':' + col
        button.append(caption, coords)
        button.title = path + ' · ' + coords.textContent
        button.onfocus = () => select(row, button)
        const open = () => this.open(row)
        button.onclick = open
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
    requestAnimationFrame(() => {
      if (wrap.isConnected) (buttons[0] || close).focus()
    })
    return wrap
  }
}
function renderPreview(source, { firstLine, lines, offsets }, range, colors) {
  const code = lines.join('\n'),
    spans = []
  highlightTree(csharpLanguage.parser.parse(code), colors, (from, to, style) =>
    spans.push({ from, to, style }),
  )
  let pos = 0,
    index = 0
  for (const [i, line] of lines.entries()) {
    const number = document.createElement('small')
    number.textContent = firstLine + i + 1
    source.append(number)
    const lineNumber = firstLine + i,
      end = pos + line.length
    const marked = lineNumber >= range.start.line && lineNumber <= range.end.line
    const startMark = marked
      ? pos + (lineNumber === range.start.line ? Math.max(0, range.start.character - offsets[i]) : 0)
      : end
    const endMark = marked
      ? Math.min(
          end,
          pos + (lineNumber === range.end.line ? Math.max(0, range.end.character - offsets[i]) : line.length),
        )
      : end
    const mark = document.createElement('mark')
    while (pos < end) {
      while (spans[index]?.to <= pos) index++
      const span = spans[index]
      const styled = span && span.from <= pos
      let stop = Math.min(end, (styled ? span.to : span?.from) ?? end)
      if (pos < startMark) stop = Math.min(stop, startMark)
      else if (pos < endMark) stop = Math.min(stop, endMark)
      const parent = pos >= startMark && pos < endMark ? mark : source
      if (parent === mark && !mark.parentNode) source.append(mark)
      const text = code.slice(pos, stop)
      if (styled) {
        const token = document.createElement('span')
        token.className = span.style
        token.textContent = text
        parent.append(token)
      } else parent.append(text)
      pos = stop
    }
    source.append('\n')
    pos++
  }
}
export function showPeek(view, title, rows, preview, colors, symbol, open) {
  const pos = view.state.doc.lineAt(view.state.selection.main.head).to
  const decoration = Decoration.widget({
    widget: new Peek(title, rows, preview, colors, symbol, open),
    block: true,
    side: 1,
  })
  view.dispatch({
    effects: [setPeek.of(Decoration.set([decoration.range(pos)])), EditorView.scrollIntoView(pos)],
  })
}
