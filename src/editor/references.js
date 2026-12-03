import { StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView, WidgetType } from '@codemirror/view'

export const setCounts = StateEffect.define()
export const countField = StateField.define({
  create: () => Decoration.none,
  update(value, transaction) {
    for (const effect of transaction.effects) if (effect.is(setCounts)) return effect.value
    return transaction.docChanged ? Decoration.none : value
  },
  provide: field => EditorView.decorations.from(field),
})

class References extends WidgetType {
  constructor(row, open) { super(); this.row = row; this.open = open }
  eq(other) {
    return this.row.count === other.row.count && this.row.position.line === other.row.position.line &&
      this.row.position.character === other.row.position.character
  }
  toDOM() {
    const button = document.createElement('button')
    button.className = 'cs-reference-count'
    button.textContent = this.row.count + (this.row.count === 1 ? ' reference' : ' references')
    button.onclick = () => this.open(this.row.position)
    return button
  }
}

export function referenceWidgets(doc, rows, open) {
  return Decoration.set(rows.map(row => Decoration.widget({
    block: true, side: -1, widget: new References(row, open),
  }).range(doc.line(row.position.line + 1).from)), true)
}
