import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import os from 'node:os'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { fileHint } from '../src/file-hint.mjs'
import { projectTasks } from '../src/worker/tasks.mjs'
import { copyFixture, framework } from './framework.mjs'

test('coverage reports distinguish executed lines, replace stale runs and explain missing collectors', { timeout: 90000 }, async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-coverage-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  await copyFixture(new URL('./vstest-fixture/', import.meta.url), path.join(root, 'Tests'))
  await mkdir(path.join(root, 'Library'))
  const target = 'Tests/Suite.csproj', lib = 'Library/Library.csproj', rel = 'Library/Branch.cs', workspaceId = 'local'
  const ws = { id: workspaceId, root }, file = path.join(root, rel)
  const original = 'public class Branch {\n public static int Choose(bool use) {\n if (use)\n return 1;\n return 0;\n }\n}'
  await writeFile(file, original)
  await writeFile(path.join(root, lib), '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>' + framework + '</TargetFramework></PropertyGroup></Project>')
  const spec = (await readFile(path.join(root, target), 'utf8')).replace('</ItemGroup>', '<ProjectReference Include="../Library/Library.csproj"/></ItemGroup>')
  await writeFile(path.join(root, target), spec.replace('</ItemGroup>', '<PackageReference Include="coverlet.collector" Version="6.0.4"/></ItemGroup>'))
  await writeFile(path.join(root, 'Tests/Checks.cs'), 'public class Checks { [Xunit.Fact] public void Selected() => Xunit.Assert.Equal(1, Branch.Choose(true)); }')
  const handlers = new Map(), opened = []
  t.after(projectTasks({ register: (name, fn) => handlers.set(name, fn), workspace: async () => ws,
    indexFor: () => ({ read: async () => ({ projects: [lib, target] }) }), explorers: new Map(),
    binding: () => ({ ws, file }), openFile: (...args) => opened.push(args) }))
  const call = (name, data = {}) => handlers.get(name)(data, 'panel')
  const start = () => call('startTask', { workspaceId, target, action: 'coverage' })
  async function finish(task) {
    let result
    do { await delay(80); result = await call('taskStatus', task) } while (result.state === 'running')
    return result
  }
  const task = await start(), passed = await finish(task)
  assert.equal(passed.state, 'passed', passed.output)
  const report = await call('coverageSummary', { workspaceId })
  assert.equal(report.rows[0].project, lib)
  assert.ok(report.rows[0].covered < report.rows[0].total)
  await call('openCoverage', { workspaceId, path: rel, token: report.token })
  assert.equal(opened[0][1], rel)
  const hash = fileHint(original).hash
  assert.equal(await call('coverageInfo'), hash)
  const lines = new Map(await call('coverageLines', { hash, first: 1, last: 7 }))
  assert.equal(lines.get(4), true)
  assert.equal(lines.get(5), false)
  assert.deepEqual(await call('coverageLines', { hash: 'changed', first: 1, last: 7 }), [])
  const cancelled = await start()
  await call('cancelTask', cancelled)
  assert.equal((await finish(cancelled)).state, 'cancelled')
  assert.deepEqual((await call('coverageSummary', { workspaceId })).rows, [])
  await writeFile(path.join(root, target), spec)
  const missing = await finish(await start())
  assert.equal(missing.state, 'failed')
  assert.match(missing.output, /coverlet.collector/)
})
