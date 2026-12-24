import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { managedDebugging } from '../src/worker/debugging.mjs'
import { projectTasks } from '../src/worker/tasks.mjs'
import { selectTestingPlatformNodes, testingPlatformName } from '../src/worker/testing-platform.mjs'
import { copyFixture, dotnet, framework, previousFramework } from './framework.mjs'

const fixtures = [
  { name: 'MSTestSdk', failure: 'Failed', coverage: true },
  { name: 'XunitV3', failure: 'Failed', coverage: false },
  { name: 'NUnitRunner', failure: 'Failed', coverage: false },
  { name: 'TUnit', failure: 'Error', coverage: true },
]
const names = ['Demo.Checks.Fails', 'Demo.Checks.Later', 'Demo.Checks.Works', 'Demo.Outer.Inner.Nested']

async function workspaceFor(t, fixture, extra = () => ({})) {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-mtp-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  for (const name of [fixture, 'Library']) await copyFixture(new URL('./mtp-fixtures/' + name + '/', import.meta.url), path.join(root, name))
  const ws = { id: 'local', root }, target = fixture + '/Suite.csproj', opened = []
  const handlers = new Map()
  const common = { register: (name, fn) => handlers.set(name, fn), workspace: async () => ws,
    indexFor: () => ({ read: async () => ({ projects: ['Library/Library.csproj', target] }) }), explorers: new Map(),
    openFile: async (...args) => opened.push(args), ...extra({ root, ws, target }) }
  const call = (name, data = {}, id = 'panel') => handlers.get(name)(data, id)
  const start = (action, options = {}) => call('startTask', { workspaceId: ws.id, target, action, ...options })
  async function finish(task) {
    let status
    do { await delay(80); status = await call('taskStatus', task) } while (status.state === 'running')
    return { ...status, rows: status.testCount ? await rows(task) : [] }
  }
  async function rows(task) {
    const all = []
    for (let offset = 0; ; offset += 10) {
      const page = await call('testRows', { token: task.token, offset })
      all.push(...page)
      if (page.length < 10) return all
    }
  }
  return { root, ws, target, call, start, finish, opened, common }
}

for (const fixture of fixtures) {
  test(fixture.name + ' runs through Microsoft.Testing.Platform server mode', { timeout: 240000 }, async t => {
    const { root, ws, target, call, start, finish, opened, common } = await workspaceFor(t, fixture.name)
    t.after(projectTasks(common))
    assert.deepEqual((await call('workspaceTestProjects')).projects, [target])

    const discovered = await finish(await start('discover'))
    assert.equal(discovered.state, 'passed', discovered.output)
    assert.deepEqual(discovered.rows.map(row => row.name), names)

    const one = await finish(await start('test', { test: 'Demo.Checks.Works' }))
    assert.equal(one.state, 'passed', one.output)
    assert.deepEqual(one.rows.map(row => [row.name, row.outcome]), [['Demo.Checks.Works', 'Passed']])

    const all = await finish(await start('test'))
    assert.equal(all.state, 'failed', all.output)
    const byName = new Map(all.rows.map(row => [row.name, row]))
    assert.deepEqual([...byName.keys()].sort(), names)
    assert.equal(byName.get('Demo.Checks.Works').outcome, 'Passed')
    assert.equal(byName.get('Demo.Outer.Inner.Nested').outcome, 'Passed')
    assert.equal(byName.get('Demo.Checks.Later').outcome, 'Skipped')
    const failed = byName.get('Demo.Checks.Fails')
    assert.equal(failed.outcome, fixture.failure)
    assert.match(failed.detail, /expected-test-message/)
    assert.equal(failed.located, true)
    await call('openTestFailure', { workspaceId: ws.id, project: target, name: 'Demo.Checks.Fails' })
    const checks = path.join(fixture.name, 'Checks.cs')
    const failsLine = (await readFile(path.join(root, checks), 'utf8')).split('\n').findIndex(line => line.includes('Fails()'))
    assert.deepEqual([opened[0][1], opened[0][2].start.line], [checks, failsLine])

    const method = await finish(await start('test', { methods: ['Demo.Checks.Works'] }))
    assert.equal(method.state, 'passed', method.output)
    assert.deepEqual(method.rows.map(row => row.name), ['Demo.Checks.Works'])
    const nested = await finish(await start('test', { methods: ['Demo.Outer.Inner.Nested'] }))
    assert.equal(nested.state, 'passed', nested.output)
    assert.deepEqual(nested.rows.map(row => row.name), ['Demo.Outer.Inner.Nested'])

    const coverage = await finish(await start('coverage'))
    if (!fixture.coverage) {
      assert.match(coverage.output, /Microsoft\.Testing\.Extensions\.CodeCoverage or coverlet\.MTP/)
      return
    }
    assert.equal(coverage.state, 'failed', coverage.output)
    const report = await call('coverageSummary', { workspaceId: ws.id })
    const calculator = report.rows.find(row => row.path === path.join('Library', 'Calculator.cs'))
    assert.equal(calculator?.project, 'Library/Library.csproj', JSON.stringify(report.rows) + coverage.output)
    assert.ok(calculator.covered > 0)
  })
}

test('a multi-targeted test project still runs through Microsoft.Testing.Platform', { timeout: 240000 }, async t => {
  const { root, target, start, finish, common } = await workspaceFor(t, 'TUnit')
  t.after(projectTasks(common))
  for (const project of [path.join(root, target), path.join(root, 'Library/Library.csproj')])
    await writeFile(project, (await readFile(project, 'utf8')).replace('<TargetFramework>' + framework + '</TargetFramework>',
      '<TargetFrameworks>' + framework + ';' + previousFramework + '</TargetFrameworks>'))
  await dotnet(['restore', target], { cwd: root })
  const discovered = await finish(await start('discover'))
  assert.equal(discovered.state, 'passed', discovered.output)
  assert.doesNotMatch(discovered.output, /The following Tests are available/)
  assert.deepEqual(discovered.rows.map(row => row.name), names)
})

test('cancelling a test run stops it while the project is still being inspected', { timeout: 240000 }, async t => {
  const { call, start, finish, common } = await workspaceFor(t, 'XunitV3')
  t.after(projectTasks(common))
  const task = await start('test')
  await call('cancelTask', task)
  const cancelled = await finish(task)
  assert.equal(cancelled.state, 'cancelled', cancelled.output)
  assert.equal(cancelled.testCount, 0)
  const next = await finish(await start('test', { methods: ['Demo.Checks.Works'] }))
  assert.equal(next.state, 'passed', next.output)
})

test('nested and generic test classes match C# names from the gutter', () => {
  const node = (type, method, display) => ({ uid: type + method, 'display-name': display ?? method,
    'location.type': type, 'location.method': method + '()', 'node-type': 'action' })
  const nested = node('Demo.Outer+Inner', 'Works'), generic = node('Demo.Checks`1', 'Works'), plain = node('Demo.Checks', 'Fails')
  const xunit = node('Demo.Outer+Inner', 'Later', 'Demo.Outer+Inner.Later')
  assert.equal(testingPlatformName(nested), 'Demo.Outer.Inner.Works')
  assert.equal(testingPlatformName(xunit), 'Demo.Outer.Inner.Later')
  assert.equal(testingPlatformName(generic), 'Demo.Checks.Works')
  const nodes = [nested, generic, plain, xunit]
  assert.deepEqual(selectTestingPlatformNodes(nodes, ['Demo.Outer.Inner.Works']), [nested])
  assert.deepEqual(selectTestingPlatformNodes(nodes, ['Demo.Checks<T>.Works']), [generic])
})

test('coverageSummary answers with plain JSON before any coverage run', async t => {
  const { ws, call, common } = await workspaceFor(t, 'XunitV3')
  t.after(projectTasks(common))
  assert.deepEqual(await call('coverageSummary', { workspaceId: ws.id }), { token: null, rows: [] })
})

test('debugging one Microsoft.Testing.Platform test stops at its breakpoint', { skip: !process.env.ORCA_NETCOREDBG, timeout: 180000 }, async t => {
  const fixture = 'MSTestSdk', source = path.join(fixture, 'Checks.cs')
  const { root, ws, target, call, common } = await workspaceFor(t, fixture, ({ root, ws, target }) => {
    const tab = { id: 'editor', project: target, file: path.join(root, source), ws }
    return { tabs: new Map([['editor', tab]]), binding: () => tab, startups: new Map(), post() {} }
  })
  const debug = managedDebugging(common)
  t.after(() => debug.stop())
  t.after(projectTasks({ ...common, attachTest: debug.attachTest }))
  const line = (await readFile(path.join(root, source), 'utf8')).split('\n').findIndex(text => text.includes('void Works')) + 1
  await call('toggleBreakpoint', { line }, 'editor')
  const task = await call('startTask', { workspaceId: ws.id, target, action: 'debugTest', methods: ['Demo.Checks.Works'] }, 'editor')
  let paused = false
  for (let i = 0; i < 2000; i++) {
    const status = await call('taskStatus', task, 'editor')
    if (status.state !== 'running') {
      assert.equal(status.state, 'passed', status.output)
      assert.ok(paused, status.output)
      return
    }
    const state = await call('debugStatus', {}, 'editor')
    if (!paused && state.phase === 'paused' && state.frames[0]?.path === source) {
      paused = true
      await call('debugCommand', { command: 'continue' }, 'editor')
    }
    await delay(50)
  }
  assert.fail('The debug run did not finish.')
})
