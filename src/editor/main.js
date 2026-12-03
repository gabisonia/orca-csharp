import { basicSetup } from 'codemirror'
import { highlightSelectionMatches } from '@codemirror/search'
import { EditorState, Compartment, Prec, Transaction } from '@codemirror/state'
import { Decoration, EditorView, keymap, hoverTooltip, hasHoverTooltips, closeHoverTooltips } from '@codemirror/view'
import { toggleLineComment, toggleBlockComment } from '@codemirror/commands'
import { autocompletion, completionKeymap, startCompletion, snippet } from '@codemirror/autocomplete'
import { diagnosticCount, setDiagnostics, setDiagnosticsEffect } from '@codemirror/lint'
import { HighlightStyle, syntaxHighlighting, syntaxTree, indentUnit } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { csharpLanguage } from '@codincod/codemirror-lang-csharp'

import { semanticField, setSemantic, semanticMarks } from './semantic.js'
import { hintField, setHints, hintWidgets } from './inlay.js'
import { coverageGutter, setCoverage } from './coverage.js'
import { testGutter, setTests } from './tests.js'
import { debugGutter, renderDebugger } from './debug.js'
import { countField, setCounts, referenceWidgets } from './references.js'
import { quickOpen } from '../quick-open.js'
import { fileHint } from '../file-hint.mjs'
import { peekField, showPeek, closePeek } from './peek.js'
import { setSignature, signatureField, signatureTip } from './signature.js'

const $ = (id) => document.getElementById(id)
const status = (message) => {
  $('status').title = $('status').textContent = message
  if ($('picker').open) $('picker-message').textContent = message
}
const showError = (error) => {
  const message = error.message || String(error)
  if (message.includes('dotnet tool restore')) {
    $('recover').hidden = false
    status($('picker').open ? message + ' Close this dialog and select Restore Roslyn.' : message)
  } else status(message)
}
const run =
  (fn) =>
  (...args) =>
    Promise.resolve()
      .then(() => fn(...args))
      .catch(showError)
const editorInstance = [...crypto.getRandomValues(new Uint32Array(4))].join('-')
function onEditorEvent(name, handler) {
  orca.plugin.on(name, data => {
    if (!data?.editorInstance || data.editorInstance === editorInstance) return handler(data)
  })
}
async function call(name, input = {}, options) {
  const reply = await orca.plugin.request(name, { ...input, editorInstance }, { timeoutMs: 120000, ...options })
  if (reply.error) throw Object.assign(Error(reply.error), { code: reply.code })
  return reply.value
}
const at = (doc, pos) => {
  const line = doc.lineAt(pos)
  return { line: line.number - 1, character: pos - line.from }
}
const offset = (doc, pos) => {
  const line = doc.line(Math.min(doc.lines, Math.max(1, pos.line + 1)))
  return line.from + Math.min(line.length, Math.max(0, pos.character))
}
const content = (value) =>
  (typeof value === 'string' ? value : value?.value || '').replace(/^```[^\n]*\n|^```\s*$/gm, '').trim()
let view,
  session,
  diskHint,
  bound,
  revision = 0,
  sent = -1,
  syncing,
  diagTimer,
  diagnosticVersion = 0,
  sigTimer,
  replacing = false,
  lease,
  popupVersion = 0
let eol = '\n',
  searchVersion = 0,
  pickerVersion = 0
const colors = HighlightStyle.define([
  {
    tag: [tags.keyword, tags.modifier, tags.standard(tags.typeName), tags.bool, tags.null],
    color: 'var(--keyword)',
  },
  { tag: [tags.typeName, tags.className, tags.namespace], color: 'var(--type)' },
  { tag: tags.controlKeyword, color: 'var(--control)' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: 'var(--function)' },
  { tag: [tags.string, tags.character, tags.regexp], color: 'var(--string)' },
  { tag: tags.number, color: 'var(--number)' },
  { tag: tags.comment, color: 'var(--comment)' },
  { tag: [tags.meta, tags.processingInstruction], color: 'var(--keyword)' },
])
const access = new Compartment()
let renameLock
const writable = () => [
  EditorState.readOnly.of(session.readOnly || Boolean(renameLock)),
  EditorView.editable.of(!session.readOnly && !renameLock),
  EditorView.contentAttributes.of({ tabindex: '0', 'aria-readonly': String(session.readOnly || Boolean(renameLock)) }),
]
// Keep the unchanged text on either side of an outside edit so CodeMirror can
// map the selection, including its direction, through a reload.
function replacementChange(before, after) {
  if (before.eq(after)) return []
  const a = before.toString(), b = after.toString()
  let from = 0, endA = a.length, endB = b.length
  while (from < endA && from < endB && a[from] === b[from]) from++
  while (endA > from && endB > from && a[endA - 1] === b[endB - 1]) { endA--; endB-- }
  return { from, to: endA, insert: after.slice(from, endB) }
}
function reveal(range) {
  if (!range) return
  const doc = view.state.doc
  view.dispatch({
    selection: { anchor: offset(doc, range.start), head: offset(doc, range.end) },
    scrollIntoView: true,
  })
  view.focus()
}
async function sync() {
  if (!bound) return
  if (syncing) return syncing
  syncing = (async () => {
    while (bound && sent !== revision) {
      const current = revision
      const text = view.state.doc.toString()
      const size = 24000
      for (let i = 0; i < Math.max(1, text.length); i += size) {
        const resumed = await call('sync', {
          ...(i === 0 && bound.workspaceId ? { connection: bound } : {}),
          revision: current,
          text: text.slice(i, i + size),
          part: i / size,
          last: i + size >= text.length,
        })
        if (resumed && bound?.workspaceId === resumed.workspaceId && bound.path === resumed.path) {
          setScope(resumed, resumed.path, resumed.target)
          beginLease()
          announceActive()
          status('')
        }
      }
      sent = current
    }
  })()
  try {
    await syncing
  } finally {
    syncing = null
  }
}
function recover(error) {
  if (!bound) return
  showError(error)
  $('connect').hidden = false
  $('connect').textContent = 'Reconnect'
}
async function feature(method, params = {}, signal, retry = true) {
  if (!bound) return null
  const current = revision, binding = bound
  try {
    await sync()
    if (binding !== bound || revision !== current) return null
    const result = await call('feature', { method, params, revision: current }, { signal })
    if (binding !== bound || revision !== current) return null
    if (!result?.transfer) return result
    let json = ''
    while (json.length < result.length) {
      const part = await call(
        'resultPart',
        { method, token: result.transfer, offset: json.length },
        { signal },
      )
      if (!part || binding !== bound || revision !== current) return null
      json += part
    }
    return JSON.parse(json)
  } catch (e) {
    if (signal?.aborted) return null
    if (retry && e.code === 'unbound' && binding === bound && binding.workspaceId && current === revision) {
      sent = -1
      return feature(method, params, signal, false)
    }
    showError(e)
    return null
  }
}
const hintKinds = new Set()
function preference(name) {
  try { return localStorage.getItem('csharp.' + name) === 'true' } catch { return false }
}
function rememberPreference(name, enabled) {
  try { localStorage.setItem('csharp.' + name, String(enabled)) } catch {}
}
const hintOptions = [[2, 'Parameter names'], [1, 'Inferred types']]
for (const [kind, name] of hintOptions) if (preference(name)) hintKinds.add(kind)
let hintTimer, hintRequest
function scheduleHints() {
  clearTimeout(hintTimer)
  hintRequest?.abort()
  if (!bound || !hintKinds.size) return
  const controller = hintRequest = new AbortController()
  hintTimer = setTimeout(async () => {
    const doc = view.state.doc
    const range = { start: at(doc, view.viewport.from), end: at(doc, view.viewport.to) }
    const rows = await feature('inlayHint', { range }, controller.signal)
    if (rows && !controller.signal.aborted && doc === view.state.doc)
      view.dispatch({ effects: setHints.of(hintWidgets(rows, hintKinds, pos => offset(doc, pos))) })
  }, 250)
}
function toggleHints(kind, name) {
  if (hintKinds.has(kind)) hintKinds.delete(kind)
  else hintKinds.add(kind)
  rememberPreference(name, hintKinds.has(kind))
  view.dispatch({ effects: setHints.of(Decoration.none) })
  scheduleHints()
}
let showCounts = preference('Reference counts'), countTimer, countRequest, countRange
function scheduleCounts(invalidate = false) {
  const { from, to } = view.viewport
  const range = { start: at(view.state.doc, from), end: at(view.state.doc, to) }
  const key = JSON.stringify([bound?.path, revision, range])
  if (!invalidate && key === countRange) return
  clearTimeout(countTimer)
  countRequest?.abort()
  countRange = key
  if (!bound || !showCounts) return
  const controller = countRequest = new AbortController()
  countTimer = setTimeout(async () => {
    const doc = view.state.doc
    const rows = await feature('referenceCounts', { range }, controller.signal)
    if (!rows || controller.signal.aborted || doc !== view.state.doc) return
    const open = position => findLocations('references', 'References', position, null, true, false).catch(showError)
    view.dispatch({ effects: setCounts.of(referenceWidgets(doc, rows, open)) })
  }, 450)
}
function toggleCounts() {
  showCounts = !showCounts
  rememberPreference('Reference counts', showCounts)
  view.dispatch({ effects: setCounts.of(Decoration.none) })
  scheduleCounts(true)
}
let semanticTimer, semanticRequest
function colorViewport() {
  scheduleHints()
  scheduleCounts()
  scheduleCoverage()
  clearTimeout(semanticTimer)
  semanticRequest?.abort()
  if (!bound) return
  const controller = semanticRequest = new AbortController()
  semanticTimer = setTimeout(async () => {
    const doc = view.state.doc
    const range = { start: at(doc, view.viewport.from), end: at(doc, view.viewport.to) }
    const result = await feature('semanticTokens/range', { range }, controller.signal)
    if (result?.legend && !controller.signal.aborted && doc === view.state.doc)
      view.dispatch({ effects: setSemantic.of(semanticMarks(doc, result)) })
  }, 160)
}
function diagnostics(delay = 350) {
  colorViewport()
  scheduleTestMarkers()
  const version = ++diagnosticVersion
  clearTimeout(diagTimer)
  if (!bound) return
  diagTimer = setTimeout(
    run(async () => {
      const report = await feature('diagnostic')
      if (version !== diagnosticVersion || !report?.items) return
      const doc = view.state.doc
      view.dispatch(
        setDiagnostics(
          view.state,
          report.items.map((d) => ({
            from: offset(doc, d.range.start),
            to: offset(doc, d.range.end),
            severity: ['info', 'error', 'warning', 'info', 'hint'][d.severity] || 'info',
            message: d.message,
            source: String(d.code || 'Roslyn'),
          })),
        ),
      )
    }),
    delay,
  )
}
function editOf(doc, edit) {
  const range = edit.range || edit.replace || edit.insert
  return { from: offset(doc, range.start), to: offset(doc, range.end), insert: edit.newText }
}
const completionTypes = {
  2: 'method',
  3: 'function',
  4: 'class',
  6: 'variable',
  7: 'class',
  8: 'interface',
  9: 'namespace',
  10: 'property',
  5: 'field',
  13: 'enum',
  14: 'keyword',
  20: 'enum',
  21: 'constant',
  22: 'type',
  25: 'type',
}
function completeAtSelection(view) {
  const { doc, selection } = view.state
  const { from, to } = selection.main
  if (from !== to && selection.ranges.length === 1) {
    // A selected expression can run backwards or include the line ending.
    const text = doc.sliceString(from, to).trimEnd()
    if (!text.includes('\n') && text.endsWith('.'))
      view.dispatch({ selection: { anchor: from + text.length } })
  }
  return startCompletion(view)
}
async function complete(ctx) {
  if (session.readOnly) return null
  const word = ctx.matchBefore(/@?[\p{L}\p{Nl}\p{Nd}\p{M}\p{Pc}\p{Cf}]*/u)
  const from = word?.from ?? ctx.pos
  const member = from > 0 && ctx.state.doc.sliceString(from - 1, from) === '.'
  if (!ctx.explicit && !member && !word?.text) return null
  if (!ctx.explicit && member) {
    const token = syntaxTree(ctx.state).resolveInner(from, -1).name
    if (token === '..' || /Comment|String|Content|CharacterLiteral/.test(token)) return null
  }
  const abort = new AbortController()
  ctx.addEventListener('abort', () => abort.abort(), { onDocChange: true })
  const current = () => !ctx.aborted && !session.readOnly && ctx.state.doc === view.state.doc &&
    view.state.selection.main.head === ctx.pos
  if (!bound) {
    if (!member && !ctx.explicit) return null
    if (autoConnection) await autoConnection
    if (!current()) return null
    if (!bound && !$('picker').open) await prepareOnDemand(true, ctx.explicit)
    if (!current()) return null
    if (!bound) {
      status('Connect this file to its C# project for IntelliSense.')
      return null
    }
  }
  const typedDot = member && from === ctx.pos
  const context = typedDot ? { triggerKind: 2, triggerCharacter: '.' } : { triggerKind: 1 }
  const list = await feature('completion', { position: at(ctx.state.doc, ctx.pos), context }, abort.signal)
  if (!list?.items?.length || !current()) return null
  return {
    from,
    validFor: member && !list.isIncomplete ? /^@?[\p{L}\p{Nl}\p{Nd}\p{M}\p{Pc}\p{Cf}]*$/u : undefined,
    options: list.items.map((item) => ({
      label: item.filterText || item.label,
      displayLabel: item.filterText && item.filterText !== item.label ? item.label : undefined,
      sortText: item.sortText || item.label,
      boost: item.preselect ? 99 : 0,
      type: completionTypes[item.kind],
      detail:
        item.detail ||
        item.labelDetails?.detail ||
        item.labelDetails?.description ||
        completionTypes[item.kind],
      info:
        item.resolve &&
        (async () => {
          const resolved = await call('completionInfo', item.resolve)
          if (!resolved) return null
          const docs = content(resolved.documentation)
          const text = [resolved.detail, docs].filter(Boolean).join('\n')
          return text ? document.createTextNode(text) : null
        }),
      apply(v, _, from, to) {
        const doc = ctx.state.doc
        function mapped(edit) {
          const change = editOf(doc, edit)
          const delta = to - ctx.pos
          return { ...change, from: change.from > ctx.pos ? change.from + delta : change.from,
            to: change.to >= ctx.pos ? change.to + delta : change.to }
        }
        const edit = item.textEdit
          ? mapped(item.textEdit)
          : { from, to, insert: item.insertText || item.label }
        if (item.insertTextFormat === 2) {
          snippet(edit.insert)(v, null, edit.from, edit.to)
          return
        }
        const changes = v.state.changes(
          [edit, ...(item.additionalTextEdits || []).map(mapped)].sort(
            (a, b) => a.from - b.from,
          ),
        )
        v.dispatch({
          changes,
          selection: { anchor: changes.mapPos(edit.from, -1) + edit.insert.length },
          userEvent: 'input.complete',
        })
      },
    })),
  }
}
function picker(title, rows, choose, search) {
  const dlg = $('picker'),
    input = $('query')
  const generation = ++pickerVersion
  const controller = new AbortController()
  ++searchVersion
  let busy = false
  const step = {
    signal: controller.signal,
    active: () => dlg.open && pickerVersion === generation,
    finish() {
      if (step.active()) dlg.close()
    },
  }
  const dismiss = () => {
    controller.abort()
    if (busy) {
      navigationRequest?.abort()
      status('')
    }
    dlg.close()
  }
  dlg.oncancel = (event) => {
    event.preventDefault()
    dismiss()
  }
  $('dismiss').onclick = dismiss
  $('picker-message').textContent = ''
  $('heading').textContent = title
  input.placeholder = title === 'Go to Symbol in File' ? 'Filter symbols in this file' : 'Filter by workspace path'
  input.setAttribute('aria-label', input.placeholder)
  input.hidden = !search
  input.value = ''
  const paint = (items) => {
    $('items').replaceChildren()
    if (!items.length) $('items').textContent = 'No matches'
    for (const row of items) {
      const btn = document.createElement('button')
      btn.textContent = row.label
      btn.onclick = async () => {
        if (busy) return
        busy = true
        input.disabled = true
        for (const button of $('items').children) button.disabled = true
        try {
          await choose(row, step)
        } catch (error) {
          if (step.active()) showError(error)
        } finally {
          if (step.active()) {
            busy = false
            input.disabled = false
            for (const button of $('items').children) button.disabled = false
          }
        }
      }
      $('items').append(btn)
    }
  }
  input.oninput = run(async () => {
    const request = ++searchVersion
    const items = await search(input.value)
    if (request === searchVersion && step.active() && !busy) paint(items)
  })
  input.onkeydown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      $('items').querySelector('button')?.focus()
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      $('items').querySelector('button')?.click()
    }
  }
  $('items').onkeydown = (e) => {
    const next =
      e.key === 'ArrowDown'
        ? e.target.nextElementSibling
        : e.key === 'ArrowUp'
          ? e.target.previousElementSibling
          : null
    if (next) {
      e.preventDefault()
      next.focus()
    }
  }
  input.disabled = false
  paint(rows)
  if (!dlg.open) dlg.showModal()
  ;(search ? input : $('items').firstElementChild || $('dismiss')).focus()
}
let autoConnection, prepareOnDemand
function setScope(response, path, target) {
  const workspaceId = response.workspaceId ?? bound?.workspaceId
  if (bound?.path !== path || bound.workspaceId !== workspaceId) bound = { path, workspaceId }
  bound.target = target
  if (response.project) bound.project = response.project
  $('recover').hidden = true
  $('connect').hidden = true
  const project =
    response.project
      ?.split(/[\\/]/)
      .pop()
      .replace(/\.csproj$/i, '') || target
  const parts = [project, ...(response.display || path).split(/[\\/]/)]
  $('crumbs').replaceChildren(
    ...parts.map((part) => {
      const span = document.createElement('span')
      span.title = span.textContent = part
      return span
    }),
  )
  $('crumbs').title = path + ' · ' + target
}
let frameVisible = false
function announceActive() {
  if (bound) call('editorActive', { active: !document.hidden && (frameVisible || document.hasFocus()) }).catch(showError)
}
async function attach(response, path, target) {
  setScope(response, path, target)
  announceActive()
  beginLease()
  sent = -1
  try {
    await sync()
    const scope = bound
    void refreshCoverage()
    call('debugStatus').then(model => { if (bound === scope) renderDebugger(view, model, run(debugCommand)) }).catch(() => {})
    return true
  } catch (error) {
    recover(error)
    return false
  }
}
async function connect(afterBind, command) {
  if (!bound && !autoConnection) prepareOnDemand()
  if (autoConnection && !bound) {
    status('Connecting to the workspace…')
    await autoConnection
    if (bound) {
      status('')
      if (afterBind) await afterBind()
      return
    }
  }
  const hint = diskHint
  const list = (query, reset) => call('files', { ...hint, query, reset })
  status('Finding this file in the workspace…')
  const result = await list('', true)
  const knownSource = result.files.some((file) => file.matches)
  const rows = ({ files, suggested }, query = '') => {
    const matches = files.filter((file) => file.matches)
    const recent = files.filter((file) => suggested.includes(file.path))
    const initial = matches.length ? matches : recent
    return (query.trim() || !initial.length ? files : initial).map((file) => {
      const open = knownSource && !file.matches
      let label = file.path
      if (open) label += ' · open file'
      else if (file.matches) label += ' · matching text'
      else if (suggested.includes(file.path)) label += ' · recently opened'
      return { path: file.path, label, open }
    })
  }
  status('')
  async function choose(file, step) {
    if (file.open) {
      status('Opening ' + file.path + '…')
      await call('openCandidate', { path: file.path })
      step?.finish()
      status('')
      return
    }
    if (/\.csx$/i.test(file.path)) {
      await detach()
      if (!afterBind) step?.finish()
      status('C# script · standalone editing')
      return
    }
    status('Finding the project for ' + file.path.split(/[\\/]/).pop() + '…')
    const choices = await call('targets', { path: file.path }, { signal: step?.signal })
    if (step && !step.active()) return
    if (!choices.length) {
      if (!afterBind) step?.finish()
      status('No C# project contains ' + file.path)
      return
    }
    const target = choices[0]
    status('Loading ' + target)
    if (syncing) await syncing.catch(() => {})
    if (step && !step.active()) return
    if (!step && diskHint.hash !== hint.hash) {
      status('The source changed. Select the symbol again.')
      return
    }
    const response = await call('bind', step ? { target } : { target, hash: hint.hash })
    if (!(await attach(response, file.path, response.target || target))) return
    if (step && !step.active()) {
      diagnostics(0)
      return
    }
    status('')
    if (afterBind) {
      if (step) {
        $('items').replaceChildren()
        $('query').hidden = true
      }
      try {
        await afterBind(step)
      } finally {
        diagnostics(0)
      }
    } else {
      step?.finish()
      reveal(response.range)
      view.focus()
      const { head, empty } = view.state.selection.main
      if (!response.range && empty && head && view.state.doc.sliceString(head - 1, head) === '.')
        startCompletion(view)
      diagnostics(0)
    }
  }
  const matches = result.files.filter(file => file.matches)
  if (!bound && matches.length === 1 && /\.cs$/i.test(matches[0].path)) {
    return choose(matches[0])
  }
  picker(
    'Confirm the current file · ' + (command || result.workspace),
    rows(result),
    choose,
    async (q) => rows(await list(q, false), q),
  )
}
async function detach() {
  bound = null
  lease?.abort()
  if (syncing) await syncing.catch(() => {})
  await call('close')
  view.dispatch(setDiagnostics(view.state, []), { effects: [setSemantic.of(Decoration.none), setHints.of(Decoration.none), setCounts.of(Decoration.none)] })
  $('crumbs').replaceChildren()
  $('connect').hidden = false
  $('connect').textContent = 'Connect this file'
  $('recover').hidden = true
}
function beginLease() {
  lease?.abort()
  const controller = (lease = new AbortController())
  ;(async () => {
    while (!controller.signal.aborted) {
      try {
        await call('lease', {}, { signal: controller.signal, timeoutMs: 55000 })
      } catch (e) {
        if (!controller.signal.aborted && bound) {
          if (e.code === 'unbound') sent = -1
          else showError(e)
        }
        break
      }
    }
  })()
}
let navigationRequest
async function navigate(method, label, peek = false) {
  const { state } = view
  const selection = state.selection.main
  // A double-click or a search match leaves the selection head just past
  // the identifier. Ask Roslyn about the token inside that selection.
  const word = state.wordAt(selection.empty ? selection.head : selection.from)
  const onWord = word && (selection.empty || (selection.from === word.from && selection.to === word.to))
  const pos = onWord ? word.from + Math.floor((word.to - word.from) / 2) : selection.head
  const position = at(state.doc, pos)
  if (!bound) {
    return connect((step) => {
      if (!state.doc.eq(view.state.doc)) {
        status('The source changed. Select the symbol again.')
        return
      }
      return findLocations(method, label, position, step, peek)
    }, 'Find ' + label.toLowerCase())
  }
  return findLocations(method, label, position, null, peek)
}
function wordRange(state, position) {
  const pos = offset(state.doc, position)
  const word = state.wordAt(pos)
  return word ? [word.from, word.to] : [pos, pos]
}
async function findLocations(method, label, position, step, peek, includeDeclaration = true) {
  navigationRequest?.abort()
  const request = (navigationRequest = new AbortController())
  const progress = 'Finding ' + label.toLowerCase() + '…'
  status(progress)
  const results = await feature(
    method,
    {
      position,
      ...(method === 'references' ? { context: { includeDeclaration } } : {}),
    },
    request.signal,
  )
  if (navigationRequest !== request) return
  navigationRequest = null
  if (step && !step.active()) return
  if (request.signal.aborted || !results) {
    if ($('status').textContent === progress)
      status(step ? 'Search interrupted. Close this dialog and try again.' : '')
    return
  }
  if (results.length === 0) {
    if (!step) closePeek(view)
    status('No source ' + label.toLowerCase() + ' found in ' + bound.target)
    return
  }
  status('')
  if (results.length === 1 && typeof results[0].source === 'string') {
    step?.finish()
    showExternalDefinition(results[0])
    return
  }
  if (results.length === 1 && !peek && method !== 'references') {
    const item = results[0]
    status('Opening ' + item.path + '…')
    if (item.path !== bound.path) await call('open', { path: item.path, range: item.range })
    if (step && !step.active()) return
    step?.finish()
    if (item.path === bound.path) reveal(item.range)
    status('')
    return
  }
  step?.finish()
  showPeek(
    view,
    'Peek ' + label,
    results,
    (row, signal) => call('preview', { path: row.path, range: row.range }, { signal }),
    colors,
    view.state.sliceDoc(...wordRange(view.state, position)),
    run(async (row) => {
      if (row.path === bound.path) {
        closePeek(view)
        reveal(row.range)
      } else {
        await call('open', { path: row.path, range: row.range })
        closePeek(view, false)
      }
    }),
  )
}
function showExternalDefinition({ path, source, range }) {
  const dialog = $('external-definition')
  $('external-title').textContent = path + ' · Read-only'
  const reader = new EditorView({
    parent: $('external-source'), doc: source,
    extensions: [Prec.highest(keymap.of([{ key: 'Escape', run() { dialog.close(); return true } }])),
      basicSetup, csharpLanguage, syntaxHighlighting(colors),
      EditorState.readOnly.of(true), EditorView.editable.of(false),
      EditorView.contentAttributes.of({ tabindex: '0', 'aria-label': 'External C# declaration', 'aria-readonly': 'true' })],
  })
  const doc = reader.state.doc, anchor = offset(doc, range.start), head = offset(doc, range.end)
  dialog.onclose = () => { reader.destroy(); view.focus() }
  $('external-close').onclick = () => dialog.close()
  dialog.showModal()
  reader.dispatch({ selection: { anchor, head }, effects: EditorView.scrollIntoView(anchor, { y: 'center' }) })
  reader.focus()
}
function applyTextEdits(edits, event) {
  view.dispatch({
    changes: edits.map(e => editOf(view.state.doc, e)).sort((a, b) => a.from - b.from),
    userEvent: event,
  })
}
async function quickFix() {
  if (session.readOnly) return
  if (!bound) return connect(quickFix, 'Quick Fix')
  const doc = view.state.doc, rev = revision, binding = bound
  const { from, to, head, empty } = view.state.selection.main
  const word = view.state.wordAt(head)
  const report = await feature('diagnostic')
  if (revision !== rev || bound !== binding) return
  const diagnostics = (report?.items || []).filter(d => offset(doc, d.range.start) <= to && from <= offset(doc, d.range.end))
  const range = empty ? diagnostics[0]?.range || { start: at(doc, word?.from ?? head), end: at(doc, word?.to ?? head) }
    : { start: at(doc, from), end: at(doc, to) }
  const fixes = await feature('codeAction', { range, context: { diagnostics } })
  if (!fixes || revision !== rev || bound !== binding) return
  const unused = diagnostics.find(d => String(d.code) === 'CS8019')
  if (unused) {
    const row = doc.lineAt(offset(doc, unused.range.start))
    const last = offset(doc, unused.range.end)
    const wholeLine = row.text.trim() === doc.sliceString(offset(doc, unused.range.start), last).trim()
    const removal = wholeLine ? { start: at(doc, row.from), end: at(doc, Math.min(doc.length, row.to + 1)) } : unused.range
    const native = fixes.findIndex(fix => /^remove unnecessary usings?$/i.test(fix.label))
    if (native >= 0) fixes.splice(native, 1)
    fixes.unshift({ label: 'Remove unnecessary using', edits: [{ range: removal, newText: '' }] })
  }
  if (!fixes.length) return status('No Quick Actions available here.')
  picker('Quick Fix', fixes, (fix, step) => {
    if (revision !== rev || bound !== binding || session.readOnly) throw Error('The document changed. Request Quick Fix again.')
    step.finish()
    applyTextEdits(fix.edits, 'input.quickfix')
    view.focus()
  })
}
async function format() {
  if (session.readOnly) return
  if (!bound) return connect()
  const edits = await feature('formatting', { options: { tabSize: 4, insertSpaces: true } })
  if (edits?.length)
    view.dispatch({
      changes: edits.map((e) => editOf(view.state.doc, e)).sort((a, b) => a.from - b.from),
      userEvent: 'input.format',
    })
}
async function signature() {
  const version = ++popupVersion
  const pos = view.state.selection.main.head
  const result = await feature('signatureHelp', { position: at(view.state.doc, pos) })
  if (view.state.selection.main.head !== pos || version !== popupVersion) return
  view.dispatch({ effects: setSignature.of(signatureTip(pos, result)) })
}
async function renameSymbol() {
  if (session.readOnly) return
  if (!bound) return connect(step => { step?.finish(); return renameSymbol() }, 'Rename Symbol')
  const head = view.state.selection.main.head, doc = view.state.doc, rev = revision
  const word = view.state.wordAt(head)
  if (!word) return status('Select a symbol to rename.')
  const dialog = $('rename'), input = $('rename-name'), submit = $('rename-submit')
  let preview, generation = 0
  function reset() {
    generation++
    preview = null
    submit.textContent = 'Preview'
    submit.disabled = false
    $('rename-files').replaceChildren()
    $('rename-status').textContent = ''
  }
  reset()
  input.value = doc.sliceString(word.from, word.to)
  input.oninput = reset
  $('rename-cancel').onclick = () => dialog.close()
  dialog.onclose = () => { generation++; view.focus() }
  dialog.querySelector('form').onsubmit = async event => {
    event.preventDefault()
    const current = generation
    submit.disabled = true
    try {
      if (rev !== revision) throw Error('The document changed. Open Rename again.')
      if (preview) {
        await call('applyRename', { token: preview.token })
        dialog.close()
        return
      }
      await sync()
      const result = await call('renamePreview', { position: at(doc, head), revision: rev, newName: input.value })
      if (generation !== current || !dialog.open) return
      if (!result.files.length) throw Error('No editable references found.')
      for (const file of result.files) {
        const row = document.createElement('p')
        row.textContent = file.path + ' · lines ' + [...new Set(file.lines)].join(', ')
        $('rename-files').append(row)
      }
      preview = result
      submit.textContent = 'Apply Rename'
    } catch (error) { reset(); $('rename-status').textContent = error.message }
    finally { if (current === generation) submit.disabled = false }
  }
  dialog.showModal()
  input.select()
}
async function fileOutline() {
  if (!bound) return connect(fileOutline, 'File outline')
  const doc = view.state.doc
  const symbols = await feature('documentSymbol')
  if (!symbols || doc !== view.state.doc) return
  const rows = []
  function collect(symbol, parents) {
    const label = [...parents, symbol.name].join(' › ')
    rows.push({ label, range: symbol.selectionRange || symbol.location?.range || symbol.range })
    for (const child of symbol.children || []) collect(child, [...parents, symbol.name])
  }
  for (const symbol of symbols) collect(symbol, [])
  picker('Go to Symbol in File', rows, (row, step) => {
    if (doc !== view.state.doc) throw Error('The document changed. Open the outline again.')
    step.finish()
    reveal(row.range)
  }, query => rows.filter(row => row.label.toLowerCase().includes(query.toLowerCase())))
}
function openSearch() {
  quickOpen(async (name, input, options) => {
    if (name === 'search' && input.query.startsWith('#') && !bound) {
      if (!autoConnection) prepareOnDemand()
      await autoConnection
      options?.signal?.throwIfAborted()
    }
    return call(name, input, options)
  })
}
let coverageHash, coverageTimer, coverageDocument, coverageMatches, coverageSequence = 0, coverageRefresh = 0
let hideCoverage = preference('Hide coverage')
function scheduleCoverage() {
  clearTimeout(coverageTimer)
  const sequence = ++coverageSequence
  if (!coverageHash || !bound || hideCoverage) return
  coverageTimer = setTimeout(async () => {
    const doc = view.state.doc
    if (coverageDocument !== doc) {
      coverageDocument = doc
      coverageMatches = fileHint(doc.toString()).hash === coverageHash
    }
    if (!coverageMatches) return
    const first = doc.lineAt(view.viewport.from).number, last = doc.lineAt(view.viewport.to).number
    const rows = await call('coverageLines', { hash: coverageHash, first, last }).catch(() => null)
    if (rows && sequence === coverageSequence && doc === view.state.doc) view.dispatch({ effects: setCoverage.of(rows) })
  }, 150)
}
async function refreshCoverage() {
  const scope = bound, refresh = ++coverageRefresh
  ++coverageSequence
  coverageHash = coverageDocument = null
  view.dispatch({ effects: setCoverage.of([]) })
  if (!scope) return
  const hash = await call('coverageInfo').catch(() => null)
  if (bound !== scope || refresh !== coverageRefresh) return
  coverageHash = hash
  scheduleCoverage()
}
function toggleCoverage() {
  hideCoverage = !hideCoverage
  rememberPreference('Hide coverage', hideCoverage)
  view.dispatch({ effects: setCoverage.of([]) })
  scheduleCoverage()
}
let testTimer, testRequest
function scheduleTestMarkers() {
  clearTimeout(testTimer)
  testRequest?.abort()
  if (!bound) return
  const controller = testRequest = new AbortController()
  testTimer = setTimeout(async () => {
    const doc = view.state.doc
    if (!doc.toString().includes('[')) return
    const rows = await feature('testDeclarations', {}, controller.signal)
    if (rows && doc === view.state.doc && !controller.signal.aborted) view.dispatch({ effects: setTests.of(rows) })
  }, 650)
}
function testActions(row) {
  const scope = bound, version = revision
  const options = [{ label: row.isClass ? 'Run test class' : 'Run test', action: 'test' }]
  if (!row.isClass) options.push({ label: 'Debug test', action: 'debugTest' })
  picker(row.name, options, async (choice, step) => {
    if (bound !== scope || version !== revision) throw Error('The source changed. Select the test again.')
    step.finish()
    const { token } = await call('startTask', { workspaceId: scope.workspaceId, target: scope.project, action: choice.action, methods: row.methods })
    status('Running ' + row.name + '…')
    while (bound === scope) {
      const result = await call('taskStatus', { token })
      if (result.state !== 'running') {
        status(row.name + ' · ' + result.state + ' · ' + result.testCount + ' test results')
        return
      }
      await new Promise(resolve => setTimeout(resolve, 300))
    }
  })
}
async function debugCommand(command, frame) {
  if (!bound) return connect(() => debugCommand(command, frame), 'Debug')
  if (command === 'apply') await sync()
  await call('debugCommand', { command, frame }, { timeoutMs: 120000 })
}
async function toggleBreakpoint(line) {
  if (!bound) return connect(() => toggleBreakpoint(line), 'Toggle Breakpoint')
  renderDebugger(view, await call('toggleBreakpoint', { line }), run(debugCommand))
}
const actions = [
  ['Go to Definition', () => navigate('definition', 'Definitions')],
  ['Go to Implementation', () => navigate('implementation', 'Implementations')],
  ['Find References', () => navigate('references', 'References')],
  ['Peek Definition', () => navigate('definition', 'Definition', true)],
  ['Quick Open…', openSearch],
  ['Show Signature', signature],
  ['Go to Symbol in File…', fileOutline],
  ['Rename Symbol…', renameSymbol],
  ['Quick Fix…', quickFix],
  ['Format Document', format],
  ['Start or Continue Debugging', () => debugCommand('start')],
  ['Toggle Breakpoint', () => toggleBreakpoint(view.state.doc.lineAt(view.state.selection.main.head).number)],
  ['Toggle Line Comment', () => !session.readOnly && toggleLineComment(view)],
  ['Toggle Block Comment', () => !session.readOnly && toggleBlockComment(view)],
]
function hideMenu() {
  $('commands').hidden = true
  $('actions').setAttribute('aria-expanded', 'false')
}
function menu(x, y) {
  const box = $('commands')
  box.replaceChildren()
  for (const [label, fn] of [
    ...actions,
    ...(coverageHash ? [[hideCoverage ? 'Show line coverage' : 'Hide line coverage', toggleCoverage]] : []),
    [showCounts ? 'Hide reference counts' : 'Show reference counts', toggleCounts],
    ...hintOptions.map(([kind, name]) => [(hintKinds.has(kind) ? 'Hide ' : 'Show ') + name.toLowerCase(), () => toggleHints(kind, name)]),
    [bound ? 'Change connected file…' : 'Connect this file…', connect],
  ]) {
    const button = document.createElement('button')
    button.setAttribute('role', 'menuitem')
    button.textContent = label
    const mod = navigator.platform.includes('Mac') ? '⌘' : 'Ctrl+'
    const hint = {
      'Go to Definition': 'F12',
      'Go to Implementation': mod + 'F12',
      'Find References': '⇧F12',
      'Peek Definition': 'Alt+F12',
      'Quick Open…': mod + 'P',
    }[label]
    if (hint) {
      const shortcut = document.createElement('kbd')
      shortcut.setAttribute('aria-hidden', 'true')
      shortcut.textContent = hint
      button.append(shortcut)
    }
    button.onclick = run(async () => {
      hideMenu()
      view.focus()
      await fn()
    })
    box.append(button)
  }
  box.hidden = false
  $('actions').setAttribute('aria-expanded', 'true')
  box.style.left = Math.max(0, Math.min(x, innerWidth - box.offsetWidth)) + 'px'
  box.style.top = Math.max(0, Math.min(y, innerHeight - box.offsetHeight)) + 'px'
  box.firstChild.focus()
}
const wrap = new Compartment()
function typography(settings) {
  const style = document.documentElement.style
  style.setProperty('--mono', settings.cssFontFamily || settings.fontFamily)
  style.setProperty('--size', settings.fontSize + 'px')
  style.setProperty('--weight', settings.fontWeight)
  style.setProperty(
    '--leading',
    settings.lineHeight > 4 ? settings.lineHeight + 'px' : String(settings.lineHeight || 1.55),
  )
  style.setProperty('--ligatures', settings.fontLigatures ? 'normal' : 'none')
  view.dispatch({ effects: wrap.reconfigure(settings.wordWrap === 'on' ? EditorView.lineWrapping : []) })
  view.requestMeasure()
}
const shortcut = (key, fn) => ({
  key,
  run() {
    run(fn)()
    return true
  },
})
const restoresText = tr => tr.docChanged && (replacing || tr.isUserEvent('undo') || tr.isUserEvent('redo'))
async function start() {
  session = await orca.document.session()
  diskHint = fileHint(session.value)
  eol = session.value.includes('\r\n') ? '\r\n' : '\n'
  let initialLocationPending = true
  view = new EditorView({
    parent: $('editor'),
    state: EditorState.create({
      doc: session.value,
      extensions: [
        // basicSetup also registers these bindings at highest precedence.
        Prec.highest(keymap.of(completionKeymap.filter(binding => binding.run === startCompletion)
          .map(binding => ({ ...binding, run: completeAtSelection })))),
        basicSetup,
        highlightSelectionMatches({ wholeWords: true }),
        wrap.of([]),
        signatureField,
        semanticField, hintField, countField, debugGutter(run(toggleBreakpoint)), testGutter(testActions), coverageGutter,
        peekField,
        syntaxHighlighting(colors),
        indentUnit.of('    '),
        csharpLanguage,
        access.of(writable()),
        EditorState.transactionExtender.of(tr => restoresText(tr) && diagnosticCount(tr.startState)
          ? { effects: setDiagnosticsEffect.of([]) }
          : null),
        autocompletion({ override: [complete], activateOnTypingDelay: 25 }),
        Prec.highest(
          keymap.of([
            {
              key: 'Escape',
              run(v) {
                clearTimeout(sigTimer)
                popupVersion++
                if (!v.state.field(signatureField) && !hasHoverTooltips(v.state)) return false
                v.dispatch({ effects: [setSignature.of(null), closeHoverTooltips] })
                return true
              },
            },
            shortcut('Mod-Shift-o', fileOutline),
            shortcut('F2', renameSymbol),
            shortcut('Mod-.', quickFix),
            shortcut('F5', () => debugCommand('start')),
            shortcut('F9', () => toggleBreakpoint(view.state.doc.lineAt(view.state.selection.main.head).number)),
            shortcut('F10', () => debugCommand('next')),
            shortcut('F11', () => debugCommand('stepIn')),
            shortcut('Shift-F11', () => debugCommand('stepOut')),
            shortcut('F12', actions[0][1]),
            shortcut('Mod-F12', actions[1][1]),
            shortcut('Shift-F12', actions[2][1]),
            shortcut('Alt-F12', actions[3][1]),
            shortcut('Mod-p', openSearch),
            shortcut('Mod-Shift-Space', signature),
            shortcut('Shift-Alt-f', format),
          ]),
        ),
        EditorView.domEventHandlers({
          mousedown(e, v) {
            if (e.button !== 0 || !(navigator.platform.includes('Mac') ? e.metaKey : e.ctrlKey)) return false
            const pos = v.posAtCoords({ x: e.clientX, y: e.clientY })
            if (pos == null || !v.state.wordAt(pos)) return false
            e.preventDefault()
            v.dispatch({ selection: { anchor: pos } })
            run(actions[0][1])()
            return true
          },
          click(e, v) {
            if (e.detail !== 1 || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || session.readOnly) return false
            const { main } = v.state.selection
            if (main.empty && main.head > 0 && v.state.doc.sliceString(main.head - 1, main.head) === '.' &&
                e.target.closest('.cm-content') && v.posAtCoords({ x: e.clientX, y: e.clientY }) === main.head)
              startCompletion(v)
            return false
          },
          contextmenu(e, v) {
            e.preventDefault()
            const pos = v.posAtCoords({ x: e.clientX, y: e.clientY })
            if (pos !== null) v.dispatch({ selection: { anchor: pos } })
            menu(e.clientX, e.clientY)
            return true
          },
        }),
        hoverTooltip(async (v, pos) => {
          const doc = v.state.doc
          const data = await feature('hover', { position: at(doc, pos) })
          if (!data || doc !== v.state.doc) return null
          const message = [data.contents].flat().map(content).join('\n')
          if (!message) return null
          return {
            pos,
            create() {
              const dom = document.createElement('div')
              dom.textContent = message
              return { dom }
            },
          }
        }),
        EditorView.updateListener.of((update) => {
          if (update.selectionSet || update.docChanged) {
            initialLocationPending = false
            if (update.docChanged || !$('picker').open) navigationRequest?.abort()
            clearTimeout(sigTimer)
            popupVersion++
          }
          if (update.viewportChanged && !update.docChanged) colorViewport()
          if (!update.docChanged) return
          revision++
          if (!replacing) session.change(update.state.doc.sliceString(0, update.state.doc.length, eol))
          if (bound) {
            sync().catch(showError)
            diagnostics(update.transactions.some(restoresText) ? 0 : 350)
            clearTimeout(sigTimer)
            const head = update.state.selection.main.head
            if (head && /[(,]/.test(update.state.doc.sliceString(head - 1, head)))
              sigTimer = setTimeout(run(signature), 120)
          }
        }),
      ],
    }),
  })
  const preparation = new AbortController()
  let retryAfter = 0, connectionTimer, reconnecting
  session.onReplace((value) => {
    const previousHash = diskHint.hash
    diskHint = fileHint(value)
    replacing = true
    try {
      eol = value.includes('\r\n') ? '\r\n' : '\n'
      const doc = view.state.toText(value)
      view.dispatch({
        changes: replacementChange(view.state.doc, doc),
        effects: access.reconfigure(writable()),
        annotations: Transaction.addToHistory.of(false),
      })
    } finally {
      replacing = false
    }
    if (!bound && diskHint.hash !== previousHash) prepareVisibleTab()
  })
  $('connect').onclick = run(() => connect())
  $('quick').onclick = openSearch
  if (orca.host?.has('editor.readTypography')) {
    let changed = false
    orca.on('editor.typography.changed', (settings) => {
      changed = true
      typography(settings)
    })
    orca.host
      .call('editor.readTypography')
      .then((settings) => {
        if (!changed) typography(settings)
      })
      .catch(showError)
  }
  $('actions').onclick = () => {
    if (!$('commands').hidden) return hideMenu()
    const rect = $('actions').getBoundingClientRect()
    menu(rect.right, rect.bottom)
  }
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#commands,#actions')) hideMenu()
  })
  $('commands').onfocusout = (e) => {
    if (!$('commands').contains(e.relatedTarget)) hideMenu()
  }
  $('commands').onkeydown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      hideMenu()
      $('actions').focus()
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next =
        e.key === 'ArrowDown'
          ? e.target.nextElementSibling || $('commands').firstChild
          : e.target.previousElementSibling || $('commands').lastChild
      next.focus()
    }
  }
  $('recover').onclick = run(async () => {
    await call('restore')
    $('recover').hidden = true
    if (!bound) {
      status('Roslyn restored. Select a symbol to navigate.')
      return
    }
    sent = -1
    await sync()
    $('connect').hidden = true
    status('')
    diagnostics(0)
  })
  function unlockRename(token) {
    if (renameLock?.token !== token) return
    clearTimeout(renameLock.timer)
    renameLock = null
    view.dispatch({ effects: access.reconfigure(writable()) })
  }
  onEditorEvent('renameEdit', async ({ token, phase, revision: expected, edits, ticket }) => {
    let error
    try {
      if (phase === 'prepare') {
        if (renameLock || session.readOnly || revision !== expected) throw Error('Buffer changed or is read-only.')
        renameLock = { token, doc: view.state.doc, timer: setTimeout(() => unlockRename(token), 120000) }
        view.dispatch({ effects: access.reconfigure(writable()) })
      } else {
        if (renameLock?.token !== token || session.readOnly) throw Error('Rename expired.')
        if (phase === 'apply') {
          if (view.state.doc !== renameLock.doc) throw Error('Buffer changed.')
          applyTextEdits(edits, 'input.rename')
          renameLock.after = view.state.doc
        } else if (phase === 'rollback' && view.state.doc === renameLock.after) {
          view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: renameLock.doc } })
        } else throw Error('Buffer changed during rename.')
      }
    } catch (e) { error = e.message }
    await call('renameAck', { ticket, error: error || null })
  })
  onEditorEvent('renameUnlock', ({ token }) => unlockRename(token))
  onEditorEvent('scope', (update) => {
    if (bound) setScope(update, update.path, update.target)
  })
  function revealInitial(range) {
    if (initialLocationPending && range) {
      initialLocationPending = false
      reveal(range)
    }
  }
  onEditorEvent('destination', ({ hash, range }) => {
    if (!bound && diskHint.hash === hash) revealInitial(range)
  })
  onEditorEvent('reveal', (p) => reveal(p.range))
  onEditorEvent('coverageChanged', refreshCoverage)
  onEditorEvent('debugState', (model) => renderDebugger(view, model, run(debugCommand)))
  onEditorEvent('refresh', () => { scheduleCounts(true); diagnostics() })
  onEditorEvent('referencesChanged', () => scheduleCounts(true))
  onEditorEvent('disconnected', ({ reason }) => {
    if (!bound) return
    semanticRequest?.abort()
    view.dispatch({ effects: [setSemantic.of(Decoration.none), setHints.of(Decoration.none), setCounts.of(Decoration.none)] })
    sent = -1
    $('recover').hidden = !reason?.includes('dotnet tool restore')
    recover(Error(reason || 'Roslyn disconnected. Reconnect to retry.'))
    if ($('recover').hidden) scheduleConnectionRetry()
  })
  prepareOnDemand = (retry = false, force = false) => {
    if (autoConnection || bound || preparation.signal.aborted || $('picker').open) return autoConnection
    if (!force && Date.now() < retryAfter) return
    if (diskHint) {
      const hint = diskHint
      autoConnection = (async () => {
        let response
        for (let attempt = 0; attempt < 2; attempt++) {
          const prepared = await call('prepare', { ...hint, warm: !retry, background: !retry }, { signal: preparation.signal })
          if (prepared?.ambiguous) return 'ambiguous'
          if (!prepared) return
          if (bound || preparation.signal.aborted || diskHint.hash !== hint.hash) return
          response = await call('autoBind', { hash: hint.hash })
          if (!response?.retry) break
        }
        if (!response?.target || preparation.signal.aborted) return
        if (!(await attach(response, response.path, response.target))) return
        status('')
        revealInitial(response.range)
        diagnostics()
      })().catch((error) => {
        if (!preparation.signal.aborted) showError(error)
      }).finally(() => {
        autoConnection = null
        if (!bound && retry) retryAfter = Date.now() + 2000
      })
    }
    return autoConnection
  }
  function scheduleConnectionRetry() {
    clearTimeout(connectionTimer)
    connectionTimer = setTimeout(() => ensureConnection(false), 1500)
  }
  async function ensureConnection(retryOnMiss) {
    if (preparation.signal.aborted || document.hidden || !frameVisible || $('picker').open) return
    if (!bound) {
      const result = await prepareOnDemand?.()
      if (retryOnMiss && !bound && diskHint.bytes && result !== 'ambiguous' && !preparation.signal.aborted)
        scheduleConnectionRetry()
      return
    }
    if ($('connect').hidden || !$('recover').hidden || reconnecting) return
    const connection = bound
    reconnecting = true
    try {
      sent = -1
      await sync()
      if (bound !== connection || preparation.signal.aborted) return
      $('connect').hidden = true
      status('')
      beginLease()
      diagnostics(0)
    } catch (error) {
      if (bound === connection) recover(error)
    } finally {
      reconnecting = false
    }
  }
  function prepareVisibleTab() {
    void ensureConnection(true)
  }
  document.addEventListener('visibilitychange', prepareVisibleTab, { signal: preparation.signal })
  window.addEventListener('focus', prepareVisibleTab, { signal: preparation.signal })
  let lastWorkspace
  orca.on?.('workspace.changed', ({ context }) => {
    if (lastWorkspace === context?.workspaceId) return
    lastWorkspace = context?.workspaceId
    retryAfter = 0
    prepareVisibleTab()
  })
  const visibility = new IntersectionObserver(([entry]) => {
    frameVisible = entry.isIntersecting
    if (frameVisible) prepareVisibleTab()
    announceActive()
  })
  visibility.observe(document.documentElement)
  window.addEventListener('focus', announceActive)
  document.addEventListener('visibilitychange', announceActive)
  window.addEventListener(
    'pagehide',
    () => {
      visibility.disconnect()
      clearTimeout(connectionTimer)
      preparation.abort()
      bound = null
      lease?.abort()
      call('close').catch(() => {})
      session.dispose()
    },
    { once: true },
  )
}
start().catch(showError)
