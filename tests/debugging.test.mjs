import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { debugAdapter } from '../src/worker/debug-adapter.mjs'
import { managedDebugging } from '../src/worker/debugging.mjs'
import { framework } from './framework.mjs'

test('F5 stops in a managed API, inspects locals, steps and restarts', { skip: !process.env.ORCA_NETCOREDBG, timeout: 90000 }, async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-debug-')))
  t.after(() => rm(root, { force: true, recursive: true }))
  const project = 'Api.csproj', file = path.join(root, 'Program.cs'), ws = { id: 'local', root }
  await writeFile(path.join(root, project), '<Project Sdk="Microsoft.NET.Sdk.Web"><PropertyGroup><TargetFramework>' + framework + '</TargetFramework><ImplicitUsings>enable</ImplicitUsings></PropertyGroup></Project>')
  const source = [
    'var app = WebApplication.CreateBuilder(args).Build();',
    'app.MapGet("/read/{id:int}", (int id) => Read(id)); app.MapGet("/pid", () => Environment.ProcessId);',
    'app.Run("http://127.0.0.1:0");',
    'static int Read(int id)', '{', '    int local = id + 1;', '    int result = Arithmetic.Double(local);', '    return result;', '}',
    'static class Arithmetic { public static int Double(int value)', '{', '    return value * 2;', '} }',
  ]
  await writeFile(file, source.join('\n'))
  const handlers = new Map(), tab = { id: 'tab', project, file, ws }, opened = []
  let omitSymbols = false
  function createAdapter(...args) {
    const adapter = debugAdapter(...args)
    return { ...adapter, request(command, data) {
      if (omitSymbols && command === 'orca/applyHotReload') data = { ...data, pdb: path.join(root, 'missing.pdb') }
      return adapter.request(command, data)
    } }
  }
  const debuggerService = managedDebugging({ register: (name, fn) => handlers.set(name, fn), tabs: new Map([['tab', tab]]),
    binding: () => tab, indexFor: () => ({ read: async () => ({ projects: [project] }) }),
    toolDir: path.resolve('dist/csharp/server'), createAdapter, startups: new Map(), openFile: async (...args) => opened.push(args), post() {} })
  t.after(() => debuggerService.stop())
  const call = (name, data = {}) => handlers.get(name)(data, 'tab')
  const cmd = command => call('debugCommand', { command })
  async function wait(predicate) {
    for (let i = 0; i < 300; i++) {
      const row = await call('debugStatus')
      if (predicate(row)) return row
      if (row.phase === 'ended') assert.fail(row.message + '\n' + row.output)
      await delay(50)
    }
    assert.fail(JSON.stringify(await call('debugStatus')))
  }
  await call('toggleBreakpoint', { line: 7 })
  await cmd('start')
  const server = await wait(row => row.output.includes('Now listening on:'))
  if (process.env.ORCA_TEST_HOT_RELOAD) assert.ok(server.hotReload, server.message)
  const address = server.output.match(/http:\/\/127\.0\.0\.1:\d+/)[0]
  const request = fetch(address + '/read/4').then(r => r.text())
  request.catch(() => {})
  const paused = await wait(row => row.variables.some(v => v.name === 'local'))
  assert.ok(paused.variables.some(v => v.name === 'id' && v.value === '4'))
  assert.equal(opened.at(-1)[2].start.line, 6)
  assert.ok(paused.breaks[0].verified)
  debuggerService.sourceChanged(tab)
  assert.match((await call('debugStatus')).message, server.hotReload ? /Apply changes/ : /Save and restart/)
  await cmd('stepIn')
  await wait(row => row.variables.some(v => v.name === 'value'))
  await cmd('stepOut')
  await wait(row => row.phase === 'paused' && row.frames[0]?.line >= 7 && row.variables.some(v => v.name === 'local'))
  await cmd('next')
  await wait(row => row.phase === 'paused' && row.frames[0]?.line >= 8)
  await cmd('continue')
  assert.equal(await request, '10')
  if (server.hotReload) {
    const pid = await (await fetch(address + '/pid')).text()
    await call('toggleBreakpoint', { line: 7 })
    await call('toggleBreakpoint', { line: 12 })
    const edit = replacement => source.join('\n').replace('return value * 2;', replacement)
    tab.text = edit('return value * 3;')
    await cmd('apply')
    assert.match((await call('debugStatus')).message, /Save this file/)
    delete tab.text
    for (const factor of [3, 4]) {
      await writeFile(file, edit('return value * ' + factor + ';'))
      await cmd('apply')
      assert.match((await call('debugStatus')).message, /Applied the saved method changes/)
      const response = fetch(address + '/read/4').then(r => r.text())
      response.catch(() => {})
      const hit = await wait(row => row.phase === 'paused' && row.frames[0]?.line === 12)
      assert.ok(hit.breaks[0].verified)
      await cmd('continue')
      assert.equal(await response, String(5 * factor))
      assert.equal(await (await fetch(address + '/pid')).text(), pid)
    }
    const unsupported = edit('return value * 4;').replace('static class Arithmetic {', 'static class Arithmetic { public static int Counter;')
    await writeFile(file, unsupported)
    await cmd('apply')
    assert.match((await call('debugStatus')).message, /Restart to apply/)
    assert.equal(await readFile(file, 'utf8'), unsupported)
    await call('toggleBreakpoint', { line: 12 })
    omitSymbols = true
    await writeFile(file, edit('return value * 5;'))
    await cmd('apply')
    const partial = await call('debugStatus')
    assert.match(partial.message, /accepted the code.*could not update its symbols.*Restart/)
    assert.equal(partial.hotReload, false)
    await assert.rejects(() => cmd('apply'))
    assert.equal(await (await fetch(address + '/read/4')).text(), '25')
    assert.equal(await (await fetch(address + '/pid')).text(), pid)
  }
  await cmd('restart')
  await wait(row => row.output.includes('Now listening on:'))
  await cmd('stop')
})
