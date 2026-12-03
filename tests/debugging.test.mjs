import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { managedDebugging } from '../src/worker/debugging.mjs'

test('F5 stops in a managed API, inspects locals, steps and restarts', { skip: !process.env.ORCA_NETCOREDBG, timeout: 90000 }, async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-debug-')))
  t.after(() => rm(root, { force: true, recursive: true }))
  const project = 'Api.csproj', file = path.join(root, 'Program.cs'), ws = { id: 'local', root }
  await writeFile(path.join(root, project), '<Project Sdk="Microsoft.NET.Sdk.Web"><PropertyGroup><TargetFramework>net10.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings></PropertyGroup></Project>')
  const source = [
    'var app = WebApplication.CreateBuilder(args).Build();',
    'app.MapGet("/read/{id:int}", (int id) => Read(id));',
    'app.Run("http://127.0.0.1:0");',
    'static int Read(int id)', '{', '    int local = id + 1;', '    int result = Double(local);', '    return result;', '}',
    'static int Double(int value)', '{', '    return value * 2;', '}',
  ]
  await writeFile(file, source.join('\n'))
  const handlers = new Map(), tab = { id: 'tab', project, file, ws }, opened = []
  const debuggerService = managedDebugging({ register: (name, fn) => handlers.set(name, fn), tabs: new Map([['tab', tab]]),
    binding: () => tab, indexFor: () => ({ read: async () => ({ projects: [project] }) }),
    startups: new Map(), openFile: async (...args) => opened.push(args), post() {} })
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
  const address = server.output.match(/http:\/\/127\.0\.0\.1:\d+/)[0]
  const request = fetch(address + '/read/4').then(r => r.text())
  request.catch(() => {})
  const paused = await wait(row => row.variables.some(v => v.name === 'local'))
  assert.ok(paused.variables.some(v => v.name === 'id' && v.value === '4'))
  assert.equal(opened.at(-1)[2].start.line, 6)
  assert.ok(paused.breaks[0].verified)
  debuggerService.sourceChanged(tab)
  assert.match((await call('debugStatus')).message, /Save and restart/)
  await cmd('stepIn')
  await wait(row => row.variables.some(v => v.name === 'value'))
  await cmd('stepOut')
  await wait(row => row.phase === 'paused' && row.frames[0]?.line >= 7 && row.variables.some(v => v.name === 'local'))
  await cmd('next')
  await wait(row => row.phase === 'paused' && row.frames[0]?.line >= 8)
  await cmd('continue')
  assert.equal(await request, '10')
  await cmd('restart')
  await wait(row => row.output.includes('Now listening on:'))
  await cmd('stop')
})
