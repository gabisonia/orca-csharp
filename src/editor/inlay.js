import { StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView, WidgetType } from '@codemirror/view'

export const setHints = StateEffect.define()
export const hintField = StateField.define({
  create: () => Decoration.none,
  update(value, transaction) {
    for (const effect of transaction.effects) if (effect.is(setHints)) return effect.value
    return transaction.docChanged ? Decoration.none : value
  },
  provide: field => EditorView.decorations.from(field),
})

class Hint extends WidgetType {
  constructor(label) { super(); this.label = label }
  eq(other) { return this.label === other.label }
  toDOM() {
    const span = document.createElement('span')
    span.className = 'cs-inlay'
    span.textContent = this.label
    return span
  }
}

export function hintWidgets(rows, enabled, position) {
  return Decoration.set(rows.filter(row => enabled.has(row.kind)).map(row => {
    const text = typeof row.label === 'string' ? row.label : row.label.map(part => part.value).join('')
    return Decoration.widget({ widget: new Hint(text), side: row.kind === 1 ? 1 : -1 }).range(position(row.position))
  }), true)
}
