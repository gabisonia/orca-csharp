import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm, realpath, readFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { projectTasks } from '../src/worker/tasks.mjs'
import { copyFixture } from './framework.mjs'

test('restore, build, cancellation, test discovery and filtered TRX results in a folder workspace', { timeout: 180000 }, async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'orca-tasks-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  const target = 'Suite.csproj', workspaceId = 'tasks'
  await copyFixture(new URL('./vstest-fixture/', import.meta.url), root)
  const code = await readFile(path.join(root, 'Checks.cs'), 'utf8')
  await writeFile(path.join(root, 'Suite.slnx'), '<Solution><Project Path="Suite.csproj"/></Solution>')
  const handlers = new Map(), opened = []
  let restores = 0
  t.after(projectTasks({
    register: (name, fn) => handlers.set(name, fn), workspace: async () => ({ id: workspaceId, root }),
    explorers: new Map([[workspaceId, { projects: [target], layouts: new Map([['Suite.slnx', {}]]) }]]),
    indexFor: () => ({ read: async () => ({ projects: [target] }) }), onRestoreStart() {}, onRestore: (_, restored) => { if (restored) restores++ },
    openFile: (...args) => opened.push(args),
  }))
  const call = (name, args = {}) => handlers.get(name)(args, 'tool-panel')
  const start = (action, opts = {}) => call('startTask', { workspaceId, target, action, ...opts })
  async function finish(action, opts) {
    const { token } = await start(action, opts)
    let result
    do { await delay(50); result = await call('taskStatus', { token }) } while (result.state === 'running')
    return { ...result, token }
  }
  async function cancel(action) {
    const task = await start(action)
    await call('cancelTask', task)
    let state
    do { await delay(50); state = (await call('taskStatus', task)).state } while (state === 'running')
    assert.equal(state, 'cancelled')
  }
  assert.deepEqual((await call('testProjects')).projects, [target])
  const restored = await finish('restore')
  assert.equal(restored.state, 'passed', restored.output)
  assert.equal(restores, 1)
  await readFile(path.join(root, 'obj/project.assets.json'))
  await writeFile(path.join(root, 'Checks.cs'), code.replace('void Works() {}', 'int Works() => "bad";'))
  const broken = await finish('build')
  assert.equal(broken.state, 'failed')
  const labels = await call('taskErrors', { token: broken.token })
  const index = labels.findIndex(s => s.includes('CS0029'))
  assert.ok(index >= 0, broken.output)
  await call('openBuildError', { index, token: broken.token })
  assert.equal(opened[0][1], 'Checks.cs')
  assert.equal(opened[0][2].start.line, code.split('\n').findIndex(line => line.includes('void Works')))
  await writeFile(path.join(root, 'Checks.cs'), code)
  await cancel('build')
  const built = await finish('build', { target: 'Suite.slnx' })
  assert.equal(built.state, 'passed', built.output)
  for (const action of ['clean', 'rebuild']) {
    const result = await finish(action, { target: 'Suite.slnx' })
    assert.equal(result.state, 'passed', result.output)
  }
  const watched = await start('watch')
  try {
    async function waitForOutput(pattern) {
      for (let i = 0; i < 160; i++) {
        const status = await call('taskStatus', watched)
        assert.equal(status.state, 'running', status.output)
        if (pattern.test(status.output)) return
        await delay(100)
      }
      assert.fail((await call('taskStatus', watched)).output)
    }
    await waitForOutput(/waiting for .*change/i)
    await writeFile(path.join(root, 'Checks.cs'), code.replace('void Works() {}', 'int Works() => "bad";'))
    await waitForOutput(/CS0029/)
  } finally { await call('cancelTask', watched) }
  while ((await call('taskStatus', watched)).state === 'running') await delay(50)
  await writeFile(path.join(root, 'Checks.cs'), code)
  const discovered = await finish('discover')
  assert.equal(discovered.state, 'passed', discovered.output)
  assert.deepEqual((await call('testRows', { token: discovered.token })).map(t => t.name).sort(),
    ['Demo.Checks.Fails', 'Demo.Checks.Later', 'Demo.Checks.Works'])
  const one = await finish('test', { test: 'Demo.Checks.Works' })
  assert.equal(one.state, 'passed', one.output)
  assert.deepEqual((await call('testRows', { token: one.token })).map(t => t.name), ['Demo.Checks.Works'])
  await cancel('test')
  const all = await finish('test')
  assert.equal(all.state, 'failed', all.output)
  const rows = await call('testRows', { token: all.token })
  assert.deepEqual(rows.map(t => t.outcome).sort(), ['Failed', 'Passed', 'Skipped'])
  assert.match(rows.find(t => t.outcome === 'Failed').detail, /expected-test-message/)
  await writeFile(path.join(root, target), '<broken>')
  const failure = await finish('restore', { target: 'Suite.slnx' })
  assert.equal(failure.state, 'failed')
  assert.match(failure.output, /error/i)
})
