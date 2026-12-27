import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import os from 'node:os'
import { mkdtemp, mkdir, realpath, rm, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { projectTasks } from '../src/worker/tasks.mjs'
import { framework } from './framework.mjs'

test('launch profiles supply arguments and environment and release the API port on stop', { timeout: 90000 }, async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-launch-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  const profiles = { Console: { commandName: 'Project', commandLineArgs: 'hello "two words"', environmentVariables: { FIXTURE_VALUE: 'profile' } },
    Api: { commandName: 'Project', applicationUrl: 'http://127.0.0.1:0' }, IIS: { commandName: 'IISExpress' } }
  for (const name of ['Console', 'Api']) {
    await mkdir(path.join(root, name, 'Properties'), { recursive: true })
    const sdk = name === 'Api' ? 'Microsoft.NET.Sdk.Web' : 'Microsoft.NET.Sdk'
    await writeFile(path.join(root, name, name + '.csproj'), '<Project Sdk="' + sdk + '"><PropertyGroup><TargetFramework>' + framework + '</TargetFramework><ImplicitUsings>enable</ImplicitUsings><OutputType>Exe</OutputType></PropertyGroup></Project>')
    await writeFile(path.join(root, name, 'Properties/launchSettings.json'), JSON.stringify({ profiles }))
    await writeFile(path.join(root, name, 'Program.cs'), name === 'Api' ?
      'var app = WebApplication.CreateBuilder(args).Build(); app.MapGet("/", () => "running"); app.Run();' :
      'Console.WriteLine(Environment.GetEnvironmentVariable("FIXTURE_VALUE") + ":" + string.Join("|", args));')
  }
  const projects = ['Console/Console.csproj', 'Api/Api.csproj'], handlers = new Map(), workspaceId = 'local'
  t.after(projectTasks({ register: (name, fn) => handlers.set(name, fn), workspace: async () => ({ id: workspaceId, root }),
    indexFor: () => ({ read: async () => ({ projects }) }), explorers: new Map() }))
  const call = (name, input) => handlers.get(name)(input, 'panel')
  assert.deepEqual(await call('launchProfiles', { workspaceId, target: projects[0] }), ['Console', 'Api'])
  const start = (target, profile) => call('startTask', { workspaceId, action: 'run', target, profile })
  async function wait(task, match) {
    for (let i = 0; i < 250; i++) {
      const row = await call('taskStatus', task)
      if (match(row)) return row
      assert.equal(row.state, 'running', row.output)
      await delay(80)
    }
    assert.fail('Timed out waiting for application')
  }
  const result = await wait(await start(projects[0], 'Console'), row => row.state === 'passed')
  assert.match(result.output, /profile:hello\|two words/)
  let address
  for (let i = 0; i < 2; i++) {
    const task = await start(projects[1], 'Api')
    const row = await wait(task, row => row.output.includes('Now listening on:'))
    const url = row.output.match(/http:\/\/127\.0\.0\.1:\d+/)[0]
    assert.equal(await (await fetch(url)).text(), 'running')
    if (address) assert.equal(address, url)
    address = url
    await call('cancelTask', task)
    await wait(task, row => row.state === 'cancelled')
    profiles.Api.applicationUrl = address
    await writeFile(path.join(root, 'Api/Properties/launchSettings.json'), JSON.stringify({ profiles }))
  }
})
