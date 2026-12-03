import { StateField, StateEffect, RangeSet } from '@codemirror/state'
import { gutter, GutterMarker } from '@codemirror/view'

export const setTests = StateEffect.define()
class TestMarker extends GutterMarker {
  constructor(row) { super(); this.row = row }
  toDOM() {
    const el = document.createElement('span')
    el.textContent = '▷'
    el.title = 'Run or debug ' + this.row.name
    return el
  }
}
const markers = StateField.define({
  create: () => RangeSet.empty,
  update(value, tr) {
    for (const effect of tr.effects) if (effect.is(setTests)) return RangeSet.of(effect.value.map(row =>
      new TestMarker(row).range(tr.state.doc.line(row.line + 1).from)), true)
    return tr.docChanged ? RangeSet.empty : value
  },
})
export function testGutter(choose) {
  return [markers, gutter({ class: 'cs-tests', markers: view => view.state.field(markers),
    domEventHandlers: { mousedown(view, line) {
      view.state.field(markers).between(line.from, line.to, (_, __, marker) => choose(marker.row))
      return true
    } },
  })]
}
