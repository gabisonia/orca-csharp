import { StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView } from '@codemirror/view'

export const setSemantic = StateEffect.define()
export const semanticField = StateField.define({
  create: () => Decoration.none,
  update(value, transaction) {
    for (const effect of transaction.effects) if (effect.is(setSemantic)) return effect.value
    if (!transaction.docChanged) return value
    const { changes } = transaction
    return value.update({ filter: (from, to) => !changes.touchesRange(from, to) }).map(changes)
  },
  provide: field => EditorView.decorations.from(field),
})
const kinds = new Set(['namespace', 'class', 'enum', 'interface', 'struct', 'typeParameter', 'method', 'property', 'field', 'parameter'])
export function semanticMarks(doc, { data, legend }) {
  const ranges = []
  let line = 1, column = 0
  for (let i = 0; i + 4 < data.length; i += 5) {
    line += data[i]
    column = (data[i] ? 0 : column) + data[i + 1]
    const kind = legend[data[i + 3]]
    if (!kinds.has(kind) || line < 1 || line > doc.lines) continue
    const row = doc.line(line), end = column + data[i + 2]
    if (column < 0 || column >= end || end > row.length) continue
    ranges.push(Decoration.mark({ class: 'cs-sem-' + kind }).range(row.from + column, row.from + end))
  }
  return Decoration.set(ranges, true)
}
