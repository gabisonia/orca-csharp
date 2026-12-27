import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createWorker } from '../dist/csharp/worker.mjs'
import { dotnetFor } from '../src/worker/dotnet.mjs'
import { fileHint } from '../src/file-hint.mjs'

const serverDir = fileURLToPath(new URL('../dist/csharp/server/', import.meta.url))
const majors = Object.keys(JSON.parse(await readFile(path.join(serverDir, 'toolchains.json'), 'utf8')))

test('one installed package opens projects on every supported SDK major', { timeout: 300000 }, async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-majors-')))
  const savedCache = process.env.XDG_CACHE_HOME, savedAppData = process.env.LOCALAPPDATA
  process.env.XDG_CACHE_HOME = process.env.LOCALAPPDATA = path.join(root, '.cache')
  t.after(async () => {
    for (const [name, value] of [['XDG_CACHE_HOME', savedCache], ['LOCALAPPDATA', savedAppData]])
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    await rm(root, { recursive: true, force: true })
  })
  for (const major of majors) {
    const dir = path.join(root, 'Net' + major)
    await mkdir(dir)
    await writeFile(path.join(dir, 'global.json'), JSON.stringify({ sdk: { version: major + '.0.100', rollForward: 'latestMinor' } }))
    await writeFile(path.join(dir, 'App.csproj'), '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>net' + major +
      '.0</TargetFramework></PropertyGroup></Project>')
    await writeFile(path.join(dir, 'App.slnx'), '<Solution><Project Path="App.csproj"/></Solution>')
    await writeFile(path.join(dir, 'Code.cs'), 'class Net' + major + ' { int Value = "bad"; }')
    const found = await dotnetFor(dir).catch(() => null)
    if (!found) return t.skip('This test needs the .NET ' + majors.join(' and .NET ') + ' SDKs.')
  }

  const handlers = new Map()
  t.after(createWorker({
    log: message => t.diagnostic(message),
    panels: { handle: (name, handler) => handlers.set(name, handler), post() {} },
    host: { call: async name => {
      if (name === 'workspace.list') return { workspaces: [{ id: 'local', path: root }] }
      if (name === 'workspace.readContext') return { workspaceId: 'local' }
    } },
  }, serverDir))
  async function call(panel, name, args = {}) {
    const reply = await handlers.get(name)(args, { panel: { id: panel } })
    assert.equal(reply.error, undefined, name + ': ' + reply.error)
    return reply.value
  }
  for (const major of majors) {
    const dir = 'Net' + major, tab = 'tab' + major
    await call('tree', 'solutions')
    await call('tree', 'openSource', { workspaceId: 'local', solution: dir + '/App.slnx', project: dir + '/App.csproj', path: dir + '/Code.cs' })
    const text = await readFile(path.join(root, dir, 'Code.cs'), 'utf8'), hint = fileHint(text)
    let bound
    // The watcher can still be reporting the new fixture files, and the worker then asks for another attempt.
    do {
      assert.equal(await call(tab, 'prepare', hint), true)
      bound = await call(tab, 'autoBind', { hash: hint.hash })
    } while (bound?.retry)
    assert.equal(bound?.target, dir + '/App.slnx')
    await call(tab, 'sync', { revision: 1, part: 0, last: true, text })
    const report = await call(tab, 'feature', { revision: 1, method: 'diagnostic', params: {} })
    assert.ok(report.items.some(item => item.code === 'CS0029'), JSON.stringify(report))
  }
})
