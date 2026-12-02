import { StateEffect, StateField } from '@codemirror/state'
import { showTooltip } from '@codemirror/view'

export const setSignature = StateEffect.define()
export const signatureField = StateField.define({
  create: () => null,
  update(value, transaction) {
    for (const effect of transaction.effects) if (effect.is(setSignature)) return effect.value
    return transaction.docChanged || transaction.selection ? null : value
  },
  provide: (field) => showTooltip.from(field),
})
export function signatureTip(pos, result) {
  const sig = result?.signatures?.[result.activeSignature || 0]
  if (!sig) return null
  return {
    pos,
    above: true,
    create() {
      const dom = document.createElement('div')
      dom.className = 'signature'
      const active = sig.activeParameter ?? result.activeParameter ?? 0
      let end = sig.label.indexOf('(') + 1
      let range
      for (const parameter of (sig.parameters || []).slice(0, active + 1)) {
        if (Array.isArray(parameter.label)) range = parameter.label
        else {
          const start = sig.label.indexOf(parameter.label, end)
          range = start < 0 ? null : [start, start + parameter.label.length]
        }
        if (range) end = range[1]
      }
      if (range && sig.parameters[active]) {
        const strong = document.createElement('strong')
        strong.textContent = sig.label.slice(...range)
        dom.append(sig.label.slice(0, range[0]), strong, sig.label.slice(range[1]))
      } else dom.textContent = sig.label
      const doc = sig.parameters?.[active]?.documentation || sig.documentation
      if (doc) dom.append('\n' + (doc.value ?? doc))
      return { dom, resize: false }
    },
  }
}
