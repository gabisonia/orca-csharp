import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { access, chmod, constants, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { resolveFile } from './workspace.mjs'

function changedText(text, edits) {
  const starts = [0]
  for (const match of text.matchAll(/\r\n|\n|\r/g)) starts.push(match.index + match[0].length)
  function offset({ line, character }) {
    const start = starts[line]
    if (start === undefined || character < 0 || start + character > (starts[line + 1] ?? text.length))
      throw Error('A rename range is outside the current document.')
    return start + character
  }
  let end = text.length, suffix = ''
  for (const edit of edits.map(e => ({ from: offset(e.range.start), to: offset(e.range.end), text: e.newText }))
    .sort((a, b) => b.from - a.from)) {
    if (edit.to > end || edit.from > edit.to) throw Error('Overlapping rename edits.')
    suffix = edit.text + text.slice(edit.to, end) + suffix
    end = edit.from
  }
  return text.slice(0, end) + suffix
}

export function renameService({ register, tabs, binding, service, post }) {
  const pending = new Map(), busy = new Set()
  const liveFile = (file, ws) => [...tabs.values()].find(t => t.ws.root === ws.root && t.file === file)
  async function editor(tab, payload) {
    const ticket = randomUUID()
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(ticket); reject(Error('Editor timed out for ' + tab.file)) }, 10000)
      pending.set(ticket, { id: tab.id, finish(error) {
        clearTimeout(timer)
        pending.delete(ticket)
        if (error) reject(Error(tab.file + ' · ' + error))
        else resolve()
      } })
      post(tab, 'renameEdit', { ...payload, ticket })
    })
  }
  register('renameAck', ({ ticket, error }, id) => {
    const entry = pending.get(ticket)
    if (entry?.id === id) entry.finish(error)
  })
  register('renamePreview', async ({ position, newName, revision }, id, signal) => {
    const tab = binding(id)
    if (tab.revision !== revision || !/^@?[_\p{L}][\p{L}\p{M}\p{Nd}\p{Pc}\p{Cf}]*$/u.test(newName))
      throw Error('Choose a valid C# identifier in the current document.')
    const server = await service(tab)
    const revisions = new Map([...tabs.values()].filter(t => t.ws.root === tab.ws.root)
      .map(t => [t.file, { id: t.id, revision: t.revision }]))
    const result = await server.request('rename', tab.uri, { position, newName }, signal)
    if (tab.revision !== revision) throw Error('The active document changed.')
    const rows = result?.documentChanges || Object.entries(result?.changes || {}).map(([uri, edits]) => ({ textDocument: { uri }, edits }))
    const files = []
    for (const { textDocument, edits } of rows) {
      if (!textDocument?.uri?.startsWith('file:') || !edits) throw Error('Unsupported rename operation.')
      const rel = path.relative(tab.ws.root, fileURLToPath(textDocument.uri))
      const file = await resolveFile(tab.ws.root, rel, /\.csx?$/i)
      const live = liveFile(file, tab.ws)
      const snapshot = revisions.get(file)
      if (snapshot?.id !== live?.id || snapshot?.revision !== live?.revision)
        throw Error('File changed: ' + rel)
      if (live && live.group !== tab.group && live.text !== server.documents.get(textDocument.uri)?.text)
        throw Error(rel + ' is open in another project context.')
      const disk = await readFile(file, 'utf8')
      const bom = disk.startsWith('\uFEFF') ? '\uFEFF' : ''
      const original = live ? live.text : disk.slice(bom.length)
      files.push({ rel, file, live, revision: live?.revision, disk, edits,
        after: bom + changedText(original, edits) })
    }
    const token = randomUUID()
    tab.rename = { token, files }
    return { token, files: files.map(f => ({ path: f.rel, lines: f.edits.map(e => e.range.start.line + 1) })) }
  })
  register('applyRename', async ({ token }, id) => {
    const tab = binding(id), plan = tab.rename
    if (!plan || plan.token !== token || busy.has(tab.ws.root)) throw Error('Request a new rename preview.')
    tab.rename = null
    busy.add(tab.ws.root)
    const locked = [], saved = [], staged = []
    async function check(f) {
      if (await resolveFile(tab.ws.root, f.rel, /\.csx?$/i) !== f.file ||
          liveFile(f.file, tab.ws) !== f.live || f.live?.revision !== f.revision ||
          (await readFile(f.file, 'utf8')) !== f.disk) throw Error('File changed: ' + f.rel)
      await access(f.file, constants.W_OK)
      if (!((await stat(f.file)).mode & 0o222)) throw Error('Read-only file: ' + f.rel)
    }
    try {
      for (const f of plan.files) {
        await check(f)
        if (f.live) {
          locked.push(f)
          await editor(f.live, { token, phase: 'prepare', revision: f.revision })
        } else {
          f.temp = f.file + '.' + randomUUID() + '.tmp'
          const mode = (await stat(f.file)).mode
          await writeFile(f.temp, f.after, { flag: 'wx', mode })
          staged.push(f)
          await chmod(f.temp, mode)
        }
      }
      for (const f of plan.files) await check(f)
      for (const f of plan.files) {
        if (f.live) await editor(f.live, { token, phase: 'apply', edits: f.edits })
        else { await check(f); await rename(f.temp, f.file) }
        saved.push(f)
      }
    } catch (error) {
      const failures = []
      for (const f of saved.reverse()) {
        try {
          if (f.live) await editor(f.live, { token, phase: 'rollback' })
          else if ((await readFile(f.file, 'utf8')) === f.after) await writeFile(f.file, f.disk)
          else throw Error('File changed again')
        } catch { failures.push(f.rel) }
      }
      if (failures.length) throw Error(error.message + ' · Check partial changes in ' + failures.join(', '))
      throw error
    } finally {
      for (const f of locked) post(f.live, 'renameUnlock', { token })
      for (const f of staged) await unlink(f.temp).catch(() => {})
      busy.delete(tab.ws.root)
    }
  })
}
