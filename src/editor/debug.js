import { RangeSet, StateEffect, StateField } from '@codemirror/state'
import { gutter, GutterMarker } from '@codemirror/view'

const update = StateEffect.define()
class Breakpoint extends GutterMarker {
  constructor(mark) { super(); this.mark = mark }
  toDOM() {
    const icon = document.createElement('span')
    icon.textContent = this.mark.verified ? '●' : '○'
    icon.title = this.mark.verified ? 'Bound breakpoint' : this.mark.message || 'Breakpoint pending. Check the source and build configuration.'
    return icon
  }
}
const markers = StateField.define({
  create: () => RangeSet.empty,
  update(value, transaction) {
    for (const effect of transaction.effects) if (effect.is(update)) return effect.value
    return value.map(transaction.changes)
  },
})
export function debugGutter(toggle) {
  return [markers, gutter({ class: 'cs-breakpoints', markers: view => view.state.field(markers),
    initialSpacer: () => new Breakpoint({}), renderEmptyElements: true,
    domEventHandlers: { mousedown(view, line) { toggle(view.state.doc.lineAt(line.from).number); return true } },
  })]
}
export function renderDebugger(view, model, command) {
  if (!model) return
  const doc = view.state.doc
  view.dispatch({ effects: update.of(RangeSet.of(model.breaks.filter(b => b.line > 0 && b.line <= doc.lines)
    .map(b => new Breakpoint(b).range(doc.line(b.line).from)), true)) })
  const box = document.querySelector('#debugger')
  box.hidden = model.phase === 'idle'
  if (box.hidden) return
  box.querySelector('[role=status]').textContent = model.phase + (model.message ? ' · ' + model.message : '')
  const frames = box.querySelector('select')
  frames.replaceChildren(...model.frames.map(f => new Option(f.name + ' · ' + f.line, f.id)))
  if (model.frame != null) frames.value = String(model.frame)
  frames.hidden = !model.frames.length
  frames.onchange = () => command('frame', Number(frames.value))
  const variables = box.querySelector('.locals')
  variables.textContent = model.variables.map(v => v.name + ' = ' + v.value).join('\n')
  box.querySelector('.debug-output').textContent = model.output
  for (const button of box.querySelectorAll('button[data-command]')) {
    const action = button.dataset.command
    button.disabled = ['stop', 'restart'].includes(action) ? model.phase === 'ended' && action === 'stop' : model.phase !== 'paused'
    if (action === 'apply') {
      button.hidden = !model.hotReload
      button.disabled = model.phase !== 'running' || model.applying
    }
    button.onclick = () => command(action)
  }
  box.querySelector('[data-close]').onclick = () => { box.hidden = true }
}
