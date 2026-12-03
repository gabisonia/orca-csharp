import { RangeSet, StateEffect, StateField } from '@codemirror/state'
import { gutter, GutterMarker } from '@codemirror/view'

export const setCoverage = StateEffect.define()
class Hit extends GutterMarker {
  constructor(covered) { super(); this.covered = covered }
  toDOM() {
    const span = document.createElement('span')
    span.className = this.covered ? 'cs-covered' : 'cs-uncovered'
    span.textContent = this.covered ? '✓' : '×'
    span.title = span.ariaLabel = this.covered ? 'Covered line' : 'Uncovered line'
    return span
  }
}
const hits = [new Hit(false), new Hit(true)]
const field = StateField.define({
  create: () => RangeSet.empty,
  update(value, tr) {
    for (const effect of tr.effects) if (effect.is(setCoverage)) return RangeSet.of(effect.value.flatMap(([line, covered]) =>
      line > 0 && line <= tr.state.doc.lines ? [hits[Number(covered)].range(tr.state.doc.line(line).from)] : []), true)
    return tr.docChanged ? RangeSet.empty : value
  },
})
export const coverageGutter = [field, gutter({ class: 'cs-coverage', markers: view => view.state.field(field) })]
